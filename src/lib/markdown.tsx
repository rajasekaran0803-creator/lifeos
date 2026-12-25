import type { ReactNode } from 'react'

export interface MdHandlers { onToggle: (line: number) => void; onWiki: (title: string) => void; wikiExists: (title: string) => boolean }

/** Small, safe renderer: builds React elements only (no HTML injection). Supports headings, lists, checklists, quotes, code, bold, italic, `code`, links and [[note links]]. */
function inline(text: string, h: MdHandlers, key: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g
  let last = 0, i = 0, m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const t = m[0], k = `${key}-${i++}`
    if (t.startsWith('[[')) {
      const title = t.slice(2, -2).trim(), ok = h.wikiExists(title)
      out.push(<button key={k} onClick={() => h.onWiki(title)} className={`px-2 rounded-full font-extrabold ${ok ? 'bg-lime text-[#1F1F1F]' : 'bg-amber text-[#1F1F1F]'}`} title={ok ? 'Open note' : 'Create note'}>{title}</button>)
    } else if (t.startsWith('**')) out.push(<strong key={k}>{t.slice(2, -2)}</strong>)
    else if (t.startsWith('`')) out.push(<code key={k} className="px-1.5 rounded bg-sf2 font-mono text-[0.9em]">{t.slice(1, -1)}</code>)
    else if (t.startsWith('[')) { const mm = t.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/)!; out.push(<a key={k} href={mm[2]} target="_blank" rel="noopener noreferrer" className="underline font-bold">{mm[1]}</a>) }
    else out.push(<em key={k}>{t.slice(1, -1)}</em>)
    last = m.index + t.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function renderMarkdown(src: string, h: MdHandlers): ReactNode {
  const lines = src.split('\n'), out: ReactNode[] = []
  let i = 0
  while (i < lines.length) {
    const l = lines[i], k = `b${i}`
    if (l.startsWith('```')) {
      const buf: string[] = []; const start = i; i++
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++])
      i++; out.push(<pre key={k + start} className="rounded-3xl bg-ink text-[#F2F2EE] p-4 text-sm font-mono overflow-x-auto my-2">{buf.join('\n')}</pre>); continue
    }
    const hd = l.match(/^(#{1,3})\s+(.*)$/)
    if (hd) { const sz = ['text-2xl', 'text-xl', 'text-lg'][hd[1].length - 1]; out.push(<h3 key={k} className={`${sz} font-extrabold mt-3 mb-1`}>{inline(hd[2], h, k)}</h3>); i++; continue }
    const cb = l.match(/^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/)
    if (cb) {
      const line = i, done = cb[1] !== ' '
      out.push(<div key={k} className="flex items-center gap-3 min-h-11"><button role="checkbox" aria-checked={done} aria-label={cb[2]} onClick={() => h.onToggle(line)} className={`w-7 h-7 rounded-lg border-2 border-current grid place-items-center shrink-0 ${done ? 'bg-[#232323] text-lime border-transparent' : ''}`}>{done && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>}</button><span className={done ? 'line-through opacity-60' : ''}>{inline(cb[2], h, k)}</span></div>)
      i++; continue
    }
    const li = l.match(/^\s*([-*]|\d+\.)\s+(.*)$/)
    if (li) { out.push(<div key={k} className="flex gap-2 pl-2"><span className="font-bold">{/\d/.test(li[1]) ? li[1] : '•'}</span><span>{inline(li[2], h, k)}</span></div>); i++; continue }
    if (l.startsWith('> ')) { out.push(<blockquote key={k} className="border-l-4 border-lime pl-4 italic opacity-80 my-1">{inline(l.slice(2), h, k)}</blockquote>); i++; continue }
    if (!l.trim()) { out.push(<div key={k} className="h-2" />); i++; continue }
    out.push(<p key={k} className="leading-relaxed">{inline(l, h, k)}</p>); i++
  }
  return out
}

/** Flip `- [ ]` / `- [x]` on one line of the source text. */
export function toggleCheckbox(src: string, line: number): string {
  const lines = src.split('\n')
  lines[line] = lines[line].replace(/\[( |x|X)\]/, (_, c) => (c === ' ' ? '[x]' : '[ ]'))
  return lines.join('\n')
}
/** Titles linked with [[...]] in a body. */
export const wikiLinks = (body: string) => [...body.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1].trim())
