import { useCallback, useEffect, useRef, useState } from 'react'
import { CircleStop, Layers, Library, LoaderCircle, RefreshCw, Send } from 'lucide-react'
import type { ResearchProject } from '../shared/knowledge'
import type { ProviderConfig } from '../shared/types'
import type { FieldSummary } from '../shared/field-knowledge'
import { projectPapersMessage, type ProjectChatState } from '../shared/project-chat'
import { ideaPerspectiveLabels, ideasFromText, projectIdeaSelectionMessage, type ResearchIdea } from '../shared/research-ideas'

/** Official DeepSeek whale mark, used only to name the model actually answering. */
function DeepSeekMark() {
  return <svg className="project-chat-model" viewBox="0 0 50 50" aria-hidden="true">
    <path fill="currentColor" fillRule="nonzero" d="M48.8354 10.0479C48.3232 9.79199 48.1025 10.2798 47.8032 10.5278C47.7007 10.6079 47.6143 10.7119 47.5273 10.8076C46.7793 11.624 45.9048 12.1597 44.7622 12.0957C43.0923 12 41.666 12.5356 40.4058 13.8398C40.1377 12.2319 39.2476 11.272 37.8926 10.6558C37.1836 10.3359 36.4668 10.0156 35.9702 9.31982C35.6235 8.82373 35.5293 8.27197 35.356 7.72754C35.2456 7.3999 35.1353 7.06396 34.7651 7.00781C34.3633 6.94385 34.2056 7.2876 34.0479 7.57568C33.418 8.75195 33.1733 10.0479 33.1973 11.3599C33.2524 14.312 34.4736 16.6641 36.8999 18.3359C37.1758 18.5278 37.2466 18.7197 37.1597 19C36.9946 19.5757 36.7974 20.1357 36.624 20.7119C36.5137 21.0801 36.3486 21.1597 35.9624 21C34.6309 20.4321 33.481 19.5918 32.4644 18.5757C30.7393 16.8721 29.1792 14.9917 27.2334 13.52C26.7764 13.1758 26.3193 12.856 25.8467 12.5518C23.8618 10.584 26.1069 8.96777 26.627 8.77588C27.1704 8.57568 26.8159 7.8877 25.0591 7.896C23.3022 7.90381 21.6953 8.50391 19.647 9.30371C19.3477 9.42383 19.0322 9.51172 18.7095 9.58398C16.8501 9.22363 14.9199 9.14355 12.9033 9.37598C9.10596 9.80762 6.07275 11.6396 3.84326 14.7681C1.16455 18.5278 0.53418 22.7998 1.30664 27.2559C2.11768 31.9521 4.46582 35.8398 8.07373 38.8799C11.8159 42.0322 16.1255 43.5762 21.041 43.2803C24.0269 43.104 27.3516 42.6963 31.1016 39.4561C32.0469 39.936 33.0396 40.1279 34.686 40.272C35.9546 40.3921 37.1758 40.208 38.1211 40.0078C39.6021 39.688 39.4995 38.2881 38.9639 38.0322C34.623 35.9678 35.5762 36.8081 34.71 36.1279C36.9155 33.4639 40.2402 30.6958 41.54 21.728C41.6426 21.0161 41.5557 20.5679 41.54 19.9917C41.5322 19.6396 41.6108 19.5039 42.0049 19.4639C43.0923 19.3359 44.1479 19.0317 45.1167 18.4878C47.9292 16.9199 49.064 14.3438 49.3315 11.2559C49.3711 10.7837 49.3237 10.2959 48.8354 10.0479ZM24.3262 37.8398C20.1196 34.4639 18.0791 33.3521 17.2358 33.3999C16.4482 33.4482 16.5898 34.3682 16.7632 34.9678C16.9443 35.5601 17.1812 35.9683 17.5117 36.4878C17.7402 36.832 17.8979 37.3442 17.2832 37.728C15.9282 38.584 13.5728 37.4399 13.4624 37.3838C10.7207 35.7358 8.42822 33.5601 6.81348 30.584C5.25342 27.7197 4.34766 24.6479 4.19775 21.3677C4.1582 20.5757 4.38672 20.2959 5.15869 20.1519C6.17529 19.96 7.22314 19.9199 8.23926 20.0718C12.5327 20.7119 16.1885 22.6719 19.2529 25.7759C21.002 27.5439 22.3252 29.6558 23.6885 31.7202C25.1377 33.9121 26.6978 36 28.6831 37.7119C29.3843 38.312 29.9434 38.7681 30.479 39.104C28.8643 39.2881 26.1699 39.3281 24.3262 37.8398ZM26.3433 24.6001C26.3433 24.248 26.6191 23.9678 26.9658 23.9678C27.0444 23.9678 27.1152 23.9839 27.1782 24.0078C27.2651 24.04 27.3438 24.0879 27.4067 24.1602C27.5171 24.272 27.5801 24.4321 27.5801 24.6001C27.5801 24.9521 27.3042 25.2319 26.9575 25.2319C26.6108 25.2319 26.3433 24.9521 26.3433 24.6001ZM32.6064 27.8799C32.2046 28.0479 31.8027 28.1919 31.4165 28.208C30.8179 28.2397 30.1641 27.9922 29.8096 27.688C29.2583 27.2158 28.8643 26.9521 28.6987 26.1279C28.6279 25.7759 28.6675 25.2319 28.7305 24.9199C28.8721 24.248 28.7144 23.8159 28.2495 23.4238C27.8716 23.104 27.3911 23.0161 26.8633 23.0161C26.666 23.0161 26.4849 22.9277 26.3511 22.856C26.1304 22.7441 25.9492 22.4639 26.1226 22.1201C26.1777 22.0078 26.4458 21.7358 26.5088 21.688C27.2256 21.272 28.0527 21.4077 28.8169 21.7197C29.5259 22.0161 30.0615 22.5601 30.834 23.3281C31.6216 24.2559 31.7632 24.5117 32.2124 25.208C32.5669 25.752 32.8901 26.312 33.1104 26.9521C33.2446 27.3521 33.0713 27.6802 32.6064 27.8799Z" />
  </svg>
}

/** Conversation surface for one research project, backed by a harness agent session. */
export function ProjectChat({ project, linkedPapers, library = linkedPapers, onTogglePaper }: { project: ResearchProject; linkedPapers: Array<{ id: string; title: string }>; library?: Array<{ id: string; title: string }>; onTogglePaper?: (paperId: string, included: boolean) => Promise<void> }) {
  const [state, setState] = useState<ProjectChatState | null>(null)
  const [starting, setStarting] = useState(true)
  const [sending, setSending] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState('')
  const [fields, setFields] = useState<FieldSummary[]>([])
  const [fieldId, setFieldId] = useState(project.fieldId ?? '')
  const [papersOpen, setPapersOpen] = useState(false)
  const [mentionOpen, setMentionOpen] = useState(false)
  const [modelKind, setModelKind] = useState<'deepseek' | 'other'>('deepseek')
  const [modelName, setModelName] = useState('DeepSeek')
  const [mentionQuery, setMentionQuery] = useState('')
  const mentionFromType = useRef(false)
  const [paperBusy, setPaperBusy] = useState(false)
  const [pickedId, setPickedId] = useState<string | null>(null)
  const paperTimer = useRef<number | null>(null)
  const [selectedIds, setSelectedIds] = useState(project.paperIds)
  const selectedPapers = useRef(project.paperIds)
  const logRef = useRef<HTMLDivElement | null>(null)
  const pinnedToBottom = useRef(true)

  const apply = useCallback((next: ProjectChatState) => { setState(next); setError('') }, [])

  useEffect(() => {
    let active = true
    setState(null); setStarting(true); setError(''); setDraft('')
    void window.singularity.knowledge.projectChat(project.id)
      .then((next) => { if (active) apply(next) })
      .catch((cause: unknown) => { if (active) setError(String(cause)) })
      .finally(() => { if (active) setStarting(false) })
    const timer = setInterval(() => {
      if (!active) return
      void window.singularity.knowledge.projectChat(project.id)
        .then((next) => { if (active) apply(next) })
        .catch((cause: unknown) => { if (active) setError(String(cause)) })
    }, 2500)
    return () => { active = false; clearInterval(timer) }
  }, [project.id, apply])

  useEffect(() => { setFieldId(project.fieldId ?? ''); setPapersOpen(false); setMentionOpen(false); setMentionQuery('') }, [project.id, project.fieldId])
  useEffect(() => { setPickedId(null) }, [project.id, state?.ideas?.id])
  useEffect(() => { selectedPapers.current = project.paperIds; setSelectedIds(project.paperIds) }, [project.id, project.paperIds])
  useEffect(() => () => { if (paperTimer.current) window.clearTimeout(paperTimer.current) }, [])
  useEffect(() => {
    if (!window.singularity.research?.fields) return
    let active = true
    void window.singularity.research.fields().then((items) => { if (active) setFields(items) }).catch(() => {})
    return () => { active = false }
  }, [project.id])
  useEffect(() => {
    const list = window.singularity.providers?.list
    if (!list) return
    let active = true
    void list().then((items: ProviderConfig[]) => {
      if (!active) return
      const current = items.find((item) => item.active) ?? items[0]
      const deepseek = !current || current.kind === 'deepseek' || /deepseek/i.test(`${current.modelId} ${current.displayName}`)
      setModelKind(deepseek ? 'deepseek' : 'other')
      setModelName(deepseek ? 'DeepSeek' : (current?.displayName || current?.modelId || '模型'))
    }).catch(() => {})
    return () => { active = false }
  }, [])

  useEffect(() => {
    const log = logRef.current
    if (!log || !pinnedToBottom.current) return
    log.scrollTop = log.scrollHeight
  }, [state])

  const send = async () => {
    const text = draft.trim()
    if (!text || sending || starting) return
    setSending(true); setError('')
    try {
      apply(await window.singularity.knowledge.projectChatSend(project.id, text))
      setDraft('')
      pinnedToBottom.current = true
    } catch (cause) { setError(String(cause)) }
    finally { setSending(false) }
  }

  const sync = async () => {
    if (syncing || running) return
    setSyncing(true); setError('')
    try { apply(await window.singularity.knowledge.projectChatSync(project.id)); pinnedToBottom.current = true }
    catch (cause) { setError(String(cause)) }
    finally { setSyncing(false) }
  }

  const cancel = async () => {
    if (cancelling) return
    setCancelling(true)
    try { await window.singularity.knowledge.projectChatCancel(project.id) }
    catch (cause) { setError(String(cause)) }
    finally { setCancelling(false) }
  }

  const togglePaper = async (paperId: string, included: boolean) => {
    if (!onTogglePaper || paperBusy) return false
    const next = included ? [...new Set([...selectedPapers.current, paperId])] : selectedPapers.current.filter((id) => id !== paperId)
    selectedPapers.current = next
    setSelectedIds(next)
    setPaperBusy(true); setError('')
    try {
      await onTogglePaper(paperId, included)
      if (!state?.sessionId) return true
      if (paperTimer.current) window.clearTimeout(paperTimer.current)
      const chosen = library.filter((paper) => next.includes(paper.id))
      paperTimer.current = window.setTimeout(() => {
        void window.singularity.knowledge.projectChatSend(project.id, projectPapersMessage(chosen)).then(apply).catch((cause: unknown) => setError(String(cause)))
      }, 400)
      return true
    } catch (cause) { setError(String(cause)); return false }
    finally { setPaperBusy(false) }
  }

  const insertMention = (label: string) => {
    const token = `@${label}`
    setDraft((current) => {
      if (current.includes(token)) return current
      const replaced = current.replace(/(^|[\s\n])@[^\s@]*$/, (_match, lead: string) => `${lead}${token} `)
      if (replaced !== current) return replaced
      const gap = current && !/[\s\n]$/.test(current) ? ' ' : ''
      return `${current}${gap}${token} `
    })
  }

  const mentionPaper = async (paperId: string, title: string, included: boolean) => {
    if (await togglePaper(paperId, included) && included) insertMention(`《${title}》`)
  }

  const mentionField = async (next: string) => {
    const previous = fieldId
    setFieldId(next)
    const field = fields.find((item) => item.id === next)
    if (field) insertMention(field.title)
    try { await window.singularity.knowledge.setProjectField(project.id, next) }
    catch (cause) { setFieldId(previous); setError(String(cause)) }
  }

  const syncMention = (value: string, caret: number) => {
    const match = /(^|[\s\n])@([^\s@]*)$/.exec(value.slice(0, caret))
    if (match) { mentionFromType.current = true; setMentionOpen(true); setMentionQuery(match[2]); return }
    if (mentionFromType.current) { mentionFromType.current = false; setMentionOpen(false); setMentionQuery('') }
  }

  const query = mentionQuery.trim().toLowerCase()
  const mentionPapers = library.filter((paper) => !query || paper.title.toLowerCase().includes(query))
  const mentionFields = fields.filter((field) => !query || field.title.toLowerCase().includes(query))

  const messages = state?.messages ?? []
  const running = Boolean(state?.running)
  const storedRound = state?.ideas ?? null
  const cards = storedRound?.ideas ?? ideasFromText([...messages].reverse().find((message) => message.role === 'assistant')?.text ?? '')
  const selectedId = storedRound?.selectedId ?? pickedId

  const chooseIdea = async (idea: ResearchIdea) => {
    if (sending || starting) return
    setSending(true); setError('')
    try {
      if (storedRound && window.singularity.knowledge.selectIdea) apply(await window.singularity.knowledge.selectIdea(project.id, idea.id))
      else { setPickedId(idea.id); apply(await window.singularity.knowledge.projectChatSend(project.id, projectIdeaSelectionMessage(idea))) }
      pinnedToBottom.current = true
    } catch (cause) { setError(String(cause)) }
    finally { setSending(false) }
  }

  const askAgain = async () => {
    if (sending || starting || running) return
    setSending(true); setError('')
    try {
      apply(window.singularity.knowledge.requestIdeas
        ? await window.singularity.knowledge.requestIdeas(project.id)
        : await window.singularity.knowledge.projectChatSend(project.id, '【再想三个】请再给大约 3 个方向不同的创新点，并调用 research_save_ideas。'))
      pinnedToBottom.current = true
    }
    catch (cause) { setError(String(cause)) }
    finally { setSending(false) }
  }
  return <section className="project-chat" aria-label="项目对话">
    <div className="project-chat-log" ref={logRef} onScroll={(event) => {
      const log = event.currentTarget
      pinnedToBottom.current = log.scrollHeight - log.scrollTop - log.clientHeight < 60
    }}>
      {starting && !state && <p className="project-chat-empty">正在打开这段对话…</p>}
      {messages.map((message) => {
        if (message.role === 'tool') {
          const saved = message.toolName === 'research_save_ideas' && !message.toolError
          return <div className={`project-chat-tool ${message.toolError ? 'error' : ''}`} key={message.id}>
            <span>{saved ? '已记下这 3 个创新点' : message.toolName ?? '工具调用'}</span>
            {!saved && (message.text ? <small>{message.toolError ? '失败：' : ''}{message.text.slice(0, 180)}{message.text.length > 180 ? '…' : ''}</small> : <small>正在调用…</small>)}
          </div>
        }
        const text = message.role === 'assistant' ? message.text.replace(/```singularity-ideas[\s\S]*?```/g, '').trim() : message.text
        if (!text) return null
        return message.role === 'user'
          ? <div className="project-chat-row user" key={message.id}><p>{text}</p></div>
          : <div className="project-chat-row assistant" key={message.id}><p>{text}</p></div>
      })}
      {running && !messages.some((message) => message.role === 'assistant') && <div className="project-chat-row assistant pending" aria-live="polite"><p>正在思考…</p></div>}
    </div>
    {!(cards && cards.length === 3) && state && !running && <div className="project-idea-head project-idea-empty"><p>{messages.length ? '还没有可选择的创新点。' : '先找一个还没被做完的点。'}</p><button type="button" className="project-idea-again" disabled={sending || starting} onClick={() => void askAgain()}>想三个创新点</button></div>}
    {cards && cards.length === 3 && <div className="project-idea-board">
      <div className="project-idea-head"><p>三个可选择的创新点</p><button type="button" className="project-idea-again" disabled={sending || starting || running} onClick={() => void askAgain()}>再想三个</button></div>
      <div className="project-idea-grid">{cards.map((idea) => <button type="button" className={`project-idea-card${selectedId === idea.id ? ' is-selected' : ''}`} key={idea.id} disabled={sending || starting} aria-pressed={selectedId === idea.id} onClick={() => void chooseIdea(idea)}>
        <small>{selectedId === idea.id ? '已选定' : ideaPerspectiveLabels[idea.perspective]}</small>
        <strong>{idea.title}</strong>
        <span>{idea.problem}</span>
        <em>证伪：{idea.falsifier}</em>
        <span className="project-idea-near">{idea.nearestWork}</span>
      </button>)}</div>
    </div>}
    {error && <p role="alert" className="project-chat-error">{error}</p>}
    <form className="project-chat-input" onSubmit={(event) => { event.preventDefault(); void send() }}>
      <div className="project-chat-composer">
      <textarea
        aria-label="项目对话输入"
        placeholder="想一个创新点：缺口在哪，怎样能证伪"
        rows={2}
        maxLength={20000}
        value={draft}
        onChange={(event) => { setDraft(event.target.value); syncMention(event.target.value, event.target.selectionStart ?? event.target.value.length) }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            void send()
          }
        }}
      />
      <div className="project-chat-composer-bar">
        <div className="project-chat-mention"><button type="button" className="project-chat-at" aria-label="提及论文或领域" aria-expanded={mentionOpen} disabled={starting} onClick={() => { mentionFromType.current = false; setMentionQuery(''); setPapersOpen(false); setMentionOpen((open) => !open) }}>@</button>{mentionOpen && <div role="group" aria-label="提及论文或领域"><input aria-label="搜索可提及的论文或领域" placeholder="搜索论文或领域" value={mentionQuery} onChange={(event) => setMentionQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault() }} /><p>论文</p>{library.length ? mentionPapers.map((paper) => <label key={paper.id}><input type="checkbox" checked={selectedIds.includes(paper.id)} disabled={paperBusy || !onTogglePaper} onChange={(event) => void mentionPaper(paper.id, paper.title, event.target.checked)} /><span>{paper.title}</span></label>) : <p>论文库还是空的。</p>}{!!library.length && !mentionPapers.length && <p>没有匹配的论文。</p>}<p>领域</p>{fields.length ? mentionFields.map((field) => <button type="button" key={field.id} aria-pressed={fieldId === field.id} onClick={() => void mentionField(field.id)}>{field.title}</button>) : <p>还没有领域。</p>}{!!fields.length && !mentionFields.length && <p>没有匹配的领域。</p>}</div>}</div>
        <div className="project-chat-papers"><button type="button" aria-expanded={papersOpen} aria-label="论文上下文" title={selectedIds.length ? `${selectedIds.length} 篇关联论文` : '论文'} disabled={starting} onClick={() => { setMentionOpen(false); setPapersOpen((open) => !open) }}><Library size={15} />{selectedIds.length > 0 && <span className="project-chat-context">{selectedIds.length}</span>}</button>{papersOpen && <div role="group" aria-label="论文库上下文">{library.length ? library.map((paper) => <label key={paper.id}><input type="checkbox" checked={selectedIds.includes(paper.id)} disabled={paperBusy || !onTogglePaper} onChange={(event) => void togglePaper(paper.id, event.target.checked)} /><span>{paper.title}</span></label>) : <p>论文库还是空的。</p>}</div>}</div>
        <label className="project-chat-field" title={fieldId ? (fields.find((field) => field.id === fieldId)?.title ?? '领域') : '未选择领域'}><Layers size={15} aria-hidden="true" /><select aria-label="领域上下文" value={fieldId} disabled={syncing || starting} onChange={(event) => {
          const next = event.target.value
          setFieldId(next)
          void window.singularity.knowledge.setProjectField(project.id, next).catch((cause: unknown) => { setFieldId(project.fieldId ?? ''); setError(String(cause)) })
        }}><option value="">未选择</option>{fields.map((field) => <option key={field.id} value={field.id}>{field.title}{field.documentState === 'draft' ? ' · 尚未综述' : ''}</option>)}</select></label>
        <span className="project-chat-status" role="status" title={modelName}>{starting && !state || running ? <LoaderCircle className="is-spinning" size={15} /> : modelKind === 'deepseek' ? <DeepSeekMark /> : <span className="project-chat-model-fallback" aria-hidden="true">{modelName.slice(0, 1)}</span>}<span className="project-chat-status-text">{starting && !state ? '正在开启对话…' : running ? '正在思考' : modelName}</span></span>
        <button className="project-chat-sync" type="button" aria-label={syncing ? '正在同步设定' : '同步设定'} disabled={syncing || running || starting} title="把最新的研究主题、研究方向与研究重点告诉助手" onClick={() => void sync()}><RefreshCw size={15} className={syncing ? 'is-spinning' : undefined} /></button>
        {running && <button className="project-chat-stop" type="button" aria-label={cancelling ? '正在停止' : '停止'} disabled={cancelling} onClick={() => void cancel()}><CircleStop size={15} /></button>}
        <button className="primary" type="submit" disabled={!draft.trim() || sending || starting} aria-label="发送消息">{sending ? <LoaderCircle className="is-spinning" size={15} /> : <Send size={15} />}</button>
      </div>
      </div>
    </form>
  </section>
}
