<template>
  <div class="init-overlay" :class="{ fadeout: !visible }" @click="$emit('init')">
    <div class="init-box">
      <h2>🍅 点击任意位置开始</h2>
      <p>初始化音频引擎（浏览器安全策略要求）</p>
    </div>
  </div>
</template>

<script setup>
defineProps({ visible: Boolean })
defineEmits(['init'])
</script>

<style scoped>
.init-overlay {
  position: fixed; inset: 0; z-index: 20;
  display: flex; align-items: center; justify-content: center;
  background: rgba(20,16,12,0.7); backdrop-filter: blur(4px);
  cursor: pointer; transition: opacity 0.5s;
}
.init-overlay.fadeout { opacity: 0; pointer-events: none; }
.init-box {
  text-align: center; color: #ddd; padding: 40px 50px;
  border: 2px solid rgba(200,160,100,0.4); border-radius: 20px;
  background: rgba(30,24,18,0.7);
}
.init-box h2 { font-size: 1.5rem; margin-bottom: 8px; color: #e0c898; }
.init-box p { font-size: 0.9rem; color: #b0a090; }
</style>
