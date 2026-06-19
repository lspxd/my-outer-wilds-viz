<template>
  <canvas ref="canvasRef"></canvas>

  <InitOverlay :visible="state.showInitOverlay" @init="initAudioContext" />

  <div class="file-tag" v-if="state.hasAudio">{{ state.fileName }}</div>

  <div class="controls-bar">
    <Controls
      @open-file="openFilePicker"
      @toggle-play="togglePlay"
      @seek="seekAudio"
    />
  </div>

  <input ref="fileInput" type="file" accept=".mp3,.wav,.flac,.ogg,.m4a"
         style="display:none" @change="onFileSelected" />
  <audio ref="audioEl" crossorigin="anonymous"
         @timeupdate="onTimeUpdate"
         @ended="onEnded"
         @loadedmetadata="onLoadedMeta" />
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue'
import { state } from './state.js'
import InitOverlay from './components/InitOverlay.vue'
import Controls from './components/Controls.vue'
import { init as audioInit, createAudioGraph, isReady, loadFile, play, pause, seek, ensureRunning } from './audio/engine.js'
import { init as rendererInit, resize, start as rendererStart } from './canvas/renderer.js'
import { generate as genBg } from './canvas/background.js'
import { buildGeometry } from './canvas/star.js'

const canvasRef = ref(null)
const audioEl = ref(null)
const fileInput = ref(null)

/* ---- AudioContext initialization (on user click) ---- */
function initAudioContext() {
  if (isReady()) return
  createAudioGraph()
  state.audioCtxReady = true
  state.showInitOverlay = false
}

/* ---- File picker ---- */
function openFilePicker() {
  if (!state.audioCtxReady) {
    initAudioContext()
    // Small delay to let AudioContext resume before opening picker
    setTimeout(() => fileInput.value?.click(), 100)
    return
  }
  fileInput.value?.click()
}

/* ---- File selected ---- */
async function onFileSelected(e) {
  const file = e.target.files?.[0]
  if (!file) return

  // Ensure audio graph exists
  if (!isReady()) {
    initAudioContext()
    await nextTick()
  }

  state.fileName = file.name
  state.hasAudio = true
  state.isPlaying = false
  state.audioActive = false
  state.currentTime = 0
  state.duration = 0

  loadFile(file)

  // Wait for canplay then auto-play
  const au = audioEl.value
  au.addEventListener('canplay', async function go() {
    au.removeEventListener('canplay', go)
    await ensureRunning()
    try {
      await play()
      state.isPlaying = true
      state.audioActive = true
    } catch (e) { console.warn('Auto-play blocked:', e) }
  }, { once: true })

  // Regenerate background with new filename
  regenBg()
}

/* ---- Play / Pause ---- */
async function togglePlay() {
  if (!state.hasAudio) return
  if (state.isPlaying) {
    pause()
    state.isPlaying = false
    state.audioActive = false
  } else {
    await ensureRunning()
    try {
      await play()
      state.isPlaying = true
      state.audioActive = true
    } catch (e) { console.warn('Play failed:', e) }
  }
}

/* ---- Seek ---- */
function seekAudio(t) {
  seek(t)
}

/* ---- Audio element events ---- */
function onTimeUpdate() {
  const a = audioEl.value
  if (a && a.duration) {
    state.currentTime = a.currentTime
    state.duration = a.duration
  }
}

function onEnded() {
  state.isPlaying = false
  state.audioActive = false
  state.currentTime = 0
}

function onLoadedMeta() {
  const a = audioEl.value
  if (a) state.duration = a.duration
}

/* ---- Background regeneration on state changes ---- */
function regenBg() {
  const c = canvasRef.value
  if (!c) return
  const w = c.width, h = c.height
  const cx = w / 2, cy = h / 2
  const scl = Math.min(w, h) / 900
  genBg(w, h, cx, cy, scl, state.fileName, state.hasAudio)
}

watch([() => state.fileName, () => state.hasAudio], () => {
  regenBg()
})

/* ---- Keyboard shortcuts ---- */
function onKeydown(e) {
  if (e.code === 'Space' && document.activeElement === document.body) {
    e.preventDefault()
    togglePlay()
  }
}

/* ---- Lifecycle ---- */
onMounted(() => {
  // Init audio engine with the audio element
  audioInit(audioEl.value)

  // Init canvas renderer
  rendererInit(canvasRef.value)
  resize()
  window.addEventListener('resize', () => {
    resize()
    regenBg()
  })
  window.addEventListener('keydown', onKeydown)

  // Build star geometry once
  buildGeometry()

  // Generate initial background
  regenBg()

  // Start render loop
  rendererStart()
})
</script>

<style>
/* Global styles */
*,*::before,*::after{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%;overflow:hidden;background:#2a2520;font-family:'Georgia','Times New Roman',serif}
canvas{display:block;position:fixed;top:0;left:0;z-index:0;cursor:pointer}

.controls-bar{position:fixed;bottom:0;left:0;right:0;z-index:10;pointer-events:none}

.file-tag{
  position:fixed;top:18px;right:22px;z-index:10;pointer-events:auto;
  font-size:0.8rem;color:rgba(180,160,130,0.7);
  font-family:'SF Mono','Consolas','Menlo',monospace;max-width:40vw;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
</style>
