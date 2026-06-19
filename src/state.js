import { reactive } from 'vue'

export const state = reactive({
  fileName: '',
  hasAudio: false,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  audioCtxReady: false,
  showInitOverlay: true,

  // Audio analysis (written by canvas loop, read by anyone)
  volume: 0,
  bassEnergy: 0,
  midEnergy: 0,
  audioActive: false,
})
