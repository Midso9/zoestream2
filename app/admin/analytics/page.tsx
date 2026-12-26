import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CirclePlay, ChartNoAxesCombined } from 'lucide-react'
import { AdminNavigation, roleHomePath } from '@/components/admin-navigation'
import { createClient } from '@/lib/supabase/server'

type Analytics = { orders_total: number; orders_paid: number; revenue_cents: number; tickets_total: number; tickets_open: number; plans_active: number }

export default async function AnalyticsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role, display_name').eq('id', user.id).maybeSingle()
  if (!profile || !['analyst', 'admin', 'super_admin'].includes(profile.role)) redirect(roleHomePath(profile?.role))
  const { data, error } = await supabase.rpc('get_zoe_analytics')
  const stats = error ? null : data as Analytics
  const values = [
    ['Commandes', stats?.orders_total ?? '—'],
    ['Commandes payées', stats?.orders_paid ?? '—'],
    ['Chiffre d’affaires brut', stats ? (stats.revenue_cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) : '—'],
    ['Tickets reçus', stats?.tickets_total ?? '—'],
    ['Tickets ouverts', stats?.tickets_open ?? '—'],
    ['Offres actives', stats?.plans_active ?? '—'],
  ] as const
  return <main className="admin-layout"><aside className="admin-sidebar"><Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={17} fill="currentColor"/></span><span>zoe<span className="brand-light">stream</span></span></Link><p className="admin-label">ESPACE DE GESTION</p><AdminNavigation role={profile.role} active="/admin/analytics"/><p className="admin-label">COMPTE</p><Link className="admin-link" href="/account">Mon espace</Link></aside><section className="admin-content"><div className="admin-topbar"><span>Administration&nbsp; / &nbsp;Statistiques agrégées</span><span>{profile.display_name || user.email} · {profile.role.replace('_', ' ')}</span></div><h1><ChartNoAxesCombined size={23}/> Statistiques</h1><p className="admin-subtitle">Données agrégées uniquement. Les comptes analyste n’ont pas accès aux commandes ou tickets individuels.</p>{error && <p className="auth-error" role="status">Les statistiques sont momentanément indisponibles.</p>}<div className="admin-stats">{values.map(([label, value]) => <div className="stat-card" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></section></main>
}
