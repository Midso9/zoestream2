import Link from 'next/link'
import { BadgeEuro, Headset, LayoutDashboard, Package, ChartNoAxesCombined, Users, Settings2, MessageSquareText, PanelsTopLeft, Send } from 'lucide-react'

type Role = 'support' | 'commercial' | 'analyst' | 'admin' | 'super_admin'
type NavigationItem = { label: string; href: string; icon: typeof LayoutDashboard; roles: Role[] }

const items: NavigationItem[] = [
  { label: 'Vue d’ensemble', href: '/admin', icon: LayoutDashboard, roles: ['admin', 'super_admin'] },
  { label: 'Commandes', href: '/admin/orders', icon: Package, roles: ['admin', 'super_admin'] },
  { label: 'Outils du site', href: '/admin/site', icon: Settings2, roles: ['admin', 'super_admin'] },
  { label: 'Sélection d’accueil', href: '/admin/showcase', icon: PanelsTopLeft, roles: ['admin', 'super_admin'] },
  { label: 'Telegram', href: '/admin/telegram', icon: Send, roles: ['admin', 'super_admin'] },
  { label: 'Offres & tarifs', href: '/admin/offers', icon: BadgeEuro, roles: ['commercial', 'admin', 'super_admin'] },
  { label: 'Support', href: '/admin/support', icon: Headset, roles: ['support', 'admin', 'super_admin'] },
  { label: 'Discussions', href: '/admin/discussions', icon: MessageSquareText, roles: ['support', 'commercial', 'analyst', 'admin', 'super_admin'] },
  { label: 'Statistiques', href: '/admin/analytics', icon: ChartNoAxesCombined, roles: ['analyst', 'admin', 'super_admin'] },
  { label: 'Utilisateurs', href: '/admin/users', icon: Users, roles: ['super_admin'] },
]

export function AdminNavigation({ role, active }: { role: string; active: string }) {
  return <nav aria-label="Navigation de gestion">{items.filter((item) => item.roles.includes(role as Role)).map(({ label, href, icon: Icon }) => <Link className={active === href ? 'admin-link active' : 'admin-link'} href={href} key={href}><Icon aria-hidden="true"/><span>{label}</span></Link>)}</nav>
}

export function roleHomePath(role: string | undefined) {
  if (role === 'support') return '/admin/support'
  if (role === 'commercial') return '/admin/offers'
  if (role === 'analyst') return '/admin/analytics'
  if (role === 'admin' || role === 'super_admin') return '/admin'
  return '/account'
}
