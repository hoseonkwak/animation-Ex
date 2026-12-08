/*
MIT License

Copyright (c) 2026 Kwak Motion Lab

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
// Independent limited Canvas backend for this acquired Fire/Ember demo only.
// Not PIXI source or general PIXI/filter compatibility.
const NativeFire = (() => {
  const point = (x = 0, y = x) => ({
    x,
    y,
    set(a, b = a) {
      this.x = a
      this.y = b
    },
  })
  class Display {
    constructor() {
      this.position = point()
      this.scale = point(1)
      this.pivot = point()
      this.alpha = 1
      this.filters = []
    }
    get x() {
      return this.position.x
    }
    set x(v) {
      this.position.x = v
    }
    get y() {
      return this.position.y
    }
    set y(v) {
      this.position.y = v
    }
    get scaleX() {
      return this.scale.x
    }
    set scaleX(v) {
      this.scale.x = v
    }
    get scaleY() {
      return this.scale.y
    }
    set scaleY(v) {
      this.scale.y = v
    }
  }
  class Container extends Display {
    constructor() {
      super()
      this.children = []
    }
    addChild(o) {
      this.children.push(o)
      return o
    }
    removeChild(o) {
      const i = this.children.indexOf(o)
      if (i >= 0) this.children.splice(i, 1)
      return o
    }
  }
  class Graphics {
    lineStyle() {}
    beginFill(color) {
      this.color = '#' + color.toString(16).padStart(6, '0')
    }
    drawCircle(x, y, r) {
      this.radius = r
    }
    endFill() {}
  }
  class Sprite extends Display {
    constructor(texture) {
      super()
      this.texture = texture
      this.anchor = point()
    }
  }
  class Profile {
    constructor(...args) {
      this.args = args
    }
  }
  function draw(ctx, o) {
    ctx.save()
    ctx.translate(o.x, o.y)
    ctx.scale(o.scale.x, o.scale.y)
    ctx.translate(-o.pivot.x, -o.pivot.y)
    ctx.globalAlpha *= o.alpha
    if (o.texture) {
      const t = o.texture
      ctx.fillStyle = t.color
      ctx.beginPath()
      ctx.arc(
        (0.5 - o.anchor.x) * t.radius * 2,
        (0.5 - o.anchor.y) * t.radius * 2,
        t.radius,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    } else for (const c of o.children || []) draw(ctx, c)
    ctx.restore()
  }
  class Application {
    constructor(w, h, options) {
      this.view = document.createElement('canvas')
      this.stage = new Container()
      this.frame = 0
      const canvas = this.view,
        ctx = canvas.getContext('2d'),
        layer = document.createElement('canvas'),
        lc = layer.getContext('2d')
      this.renderer = {
        generateTexture: (g) => ({ color: g.color, radius: g.radius }),
        resize: (w, h) => {
          canvas.width = w
          canvas.height = h
          layer.width = w
          layer.height = h
        },
        kind: 'independent-native-canvas-source-specific',
      }
      this.renderer.resize(w, h)
      const color = '#' + options.backgroundColor.toString(16).padStart(6, '0')
      const render = () => {
        this.frame++
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'source-over'
        ctx.fillStyle = color
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        const origin = this.stage.children[0],
          flames = origin?.children.find((c) => c.children?.some((f) => f.filters.length === 3))
        if (origin && flames) {
          for (const child of flames.children) {
            if (child.filters.length === 3 && child.children.length === 2) {
              lc.setTransform(1, 0, 0, 1, 0, 0)
              lc.clearRect(0, 0, layer.width, layer.height)
              lc.save()
              lc.translate(origin.x, origin.y)
              lc.scale(origin.scale.x, origin.scale.y)
              lc.translate(flames.x, flames.y)
              lc.scale(flames.scale.x, flames.scale.y)
              lc.translate(child.x, child.y)
              lc.scale(child.scale.x, child.scale.y)
              lc.translate(-child.pivot.x, -child.pivot.y)
              draw(lc, child.children[0])
              lc.globalCompositeOperation = 'destination-out'
              draw(lc, child.children[1])
              lc.restore()
              ctx.save()
              ctx.globalCompositeOperation = 'screen'
              ctx.filter = 'blur(8px)'
              ctx.globalAlpha = 0.55
              ctx.drawImage(layer, 0, 0)
              ctx.filter = 'none'
              ctx.globalAlpha = 1
              ctx.drawImage(layer, 0, 0)
              ctx.restore()
            } else {
              ctx.save()
              ctx.translate(origin.x, origin.y)
              ctx.scale(flames.scale.x, flames.scale.y)
              draw(ctx, child)
              ctx.restore()
            }
          }
        } else draw(ctx, this.stage)
        requestAnimationFrame(render)
      }
      requestAnimationFrame(render)
    }
  }
  return {
    Application,
    Container,
    Graphics,
    Sprite,
    filters: { AdvancedBloomFilter: Profile, PixelateFilter: Profile, VoidFilter: Profile },
    BLEND_MODES: { SCREEN: 'screen' },
  }
})()
