export const AISLES = ['Produce', 'Dairy & eggs', 'Meat & fish', 'Bakery', 'Pantry', 'Frozen', 'Household', 'Other'] as const

/** "2 kg rice" -> { qty: "2 kg", name: "rice" }; "milk x2" -> { qty: "2", name: "milk" }. No quantity -> qty undefined. */
export function parseGroceryInput(input: string): { name: string; qty?: string } {
  const t = input.trim().replace(/\s+/g, ' ')
  const lead = t.match(/^(\d+(?:[.,]\d+)?)\s?(kg|g|l|ml|pcs|pc|x|dozen)?\s+(.+)$/i)
  if (lead) return { qty: lead[2] && lead[2].toLowerCase() !== 'x' ? `${lead[1]} ${lead[2]}` : lead[1], name: lead[3] }
  const trail = t.match(/^(.+?)\s+(?:x|×)\s?(\d+)$/i)
  if (trail) return { qty: trail[2], name: trail[1] }
  return { name: t }
}
