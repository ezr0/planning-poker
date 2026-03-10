<template>
  <div class="summary" v-if="votes.length > 0">
    <h3>📊 Vote Summary</h3>
    <div class="stats">
      <div class="stat">
        <span class="stat-label">Average</span>
        <span class="stat-value">{{ average }}</span>
      </div>
      <div class="stat">
        <span class="stat-label">Nearest Fibonacci</span>
        <span class="stat-value highlight">{{ nearest }}</span>
      </div>
      <div class="stat">
        <span class="stat-label">Lowest</span>
        <span class="stat-value">{{ lowest }}</span>
      </div>
      <div class="stat">
        <span class="stat-label">Highest</span>
        <span class="stat-value">{{ highest }}</span>
      </div>
    </div>

    <div class="distribution">
      <h4>Vote Distribution</h4>
      <div class="dist-rows">
        <div
          v-for="(count, val) in distribution"
          :key="val"
          class="dist-row"
        >
          <span class="dist-val">{{ val }}</span>
          <div class="dist-bar-wrap">
            <div
              class="dist-bar"
              :style="{ width: (count / maxCount * 100) + '%' }"
            ></div>
          </div>
          <span class="dist-count">{{ count }} vote{{ count !== 1 ? 's' : '' }}</span>
        </div>
      </div>
    </div>

    <div v-if="consensus" class="consensus">
      🎉 Everyone agreed on <strong>{{ consensusValue }}</strong>!
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  players: { type: Array, required: true }
})

const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89]

const votes = computed(() => {
  return props.players
    .filter(p => p.role !== 'spectator' && p.vote !== null && !isNaN(Number(p.vote)))
    .map(p => Number(p.vote))
})

const average = computed(() => {
  if (!votes.value.length) return '–'
  return (votes.value.reduce((a, b) => a + b, 0) / votes.value.length).toFixed(1)
})

const nearest = computed(() => {
  if (!votes.value.length) return '–'
  const avg = parseFloat(average.value)
  return FIBONACCI.reduce((prev, curr) =>
    Math.abs(curr - avg) < Math.abs(prev - avg) ? curr : prev
  )
})

const lowest = computed(() => votes.value.length ? Math.min(...votes.value) : '–')
const highest = computed(() => votes.value.length ? Math.max(...votes.value) : '–')

const distribution = computed(() => {
  const dist = {}
  for (const v of votes.value) {
    dist[v] = (dist[v] || 0) + 1
  }
  return Object.fromEntries(Object.entries(dist).sort((a, b) => Number(a[0]) - Number(b[0])))
})

const maxCount = computed(() => Math.max(...Object.values(distribution.value), 1))

const consensus = computed(() => {
  const vals = new Set(votes.value)
  return vals.size === 1 && votes.value.length > 0
})

const consensusValue = computed(() => consensus.value ? votes.value[0] : null)
</script>

<style scoped>
.summary {
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 14px;
  padding: 1.25rem 1.5rem;
  margin-top: 1rem;
}

h3 {
  font-size: 1.1rem;
  color: var(--gold-light);
  margin-bottom: 1rem;
}

.stats {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: rgba(255,255,255,0.06);
  border-radius: 10px;
  padding: 0.6rem 1rem;
  min-width: 80px;
  flex: 1;
}

.stat-label {
  font-size: 0.75rem;
  color: rgba(255,255,255,0.55);
  margin-bottom: 0.2rem;
}

.stat-value {
  font-size: 1.4rem;
  font-weight: 700;
  color: #fff;
}

.stat-value.highlight {
  color: var(--gold-light);
}

.distribution h4 {
  font-size: 0.85rem;
  color: rgba(255,255,255,0.6);
  margin-bottom: 0.6rem;
}

.dist-rows {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.dist-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.dist-val {
  width: 36px;
  text-align: right;
  font-weight: 600;
  font-size: 0.9rem;
  color: rgba(255,255,255,0.8);
}

.dist-bar-wrap {
  flex: 1;
  height: 16px;
  background: rgba(255,255,255,0.07);
  border-radius: 4px;
  overflow: hidden;
}

.dist-bar {
  height: 100%;
  background: linear-gradient(90deg, var(--green-felt), var(--green-light));
  border-radius: 4px;
  transition: width 0.4s ease;
  min-width: 4px;
}

.dist-count {
  font-size: 0.8rem;
  color: rgba(255,255,255,0.5);
  width: 55px;
}

.consensus {
  margin-top: 0.75rem;
  padding: 0.6rem 1rem;
  background: rgba(244, 162, 97, 0.15);
  border: 1px solid rgba(244,162,97,0.3);
  border-radius: 8px;
  font-size: 0.95rem;
  color: var(--gold-light);
  text-align: center;
}
</style>
