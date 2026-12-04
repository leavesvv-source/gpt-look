#!/usr/bin/env node
import fs from 'node:fs'
import http from 'node:http'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { cdpTargets, evaluateAll, withCdp } from './cdp.mjs'
import { CONFIG_PATH, readConfig, writeConfig } from './config.mjs'
import { buildInjection, enableExpression, resetExpression } from './injection.mjs'
import { autoThemeId, clockSummary, parseOffset } from './schedule.mjs'
import { DEFAULT_THEME, findTheme, getTheme, themeList, withWebp } from './themes.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = process.argv.slice(2)
const command = arg[0] || 'list'
const log = message => process.stdout.write(`${message}\n`)
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

function usage() {
  log(`gpt-look · Codex 桌面端 GPT 娘主题 Mod

用法：
  node src/cli.mjs start [theme|auto] [--port 9229]   一键启动 Codex 并注入主题
  node src/cli.mjs list [--aliases]                   列出全部 6 套主题（含中文别名）
  node src/cli.mjs apply <theme|别名|auto>             切换主题并注入当前 Codex 窗口
  node src/cli.mjs demo [秒数]                        在 Codex 内轮播演示 6 套主题
  node src/cli.mjs config [选项]                      调整遮罩、位置、时区、动画等设置
      --veil <0-100>          消息遮罩百分比（默认 42，0 为全透明）
      --side <auto|left|right> 立绘位置（默认 auto）
      --tz <+8|-5|auto>       自动模式时区（默认跟随系统）
      --left <px>             左侧栏回退宽度
      --right <px>            右侧栏回退宽度
      --reduced-motion        关闭粒子动画
      --motion                开启粒子动画
      --widget / --no-widget  显示或隐藏右下角快捷切换胶囊（仍可用 ⌘⇧G 呼出）
  node src/cli.mjs watch [--interval 600]             守护新窗口与自动时段切换
  node src/cli.mjs preview [theme] [--open]           在浏览器打开离线预览
  node src/cli.mjs status [--port 9229]               查看当前配置与连接状态
  node src/cli.mjs reset [--port 9229]                一键恢复 Codex 原始外观
`)
}

function parsePort() {
  const index = arg.indexOf('--port')
  const value = index >= 0 ? Number(arg[index + 1]) : readConfig().port
  return Number.isInteger(value) && value > 0 ? value : 9229
}

function list() {
  const showAliases = arg.includes('--aliases') || arg.includes('-a') || command === 'ls'
  const config = readConfig()
  const active = config.auto ? autoThemeId(Date.now(), config.tzOffset) : config.theme
  for (const theme of themeList) {
    const mark = theme.id === active ? '●' : '○'
    const mode = theme.mode === 'dark' ? '深色' : '浅色'
    const side = theme.side === 'left' ? '左' : '右'
    const base = `${mark} ${theme.id.padEnd(10)} ${theme.title}（${mode}·默认${side}）`
    log(showAliases ? `${base}  别名：${theme.aliases.join('、')}` : base)
  }
  log(`\n当前模式：${config.auto ? `自动（${clockSummary(Date.now(), config.tzOffset)}）` : `固定 ${config.theme}`}`)
}

async function injectToPort(port, theme, config) {
  const targets = await cdpTargets(port)
  const source = buildInjection(withWebp(theme), config)
  const results = []
  for (const target of targets) {
    try {
      await withCdp(target, async call => {
        await call('Runtime.evaluate', { expression: enableExpression(), returnByValue: true })
        await call('Page.addScriptToEvaluateOnNewDocument', { source })
        await call('Runtime.evaluate', { expression: source, awaitPromise: true, returnByValue: true })
      })
      results.push(`✓ ${target.title || target.url}`)
    } catch (error) {
      results.push(`✗ ${target.title || target.url} ${error.message}`)
    }
  }
  return { targets, results }
}

async function apply(rawId, { silentNoPort = false } = {}) {
  const config = readConfig()
  const isAuto = rawId === 'auto' || rawId === '自动'
  const chosenTheme = isAuto
    ? getTheme(autoThemeId(Date.now(), config.tzOffset))
    : findTheme(rawId || config.theme || DEFAULT_THEME)

  if (!chosenTheme) {
    throw new Error(`未知主题「${rawId}」，可用主题：${themeList.map(t => `${t.id}(${t.title.split('·')[0]})`).join('、')}、auto`)
  }

  const next = { ...config, theme: chosenTheme.id, auto: isAuto }
  writeConfig(next)

  const port = parsePort()
  try {
    const { results } = await injectToPort(port, chosenTheme, next)
    const modeLabel = chosenTheme.mode === 'dark' ? '深色' : '浅色'
    const extra = isAuto ? `（自动模式 · ${clockSummary(Date.now(), next.tzOffset)}）` : ''
    log(`已应用 ${chosenTheme.title}（${modeLabel}）${extra}\n${results.join('\n')}`)
    return true
  } catch {
    if (!silentNoPort) {
      log(`配置已保存到 ${CONFIG_PATH}。\n未连接到 Codex DevTools 端口 ${port}。请先退出已运行的 Codex，再执行：node src/cli.mjs start`)
      process.exitCode = 2
    }
    return false
  }
}

async function demo() {
  const seconds = arg[1] ? Number(arg[1]) : 6
  if (!Number.isFinite(seconds) || seconds < 2 || seconds > 60) {
    throw new Error('轮播间隔必须是 2 到 60 之间的秒数')
  }
  const port = parsePort()
  const config = readConfig()
  const theme = getTheme(config.auto ? autoThemeId(Date.now(), config.tzOffset) : config.theme)
  await injectToPort(port, theme, config)
  await evaluateAll(port, `window.__GPT_LOOK_API__?.startDemo(${seconds}); true`)
  log(`已在 Codex 内启动 6 套主题轮播（每套 ${seconds} 秒）。点右下角胶囊或执行 apply 即可停止。`)
}

async function reset() {
  const config = readConfig()
  writeConfig({ ...config, auto: false })
  const port = parsePort()
  try {
    const { results } = await evaluateAll(port, resetExpression())
    log(`已恢复 Codex 原始外观。\n${results.map(r => `${r.ok ? '✓' : '✗'} ${r.target}`).join('\n')}`)
  } catch {
    log(`本地配置已重置。当前没有连接到 Codex DevTools 端口 ${port}，重新启动 Codex 后不会加载 gpt-look。`)
  }
}

async function updateConfig() {
  const current = readConfig()
  const next = { ...current }
  for (const [key, option] of [['veil', '--veil'], ['leftPanel', '--left'], ['rightPanel', '--right']]) {
    const index = arg.indexOf(option)
    if (index >= 0) {
      const value = Number(arg[index + 1])
      const max = key === 'veil' ? 100 : 1200
      if (!Number.isFinite(value) || value < 0 || value > max) {
        throw new Error(`${option} 必须是 0 到 ${max} 的数字`)
      }
      next[key] = key === 'veil' ? value / 100 : Math.round(value)
    }
  }
  const sideIdx = arg.indexOf('--side')
  if (sideIdx >= 0) {
    const val = arg[sideIdx + 1]
    if (!['auto', 'left', 'right'].includes(val)) throw new Error('--side 只能是 auto、left 或 right')
    next.side = val
  }
  const tzIdx = arg.indexOf('--tz')
  if (tzIdx >= 0) {
    const val = arg[tzIdx + 1]
    if (val === 'auto' || val === '自动') next.tzOffset = null
    else {
      const parsed = parseOffset(val)
      if (parsed === undefined) throw new Error('--tz 格式应为 +8、-5、+5:30 或 auto')
      next.tzOffset = parsed
    }
  }
  if (arg.includes('--reduced-motion')) next.reducedMotion = true
  if (arg.includes('--motion')) next.reducedMotion = false
  if (arg.includes('--no-widget')) next.showWidget = false
  if (arg.includes('--widget')) next.showWidget = true

  writeConfig(next)
  log(`配置已保存到 ${CONFIG_PATH}`)
  // Push live if Codex is already connected
  const active = next.auto ? autoThemeId(Date.now(), next.tzOffset) : next.theme
  try {
    await injectToPort(parsePort(), getTheme(active), next)
    log('已同步更新到当前运行的 Codex 窗口。')
  } catch {
    // Offline config update is fine
  }
}

async function waitForTargets(port, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const targets = await cdpTargets(port)
      if (targets.length > 0) return targets
    } catch {}
    await sleep(450)
  }
  return []
}

async function start() {
  const port = parsePort()
  const rawTheme = arg[1] && !arg[1].startsWith('--') ? arg[1] : null
  const config = readConfig()
  const targetId = rawTheme || (config.auto ? 'auto' : config.theme)

  let connected = false
  try {
    connected = (await cdpTargets(port)).length > 0
  } catch {}

  if (!connected) {
    const app = '/Applications/ChatGPT.app/Contents/MacOS/ChatGPT'
    if (!fs.existsSync(app)) throw new Error(`找不到 ${app}`)
    log(`正在以调试端口 ${port} 启动 Codex 桌面端...`)
    const child = spawn(app, [`--remote-debugging-port=${port}`], { detached: true, stdio: 'ignore' })
    child.unref()
    const targets = await waitForTargets(port, 25_000)
    if (targets.length === 0) {
      throw new Error(`等待端口 ${port} 超时。如果原本已有未带调试端口的 Codex 在运行，请先彻底退出 Codex（⌘Q）后再执行 start。`)
    }
    await sleep(1500)
  }

  await apply(targetId)
  log('提示：可在 Codex 右下角点击 ✦ 胶囊或按 ⌘⇧G 直接切换主题与参数。')
}

async function watch() {
  const idx = arg.indexOf('--interval')
  const interval = Math.max(60, Number(idx >= 0 ? arg[idx + 1] : 600)) * 1000
  log(`守护模式已启动：每 ${Math.round(interval / 60000)} 分钟检查自动时段，并自动注入新打开的 Codex 窗口。按 Ctrl-C 停止。`)
  const port = parsePort()
  const seen = new Set()

  const syncOnce = async (force = false) => {
    const config = readConfig()
    const id = config.auto ? autoThemeId(Date.now(), config.tzOffset) : config.theme
    try {
      const targets = await cdpTargets(port)
      const fresh = targets.some(t => !seen.has(t.id))
      if (force || fresh) {
        await injectToPort(port, getTheme(id), config)
        targets.forEach(t => seen.add(t.id))
      }
    } catch {}
  }

  await syncOnce(true)
  setInterval(() => syncOnce(false), 5000)
  setInterval(() => syncOnce(true), interval)
}

async function status() {
  const config = readConfig()
  const port = parsePort()
  const resolved = config.auto ? autoThemeId(Date.now(), config.tzOffset) : config.theme
  log(`配置文件 ${CONFIG_PATH}
主题     ${config.auto ? `auto（当前 ${getTheme(resolved).title}）` : `${config.theme}（${getTheme(resolved).title}）`}
时钟     ${clockSummary(Date.now(), config.tzOffset)}
消息遮罩 ${Math.round(config.veil * 100)}%
立绘位置 ${config.side}
动画     ${config.reducedMotion ? '减少动态' : '开启'}
悬浮胶囊 ${config.showWidget ? '显示' : '隐藏（可用 ⌘⇧G 呼出）'}`)
  try {
    const targets = await cdpTargets(port)
    log(`DevTools 已连接（端口 ${port}，${targets.length} 个页面目标）`)
  } catch {
    log(`DevTools 未连接（端口 ${port}）`)
  }
}

function servePreview(themeId) {
  const port = 4317
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, `http://${request.headers.host}`)
    const file = url.pathname === '/' ? 'preview.html' : url.pathname.slice(1)
    const full = path.resolve(ROOT, file)
    if (!full.startsWith(ROOT) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
      response.writeHead(404)
      response.end('Not found')
      return
    }
    const ext = path.extname(full)
    const type = ext === '.html' ? 'text/html; charset=utf-8'
      : ext === '.css' ? 'text/css'
        : ext === '.js' ? 'text/javascript'
          : ext === '.webp' ? 'image/webp'
            : 'image/png'
    response.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' })
    fs.createReadStream(full).pipe(response)
  })
  server.listen(port, '127.0.0.1', () => {
    const target = findTheme(themeId)?.id || DEFAULT_THEME
    const url = `http://127.0.0.1:${port}/?theme=${encodeURIComponent(target)}`
    log(`预览地址 ${url}`)
    if (arg.includes('--open')) spawn('open', [url], { stdio: 'ignore', detached: true }).unref()
  })
}

function launch() {
  const port = parsePort()
  const app = '/Applications/ChatGPT.app/Contents/MacOS/ChatGPT'
  if (!fs.existsSync(app)) throw new Error(`找不到 ${app}`)
  const child = spawn(app, [`--remote-debugging-port=${port}`], { detached: true, stdio: 'ignore' })
  child.unref()
  log(`已请求启动 Codex，DevTools 端口 ${port}。如需一步启动并自动注入，推荐直接用：node src/cli.mjs start`)
}

try {
  if (command === 'list' || command === 'ls') list()
  else if (command === 'start') await start()
  else if (command === 'preview') servePreview(arg[1])
  else if (command === 'apply') await apply(arg[1] || readConfig().theme)
  else if (command === 'demo') await demo()
  else if (command === 'reset') await reset()
  else if (command === 'status') await status()
  else if (command === 'config') await updateConfig()
  else if (command === 'watch') await watch()
  else if (command === 'launch') launch()
  else usage()
} catch (error) {
  process.stderr.write(`gpt-look: ${error.message}\n`)
  process.exitCode = 1
}
