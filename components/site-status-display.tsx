import Link from 'next/link'
import { CircleAlert, Megaphone, Wrench } from 'lucide-react'

export function SiteAnnouncement({ title, body, tone }: { title: string; body: string; tone: string }) {
  const isWarning = tone === 'warning'
  return (
    <aside className={`site-announcement tone-${tone}`} role={isWarning ? 'alert' : 'status'}>
      <span className="announcement-symbol">{isWarning ? <CircleAlert size={18} /> : <Megaphone size={18} />}</span>
      <div><strong>{title}</strong><p>{body}</p></div>
    </aside>
  )
}

export function SiteMaintenance({ message }: { message: string }) {
  return (
    <main className="maintenance-screen">
      <div className="maintenance-mark"><Wrench size={20} /></div>
      <span className="eyebrow">ZOESTREAM · INTERVENTION EN COURS</span>
      <h1>Nous revenons bientôt.</h1>
      <p>{message}</p>
      <div className="maintenance-rule" />
      <Link href="/auth/login">Accès réservé à l’équipe</Link>
    </main>
  )
}
