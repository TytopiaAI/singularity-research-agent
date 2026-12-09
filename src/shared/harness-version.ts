import manifest from '../../package.json'

export const APP_VERSION = manifest.version
export const HARNESS_VERSION = manifest.dependencies['@deepseek-ai/dsh']
