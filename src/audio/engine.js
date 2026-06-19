/**
 * Audio engine — AudioContext + Analyser + MediaElementSource
 *
 * - createAudioGraph() called ONCE per lifetime (MediaElementSource singleton)
 * - loadFile() only changes audio.src, never recreates source
 * - getAnalysis() called once per frame by canvas Layer 2
 */

let audioCtx = null
let analyser = null
let source = null
let timeData = null
let freqData = null
let audioEl = null

export function init(audioElement) {
  audioEl = audioElement
}

export function createAudioGraph() {
  if (audioCtx) return false  // already created
  audioCtx = new (window.AudioContext || window.webkitAudioContext)()
  analyser = audioCtx.createAnalyser()
  analyser.fftSize = 512
  analyser.smoothingTimeConstant = 0.5
  analyser.minDecibels = -90
  analyser.maxDecibels = -10
  timeData = new Uint8Array(analyser.fftSize)
  freqData = new Uint8Array(analyser.frequencyBinCount)

  // ★ createMediaElementSource ONCE — never recreate
  source = audioCtx.createMediaElementSource(audioEl)
  source.connect(analyser)
  analyser.connect(audioCtx.destination)

  // Resume immediately (caller must be in user-gesture context)
  audioCtx.resume()
  return true
}

export function isReady() {
  return !!audioCtx
}

export async function ensureRunning() {
  if (audioCtx && audioCtx.state === 'suspended') {
    await audioCtx.resume()
  }
}

/**
 * Load a new audio file — only changes src, keeps source→analyser chain intact.
 */
export function loadFile(file) {
  if (!audioEl) throw new Error('Audio element not initialized')
  const old = audioEl.src
  audioEl.src = URL.createObjectURL(file)
  audioEl.load()
  if (old && old.startsWith('blob:')) URL.revokeObjectURL(old)
}

export async function play() {
  await ensureRunning()
  await audioEl.play()
}

export function pause() {
  audioEl.pause()
}

export function seek(t) {
  audioEl.currentTime = t
}

/**
 * Read analyser data — called once per frame ONLY by canvas Layer 2.
 * Returns smoothed { volume, bass, mid }.
 */
let smoothVol = 0, smoothBass = 0, smoothMid = 0
const SMOOTH = 0.18

export function getAnalysis() {
  if (!analyser || !timeData || !freqData) {
    return { volume: 0, bass: 0, mid: 0 }
  }

  analyser.getByteTimeDomainData(timeData)
  analyser.getByteFrequencyData(freqData)

  // RMS volume from time domain
  let sumSq = 0
  for (let i = 0; i < timeData.length; i++) {
    const v = (timeData[i] - 128) / 128
    sumSq += v * v
  }
  const rawVol = Math.sqrt(sumSq / timeData.length)

  // Bass (0–8% of spectrum) and mid (8–40%)
  const be = Math.floor(freqData.length * 0.08)
  const me = Math.floor(freqData.length * 0.4)
  let bs = 0, ms = 0
  for (let i = 0; i < be; i++) bs += freqData[i] / 255
  for (let i = be; i < me; i++) ms += freqData[i] / 255
  const rawBass = bs / be
  const rawMid = ms / (me - be)

  // Exponential moving average smoothing
  smoothVol  += (rawVol  - smoothVol)  * SMOOTH
  smoothBass += (rawBass - smoothBass) * SMOOTH
  smoothMid  += (rawMid  - smoothMid)  * SMOOTH

  return { volume: smoothVol, bass: smoothBass, mid: smoothMid }
}
