import { describe, expect, it } from 'vitest'
import { validateFieldSurvey } from '../src/shared/field-survey'

const map = {
  trends: ['正式发表把独立划分写成前提。', '预印本把解释性定位当成尚未闭合的问题。'],
  tree: [{ name: '重建', note: '用重建失败标异常。', children: [{ name: '记忆库', note: '用正常特征代替端到端重建。' }] }, { name: '评估', note: '比较划分和基线。' }],
  frontier: ['跨数据集阈值还没被证实。', '解释性输出没有统一协议。'],
  openProblems: ['划分泄漏写得很多，独立核验很少。', '跨数据集分数比较仍是推演。'],
}

describe('validateFieldSurvey', () => {
  it('keeps a two-level classification and the three field lists', () => {
    const survey = validateFieldSurvey(map)
    expect(survey.tree[0].children?.[0].name).toBe('记忆库')
    expect(survey.frontier).toHaveLength(2)
    expect(survey.openProblems[1]).toContain('推演')
  })

  it('rejects a thin list, a third level, and an empty branch note', () => {
    expect(() => validateFieldSurvey({ ...map, trends: ['只有一条'] })).toThrow('发展趋势')
    expect(() => validateFieldSurvey({ ...map, tree: [{ name: '只有一支', note: '不成分类。' }] })).toThrow('分类树')
    const deep = { ...map, tree: [{ name: '重建', note: '一层。', children: [{ name: '记忆库', note: '二层。', children: [{ name: '再分', note: '三层。' }] }] }, { name: '评估', note: '另一支。' }] }
    expect(() => validateFieldSurvey(deep)).toThrow('两层')
    expect(() => validateFieldSurvey({ ...map, frontier: ['太短的前沿。', '   '] })).toThrow('前沿问题')
  })
})
