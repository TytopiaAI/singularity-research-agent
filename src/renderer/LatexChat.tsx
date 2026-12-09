import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { BookOpen, Check, ImagePlus, Library, LoaderCircle, PanelLeftClose, RotateCcw, Send, SpellCheck, Sparkles, Wrench, X } from 'lucide-react'
import type { LatexDiagnostic } from '../shared/latex'
import type { LatexAssistIntent, LatexAssistMessage, LatexProposal } from '../shared/latex-assist'

export interface LatexChatHandle { fix(diagnostic: LatexDiagnostic): void }
interface Context { text: string; selection: string; line: number }

export const LatexChat = forwardRef<LatexChatHandle, {
  projectId: string
  file: string
  diagnostics: LatexDiagnostic[]
  context: () => Context
  onPrepare: () => Promise<void>
  onApplied: (file: string) => Promise<void>
  onHide: () => void
}>(function LatexChat({ projectId, file, diagnostics, context, onPrepare, onApplied, onHide }, ref) {
  const [messages, setMessages] = useState<LatexAssistMessage[]>([])
  const [draft, setDraft] = useState('')
  const [image, setImage] = useState<{ name: string; url: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const log = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const lock = useRef(false)
  const api = () => window.singularity.latex

  useEffect(() => {
    let live = true
    setMessages([]); setError(''); setDraft(''); setImage(null)
    void api().assistHistory(projectId).then(transcript => { if (live) setMessages(transcript.messages) }).catch(reason => { if (live) setError(String(reason)) })
    return () => { live = false }
  }, [projectId])
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }) }, [messages, busy])

  const send = async (intent: LatexAssistIntent, prompt = draft, picture = image?.url, diagnostic?: LatexDiagnostic) => {
    const text = prompt.trim()
    if (lock.current || (!text && !['fix', 'review', 'vision', 'proofread'].includes(intent))) return
    lock.current = true; setBusy(true); setError('')
    try {
      await onPrepare()
      const current = context()
      const transcript = await api().assist({ projectId, prompt: text, file, text: current.text, selection: current.selection, line: current.line, intent, image: picture, diagnostic })
      setMessages(transcript.messages)
      if (intent === 'chat' || intent === 'snippet' || intent === 'literature') setDraft('')
      if (intent === 'vision') setImage(null)
    } catch (reason) { setError(String(reason)) } finally { lock.current = false; setBusy(false) }
  }
  const decide = async (messageId: string, proposal: LatexProposal, action: 'keep' | 'revert' | 'dismiss') => {
    if (lock.current) return
    lock.current = true; setBusy(true); setError('')
    try {
      if (action === 'keep') await onPrepare()
      const transcript = await api().assistDecide(projectId, messageId, proposal.id, action)
      setMessages(transcript.messages)
      if (action !== 'dismiss') await onApplied(proposal.file)
    } catch (reason) { setError(String(reason)) } finally { lock.current = false; setBusy(false) }
  }
  useImperativeHandle(ref, () => ({ fix: diagnostic => { void send('fix', `请只修复这一处编译错误：${diagnostic.file}:${diagnostic.line} ${diagnostic.message}`, undefined, diagnostic) } }), [busy, draft, image, file, projectId])

  const chooseImage = (list: FileList | null) => {
    const file = list?.[0]
    if (!file) return
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 2_800_000) { setError('只接受 2.8 MB 以内的 PNG、JPEG 或 WebP。'); return }
    const reader = new FileReader()
    reader.onload = () => { if (typeof reader.result === 'string') setImage({ name: file.name, url: reader.result }) }
    reader.readAsDataURL(file)
  }
  const errorCount = diagnostics.filter(item => item.severity === 'error').length

  return <aside className="latex-chat" aria-label="LaTeX 模型对话">
    <header className="latex-chat-head">
      <span className="latex-chat-mark" aria-hidden="true"><Sparkles size={14}/></span>
      <div><strong>文稿对话</strong><small>改动先列出，保留后才写入</small></div>
      <button className="latex-chat-icon" aria-label="清空文稿对话" disabled={busy || !messages.length} onClick={() => { if (lock.current) return; lock.current = true; setBusy(true); void api().assistClear(projectId).then(transcript => setMessages(transcript.messages)).catch(reason => setError(String(reason))).finally(() => { lock.current = false; setBusy(false) }) }}><X size={14}/></button>
      <button className="latex-chat-icon" aria-label="隐藏文稿对话" onClick={onHide}><PanelLeftClose size={14}/></button>
    </header>
    <div className="latex-chat-log" ref={log}>
      {messages.map(message => <article key={message.id} className={`latex-chat-message ${message.role}`}><p>{message.text}</p>{message.proposals.map(proposal => <div key={proposal.id} className={`latex-proposal ${proposal.status}`}><header><b>{proposal.file}</b><span>{proposal.status === 'kept' ? '已写入' : proposal.status === 'reverted' ? '已撤销' : proposal.status === 'dismissed' ? '已放弃' : proposal.mode === 'create' ? '新建文件' : '待确认'}</span></header><small>{proposal.summary}</small>{proposal.before && <pre>{clip(proposal.before)}</pre>}{proposal.before && <span className="latex-proposal-arrow">改为</span>}<pre>{clip(proposal.after)}</pre>{proposal.status === 'pending' && <div><button className="latex-chat-keep" disabled={busy} onClick={() => void decide(message.id, proposal, 'keep')}><Check size={13}/>保留</button><button className="latex-chat-dismiss" disabled={busy} onClick={() => void decide(message.id, proposal, 'dismiss')}>放弃</button></div>}{proposal.status === 'kept' && <div><button className="latex-chat-undo" disabled={busy} onClick={() => void decide(message.id, proposal, 'revert')}><RotateCcw size={13}/>撤销</button></div>}</div>)}</article>)}
      {busy && <p className="latex-chat-pending"><LoaderCircle size={14} className="latex-spin"/>正在阅读文稿…</p>}
    </div>
    <footer className="latex-chat-dock">
      {!messages.length && <p className="latex-chat-hint">说要改的段落、公式或引用。校对和文献都会带着当前文件。</p>}
      {error && <p className="latex-chat-error" role="alert">{error}</p>}
      <div className="latex-chat-actions">
        <button className="latex-chat-action" disabled={busy} onClick={() => void send('proofread', draft || '校对当前选区；没有选区就校对光标附近这一节。')}><SpellCheck size={13}/>校对</button>
        <button className="latex-chat-action" disabled={busy} onClick={() => void send('review', draft || '审阅当前这一节的论证、引用和符号。')}><BookOpen size={13}/>审阅</button>
        <button className="latex-chat-action" disabled={busy || !errorCount} onClick={() => { const item = diagnostics.find(diagnostic => diagnostic.severity === 'error'); if (item) void send('fix', `请只修复这一处编译错误：${item.file}:${item.line} ${item.message}`, undefined, item) }}><Wrench size={13}/>修复错误</button>
        <button className="latex-chat-action" disabled={busy} onClick={() => void send('literature', draft || '根据当前文稿查找相关工作，并给出可以保留的引用。')}><Library size={13}/>查找文献</button>
        <button className="latex-chat-action" disabled={busy} onClick={() => fileInput.current?.click()}><ImagePlus size={13}/>公式图片</button>
      </div>
      {image && <div className="latex-chat-image"><span>{image.name}</span><button className="latex-chat-icon" aria-label="移除待转换图片" onClick={() => setImage(null)}><X size={13}/></button><button className="latex-chat-keep" disabled={busy} onClick={() => void send('vision', draft || '把图片里的公式或图示转成 LaTeX，读不清的地方不要猜测。', image.url)}>转成 LaTeX</button></div>}
      <form className="latex-chat-form" onSubmit={event => { event.preventDefault(); void send('chat') }}>
        <textarea className="latex-chat-input" aria-label="给模型的修改要求" placeholder="例如：把引言的第二句写得更具体" value={draft} maxLength={4000} disabled={busy} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send('chat') } }}/>
        <button className="latex-chat-send" type="submit" aria-label="发送给模型" disabled={busy || !draft.trim()}><Send size={14}/></button>
      </form>
    </footer>
    <input ref={fileInput} className="latex-chat-file" type="file" accept="image/png,image/jpeg,image/webp" aria-label="选择公式或图示图片" onChange={event => { chooseImage(event.target.files); event.target.value = '' }}/>
  </aside>
})

function clip(value: string): string { return value.length > 700 ? value.slice(0, 700) + '…' : value }
