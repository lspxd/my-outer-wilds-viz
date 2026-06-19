/**
 * Main render loop — two-layer decoupled architecture
 *
 * Layer 1 (static): background + orbits + planets + galaxy — NEVER reads audio
 * Layer 2 (audio):  3D wireframe star — ONLY here audio data is read
 */

import { getBgCanvas } from './background.js'
import { drawOrbits, drawPlanets } from './planets.js'
import { draw as drawGalaxy, reset as resetGalaxy } from './galaxy.js'
import { draw as drawStar } from './star.js'
import { getAnalysis } from '../audio/engine.js'
import { state } from '../state.js'

let canvas, ctx
let w, h, cx, cy, scl
let t0 = performance.now()
let running = false

export function init(c) {
  canvas = c
  ctx = canvas.getContext('2d')
}

export function resize() {
  w = window.innerWidth
  h = window.innerHeight
  canvas.width = w
  canvas.height = h
  cx = w / 2
  cy = h / 2
  scl = Math.min(w, h) / 900
  resetGalaxy()
  // Background is regenerated from App.vue via state watchers
}

export function start() {
  if (running) return
  running = true
  t0 = performance.now()
  requestAnimationFrame(loop)
}

function loop(now) {
  if (!running) return
  const elapsed = (now - t0) / 1000

  ctx.clearRect(0, 0, w, h)

  // ============ LAYER 1: STATIC — NEVER reads audio ============
  try {
    const bg = getBgCanvas()
    if (bg && bg.width > 0 && bg.height > 0) ctx.drawImage(bg, 0, 0)

    drawOrbits(ctx, cx, cy, scl)
    drawPlanets(ctx, cx, cy, scl)
    drawGalaxy(ctx, w, h, scl, elapsed)
  } catch (e) {
    console.warn('Layer 1 render error:', e)
  }

  // ============ LAYER 2: AUDIO-REACTIVE STAR ============
  try {
    if (state.audioActive) {
      const a = getAnalysis()
      state.volume = a.volume
      state.bassEnergy = a.bass
      state.midEnergy = a.mid
    } else {
      // Smooth decay when audio inactive
      state.volume += (0 - state.volume) * 0.1
      state.bassEnergy += (0 - state.bassEnergy) * 0.1
    }

    drawStar(ctx, cx, cy, scl, elapsed,
      state.audioActive, state.volume, state.bassEnergy, state.midEnergy)
  } catch (e) {
    console.warn('Layer 2 render error:', e)
  }

  requestAnimationFrame(loop)
}
