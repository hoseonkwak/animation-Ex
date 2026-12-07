import { beforeEach, expect, it, vi } from 'vitest'
import { synchronizeAutoplayVideos, mediaCapturesMatch } from '../../scripts/preview-media.mjs'

beforeEach(() => {
  document.body.innerHTML = ''
})
function videoFixture(duration = 8, failSeek = false) {
  const video = document.createElement('video')
  video.autoplay = true
  video.loop = true
  video.muted = true
  video.src = 'https://media.example.test/demo.mp4'
  let time = 0,
    paused = false,
    seeking = false
  Object.defineProperties(video, {
    duration: { configurable: true, value: duration },
    readyState: { configurable: true, value: 2 },
    paused: { get: () => paused },
    seeking: { get: () => seeking },
    currentTime: {
      get: () => time,
      set: (value: number) => {
        time = value
        seeking = true
        queueMicrotask(() => {
          seeking = false
          video.dispatchEvent(new Event(failSeek ? 'error' : 'seeked'))
        })
      },
    },
  })
  const pause = vi.spyOn(video, 'pause').mockImplementation(() => {
    paused = true
  })
  document.body.append(video)
  return { video, pause }
}
it('두 캡처 시점마다 실제 seek 완료를 기다리고 같은 영상 시간과 재생 상태를 기록한다', async () => {
  const { video, pause } = videoFixture()
  const first = await synchronizeAutoplayVideos(document.body, 2500)
  expect(first[0]).toMatchObject({
    targetSeconds: 2.5,
    currentTime: 2.5,
    wasPlaying: true,
    readyState: 2,
  })
  expect(video.paused).toBe(true)
  const second = await synchronizeAutoplayVideos(document.body, 3000)
  expect(second[0]).toMatchObject({ targetSeconds: 3, currentTime: 3, wasPlaying: false })
  expect(pause).toHaveBeenCalledTimes(2)
})
it('자동 반복·음소거 영상에만 적용하고 일반 재생의 상태는 바꾸지 않는다', async () => {
  const a = videoFixture()
  a.video.autoplay = false
  const b = videoFixture()
  b.video.loop = false
  const c = videoFixture()
  c.video.muted = false
  expect(await synchronizeAutoplayVideos(document.body, 2500)).toEqual([])
  for (const entry of [a, b, c]) {
    expect(entry.pause).not.toHaveBeenCalled()
    expect(entry.video.currentTime).toBe(0)
  }
})
it('반복 영상은 실제 길이로 시간을 순환한다', async () => {
  videoFixture(2)
  expect((await synchronizeAutoplayVideos(document.body, 3000))[0]).toMatchObject({
    targetSeconds: 1,
    currentTime: 1,
  })
})
it('메타데이터·디코딩 준비가 없으면 성공으로 처리하지 않는다', async () => {
  const { video, pause } = videoFixture(Number.NaN)
  await expect(synchronizeAutoplayVideos(document.body, 2500)).rejects.toThrow(
    'CAPTURE_VIDEO_NOT_READY',
  )
  expect(pause).not.toHaveBeenCalled()
  Object.defineProperty(video, 'duration', { value: 8 })
  Object.defineProperty(video, 'readyState', { value: 1 })
  await expect(synchronizeAutoplayVideos(document.body, 2500)).rejects.toThrow(
    'CAPTURE_VIDEO_NOT_READY',
  )
})
it('seek 실패를 영상 없음이나 정상 캡처로 바꾸지 않는다', async () => {
  videoFixture(8, true)
  await expect(synchronizeAutoplayVideos(document.body, 2500)).rejects.toThrow(
    'CAPTURE_VIDEO_SEEK_FAILED',
  )
})

it('영상 수·길이·실제 캡처 시점이 다르면 같은 화면으로 인정하지 않는다', () => {
  const frame = { readyState: 2, duration: 8, targetSeconds: 2.5, currentTime: 2.5 }
  const local = { 2500: [frame] }
  expect(mediaCapturesMatch(local, { 2500: [{ ...frame }] })).toBe(true)
  expect(mediaCapturesMatch(local, { 2500: [] })).toBe(false)
  expect(mediaCapturesMatch(local, { 3000: [frame] })).toBe(false)
  expect(mediaCapturesMatch(local, { 2500: [{ ...frame, currentTime: 2.9 }] })).toBe(false)
  expect(mediaCapturesMatch(local, { 2500: [{ ...frame, duration: 9 }] })).toBe(false)
  expect(mediaCapturesMatch(local, null)).toBe(false)
  expect(mediaCapturesMatch({ 2500: [], 3000: [] }, { 2500: [], 3000: [] })).toBe(true)
})
