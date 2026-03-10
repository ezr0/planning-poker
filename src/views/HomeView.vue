<template>
  <div class="home">
    <div class="home-card">
      <div class="logo">
        <span class="logo-icon">🃏</span>
        <h1>Planning Poker</h1>
        <p class="tagline">Estimate together, plan better</p>
      </div>

      <div class="tabs">
        <button :class="['tab', { active: tab === 'create' }]" @click="tab = 'create'">Create Room</button>
        <button :class="['tab', { active: tab === 'join' }]" @click="tab = 'join'">Join Room</button>
      </div>

      <form @submit.prevent="submit" class="form">
        <div class="field">
          <label>Your Name</label>
          <input v-model="name" type="text" placeholder="Enter your name" maxlength="30" required />
        </div>

        <div v-if="tab === 'join'" class="field">
          <label>Room Code</label>
          <input
            v-model="roomCode"
            type="text"
            placeholder="e.g. ABC123"
            maxlength="6"
            style="text-transform: uppercase"
            required
          />
        </div>

        <div v-if="tab === 'join'" class="field">
          <label>Join as</label>
          <div class="role-select">
            <button
              type="button"
              :class="['role-btn', { active: role === 'player' }]"
              @click="role = 'player'"
            >
              🃏 Player
            </button>
            <button
              type="button"
              :class="['role-btn', { active: role === 'spectator' }]"
              @click="role = 'spectator'"
            >
              👁 Spectator
            </button>
          </div>
        </div>

        <p v-if="error" class="error">{{ error }}</p>

        <button type="submit" class="submit-btn">
          <span v-if="tab === 'create'">Create Room</span>
          <span v-else>Join Room</span>
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const tab = ref('create')
const name = ref('')
const roomCode = ref('')
const role = ref('player')
const error = ref('')

function submit () {
  error.value = ''
  const trimmedName = name.value.trim()
  if (!trimmedName) {
    error.value = 'Please enter your name.'
    return
  }
  sessionStorage.setItem('pp_name', trimmedName)
  if (tab.value === 'create') {
    sessionStorage.setItem('pp_action', 'create')
    router.push('/room/new')
  } else {
    const code = roomCode.value.trim().toUpperCase()
    if (!code) {
      error.value = 'Please enter a room code.'
      return
    }
    sessionStorage.setItem('pp_action', 'join')
    sessionStorage.setItem('pp_role', role.value)
    router.push(`/room/${code}`)
  }
}
</script>

<style scoped>
.home {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: radial-gradient(ellipse at center, #1a4731 0%, #0a1f12 100%);
}

.home-card {
  background: rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 20px;
  padding: 2.5rem 2rem;
  width: 100%;
  max-width: 420px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.5);
}

.logo {
  text-align: center;
  margin-bottom: 2rem;
}

.logo-icon {
  font-size: 3rem;
  display: block;
  margin-bottom: 0.5rem;
}

h1 {
  font-size: 2rem;
  font-weight: 700;
  color: var(--gold-light);
  letter-spacing: -0.5px;
}

.tagline {
  color: rgba(255,255,255,0.6);
  font-size: 0.9rem;
  margin-top: 0.25rem;
}

.tabs {
  display: flex;
  background: rgba(0,0,0,0.3);
  border-radius: var(--radius);
  padding: 4px;
  margin-bottom: 1.5rem;
}

.tab {
  flex: 1;
  padding: 0.6rem;
  border-radius: 8px;
  background: transparent;
  color: rgba(255,255,255,0.6);
  font-weight: 500;
  transition: all 0.2s;
}

.tab.active {
  background: var(--green-felt);
  color: #fff;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.field label {
  font-size: 0.85rem;
  color: rgba(255,255,255,0.7);
  font-weight: 500;
}

.field input {
  padding: 0.75rem 1rem;
  border-radius: var(--radius);
  border: 1px solid rgba(255,255,255,0.15);
  background: rgba(0,0,0,0.35);
  color: #fff;
  outline: none;
  transition: border-color 0.2s;
}

.field input:focus {
  border-color: var(--green-light);
}

.field input::placeholder {
  color: rgba(255,255,255,0.3);
}

.role-select {
  display: flex;
  gap: 0.5rem;
}

.role-btn {
  flex: 1;
  padding: 0.6rem;
  border-radius: var(--radius);
  background: rgba(0,0,0,0.3);
  color: rgba(255,255,255,0.6);
  border: 1px solid rgba(255,255,255,0.1);
  font-weight: 500;
  transition: all 0.2s;
}

.role-btn.active {
  background: var(--green-felt);
  color: #fff;
  border-color: var(--green-light);
}

.error {
  color: #ff6b6b;
  font-size: 0.9rem;
  background: rgba(255,107,107,0.1);
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius);
  border: 1px solid rgba(255,107,107,0.3);
}

.submit-btn {
  padding: 0.85rem;
  border-radius: var(--radius);
  background: linear-gradient(135deg, var(--green-felt), var(--green-mid));
  color: #fff;
  font-weight: 600;
  font-size: 1rem;
  letter-spacing: 0.3px;
  transition: all 0.2s;
  box-shadow: 0 4px 15px rgba(64,145,108,0.4);
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(64,145,108,0.5);
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
