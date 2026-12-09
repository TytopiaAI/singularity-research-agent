import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { validateIdeas as validateToolIdeas } from '../packages/harness-extension/ideas.js'
import { latestIdeaRound, saveIdeaRound, selectIdea } from '../src/main/research-ideas'
import { ideasFromText, projectIdeaRequest, projectIdeaSelectionMessage, validateIdeas } from '../src/shared/research-ideas'

const idea = (perspective: string, title = perspective) => ({
  perspective, title, problem: `${title} 的具体失败`, hypothesis: `${title} 的假设`, mechanism: '只改一步',
  falsifier: '对照没有拉开差距', minimalExperiment: '一组最小对照', nearestWork: '尚未对照文献', unknown: '样本量未核实',
})

const trio = () => ({ ideas: [idea('diagnose'), idea('revisit'), idea('explore')] })

describe('validateIdeas', () => {
  it('accepts exactly three cards with different moves', () => {
    const ideas = validateIdeas(trio())
    expect(ideas.map((item) => item.id)).toEqual(['idea-1', 'idea-2', 'idea-3'])
    expect(validateToolIdeas(trio()).map((item: { perspective: string }) => item.perspective)).toEqual(['diagnose', 'revisit', 'explore'])
  })

  it('rejects a short list, a repeated move, and an empty falsifier', () => {
    expect(() => validateIdeas({ ideas: [idea('diagnose'), idea('revisit')] })).toThrow('正好 3')
    expect(() => validateIdeas({ ideas: [idea('diagnose'), idea('diagnose'), idea('explore')] })).toThrow('不同视角')
    const broken = trio()
    broken.ideas[0].falsifier = '   '
    expect(() => validateIdeas(broken)).toThrow('字段无效')
    expect(() => validateToolIdeas(broken)).toThrow('字段无效')
  })

  it('reads a hidden fence and ignores a fence that is not three valid cards', () => {
    const text = '三个问题。\n```singularity-ideas\n' + JSON.stringify(trio()) + '\n```'
    expect(ideasFromText(text)?.[0].perspective).toBe('diagnose')
    expect(ideasFromText('```singularity-ideas\n{"ideas":[]}\n```')).toBeNull()
    expect(projectIdeaSelectionMessage(validateIdeas(trio())[0])).toContain('【选定创新点】')
    expect(projectIdeaSelectionMessage(validateIdeas(trio())[0])).toContain('只迭代这一个')
    const request = projectIdeaRequest('11111111-1111-4111-8111-111111111111', '方法标记')
    expect(request.startsWith('方法标记')).toBe(true)
    expect(request).toContain('【再想三个】')
    expect(request).toContain('research_save_ideas')
  })
})

describe('research idea rounds', () => {
  it('stores a round and then marks only one of its cards', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'singularity-ideas-'))
    const database = path.join(dir, 'singularity.sqlite')
    const projectId = '11111111-1111-4111-8111-111111111111'
    saveIdeaRound(database, projectId, JSON.stringify(trio()))
    const saved = latestIdeaRound(database, projectId)
    expect(saved?.ideas).toHaveLength(3)
    expect(saved?.selectedId).toBeNull()
    const chosen = selectIdea(database, projectId, 'idea-2')
    expect(chosen.selectedId).toBe('idea-2')
    expect(latestIdeaRound(database, projectId)?.selectedId).toBe('idea-2')
    expect(() => selectIdea(database, projectId, 'idea-9')).toThrow('不在当前')
    expect(latestIdeaRound(database, '22222222-2222-4222-8222-222222222222')).toBeNull()
  })
})
