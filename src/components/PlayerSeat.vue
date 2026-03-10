<template>
  <div :class="['player-seat', { 'is-you': isYou, 'spectator': player.role === 'spectator' }]">
    <div class="seat-card-wrap">
      <div v-if="player.role === 'spectator'" class="spectator-badge" title="Spectator">👁</div>
      <div v-else-if="player.hasVoted && !revealed" class="vote-card voted">
        <span>✓</span>
      </div>
      <div v-else-if="!player.hasVoted && !revealed" class="vote-card waiting">
        <span>…</span>
      </div>
      <div v-else-if="revealed && player.vote" class="vote-card revealed-card">
        <span class="vote-value">{{ player.vote }}</span>
      </div>
      <div v-else-if="revealed && !player.vote" class="vote-card skipped">
        <span>–</span>
      </div>
    </div>
    <div class="player-name">
      <span class="crown" v-if="player.role === 'host'" title="Host">👑</span>
      {{ player.name }}
      <span v-if="isYou" class="you-badge">(you)</span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  player: { type: Object, required: true },
  isYou: { type: Boolean, default: false },
  revealed: { type: Boolean, default: false }
})
</script>

<style scoped>
.player-seat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  min-width: 70px;
}

.seat-card-wrap {
  width: 52px;
  height: 76px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.vote-card {
  width: 50px;
  height: 74px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.3rem;
  font-weight: 700;
  box-shadow: 0 3px 10px rgba(0,0,0,0.4);
  transition: all 0.3s;
}

.vote-card.voted {
  background: linear-gradient(135deg, #2c3e7a, #1a2452);
  color: #fff;
  border: 2px solid rgba(255,255,255,0.2);
}

.vote-card.waiting {
  background: rgba(255,255,255,0.08);
  color: rgba(255,255,255,0.3);
  border: 2px dashed rgba(255,255,255,0.2);
}

.vote-card.revealed-card {
  background: white;
  color: #1a1a2e;
  border: 2px solid #e0e0e0;
  animation: flipIn 0.4s ease;
}

.vote-card.skipped {
  background: rgba(255,255,255,0.05);
  color: rgba(255,255,255,0.25);
  border: 2px dashed rgba(255,255,255,0.1);
}

.vote-value {
  font-size: 1.4rem;
  font-weight: 800;
  color: #2c3e7a;
}

.spectator-badge {
  font-size: 1.6rem;
  opacity: 0.7;
}

.player-name {
  font-size: 0.8rem;
  color: rgba(255,255,255,0.85);
  text-align: center;
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.crown {
  font-size: 0.75rem;
}

.you-badge {
  color: var(--gold-light);
  font-size: 0.75rem;
}

.is-you .vote-card {
  box-shadow: 0 3px 14px rgba(244,162,97,0.5);
}

@keyframes flipIn {
  from { transform: rotateY(90deg); opacity: 0; }
  to { transform: rotateY(0deg); opacity: 1; }
}
</style>
