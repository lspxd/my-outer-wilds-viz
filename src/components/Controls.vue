<template>
  <div class="bar">
    <button class="btn btn-file" @click="emit('openFile')">
      📁 {{ state.hasAudio ? '' : '选择音频文件' }}
    </button>

    <button v-if="state.hasAudio" class="btn btn-play"
            :class="{ playing: state.isPlaying }"
            @click="emit('togglePlay')"
            :title="state.isPlaying ? '暂停' : '播放'">
      {{ state.isPlaying ? '⏸' : '▶' }}
    </button>

    <div v-if="state.hasAudio" class="prog-wrap">
      <input type="range" class="prog-bar" min="0" max="1000"
             :value="progressVal"
             @input="onSeek">
      <span class="time-lbl">{{ timeStr }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { state } from '../state.js'

const emit = defineEmits(['openFile', 'togglePlay', 'seek'])

const progressVal = computed(() => {
  if (!state.duration) return 0
  return Math.round((state.currentTime / state.duration) * 1000)
})

const timeStr = computed(() => {
  const f = (s) => {
    if (!isFinite(s) || s < 0) return '--:--'
    const m = Math.floor(s / 60), sec = Math.floor(s % 60)
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  }
  return `${f(state.currentTime)} / ${f(state.duration)}`
})

function onSeek(e) {
  const val = Number(e.target.value)
  if (state.duration) {
    emit('seek', (val / 1000) * state.duration)
  }
}
</script>

<style scoped>
.bar {
  pointer-events: auto; display: flex; align-items: center; gap: 14px;
  padding: 14px 22px;
  background: linear-gradient(to top, rgba(18,16,13,0.95), rgba(18,16,13,0.6), transparent);
  backdrop-filter: blur(6px); transition: all 0.35s;
}
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  border: 1.5px solid rgba(255,255,255,0.22); border-radius: 10px;
  background: rgba(255,255,255,0.05); color: #d5d5d5; cursor: pointer;
  font-family: inherit; font-size: 0.88rem; padding: 10px 20px;
  transition: all 0.22s; white-space: nowrap; user-select: none; letter-spacing: .3px;
}
.btn:hover { background: rgba(255,255,255,0.13); border-color: rgba(255,255,255,0.4); color: #f0f0f0; }
.btn:active { transform: scale(.96); }
.btn-play {
  width: 46px; height: 46px; min-width: 46px; border-radius: 50%; padding: 0; font-size: 1.3rem;
  border-color: rgba(220,140,80,0.45); background: rgba(200,120,60,0.12); color: #e8c090;
}
.btn-play:hover { border-color: rgba(220,140,80,0.7); background: rgba(200,120,60,0.22); }
.btn-play.playing { color: #f0d8a0; border-color: rgba(220,160,80,0.6); }
.btn-file { background: rgba(200,160,100,0.12); border-color: rgba(200,160,100,0.35); color: #e0c898; }
.btn-file:hover { background: rgba(200,160,100,0.22); border-color: rgba(200,160,100,0.6); }
.prog-wrap { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 100px; }
.prog-bar {
  flex: 1; -webkit-appearance: none; appearance: none; height: 5px; border-radius: 3px;
  background: rgba(255,255,255,0.12); outline: none; cursor: pointer; transition: background 0.2s;
}
.prog-bar:hover { background: rgba(255,255,255,0.2); }
.prog-bar::-webkit-slider-thumb {
  -webkit-appearance: none; width: 15px; height: 15px; border-radius: 50%;
  background: #d89560; border: 2px solid #f0c898; cursor: pointer;
  box-shadow: 0 0 8px rgba(200,140,80,0.4);
}
.prog-bar::-webkit-slider-thumb:active { transform: scale(1.2); }
.time-lbl {
  color: #b0a090; font-size: 0.78rem; min-width: 90px; text-align: right;
  font-variant-numeric: tabular-nums; font-family: 'SF Mono','Consolas','Menlo',monospace;
}
@media (max-width: 600px) {
  .bar { gap: 8px; padding: 10px 12px; }
  .btn { padding: 8px 14px; font-size: 0.8rem; }
  .btn-play { width: 38px; height: 38px; min-width: 38px; font-size: 1.1rem; }
  .time-lbl { min-width: 70px; font-size: .7rem; }
}
</style>
