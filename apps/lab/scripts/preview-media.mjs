// Executed inside each isolated result frame; only capture timing is changed.
export async function synchronizeAutoplayVideos(body, milliseconds) {
  const videos = [...body.querySelectorAll('video[autoplay][loop]')].filter((video) => video.muted)
  return Promise.all(
    videos.map(async (video, index) => {
      if (
        video.error ||
        !Number.isFinite(video.duration) ||
        video.duration <= 0 ||
        video.readyState < 2
      )
        throw new Error('CAPTURE_VIDEO_NOT_READY: ' + index)
      const targetSeconds = (milliseconds / 1000) % video.duration
      const wasPlaying = !video.paused
      video.pause()
      if (video.seeking || Math.abs(video.currentTime - targetSeconds) > 0.001) {
        await new Promise((resolve, reject) => {
          const cleanup = () => {
            video.removeEventListener('seeked', onSeeked)
            video.removeEventListener('error', onError)
          }
          const onSeeked = () => {
            cleanup()
            resolve()
          }
          const onError = () => {
            cleanup()
            reject(new Error('CAPTURE_VIDEO_SEEK_FAILED: ' + index))
          }
          video.addEventListener('seeked', onSeeked)
          video.addEventListener('error', onError)
          try {
            video.currentTime = targetSeconds
          } catch (error) {
            cleanup()
            reject(error)
          }
        })
      }
      if (video.readyState < 2 || Math.abs(video.currentTime - targetSeconds) > 0.05)
        throw new Error('CAPTURE_VIDEO_TIME_MISMATCH: ' + index)
      return {
        index,
        source: video.currentSrc || video.src,
        duration: video.duration,
        targetSeconds,
        currentTime: video.currentTime,
        readyState: video.readyState,
        wasPlaying,
      }
    }),
  )
}

export function mediaCapturesMatch(local, original) {
  if (!original || Object.keys(local).length !== Object.keys(original).length) return false
  return Object.entries(local).every(
    ([time, frames]) =>
      Array.isArray(original[time]) &&
      frames.length === original[time].length &&
      frames.every((frame, index) => {
        const ref = original[time][index]
        return (
          frame.readyState >= 2 &&
          ref.readyState >= 2 &&
          Math.abs(frame.duration - ref.duration) <= 0.05 &&
          Math.abs(frame.targetSeconds - ref.targetSeconds) <= 0.05 &&
          Math.abs(frame.currentTime - ref.currentTime) <= 0.05
        )
      }),
  )
}
