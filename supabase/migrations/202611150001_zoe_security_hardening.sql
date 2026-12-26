begin;

-- Private rolling-window counters. No application role can read or mutate this table.
create table if not exists public.zoe_rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0),
  primary key (user_id, action)
);
alter table public.zoe_rate_limits enable row level security;
revoke all on public.zoe_rate_limits from public, anon, authenticated;

-- A dispute can temporarily mask the underlying payment state; retain it so a won dispute restores it.
alter table public.orders
  add column if not exists payment_status_before_dispute text;
alter table public.orders
  drop constraint if exists orders_payment_status_check;
alter table public.orders
  add constraint orders_payment_status_check check (
    payment_status = any (array[
      'pending'::text, 'paid'::text, 'failed'::text, 'cancelled'::text,
      'refunded'::text, 'partially_refunded'::text, 'disputed'::text,
      'dispute_lost'::text
    ])
  );
alter table public.orders
  drop constraint if exists orders_payment_status_before_dispute_check;
alter table public.orders
  add constraint orders_payment_status_before_dispute_check check (
    payment_status_before_dispute is null or payment_status_before_dispute = any (
      array['paid'::text, 'partially_refunded'::text, 'refunded'::text]
    )
  );

create or replace function public.has_zoe_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = any (p_roles)
  );
$function$;
revoke all on function public.has_zoe_role(text[]) from public, anon;
grant execute on function public.has_zoe_role(text[]) to authenticated, service_role;

create or replace function public.is_zoe_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select public.has_zoe_role(array['support','admin','super_admin']::text[]);
$function$;
revoke all on function public.is_zoe_staff() from public, anon;
grant execute on function public.is_zoe_staff() to authenticated, service_role;

create or replace function public.zoe_consume_rate_limit(
  p_user_id uuid, p_action text, p_limit integer, p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_count integer;
begin
  if p_user_id is null or p_action not in ('checkout','support_ticket','support_reply')
    or p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Invalid rate limit request';
  end if;
  insert into public.zoe_rate_limits (user_id, action, window_started_at, request_count)
  values (p_user_id, p_action, now(), 1)
  on conflict (user_id, action) do update set
    window_started_at = case
      when public.zoe_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
      then now() else public.zoe_rate_limits.window_started_at end,
    request_count = case
      when public.zoe_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
      then 1 else public.zoe_rate_limits.request_count + 1 end
  returning request_count into current_count;
  return current_count <= p_limit;
end;
$function$;
revoke all on function public.zoe_consume_rate_limit(uuid,text,integer,integer) from public, anon, authenticated;

create or replace function public.consume_zoe_checkout_limit()
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'Authentication required'; end if;
  return public.zoe_consume_rate_limit(current_user_id, 'checkout', 4, 600);
end;
$function$;
revoke all on function public.consume_zoe_checkout_limit() from public, anon;
grant execute on function public.consume_zoe_checkout_limit() to authenticated;

create or replace function public.create_zoe_support_ticket(p_subject text, p_category text, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor_id uuid := auth.uid();
  created_ticket uuid;
begin
  if actor_id is null then raise exception 'Authentication required'; end if;
  if char_length(trim(p_subject)) not between 3 and 160 then raise exception 'Invalid subject'; end if;
  if char_length(trim(p_body)) not between 1 and 5000 then raise exception 'Invalid message'; end if;
  if p_category not in ('connection','credentials','payment','order','renewal','general','other') then raise exception 'Invalid category'; end if;
  if not public.zoe_consume_rate_limit(actor_id, 'support_ticket', 3, 3600) then
    raise exception 'Rate limit exceeded';
  end if;
  insert into public.support_tickets (user_id, subject, category)
  values (actor_id, trim(p_subject), p_category)
  returning id into created_ticket;
  insert into public.ticket_messages (ticket_id, user_id, body, is_internal)
  values (created_ticket, actor_id, trim(p_body), false);
  return created_ticket;
end;
$function$;
revoke all on function public.create_zoe_support_ticket(text,text,text) from public, anon;
grant execute on function public.create_zoe_support_ticket(text,text,text) to authenticated;

create or replace function public.create_zoe_ticket_reply(
  p_ticket_id uuid, p_body text, p_is_internal boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor_id uuid := auth.uid();
  target_ticket public.support_tickets%rowtype;
  created_message uuid;
  staff_actor boolean;
begin
  if actor_id is null then raise exception 'Authentication required'; end if;
  if p_ticket_id is null or char_length(trim(p_body)) not between 1 and 5000 then
    raise exception 'Invalid reply';
  end if;
  staff_actor := public.has_zoe_role(array['support','admin','super_admin']::text[]);
  select * into target_ticket from public.support_tickets t where t.id = p_ticket_id for update;
  if not found then raise exception 'Ticket not found'; end if;
  if not staff_actor and target_ticket.user_id <> actor_id then raise exception 'Not authorized'; end if;
  if p_is_internal and not staff_actor then raise exception 'Not authorized'; end if;
  if target_ticket.status in ('resolved','closed') then raise exception 'Ticket is not open for replies'; end if;
  if not public.zoe_consume_rate_limit(actor_id, 'support_reply', 8, 600) then
    raise exception 'Rate limit exceeded';
  end if;
  insert into public.ticket_messages (ticket_id, user_id, body, is_internal)
  values (p_ticket_id, actor_id, trim(p_body), coalesce(p_is_internal, false))
  returning id into created_message;
  update public.support_tickets set
    status = case when not staff_actor and target_ticket.status = 'waiting_customer' then 'open' else status end,
    updated_at = now()
  where id = p_ticket_id;
  return created_message;
end;
$function$;
revoke all on function public.create_zoe_ticket_reply(uuid,text,boolean) from public, anon;
grant execute on function public.create_zoe_ticket_reply(uuid,text,boolean) to authenticated;

create or replace function public.update_zoe_ticket_status(p_ticket_id uuid, p_status text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_status text;
begin
  if auth.uid() is null or not public.has_zoe_role(array['support','admin','super_admin']::text[]) then
    raise exception 'Not authorized';
  end if;
  if p_status not in ('open','in_progress','waiting_customer','resolved','closed') then
    raise exception 'Invalid ticket status';
  end if;
  select t.status into current_status from public.support_tickets t where t.id = p_ticket_id for update;
  if not found then raise exception 'Ticket not found'; end if;
  if not (
    (current_status = 'open' and p_status in ('in_progress','waiting_customer','resolved')) or
    (current_status = 'in_progress' and p_status in ('open','waiting_customer','resolved')) or
    (current_status = 'waiting_customer' and p_status in ('open','in_progress','resolved')) or
    (current_status = 'resolved' and p_status in ('open','closed')) or
    current_status = p_status
  ) then raise exception 'Invalid ticket status transition'; end if;
  update public.support_tickets set status = p_status, updated_at = now() where id = p_ticket_id;
  return true;
end;
$function$;
revoke all on function public.update_zoe_ticket_status(uuid,text) from public, anon;
grant execute on function public.update_zoe_ticket_status(uuid,text) to authenticated;

create or replace function public.update_zoe_order_fulfillment_status(p_order_id uuid, p_new_status text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  target_order public.orders%rowtype;
begin
  if auth.uid() is null or not public.has_zoe_role(array['admin','super_admin']::text[]) then
    raise exception 'Not authorized';
  end if;
  if p_new_status not in ('queued','processing','preparing','delivered','delivery_issue') then
    raise exception 'Invalid fulfillment status';
  end if;
  select * into target_order from public.orders o where o.id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if target_order.payment_status <> 'paid' then raise exception 'Order is not paid'; end if;
  if not (
    (target_order.fulfillment_status = 'awaiting_payment' and p_new_status = 'queued') or
    (target_order.fulfillment_status = 'queued' and p_new_status = 'processing') or
    (target_order.fulfillment_status = 'processing' and p_new_status in ('preparing','delivery_issue')) or
    (target_order.fulfillment_status = 'preparing' and p_new_status in ('delivery_issue','delivered')) or
    (target_order.fulfillment_status = 'delivery_issue' and p_new_status in ('processing','preparing','delivered')) or
    target_order.fulfillment_status = p_new_status
  ) then raise exception 'Invalid fulfillment status transition'; end if;
  update public.orders set fulfillment_status = p_new_status, updated_at = now() where id = p_order_id;
  return true;
end;
$function$;
revoke all on function public.update_zoe_order_fulfillment_status(uuid,text) from public, anon;
grant execute on function public.update_zoe_order_fulfillment_status(uuid,text) to authenticated;

create or replace function public.create_zoe_checkout_order(
  p_user_id uuid, p_plan_id uuid, p_checkout_intent_id uuid
)
returns table(order_id uuid, stripe_session_id text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  target_order public.orders%rowtype;
  target_plan public.plans%rowtype;
  created_order_id uuid;
begin
  if p_user_id is null or p_plan_id is null or p_checkout_intent_id is null then
    raise exception 'Invalid checkout request';
  end if;
  select * into target_order from public.orders o
  where o.checkout_intent_id = p_checkout_intent_id for update;
  if found then
    if target_order.user_id <> p_user_id then raise exception 'Checkout intent mismatch'; end if;
    return query select target_order.id, target_order.stripe_session_id;
    return;
  end if;
  select * into target_plan from public.plans p
  where p.id = p_plan_id and p.is_active = true for share;
  if not found or target_plan.price_cents <= 0 then raise exception 'Plan unavailable'; end if;
  insert into public.orders (user_id, plan_id, plan_name, amount_cents, payment_status, fulfillment_status, checkout_intent_id)
  values (p_user_id, target_plan.id, target_plan.name, target_plan.price_cents, 'pending', 'awaiting_payment', p_checkout_intent_id)
  on conflict (checkout_intent_id) do nothing
  returning id into created_order_id;
  if created_order_id is null then
    select * into target_order from public.orders o
    where o.checkout_intent_id = p_checkout_intent_id for update;
    if not found or target_order.user_id <> p_user_id then raise exception 'Checkout intent mismatch'; end if;
    return query select target_order.id, target_order.stripe_session_id;
    return;
  end if;
  return query select created_order_id, null::text;
end;
$function$;
revoke all on function public.create_zoe_checkout_order(uuid,uuid,uuid) from public, anon, authenticated;
grant execute on function public.create_zoe_checkout_order(uuid,uuid,uuid) to service_role;

create or replace function public.attach_zoe_checkout_session(p_order_id uuid, p_user_id uuid, p_session_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  affected integer;
begin
  if p_order_id is null or p_user_id is null or p_session_id is null or char_length(p_session_id) not between 1 and 255 then
    raise exception 'Invalid checkout session';
  end if;
  update public.orders set stripe_session_id = p_session_id, updated_at = now()
  where id = p_order_id and user_id = p_user_id and payment_status = 'pending'
    and (stripe_session_id is null or stripe_session_id = p_session_id);
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Could not attach checkout session'; end if;
  return true;
end;
$function$;
revoke all on function public.attach_zoe_checkout_session(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.attach_zoe_checkout_session(uuid,uuid,text) to service_role;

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
revoke all on function public.process_zoe_stripe_event_secure(text,text,uuid,text,text,uuid,integer,text,boolean,boolean,text) from public, anon, authenticated;
grant execute on function public.process_zoe_stripe_event_secure(text,text,uuid,text,text,uuid,integer,text,boolean,boolean,text) to service_role;
revoke execute on function public.process_zoe_stripe_event(text,text,uuid,text,text,integer,text) from public, anon, authenticated, service_role;

create or replace function public.get_zoe_analytics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  result jsonb;
begin
  if auth.uid() is null or not public.has_zoe_role(array['analyst','admin','super_admin']::text[]) then
    raise exception 'Not authorized';
  end if;
  select jsonb_build_object(
    'orders_total', (select count(*) from public.orders),
    'orders_paid', (select count(*) from public.orders where payment_status in ('paid','partially_refunded','refunded','disputed','dispute_lost')),
    'revenue_cents', (select coalesce(sum(amount_cents),0) from public.orders where payment_status in ('paid','partially_refunded','refunded','disputed','dispute_lost')),
    'tickets_total', (select count(*) from public.support_tickets),
    'tickets_open', (select count(*) from public.support_tickets where status in ('open','in_progress','waiting_customer')),
    'plans_active', (select count(*) from public.plans where is_active)
  ) into result;
  return result;
end;
$function$;
revoke all on function public.get_zoe_analytics() from public, anon;
grant execute on function public.get_zoe_analytics() to authenticated;

create or replace function public.set_zoe_user_role(p_target_user_id uuid, p_new_role text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  actor_id uuid := auth.uid();
  existing_role text;
  super_admin_count bigint;
begin
  if actor_id is null or not public.has_zoe_role(array['super_admin']::text[]) then
    raise exception 'Not authorized';
  end if;
  if p_target_user_id is null or p_new_role not in ('customer','support','commercial','analyst','admin','super_admin') then
    raise exception 'Invalid role assignment';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('zoe_super_admin_role_guard'));
  select p.role into existing_role from public.profiles p where p.id = p_target_user_id for update;
  if not found then raise exception 'Profile not found'; end if;
  if existing_role = 'super_admin' and p_new_role <> 'super_admin' then
    select count(*) into super_admin_count from public.profiles p where p.role = 'super_admin';
    if super_admin_count <= 1 then raise exception 'At least one super-admin must remain'; end if;
  end if;
  update public.profiles set role = p_new_role, updated_at = now() where id = p_target_user_id;
  return true;
end;
$function$;
revoke all on function public.set_zoe_user_role(uuid,text) from public, anon;
grant execute on function public.set_zoe_user_role(uuid,text) to authenticated;

-- Remove all pre-existing policies from these tables first; permissive policies OR together.
do $block$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname, tablename from pg_catalog.pg_policies
    where schemaname = 'public' and tablename = any(array[
      'orders','profiles','support_tickets','ticket_messages','plans','stripe_webhook_events'
    ])
  loop
    execute format('drop policy %I on public.%I', existing_policy.policyname, existing_policy.tablename);
  end loop;
end;
$block$;

-- Remove direct write privileges for users; writes now pass through the constrained RPCs above.
revoke all on public.orders, public.profiles, public.support_tickets, public.ticket_messages,
  public.plans, public.stripe_webhook_events from public, anon, authenticated;
grant select on public.orders, public.profiles, public.support_tickets, public.ticket_messages to authenticated;
grant select on public.plans to anon, authenticated;
grant insert, update, delete on public.plans to authenticated;
grant update (display_name) on public.profiles to authenticated;

-- Orders: customers see their own; only admin and super-admin can browse all orders.
create policy "Customers can view their own orders" on public.orders
for select to authenticated using (auth.uid() = user_id);
create policy "Administrators can view all orders" on public.orders
for select to authenticated using (public.has_zoe_role(array['admin','super_admin']::text[]));

-- Profiles: self-read/self-edit is limited by SQL column grants; only super-admins can browse staff profiles.
create policy "Users can view own profile" on public.profiles
for select to authenticated using (auth.uid() = id);
create policy "Users can update own display name" on public.profiles
for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "Super-admins can view all profiles" on public.profiles
for select to authenticated using (public.has_zoe_role(array['super_admin']::text[]));

-- Ticket conversations are available only to the customer, support, and administrators.
create policy "Customers can view their own tickets" on public.support_tickets
for select to authenticated using (auth.uid() = user_id);
create policy "Support can view support tickets" on public.support_tickets
for select to authenticated using (public.has_zoe_role(array['support','admin','super_admin']::text[]));
create policy "Customers and staff can view ticket messages" on public.ticket_messages
for select to authenticated using (
  public.has_zoe_role(array['support','admin','super_admin']::text[])
  or (
    not is_internal and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_messages.ticket_id and t.user_id = auth.uid()
    )
  )
);

-- Commercial staff manage plans; admins may also manage them, while only admins can delete.
create policy "Public can view active plans" on public.plans
for select to anon, authenticated using (is_active = true);
create policy "Staff can view all plans" on public.plans
for select to authenticated using (public.has_zoe_role(array['commercial','admin','super_admin']::text[]));
create policy "Commercial staff can add plans" on public.plans
for insert to authenticated with check (public.has_zoe_role(array['commercial','admin','super_admin']::text[]));
create policy "Commercial staff can edit plans" on public.plans
for update to authenticated using (public.has_zoe_role(array['commercial','admin','super_admin']::text[]))
with check (public.has_zoe_role(array['commercial','admin','super_admin']::text[]));
create policy "Admins can delete plans" on public.plans
for delete to authenticated using (public.has_zoe_role(array['admin','super_admin']::text[]));

commit;
