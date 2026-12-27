'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, LoaderCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type AuthMode = 'login' | 'signup' | 'verify'

export function AuthForm({ initialMode, planId, nextPath, errorCode }: { initialMode: 'login' | 'signup'; planId?: string; nextPath?: string; errorCode?: string }) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(errorCode ? { type: 'error', text: errorCode === 'login' ? 'Connectez-vous pour continuer.' : 'La confirmation n’a pas abouti. Connectez-vous ou demandez un nouvel e-mail.' } : null)
  const router = useRouter()
  const destinationPath = planId ? `/checkout?plan=${encodeURIComponent(planId)}` : nextPath ?? '/account'
  const postAuthPath = `/auth/continue?next=${encodeURIComponent(destinationPath)}`

  function getConfirmationRedirectUrl() {
    const url = new URL(process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}/auth/callback`)
    url.searchParams.set('next', postAuthPath)
    return url.toString()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage(null)
    const supabase = createClient()
    try {
      if (mode === 'verify') {
        const { error } = await supabase.auth.verifyOtp({ email, token: verificationCode, type: 'signup' })
        if (error) {
          setMessage({ type: 'error', text: /rate|limit/i.test(error.message) ? 'Trop de tentatives. Réessayez un peu plus tard.' : 'Ce code est invalide ou expiré. Vérifiez le code reçu ou demandez-en un nouveau.' })
        } else {
          router.replace(postAuthPath)
          router.refresh()
        }
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: getConfirmationRedirectUrl(),
            data: { display_name: name.trim() },
          },
        })
        if (error) {
          const text = /password/i.test(error.message) ? 'Choisissez un mot de passe plus robuste.' : /rate|limit/i.test(error.message) ? 'Trop de tentatives. Réessayez un peu plus tard.' : 'La création du compte n’a pas abouti. Vérifiez les informations puis réessayez.'
          setMessage({ type: 'error', text })
        } else if (!data.session) {
          setMode('verify')
          setMessage({ type: 'success', text: 'Un e-mail de confirmation a été envoyé. Ouvrez son lien ou saisissez le code s’il apparaît dans le message.' })
        } else {
          router.replace(postAuthPath)
          router.refresh()
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
          const text = /confirm/i.test(error.message) ? 'Confirmez votre adresse e-mail à partir du message reçu pour activer votre compte.' : /rate|limit/i.test(error.message) ? 'Trop de tentatives. Réessayez un peu plus tard.' : 'Adresse e-mail ou mot de passe incorrect.'
          setMessage({ type: 'error', text })
        } else {
          router.replace(postAuthPath)
          router.refresh()
        }
      }
    } catch {
      setMessage({ type: 'error', text: 'Un problème inattendu est survenu. Réessayez dans quelques instants.' })
    } finally {
      setBusy(false)
    }
  }

  async function resendCode() {
    setBusy(true)
    setMessage(null)
    try {
      const { error } = await createClient().auth.resend({ type: 'signup', email })
      setMessage(error
        ? { type: 'error', text: /rate|limit/i.test(error.message) ? 'Trop de tentatives. Réessayez un peu plus tard.' : 'Impossible de renvoyer l’e-mail pour le moment.' }
        : { type: 'success', text: 'Un nouvel e-mail de confirmation vient d’être envoyé.' })
    } catch {
      setMessage({ type: 'error', text: 'Impossible de renvoyer l’e-mail pour le moment.' })
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'verify' ? 'Vérifiez votre e-mail' : mode === 'signup' ? 'Créer votre compte' : 'Ravi de vous revoir'
  const description = mode === 'verify'
    ? `Ouvrez le lien de confirmation envoyé à ${email}, ou saisissez le code si l’e-mail en affiche un.`
    : mode === 'signup'
      ? 'Créez votre espace pour suivre vos commandes et retrouver vos accès.'
      : 'Connectez-vous pour retrouver votre espace Zoe Stream.'

  return <div className="auth-form"><Link className="back-home" href="/"><ArrowLeft size={14}/> Retour au site</Link><h2>{title}</h2><p>{description}</p>{message && <div className={message.type === 'success' ? 'auth-success' : 'auth-error'} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</div>}<form onSubmit={submit}>
    {mode === 'signup' && <div className="form-field"><label htmlFor="name">Nom affiché</label><input id="name" name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} /></div>}
    {mode !== 'verify' && <div className="form-field"><label htmlFor="email">Adresse e-mail</label><input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} /></div>}
    {mode === 'verify' ? <div className="form-field"><label htmlFor="verification-code">Code de confirmation (si présent)</label><input id="verification-code" name="verification-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" value={verificationCode} onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6))} required minLength={6} maxLength={6} aria-describedby="verification-hint"/><span id="verification-hint" className="auth-code-hint">Le code contient 6 chiffres. Vous pouvez aussi ouvrir le lien dans l’e-mail.</span></div> : <div className="form-field"><label htmlFor="password">Mot de passe</label><input id="password" name="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={mode === 'signup' ? 8 : 1} maxLength={128} /></div>}
    <button className="button button-cyan auth-submit" type="submit" disabled={busy}>{busy && <LoaderCircle size={15} className="animate-spin"/>}{mode === 'verify' ? 'Confirmer mon adresse' : mode === 'signup' ? 'Créer mon compte' : 'Se connecter'}</button>
    </form>{mode === 'verify' ? <><p className="auth-switch">Pas reçu l’e-mail ? <button type="button" onClick={resendCode} disabled={busy}>Renvoyer l’e-mail</button></p><p className="auth-switch"><button type="button" onClick={() => { setMode('signup'); setVerificationCode(''); setMessage(null) }}>Modifier l’adresse e-mail</button></p></> : <p className="auth-switch">{mode === 'signup' ? 'Vous avez déjà un compte ? ' : 'Pas encore de compte ? '}<button type="button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setMessage(null) }}>{mode === 'signup' ? 'Se connecter' : 'Créer un compte'}</button></p>}<p className="auth-legal">En continuant, vous acceptez nos <Link href="/legal">conditions d’utilisation</Link> et notre <Link href="/privacy">politique de confidentialité</Link>.</p></div>
}
