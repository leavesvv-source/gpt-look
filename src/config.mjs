import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const CONFIG_DIR = path.join(os.homedir(), '.gpt-look')
export const CONFIG_PATH = path.join(CONFIG_DIR, 'config.json')

export const DEFAULT_CONFIG = {
  theme: 'afternoon',
  auto: false,
  port: 9229,
  veil: 0.42,
  side: 'auto', // 'auto' | 'left' | 'right'
  leftPanel: 340,
  rightPanel: 0,
  tzOffset: null, // minutes east of UTC, or null for system timezone
  reducedMotion: false,
  showWidget: true,
}

export function readConfig() {
  try {
    return { ...DEFAULT_CONFIG, ...JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) }
  } catch {
    return { ...DEFAULT_CONFIG }
  }
}

export function writeConfig(next) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true })
  fs.writeFileSync(CONFIG_PATH, `${JSON.stringify({ ...DEFAULT_CONFIG, ...next }, null, 2)}\n`)
}
