/** One branch of a field classification. Two levels: a problem or a mechanism, then its variants. */
export interface FieldSurveyNode {
  name: string
  note: string
  children?: FieldSurveyNode[]
}

/** The structured map attached to one survey run. Prose overview and per-paper cards stay beside it. */
export interface FieldSurveyMap {
  trends: string[]
  tree: FieldSurveyNode[]
  frontier: string[]
  openProblems: string[]
}

function lines(value: unknown, min: number, max: number, cap: number, label: string): string[] {
  if (!Array.isArray(value) || value.length < min || value.length > max) throw new Error(label)
  return value.map((item) => {
    const text = typeof item === 'string' ? item.replace(/\s+/g, ' ').trim() : ''
    if (!text || text.length > cap) throw new Error(label)
    return text
  })
}

function nodes(value: unknown, depth: number): FieldSurveyNode[] {
  const min = depth === 1 ? 2 : 1
  if (!Array.isArray(value) || value.length < min || value.length > 6) throw new Error('分类树无效。')
  return value.map((item) => {
    const node = item as { name?: unknown; note?: unknown; children?: unknown }
    const name = typeof node?.name === 'string' ? node.name.replace(/\s+/g, ' ').trim() : ''
    const note = typeof node?.note === 'string' ? node.note.replace(/\s+/g, ' ').trim() : ''
    if (!name || name.length > 48 || !note || note.length > 400) throw new Error('分类说明无效。')
    const next: FieldSurveyNode = { name, note }
    if (Array.isArray(node.children) && node.children.length) {
      if (depth >= 2) throw new Error('分类树只到两层。')
      next.children = nodes(node.children, depth + 1)
    }
    return next
  })
}

/** Accept a two-level map. Reject a list that is too thin to be a field survey. */
export function validateFieldSurvey(value: unknown): FieldSurveyMap {
  const record = value as { trends?: unknown; tree?: unknown; frontier?: unknown; openProblems?: unknown } | null
  return {
    trends: lines(record?.trends, 2, 5, 400, '发展趋势无效。'),
    tree: nodes(record?.tree, 1),
    frontier: lines(record?.frontier, 2, 4, 400, '前沿问题无效。'),
    openProblems: lines(record?.openProblems, 2, 4, 500, '领域未解决问题无效。'),
  }
}
