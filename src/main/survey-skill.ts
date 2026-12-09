import fs from 'node:fs'
import path from 'node:path'

/** The field-survey method, or an empty string when this install has no skill file. */
export function loadFieldSurveySkill(resources: string): string {
  try { return fs.readFileSync(path.join(resources, 'skills', 'field-survey', 'SKILL.md'), 'utf8') } catch { return '' }
}
