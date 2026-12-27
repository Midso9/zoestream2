import 'server-only'

const BOT_API_BASE = 'https://api.telegram.org'
export const ZOESTREAM_SITE_URL = 'https://zoestream.online'

export async function callTelegramBotApi(method: string, payload: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) throw new Error('telegram-not-configured')

  const response = await fetch(`${BOT_API_BASE}/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    cache: 'no-store',
  })
  const result = await response.json().catch(() => null) as { ok?: boolean; result?: unknown } | null
  if (!response.ok || !result?.ok) throw new Error('telegram-api-error')
  return result.result
}

export function getTelegramMiniAppUrl(startParam: string) {
  const username = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, '')
  if (username) return `https://t.me/${username}?startapp=${encodeURIComponent(startParam)}`
  return `${ZOESTREAM_SITE_URL}/telegram?startapp=${encodeURIComponent(startParam)}`
}
