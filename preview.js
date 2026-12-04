const themes = {
  morning: {
    title: '清晨·睡衣早餐', image: 'morning.webp', mode: 'light', side: 'right',
    paper: '#f9f3eb', sidebar: '#f3eae0', surface: '#fbf6f0', surfaceAlt: '#fffaf4',
    composer: '#fffaf4', userBubble: '#efe2d6', text: '#2d2123', textSecondary: '#655156',
    muted: '#846e73', border: 'rgba(92,62,68,0.11)', accent: '#9a68b8',
  },
  afternoon: {
    title: '午后·窗边读书', image: 'afternoon.webp', mode: 'light', side: 'right',
    paper: '#f6f0ea', sidebar: '#efe6de', surface: '#faf5ef', surfaceAlt: '#fdf9f5',
    composer: '#fdfaf6', userBubble: '#ece3f2', text: '#2c2329', textSecondary: '#61535c',
    muted: '#7e6e78', border: 'rgba(84,65,96,0.11)', accent: '#7f62b5',
  },
  cafe: {
    title: '咖啡店·女仆茶点', image: 'cafe.webp', mode: 'light', side: 'left',
    paper: '#f5eee6', sidebar: '#ece3d9', surface: '#faf4ec', surfaceAlt: '#fdf9f3',
    composer: '#fdf9f4', userBubble: '#efe2d8', text: '#2c211e', textSecondary: '#64504a',
    muted: '#826b64', border: 'rgba(88,60,52,0.12)', accent: '#9c5e78',
  },
  rain: {
    title: '雨天·窗边热茶', image: 'rain.webp', mode: 'light', side: 'right',
    paper: '#eaeef6', sidebar: '#e1e6f0', surface: '#f1f4fa', surfaceAlt: '#f7f9fd',
    composer: '#f8fafe', userBubble: '#dfe4f2', text: '#212636', textSecondary: '#515a72',
    muted: '#6d7790', border: 'rgba(58,70,108,0.12)', accent: '#6371ad',
  },
  dusk: {
    title: '黄昏·放学制服', image: 'dusk.webp', mode: 'light', side: 'left',
    paper: '#f6ecef', sidebar: '#ede0e5', surface: '#faf2f4', surfaceAlt: '#fdf7f9',
    composer: '#fdf8f9', userBubble: '#efdfe8', text: '#302029', textSecondary: '#6b4f5d',
    muted: '#886a79', border: 'rgba(104,62,84,0.12)', accent: '#9d5882',
  },
  night: {
    title: '夜读·台灯星夜', image: 'night.webp', mode: 'dark', side: 'right',
    paper: '#1f2134', sidebar: '#181a2b', surface: '#26283e', surfaceAlt: '#2e314b',
    composer: '#2a2d45', userBubble: '#383b5c', text: '#f1eef7', textSecondary: '#c4c0d8',
    muted: '#9994b4', border: 'rgba(196,184,232,0.14)', accent: '#b992e8',
  },
}

const $ = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
Object.entries(themes).forEach(([id, t]) => $('theme').add(new Option(t.title, id)))
$('theme').value = themes[params.get('theme')] ? params.get('theme') : 'afternoon'

function auto() {
  const now = new Date()
  const h = now.getHours()
  if (h >= 5 && h < 9) return 'morning'
  if (h >= 9 && h < 16) return ['afternoon', 'cafe', 'rain'][now.getDate() % 3]
  if (h >= 16 && h < 19) return 'dusk'
  return 'night'
}

function render() {
  const id = $('theme').value
  const t = themes[id]
  const root = document.documentElement
  root.dataset.theme = id
  root.style.colorScheme = t.mode
  root.style.setProperty('--paper', t.paper)
  root.style.setProperty('--sidebar', t.sidebar)
  root.style.setProperty('--surface', t.surface)
  root.style.setProperty('--surface-alt', t.surfaceAlt)
  root.style.setProperty('--composer', t.composer)
  root.style.setProperty('--user-bubble', t.userBubble)
  root.style.setProperty('--text', t.text)
  root.style.setProperty('--text-secondary', t.textSecondary)
  root.style.setProperty('--muted', t.muted)
  root.style.setProperty('--border', t.border)
  root.style.setProperty('--accent', t.accent)
  root.style.setProperty('--veil', `${Number($('veil').value) / 100}`)
  root.style.setProperty('--left', `${$('left').value}px`)

  $('veilValue').value = `${$('veil').value}%`
  $('leftValue').value = `${$('left').value}px`
  $('subtitle').textContent = t.title

  const sidePref = $('side').value
  const side = sidePref === 'auto' ? t.side : sidePref
  const canvas = document.querySelector('.canvas')
  canvas.classList.toggle('art-left', side === 'left')
  $('art').src = `assets/${t.image}`
  $('art').alt = t.title
}

$('theme').onchange = render
$('side').onchange = render
;['veil', 'left', 'motion'].forEach(id => ($(id).oninput = render))
$('auto').onclick = () => {
  $('theme').value = auto()
  render()
}
render()
