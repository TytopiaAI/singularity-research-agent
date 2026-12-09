import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { unzipSync } from 'fflate'
import { afterEach, describe, expect, it } from 'vitest'
import { LatexAssist } from '../src/main/latex-assist'
import { LatexStore } from '../src/main/latex-store'
import { arxivCitationKey, bibliographyPatch, canonicalBibtex, citesUnknownArxiv, parseLatexAssist, planLatexChange, revertLatexChange } from '../src/shared/latex-assist'

const roots: string[] = []
function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'singularity-latex-assist-'))
  roots.push(root)
  return { store: new LatexStore(root) }
}
afterEach(() => { for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true }) })

const paper = { arxivId: '2401.00001v2', title: 'A real {study}', authors: 'Ada', date: '2024-02-01' }

describe('LaTeX assist patches', () => {
  it('reads a JSON object wrapped in prose and drops unsafe proposals', () => {
    const parsed = parseLatexAssist('说明\n```json\n{"reply":"改了开头","proposals":[{"file":"main.tex","summary":"开头","before":"Hello","after":"Hi"},{"file":"../outside.tex","before":"a","after":"b"},{"file":"pic.png","before":"a","after":"b"},{"file":"main.tex","before":"","after":""}]}\n```')
    expect(parsed.reply).toBe('改了开头')
    expect(parsed.proposals).toEqual([{ file: 'main.tex', summary: '开头', before: 'Hello', after: 'Hi' }])
  })
  it('keeps a prose reply when the model does not return JSON', () => {
    expect(parseLatexAssist('这里只是说明，没有改动。').proposals).toEqual([])
  })
  it('replaces one occurrence, appends, creates, and reverts each exactly', () => {
    const replaced = planLatexChange('alpha beta alpha', { before: 'beta', after: 'gamma' })
    expect(replaced).toMatchObject({ next: 'alpha gamma alpha', mode: 'replace' })
    expect(revertLatexChange(replaced.next, { before: 'beta', mode: 'replace', inserted: replaced.inserted })).toBe('alpha beta alpha')
    expect(() => planLatexChange('alpha beta alpha', { before: 'alpha', after: 'a' })).toThrow(/不止一次/)
    const appended = planLatexChange('Line\n', { before: '', after: 'More' })
    expect(appended.mode).toBe('append')
    expect(appended.next.endsWith('More\n')).toBe(true)
    expect(revertLatexChange(appended.next, { before: '', mode: 'append', inserted: appended.inserted })).toBe('Line\n')
    const created = planLatexChange(null, { before: '', after: 'Note' })
    expect(created.mode).toBe('create')
    expect(revertLatexChange(created.next, { before: '', mode: 'create', inserted: created.inserted })).toBeNull()
    expect(() => revertLatexChange(created.next + 'x', { before: '', mode: 'create', inserted: created.inserted })).toThrow(/文件历史/)
  })
  it('builds citation keys from the retrieved record and will not invent one', () => {
    expect(arxivCitationKey(paper.arxivId)).toBe('arxiv240100001')
    const [entry] = canonicalBibtex([paper, { title: 'No id', authors: '', date: '' }, paper])
    expect(entry.key).toBe('arxiv240100001')
    expect(entry.entry).toContain('title={A real \\{study\\}}')
    expect(entry.entry).toContain('eprint={2401.00001}')
    expect(canonicalBibtex([paper, paper])).toHaveLength(1)
    expect(citesUnknownArxiv('\\cite{arxiv240100001,example}', new Set(['arxiv240100001']))).toBe(false)
    expect(citesUnknownArxiv('\\cite{arxiv999}', new Set(['arxiv240100001']))).toBe(true)
    expect(bibliographyPatch('\\section{A}\n\\end{document}\n', 'paper/main.tex', 'paper/refs.bib')).toMatchObject({ before: '\\end{document}' })
    expect(bibliographyPatch('\\bibliography{refs}\n\\end{document}\n', 'main.tex', 'refs.bib')).toBeNull()
  })
})

describe('LaTeX assist service', () => {
  function assist(store: LatexStore, reply: string, search = async () => [] as Array<{ arxivId: string; title: string; authors: string; date: string }>) {
    return new LatexAssist(store, { current: () => ({ diagnostics: [{ file: 'main.tex', line: 2, message: 'Undefined control sequence', severity: 'error' }] }) }, {
      confirm: async () => {}, reply: async () => reply, search,
    })
  }
  async function ask(store: LatexStore, service: LatexAssist, prompt: string, intent: 'chat' | 'literature' = 'chat') {
    const project = store.list()[0]
    const document = store.read(project.id, project.mainFile)
    return service.ask({ projectId: project.id, prompt, file: project.mainFile, text: document.text, selection: '', line: 1, intent })
  }

  it('does not offer a patch the open file cannot match, then keeps and reverts a real one', async () => {
    const { store } = setup()
    const project = store.create('Assist')
    const document = store.read(project.id, project.mainFile)
    const service = assist(store, JSON.stringify({ reply: '两处', proposals: [{ file: 'main.tex', summary: '不存在', before: 'not in file', after: 'x' }, { file: 'main.tex', summary: '开头', before: 'Start writing your paper here.', after: 'Start the revised paper here.' }] }))
    const transcript = await service.ask({ projectId: project.id, prompt: '改开头', file: project.mainFile, text: document.text, selection: '', line: 8, intent: 'chat' })
    expect(transcript.messages[1].proposals).toHaveLength(1)
    expect(transcript.messages[1].text).toContain('对不上')
    const proposal = transcript.messages[1].proposals[0]
    const kept = await service.decide(project.id, transcript.messages[1].id, proposal.id, 'keep')
    expect(store.read(project.id, project.mainFile).text).toContain('Start the revised paper here.')
    expect(kept.messages[1].proposals[0].status).toBe('kept')
    await service.decide(project.id, transcript.messages[1].id, proposal.id, 'revert')
    expect(store.read(project.id, project.mainFile).text).toBe(document.text)
    expect(unzipSync(store.exportZip(project.id))['assist.json']).toBeUndefined()
  })

  it('appends only the retrieved arXiv entry and drops an invented bibliography', async () => {
    const { store } = setup()
    store.create('Literature')
    const service = assist(store, JSON.stringify({ reply: '接入一篇。', proposals: [{ file: 'refs.bib', summary: '编造', before: '', after: '@article{fake,title={Invented}}' }, { file: 'main.tex', summary: '引用', before: 'Start writing your paper here.', after: 'Start writing your paper here. \\cite{arxiv240100001}' }] }), async () => [paper])
    const transcript = await ask(store, service, '找相关文献', 'literature')
    const proposals = transcript.messages[1].proposals
    expect(proposals.some(item => item.after.includes('Invented'))).toBe(false)
    const bib = proposals.find(item => item.file === 'refs.bib')
    expect(bib?.after).toContain('eprint={2401.00001}')
    expect(bib?.after).toContain('A real \\{study\\}')
    expect(proposals.some(item => item.file === 'main.tex' && item.after.includes('\\cite{arxiv240100001}'))).toBe(true)
    expect(proposals.some(item => item.after.includes('\\bibliography{refs}'))).toBe(true)
    await service.decide(store.list()[0].id, transcript.messages[1].id, bib!.id, 'keep')
    expect(store.read(store.list()[0].id, 'refs.bib').text).toContain('archivePrefix={arXiv}')
  })

  it('rejects an unsafe path and a non-image upload before calling the model', async () => {
    const { store } = setup()
    const project = store.create('Guard')
    const document = store.read(project.id, project.mainFile)
    let called = false
    const service = new LatexAssist(store, { current: () => null }, { confirm: async () => {}, reply: async () => { called = true; return '{}' }, search: async () => [] })
    const base = { projectId: project.id, prompt: '改', file: project.mainFile, text: document.text, selection: '', line: 1, intent: 'chat' as const }
    await expect(service.ask({ ...base, file: '../main.tex' })).rejects.toThrow(/文件名无效/)
    await expect(service.ask({ ...base, intent: 'vision', image: 'data:image/gif;base64,aaaa' })).rejects.toThrow(/PNG/)
    expect(called).toBe(false)
  })
})
