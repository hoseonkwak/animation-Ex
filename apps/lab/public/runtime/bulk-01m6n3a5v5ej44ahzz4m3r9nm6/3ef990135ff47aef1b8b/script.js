import { Pane } from 'tweakpane'

const root = document.documentElement

const config = {
  theme: 'dark',
  tech: 'clip',
  slice: 'vertical',
  size: 360,
  button: 40,
  buttonOpen: 110,
  icon: 20,
  gap: 4,
  radius: 12,
  rimFrame: 0.4,
  rimPanel: 0.4,
  exploded: false,
  depth: 56,
  rotateX: 52,
  rotateY: 0,
  pointer: true,
  sensitivity: 1,
}

/* shareable state — ?tech=clip&exploded=true */
const params = new URLSearchParams(location.search)
for (const key of Object.keys(config)) {
  if (!params.has(key)) continue
  const value = params.get(key)
  config[key] =
    typeof config[key] === 'number'
      ? Number(value)
      : typeof config[key] === 'boolean'
      ? value === 'true'
      : value
}

const ctrl = new Pane({ title: 'config', expanded: true })
const constructionBindings = []

const addConstructionBinding = (key, options, container = ctrl) => {
  const binding = container.addBinding(config, key, options)
  constructionBindings.push(binding)
  return binding
}

let themeBinding

const update = () => {
  root.dataset.theme = config.theme
  root.dataset.tech = config.tech
  root.dataset.slice = config.slice
  root.dataset.exploded = config.exploded
  root.style.setProperty('--size', `${config.size}px`)
  root.style.setProperty('--tab', `${config.button}px`)
  root.style.setProperty('--tab-open', `${config.buttonOpen}px`)
  root.style.setProperty('--icon', `${config.icon}px`)
  root.style.setProperty('--gap', `${config.gap}px`)
  root.style.setProperty('--radius', `${config.radius}px`)
  root.style.setProperty('--edge-frame-alpha', config.rimFrame)
  root.style.setProperty('--edge-panel-alpha', config.rimPanel)
  root.style.setProperty('--depth', `${config.depth}px`)
  root.style.setProperty('--rx', `${config.rotateX}deg`)
  root.style.setProperty('--ry', `${config.rotateY}deg`)
  for (const binding of constructionBindings) {
    binding.disabled = config.exploded
  }
  sliceBinding.disabled = config.exploded || config.tech !== 'corner-shape'
  sensitivityBinding.disabled = !config.pointer
  updateOrbitTarget()
  startOrbit()
}

const sync = (event) => {
  if (!document.startViewTransition || event.target !== themeBinding)
    return update()
  document.startViewTransition(() => update())
}

themeBinding = ctrl.addBinding(config, 'theme', {
  label: 'theme',
  options: {
    system: 'system',
    light: 'light',
    dark: 'dark',
  },
})

addConstructionBinding('tech', {
  label: 'technique',
  options: {
    'corner-shape': 'corner-shape',
    'clip-path: shape()': 'clip',
    'mask (the old way)': 'mask',
  },
})

const sliceBinding = addConstructionBinding('slice', {
  label: 'slice',
  options: {
    'vertical bar': 'vertical',
    'horizontal bar': 'horizontal',
  },
})

const geometry = ctrl.addFolder({ title: 'geometry', expanded: false })
const addGeometryBinding = (key, options) =>
  addConstructionBinding(key, options, geometry)

addGeometryBinding('size', { min: 320, max: 880, step: 4 })

addGeometryBinding('button', { min: 36, max: 120, step: 1 })

addGeometryBinding('buttonOpen', {
  label: 'button · open',
  min: 96,
  max: 240,
  step: 1,
})

addGeometryBinding('icon', { min: 12, max: 44, step: 1 })

addGeometryBinding('gap', {
  label: 'padding',
  min: 2,
  max: 24,
  step: 1,
})

addGeometryBinding('radius', { min: 2, max: 36, step: 1 })

addGeometryBinding('rimFrame', {
  label: 'rim · frame',
  min: 0,
  max: 1,
  step: 0.01,
})

addGeometryBinding('rimPanel', {
  label: 'rim · panel',
  min: 0,
  max: 1,
  step: 0.01,
})

ctrl.addBinding(config, 'exploded', { label: 'exploded' })

const explode = ctrl.addFolder({ title: 'exploded view', expanded: false })
explode.addBinding(config, 'depth', { min: 24, max: 96, step: 1 })
explode.addBinding(config, 'rotateX', {
  label: 'rotate x',
  min: 10,
  max: 75,
  step: 1,
})
explode.addBinding(config, 'rotateY', {
  label: 'rotate y',
  min: -40,
  max: 40,
  step: 1,
})
explode.addBinding(config, 'pointer', { label: 'pointer orbit' })
const sensitivityBinding = explode.addBinding(config, 'sensitivity', {
  min: 0.25,
  max: 2,
  step: 0.05,
})

ctrl.on('change', sync)

/* the lock is a toggle button */
const tab = document.querySelector('main figure > .tab')
tab.addEventListener('click', () => {
  root.toggleAttribute('data-anim', true)
  tab.setAttribute('aria-pressed', root.toggleAttribute('data-locked'))
})

/* pointer orbit — lerped, and only while exploded */
const scene = document.querySelector('main')
const orbit = { x: 0, y: 0, tx: 0, ty: 0, pointerX: 0, pointerY: 0 }
let orbitFrame

const updateOrbitTarget = () => {
  if (!(config.exploded && config.pointer)) return
  orbit.tx = orbit.pointerY * -22 * config.sensitivity
  orbit.ty = orbit.pointerX * 22 * config.sensitivity
}

const startOrbit = () => {
  orbitFrame ||= requestAnimationFrame(orbitLoop)
}

window.addEventListener('pointermove', (event) => {
  if (!(config.exploded && config.pointer)) return
  orbit.pointerX = event.clientX / innerWidth - 0.5
  orbit.pointerY = event.clientY / innerHeight - 0.5
  updateOrbitTarget()
  startOrbit()
})

const orbitLoop = () => {
  if (!(config.exploded && config.pointer)) {
    orbit.tx = 0
    orbit.ty = 0
  }
  orbit.x += (orbit.tx - orbit.x) * 0.08
  orbit.y += (orbit.ty - orbit.y) * 0.08
  const settled =
    Math.abs(orbit.tx - orbit.x) < 0.01 && Math.abs(orbit.ty - orbit.y) < 0.01
  if (settled) {
    if (!(config.exploded && config.pointer)) scene.style.transform = ''
    orbitFrame = undefined
    return
  }
  scene.style.transform = `rotateX(${orbit.x.toFixed(
    3
  )}deg) rotateY(${orbit.y.toFixed(3)}deg)`
  orbitFrame = requestAnimationFrame(orbitLoop)
}

update()
