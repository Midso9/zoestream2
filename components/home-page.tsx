'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowRight, Check, ChevronDown, CirclePlay, Headphones, Menu, MonitorPlay, ShieldCheck, Smartphone, Sparkles, Tv, X } from 'lucide-react'
import { StreamingShowcase } from '@/components/streaming-showcase'
import type { ShowcaseItem } from '@/lib/showcase-content'

export type Plan = {
  id: string
  name: string
  duration_days: number
  price_cents: number
  description: string
  benefits: string[]
  is_featured: boolean
}

const questions = [
  ['Comment fonctionne Zoe Stream ?', 'Après votre commande, notre équipe vérifie le paiement et prépare votre accès manuellement. Vous retrouvez les informations dans votre espace client dès leur mise à disposition.'],
  ['Quels appareils sont compatibles ?', 'Smart TV, Android, iOS, box Android, MAG, Enigma2, PC, Mac et tablettes. La compatibilité dépend de votre application et de votre appareil.'],
  ['Puis-je essayer avant de choisir ?', 'Choisissez la durée qui vous convient. Pour toute question avant votre commande, notre équipe support peut vous aider.'],
  ['Quand vais-je recevoir mes accès ?', 'Chaque commande est préparée par un membre de notre équipe après confirmation du paiement. Aucune livraison automatique n’est effectuée.'],
]

const devices = [
  { label: 'Smart TV', icon: Tv }, { label: 'Android & iOS', icon: Smartphone },
  { label: 'Box Android', icon: MonitorPlay }, { label: 'PC & Mac', icon: MonitorPlay },
]

export function HomePage({ plans, isAuthenticated, isAdmin, showcaseItems }: { plans: Plan[]; isAuthenticated: boolean; isAdmin: boolean; showcaseItems: ShowcaseItem[] }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const supportHref = isAuthenticated ? '/account/support' : '/auth/login?next=%2Faccount%2Fsupport'
  return (
    <main>
      <header className="site-header">
        <Link className="brand" href="#home" aria-label="Zoe Stream, accueil"><span className="brand-mark"><CirclePlay size={21} fill="currentColor" /></span><span>zoe<span className="brand-light">stream</span></span></Link>
        <nav className={menuOpen ? 'main-nav nav-open' : 'main-nav'} aria-label="Navigation principale">
          <a onClick={() => setMenuOpen(false)} href="#offers">Nos offres</a><a onClick={() => setMenuOpen(false)} href="#features">La plateforme</a><a onClick={() => setMenuOpen(false)} href="#devices">Compatibilité</a><a onClick={() => setMenuOpen(false)} href="#faq">FAQ</a>
        </nav>
        <div className="header-actions">{isAdmin ? <Link className="button button-small button-outline admin-quick-link" href="/admin">Panel admin <ArrowRight size={15} /></Link> : isAuthenticated ? <Link className="button button-small button-outline" href="/account">Mon espace <ArrowRight size={15} /></Link> : <><Link className="login-link" href="/auth/login">Se connecter</Link><Link className="button button-small button-cyan" href="/auth/login?mode=signup">Créer mon compte <ArrowRight size={15} /></Link></>}</div>
        <button className="menu-toggle" aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      </header>

      <section className="hero section-wrap" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> LE DIVERTISSEMENT, EN FLUX CONTINU</div>
          <h1>Vos programmes.<br /><span>Votre moment.</span></h1>
          <p className="hero-description">La télévision en direct, les films et les séries, réunis dans une expérience simple sur vos appareils préférés.</p>
          <div className="hero-actions"><a className="button button-cyan" href="#offers">Découvrir les offres <ArrowRight size={17} /></a><a className="text-link" href="#features"><span className="play-icon"><ArrowDown size={15} /></span> Comment ça marche</a></div>
          <div className="hero-proof"><span className="proof-icons"><Tv size={16}/><Smartphone size={15}/><MonitorPlay size={16}/></span><span>Une expérience pensée pour vos écrans</span></div>
        </div>
        <div className="hero-stage">
          <svg viewBox="0 0 400 600" className="scene-grid" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <filter id="glow-blur"><feGaussianBlur stdDeviation="2.5" result="coloredBlur" /><feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
              <linearGradient id="beam-gradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="rgba(114,228,240,.3)" /><stop offset="100%" stopColor="rgba(114,228,240,0)" /></linearGradient>
            </defs>
            <circle cx="200" cy="140" r="160" fill="none" stroke="rgba(114,228,240,.08)" strokeWidth="1" className="scene-orbit orbit-1" />
            <circle cx="200" cy="140" r="240" fill="none" stroke="rgba(165,143,255,.06)" strokeWidth="1" className="scene-orbit orbit-2" />
            <circle cx="200" cy="140" r="310" fill="none" stroke="rgba(114,228,240,.04)" strokeWidth="1" className="scene-orbit orbit-3" />
            <rect x="0" y="480" width="400" height="120" fill="url(#beam-gradient)" opacity=".4" className="scene-beam" />
            <circle cx="80" cy="80" r="8" fill="#72e4f0" filter="url(#glow-blur)" className="scene-point point-1" opacity=".8" />
            <circle cx="320" cy="120" r="5" fill="#a99bff" filter="url(#glow-blur)" className="scene-point point-2" opacity=".6" />
            <circle cx="200" cy="60" r="6" fill="#f3b85f" filter="url(#glow-blur)" className="scene-point point-3" opacity=".7" />
          </svg>
          <div className="scene-orbs">
            <div className="orb orb-1" />
            <div className="orb orb-2" />
            <div className="orb orb-3" />
          </div>
          <StreamingShowcase items={showcaseItems} />
          <div className="scene-info">
            <span className="info-badge">EXPÉRIENCE CINÉMATIQUE 01</span>
            <span className="info-glow" />
          </div>
        </div>
        <div className="hero-footnote"><span>01</span><span className="footnote-line"/><span>SCROLL POUR EXPLORER</span></div>
      </section>

      <section className="trust-strip" aria-label="Points forts"><div><ShieldCheck/><span>Accès préparé manuellement</span></div><div><Headphones/><span>Une équipe à votre écoute</span></div><div><MonitorPlay/><span>Vos appareils, votre choix</span></div></section>

      <section className="offers-section" id="offers"><div className="section-wrap">
        <div className="section-heading offers-heading"><div><span className="eyebrow eyebrow-cyan">CHOISISSEZ VOTRE DURÉE</span><h2>Les offres</h2></div><p>Sans engagement. La durée choisie s’ajoute à votre accès actuel.</p></div>
        {plans.length ? <div className="pricing-grid">{plans.map((plan) => <article key={plan.id} className={plan.is_featured ? 'plan-card plan-featured' : 'plan-card'}>
          {plan.is_featured && <span className="popular-badge"><Sparkles size={13}/> LE PLUS CHOISI</span>}
          <div className="plan-top"><div><span className="plan-duration">{plan.name}</span><span className="plan-days">{plan.duration_days} jours d’accès</span></div><span className="plan-index">{String(plans.indexOf(plan) + 1).padStart(2, '0')}</span></div>
          <p className="plan-description">{plan.description}</p><div className="plan-price">{(plan.price_cents / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}<span> €</span></div>
          <ul className="plan-benefits">{plan.benefits.slice(0, 2).map((benefit) => <li key={benefit}><Check size={15}/>{benefit}</li>)}</ul>
          <Link className={plan.is_featured ? 'button button-cyan plan-button' : 'button button-outline plan-button'} href={`/checkout?plan=${encodeURIComponent(plan.id)}`}>Choisir cette offre <ArrowRight size={16}/></Link>
        </article>)}</div> : <div className="admin-empty public-empty">Nos offres sont momentanément indisponibles. Veuillez revenir dans quelques instants.</div>}
        <p className="payment-note"><ShieldCheck size={16}/> Votre commande est préparée manuellement après confirmation du paiement. Aucun accès n’est envoyé automatiquement.</p>
      </div></section>

      <section className="section-wrap feature-section" id="features">
        <div className="section-heading"><div><span className="eyebrow eyebrow-cyan">LE PLAISIR, SANS COMPLICATION</span><h2>Tout ce que vous aimez.<br/><span>Au même endroit.</span></h2></div><p>Une expérience accessible, pensée pour s’adapter à votre quotidien et à vos écrans.</p></div>
        <div className="feature-grid">
          <article className="feature-card feature-wide"><div className="feature-icon violet"><CirclePlay/></div><span className="feature-number">01 — SIMPLE</span><h3>Une expérience fluide</h3><p>Retrouvez facilement vos programmes avec une interface claire et agréable à utiliser.</p><div className="mini-player"><span className="mini-play"><CirclePlay size={16}/></span><span className="mini-track"><i/></span><span className="mini-time">02:18</span></div></article>
          <article className="feature-card"><div className="feature-icon cyan"><Tv/></div><span className="feature-number">02 — PARTOUT</span><h3>Sur vos écrans</h3><p>Profitez de vos contenus sur télévision, mobile, tablette ou ordinateur.</p><div className="device-row"><Tv/><Smartphone/><MonitorPlay/></div></article>
          <article className="feature-card feature-gradient"><div className="feature-icon amber"><Headphones/></div><span className="feature-number">03 — À VOS CÔTÉS</span><h3>Un vrai support</h3><p>Notre équipe vous accompagne dans la préparation et la prise en main de vos accès.</p><a className="inline-link" href={supportHref}>Parler à l’équipe <ArrowRight size={15}/></a></article>
        </div>
      </section>

      <section className="section-wrap devices-section" id="devices"><div className="devices-copy"><span className="eyebrow eyebrow-cyan">VOTRE ÉCRAN, VOTRE CHOIX</span><h2>Ça fonctionne sur<br/>ce que vous avez déjà.</h2><p>Retrouvez une expérience adaptée à vos habitudes, à la maison comme en déplacement.</p><a href="#offers" className="text-link">Voir les offres <ArrowRight size={16}/></a></div><div className="device-grid">{devices.map(({label, icon: Icon}) => <div className="device-card" key={label}><Icon size={23}/><span>{label}</span><Check size={16} className="device-check"/></div>)}<div className="device-note"><span className="live-dot"/> Téléphone, tablette ou grand écran</div></div></section>

      <section className="faq-section" id="faq"><div className="section-wrap faq-layout"><div><span className="eyebrow eyebrow-cyan">BESOIN D’EN SAVOIR PLUS ?</span><h2>Questions<br/>fréquentes</h2><p>Vous ne trouvez pas votre réponse ? Notre équipe est là pour vous aider.</p><a className="button button-outline" href={supportHref}>Contacter le support <ArrowRight size={16}/></a></div><div className="faq-list">{questions.map(([question, answer], index) => <article className={openFaq === index ? 'faq-item faq-open' : 'faq-item'} key={question}><button aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? null : index)}><span>{question}</span><ChevronDown size={18}/></button>{openFaq === index && <p>{answer}</p>}</article>)}</div></div></section>

      <footer className="site-footer"><div className="section-wrap footer-main"><div><Link className="brand" href="#home"><span className="brand-mark"><CirclePlay size={19} fill="currentColor"/></span><span>zoe<span className="brand-light">stream</span></span></Link><p>Le divertissement, simplement.<br/>Une expérience pensée pour vous.</p></div><div className="footer-links"><div><strong>Découvrir</strong><a href="#offers">Nos offres</a><a href="#features">La plateforme</a><a href="#devices">Compatibilité</a></div><div><strong>Votre compte</strong><Link href="/auth/login">Se connecter</Link><Link href="/auth/login?mode=signup">Créer un compte</Link><a href={supportHref}>Nous contacter</a></div></div></div><div className="section-wrap footer-bottom"><span>© 2026 Zoe Stream</span><span>Service de diffusion. Le contenu accessible dépend des offres souscrites auprès de vos fournisseurs.</span><div><a href="/legal">Mentions légales</a><a href="/privacy">Confidentialité</a></div></div></footer>
    </main>
  )
}
