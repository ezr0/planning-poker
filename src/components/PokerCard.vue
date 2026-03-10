<template>
  <button
    :class="['poker-card', { selected, revealed, flipping, 'face-up': faceUp }]"
    :disabled="disabled"
    @click="!disabled && $emit('select', value)"
    :title="disabled ? '' : `Vote ${value}`"
  >
    <div class="card-inner">
      <div class="card-front">
        <span class="card-value">{{ value }}</span>
      </div>
      <div class="card-back">
        <span class="card-back-icon">🃏</span>
      </div>
    </div>
  </button>
</template>

<script setup>
defineProps({
  value: { type: [String, Number], required: true },
  selected: { type: Boolean, default: false },
  revealed: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  flipping: { type: Boolean, default: false },
  faceUp: { type: Boolean, default: false }
})
defineEmits(['select'])
</script>

<style scoped>
.poker-card {
  width: 64px;
  height: 96px;
  perspective: 600px;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  flex-shrink: 0;
}

.poker-card:disabled {
  cursor: default;
}

.card-inner {
  width: 100%;
  height: 100%;
  position: relative;
  transform-style: preserve-3d;
  transition: transform 0.5s ease;
  border-radius: 10px;
}

.poker-card.revealed .card-inner,
.poker-card.face-up .card-inner {
  transform: rotateY(180deg);
}

.card-front,
.card-back {
  position: absolute;
  inset: 0;
  border-radius: 10px;
  backface-visibility: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 3px 10px rgba(0,0,0,0.4);
}

.card-front {
  background: white;
  color: #1a1a2e;
  transform: rotateY(180deg);
  flex-direction: column;
  font-size: 1.5rem;
  font-weight: 700;
  border: 2px solid #e0e0e0;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.poker-card.selected .card-front {
  border: 2.5px solid #2c3e7a;
  box-shadow: 0 0 0 3px rgba(244,162,97,0.7);
}

.card-back {
  background: linear-gradient(135deg, #2c3e7a, #1a2452);
  border: 2px solid rgba(255,255,255,0.15);
}

.card-back-icon {
  font-size: 1.8rem;
  opacity: 0.7;
}

.card-value {
  font-size: 1.6rem;
  font-weight: 800;
  color: #2c3e7a;
  line-height: 1;
}

.poker-card:not(:disabled):hover .card-inner {
  transform: translateY(-6px) rotateY(180deg);
}

.poker-card.selected .card-inner {
  transform: translateY(-10px) rotateY(180deg);
}
</style>
