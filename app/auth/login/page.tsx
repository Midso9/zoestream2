import { AuthForm } from '@/components/auth-form'
import Link from 'next/link'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ mode?: string; plan?: string; error?: string; next?: string }> }) {
  const params = await searchParams
  const requestedNext = params.next
  const nextPath = requestedNext?.startsWith('/') && !requestedNext.startsWith('//') && !requestedNext.includes('\\') ? requestedNext : undefined
  const adminAccess = nextPath === '/admin' || nextPath?.startsWith('/admin/') === true
  return <main className="auth-page"><aside className="auth-aside"><Link className="brand" href="/"><span className="brand-mark">Z</span><span>zoe<span className="brand-light">stream</span></span></Link><div><span className="eyebrow eyebrow-cyan">VOTRE ESPACE, EN TOUTE SIMPLICITÉ</span><h1>Le divertissement<br/><span>à votre rythme.</span></h1><p>Connectez-vous pour suivre vos commandes, retrouver vos accès et échanger avec notre équipe.</p></div><span className="auth-aside-bottom">© 2026 Zoe Stream</span></aside><section className="auth-panel"><AuthForm initialMode={adminAccess ? 'login' : params.mode === 'signup' ? 'signup' : 'login'} planId={params.plan} nextPath={nextPath} errorCode={params.error} adminAccess={adminAccess}/></section></main>
}
