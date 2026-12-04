// Deterministic SVG ambient particle layer inspired by bananaeat/xiaoke-look.
// Pure CSS keyframes on inline SVG <use> elements, with resting positions when
// prefers-reduced-motion or manual reduced-motion is enabled.

const SHAPES = {
  pe: '<g id="gl-pe"><path fill="#c89ee0" d="M0 0c10-7 24-6 31 3c-8 8-22 8-31-3z"/><path fill="#956ab8" opacity=".55" d="M3 1c9 1 18 1 25 1c-8 3-18 1-25-1z"/></g>',
  bl: '<g id="gl-bl"><circle r="7" fill="#d9b6ee"/>'
    + Array.from({ length: 5 }, (_, k) => `<ellipse rx="4.5" ry="11" cy="-12" fill="#ead6f7" transform="rotate(${k * 72})"/>`).join('')
    + '<circle r="4" fill="#9c72c2"/></g>',
  lf: '<path id="gl-lf" fill="#99a88c" d="M0 0c7-13 21-16 31-11c-6 11-18 17-31 11z"/>',
  mp: '<path id="gl-mp" d="M0 15V6L-12 10L-8 1L-18-4L-10-6L-12-15L-4-10L0-19L4-10L12-15L10-6L18-4L8 1L12 10L0 6z"/>',
  st: '<path id="gl-st" d="M0-13L3-3L13 0L3 3L0 13L-3 3L-13 0L-3-3z"/>',
  dot: '<circle id="gl-dot" r="3.5"/>',
  sh: '<g id="gl-sh"><path stroke="url(#gl-shg)" stroke-width="2.6" stroke-linecap="round" d="M0 0L160-80"/><circle r="3" fill="#fff4d2"/></g>',
  rn: '<path id="gl-rn" stroke-width="2" stroke-linecap="round" d="M0 0l-12 62"/>',
  rp: '<ellipse id="gl-rp" rx="28" ry="7" fill="none" stroke-width="2"/>',
  bd: '<path id="gl-bd" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M-13 2c3-6 9-7 13 0c4-7 10-6 13 0"/>',
  sm: '<path id="gl-sm" fill="none" stroke-width="2.6" stroke-linecap="round" d="M0 28c-7-7 7-14 0-21s7-14 0-21"/>',
  bn: '<g id="gl-bn"><ellipse rx="7" ry="10" fill="#7d5948"/><path fill="none" stroke="#473026" stroke-width="2" d="M0-8c-3.5 4 3.5 12 0 16"/></g>',
  ht: '<path id="gl-ht" d="M0 4c-9-7-13-11-13-16c0-5 6-8 13-1c7-7 13-4 13 1c0 5-4 9-13 16z"/>',
}

const ANIM = {
  drift: '0%{transform:translate(0,-90px) rotate(0deg);opacity:0}12%{opacity:.82}82%{opacity:.82}100%{transform:translate(-140px,340px) rotate(185deg);opacity:0}',
  mote: '0%{transform:translate(0,26px);opacity:0}20%{opacity:.68}80%{opacity:.68}100%{transform:translate(46px,-120px);opacity:0}',
  tw: '0%{opacity:.22}50%{opacity:.92}100%{opacity:.22}',
  shoot: '0%{transform:translate(0,0);opacity:0}2%{opacity:.95}9%{transform:translate(-340px,170px);opacity:0}100%{transform:translate(-340px,170px);opacity:0}',
  rise: '0%{transform:translate(0,40px);opacity:0}16%{opacity:.58}84%{opacity:.58}100%{transform:translate(14px,-170px);opacity:0}',
  fall: '0%{transform:translate(68px,-350px);opacity:0}10%{opacity:.52}90%{opacity:.52}100%{transform:translate(-68px,350px);opacity:0}',
  ripple: '0%{transform:scale(.22);opacity:.65}100%{transform:scale(1.55);opacity:0}',
  spin: '0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}',
  bob: '0%{transform:translate(0,0) rotate(-5deg)}50%{transform:translate(0,-12px) rotate(5deg)}100%{transform:translate(0,0) rotate(-5deg)}',
  fly: '0%{transform:translate(0,0);opacity:0}8%{opacity:.72}86%{opacity:.72}100%{transform:translate(-760px,-110px);opacity:0}',
  steam: '0%{transform:translate(0,26px) scale(.72);opacity:0}25%{opacity:.46}75%{opacity:.36}100%{transform:translate(10px,-135px) scale(1.18);opacity:0}',
}

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function buildParticleSvg(fx, side = 'right', seed = 17) {
  const W = 1600
  const H = 1000
  const rnd = mulberry32(seed + fx.length * 97 + (side === 'left' ? 31 : 0))
  const rand = (min, max) => min + rnd() * (max - min)
  const randInt = (min, max) => Math.round(rand(min, max))

  const usedShapes = new Set()
  const usedAnims = new Set()
  const items = []

  // Coordinates are authored assuming character is on the RIGHT (blank area is x=40..1080).
  // When character is on the LEFT, mirror X across W so particles float in the right blank area.
  const place = (shape, count, area, anim, dur, restOp, opts = {}) => {
    const { fill = null, stroke = null, scale = [0.7, 1.15], rot = [0, 0], spin = null } = opts
    usedShapes.add(shape)
    usedAnims.add(anim)
    if (spin) usedAnims.add('spin')

    for (let i = 0; i < count; i++) {
      let x = randInt(area[0], area[2])
      const y = randInt(area[1], area[3])
      if (side === 'left') x = W - x
      const s = rand(scale[0], scale[1])
      const r = randInt(rot[0], rot[1])
      const du = rand(dur[0], dur[1])
      const de = -rand(0, du)
      const paint = (fill ? ` fill="${fill}"` : '') + (stroke ? ` stroke="${stroke}"` : '')
      let inner = `<use href="#gl-${shape}"${paint}/>`
      if (spin) {
        inner = `<g class="gl-sp" style="animation-duration:${rand(spin[0], spin[1]).toFixed(0)}s">${inner}</g>`
      }
      items.push(
        `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s.toFixed(2)})">`
        + `<g class="gl-${anim}" style="animation-duration:${du.toFixed(1)}s;animation-delay:${de.toFixed(1)}s;opacity:${restOp}">${inner}</g></g>`,
      )
    }
  }

  const BLANK = [40, 20, 1080, 920]
  const WIDE = [60, 40, 1480, 920]

  if (fx === 'morning') {
    place('dot', 22, WIDE, 'mote', [26, 48], 0.55, { fill: '#f0cf82', scale: [0.45, 1.05] })
    place('bd', 5, [300, 70, 1180, 420], 'fly', [38, 66], 0.58, { stroke: '#8f84a8', scale: [0.65, 1.0], rot: [-6, 6] })
    place('lf', 6, BLANK, 'drift', [54, 86], 0.65, { scale: [0.55, 0.95], rot: [-45, 45] })
    place('sm', 4, [120, 560, 760, 900], 'steam', [8, 13], 0.30, { stroke: '#cabba8', scale: [0.8, 1.2] })
  } else if (fx === 'afternoon') {
    place('pe', 15, BLANK, 'drift', [38, 68], 0.78, { scale: [0.65, 1.2], rot: [-60, 60] })
    place('dot', 18, WIDE, 'mote', [28, 52], 0.52, { fill: '#efd28d', scale: [0.45, 1.0] })
    place('bl', 4, [80, 100, 900, 820], 'drift', [72, 104], 0.76, { scale: [0.55, 0.88], spin: [22, 38] })
    place('lf', 5, BLANK, 'drift', [62, 94], 0.68, { scale: [0.6, 1.0], rot: [-40, 40] })
    place('st', 6, BLANK, 'tw', [6, 12], 0.42, { fill: '#c8b2e6', scale: [0.35, 0.65] })
  } else if (fx === 'cafe') {
    place('sm', 8, [80, 380, 960, 900], 'steam', [8, 14], 0.30, { stroke: '#bda490', scale: [0.8, 1.35] })
    place('bn', 9, BLANK, 'drift', [56, 88], 0.76, { scale: [0.55, 0.92], rot: [-90, 90], spin: [20, 38] })
    place('ht', 5, [120, 280, 920, 880], 'rise', [42, 62], 0.45, { fill: '#cf93a6', scale: [0.45, 0.75] })
    place('dot', 14, WIDE, 'mote', [28, 50], 0.46, { fill: '#e5ca9b', scale: [0.45, 0.9] })
  } else if (fx === 'rain') {
    place('rn', 48, [0, -60, 1520, 940], 'fall', [0.95, 1.55], 0.40, { stroke: '#7c8db0', scale: [0.65, 1.05] })
    place('rp', 11, [60, 740, 1320, 980], 'ripple', [3.2, 5.8], 0.35, { stroke: '#8798b8', scale: [0.65, 1.15] })
    place('dot', 12, BLANK, 'mote', [38, 58], 0.34, { fill: '#b0bdd6', scale: [0.55, 1.05] })
  } else if (fx === 'dusk') {
    for (const c of ['#c8667a', '#b65b82', '#d98a7c', '#9c6294']) {
      place('mp', 4, BLANK, 'drift', [38, 66], 0.76, { fill: c, scale: [0.55, 1.0], rot: [-85, 85], spin: [16, 28] })
    }
    place('bd', 6, [360, 60, 1200, 440], 'fly', [38, 64], 0.62, { stroke: '#6d4c68', scale: [0.6, 1.0], rot: [-8, 8] })
    place('dot', 16, WIDE, 'mote', [28, 52], 0.48, { fill: '#eab28c', scale: [0.42, 0.88] })
    place('st', 5, [80, 40, 820, 340], 'tw', [7, 13], 0.62, { fill: '#f7ddb4', scale: [0.4, 0.7] })
  } else {
    // night
    place('st', 26, [40, 30, 1140, 640], 'tw', [6, 15], 0.62, { fill: '#eadba8', scale: [0.3, 0.75] })
    place('st', 6, [80, 50, 920, 460], 'tw', [8, 14], 0.85, { fill: '#f6e8b8', scale: [0.85, 1.15] })
    place('dot', 18, [40, 40, 1180, 720], 'tw', [5, 11], 0.52, { fill: '#c8c0ef', scale: [0.35, 0.65] })
    place('sh', 3, [420, 40, 1260, 340], 'shoot', [22, 36], 0, { scale: [0.75, 1.05] })
    place('dot', 14, [160, 420, 1360, 940], 'mote', [28, 48], 0.52, { fill: '#f2c872', scale: [0.42, 0.85] })
  }

  const timing = k => (
    ['drift', 'mote', 'fall', 'spin', 'rise', 'shoot', 'fly'].includes(k) ? 'linear'
      : k === 'steam' ? 'ease-out'
        : 'ease-in-out'
  )

  const css = [
    ...[...usedAnims].sort().map(k => `@keyframes gl-${k}{${ANIM[k]}}`),
    ...[...usedAnims].filter(k => k !== 'spin').sort().map(k => `.gl-${k}{animation:gl-${k} 30s ${timing(k)} infinite;will-change:transform,opacity}`),
    ...(usedAnims.has('spin') ? ['.gl-sp{animation:gl-spin 30s linear infinite;transform-box:fill-box;transform-origin:center}'] : []),
    ...(usedAnims.has('ripple') ? ['.gl-ripple{transform-box:fill-box;transform-origin:center}'] : []),
    '@media (prefers-reduced-motion: reduce){#gpt-look-particles g{animation:none !important}}',
  ].join('')

  const grad = usedShapes.has('sh')
    ? '<linearGradient id="gl-shg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff4d2" stop-opacity="0"/><stop offset="1" stop-color="#fff4d2"/></linearGradient>'
    : ''
  const defs = [...usedShapes].sort().map(s => SHAPES[s]).join('') + grad

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">`
    + `<style>${css}</style><defs>${defs}</defs><g>${items.join('')}</g></svg>`
}
