import { timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { callTelegramBotApi, getTelegramMiniAppUrl } from '@/lib/telegram-bot'

export const runtime = 'nodejs'

type TelegramMessage = {
  text?: string
  chat?: { id?: number; type?: string }
  from?: { first_name?: string }
}

type TelegramUpdate = { message?: TelegramMessage }

export async function POST(request: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET
  const supplied = request.headers.get('x-telegram-bot-api-secret-token') ?? ''
  if (!secret) return NextResponse.json({ ok: false }, { status: 503 })
  const secretBuffer = Buffer.from(secret)
  const suppliedBuffer = Buffer.from(supplied)
  if (secretBuffer.length !== suppliedBuffer.length || !timingSafeEqual(secretBuffer, suppliedBuffer)) {
    return NextResponse.json({ ok: false }, { status: 401 })
  }

  let update: TelegramUpdate
  try {
    update = await request.json() as TelegramUpdate
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }

  const message = update.message
  const chatId = message?.chat?.id
  const command = message?.text?.trim().split(/\s+/, 1)[0]?.split('@', 1)[0]?.toLowerCase()
  if (!chatId || !command || !['/start', '/app', '/offers', '/support', '/help'].includes(command)) {
    return NextResponse.json({ ok: true })
  }

  const startParam = command === '/offers' ? 'offers' : command === '/support' ? 'support' : 'home'
  const firstName = message?.from?.first_name?.trim()
  const greeting = firstName ? `Salut ${firstName} !\n\n` : ''
  const text = command === '/support'
    ? `${greeting}Besoin d’aide ? Ouvre ton espace ZoeStream pour retrouver le support et tes demandes.`
    : command === '/offers'
      ? `${greeting}Découvre les offres actives et choisis celle qui te convient.`
      : `${greeting}Bienvenue chez ZoeStream ! Retrouve les offres, la sélection du moment, ton espace et le support directement dans Telegram.`

  const button = message?.chat?.type === 'private'
    ? { text: command === '/support' ? 'Ouvrir le support' : command === '/offers' ? 'Voir les offres' : 'Ouvrir ZoeStream', web_app: { url: `https://zoestream.online/telegram?startapp=${startParam}` } }
    : { text: 'Ouvrir ZoeStream', url: getTelegramMiniAppUrl(startParam) }

  try {
    await callTelegramBotApi('sendMessage', {
      chat_id: chatId,
      text,
      reply_markup: { inline_keyboard: [[button]] },
    })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 })
  }
}
