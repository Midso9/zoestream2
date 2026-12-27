import Link from 'next/link'
import { ArrowRight, CircleAlert, Megaphone, Wrench } from 'lucide-react'

export function SiteAnnouncement({ title, body, tone }: { title: string; body: string; tone: string }) {
  const isWarning = tone === 'warning'
  return (
    <aside className={`site-announcement tone-${tone}`} role={isWarning ? 'alert' : 'status'}>
      <span className="announcement-symbol">{isWarning ? <CircleAlert size={18} /> : <Megaphone size={18} />}</span>
      <div><strong>{title}</strong><p>{body}</p></div>
    </aside>
  )
}

export function SiteMaintenance({ message, loginNotice = false }: { message: string; loginNotice?: boolean }) {
  return (
    <main className="maintenance-screen">
      <div className="maintenance-mark"><Wrench size={20} /></div>
      <span className="eyebrow">ZOESTREAM · INTERVENTION EN COURS</span>
      <h1>Nous revenons bientôt.</h1>
      <p>{message}</p>
      {loginNotice && <p className="maintenance-login-notice" role="status">Cette adresse e-mail n’est pas enregistrée en tant qu’administrateur. Le site reste en maintenance.</p>}
      <div className="maintenance-rule" />
      <Link className="button button-outline maintenance-staff-button" href="/auth/login?next=%2Fadmin">Accès réservé à l’équipe <ArrowRight size={15} /></Link>
    </main>
  )
}
