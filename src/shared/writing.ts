import type { WritingParagraph, WritingSectionKey } from './types'
export type ParagraphRole = 'body' | 'abstract' | 'caption'
export const paragraphRoles: Array<{ key: ParagraphRole; label: string }> = [
  { key: 'body', label: '本章正文' },
  { key: 'abstract', label: '摘要' },
  { key: 'caption', label: '图表说明' },
]
export function paragraphDuty(paragraph: Pick<WritingParagraph, 'role' | 'section' | 'position'>): string {
  if (paragraph.role === 'abstract') return '摘要'
  if (paragraph.role === 'caption') return '图表说明'
  const label = writingSections.find((item) => item.key === paragraph.section)?.label ?? '正文'
  return `${label} · 第 ${paragraph.position} 段`
}
export const writingSections:Array<{key:WritingSectionKey;label:string;english:string;color:string;core?:boolean}>=[
  {key:'abstract',label:'摘要',english:'Abstract',color:'#bf9d60',core:true},
  {key:'introduction',label:'介绍',english:'Introduction',color:'#7198bd',core:true},
  {key:'related_work',label:'相关工作',english:'Related Work',color:'#a08bb8',core:true},
  {key:'methods',label:'方法',english:'Methods',color:'#73a590',core:true},
  {key:'experiments',label:'实验',english:'Experiments',color:'#c08e6d',core:true},
  {key:'conclusion',label:'结论',english:'Conclusion',color:'#b78494',core:true},
  {key:'title',label:'标题',english:'Title',color:'#8996a4'},
  {key:'results',label:'结果',english:'Results',color:'#bc8a75'},
  {key:'discussion',label:'讨论',english:'Discussion',color:'#7b9d9b'},
]
export interface WritingGroup { id:string;projectId:string;section:WritingSectionKey;parentId:string|null;title:string;position:number;createdAt:string;updatedAt:string }
export interface ParagraphRequest { mode:'draft'|'polish'|'revise';feedback:string;baseVersionId?:string|null }
export interface TemplateAnchor { id:string;file:string;label:string;kind:'abstract'|'heading'|'append';title:string }
export interface WritingLatexMapping { section:WritingSectionKey;target:string }
export interface WritingLatexBinding { projectId:string;latexProjectId:string;language:'en'|'zh';mappings:WritingLatexMapping[];updatedAt:string }
export interface WritingTemplateInfo { binding:WritingLatexBinding|null;anchors:TemplateAnchor[];suggested:WritingLatexMapping[];finalizedCount:number }
export interface WritingLatexChange { file:string;before:string|null;after:string }
export interface WritingLatexPreview { id:string;projectId:string;latexProjectId:string;paragraphCount:number;sections:string[];changes:WritingLatexChange[];warnings:string[] }
const manuscriptOrder: WritingSectionKey[] = ['title', 'abstract', 'introduction', 'related_work', 'methods', 'experiments', 'results', 'discussion', 'conclusion']
export function composeManuscript(cards: WritingParagraph[], language: 'zh' | 'en' = 'zh') {
  const prose = (paragraph: WritingParagraph) => {
    if (!paragraph.finalized) return ''
    const version = paragraph.versions.find((item) => item.id === paragraph.finalizedVersionId)
    if (!version || version.status !== 'complete') return ''
    return (language === 'zh' ? version.academicZh : version.academicEn).trim()
  }
  const used = new Set<string>()
  const take = (list: WritingParagraph[]) => list.filter((item) => prose(item) && !used.has(item.id)).map((item) => { used.add(item.id); return prose(item) })
  const blocks: Array<{ heading: string; paragraphs: string[] }> = []
  const titles = take(cards.filter((item) => item.section === 'title' && (item.role ?? 'body') === 'body'))
  const titleNotes = take(cards.filter((item) => item.section === 'title' && item.role === 'caption')).map((text) => `图注　${text}`)
  if (titles.length || titleNotes.length) blocks.push({ heading: titles.length ? '' : '图表说明', paragraphs: [...titles, ...titleNotes] })
  const abstracts = take(cards.filter((item) => item.role === 'abstract' || (item.section === 'abstract' && (item.role ?? 'body') === 'body')))
  const abstractNotes = take(cards.filter((item) => item.section === 'abstract' && item.role === 'caption')).map((text) => `图注　${text}`)
  if (abstracts.length || abstractNotes.length) blocks.push({ heading: '摘要', paragraphs: [...abstracts, ...abstractNotes] })
  for (const key of manuscriptOrder) {
    if (key === 'title' || key === 'abstract') continue
    const mine = cards.filter((item) => item.section === key)
    const body = take(mine.filter((item) => (item.role ?? 'body') === 'body'))
    const captions = take(mine.filter((item) => item.role === 'caption'))
    const paragraphs = [...body, ...captions.map((text) => `图注　${text}`)]
    const heading = writingSections.find((item) => item.key === key)?.label ?? key
    if (paragraphs.length) blocks.push({ heading, paragraphs })
  }
  const markdown = blocks.map((block) => block.heading ? `## ${block.heading}\n\n${block.paragraphs.join('\n\n')}` : block.paragraphs.join('\n\n')).join('\n\n').trim()
  const pending = cards.filter((item) => item.draftText.trim() && !prose(item)).length
  return { markdown, included: used.size, pending }
}
export interface WritingWorkflowApi {
  groups(projectId:string,section:WritingSectionKey):Promise<WritingGroup[]>
  createGroup(projectId:string,section:WritingSectionKey,title:string,parentId?:string|null):Promise<WritingGroup>
  updateGroup(id:string,title:string):Promise<WritingGroup>
  removeGroup(id:string):Promise<void>
  moveParagraph(id:string,groupId:string|null,position?:number):Promise<WritingParagraph>
  finalizeParagraph(id:string,finalized:boolean):Promise<WritingParagraph>
  template(projectId:string):Promise<WritingTemplateInfo>
  bindTemplate(projectId:string,latexProjectId:string,language:'en'|'zh',mappings?:WritingLatexMapping[]):Promise<WritingTemplateInfo>
  previewLatex(projectId:string):Promise<WritingLatexPreview>
  applyLatex(previewId:string):Promise<{latexProjectId:string}>
}
