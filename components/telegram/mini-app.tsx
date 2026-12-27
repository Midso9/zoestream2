'use client'

import Link from 'next/link'
import Script from 'next/script'
import { useState } from 'react'
import { ArrowRight, Bell, CirclePlay, Headphones, PackageCheck, Sparkles, Tv } from 'lucide-react'
import type { Plan } from '@/components/home-page'
import type { ShowcaseItem } from '@/lib/showcase-content'

type TelegramWebApp = {
  ready: () => void
  expand: () => void
  initDataUnsafe?: { start_param?: string; user?: { first_name?: string } }
  themeParams?: { bg_color?: string; text_color?: string; secondary_bg_color?: string; button_color?: string; button_text_color?: string }
  MainButton?: { setText: (text: string) => void; show: () => void; onClick: (callback: () => void) => void }
  HapticFeedback?: { impactOccurred: (style: 'light' | 'medium' | 'heavy') => void }
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp }
  }
}

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function TelegramMiniApp({ plans, showcaseItems, isAuthenticated }: { plans: Plan[]; showcaseItems: ShowcaseItem[]; isAuthenticated: boolean }) {
  const [telegramName, setTelegramName] = useState('')
  const accountHref = isAuthenticated ? '/account' : '/auth/login?next=%2Faccount'
  const supportHref = isAuthenticated ? '/account/support' : '/auth/login?next=%2Faccount%2Fsupport'

  function readyTelegramApp() {
    const app = window.Telegram?.WebApp
    if (!app) return
    app.ready()
    app.expand()
    setTelegramName(app.initDataUnsafe?.user?.first_name?.trim() ?? '')
    const colors = app.themeParams
    if (colors?.bg_color) document.documentElement.style.setProperty('--tg-bg', colors.bg_color)
    if (colors?.text_color) document.documentElement.style.setProperty('--tg-text', colors.text_color)
    if (colors?.secondary_bg_color) document.documentElement.style.setProperty('--tg-secondary-bg', colors.secondary_bg_color)
    if (colors?.button_color) document.documentElement.style.setProperty('--tg-button', colors.button_color)
    if (colors?.button_text_color) document.documentElement.style.setProperty('--tg-button-text', colors.button_text_color)
    const mainButton = app.MainButton
    mainButton?.setText('Découvrir les offres')
    mainButton?.onClick(() => scrollToSection('mini-offers'))
    mainButton?.show()

    const startParam = app.initDataUnsafe?.start_param ?? new URLSearchParams(window.location.search).get('tgWebAppStartParam') ?? new URLSearchParams(window.location.search).get('startapp')
    const startTarget = startParam === 'offers' ? 'mini-offers' : startParam === 'featured' ? 'mini-featured' : startParam === 'support' ? 'mini-actions' : null
    if (startTarget) window.setTimeout(() => scrollToSection(startTarget), 80)
  }

  function haptic() {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light')
  }

  return (
    <main className="telegram-mini-app">
      <Script src="https://telegram.org/js/telegram-web-app.js?65" strategy="afterInteractive" onReady={readyTelegramApp} />
      <div className="telegram-mini-shell">
        <header className="telegram-mini-header">
          <Link className="brand" href="/" aria-label="ZoeStream, accueil"><span className="brand-mark"><CirclePlay size={19} fill="currentColor" /></span><span>zoe<span className="brand-light">stream</span></span></Link>
          <span className="telegram-mini-badge"><span /> MINI APP</span>
        </header>

        <section className="telegram-mini-hero">
          <div className="telegram-mini-orb" aria-hidden="true" />
          <span className="eyebrow eyebrow-cyan">ZOESTREAM · DIRECTEMENT DANS TELEGRAM</span>
          <h1>{telegramName ? `Salut ${telegramName}.` : 'Tout ZoeStream, en un tap.'}<br /><span>Le divertissement continue ici.</span></h1>
          <p>Découvre les offres, suis les nouveautés et retrouve ton espace client sans quitter Telegram.</p>
          <div className="telegram-mini-hero-actions">
            <a className="button button-cyan" href="#mini-offers" onClick={haptic}>Voir les offres <ArrowRight size={16} /></a>
            <a className="telegram-mini-text-link" href="#mini-featured" onClick={haptic}>La sélection du moment</a>
          </div>
          <div className="telegram-mini-trust"><span><Sparkles size={14} /> Nouveautés au fil des tendances</span><span><PackageCheck size={14} /> Accès préparé par l’équipe</span></div>
        </section>

        <nav className="telegram-mini-shortcuts" aria-label="Accès rapides">
          <a href="#mini-offers" onClick={haptic}><span><Sparkles size={16} /></span>Offres</a>
          <a href="#mini-featured" onClick={haptic}><span><Tv size={16} /></span>À la une</a>
          <Link href={accountHref} onClick={haptic}><span><PackageCheck size={16} /></span>Mon espace</Link>
          <Link href={supportHref} onClick={haptic}><span><Headphones size={16} /></span>Support</Link>
        </nav>

        <section className="telegram-mini-section" id="mini-featured">
          <div className="telegram-mini-section-heading"><div><span className="eyebrow eyebrow-cyan">ÇA BOUGE CHEZ ZOESTREAM</span><h2>À la une</h2></div><Bell size={19} /></div>
          <div className="telegram-mini-feature-grid">
            {showcaseItems.slice().sort((left, right) => left.featuredOrder - right.featuredOrder).map((item) => (
              <article className="telegram-mini-feature-card" key={item.slot}>
                <div className="telegram-mini-feature-media">
                  {item.mediaType === 'video' ? <video src={item.mediaUrl} muted loop autoPlay playsInline aria-label={item.imageAlt} /> : <img src={item.mediaUrl} alt={item.imageAlt} />}
                  <span>{item.label}</span>
                </div>
                <div className="telegram-mini-feature-copy"><h3>{item.title}</h3><p>{item.description}</p></div>
              </article>
            ))}
          </div>
          <p className="telegram-mini-note">La sélection est mise à jour par l’équipe quand un nouveau sujet fait le buzz.</p>
        </section>

        <section className="telegram-mini-section" id="mini-offers">
          <div className="telegram-mini-section-heading"><div><span className="eyebrow eyebrow-cyan">CHOISIS TON RYTHME</span><h2>Les offres</h2></div><Link href="/#offers" className="telegram-mini-more">Détails <ArrowRight size={14} /></Link></div>
          {plans.length ? <div className="telegram-mini-plan-grid">{plans.map((plan) => (
            <article className={plan.is_featured ? 'telegram-mini-plan-card featured' : 'telegram-mini-plan-card'} key={plan.id}>
              {plan.is_featured && <span className="telegram-mini-popular"><Sparkles size={12} /> LE PLUS CHOISI</span>}
              <div><h3>{plan.name}</h3><span>{plan.duration_days} jours d’accès</span></div>
              <p>{plan.description}</p>
              <strong>{(plan.price_cents / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}<small> €</small></strong>
              <Link className="button button-cyan telegram-mini-plan-button" href={`/checkout?plan=${encodeURIComponent(plan.id)}`} onClick={haptic}>Choisir l’offre <ArrowRight size={15} /></Link>
            </article>
          ))}</div> : <div className="admin-empty">Les offres sont momentanément indisponibles.</div>}
          <p className="telegram-mini-note">Paiement sécurisé via Stripe. Les accès sont préparés manuellement après confirmation.</p>
        </section>

        <section className="telegram-mini-actions" id="mini-actions">
          <Link className="telegram-mini-action-card" href={accountHref} onClick={haptic}><span className="telegram-mini-action-icon"><PackageCheck size={18} /></span><span><b>Mes commandes</b><small>Accède à ton espace et suis la préparation.</small></span><ArrowRight size={16} /></Link>
          <Link className="telegram-mini-action-card" href={supportHref} onClick={haptic}><span className="telegram-mini-action-icon violet"><Headphones size={18} /></span><span><b>Parler à l’équipe</b><small>Crée un ticket et retrouve nos réponses.</small></span><ArrowRight size={16} /></Link>
        </section>

        <footer className="telegram-mini-footer"><Link href="/legal">Mentions légales</Link><span>ZOESTREAM · VOTRE MOMENT</span><Link href="/privacy">Confidentialité</Link></footer>
      </div>
    </main>
  )
}
