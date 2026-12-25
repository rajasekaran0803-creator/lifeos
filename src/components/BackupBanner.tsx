import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { backupDue, exportBackup, markBackup } from '../lib/safety'
import { useSync } from '../store/sync'

/** Reminds you to export a backup weekly. Hidden for signed-in users, whose data is already on the server. */
export function BackupBanner() {
  const count = useLiveQuery(async () => (await db.tasks.count()) + (await db.habits.count()) + (await db.goals.count()) + (await db.groceryItems.count()) + (await db.movies.count()) + (await db.projects.count()) + (await db.notes.count()) + (await db.journal.count()) + (await db.goodThings.count()) + (await db.learning.count()) + (await db.wishes.count()) + (await db.workouts.count()) + (await db.workoutPlans.count()) + (await db.expenses.count()), [], 0)
  const signedIn = useSync((s) => !!s.session)
  const [due, setDue] = useState(false)
  useEffect(() => { backupDue(count > 0).then(setDue) }, [count])
  if (!due || signedIn) return null
  return (
    <div role="region" aria-label="Backup reminder" className="rounded-[28px] sm:rounded-full bg-amber text-[#1F1F1F] px-5 py-3 mb-4 flex sm:items-center gap-3 flex-wrap text-sm font-bold">
      <span className="basis-full sm:basis-0 sm:flex-1">Your data lives only in this browser. Save a backup so you can restore it if the browser clears it.</span>
      <button onClick={async () => { await exportBackup(); setDue(false) }} className="h-10 px-4 rounded-full bg-[#232323] text-[#F2F2EE] font-extrabold">Save backup</button>
      <button onClick={async () => { await markBackup(); setDue(false) }} className="h-10 px-4 rounded-full bg-white/60 font-extrabold">Later</button>
    </div>
  )
}
