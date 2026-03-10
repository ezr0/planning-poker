<template>
  <div class="room-page">
    <!-- Connection overlay -->
    <div v-if="!connected" class="overlay">
      <div class="overlay-box">
        <div v-if="connectError" class="error-state">
          <div class="error-icon">⚠️</div>
          <h2>Connection Lost</h2>
          <p>{{ connectError }}</p>
          <button class="btn-primary" @click="$router.push('/')">Back to Home</button>
        </div>
        <div v-else class="loading-state">
          <div class="spinner"></div>
          <p>Connecting…</p>
        </div>
      </div>
    </div>

    <template v-if="connected && room">
      <!-- Header -->
      <header class="room-header">
        <div class="room-info">
          <span class="room-label">Room Code</span>
          <div class="room-code-wrap">
            <span class="room-code">{{ room.id }}</span>
            <button class="copy-btn" @click="copyCode" :title="copied ? 'Copied!' : 'Copy room code'">
              {{ copied ? '✓' : '📋' }}
            </button>
          </div>
        </div>
        <div class="header-center">
          <span class="brand">🃏 Planning Poker</span>
        </div>
        <div class="header-right">
          <span class="your-name">{{ myName }}</span>
          <span v-if="myRole === 'spectator'" class="spectator-tag">👁 Spectator</span>
          <button class="leave-btn" @click="leaveRoom">Leave</button>
        </div>
      </header>

      <!-- Main area -->
      <main class="room-main">
        <!-- Table area -->
        <div class="table-container">
          <div class="poker-table">
            <!-- Top seats -->
            <div class="seats seats-top">
              <PlayerSeat
                v-for="player in topPlayers"
                :key="player.id"
                :player="player"
                :isYou="player.id === myId"
                :revealed="room.revealed"
              />
            </div>

            <!-- Table felt -->
            <div class="table-felt">
              <div class="table-content">
                <div v-if="!room.revealed" class="table-status">
                  <div v-if="allVoted" class="status-ready">
                    <div class="ready-icon">✅</div>
                    <p>Everyone has voted!</p>
                    <button
                      v-if="myRole === 'host'"
                      class="btn-reveal"
                      @click="revealCards"
                    >
                      Reveal Cards
                    </button>
                    <p v-else class="waiting-host">Waiting for host to reveal…</p>
                  </div>
                  <div v-else class="status-waiting">
                    <div class="voted-count">
                      <span class="count-num">{{ votedCount }}</span>
                      <span class="count-div">/</span>
                      <span class="count-total">{{ voterCount }}</span>
                    </div>
                    <p class="waiting-text">players voted</p>
                    <p v-if="myRole === 'spectator'" class="spectator-hint">You are spectating</p>
                    <p v-else-if="myPlayer && myPlayer.hasVoted" class="voted-hint">✓ You voted</p>
                    <p v-else class="pick-hint">Pick a card below</p>
                  </div>
                </div>
                <div v-else class="table-revealed">
                  <VoteSummary :players="room.players" />
                  <button
                    v-if="myRole === 'host'"
                    class="btn-reset"
                    @click="resetVotes"
                  >
                    🔄 New Round
                  </button>
                </div>
              </div>
            </div>

            <!-- Bottom seats -->
            <div class="seats seats-bottom">
              <PlayerSeat
                v-for="player in bottomPlayers"
                :key="player.id"
                :player="player"
                :isYou="player.id === myId"
                :revealed="room.revealed"
              />
            </div>
          </div>

          <!-- Side seats (only shown with 5+ players) -->
          <div v-if="leftPlayers.length" class="seats seats-left">
            <PlayerSeat
              v-for="player in leftPlayers"
              :key="player.id"
              :player="player"
              :isYou="player.id === myId"
              :revealed="room.revealed"
            />
          </div>
          <div v-if="rightPlayers.length" class="seats seats-right">
            <PlayerSeat
              v-for="player in rightPlayers"
              :key="player.id"
              :player="player"
              :isYou="player.id === myId"
              :revealed="room.revealed"
            />
          </div>        </div>

        <!-- Card hand (only for players) -->
        <div v-if="myRole !== 'spectator'" class="card-hand">
          <p class="hand-label">
            <span v-if="room.revealed">🔍 Cards revealed</span>
            <span v-else-if="myPlayer && myPlayer.hasVoted">
              Your vote: <strong>{{ myCurrentVote }}</strong> — pick another to change
            </span>
            <span v-else>Select your estimate</span>
          </p>
          <div class="cards">
            <PokerCard
              v-for="card in FIBONACCI_CARDS"
              :key="card"
              :value="card"
              :selected="myCurrentVote === card"
              :revealed="myCurrentVote === card && room.revealed"
              :faceUp="true"
              :disabled="room.revealed"
              @select="castVote"
            />
          </div>
        </div>
      </main>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { io } from 'socket.io-client'
import PlayerSeat from '../components/PlayerSeat.vue'
import PokerCard from '../components/PokerCard.vue'
import VoteSummary from '../components/VoteSummary.vue'

const FIBONACCI_CARDS = [1, 2, 3, 5, 8, 13, 21, 34, 55, '?']

const route = useRoute()
const router = useRouter()

const connected = ref(false)
const connectError = ref('')
const room = ref(null)
const myId = ref('')
const myName = ref(sessionStorage.getItem('pp_name') || '')
const myRole = ref('player')
const myCurrentVote = ref(null)
const copied = ref(false)

let socket = null

const myPlayer = computed(() => room.value?.players.find(p => p.id === myId.value))

const voters = computed(() => room.value?.players.filter(p => p.role !== 'spectator') ?? [])
const votedCount = computed(() => voters.value.filter(p => p.hasVoted).length)
const voterCount = computed(() => voters.value.length)
const allVoted = computed(() => voterCount.value > 0 && votedCount.value === voterCount.value)

// Split players across table edges
const allPlayers = computed(() => room.value?.players ?? [])

const topPlayers = computed(() => {
  const players = allPlayers.value
  const half = Math.ceil(players.length / 2)
  return players.slice(0, half)
})

const bottomPlayers = computed(() => {
  const players = allPlayers.value
  const half = Math.ceil(players.length / 2)
  return players.slice(half)
})

const leftPlayers = computed(() => [])
const rightPlayers = computed(() => [])

function castVote (value) {
  if (!socket || room.value?.revealed) return
  myCurrentVote.value = value
  socket.emit('vote', { vote: String(value) })
}

function revealCards () {
  socket?.emit('reveal-cards')
}

function resetVotes () {
  myCurrentVote.value = null
  socket?.emit('reset-votes')
}

async function copyCode () {
  try {
    await navigator.clipboard.writeText(room.value.id)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    // ignore
  }
}

function leaveRoom () {
  socket?.disconnect()
  router.push('/')
}

onMounted(() => {
  const routeRoomId = route.params.roomId
  const name = sessionStorage.getItem('pp_name')
  const action = sessionStorage.getItem('pp_action')
  const role = sessionStorage.getItem('pp_role') || 'player'

  if (!name) {
    router.push('/')
    return
  }

  socket = io()

  socket.on('connect', () => {
    myId.value = socket.id

    if (action === 'create' || routeRoomId === 'new') {
      sessionStorage.removeItem('pp_action')
      myRole.value = 'host'
      socket.emit('create-room', { name }, (res) => {
        if (res.success) {
          // Replace URL with actual room ID without re-mounting component
          router.replace(`/room/${res.roomId}`)
          connected.value = true
        } else {
          connectError.value = res.error || 'Failed to create room.'
        }
      })
    } else {
      sessionStorage.removeItem('pp_action')
      myRole.value = role
      socket.emit('join-room', { roomId: routeRoomId, name, role }, (res) => {
        if (res.success) {
          myId.value = res.playerId
          connected.value = true
        } else {
          connectError.value = res.error || 'Failed to join room.'
        }
      })
    }
  })

  socket.on('room-update', (updatedRoom) => {
    room.value = updatedRoom
    const me = updatedRoom.players.find(p => p.id === myId.value)
    if (me) {
      myRole.value = me.role
      if (!updatedRoom.revealed && !me.hasVoted) {
        myCurrentVote.value = null
      }
    }
  })

  socket.on('connect_error', () => {
    connectError.value = 'Cannot connect to server. Please make sure the server is running.'
  })

  socket.on('disconnect', () => {
    if (!connectError.value) {
      connectError.value = 'Disconnected from server.'
    }
    connected.value = false
  })
})

onUnmounted(() => {
  socket?.disconnect()
})
</script>

<style scoped>
.room-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: radial-gradient(ellipse at center, #1a4731 0%, #0a1f12 100%);
}

/* Overlay */
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.overlay-box {
  background: rgba(20,40,28,0.95);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 16px;
  padding: 2rem;
  text-align: center;
  min-width: 260px;
}

.error-icon { font-size: 3rem; margin-bottom: 0.5rem; }

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255,255,255,0.1);
  border-top-color: var(--green-light);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin { to { transform: rotate(360deg); } }

.error-state h2 { color: #ff6b6b; margin-bottom: 0.5rem; }
.error-state p { color: rgba(255,255,255,0.7); margin-bottom: 1rem; }

/* Header */
.room-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1.5rem;
  background: rgba(0,0,0,0.4);
  border-bottom: 1px solid rgba(255,255,255,0.08);
  gap: 1rem;
  flex-wrap: wrap;
}

.room-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.room-label {
  font-size: 0.7rem;
  color: rgba(255,255,255,0.5);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.room-code-wrap {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.room-code {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--gold-light);
  letter-spacing: 2px;
  font-family: monospace;
}

.copy-btn {
  background: rgba(255,255,255,0.1);
  border-radius: 5px;
  padding: 2px 6px;
  font-size: 0.85rem;
  color: rgba(255,255,255,0.7);
  transition: background 0.2s;
}

.copy-btn:hover { background: rgba(255,255,255,0.2); }

.header-center .brand {
  font-size: 1.1rem;
  font-weight: 600;
  color: rgba(255,255,255,0.9);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.your-name {
  font-weight: 600;
  color: rgba(255,255,255,0.9);
}

.spectator-tag {
  background: rgba(255,255,255,0.1);
  color: rgba(255,255,255,0.6);
  padding: 2px 8px;
  border-radius: 99px;
  font-size: 0.8rem;
}

.leave-btn {
  background: rgba(255,100,100,0.2);
  color: #ff6b6b;
  border: 1px solid rgba(255,100,100,0.3);
  border-radius: 8px;
  padding: 0.3rem 0.75rem;
  font-size: 0.85rem;
  font-weight: 500;
  transition: all 0.2s;
}

.leave-btn:hover { background: rgba(255,100,100,0.35); }

/* Main */
.room-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 1rem;
  gap: 1rem;
  align-items: center;
}

/* Table container */
.table-container {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: 860px;
}

.poker-table {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
}

.table-felt {
  width: 100%;
  max-width: 620px;
  min-height: 180px;
  background: radial-gradient(ellipse at center, #2d6a4f 0%, #1a4731 100%);
  border-radius: 80px;
  border: 8px solid #1a3a28;
  box-shadow:
    inset 0 4px 20px rgba(0,0,0,0.5),
    0 8px 30px rgba(0,0,0,0.5),
    0 0 0 4px rgba(0,0,0,0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
}

.table-content {
  width: 100%;
  text-align: center;
}

.seats {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  justify-content: center;
}

.seats-left, .seats-right {
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.seats-left { left: 0; }
.seats-right { right: 0; }

/* Table status */
.table-status {
  color: rgba(255,255,255,0.9);
}

.status-ready .ready-icon { font-size: 2rem; margin-bottom: 0.5rem; }
.status-ready p { color: rgba(255,255,255,0.8); margin-bottom: 0.75rem; font-size: 0.95rem; }

.voted-count {
  font-size: 3rem;
  font-weight: 800;
  line-height: 1;
  color: #fff;
  margin-bottom: 0.25rem;
}

.count-num { color: var(--gold-light); }
.count-div { color: rgba(255,255,255,0.4); font-size: 2rem; margin: 0 0.1rem; }
.count-total { color: rgba(255,255,255,0.7); }

.waiting-text { color: rgba(255,255,255,0.7); font-size: 0.85rem; margin-bottom: 0.5rem; }
.spectator-hint, .voted-hint, .pick-hint, .waiting-host {
  font-size: 0.8rem;
  color: rgba(255,255,255,0.55);
}
.voted-hint { color: var(--green-light); }

.table-revealed {
  width: 100%;
}

/* Buttons */
.btn-primary, .btn-reveal, .btn-reset {
  padding: 0.6rem 1.5rem;
  border-radius: 10px;
  font-weight: 600;
  transition: all 0.2s;
}

.btn-primary {
  background: var(--green-felt);
  color: #fff;
}

.btn-reveal {
  background: linear-gradient(135deg, var(--gold), #e07b3b);
  color: #fff;
  font-size: 1rem;
  padding: 0.65rem 1.75rem;
  box-shadow: 0 4px 15px rgba(244,162,97,0.4);
}

.btn-reveal:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(244,162,97,0.5);
}

.btn-reset {
  background: rgba(255,255,255,0.1);
  color: rgba(255,255,255,0.8);
  border: 1px solid rgba(255,255,255,0.2);
  margin-top: 0.75rem;
  width: 100%;
}

.btn-reset:hover { background: rgba(255,255,255,0.18); }

/* Card hand */
.card-hand {
  width: 100%;
  max-width: 860px;
  background: rgba(0,0,0,0.25);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 16px;
  padding: 1rem 1.25rem;
}

.hand-label {
  font-size: 0.85rem;
  color: rgba(255,255,255,0.6);
  margin-bottom: 0.75rem;
  text-align: center;
}

.hand-label strong { color: var(--gold-light); }

.cards {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
  justify-content: center;
}
</style>
