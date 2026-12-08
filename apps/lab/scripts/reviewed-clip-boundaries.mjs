/* global slider */
import { createHash } from 'node:crypto'
const types = {
  'bulk-01m36egfmyh4hh9pwnr54b60bn': 'drag',
  'bulk-01m36m7722mc98a3qy622pdjz4': 'driving-scene',
  'bulk-01m36en8825yp2f3xyafp3pq2g': 'animation',
}
const fits = (r, v) =>
  r &&
  r.width > 0 &&
  r.height > 0 &&
  r.x >= -1 &&
  r.y >= -1 &&
  (r.right ?? r.x + r.width) <= v.width + 1 &&
  (r.bottom ?? r.y + r.height) <= v.height + 1
function bounded(state, type, v) {
  if (type === 'driving-scene')
    return (
      state &&
      state.bodyOverflow === 'hidden' &&
      state.bodyWidth <= v.width + 2 &&
      fits(state.scene, v) &&
      Math.abs(parseFloat(state.scene.layoutWidth) - v.width) < 1 &&
      Math.abs(parseFloat(state.scene.layoutHeight) - v.height) < 1 &&
      state.controls?.length === 0 &&
      state.feature?.incoming?.length === 3 &&
      state.feature?.outgoing?.length === 1 &&
      state.feature?.lamps?.length === 5
    )
  return (
    state &&
    state.bodyOverflow === 'hidden' &&
    fits(state.active, v) &&
    fits(state.content, v) &&
    Array.isArray(state.controls) &&
    state.controls.length > 0 &&
    state.controls.every((r) => fits(r, v)) &&
    (type !== 'drag' || fits(state.canvas, v))
  )
}
export function reviewedClipType(slug) {
  return types[slug] ?? null
}
export function clipReviewFor(reports, identity) {
  return (
    reports.find(
      (report) =>
        report.complete &&
        report.items.some((row) =>
          ['slug', 'version', 'sourceSignature', 'artifactSha256'].every(
            (key) => row[key] === identity[key],
          ),
        ),
    ) ?? { complete: false, items: [] }
  )
}
export function acceptReviewedClip(report, identity, viewport, current) {
  const type = types[identity.slug]
  if (
    !type ||
    !report.complete ||
    !bounded(current, type, viewport) ||
    (type === 'driving-scene' && current.hasReadableContent !== false)
  )
    return null
  const rows = report.items.filter(
    (r) =>
      r.slug === identity.slug &&
      r.version === identity.version &&
      r.sourceSignature === identity.sourceSignature &&
      r.artifactSha256 === identity.artifactSha256 &&
      r.width === viewport.width &&
      r.height === viewport.height,
  )
  for (const run of [1, 2]) {
    const row = rows.find((r) => r.run === run)
    if (
      !row ||
      !row.passed ||
      row.overflow !== false ||
      row.sandbox !== 'allow-scripts' ||
      row.errors?.length !== 0 ||
      row.blockedRequests?.length !== 0 ||
      !(type === 'driving-scene'
        ? row.intentionalClipReview?.sourceCssIndexSha256 &&
          row.intentionalClipReview.visibleMotionConfirmedByActualPixels === true &&
          row.assertions?.actualFeatureChanged === true &&
          row.assertions?.actualPixelsChanged === true
        : row.sourceClipReview?.originalIndexSha256) ||
      !bounded(row.geometry?.before, type, viewport) ||
      !bounded(row.geometry?.after, type, viewport)
    )
      return null
    const before = row.geometry.before,
      after = row.geometry.after
    if (
      (type === 'drag'
        ? before.active.index === after.active.index
        : type === 'driving-scene'
          ? before.feature.incoming[0].transform === after.feature.incoming[0].transform
          : before.index === after.index) ||
      row.firstCaptureSha256 === row.afterCaptureSha256
    )
      return null
  }
  return {
    type,
    reviewSha256: createHash('sha256').update(JSON.stringify(report)).digest('hex'),
    reviewRuns: [1, 2],
    current,
  }
}
export function measureReviewedClip(body, type) {
  void body
  const rect = (e) => {
    if (!e) return null
    const r = e.getBoundingClientRect()
    return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom }
  }
  const base = { bodyOverflow: getComputedStyle(document.body).overflow }
  if (type === 'driving-scene') {
    const element = document.querySelector('.container'),
      scene = rect(element),
      css = getComputedStyle(element)
    const actors = (selector) =>
      [...document.querySelectorAll(selector)].map((e) => ({
        ...rect(e),
        transform: getComputedStyle(e).transform,
      }))
    return {
      ...base,
      bodyWidth: document.body.scrollWidth,
      scene: { ...scene, layoutWidth: css.width, layoutHeight: css.height },
      controls: [],
      hasReadableContent:
        !!document.body.innerText.trim() ||
        !!document.querySelector('a,button,input,[role="button"]'),
      feature: {
        incoming: actors('.cars-incoming .car'),
        outgoing: actors('.cars-going .car'),
        lamps: actors('.street-lamp'),
      },
    }
  }
  if (type === 'drag') {
    const active = slider.items
      .map((item, index) => ({
        index,
        x: item.plane.position.x + innerWidth / 2 - item.width / 2,
        y: item.plane.rect.top,
        width: item.width,
        height: item.plane.rect.height,
        center: item.plane.position.x + innerWidth / 2,
      }))
      .sort((a, b) => Math.abs(a.center - innerWidth / 2) - Math.abs(b.center - innerWidth / 2))[0]
    return {
      ...base,
      active,
      content: rect(document.querySelector('.titles')),
      controls: [...document.querySelectorAll('.head a')].map(rect),
      canvas: rect(document.querySelector('canvas')),
    }
  }
  const active = [...document.querySelectorAll('.untitled__slide')].find(
    (e) => +getComputedStyle(e).opacity > 0.9,
  )
  return {
    ...base,
    active: rect(active),
    content: rect(active?.querySelector('.untitled__slideContent')),
    controls: [rect(active?.querySelector('.button'))],
  }
}
