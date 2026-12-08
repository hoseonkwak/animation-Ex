import { readFileSync } from 'node:fs'
import path from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

function adapter() {
  const context = { module: { exports: {} }, Map, WeakMap }
  runInNewContext(
    readFileSync(
      path.resolve(
        'content/reconstruction-dependencies/responsive-material-gallery-event-emitter-v1/emitter.cjs',
      ),
      'utf8',
    ),
    context,
  )
  return context.module.exports as {
    new (): {
      on(name: string, listener: (...args: unknown[]) => unknown): unknown
      once(name: string, listener: (...args: unknown[]) => unknown): unknown
      off(name: string, listener?: (...args: unknown[]) => unknown): unknown
      emit(name: string, ...args: unknown[]): unknown
      emitEvent(name: string, args?: unknown[]): unknown
    }
    getListenerCount(instance: unknown, name: string): number
    getDiagnostics(): { pendingOnce: number; duplicateIgnored: number; onceFired: number }
  }
}

describe('independent narrow gallery emitter', () => {
  it('delivers actual variadic and array arguments once after duplicate on registration', () => {
    const Emitter = adapter(),
      emitter = new Emitter(),
      received: unknown[][] = []
    const listener = (...args: unknown[]) => {
      received.push(args)
    }
    emitter.on('progress', listener)
    emitter.on('progress', listener)
    emitter.emit('progress', 1, 'image')
    emitter.emitEvent('progress', [2, 'loaded'])
    expect(received).toEqual([
      [1, 'image'],
      [2, 'loaded'],
    ])
    expect(Emitter.getDiagnostics().duplicateIgnored).toBe(1)
  })
  it('removes once before a reentrant emission', () => {
    const Emitter = adapter(),
      emitter = new Emitter()
    let calls = 0
    emitter.once('progress', () => {
      calls++
      emitter.emit('progress')
    })
    emitter.emit('progress')
    emitter.emit('progress')
    expect(calls).toBe(1)
    expect(Emitter.getListenerCount(emitter, 'progress')).toBe(0)
    expect(Emitter.getDiagnostics().pendingOnce).toBe(0)
  })
  it('off prevents pending once and persistent callbacks from firing', () => {
    const Emitter = adapter(),
      emitter = new Emitter()
    let calls = 0
    const listener = () => {
      calls++
    }
    emitter.once('load', listener)
    emitter.off('load', listener)
    emitter.on('load', listener)
    emitter.off('load')
    emitter.emit('load')
    expect(calls).toBe(0)
    expect(Emitter.getDiagnostics().pendingOnce).toBe(0)
  })
  it('keeps inherited loader instances independent through repeated load lifecycles', () => {
    const Emitter = adapter()
    const prototype = new Emitter()
    let total = 0
    for (let i = 0; i < 100; i++) {
      const image = Object.create(prototype) as InstanceType<typeof Emitter>
      image.once('progress', () => {
        total++
      })
      image.emit('progress')
      image.emit('progress')
      expect(Emitter.getListenerCount(image, 'progress')).toBe(0)
    }
    expect(total).toBe(100)
    expect(Emitter.getDiagnostics().onceFired).toBe(100)
    expect(Emitter.getDiagnostics().pendingOnce).toBe(0)
  })
  it('honors the used default true-return removal convention', () => {
    const Emitter = adapter(),
      emitter = new Emitter()
    let calls = 0
    emitter.on('done', () => {
      calls++
      return true
    })
    emitter.emit('done')
    emitter.emit('done')
    expect(calls).toBe(1)
    expect(Emitter.getListenerCount(emitter, 'done')).toBe(0)
  })
  it('fails closed for unsupported regex events or listener descriptors', () => {
    const Emitter = adapter(),
      emitter = new Emitter()
    expect(() => emitter.on(/load/ as unknown as string, () => {})).toThrow(/string event/)
    expect(() => emitter.once('load', {} as (...args: unknown[]) => unknown)).toThrow(
      /function listener/,
    )
  })
})
