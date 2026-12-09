/** Keep the field rules aligned with src/shared/research-ideas.ts. */
const perspectives = new Set(['combine', 'transfer', 'revisit', 'diagnose', 'extend', 'explore'])
const fields = ['title', 'problem', 'hypothesis', 'mechanism', 'falsifier', 'minimalExperiment', 'nearestWork', 'unknown']
const caps = { title: 80, problem: 500, hypothesis: 500, mechanism: 700, falsifier: 500, minimalExperiment: 700, nearestWork: 400, unknown: 400 }

export function validateIdeas(value) {
  const ideas = value?.ideas
  if (!Array.isArray(ideas) || ideas.length !== 3) throw new Error('需要正好 3 个创新点。')
  const seen = new Set()
  return ideas.map((idea, index) => {
    if (!idea || typeof idea !== 'object') throw new Error('创新点无效。')
    const perspective = String(idea.perspective ?? '')
    if (!perspectives.has(perspective)) throw new Error('创新点视角无效。')
    if (seen.has(perspective)) throw new Error('三个创新点必须使用不同视角。')
    seen.add(perspective)
    const next = { id: `idea-${index + 1}`, perspective }
    for (const key of fields) {
      const text = typeof idea[key] === 'string' ? idea[key].replace(/\s+/g, ' ').trim() : ''
      if (!text || text.length > caps[key]) throw new Error('创新点字段无效。')
      next[key] = text
    }
    return next
  })
}
