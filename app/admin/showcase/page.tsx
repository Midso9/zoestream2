import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, CirclePlay, PanelsTopLeft } from 'lucide-react'
import { AdminNavigation, roleHomePath } from '@/components/admin-navigation'
import { ShowcaseManager } from '@/components/admin/showcase-manager'
import { createClient } from '@/lib/supabase/server'
import { getShowcaseItems } from '@/lib/showcase-storage'

export default async function AdminShowcasePage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const [{ saved, error }, supabase] = await Promise.all([searchParams, createClient()])
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=%2Fadmin%2Fshowcase')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !['admin', 'super_admin'].includes(profile.role)) redirect(roleHomePath(profile?.role))
  const items = await getShowcaseItems()

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <Link className="brand" href="/"><span className="brand-mark"><CirclePlay size={17} fill="currentColor" /></span><span>zoe<span className="brand-light">stream</span></span></Link>
        <p className="admin-label">ESPACE DE GESTION</p>
        <AdminNavigation role={profile.role} active="/admin/showcase" />
      </aside>
      <section className="admin-content">
        <div className="admin-topbar"><Link className="back-home" href="/admin"><ArrowLeft size={13} /> Tableau de bord</Link><span>{profile.role.replace('_', ' ')}</span></div>
        <h1><PanelsTopLeft size={26} /> Sélection d’accueil</h1>
        <p className="admin-subtitle">Mets en avant les trois contenus du moment. Chaque case met à jour sa vignette et son passage dans le carrousel.</p>
        {saved === '1' && <p className="auth-success" role="status">La sélection a été mise à jour sur la page d’accueil.</p>}
        {error && <p className="auth-error" role="alert">{error === 'invalid' ? 'Vérifie les champs et le format du fichier.' : 'La sélection n’a pas pu être enregistrée. Réessaie dans un instant.'}</p>}
        <div className="showcase-editor-intro"><span><CirclePlay size={17} /></span><p>Les trois cases tournent automatiquement dans la grande zone « À la une ». Remplace une image par une courte vidéo quand un sujet fait le buzz.</p></div>
        <ShowcaseManager items={items} />
      </section>
    </main>
  )
}
