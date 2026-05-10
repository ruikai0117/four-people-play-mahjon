import express from 'express'
import { WebSocketServer } from 'ws'
import http from 'http'
import cors from 'cors'

const app = express()
app.use(cors())

const server = http.createServer(app)
const wss = new WebSocketServer({ server })

// 房间管理
const rooms = new Map()

// 房间超时时间（30分钟）
const ROOM_TIMEOUT = 30 * 60 * 1000

// 定期清理过期房间
setInterval(() => {
  const now = Date.now()
  for (const [roomCode, room] of rooms.entries()) {
    if (now - room.lastActive > ROOM_TIMEOUT) {
      console.log(`房间 ${roomCode} 超时，自动清理`)
      rooms.delete(roomCode)
    }
  }
}, 60 * 1000)

/**
 * 生成不重复的6位房间号
 */
function generateRoomCode() {
  let code
  do {
    code = Math.floor(100000 + Math.random() * 900000).toString()
  } while (rooms.has(code))
  return code
}

// WebSocket连接处理
wss.on('connection', (ws) => {
  console.log('新的WebSocket连接')

  let currentRoom = null
  let currentPlayer = null

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString())
      handleMessage(ws, message)
    } catch (error) {
      console.error('解析消息失败:', error)
    }
  })

  ws.on('close', () => {
    console.log('WebSocket连接关闭')
    if (currentRoom && currentPlayer) {
      handlePlayerLeave(currentRoom, currentPlayer)
    }
  })

  function handleMessage(ws, message) {
    const { type, payload } = message

    switch (type) {
      case 'create_room':
        handleCreateRoom(ws, payload)
        break
      case 'join_room':
        handleJoinRoom(ws, payload)
        break
      case 'player_ready':
        handlePlayerReady(payload)
        break
      case 'start_game':
        handleStartGame(payload)
        break
      case 'game_deal':
        handleGameDeal(payload)
        break
      case 'bid_decision':
        handleBidDecision(payload)
        break
      case 'card_played':
        handleCardPlayed(payload)
        break
      case 'game_over':
        handleGameOver(payload)
        break
      case 'chat_message':
        handleChatMessage(payload)
        break
      default:
        console.log('未知消息类型:', type)
    }
  }

  function handleCreateRoom(ws, payload) {
    const { player } = payload
    const roomCode = generateRoomCode()

    rooms.set(roomCode, {
      players: [player, null, null, null],
      wsConnections: [ws, null, null, null],
      gameState: 'waiting',
      dealData: null,
      lastActive: Date.now()
    })

    currentRoom = roomCode
    currentPlayer = player

    // 告诉创建者房间号和座位
    ws.send(JSON.stringify({
      type: 'room_created',
      payload: { roomCode, seatIndex: 0 }
    }))

    // 发送房间状态
    ws.send(JSON.stringify({
      type: 'room_state',
      payload: {
        players: rooms.get(roomCode).players,
        gameState: 'waiting'
      }
    }))
  }

  function handleJoinRoom(ws, payload) {
    const { roomCode, player } = payload

    if (!rooms.has(roomCode)) {
      ws.send(JSON.stringify({
        type: 'error',
        payload: { message: '房间不存在' }
      }))
      return
    }

    const room = rooms.get(roomCode)
    room.lastActive = Date.now()

    // 找一个空座位
    let seatIndex = room.players.findIndex(p => p === null)

    if (seatIndex === -1) {
      ws.send(JSON.stringify({
        type: 'error',
        payload: { message: '房间已满' }
      }))
      return
    }

    // 加入房间
    room.players[seatIndex] = player
    room.wsConnections[seatIndex] = ws

    currentRoom = roomCode
    currentPlayer = player

    // 通知房间内所有人
    broadcastToRoom(roomCode, {
      type: 'player_joined',
      payload: { player, seatIndex }
    })

    // 发送当前房间状态给新玩家
    ws.send(JSON.stringify({
      type: 'room_state',
      payload: {
        players: room.players,
        gameState: room.gameState
      }
    }))
  }

  function handlePlayerReady(payload) {
    const { roomCode, playerId, ready } = payload
    const room = rooms.get(roomCode)

    if (!room) return
    room.lastActive = Date.now()

    const playerIndex = room.players.findIndex(p => p && p.id === playerId)
    if (playerIndex !== -1) {
      room.players[playerIndex].ready = ready
    }

    broadcastToRoom(roomCode, {
      type: 'player_ready',
      payload: { playerId, ready }
    })
  }

  function handleStartGame(payload) {
    const { roomCode } = payload
    const room = rooms.get(roomCode)

    if (!room) return

    room.gameState = 'playing'
    room.lastActive = Date.now()

    broadcastToRoom(roomCode, {
      type: 'game_start',
      payload: {}
    })
  }

  function handleGameDeal(payload) {
    const { roomCode, dealData } = payload
    const room = rooms.get(roomCode)

    if (!room) return

    room.dealData = dealData
    room.lastActive = Date.now()

    // 给每个玩家发送各自的手牌（不暴露其他玩家的手牌）
    for (let i = 0; i < 4; i++) {
      if (room.wsConnections[i] && room.wsConnections[i].readyState === 1) {
        room.wsConnections[i].send(JSON.stringify({
          type: 'game_deal',
          payload: {
            myHand: dealData.players[i],
            dizhuCards: dealData.dizhuCards,
            revealedCard: dealData.revealedCard,
            revealedPlayerIndex: dealData.revealedPlayerIndex,
            playerCount: dealData.players.map(p => p.length)
          }
        }))
      }
    }
  }

  function handleBidDecision(payload) {
    const { roomCode, playerIndex, decision } = payload
    const room = rooms.get(roomCode)

    if (!room) return
    room.lastActive = Date.now()

    broadcastToRoom(roomCode, {
      type: 'bid_decision',
      payload: { playerIndex, decision }
    })
  }

  function handleCardPlayed(payload) {
    const { roomCode } = payload
    const room = rooms.get(roomCode)

    if (!room) return
    room.lastActive = Date.now()

    broadcastToRoom(roomCode, {
      type: 'card_played',
      payload: payload
    })
  }

  function handleGameOver(payload) {
    const { roomCode } = payload
    const room = rooms.get(roomCode)

    if (room) {
      room.gameState = 'waiting'
      room.dealData = null
      room.lastActive = Date.now()
    }

    broadcastToRoom(roomCode, {
      type: 'game_over',
      payload
    })
  }

  function handleChatMessage(payload) {
    const { roomCode } = payload
    const room = rooms.get(roomCode)

    if (!room) return
    room.lastActive = Date.now()

    broadcastToRoom(roomCode, {
      type: 'chat_message',
      payload
    })
  }

  function handlePlayerLeave(roomCode, player) {
    const room = rooms.get(roomCode)
    if (!room) return

    const playerIndex = room.players.findIndex(p => p && p.id === player.id)
    if (playerIndex !== -1) {
      room.players[playerIndex] = null
      room.wsConnections[playerIndex] = null
    }

    // 通知房间内其他人
    broadcastToRoom(roomCode, {
      type: 'player_left',
      payload: { playerId: player.id }
    })

    // 如果房间为空，删除房间
    if (room.players.every(p => p === null)) {
      rooms.delete(roomCode)
    }
  }

  function broadcastToRoom(roomCode, message) {
    const room = rooms.get(roomCode)
    if (!room) return

    const messageStr = JSON.stringify(message)

    room.wsConnections.forEach(ws => {
      if (ws && ws.readyState === ws.OPEN) {
        ws.send(messageStr)
      }
    })
  }
})

// API路由
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', rooms: rooms.size })
})

// 启动服务器
const PORT = process.env.PORT || 3001
server.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`)
})
