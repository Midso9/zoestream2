import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CirclePlay, ShieldCheck } from 'lucide-react'
import { AdminNavigation, roleHomePath } from '@/components/admin-navigation'
import { assignUserRole } from '@/app/admin/actions'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const roles = [
  ['customer', 'Client'], ['support', 'Support'], ['commercial', 'Commercial'],
  ['analyst', 'Analyste'], ['admin', 'Administrateur'], ['super_admin', 'Super-administrateur'],
] as const

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { error, saved } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role, display_name').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'super_admin') redirect(roleHomePath(profile?.role))
  const { data: profiles, error: profilesError } = await supabase.from('profiles').select('id,display_name,role,created_at').order('created_at', { ascending: false }).limit(100)
  const admin = createAdminClient()
  const emailByUser = new Map<string, string>()
  await Promise.all((profiles ?? []).map(async (person) => {
    const { data } = await admin.auth.admin.getUserById(person.id)
    if (data.user?.email) emailByUser.set(person.id, data.user.email)
  }))
  return <main className="admin-layout"><aside className="admin-sidebar"><Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={17} fill="currentColor"/></span><span>zoe<span className="brand-light">stream</span></span></Link><p className="admin-label">ESPACE DE GESTION</p><AdminNavigation role={profile.role} active="/admin/users"/><p className="admin-label">COMPTE</p><Link className="admin-link" href="/account">Mon espace</Link></aside><section className="admin-content"><div className="admin-topbar"><span>Administration&nbsp; / &nbsp;Utilisateurs</span><span>{profile.display_name || user.email} · super-admin</span></div><h1><ShieldCheck size={22}/> Utilisateurs & rôles</h1><p className="admin-subtitle">Les rôles sont attribués côté serveur. Les nouvelles inscriptions restent au rôle client.</p>{error && <p className="auth-error" role="alert">{error === 'self' ? 'Pour modifier votre propre rôle, demandez à un autre super-administrateur.' : 'Le rôle n’a pas pu être modifié.'}</p>}{saved && <p className="auth-success" role="status">Le rôle a été mis à jour.</p>}{profilesError && <p className="auth-error" role="status">La liste des utilisateurs est momentanément indisponible.</p>}<section className="admin-panel"><h2>Comptes récents</h2>{profiles?.length ? profiles.map((person) => <article className="admin-order-card" key={person.id}><div className="admin-order-summary"><span><b>{emailByUser.get(person.id) ?? person.display_name ?? 'Compte utilisateur'}</b><small>{person.display_name || 'Sans nom affiché'} · Créé le {new Date(person.created_at).toLocaleDateString('fr-FR')}</small></span><form className="admin-status-form" action={assignUserRole}><input type="hidden" name="userId" value={person.id}/><label htmlFor={`role-${person.id}`}>Rôle</label><select id={`role-${person.id}`} name="role" defaultValue={person.role}>{roles.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select><button className="button button-outline" type="submit">Enregistrer</button></form></div></article>) : <div className="admin-empty">Aucun profil à afficher.</div>}</section></section></main>
}
