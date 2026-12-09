/** One selectable research idea. The author chooses; the model does not mark it as a finished result. */
export type IdeaPerspective = 'combine' | 'transfer' | 'revisit' | 'diagnose' | 'extend' | 'explore'

export const ideaPerspectiveLabels: Record<IdeaPerspective, string> = {
  combine: '组合',
  transfer: '迁移',
  revisit: '重审假设',
  diagnose: '对照诊断',
  extend: '延伸边界',
  explore: '从观察出发',
}

export interface ResearchIdea {
  id: string
  perspective: IdeaPerspective
  title: string
  problem: string
  hypothesis: string
  mechanism: string
  falsifier: string
  minimalExperiment: string
  nearestWork: string
  unknown: string
}

export interface ResearchIdeaRound {
  id: string
  projectId: string
  ideas: ResearchIdea[]
  selectedId: string | null
  createdAt: string
}

const perspectives = new Set<IdeaPerspective>(['combine', 'transfer', 'revisit', 'diagnose', 'extend', 'explore'])
const fields = ['title', 'problem', 'hypothesis', 'mechanism', 'falsifier', 'minimalExperiment', 'nearestWork', 'unknown'] as const
const caps: Record<(typeof fields)[number], number> = { title: 80, problem: 500, hypothesis: 500, mechanism: 700, falsifier: 500, minimalExperiment: 700, nearestWork: 400, unknown: 400 }

/** Accept exactly three cards with three different moves. Reject anything the card UI should not offer. */
export function validateIdeas(value: unknown): ResearchIdea[] {
  const ideas = (value as { ideas?: unknown } | null)?.ideas
  if (!Array.isArray(ideas) || ideas.length !== 3) throw new Error('需要正好 3 个创新点。')
  const seen = new Set<string>()
  return ideas.map((idea, index) => {
    if (!idea || typeof idea !== 'object') throw new Error('创新点无效。')
    const record = idea as Record<string, unknown>
    const perspective = String(record.perspective ?? '')
    if (!perspectives.has(perspective as IdeaPerspective)) throw new Error('创新点视角无效。')
    if (seen.has(perspective)) throw new Error('三个创新点必须使用不同视角。')
    seen.add(perspective)
    const next: ResearchIdea = { id: `idea-${index + 1}`, perspective: perspective as IdeaPerspective, title: '', problem: '', hypothesis: '', mechanism: '', falsifier: '', minimalExperiment: '', nearestWork: '', unknown: '' }
    for (const key of fields) {
      const text = typeof record[key] === 'string' ? record[key].replace(/\s+/g, ' ').trim() : ''
      if (!text || text.length > caps[key]) throw new Error('创新点字段无效。')
      next[key] = text
    }
    return next
  })
}

/** Pull a valid trio out of an assistant message when the save tool result is not available yet. */
export function ideasFromText(text: string): ResearchIdea[] | null {
  const match = text.match(/```singularity-ideas\s*([\s\S]*?)```/)
  if (!match) return null
  try { return validateIdeas(JSON.parse(match[1])) } catch { return null }
}

export function projectIdeaSelectionMessage(idea: ResearchIdea): string {
  return `【选定创新点】我选择这一张，请只迭代这一个，不要再给出另外的创新点。
名称：${idea.title}
视角：${ideaPerspectiveLabels[idea.perspective]}
核心问题：${idea.problem}
假设：${idea.hypothesis}
机制：${idea.mechanism}
证伪标准：${idea.falsifier}
最小实验：${idea.minimalExperiment}
最近的已有工作：${idea.nearestWork}
尚未核实：${idea.unknown}
先指出最弱的一环，再收紧机制、改证伪标准，或建议放弃。没有新证据时不要把失败解释圆。`
}

/** Ask for a fresh trio. The skill travels with the message so an older conversation still uses the same method. */
export function projectIdeaRequest(projectId: string, skill = ''): string {
  const method = skill.trim() ? `${skill.trim()}\n\n` : ''
  return `${method}【再想三个】项目 id：${projectId}
请按上面的方法重新给出大约 3 个方向不同的创新点。先用论文工具核对最接近的已有工作；没读到就在 nearestWork 写「尚未对照文献」。然后调用 research_save_ideas 正好一次，projectId 用这个项目 id。三个 perspective 互不相同，每个都有证伪标准。同一份 JSON 放进一个 singularity-ideas 围栏。正文不超过 80 个字，不要重复卡片全文。`
}
