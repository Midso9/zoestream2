import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const pageSize = 500
const maxPages = 100

async function fetchAllRows<T>(loadPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = []
  for (let page = 0; page < maxPages; page += 1) {
    const { data, error } = await loadPage(page * pageSize, (page + 1) * pageSize - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if ((data?.length ?? 0) < pageSize) return rows
  }
  throw new Error('Export exceeds safe pagination limit')
}

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

  try {
    const [{ data: profile, error: profileError }, orders, tickets] = await Promise.all([
      supabase.from('profiles').select('display_name,role,created_at').eq('id', user.id).maybeSingle(),
      fetchAllRows((from, to) => supabase.from('orders').select('order_number,plan_name,amount_cents,payment_status,fulfillment_status,created_at').order('created_at').range(from, to)),
      fetchAllRows((from, to) => supabase.from('support_tickets').select('id,ticket_number,subject,category,priority,status,created_at,updated_at').order('created_at').range(from, to)),
    ])
    if (profileError) throw profileError
    const ticketById = new Map(tickets.map((ticket) => [ticket.id, ticket.ticket_number]))
    const messages = tickets.length
      ? await fetchAllRows((from, to) => supabase.from('ticket_messages').select('ticket_id,body,created_at').in('ticket_id', tickets.map((ticket) => ticket.id)).order('created_at').range(from, to))
      : []
    const content = {
      exported_at: new Date().toISOString(),
      account: { id: user.id, email: user.email, profile },
      orders,
      support_tickets: tickets,
      ticket_messages: messages.map((message) => ({ ...message, ticket_number: ticketById.get(message.ticket_id) ?? null })),
    }
    const date = new Date().toISOString().slice(0, 10)
    return new NextResponse(JSON.stringify(content, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="zoe-stream-export-${date}.json"`,
        'Cache-Control': 'private, no-store, max-age=0',
        Pragma: 'no-cache',
        Vary: 'Cookie',
      },
    })
  } catch {
    return NextResponse.json({ error: 'The data export is temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
