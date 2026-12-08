import { repairManualFocusControls } from './manual-focus-controls.mjs'

const artwork =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 425"><rect width="640" height="425" fill="#b9dcd7"/><path d="M0 300 200 180 360 300 640 140V425H0Z" fill="#347b77"/><rect x="180" y="100" width="280" height="180" rx="12" fill="#f2f5ed"/><rect x="204" y="122" width="232" height="126" rx="6" fill="#263d54"/><path d="m230 210 40-40 36 24 48-44 52 60" stroke="#b9dcd7" stroke-width="9" fill="none"/><rect x="305" y="280" width="30" height="30" fill="#263d54"/><rect x="245" y="310" width="150" height="12" rx="6" fill="#f2f5ed"/><circle cx="530" cy="80" r="32" fill="#f2ce8e"/></svg>'

export function repairJobDashboardControls(html) {
  const imageLine = 'const url = `https://unsplash.it/640/425?image=${number}`;'
  const resetLine = 'jobBg.style.background = bg;'
  if (!html.includes(imageLine) || html.split(resetLine).length !== 3)
    throw new Error('JOB_DASHBOARD_SOURCE_CHANGED')
  const fixed = repairManualFocusControls(html).replace(
    imageLine,
    () => `const url = ${JSON.stringify('data:image/svg+xml,' + encodeURIComponent(artwork))};`,
  )
  const last = fixed.lastIndexOf(resetLine)
  return (
    fixed.slice(0, last) + 'jobBg.style.background = "";' + fixed.slice(last + resetLine.length)
  )
}
