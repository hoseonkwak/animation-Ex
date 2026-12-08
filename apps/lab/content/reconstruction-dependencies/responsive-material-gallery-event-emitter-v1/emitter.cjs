/*
 * Independently authored narrow image-loader event adapter.
 * Copyright (c) 2026 Kwak Motion Lab. MIT License (see LICENSE.txt).
 * No wolfy87/EventEmitter source copied; full EventEmitter API is not recovered.
 */
'use strict'
const events = new WeakMap()
const counters = {
  registrations: 0,
  duplicateIgnored: 0,
  onceRegistered: 0,
  onceRemoved: 0,
  onceFired: 0,
  offCalls: 0,
  emitCalls: 0,
  callbackCalls: 0,
}
function table(instance) {
  let map = events.get(instance)
  if (!map) {
    map = new Map()
    events.set(instance, map)
  }
  return map
}
function validate(name, listener) {
  if (typeof name !== 'string') throw new TypeError('Only actual string event names are supported')
  if (listener !== undefined && typeof listener !== 'function')
    throw new TypeError('Only actual function listeners are supported')
}
function remove(instance, name, record) {
  const map = table(instance),
    list = map.get(name) || [],
    index = list.indexOf(record)
  if (index < 0) return
  list.splice(index, 1)
  if (record.once) counters.onceRemoved++
  if (!list.length) map.delete(name)
}
function MotionGalleryEventEmitter() {}
MotionGalleryEventEmitter.prototype.on = function (name, listener) {
  validate(name, listener)
  if (typeof listener !== 'function') throw new TypeError('Function listener required')
  const map = table(this),
    list = map.get(name) || []
  if (list.some((record) => record.listener === listener)) {
    counters.duplicateIgnored++
    return this
  }
  list.push({ listener, once: false })
  map.set(name, list)
  counters.registrations++
  return this
}
MotionGalleryEventEmitter.prototype.once = function (name, listener) {
  validate(name, listener)
  if (typeof listener !== 'function') throw new TypeError('Function listener required')
  const map = table(this),
    list = map.get(name) || []
  if (list.some((record) => record.listener === listener)) {
    counters.duplicateIgnored++
    return this
  }
  list.push({ listener, once: true })
  map.set(name, list)
  counters.registrations++
  counters.onceRegistered++
  return this
}
MotionGalleryEventEmitter.prototype.off = function (name, listener) {
  validate(name, listener)
  counters.offCalls++
  for (const record of [...(table(this).get(name) || [])])
    if (listener === undefined || record.listener === listener) remove(this, name, record)
  return this
}
MotionGalleryEventEmitter.prototype.emitEvent = function (name, args = []) {
  validate(name)
  if (!Array.isArray(args)) throw new TypeError('Actual argument array required')
  counters.emitCalls++
  for (const record of [...(table(this).get(name) || [])]) {
    if (!(table(this).get(name) || []).includes(record)) continue
    if (record.once) {
      remove(this, name, record)
      counters.onceFired++
    }
    counters.callbackCalls++
    const result = record.listener.apply(this, args)
    if (!record.once && result === true) remove(this, name, record)
  }
  return this
}
MotionGalleryEventEmitter.prototype.emit = function (name, ...args) {
  return this.emitEvent(name, args)
}
MotionGalleryEventEmitter.prototype.addListener = MotionGalleryEventEmitter.prototype.on
MotionGalleryEventEmitter.prototype.removeListener = MotionGalleryEventEmitter.prototype.off
MotionGalleryEventEmitter.getListenerCount = (instance, name) =>
  (table(instance).get(name) || []).length
MotionGalleryEventEmitter.getDiagnostics = () => ({
  ...counters,
  pendingOnce: counters.onceRegistered - counters.onceRemoved,
})
Object.defineProperty(globalThis, '__motionGalleryEmitterDiagnostics', {
  value: MotionGalleryEventEmitter.getDiagnostics,
})
module.exports = MotionGalleryEventEmitter
