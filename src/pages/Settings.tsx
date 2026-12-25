import { useRef } from 'react'
import { db } from '../db'
import { useUI, applyTheme } from '../store/ui'
import { cn } from '../lib/cn'
import { useEffect, useState } from 'react'
import { useSync } from '../store/sync'
import { syncConfigured } from '../lib/supabase'
import { exportBackup, BACKUP_TABLES } from '../lib/safety'
import { requestPersistence } from '../lib/safety'

function Account() {
  const { session, state, lastSyncedAt, error, signIn, signUp, signOut, syncNow } = useSync()
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [msg, setMsg] = useState<string | null>(null); const [busy, setBusy] = useState(false)
  const input = 'h-12 rounded-full bg-sf2 px-5 font-semibold'
  const btn = 'h-12 px-5 rounded-full font-extrabold text-sm'
  if (!syncConfigured) return (
    <p className="text-mu text-sm font-semibold">Sync is off because no server is configured. Follow SETUP.md to connect a free Supabase project, then you can sign in on your phone and laptop and see the same data.</p>
  )
  if (session) return (
    <div className="flex flex-col gap-3">
      <p className="font-bold">Signed in as {session.user.email}</p>
      <p className="text-mu text-sm font-semibold">{state === 'syncing' ? 'Syncing…' : state === 'error' ? `Sync problem: ${error}` : state === 'offline' ? 'Offline. Changes will sync when you are back online.' : lastSyncedAt ? `Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}` : 'Waiting for first sync'}</p>
      <div className="flex gap-2 flex-wrap"><button onClick={syncNow} className={`${btn} bg-lime text-[#1F1F1F]`}>Sync now</button><button onClick={signOut} className={`${btn} bg-sf2`}>Sign out</button></div>
    </div>
  )
  const go = async (up: boolean) => { setBusy(true); setMsg(await (up ? signUp : signIn)(email, pw)); setBusy(false) }
  return (
    <form onSubmit={(e) => { e.preventDefault(); go(false) }} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-bold">Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} /></label>
      <label className="flex flex-col gap-1 text-sm font-bold">Password<input type="password" required minLength={8} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className={input} /></label>
      {msg && <p role="alert" className="text-sm font-bold text-danger">{msg}</p>}
      <div className="flex gap-2 flex-wrap"><button disabled={busy} className={`${btn} bg-[#232323] text-[#F2F2EE]`}>Sign in</button><button type="button" disabled={busy} onClick={() => go(true)} className={`${btn} bg-sf2`}>Create account</button></div>
      <p className="text-mu text-xs font-semibold">Your existing tasks on this device are uploaded after you sign in.</p>
    </form>
  )
}

export function Settings() {
  const [persisted, setPersisted] = useState<boolean | null>(null)
  useEffect(() => { requestPersistence().then(setPersisted) }, [])
  const { theme, setTheme, name, setName, currency, setCurrency } = useUI()
  const file = useRef<HTMLInputElement>(null)
  const exportData = exportBackup
  const importData = async (f: File) => {
    const d = JSON.parse(await f.text())
    if (d.app !== 'lifeos' || !Array.isArray(d.tasks)) return alert('This is not a LifeOS backup file.')
    for (const [key, table] of Object.entries(BACKUP_TABLES())) if (Array.isArray(d[key])) await (table as { bulkPut(r: unknown[]): Promise<unknown> }).bulkPut(d[key])
  }
  const card = 'rounded-[32px] bg-sf p-6 flex flex-col gap-4'
  const btn = 'h-12 px-5 rounded-full font-extrabold text-sm'
  return (
    <div className="flex flex-col gap-5 max-w-2xl">
      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Settings</h1>
      <section className={card} aria-label="Appearance">
        <h2 className="text-xl font-extrabold">Appearance</h2>
        <div role="radiogroup" aria-label="Theme" className="flex gap-2 flex-wrap">
          {(['light', 'dark', 'system'] as const).map((t) => (
            <button key={t} role="radio" aria-checked={theme === t} onClick={() => { setTheme(t); applyTheme(t) }}
              className={cn(btn, 'capitalize', theme === t ? 'bg-lime text-[#1F1F1F]' : 'bg-sf2')}>{t}</button>
          ))}
        </div>
        <label className="flex flex-col gap-1 font-bold text-sm">Your name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional" className="h-12 rounded-full bg-sf2 px-5 font-semibold" />
        </label>
        <label className="flex flex-col gap-1 font-bold text-sm">Currency (for Projects and Wish list)
          <input value={currency} onChange={(e) => setCurrency(e.target.value)} maxLength={4} className="h-12 rounded-full bg-sf2 px-5 font-semibold w-32" />
        </label>
      </section>
      <section className={card} aria-label="Account and sync">
        <h2 className="text-xl font-extrabold">Account and sync</h2>
        <Account />
      </section>
      <section className={card} aria-label="Reminders">
        <h2 className="text-xl font-extrabold">Reminders</h2>
        <p className="text-mu text-sm font-semibold">Get a heads-up 10 minutes before a scheduled task, while LifeOS is open. Phone push notifications need the account and sync phase.</p>
        <button onClick={() => 'Notification' in window ? Notification.requestPermission() : alert('Notifications are not supported in this browser.')} className={cn(btn, 'bg-[#232323] text-[#F2F2EE] self-start')}>Allow browser notifications</button>
      </section>
      <section className={card} aria-label="Your data">
        <h2 className="text-xl font-extrabold">Your data</h2>
        <p className="text-mu text-sm font-semibold">Everything is stored on this device first and works offline. {persisted === true ? 'Your browser has agreed to keep this data.' : persisted === false ? 'Your browser may clear this data if storage runs low, so keep backups or sign in to sync.' : ''} Export a backup any time.</p>
        <div className="flex gap-2 flex-wrap">
          <button onClick={exportData} className={cn(btn, 'bg-[#232323] text-[#F2F2EE]')}>Export backup (JSON)</button>
          <button onClick={() => file.current?.click()} className={cn(btn, 'bg-sf2')}>Import backup</button>
          <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
        </div>
      </section>
    </div>
  )
}
