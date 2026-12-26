begin;

create or replace function public.process_zoe_stripe_event_secure(
  p_event_id text,
  p_event_type text,
  p_order_id uuid,
  p_session_id text,
  p_payment_intent_id text,
  p_user_id uuid,
  p_amount_cents integer,
  p_currency text,
  p_checkout_paid boolean default false,
  p_refunded boolean default false,
  p_dispute_status text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  target_order public.orders%rowtype;
  next_payment_status text;
  next_fulfillment_status text;
begin
  if p_event_id is null or char_length(p_event_id) not between 1 and 255 or p_event_type is null or p_order_id is null or p_user_id is null then
    raise exception 'Invalid Stripe event';
  end if;
  if p_event_type not in (
    'checkout.session.completed','checkout.session.async_payment_succeeded',
    'checkout.session.async_payment_failed','checkout.session.expired',
    'charge.refunded','charge.dispute.created','charge.dispute.closed'
  ) then return false; end if;
  select * into target_order from public.orders o where o.id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if target_order.user_id <> p_user_id then raise exception 'Stripe customer does not match order'; end if;
  if p_amount_cents is null or target_order.amount_cents <> p_amount_cents then raise exception 'Amount does not match order'; end if;
  if lower(coalesce(p_currency,'')) <> 'eur' then raise exception 'Currency does not match order'; end if;

  if p_event_type like 'checkout.session.%' then
    if p_session_id is null or target_order.stripe_session_id is distinct from p_session_id then
      raise exception 'Checkout session does not match order';
    end if;
    if (p_payment_intent_id is null and p_event_type not in ('checkout.session.expired','checkout.session.async_payment_failed')) or
      (p_payment_intent_id is not null and target_order.payment_intent_id is not null and target_order.payment_intent_id <> p_payment_intent_id) then
      raise exception 'PaymentIntent does not match order';
    end if;
    if p_event_type in ('checkout.session.completed','checkout.session.async_payment_succeeded') and not p_checkout_paid then
      raise exception 'Checkout payment is not complete';
    end if;
  else
    if p_session_id is not null or p_payment_intent_id is null or
      target_order.payment_intent_id is distinct from p_payment_intent_id then
      raise exception 'PaymentIntent does not match order';
    end if;
    if p_event_type = 'charge.dispute.closed' and (p_dispute_status is null or p_dispute_status not in ('won','lost')) then
      raise exception 'Invalid dispute outcome';
    end if;
  end if;

  insert into public.stripe_webhook_events (event_id, event_type)
  values (p_event_id, p_event_type) on conflict (event_id) do nothing;
  if not found then return false; end if;

  next_payment_status := target_order.payment_status;
  next_fulfillment_status := target_order.fulfillment_status;
  if p_event_type in ('checkout.session.completed','checkout.session.async_payment_succeeded') then
    if target_order.payment_status not in ('refunded','partially_refunded','disputed','dispute_lost') then
      next_payment_status := 'paid';
    end if;
    if next_payment_status = 'paid' and target_order.fulfillment_status = 'awaiting_payment' then next_fulfillment_status := 'queued'; end if;
  elsif p_event_type = 'checkout.session.async_payment_failed' then
    if target_order.payment_status = 'pending' then next_payment_status := 'failed'; end if;
  elsif p_event_type = 'checkout.session.expired' then
    if target_order.payment_status = 'pending' then
      next_payment_status := 'cancelled';
      if target_order.fulfillment_status = 'awaiting_payment' then next_fulfillment_status := 'cancelled'; end if;
    end if;
  elsif p_event_type = 'charge.refunded' then
    if target_order.payment_status = 'disputed' then
      update public.orders set payment_status_before_dispute = case when p_refunded then 'refunded' else 'partially_refunded' end where id = p_order_id;
    else
      next_payment_status := case when p_refunded then 'refunded' else 'partially_refunded' end;
    end if;
  elsif p_event_type = 'charge.dispute.created' then
    if target_order.payment_status <> 'disputed' then
      update public.orders set payment_status_before_dispute = case
        when target_order.payment_status in ('paid','partially_refunded','refunded') then target_order.payment_status
        else 'paid' end where id = p_order_id;
    end if;
    next_payment_status := 'disputed';
  elsif p_event_type = 'charge.dispute.closed' then
    next_payment_status := case when p_dispute_status = 'won'
      then coalesce(target_order.payment_status_before_dispute, 'paid') else 'dispute_lost' end;
  end if;

  update public.orders set
    stripe_session_id = coalesce(p_session_id, stripe_session_id),
    payment_intent_id = coalesce(p_payment_intent_id, payment_intent_id),
    payment_status = next_payment_status,
    payment_status_before_dispute = case when p_event_type = 'charge.dispute.closed' then null else payment_status_before_dispute end,
    fulfillment_status = next_fulfillment_status,
    updated_at = now()
  where id = p_order_id;
  return true;
end;
$function$;

commit;
