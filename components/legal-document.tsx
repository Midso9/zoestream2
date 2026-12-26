import Link from 'next/link'
import { ArrowLeft, CirclePlay } from 'lucide-react'

export function LegalDocument({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="legal-page">
      <header className="account-header">
        <Link className="brand" href="/">
          <span className="brand-mark"><CirclePlay size={18} fill="currentColor" /></span>
          <span>zoe<span className="brand-light">stream</span></span>
        </Link>
        <Link className="back-home" href="/"><ArrowLeft size={14} /> Retour au site</Link>
      </header>
      <article className="legal-content">
        <span className="eyebrow eyebrow-cyan">INFORMATIONS DU SERVICE</span>
        <h1>{title}</h1>
        <p className="legal-updated">Mis à jour le 15 novembre 2026</p>
        {children}
        <nav className="legal-nav" aria-label="Pages juridiques">
          <Link href="/legal">Mentions légales et conditions</Link>
          <Link href="/privacy">Politique de confidentialité</Link>
        </nav>
        <p className="legal-contact">Une question ? <a href="mailto:contact@zoestream.fr">contact@zoestream.fr</a></p>
      </article>
    </main>
  )
}
