import { useState } from 'react'
import { useSync } from '../store/sync'
import { Logo } from '../components/Logo'
import { Icon } from '../components/Icon'
import { cn } from '../lib/cn'

type Mode = 'signin' | 'signup' | 'forgot' | 'recovery'
const field = 'h-12 w-full rounded-full bg-sf border border-bd px-5 font-semibold'

export function Splash() {
  return <div className="min-h-full grid place-items-center" role="status" aria-label="Loading"><Logo size={72} title="LifeOS" /></div>
}

export function Login({ recovery = false }: { recovery?: boolean }) {
  const { signIn, signUp, resetPassword, setNewPassword, skipLogin } = useSync()
  const [mode, setMode] = useState<Mode>(recovery ? 'recovery' : 'signin')
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [show, setShow] = useState(false)
  const [err, setErr] = useState<string | null>(null); const [info, setInfo] = useState<string | null>(null); const [busy, setBusy] = useState(false)
  const title = { signin: 'Welcome back', signup: 'Create your account', forgot: 'Reset your password', recovery: 'Choose a new password' }[mode]
  const friendly = (m: string | null) => (m && /failed to fetch|network/i.test(m) ? 'Could not reach the server. Check your connection and try again.' : m)
  const go = (m: Mode) => { setMode(m); setErr(null); setInfo(null) }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null); setInfo(null)
    if (!navigator.onLine) return setErr('You are offline. Connect to the internet to sign in, or continue without an account.')
    setBusy(true)
    try {
      if (mode === 'signin') setErr(friendly(await signIn(email.trim(), pw)))
      else if (mode === 'signup') { const m = await signUp(email.trim(), pw); if (m) (m.startsWith('Check your email') ? setInfo : setErr)(friendly(m) ?? m) }
      else if (mode === 'forgot') { const m = await resetPassword(email.trim()); m ? setErr(friendly(m)) : setInfo('If that email has an account, a reset link is on its way.') }
      else setErr(friendly(await setNewPassword(pw)))
    } catch (x) { setErr(friendly(x instanceof Error ? x.message : String(x))) } finally { setBusy(false) }
  }
  const needPw = mode !== 'forgot'
  return (
    <main className="min-h-full grid place-items-center px-4 py-10">
      <div className="w-full max-w-sm flex flex-col items-center gap-2">
        <Logo size={72} title="LifeOS" />
        <p className="text-3xl font-extrabold tracking-tight">LifeOS</p>
        <p className="text-mu font-semibold text-sm text-center mb-3">Your whole life in one place</p>
        <form onSubmit={submit} className="w-full rounded-[32px] bg-sf border border-bd p-6 flex flex-col gap-3" aria-labelledby="login-title">
          <h1 id="login-title" className="text-xl font-extrabold text-center">{title}</h1>
          {mode !== 'recovery' && <label className="flex flex-col gap-1 text-sm font-bold">Email
            <input type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className={cn(field, 'bg-sf2 border-transparent')} /></label>}
          {needPw && <label className="flex flex-col gap-1 text-sm font-bold">{mode === 'recovery' ? 'New password' : 'Password'}
            <span className="relative block">
              <input type={show ? 'text' : 'password'} required minLength={8} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={pw} onChange={(e) => setPw(e.target.value)} className={cn(field, 'bg-sf2 border-transparent pr-14')} />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="absolute right-1 top-0 w-11 h-12 grid place-items-center rounded-full text-mu"><Icon n={show ? 'eyeoff' : 'eye'} size={18} /></button>
            </span>
            {mode !== 'signin' && <span className="text-xs font-semibold text-mu">At least 8 characters</span>}</label>}
          <p role="alert" aria-live="assertive" className={cn('text-sm font-bold text-danger dark:text-[#FCA5A5]', !err && 'sr-only')}>{err}</p>
          {info && <p role="status" className="text-sm font-bold rounded-3xl bg-lime/40 p-3">{info}</p>}
          <button disabled={busy} className="h-12 rounded-full btn-primary font-extrabold disabled:opacity-60">{busy ? 'Please wait…' : { signin: 'Sign in', signup: 'Create account', forgot: 'Send reset link', recovery: 'Save password' }[mode]}</button>
          {mode === 'signin' && <>
            <button type="button" onClick={() => go('signup')} className="h-12 rounded-full btn-secondary font-extrabold">Create account</button>
            <button type="button" onClick={() => go('forgot')} className="text-sm font-extrabold underline min-h-11">Forgot password?</button></>}
          {(mode === 'signup' || mode === 'forgot') && <button type="button" onClick={() => go('signin')} className="h-12 rounded-full btn-secondary font-extrabold">{mode === 'signup' ? 'I already have an account' : 'Back to sign in'}</button>}
        </form>
        {mode !== 'recovery' && <>
          <button onClick={skipLogin} className="text-sm font-extrabold underline min-h-11 mt-2">Use without an account</button>
          <p className="text-xs font-semibold text-mu text-center max-w-xs">Without an account your data stays on this device. Sign in any time from Settings to sync your phone and laptop.</p></>}
      </div>
    </main>
  )
}
