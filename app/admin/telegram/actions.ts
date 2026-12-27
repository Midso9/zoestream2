'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { callTelegramBotApi, getTelegramMiniAppUrl, ZOESTREAM_SITE_URL } from '@/lib/telegram-bot'

async function authorizeAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=%2Fadmin%2Ftelegram')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !['admin', 'super_admin'].includes(profile.role)) redirect('/admin')
}

export async function publishTelegramPost(formData: FormData) {
  await authorizeAdmin()
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID
  if (!token || !chatId) redirect('/admin/telegram?error=setup')

  const type = String(formData.get('type') ?? '')
  const title = String(formData.get('title') ?? '').trim()
  const body = String(formData.get('body') ?? '').trim()
  const destination = String(formData.get('destination') ?? '')
  const typeLabels: Record<string, string> = {
    promo: '🔥 PROMO ZOESTREAM',
    news: '✨ ACTU ZOESTREAM',
    coming: '👀 À VENIR CHEZ ZOESTREAM',
  }
  const destinations: Record<string, { startParam: string; label: string }> = {
    offers: { startParam: 'offers', label: 'Voir les offres' },
    featured: { startParam: 'featured', label: 'Voir la sélection' },
    support: { startParam: 'support', label: 'Parler à l’équipe' },
  }
  const chosenDestination = destinations[destination]
  if (!typeLabels[type] || !chosenDestination || title.length < 2 || title.length > 90 || body.length < 2 || body.length > 3500) {
    redirect('/admin/telegram?error=invalid')
  }

  const text = `${typeLabels[type]}\n\n${title}\n\n${body}`
  if (text.length > 4096) redirect('/admin/telegram?error=invalid')

  try {
    await callTelegramBotApi('sendMessage', {
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
      reply_markup: {
        inline_keyboard: [[{ text: chosenDestination.label, url: getTelegramMiniAppUrl(chosenDestination.startParam) }]],
      },
    })
  } catch {
    redirect('/admin/telegram?error=send')
  }

  redirect(`/admin/telegram?sent=${encodeURIComponent(type)}`)
}

export async function configureTelegramBot() {
  await authorizeAdmin()
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET
  if (!process.env.TELEGRAM_BOT_TOKEN || !secret || !/^[A-Za-z0-9_-]{1,256}$/.test(secret)) {
    redirect('/admin/telegram?error=setup')
  }

  try {
    await callTelegramBotApi('setWebhook', {
      url: `${ZOESTREAM_SITE_URL}/api/telegram/webhook`,
      secret_token: secret,
      allowed_updates: ['message'],
    })
    await callTelegramBotApi('setChatMenuButton', {
      menu_button: { type: 'web_app', text: 'Ouvrir ZoeStream', web_app: { url: `${ZOESTREAM_SITE_URL}/telegram` } },
    })
    await callTelegramBotApi('setMyCommands', {
      commands: [
        { command: 'start', description: 'Ouvrir ZoeStream' },
        { command: 'offers', description: 'Découvrir les offres' },
        { command: 'support', description: 'Contacter l’équipe' },
        { command: 'help', description: 'Voir les commandes' },
      ],
    })
  } catch {
    redirect('/admin/telegram?error=configure')
  }

  redirect('/admin/telegram?configured=1')
}
