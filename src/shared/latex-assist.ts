import { latexRelativePath, latexTextExtensions } from './latex'

export const latexAssistIntents = ['chat', 'fix', 'proofread', 'snippet', 'literature', 'vision', 'review'] as const
export type LatexAssistIntent = typeof latexAssistIntents[number]
export type LatexProposalMode = 'replace' | 'append' | 'create'
export type LatexProposalStatus = 'pending' | 'kept' | 'reverted' | 'dismissed'

export interface LatexProposal {
  id: string
  file: string
  summary: string
  before: string
  after: string
  mode: LatexProposalMode
  inserted: string
  status: LatexProposalStatus
}

export interface LatexAssistMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  proposals: LatexProposal[]
  createdAt: string
}

export interface LatexAssistTranscript {
  messages: LatexAssistMessage[]
}

export interface LatexAssistDiagnostic {
  file: string
  line: number
  message: string
}

export interface LatexAssistRequest {
  projectId: string
  prompt: string
  file: string
  text: string
  selection: string
  line: number
  intent: LatexAssistIntent
  image?: string
  diagnostic?: LatexAssistDiagnostic
}

export interface PlannedLatexChange {
  next: string
  mode: LatexProposalMode
  inserted: string
}

const encoder = new TextEncoder()
export function latexBytes(value: string): number { return encoder.encode(value).length }

export function clipText(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) + '…' : value
}

export function latexWindow(text: string, line: number, radius = 70): { excerpt: string; startLine: number; truncated: boolean } {
  if (text.length <= 24_000) return { excerpt: text, startLine: 1, truncated: false }
  const lines = text.split('\n')
  const start = Math.max(1, Math.min(line, lines.length) - radius)
  const end = Math.min(lines.length, Math.max(line, 1) + radius)
  return { excerpt: lines.slice(start - 1, end).join('\n'), startLine: start, truncated: true }
}

export function parseLatexAssist(raw: string): { reply: string; proposals: Array<{ file: string; summary: string; before: string; after: string }> } {
  const text = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
  const fence = /```(?:json)?\s*([\s\S]*?)```/.exec(text)
  const body = fence?.[1] ?? text
  const start = body.indexOf('{')
  const end = body.lastIndexOf('}')
  if (start < 0 || end <= start) return { reply: clipText(text, 4000), proposals: [] }
  let parsed: unknown
  try { parsed = JSON.parse(body.slice(start, end + 1)) } catch { return { reply: clipText(text, 4000), proposals: [] } }
  const record = parsed as { reply?: unknown; proposals?: unknown }
  const reply = typeof record.reply === 'string' && record.reply.trim() ? clipText(record.reply.trim(), 4000) : '模型没有说明这次修改。'
  if (!Array.isArray(record.proposals)) return { reply, proposals: [] }
  const proposals = record.proposals.slice(0, 6).flatMap(item => {
    const row = item as { file?: unknown; summary?: unknown; before?: unknown; after?: unknown }
    if (typeof row.before !== 'string' || typeof row.after !== 'string' || !row.after || row.before === row.after || row.before.length > 12_000 || row.after.length > 20_000) return []
    try {
      const file = latexRelativePath(row.file)
      if (!latexTextExtensions.test(file)) return []
      return [{ file, summary: typeof row.summary === 'string' && row.summary.trim() ? clipText(row.summary.trim(), 200) : '修改文稿', before: row.before, after: row.after }]
    } catch { return [] }
  })
  return { reply, proposals }
}

export function planLatexChange(current: string | null, change: { before: string; after: string }): PlannedLatexChange {
  if (latexBytes(change.after) > 2 * 1024 * 1024) throw new Error('修改内容超过 2 MB。')
  if (change.before === change.after) throw new Error('修改前后相同。')
  if (!change.after) throw new Error('替换内容为空。')
  if (current === null) {
    if (change.before !== '') throw new Error('新文件里没有可替换的原文。')
    if (!change.after.trim()) throw new Error('新文件内容为空。')
    const next = change.after.endsWith('\n') ? change.after : change.after + '\n'
    return { next, mode: 'create', inserted: next }
  }
  if (change.before === '') {
    const lead = current.length > 0 && !current.endsWith('\n') ? '\n' : ''
    const body = change.after.endsWith('\n') ? change.after : change.after + '\n'
    const inserted = lead + body
    return { next: current + inserted, mode: 'append', inserted }
  }
  const at = current.indexOf(change.before)
  if (at < 0) throw new Error('文稿里找不到要替换的原文。')
  if (current.indexOf(change.before, at + change.before.length) >= 0) throw new Error('这段原文出现了不止一次。')
  return { next: current.slice(0, at) + change.after + current.slice(at + change.before.length), mode: 'replace', inserted: change.after }
}

export function revertLatexChange(current: string, proposal: Pick<LatexProposal, 'before' | 'mode' | 'inserted'>): string | null {
  if (proposal.mode === 'create') {
    if (current !== proposal.inserted) throw new Error('新文件已被继续修改，请用文件历史恢复。')
    return null
  }
  if (proposal.mode === 'append') {
    if (!proposal.inserted || !current.endsWith(proposal.inserted)) throw new Error('追加的内容已被继续修改，请用文件历史恢复。')
    return current.slice(0, -proposal.inserted.length)
  }
  const at = current.indexOf(proposal.inserted)
  if (at < 0 || current.indexOf(proposal.inserted, at + proposal.inserted.length) >= 0) throw new Error('写入的内容已不唯一，请用文件历史恢复。')
  return current.slice(0, at) + proposal.before + current.slice(at + proposal.inserted.length)
}

export function arxivCitationKey(arxivId: string): string {
  const id = arxivId.replace(/v\d+$/i, '')
  if (!/^(?:\d{4}\.\d{4,5}|[a-z-]+\/\d{7})$/.test(id)) throw new Error('arXiv 编号无效。')
  return 'arxiv' + id.replace(/[^a-z0-9]+/gi, '')
}

export function bibtexEscape(value: string): string {
  return value.replace(/[\\{}]/g, char => '\\' + char).replace(/\s+/g, ' ').trim()
}

export interface LatexLiteratureRecord { arxivId?: string; title: string; authors: string; date: string }

export function canonicalBibtex(papers: LatexLiteratureRecord[]): Array<{ key: string; entry: string }> {
  const seen = new Set<string>()
  const entries: Array<{ key: string; entry: string }> = []
  for (const paper of papers) {
    if (!paper.arxivId || !paper.title.trim()) continue
    let key: string
    try { key = arxivCitationKey(paper.arxivId) } catch { continue }
    if (seen.has(key)) continue
    seen.add(key)
    const id = paper.arxivId.replace(/v\d+$/i, '')
    const year = /^(\d{4})/.exec(paper.date)?.[1] ?? ''
    entries.push({ key, entry: `@article{${key},\n  title={${bibtexEscape(paper.title)}},\n  author={${bibtexEscape(paper.authors)}},\n  year={${year}},\n  eprint={${id}},\n  archivePrefix={arXiv},\n  url={https://arxiv.org/abs/${id}}\n}\n` })
  }
  return entries
}

export function bibliographyPatch(main: string, mainFile: string, bibFile: string): { before: string; after: string } | null {
  if (/\\(?:bibliography|addbibresource)\s*\{/.test(main)) return null
  const marker = '\\end{document}'
  const at = main.indexOf(marker)
  if (at < 0 || main.indexOf(marker, at + marker.length) >= 0) return null
  const mainDir = mainFile.includes('/') ? mainFile.slice(0, mainFile.lastIndexOf('/') + 1) : ''
  const relative = bibFile.startsWith(mainDir) ? bibFile.slice(mainDir.length) : bibFile
  const stem = relative.replace(/\.bib$/i, '')
  if (!stem || stem.includes('..')) return null
  return { before: marker, after: `\\bibliographystyle{plain}\n\\bibliography{${stem}}\n${marker}` }
}

export function citesUnknownArxiv(after: string, allowed: Set<string>): boolean {
  for (const match of after.matchAll(/\\cite[a-zA-Z]*\{([^}]+)\}/g)) {
    for (const key of match[1].split(',')) {
      const name = key.trim()
      if (name.startsWith('arxiv') && !allowed.has(name)) return true
    }
  }
  return false
}
