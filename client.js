/**
 * 样式调整 —— 仅宽度比例拖拉条（底栏）
 *
 * 宽度：100% 基准 = clamp(680px, 列宽 × 0.64, 880px)，5% 步进，拖动即时生效。
 * --dsh-chat-user-width 的 inherits:false，必须写在 [data-conversation-content] 自身；
 * 逐帧兜底防止 React 重渲染覆盖。
 */

window.__ModuleLoader__.load({
  id: 'dsh-style-adjust',
  factory(require) {
    const React = typeof require === 'function' ? require('react') : null
    const h = React ? React.createElement : null

    const PLUGIN_ID = 'dsh-style-adjust'
    const WIDTH_PREF_KEY = 'dsh.conversation.contentWidth'
    const OWNED_KEY = 'dsh.styleAdjust.widthOwned'
    const RATIO_KEY = 'dsh.styleAdjust.ratio'

    const CONTENT_MIN = 640
    const CONTENT_EDGE_BUDGET = 176
    const STEP = 5
    const MIN_RATIO = 100
    const MAX_RATIO = 200

    function nativeWidth(columnWidth) {
      return Math.max(680, Math.min(columnWidth * 0.64, 880))
    }
    function resolveWidth(columnWidth, wanted) {
      const max = Math.max(CONTENT_MIN, columnWidth - CONTENT_EDGE_BUDGET)
      return Math.min(Math.max(wanted, CONTENT_MIN), max)
    }
    function readRatio() {
      try {
        const raw = localStorage.getItem(RATIO_KEY)
        if (raw === null) return 100
        const n = Number.parseInt(raw, 10)
        if (!Number.isFinite(n)) return 100
        return Math.min(MAX_RATIO, Math.max(MIN_RATIO, Math.round(n / STEP) * STEP))
      } catch { return 100 }
    }
    function saveRatio(ratio) {
      try { localStorage.setItem(RATIO_KEY, `${ratio}`) } catch {}
    }
    function contentElement() {
      return document.querySelector('[data-conversation-content]')
    }
    function columnWidth() {
      const el = contentElement()
      if (!el) return 0
      const parent = el.parentElement || el
      return parent.offsetWidth || el.offsetWidth || 0
    }
    let currentRatio = readRatio()
    function computePx() {
      const col = columnWidth()
      if (!col || col <= 0) return null
      return resolveWidth(col, Math.round(nativeWidth(col) * currentRatio / 100))
    }
    function applyRatio(ratio) {
      if (typeof ratio === 'number') currentRatio = ratio
      const px = computePx()
      if (px === null) return
      const target = contentElement()
      if (!target) return
      target.style.setProperty('--dsh-chat-user-width', `${px}px`)
      try {
        localStorage.setItem(WIDTH_PREF_KEY, `${px}`)
        localStorage.setItem(OWNED_KEY, '1')
      } catch {}
    }

    let rafId = 0
    function keepApplied() {
      rafId = requestAnimationFrame(keepApplied)
      if (!document.querySelector('[data-dragging]')) {
        const px = computePx()
        if (px !== null) {
          const target = contentElement()
          if (target && target.style.getPropertyValue('--dsh-chat-user-width') !== `${px}px`) {
            target.style.setProperty('--dsh-chat-user-width', `${px}px`)
          }
        }
      }
    }
    function clearOwned() {
      try {
        if (localStorage.getItem(OWNED_KEY) === '1') {
          localStorage.removeItem(WIDTH_PREF_KEY)
          localStorage.removeItem(OWNED_KEY)
        }
      } catch {}
    }

    function WidthSlider() {
      const [ratio, setRatio] = React.useState(readRatio())
      React.useEffect(() => { applyRatio(ratio) }, [ratio])
      const commit = (value) => {
        const v = Math.min(MAX_RATIO, Math.max(MIN_RATIO, Math.round(value / STEP) * STEP))
        setRatio(v)
        saveRatio(v)
        applyRatio(v)
      }
      return h('div', {
        'data-style-adjust': 'width-slider',
        style: { display: 'flex', alignItems: 'center', gap: '10px', fontSize: '12px', opacity: 0.85, padding: '2px 4px' },
      },
        h('span', null, '样式调整 · 宽度'),
        h('input', {
          type: 'range', min: MIN_RATIO, max: MAX_RATIO, step: STEP,
          value: ratio,
          'aria-label': '内容列宽度比例',
          onChange: (e) => commit(Number(e.target.value)),
          style: { width: '140px', cursor: 'pointer' },
        }),
        h('span', {
          style: { minWidth: '42px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' },
        }, `${ratio}%`)
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.effect(() => {
          currentRatio = readRatio()
          applyRatio(currentRatio)
          rafId = requestAnimationFrame(keepApplied)
          const onResize = () => { applyRatio(currentRatio) }
          window.addEventListener('resize', onResize)
          const observer = new MutationObserver(() => { applyRatio(currentRatio) })
          observer.observe(document.body || document.documentElement, { childList: true, subtree: true })
          return () => {
            cancelAnimationFrame(rafId)
            window.removeEventListener('resize', onResize)
            observer.disconnect()
            clearOwned()
            const target = contentElement()
            if (target) target.style.removeProperty('--dsh-chat-user-width')
          }
        }, `${PLUGIN_ID}: apply`)

        if (h) {
          ctx.inject(['slots'], (slotsCtx) => {
            slotsCtx.slots.inject('conversation.composer.dock', () =>
              slotsCtx.slots.register(
                {
                  name: 'conversation.composer.dock',
                  id: 'style-adjust-width',
                  order: 5,
                  label: '样式调整 · 宽度',
                },
                WidthSlider
              )
            )
          })
        }
      },
    }
  },
})
