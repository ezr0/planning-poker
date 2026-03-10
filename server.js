const express = require('express')
const { createServer } = require('http')
const { Server } = require('socket.io')
const path = require('path')
const rateLimit = require('express-rate-limit')

const app = express()
const httpServer = createServer(app)

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
})

const rooms = new Map()

function generateRoomId () {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let id = ''
  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)]
  }
  return id
}

function getRoomPublicState (room) {
  return {
    id: room.id,
    revealed: room.revealed,
    hostId: room.hostId,
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      role: p.role,
      hasVoted: p.hasVoted,
      vote: room.revealed ? p.vote : (p.hasVoted ? '?' : null)
    }))
  }
}

io.on('connection', (socket) => {
  socket.on('create-room', ({ name }, callback) => {
    const roomId = generateRoomId()
    const player = {
      id: socket.id,
      name,
      role: 'host',
      vote: null,
      hasVoted: false
    }
    const room = {
      id: roomId,
      players: [player],
      revealed: false,
      hostId: socket.id
    }
    rooms.set(roomId, room)
    socket.join(roomId)
    socket.data.roomId = roomId
    callback({ success: true, roomId, playerId: socket.id })
    io.to(roomId).emit('room-update', getRoomPublicState(room))
  })

  socket.on('join-room', ({ roomId, name, role }, callback) => {
    const room = rooms.get(roomId.toUpperCase())
    if (!room) {
      callback({ success: false, error: 'Room not found. Check the room code and try again.' })
      return
    }
    const player = {
      id: socket.id,
      name,
      role: role || 'player',
      vote: null,
      hasVoted: false
    }
    room.players.push(player)
    socket.join(room.id)
    socket.data.roomId = room.id
    callback({ success: true, playerId: socket.id })
    io.to(room.id).emit('room-update', getRoomPublicState(room))
  })

  socket.on('vote', ({ vote }) => {
    const roomId = socket.data.roomId
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room || room.revealed) return
    const player = room.players.find(p => p.id === socket.id)
    if (!player || player.role === 'spectator') return
    player.vote = vote
    player.hasVoted = true
    io.to(roomId).emit('room-update', getRoomPublicState(room))
  })

  socket.on('reveal-cards', () => {
    const roomId = socket.data.roomId
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room || room.hostId !== socket.id) return
    const voters = room.players.filter(p => p.role !== 'spectator')
    if (voters.length === 0 || !voters.every(p => p.hasVoted)) return
    room.revealed = true
    io.to(roomId).emit('room-update', getRoomPublicState(room))
  })

  socket.on('reset-votes', () => {
    const roomId = socket.data.roomId
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room || room.hostId !== socket.id) return
    room.revealed = false
    room.players.forEach(p => {
      p.vote = null
      p.hasVoted = false
    })
    io.to(roomId).emit('room-update', getRoomPublicState(room))
  })

  socket.on('disconnect', () => {
    const roomId = socket.data.roomId
    if (!roomId) return
    const room = rooms.get(roomId)
    if (!room) return
    room.players = room.players.filter(p => p.id !== socket.id)
    if (room.players.length === 0) {
      rooms.delete(roomId)
      return
    }
    if (room.hostId === socket.id) {
      const nextHost = room.players.find(p => p.role !== 'spectator') || room.players[0]
      if (nextHost) {
        room.hostId = nextHost.id
        nextHost.role = 'host'
      }
    }
    io.to(roomId).emit('room-update', getRoomPublicState(room))
  })
})

if (process.env.NODE_ENV === 'production') {
  const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false
  })
  app.use(limiter)
  app.use(express.static(path.join(__dirname, 'dist')))
  app.get('/{*path}', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'))
  })
}

const PORT = process.env.PORT || 3001
httpServer.listen(PORT, () => {
  console.log(`Planning Poker server running on http://localhost:${PORT}`)
})
