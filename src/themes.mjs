import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const asset = name => path.join(ROOT, 'assets', name)
const dataUri = (name, mime = 'image/png') => `data:${mime};base64,${fs.readFileSync(asset(name)).toString('base64')}`
const webpName = name => name.replace(/\.png$/i, '.webp')

export const themes = {
  morning: {
    id: 'morning',
    title: '清晨·睡衣早餐',
    aliases: ['清晨', '早餐', '早上', '睡衣', 'breakfast'],
    mode: 'light',
    image: 'morning.png',
    sourceImage: 'GPT6.png',
    alt: 'GPT 娘穿着睡衣在清晨窗边享用早餐',
    side: 'right',
    face: { x: 0.30, y: 0.23 },
    aspect: 1.5,
    paper: '#f9f3eb',
    sidebar: '#f3eae0',
    surface: '#fbf6f0',
    surfaceAlt: '#fffaf4',
    composer: '#fffaf4',
    userBubble: '#efe2d6',
    text: '#2d2123',
    textSecondary: '#655156',
    muted: '#846e73',
    border: 'rgba(92, 62, 68, 0.11)',
    accent: '#9a68b8',
    accentSoft: 'rgba(154, 104, 184, 0.14)',
    link: '#7249a3',
    fx: 'morning',
  },
  afternoon: {
    id: 'afternoon',
    title: '午后·窗边读书',
    aliases: ['午后', '下午', '读书', '白天', 'day', 'read'],
    mode: 'light',
    image: 'afternoon.png',
    sourceImage: 'GPT3.png',
    alt: 'GPT 娘在午后阳光窗边静静读书',
    side: 'right',
    face: { x: 0.33, y: 0.30 },
    aspect: 1.5,
    paper: '#f6f0ea',
    sidebar: '#efe6de',
    surface: '#faf5ef',
    surfaceAlt: '#fdf9f5',
    composer: '#fdfaf6',
    userBubble: '#ece3f2',
    text: '#2c2329',
    textSecondary: '#61535c',
    muted: '#7e6e78',
    border: 'rgba(84, 65, 96, 0.11)',
    accent: '#7f62b5',
    accentSoft: 'rgba(127, 98, 181, 0.14)',
    link: '#6446a3',
    fx: 'afternoon',
  },
  cafe: {
    id: 'cafe',
    title: '咖啡店·女仆茶点',
    aliases: ['咖啡', '咖啡店', '女仆', '打工', 'coffee', 'maid', 'latte'],
    mode: 'light',
    image: 'cafe.png',
    sourceImage: 'GPT4.png',
    alt: 'GPT 娘穿着女仆装在咖啡店端着热茶与甜点',
    side: 'left',
    face: { x: 0.36, y: 0.20 },
    aspect: 1.5,
    paper: '#f5eee6',
    sidebar: '#ece3d9',
    surface: '#faf4ec',
    surfaceAlt: '#fdf9f3',
    composer: '#fdf9f4',
    userBubble: '#efe2d8',
    text: '#2c211e',
    textSecondary: '#64504a',
    muted: '#826b64',
    border: 'rgba(88, 60, 52, 0.12)',
    accent: '#9c5e78',
    accentSoft: 'rgba(156, 94, 120, 0.14)',
    link: '#864262',
    fx: 'cafe',
  },
  rain: {
    id: 'rain',
    title: '雨天·窗边热茶',
    aliases: ['雨天', '下雨', '喝茶', '毛衣', 'tea', 'rainy'],
    mode: 'light',
    image: 'rain.png',
    sourceImage: 'GPT2.png',
    alt: 'GPT 娘穿着针织毛衣在雨天窗边捧着热茶',
    side: 'right',
    face: { x: 0.33, y: 0.29 },
    aspect: 1.5,
    paper: '#eaeef6',
    sidebar: '#e1e6f0',
    surface: '#f1f4fa',
    surfaceAlt: '#f7f9fd',
    composer: '#f8fafe',
    userBubble: '#dfe4f2',
    text: '#212636',
    textSecondary: '#515a72',
    muted: '#6d7790',
    border: 'rgba(58, 70, 108, 0.12)',
    accent: '#6371ad',
    accentSoft: 'rgba(99, 113, 173, 0.15)',
    link: '#465699',
    fx: 'rain',
  },
  dusk: {
    id: 'dusk',
    title: '黄昏·放学制服',
    aliases: ['黄昏', '傍晚', '放学', '制服', '红叶', 'sunset', 'school'],
    mode: 'light',
    image: 'dusk.png',
    sourceImage: 'GPT1.png',
    alt: 'GPT 娘穿着学院制服站在红叶与黄昏树影下',
    side: 'left',
    face: { x: 0.37, y: 0.21 },
    aspect: 1.5,
    paper: '#f6ecef',
    sidebar: '#ede0e5',
    surface: '#faf2f4',
    surfaceAlt: '#fdf7f9',
    composer: '#fdf8f9',
    userBubble: '#efdfe8',
    text: '#302029',
    textSecondary: '#6b4f5d',
    muted: '#886a79',
    border: 'rgba(104, 62, 84, 0.12)',
    accent: '#9d5882',
    accentSoft: 'rgba(157, 88, 130, 0.15)',
    link: '#853f6a',
    fx: 'dusk',
  },
  night: {
    id: 'night',
    title: '夜读·台灯星夜',
    aliases: ['夜读', '夜晚', '深夜', '台灯', '黑夜', 'dark', 'lamp'],
    mode: 'dark',
    image: 'night.png',
    sourceImage: 'GPT5.png',
    alt: 'GPT 娘在深夜台灯与新月窗边写笔记',
    side: 'right',
    face: { x: 0.33, y: 0.31 },
    aspect: 1.5,
    paper: '#1f2134',
    sidebar: '#181a2b',
    surface: '#26283e',
    surfaceAlt: '#2e314b',
    composer: '#2a2d45',
    userBubble: '#383b5c',
    text: '#f1eef7',
    textSecondary: '#c4c0d8',
    muted: '#9994b4',
    border: 'rgba(196, 184, 232, 0.14)',
    accent: '#b992e8',
    accentSoft: 'rgba(185, 146, 232, 0.20)',
    link: '#b7a8ff',
    fx: 'night',
  },
}

export const DEFAULT_THEME = 'afternoon'
export const DEFAULT_VEIL = 0.56
export const themeList = Object.values(themes)

export function findTheme(query) {
  if (!query) return undefined
  const key = String(query).trim().toLowerCase()
  return themeList.find(
    t => t.id === key || t.aliases.some(a => a.toLowerCase() === key) || t.title.toLowerCase().includes(key),
  )
}

export function getTheme(id = DEFAULT_THEME) {
  return findTheme(id) ?? themes[DEFAULT_THEME]
}

export function withImage(theme) {
  return { ...theme, imageData: dataUri(theme.image, 'image/png') }
}

export function withWebp(theme) {
  const file = fs.existsSync(asset(webpName(theme.image))) ? webpName(theme.image) : theme.image
  const mime = file.endsWith('.webp') ? 'image/webp' : 'image/png'
  return { ...theme, imageData: dataUri(file, mime) }
}

export function allThemesWithWebp() {
  return Object.fromEntries(themeList.map(t => [t.id, withWebp(t)]))
}

export function assetsRoot() {
  return path.join(ROOT, 'assets')
}
