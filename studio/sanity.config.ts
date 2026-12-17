// 不載入其他自訂 CSS
// import './public/custom-dark-fix.css'

import React from 'react'
import {defineConfig, buildLegacyTheme, LayoutProps} from 'sanity'
import {deskTool} from 'sanity/desk'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemas'
import {structure} from './deskStructure'

// 行動裝置左側清單可捲動（不使用 JSX）
function MobileScrollPatch(props: LayoutProps) {
  React.useEffect(() => {
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches
    if (!isTouchDevice) return

    let scrollElement: HTMLElement | null = null
    let startX = 0
    let previousY = 0

    const findScrollElement = (target: EventTarget | null) => {
      let element = target instanceof HTMLElement ? target : null

      while (element && element !== document.body) {
        const style = window.getComputedStyle(element)
        const canScroll = /(auto|scroll)/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 1
        if (canScroll) return element
        element = element.parentElement
      }

      const candidates = document.querySelectorAll<HTMLElement>(
        '[data-ui="ScrollContainer"], [data-ui="PaneContent"], [data-testid="pane"]'
      )
      return Array.from(candidates).find((candidate) => candidate.scrollHeight > candidate.clientHeight + 1) || null
    }

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!touch) return

      const target = event.target instanceof HTMLElement ? event.target : null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) {
        scrollElement = null
        return
      }

      scrollElement = findScrollElement(event.target)
      startX = touch.clientX
      previousY = touch.clientY
    }

    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!touch || !scrollElement) return

      const deltaX = touch.clientX - startX
      const deltaY = touch.clientY - previousY
      if (Math.abs(deltaY) <= Math.abs(deltaX)) return

      scrollElement.scrollTop -= deltaY
      previousY = touch.clientY
      event.preventDefault()
    }

    const clearScrollElement = () => {
      scrollElement = null
    }

    document.addEventListener('touchstart', onTouchStart, {capture: true, passive: true})
    document.addEventListener('touchmove', onTouchMove, {capture: true, passive: false})
    document.addEventListener('touchend', clearScrollElement, {capture: true})
    document.addEventListener('touchcancel', clearScrollElement, {capture: true})

    return () => {
      document.removeEventListener('touchstart', onTouchStart, true)
      document.removeEventListener('touchmove', onTouchMove, true)
      document.removeEventListener('touchend', clearScrollElement, true)
      document.removeEventListener('touchcancel', clearScrollElement, true)
    }
  }, [])

  const css = `
    @media (pointer: coarse), (max-width: 767px) {
      #sanity,
      #sanity * {
        touch-action: pan-y pinch-zoom !important;
      }
      #sanity [data-ui="ScrollContainer"],
      #sanity [data-ui="PaneContent"] {
        -webkit-overflow-scrolling: touch;
        overscroll-behavior-y: auto !important;
      }
    }
  `
  return React.createElement(
    React.Fragment,
    null,
    React.createElement('style', null, css),
    props.renderDefault(props)
  )
}

// 主題色
const colors = {
  '--my-blue':  '#60a5fa',
  '--my-red':   '#ef4444',
  '--my-yellow':'#f59e0b',
  '--my-green': '#22c55e',
}
const balancedTheme = buildLegacyTheme({
  '--brand-primary': colors['--my-blue'],
  '--default-button-primary-color': colors['--my-blue'],
  '--default-button-success-color': colors['--my-green'],
  '--default-button-warning-color': colors['--my-yellow'],
  '--default-button-danger-color': colors['--my-red'],
  '--state-info-color': colors['--my-blue'],
  '--state-success-color': colors['--my-green'],
  '--state-warning-color': colors['--my-yellow'],
  '--state-danger-color': colors['--my-red'],
  '--focus-color': colors['--my-blue'],
})

export default defineConfig({
  name: 'default',
  title: 'Church Site',
  projectId: 'von9yh08',
  dataset: 'production',
  basePath: '/studio',
  theme: balancedTheme,
  studio: { components: { layout: MobileScrollPatch } },
  plugins: [
    deskTool({ structure }),
    visionTool({ defaultApiVersion: '2024-01-01' }),
  ],
  schema: { types: schemaTypes },
  document: { actions: (prev) => prev },
  server: { port: 3334, hostname: 'localhost' },
  logging: { level: 'debug', console: true },
  staticDir: './public',
})
