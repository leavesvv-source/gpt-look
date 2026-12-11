import { buildParticleSvg } from './particles.mjs'
import { allThemesWithWebp, DEFAULT_VEIL } from './themes.mjs'

function buildParticleMap(themes) {
  const out = {}
  for (const t of Object.values(themes)) {
    out[t.id] = {
      left: buildParticleSvg(t.fx, 'left'),
      right: buildParticleSvg(t.fx, 'right'),
    }
  }
  return out
}

export function buildInjection(activeTheme, config = {}) {
  const allThemes = allThemesWithWebp()
  if (activeTheme?.id && allThemes[activeTheme.id]) {
    allThemes[activeTheme.id] = { ...allThemes[activeTheme.id], ...activeTheme }
    const compact = allThemesWithWebp()[activeTheme.id]
    if (compact?.imageData) allThemes[activeTheme.id].imageData = compact.imageData
  }
  const particles = buildParticleMap(allThemes)
  const payload = JSON.stringify({
    initialThemeId: activeTheme?.id || config.theme || 'afternoon',
    config: {
      auto: Boolean(config.auto),
      veil: Number.isFinite(Number(config.veil)) ? Number(config.veil) : DEFAULT_VEIL,
      side: config.side === 'left' || config.side === 'right' ? config.side : 'auto',
      leftPanel: Number.isFinite(Number(config.leftPanel)) ? Number(config.leftPanel) : 340,
      rightPanel: Number.isFinite(Number(config.rightPanel)) ? Number(config.rightPanel) : 0,
      tzOffset: typeof config.tzOffset === 'number' && Number.isFinite(config.tzOffset) ? config.tzOffset : null,
      reducedMotion: Boolean(config.reducedMotion),
      showWidget: config.showWidget !== false,
    },
    themes: allThemes,
    particles,
  })

  return `(() => {
    const PAYLOAD = ${payload};
    const DISABLED_KEY = 'gpt-look-disabled';
    const STATE_KEY = 'gpt-look-state-v3';
    const TRANSCRIPT = 760;
    const FACE_MARGIN = 96;

    const cleanup = () => {
      if (typeof window.__GPT_LOOK_CLEANUP__ === 'function') {
        try { window.__GPT_LOOK_CLEANUP__(); } catch {}
      }
      document.querySelectorAll('#gpt-look-style, #gpt-look-stage, #gpt-look-layer, #gpt-look-particles, #gpt-look-widget').forEach(n => n.remove());
      document.querySelectorAll('.gpt-look-main, .gpt-look-surface-host, .gpt-look-shell').forEach(n => {
        n.classList.remove('gpt-look-main', 'gpt-look-surface-host', 'gpt-look-shell');
      });
      const root = document.documentElement;
      if (window.__GPT_LOOK_ORIG_THEME__ !== undefined) {
        if (window.__GPT_LOOK_ORIG_THEME__ === null) root.removeAttribute('data-theme');
        else root.setAttribute('data-theme', window.__GPT_LOOK_ORIG_THEME__);
      }
      root.style.removeProperty('color-scheme');
      root.removeAttribute('data-gpt-look');
      root.removeAttribute('data-gpt-look-mode');
      root.removeAttribute('data-gpt-look-reduced');
      window.__GPT_LOOK_INSTALLED__ = false;
      window.__GPT_LOOK_CLEANUP__ = null;
    };

    if (localStorage.getItem(DISABLED_KEY) === '1') {
      cleanup();
      return { ok: true, disabled: true };
    }

    cleanup();

    const root = document.documentElement;
    if (window.__GPT_LOOK_ORIG_THEME__ === undefined) {
      window.__GPT_LOOK_ORIG_THEME__ = root.getAttribute('data-theme');
    }

    const state = {
      themeId: PAYLOAD.initialThemeId,
      auto: PAYLOAD.config.auto,
      veil: Math.max(0, Math.min(0.92, PAYLOAD.config.veil)),
      side: PAYLOAD.config.side,
      leftPanel: Math.max(0, PAYLOAD.config.leftPanel),
      rightPanel: Math.max(0, PAYLOAD.config.rightPanel),
      tzOffset: PAYLOAD.config.tzOffset,
      reducedMotion: PAYLOAD.config.reducedMotion,
      showWidget: PAYLOAD.config.showWidget,
      panelOpen: false,
      demoActive: false,
    };

    const saveState = () => {
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify({
          themeId: state.themeId,
          auto: state.auto,
          veil: state.veil,
          side: state.side,
          reducedMotion: state.reducedMotion,
        }));
      } catch {}
    };

    const autoThemeId = (nowMs = Date.now()) => {
      const offset = typeof state.tzOffset === 'number' ? state.tzOffset : -new Date(nowMs).getTimezoneOffset();
      const d = new Date(nowMs + offset * 60000);
      const h = d.getUTCHours();
      const day = d.getUTCDate();
      if (h >= 5 && h < 9) return 'morning';
      if (h >= 9 && h < 16) return ['afternoon', 'cafe', 'rain'][day % 3];
      if (h >= 16 && h < 19) return 'dusk';
      return 'night';
    };

    const slotLabel = (nowMs = Date.now()) => {
      const offset = typeof state.tzOffset === 'number' ? state.tzOffset : -new Date(nowMs).getTimezoneOffset();
      const d = new Date(nowMs + offset * 60000);
      const h = d.getUTCHours();
      const hh = String(h).padStart(2, '0');
      const mm = String(d.getUTCMinutes()).padStart(2, '0');
      const slot = h >= 5 && h < 9 ? '清晨' : h >= 9 && h < 16 ? '白天' : h >= 16 && h < 19 ? '黄昏' : h >= 19 && h < 23 ? '夜晚' : '深夜';
      return hh + ':' + mm + ' · ' + slot;
    };

    const currentTheme = () => PAYLOAD.themes[state.themeId] || PAYLOAD.themes.afternoon;
    const effectiveSide = (theme) => (state.side === 'left' || state.side === 'right') ? state.side : theme.side;

    const findWorkspace = () => {
      const surfaceHost = [...document.querySelectorAll('div')].find(el => {
        const cls = typeof el.className === 'string' ? el.className : '';
        if (!cls.includes('bg-surface') || !cls.includes('pointer-events-none') || !cls.includes('inset-y-0')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 300 && r.height > 300;
      }) || null;

      const mainEl = [...document.querySelectorAll('main')].find(m => {
        if (m.closest('.invisible')) return false;
        const r = m.getBoundingClientRect();
        return r.width > 240 && r.height > 200;
      }) || null;

      const aside = document.querySelector('aside.app-shell-left-panel');
      const shellEl = aside?.closest('[class*="app-shell-left-panel-width"]') || null;

      return { surfaceHost, mainEl, shellEl };
    };

    // xiaoke-look style faceShift: place the character's face in the open gap
    // outside the centered 760px transcript column so artwork never fights text.
    const computeLayout = (theme, side) => {
      const rect = stage.getBoundingClientRect();
      const w = rect.width || Math.max(600, window.innerWidth - state.leftPanel - state.rightPanel);
      const h = rect.height || window.innerHeight || 846;
      const gap = Math.max(0, (w - TRANSCRIPT) / 2);
      const imgW = Math.min(h / (theme.aspect || 1.5), w * 0.56, 640);
      const faceFromEdge = imgW * (theme.face?.x || 0.33);
      const desiredFace = Math.max(FACE_MARGIN, Math.min(gap * 0.56, faceFromEdge));
      const outwardShift = Math.max(0, Math.round(faceFromEdge - desiredFace));
      const shiftX = side === 'right' ? outwardShift : -outwardShift;
      const veilWidth = Math.min(TRANSCRIPT + 36, Math.max(320, Math.round(w - 20)));
      return { shiftX, veilWidth, gap };
    };

    const buildCss = (theme) => {
      const side = effectiveSide(theme);
      const isRight = side === 'right';
      const isDark = theme.mode === 'dark';
      const veil = Math.max(0, Math.min(0.92, Number(state.veil) || 0));
      // On dark looks with bright white hair/clothes, boost glass veil slightly when enabled
      const effVeil = veil === 0 ? 0 : Math.min(0.92, isDark ? Math.max(veil, veil * 0.72 + 0.22) : veil);
      const blurPx = veil === 0 ? 0 : (isDark ? 16 : 14);
      const { shiftX, veilWidth } = computeLayout(theme, side);

      // xiaoke-look style fade_left (~42%): inner side dissolves smoothly to paper before text center
      const innerFade = 'linear-gradient(to right, #000 0%, #000 50%, rgba(0,0,0,0.82) 64%, rgba(0,0,0,0.36) 80%, transparent 98%)';
      const artFilter = isDark ? 'brightness(0.84) contrast(1.04) saturate(0.95)' : 'none';
      const linkColor = theme.link || theme.accent;

      return \`
        :root[data-gpt-look],
        :root[data-gpt-look] [data-theme] {
          --gpt-look-paper: \${theme.paper};
          --gpt-look-sidebar: \${theme.sidebar};
          --gpt-look-surface: \${theme.surface};
          --gpt-look-surface-alt: \${theme.surfaceAlt};
          --gpt-look-composer: \${theme.composer};
          --gpt-look-user-bubble: \${theme.userBubble};
          --gpt-look-text: \${theme.text};
          --gpt-look-text-secondary: \${theme.textSecondary};
          --gpt-look-muted: \${theme.muted};
          --gpt-look-border: \${theme.border};
          --gpt-look-accent: \${theme.accent};
          --gpt-look-accent-soft: \${theme.accentSoft};
          --gpt-look-link: \${linkColor};
          --gpt-look-veil: \${effVeil};
          --gpt-look-left-panel: \${state.leftPanel}px;
          --gpt-look-right-panel: \${state.rightPanel}px;

          color-scheme: \${theme.mode} !important;

          /* Codex Desktop surfaces & borders */
          --app-color-background-surface-under: var(--gpt-look-sidebar) !important;
          --color-token-side-bar-background: var(--gpt-look-sidebar) !important;
          --app-color-background-surface: var(--gpt-look-paper) !important;
          --color-surface: var(--gpt-look-surface) !important;
          --color-surface-secondary: var(--gpt-look-surface-alt) !important;
          --color-surface-tertiary: var(--gpt-look-surface-alt) !important;
          --color-surface-card: color-mix(in srgb, var(--gpt-look-surface-alt) 90%, transparent) !important;
          --color-surface-elevated: var(--gpt-look-surface-alt) !important;
          --color-surface-elevated-secondary: var(--gpt-look-surface) !important;
          --color-surface-canvas: var(--gpt-look-paper) !important;
          --color-background-composer-surface: color-mix(in srgb, var(--gpt-look-composer) 90%, transparent) !important;
          --color-background-user-message: color-mix(in srgb, var(--gpt-look-user-bubble) 92%, transparent) !important;
          --color-token-text-code-block-background: color-mix(in srgb, var(--gpt-look-surface-alt) 94%, transparent) !important;
          --color-border: var(--gpt-look-border) !important;
          --color-border-subtle: var(--gpt-look-border) !important;
          --codex-base-accent: var(--gpt-look-accent) !important;
          --codex-theme-accent-color: var(--gpt-look-accent) !important;

          /* Full Codex text & prose token coverage (prevents dark-on-dark / light-on-light) */
          --app-color-text-foreground: var(--gpt-look-text) !important;
          --app-color-text-foreground-secondary: var(--gpt-look-text-secondary) !important;
          --app-color-text-foreground-tertiary: var(--gpt-look-muted) !important;
          --color-token-foreground: var(--gpt-look-text) !important;
          --color-token-text-primary: var(--gpt-look-text) !important;
          --color-token-text-secondary: var(--gpt-look-text-secondary) !important;
          --color-token-text-tertiary: var(--gpt-look-muted) !important;
          --color-token-description-foreground: var(--gpt-look-text-secondary) !important;
          --color-token-dropdown-foreground: var(--gpt-look-text) !important;
          --color-text: var(--gpt-look-text) !important;
          --color-text-primary: var(--gpt-look-text) !important;
          --color-text-prose: var(--gpt-look-text) !important;
          --color-text-emphasis: var(--gpt-look-text) !important;
          --color-text-user-message: var(--gpt-look-text) !important;
          --color-text-secondary: var(--gpt-look-text-secondary) !important;
          --color-text-tertiary: var(--gpt-look-muted) !important;
          --text-primary: var(--gpt-look-text) !important;
          --text-secondary: var(--gpt-look-text-secondary) !important;
          --text-tertiary: var(--gpt-look-muted) !important;
          --color-token-text-link-foreground: var(--gpt-look-link) !important;
          --link-primary-text-color: var(--gpt-look-link) !important;
        }

        :root[data-gpt-look] body {
          color: var(--gpt-look-text) !important;
        }

        :root[data-gpt-look] .macos-window-backdrop {
          background-color: var(--gpt-look-sidebar) !important;
        }

        :root[data-gpt-look] .gpt-look-shell {
          background-color: var(--gpt-look-sidebar) !important;
        }

        :root[data-gpt-look] .gpt-look-surface-host {
          background-color: var(--gpt-look-paper) !important;
          overflow: hidden !important;
        }

        :root[data-gpt-look] .gpt-look-main {
          background-color: transparent !important;
          background-image: none !important;
          color: var(--gpt-look-text) !important;
          --color-token-main-surface-primary: transparent !important;
          --app-color-background-surface: transparent !important;
        }

        :root[data-gpt-look] .gpt-look-main > .bg-surface,
        :root[data-gpt-look] .gpt-look-main [class*="bg-token-main-surface-primary"] {
          background-color: transparent;
        }

        :root[data-gpt-look] .gpt-look-main [class*="bg-surface-elevated"] {
          background-color: color-mix(in srgb, var(--gpt-look-surface-alt) 88%, transparent) !important;
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
        }

        :root[data-gpt-look] .gpt-look-main pre,
        :root[data-gpt-look] .gpt-look-main code {
          color: var(--gpt-look-text);
        }

        :root[data-gpt-look] .gpt-look-main form,
        :root[data-gpt-look] .gpt-look-main [class*="composer"] {
          --color-surface: color-mix(in srgb, var(--gpt-look-composer) 92%, transparent) !important;
        }

        #gpt-look-stage {
          position: absolute;
          inset: 0;
          overflow: hidden;
          border-radius: inherit;
          pointer-events: none;
          z-index: 0;
          background: var(--gpt-look-paper);
          transition: background-color 360ms ease;
        }

        #gpt-look-stage[data-fallback="true"] {
          position: fixed;
          inset: 0;
          left: var(--gpt-look-left-panel);
          right: var(--gpt-look-right-panel);
        }

        #gpt-look-layer {
          position: absolute;
          top: 0;
          bottom: 0;
          \${isRight ? 'right: 0; left: auto;' : 'left: 0; right: auto;'}
          z-index: 2;
          height: 100%;
          pointer-events: none;
          display: flex;
          align-items: flex-start;
          \${isRight ? 'justify-content: flex-end;' : 'justify-content: flex-start;'}
          transform: translateX(\${shiftX}px);
          -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 72%, rgba(0,0,0,0.45) 88%, transparent 99%);
          mask-image: linear-gradient(to bottom, #000 0%, #000 72%, rgba(0,0,0,0.45) 88%, transparent 99%);
          transition: transform 220ms ease, opacity 280ms ease;
        }

        #gpt-look-layer img {
          height: 100%;
          width: auto;
          max-width: min(56vw, 640px);
          object-fit: contain;
          object-position: left top;
          display: block;
          user-select: none;
          -webkit-user-drag: none;
          transform: \${isRight ? 'scaleX(-1)' : 'none'};
          -webkit-mask-image: \${innerFade};
          mask-image: \${innerFade};
          filter: \${artFilter};
          opacity: 0.96;
        }

        /* xiaoke-look style frosted glass veil anchored strictly to the centered conversation column */
        #gpt-look-veil {
          position: absolute;
          top: 0;
          bottom: 0;
          left: 50%;
          transform: translateX(-50%);
          width: \${veilWidth}px;
          z-index: 3;
          pointer-events: none;
          background: \${effVeil > 0
            ? 'color-mix(in srgb, var(--gpt-look-surface) ' + Math.round(effVeil * 100) + '%, transparent)'
            : 'transparent'};
          backdrop-filter: \${blurPx > 0 ? 'blur(' + blurPx + 'px)' : 'none'};
          -webkit-backdrop-filter: \${blurPx > 0 ? 'blur(' + blurPx + 'px)' : 'none'};
          box-shadow: \${effVeil > 0
            ? '0 0 42px 26px color-mix(in srgb, var(--gpt-look-surface) ' + Math.round(effVeil * 65) + '%, transparent)'
            : 'none'};
          transition: background-color 220ms ease, backdrop-filter 220ms ease, width 180ms ease;
        }

        #gpt-look-particles {
          position: absolute;
          inset: 0;
          z-index: 4;
          pointer-events: none;
          overflow: hidden;
        }

        :root[data-gpt-look-reduced="true"] #gpt-look-particles g {
          animation: none !important;
        }

        @media (prefers-reduced-motion: reduce) {
          #gpt-look-particles g { animation: none !important; }
        }

        /* Floating GPT-Look switcher */
        #gpt-look-widget {
          position: fixed;
          right: 16px;
          bottom: 14px;
          z-index: 2147470000;
          font: 12.5px/1.4 -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
          color: var(--gpt-look-text);
          pointer-events: auto;
        }

        #gpt-look-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 30px;
          padding: 0 11px;
          border-radius: 999px;
          border: 1px solid var(--gpt-look-border);
          background: color-mix(in srgb, var(--gpt-look-surface-alt) 82%, transparent);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          color: var(--gpt-look-text);
          cursor: pointer;
          opacity: 0.65;
          box-shadow: 0 4px 16px rgba(18, 14, 28, 0.12);
          transition: opacity 180ms ease, border-color 180ms ease;
        }

        #gpt-look-pill:hover,
        #gpt-look-widget[data-open="true"] #gpt-look-pill {
          opacity: 1;
          border-color: color-mix(in srgb, var(--gpt-look-accent) 48%, var(--gpt-look-border));
        }

        #gpt-look-pill .gl-spark {
          color: var(--gpt-look-accent);
          font-size: 13px;
          line-height: 1;
        }

        #gpt-look-panel {
          position: absolute;
          right: 0;
          bottom: 38px;
          width: 326px;
          padding: 14px;
          border-radius: 16px;
          border: 1px solid var(--gpt-look-border);
          background: color-mix(in srgb, var(--gpt-look-surface-alt) 95%, transparent);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
          box-shadow: 0 18px 48px rgba(14, 12, 26, 0.24);
          display: none;
          flex-direction: column;
          gap: 12px;
        }

        #gpt-look-widget[data-open="true"] #gpt-look-panel {
          display: flex;
        }

        .gl-head strong {
          font-size: 13.5px;
          font-weight: 650;
          letter-spacing: -0.01em;
        }

        .gl-head small {
          color: var(--gpt-look-muted);
          font-size: 11px;
        }

        .gl-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 7px;
        }

        .gl-card {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: stretch;
          padding: 4px;
          border-radius: 10px;
          border: 1.5px solid var(--gpt-look-border);
          background: var(--gpt-look-surface);
          color: var(--gpt-look-text);
          cursor: pointer;
          text-align: left;
          transition: border-color 140ms ease, transform 140ms ease;
        }

        .gl-card:hover {
          border-color: color-mix(in srgb, var(--gpt-look-accent) 60%, transparent);
          transform: translateY(-1px);
        }

        .gl-card[data-active="true"] {
          border-color: var(--gpt-look-accent);
          box-shadow: 0 0 0 2px var(--gpt-look-accent-soft);
        }

        .gl-thumb {
          height: 68px;
          border-radius: 7px;
          overflow: hidden;
          position: relative;
        }

        .gl-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: 34% 12%;
          transform: scale(1.38);
          transform-origin: 34% 14%;
          pointer-events: none;
        }

        .gl-card-name {
          margin-top: 4px;
          font-size: 11px;
          font-weight: 560;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          padding: 0 2px;
        }

        .gl-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .gl-row label {
          font-size: 11.5px;
          color: var(--gpt-look-text-secondary);
        }

        .gl-slider {
          width: 100%;
          accent-color: var(--gpt-look-accent);
          cursor: pointer;
        }

        .gl-presets {
          display: flex;
          gap: 5px;
          margin-top: 4px;
        }

        .gl-presets button {
          flex: 1;
          border: 1px solid var(--gpt-look-border);
          background: var(--gpt-look-surface);
          color: var(--gpt-look-text-secondary);
          font-size: 10.5px;
          padding: 3px 6px;
          border-radius: 6px;
          cursor: pointer;
        }

        .gl-presets button[data-active="true"] {
          background: var(--gpt-look-accent-soft);
          border-color: var(--gpt-look-accent);
          color: var(--gpt-look-text);
        }

        .gl-seg {
          display: inline-flex;
          border-radius: 8px;
          padding: 2px;
          background: var(--gpt-look-accent-soft);
          gap: 2px;
        }

        .gl-seg button {
          border: 0;
          background: transparent;
          color: var(--gpt-look-text-secondary);
          font-size: 11px;
          padding: 3px 8px;
          border-radius: 6px;
          cursor: pointer;
        }

        .gl-seg button[data-active="true"] {
          background: var(--gpt-look-accent);
          color: #fff;
        }

        .gl-actions {
          display: flex;
          gap: 6px;
        }

        .gl-btn {
          flex: 1;
          border: 1px solid var(--gpt-look-border);
          background: var(--gpt-look-surface);
          color: var(--gpt-look-text);
          font-size: 11.5px;
          padding: 6px 8px;
          border-radius: 8px;
          cursor: pointer;
        }

        .gl-btn:hover {
          border-color: var(--gpt-look-accent);
        }

        .gl-btn[data-active="true"] {
          background: var(--gpt-look-accent);
          border-color: var(--gpt-look-accent);
          color: #fff;
        }

        .gl-btn.gl-danger {
          color: var(--gpt-look-muted);
        }
      \`;
    };

    const styleEl = document.createElement('style');
    styleEl.id = 'gpt-look-style';
    document.head.appendChild(styleEl);

    const stage = document.createElement('div');
    stage.id = 'gpt-look-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = '<div id="gpt-look-layer"><img alt=""></div><div id="gpt-look-veil"></div><div id="gpt-look-particles"></div>';

    let mountedHost = null;
    const mountStage = () => {
      const { surfaceHost, mainEl, shellEl } = findWorkspace();
      if (shellEl && !shellEl.classList.contains('gpt-look-shell')) {
        document.querySelectorAll('.gpt-look-shell').forEach(n => { if (n !== shellEl) n.classList.remove('gpt-look-shell'); });
        shellEl.classList.add('gpt-look-shell');
      }
      if (mainEl && !mainEl.classList.contains('gpt-look-main')) {
        document.querySelectorAll('.gpt-look-main').forEach(n => { if (n !== mainEl) n.classList.remove('gpt-look-main'); });
        mainEl.classList.add('gpt-look-main');
      }
      if (surfaceHost) {
        if (mountedHost !== surfaceHost || !surfaceHost.contains(stage)) {
          document.querySelectorAll('.gpt-look-surface-host').forEach(n => { if (n !== surfaceHost) n.classList.remove('gpt-look-surface-host'); });
          surfaceHost.classList.add('gpt-look-surface-host');
          stage.removeAttribute('data-fallback');
          surfaceHost.prepend(stage);
          mountedHost = surfaceHost;
        }
      } else if (!document.body.contains(stage)) {
        stage.dataset.fallback = 'true';
        document.body.prepend(stage);
        mountedHost = document.body;
      }
    };

    const syncThemeAttr = (theme) => {
      if (root.getAttribute('data-theme') !== theme.mode) {
        root.setAttribute('data-theme', theme.mode);
      }
      root.style.setProperty('color-scheme', theme.mode);
    };

    const widget = document.createElement('div');
    widget.id = 'gpt-look-widget';
    widget.dataset.open = 'false';

    const renderWidget = () => {
      if (!state.showWidget && !state.panelOpen) {
        widget.style.display = 'none';
        return;
      }
      widget.style.display = 'block';
      const theme = currentTheme();
      const shortName = theme.title.split('·')[0];
      const veilPct = Math.round(state.veil * 100);
      const cards = Object.values(PAYLOAD.themes).map(t => {
        const active = t.id === theme.id ? 'true' : 'false';
        return '<button class="gl-card" type="button" data-theme-pick="' + t.id + '" data-active="' + active + '" title="' + t.title + '">'
          + '<div class="gl-thumb" style="background:' + t.paper + '"><img src="' + t.imageData + '" alt=""></div>'
          + '<span class="gl-card-name">' + t.title.split('·')[0] + '</span>'
          + '</button>';
      }).join('');

      widget.innerHTML = ''
        + '<div id="gpt-look-panel">'
        +   '<div class="gl-head">'
        +     '<div><strong>GPT Look · ' + theme.title + '</strong><br><small>' + (state.auto ? '自动 · ' + slotLabel() : '手动固定 · ⌘⇧G 开关') + '</small></div>'
        +   '</div>'
        +   '<div class="gl-grid">' + cards + '</div>'
        +   '<div>'
        +     '<div class="gl-row"><label>对话磨砂遮罩</label><small>' + veilPct + '%</small></div>'
        +     '<input class="gl-slider" id="gl-veil-slider" type="range" min="0" max="92" step="2" value="' + veilPct + '">'
        +     '<div class="gl-presets">'
        +       '<button type="button" data-veil-preset="0" data-active="' + (veilPct === 0) + '">全透明 0%</button>'
        +       '<button type="button" data-veil-preset="56" data-active="' + (veilPct >= 52 && veilPct <= 60) + '">标准 56%</button>'
        +       '<button type="button" data-veil-preset="80" data-active="' + (veilPct >= 76) + '">专注 80%</button>'
        +     '</div>'
        +   '</div>'
        +   '<div class="gl-row">'
        +     '<label>立绘位置</label>'
        +     '<div class="gl-seg">'
        +       '<button type="button" data-side="auto" data-active="' + (state.side === 'auto') + '">默认</button>'
        +       '<button type="button" data-side="left" data-active="' + (state.side === 'left') + '">靠左</button>'
        +       '<button type="button" data-side="right" data-active="' + (state.side === 'right') + '">靠右</button>'
        +     '</div>'
        +   '</div>'
        +   '<div class="gl-actions">'
        +     '<button class="gl-btn" type="button" data-act="auto" data-active="' + state.auto + '">随时间自动</button>'
        +     '<button class="gl-btn" type="button" data-act="demo" data-active="' + state.demoActive + '">' + (state.demoActive ? '停止轮播' : '轮播演示') + '</button>'
        +   '</div>'
        +   '<div class="gl-actions">'
        +     '<button class="gl-btn" type="button" data-act="motion" data-active="' + state.reducedMotion + '">' + (state.reducedMotion ? '动画已暂停' : '减少动态') + '</button>'
        +     '<button class="gl-btn gl-danger" type="button" data-act="reset">恢复原版</button>'
        +   '</div>'
        + '</div>'
        + '<button id="gpt-look-pill" type="button" title="切换 GPT 娘主题 (⌘⇧G)">'
        +   '<span class="gl-spark">✦</span><span>' + shortName + '</span>'
        + '</button>';

      widget.dataset.open = state.panelOpen ? 'true' : 'false';

      const pill = widget.querySelector('#gpt-look-pill');
      if (pill) pill.onclick = (e) => { e.stopPropagation(); state.panelOpen = !state.panelOpen; renderWidget(); };

      widget.querySelectorAll('[data-theme-pick]').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          stopDemo();
          state.auto = false;
          state.themeId = btn.getAttribute('data-theme-pick');
          saveState();
          renderAll();
        };
      });

      const slider = widget.querySelector('#gl-veil-slider');
      if (slider) {
        slider.oninput = (e) => {
          state.veil = Number(e.target.value) / 100;
          saveState();
          renderStyleOnly();
          const out = slider.previousElementSibling?.querySelector('small');
          if (out) out.textContent = Math.round(state.veil * 100) + '%';
        };
      }

      widget.querySelectorAll('[data-veil-preset]').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          state.veil = Number(btn.getAttribute('data-veil-preset')) / 100;
          saveState();
          renderAll();
        };
      });

      widget.querySelectorAll('[data-side]').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          state.side = btn.getAttribute('data-side');
          saveState();
          renderAll();
        };
      });

      const act = name => widget.querySelector('[data-act="' + name + '"]');
      if (act('auto')) act('auto').onclick = (e) => {
        e.stopPropagation();
        stopDemo();
        state.auto = !state.auto;
        if (state.auto) state.themeId = autoThemeId();
        saveState();
        renderAll();
      };
      if (act('demo')) act('demo').onclick = (e) => {
        e.stopPropagation();
        if (state.demoActive) stopDemo();
        else startDemo();
        renderWidget();
      };
      if (act('motion')) act('motion').onclick = (e) => {
        e.stopPropagation();
        state.reducedMotion = !state.reducedMotion;
        saveState();
        renderAll();
      };
      if (act('reset')) act('reset').onclick = (e) => {
        e.stopPropagation();
        localStorage.setItem(DISABLED_KEY, '1');
        cleanup();
      };
    };

    const renderStyleOnly = () => {
      styleEl.textContent = buildCss(currentTheme());
    };

    const renderAll = () => {
      const theme = currentTheme();
      const side = effectiveSide(theme);
      root.dataset.gptLook = theme.id;
      root.dataset.gptLookMode = theme.mode;
      syncThemeAttr(theme);
      if (state.reducedMotion) root.dataset.gptLookReduced = 'true';
      else root.removeAttribute('data-gpt-look-reduced');

      mountStage();
      styleEl.textContent = buildCss(theme);

      const img = stage.querySelector('#gpt-look-layer img');
      if (img) {
        if (img.src !== theme.imageData) img.src = theme.imageData;
        img.alt = theme.alt;
      }

      const pBox = stage.querySelector('#gpt-look-particles');
      const svg = PAYLOAD.particles[theme.id]?.[side] || '';
      if (pBox && pBox.dataset.key !== theme.id + ':' + side) {
        pBox.innerHTML = svg;
        pBox.dataset.key = theme.id + ':' + side;
      }

      renderWidget();
    };

    let demoTimer = null;
    const stopDemo = () => {
      if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
      state.demoActive = false;
    };
    const startDemo = (seconds = 6) => {
      stopDemo();
      const ids = Object.keys(PAYLOAD.themes);
      let idx = Math.max(0, ids.indexOf(state.themeId));
      state.demoActive = true;
      demoTimer = setInterval(() => {
        idx = (idx + 1) % ids.length;
        state.themeId = ids[idx];
        renderAll();
      }, Math.max(2, seconds) * 1000);
    };

    const autoTimer = setInterval(() => {
      if (!state.auto || state.demoActive) return;
      const nextId = autoThemeId();
      if (nextId !== state.themeId) {
        state.themeId = nextId;
        renderAll();
      }
    }, 600_000);

    let rafPending = false;
    const observer = new MutationObserver(() => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        mountStage();
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Guard root data-theme so Codex React cannot silently flip text back to wrong mode
    const themeAttrObserver = new MutationObserver(() => {
      syncThemeAttr(currentTheme());
    });
    themeAttrObserver.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => { renderStyleOnly(); })
      : null;
    if (resizeObserver) resizeObserver.observe(stage);

    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        state.panelOpen = !state.panelOpen;
        renderWidget();
      } else if (e.key === 'Escape' && state.panelOpen) {
        state.panelOpen = false;
        renderWidget();
      }
    };
    const onDocClick = (e) => {
      if (state.panelOpen && !widget.contains(e.target)) {
        state.panelOpen = false;
        renderWidget();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('click', onDocClick, true);

    document.body.appendChild(widget);
    if (state.auto) state.themeId = autoThemeId();
    saveState();
    renderAll();

    window.__GPT_LOOK_INSTALLED__ = true;
    window.__GPT_LOOK_API__ = {
      setTheme: (id) => { if (PAYLOAD.themes[id]) { stopDemo(); state.auto = false; state.themeId = id; saveState(); renderAll(); return true; } return false; },
      setVeil: (v) => { state.veil = Math.max(0, Math.min(0.92, Number(v))); saveState(); renderAll(); },
      setSide: (s) => { if (['auto', 'left', 'right'].includes(s)) { state.side = s; saveState(); renderAll(); } },
      setAuto: (on) => { stopDemo(); state.auto = Boolean(on); if (state.auto) state.themeId = autoThemeId(); saveState(); renderAll(); },
      startDemo,
      stopDemo,
      togglePanel: () => { state.panelOpen = !state.panelOpen; renderWidget(); },
      getState: () => ({ ...state, activeTheme: currentTheme().id, effectiveSide: effectiveSide(currentTheme()), mountedIn: mountedHost?.className || mountedHost?.tagName }),
    };

    window.__GPT_LOOK_CLEANUP__ = () => {
      stopDemo();
      clearInterval(autoTimer);
      observer.disconnect();
      themeAttrObserver.disconnect();
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('click', onDocClick, true);
    };

    return { ok: true, theme: currentTheme().id, side: effectiveSide(currentTheme()), mountedIn: mountedHost?.tagName || 'NONE' };
  })();`
}

export function resetExpression() {
  return `(() => {
    localStorage.setItem('gpt-look-disabled', '1');
    if (typeof window.__GPT_LOOK_CLEANUP__ === 'function') {
      try { window.__GPT_LOOK_CLEANUP__(); } catch {}
    }
    document.querySelectorAll('#gpt-look-style, #gpt-look-stage, #gpt-look-layer, #gpt-look-particles, #gpt-look-widget').forEach(n => n.remove());
    document.querySelectorAll('.gpt-look-main, .gpt-look-surface-host, .gpt-look-shell').forEach(n => n.classList.remove('gpt-look-main', 'gpt-look-surface-host', 'gpt-look-shell'));
    const root = document.documentElement;
    if (window.__GPT_LOOK_ORIG_THEME__ !== undefined) {
      if (window.__GPT_LOOK_ORIG_THEME__ === null) root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', window.__GPT_LOOK_ORIG_THEME__);
    }
    root.style.removeProperty('color-scheme');
    root.removeAttribute('data-gpt-look');
    root.removeAttribute('data-gpt-look-mode');
    root.removeAttribute('data-gpt-look-reduced');
    window.__GPT_LOOK_INSTALLED__ = false;
    window.__GPT_LOOK_CLEANUP__ = null;
    return true;
  })()`
}

export function enableExpression() {
  return `localStorage.removeItem('gpt-look-disabled'); true`
}
