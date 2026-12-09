import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { validateIdeas, type ResearchIdeaRound } from '../shared/research-ideas'

function open(databasePath: string): DatabaseSync {
  const db = new DatabaseSync(databasePath)
  db.exec('PRAGMA busy_timeout = 3000;')
  db.exec(`CREATE TABLE IF NOT EXISTS research_idea_rounds (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    ideas_json TEXT NOT NULL,
    selected_id TEXT,
    created_at TEXT NOT NULL
  )`)
  return db
}

function roundFrom(projectId: string, row: { id: string, ideas_json: string, selected_id: string | null, created_at: string }): ResearchIdeaRound {
  return { id: row.id, projectId, ideas: validateIdeas({ ideas: JSON.parse(row.ideas_json) }), selectedId: row.selected_id, createdAt: row.created_at }
}

/** Latest trio saved for a project. A missing table or a corrupt row yields nothing rather than a broken card. */
export function latestIdeaRound(databasePath: string, projectId: string): ResearchIdeaRound | null {
  const db = open(databasePath)
  try {
    const row = db.prepare('SELECT id, ideas_json, selected_id, created_at FROM research_idea_rounds WHERE project_id = ? ORDER BY created_at DESC LIMIT 1').get(projectId) as { id: string, ideas_json: string, selected_id: string | null, created_at: string } | undefined
    if (!row) return null
    try { return roundFrom(projectId, row) } catch { return null }
  } finally { db.close() }
}

export function selectIdea(databasePath: string, projectId: string, ideaId: string): ResearchIdeaRound {
  const db = open(databasePath)
  try {
    const row = db.prepare('SELECT id, ideas_json, selected_id, created_at FROM research_idea_rounds WHERE project_id = ? ORDER BY created_at DESC LIMIT 1').get(projectId) as { id: string, ideas_json: string, selected_id: string | null, created_at: string } | undefined
    if (!row) throw new Error('还没有可选择的创新点。')
    const round = roundFrom(projectId, row)
    if (!round.ideas.some((idea) => idea.id === ideaId)) throw new Error('这个创新点不在当前的三张卡片里。')
    db.prepare('UPDATE research_idea_rounds SET selected_id = ? WHERE id = ?').run(ideaId, round.id)
    return { ...round, selectedId: ideaId }
  } finally { db.close() }
}

export function saveIdeaRound(databasePath: string, projectId: string, ideasJson: string): string {
  const ideas = validateIdeas(JSON.parse(ideasJson))
  const db = open(databasePath)
  try {
    const id = randomUUID()
    db.prepare('INSERT INTO research_idea_rounds (id, project_id, ideas_json, selected_id, created_at) VALUES (?, ?, ?, NULL, ?)').run(id, projectId, JSON.stringify(ideas), new Date().toISOString())
    return id
  } finally { db.close() }
}
