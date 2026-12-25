import { db, newId, type GroceryItem, type Movie } from './index'

const now = () => Date.now()

export async function addGrocery(name: string, category: string, qty?: string) {
  const t = now()
  const g: GroceryItem = { id: newId(), name: name.trim(), qty, category, checked: false, createdAt: t, updatedAt: t, dirty: 1 }
  await db.groceryItems.add(g); return g
}
export const updateGrocery = (id: string, p: Partial<GroceryItem>) => db.groceryItems.update(id, { ...p, updatedAt: now(), dirty: 1 })
export const toggleGrocery = (g: GroceryItem) => updateGrocery(g.id, { checked: !g.checked, checkedAt: g.checked ? undefined : now() })
export const deleteGrocery = (id: string) => updateGrocery(id, { deletedAt: now() })
export const restoreGrocery = (id: string) => updateGrocery(id, { deletedAt: undefined })
/** Soft-deletes every checked item and returns their ids so the caller can offer Undo. */
export async function clearChecked() {
  const done = await db.groceryItems.filter((g) => g.checked && !g.deletedAt).toArray()
  for (const g of done) await deleteGrocery(g.id)
  return done.map((g) => g.id)
}

export async function addMovie(title: string, kind: Movie['kind'], year?: number) {
  const t = now()
  const m: Movie = { id: newId(), title: title.trim(), kind, year, status: 'want', createdAt: t, updatedAt: t, dirty: 1 }
  await db.movies.add(m); return m
}
export const updateMovie = (id: string, p: Partial<Movie>) => db.movies.update(id, { ...p, updatedAt: now(), dirty: 1 })
export const markWatched = (id: string, rating?: number) => updateMovie(id, { status: 'watched', rating, watchedAt: now() })
export const moveToWant = (id: string) => updateMovie(id, { status: 'want', rating: undefined, watchedAt: undefined })
export const deleteMovie = (id: string) => updateMovie(id, { deletedAt: now() })
export const restoreMovie = (id: string) => updateMovie(id, { deletedAt: undefined })
