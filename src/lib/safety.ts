import { db } from '../db'

/** Ask the browser not to evict our IndexedDB data under storage pressure. */
export async function requestPersistence() {
  try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) return await navigator.storage.persist() } catch { /* unsupported */ }
  return navigator.storage?.persisted ? navigator.storage.persisted() : false
}
export const BACKUP_KEY = 'lastBackupAt'
export const BACKUP_EVERY_DAYS = 7
export const markBackup = () => db.settings.put({ key: BACKUP_KEY, value: Date.now() })
export async function backupDue(hasData: boolean, now = Date.now()) {
  if (!hasData) return false
  const last = (await db.settings.get(BACKUP_KEY))?.value as number | undefined
  return !last || now - last > BACKUP_EVERY_DAYS * 86400_000
}
export async function exportBackup() {
  const data = { app: 'lifeos', version: 1, exportedAt: new Date().toISOString(), tasks: await db.tasks.toArray(), habits: await db.habits.toArray(), habitLogs: await db.habitLogs.toArray(), goals: await db.goals.toArray() }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  a.download = `lifeos-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click()
  await markBackup()
}
