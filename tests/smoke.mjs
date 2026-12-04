import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { themeList, findTheme, getTheme, withImage, withWebp } from '../src/themes.mjs'
import { buildParticleSvg } from '../src/particles.mjs'
import { autoThemeId, parseOffset, formatOffset } from '../src/schedule.mjs'
import { buildInjection, resetExpression } from '../src/injection.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
assert.equal(themeList.length, 6)
assert.deepEqual(themeList.map(t => t.id), ['morning', 'afternoon', 'cafe', 'rain', 'dusk', 'night'])

// Chinese & English alias resolution
assert.equal(findTheme('清晨')?.id, 'morning')
assert.equal(findTheme('午后')?.id, 'afternoon')
assert.equal(findTheme('女仆')?.id, 'cafe')
assert.equal(findTheme('雨天')?.id, 'rain')
assert.equal(findTheme('制服')?.id, 'dusk')
assert.equal(findTheme('夜读')?.id, 'night')

for (const theme of themeList) {
  assert.ok(fs.existsSync(path.join(root, 'assets', theme.image)))
  assert.ok(fs.existsSync(path.join(root, 'assets', theme.image.replace('.png', '.webp'))))
  assert.ok(withImage(theme).imageData.startsWith('data:image/png;base64,'))
  assert.ok(withWebp(theme).imageData.startsWith('data:image/webp;base64,'))
  for (const side of ['left', 'right']) {
    const svg = buildParticleSvg(theme.fx, side)
    assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>'))
    assert.match(svg, /prefers-reduced-motion/)
  }
}

// Schedule & timezone checks
assert.equal(parseOffset('+8'), 480)
assert.equal(parseOffset('-5'), -300)
assert.equal(parseOffset('+5:30'), 330)
assert.equal(formatOffset(480), 'UTC+8')
assert.equal(autoThemeId(Date.UTC(2026, 5, 10, 7, 0), 0), 'morning')
assert.equal(autoThemeId(Date.UTC(2026, 5, 10, 17, 0), 0), 'dusk')
assert.equal(autoThemeId(Date.UTC(2026, 5, 10, 22, 0), 0), 'night')
assert.ok(['afternoon', 'cafe', 'rain'].includes(autoThemeId(Date.UTC(2026, 5, 10, 12, 0), 0)))

// Injection & reset bundle checks
const injected = buildInjection(withWebp(getTheme('afternoon')), { veil: 0.42, side: 'auto' })
assert.ok(injected.length > 10000)
assert.match(injected, /gpt-look-stage/)
assert.match(injected, /gpt-look-layer/)
assert.match(injected, /gpt-look-widget/)
assert.match(resetExpression(), /gpt-look-disabled/)
console.log('gpt-look smoke checks passed (6 themes, aliases, matting assets, SVG particles, schedule, injection)')
