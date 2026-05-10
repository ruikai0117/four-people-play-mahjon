<template>
  <div class="room-container">
    <!-- 房间信息 -->
    <div class="room-header fade-in">
      <h2 class="room-title">房间号：{{ roomCode }}</h2>
      <p class="room-status">{{ statusText }}</p>
    </div>

    <!-- 玩家列表 -->
    <div class="players-section">
      <!-- 座位1 -->
      <div class="seat seat-top">
        <div v-if="players[0]" class="player-info">
          <div class="player-avatar-wrapper">
            <img :src="players[0].avatar" class="player-avatar" />
            <div v-if="players[0].ready" class="ready-badge">准备</div>
          </div>
          <span class="player-name">{{ players[0].name }}</span>
        </div>
        <div v-else class="empty-seat">
          <span class="seat-icon">👤</span>
          <span class="seat-text">等待加入</span>
        </div>
      </div>

      <!-- 座位2 -->
      <div class="seat seat-left">
        <div v-if="players[1]" class="player-info">
          <div class="player-avatar-wrapper">
            <img :src="players[1].avatar" class="player-avatar" />
            <div v-if="players[1].ready" class="ready-badge">准备</div>
          </div>
          <span class="player-name">{{ players[1].name }}</span>
        </div>
        <div v-else class="empty-seat">
          <span class="seat-icon">👤</span>
          <span class="seat-text">等待加入</span>
        </div>
      </div>

      <!-- 座位3 -->
      <div class="seat seat-right">
        <div v-if="players[2]" class="player-info">
          <div class="player-avatar-wrapper">
            <img :src="players[2].avatar" class="player-avatar" />
            <div v-if="players[2].ready" class="ready-badge">准备</div>
          </div>
          <span class="player-name">{{ players[2].name }}</span>
        </div>
        <div v-else class="empty-seat">
          <span class="seat-icon">👤</span>
          <span class="seat-text">等待加入</span>
        </div>
      </div>

      <!-- 座位4（自己） -->
      <div class="seat seat-bottom">
        <div v-if="players[3]" class="player-info">
          <div class="player-avatar-wrapper">
            <img :src="players[3].avatar" class="player-avatar" />
            <div v-if="players[3].ready" class="ready-badge">准备</div>
          </div>
          <span class="player-name">{{ players[3].name }}</span>
        </div>
        <div v-else class="empty-seat">
          <span class="seat-icon">👤</span>
          <span class="seat-text">等待加入</span>
        </div>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="action-section fade-in">
      <button 
        v-if="!allReady" 
        class="btn action-btn" 
        @click="toggleReady"
      >
        {{ isReady ? '取消准备' : '准备' }}
      </button>
      <button 
        v-if="allReady && isHost" 
        class="btn action-btn" 
        @click="startGame"
      >
        开始游戏
      </button>
      <button class="btn btn-secondary action-btn" @click="shareRoom">
        邀请好友
      </button>
    </div>

    <!-- 聊天区域 -->
    <div class="chat-section">
      <div class="chat-messages" ref="chatMessagesRef">
        <div 
          v-for="msg in messages" 
          :key="msg.id" 
          class="message"
        >
          <span class="message-sender">{{ msg.sender }}：</span>
          <span class="message-content">{{ msg.content }}</span>
        </div>
      </div>
      <div class="chat-input-area">
        <input 
          v-model="chatMessage" 
          class="chat-input" 
          placeholder="发送消息..."
          @keyup.enter="sendMessage"
        />
        <button class="send-btn" @click="sendMessage">发送</button>
      </div>
    </div>

    <!-- 分享弹窗 -->
    <div v-if="showShareModal" class="modal" @click.self="showShareModal = false">
      <div class="modal-content">
        <h3 class="modal-title">邀请好友</h3>
        <div class="share-code">
          <span class="code-label">房间号</span>
          <span class="code-value">{{ roomCode }}</span>
        </div>
        <p class="share-hint">将房间号发送给好友，即可一起游戏</p>
        <button class="btn modal-btn" @click="copyCode">复制房间号</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import websocket from '../utils/websocket'

const router = useRouter()
const route = useRoute()

const roomCode = ref('')
const mode = ref('create')
const players = ref([null, null, null, null])
const isReady = ref(false)
const isHost = ref(false)
const allReady = ref(false)
const statusText = ref('等待玩家加入...')
const messages = ref([])
const chatMessage = ref('')
const chatMessagesRef = ref(null)
const showShareModal = ref(false)

const userInfo = ref(null)

onMounted(() => {
  // 获取用户信息
  const saved = localStorage.getItem('doudizhu_user')
  if (saved) {
    userInfo.value = JSON.parse(saved)
  } else {
    router.push('/')
    return
  }

  // 获取路由参数
  mode.value = route.query.mode || 'create'
  roomCode.value = route.query.code || ''

  // 连接WebSocket
  connectWebSocket()
})

onUnmounted(() => {
  websocket.off('player_joined', handlePlayerJoined)
  websocket.off('player_left', handlePlayerLeft)
  websocket.off('player_ready', handlePlayerReady)
  websocket.off('game_start', handleGameStart)
  websocket.off('chat_message', handleChatMessage)
  websocket.off('room_state', handleRoomState)
  websocket.off('room_created', handleRoomCreated)
  websocket.off('error', handleError)
})

async function connectWebSocket() {
  try {
    const wsUrl = `ws://${window.location.hostname}:3001`
    await websocket.connect(wsUrl)
    
    // 注册消息处理
    websocket.on('player_joined', handlePlayerJoined)
    websocket.on('player_left', handlePlayerLeft)
    websocket.on('player_ready', handlePlayerReady)
    websocket.on('game_start', handleGameStart)
    websocket.on('chat_message', handleChatMessage)
    websocket.on('room_state', handleRoomState)
    websocket.on('room_created', handleRoomCreated)
    websocket.on('error', handleError)

    const player = {
      id: userInfo.value.id,
      name: userInfo.value.nickname,
      avatar: userInfo.value.avatar
    }

    if (mode.value === 'create') {
      // 创建房间（由服务器生成房间号）
      websocket.send('create_room', { player })
    } else {
      // 加入房间
      websocket.send('join_room', { roomCode: roomCode.value, player })
    }
  } catch (error) {
    console.error('WebSocket连接失败:', error)
    // 使用模拟模式
    setupMockMode()
  }
}

function setupMockMode() {
  // 模拟模式，用于测试
  addMessage('系统', '已进入离线模式')
  
  // 模拟添加自己到座位
  players.value[3] = {
    id: userInfo.value.id,
    name: userInfo.value.nickname,
    avatar: userInfo.value.avatar,
    ready: false
  }
}

function handlePlayerJoined(payload) {
  const { player, seatIndex } = payload
  players.value[seatIndex] = player
  addMessage('系统', `${player.name} 加入了房间`)
}

function handlePlayerLeft(payload) {
  const { playerId } = payload
  const idx = players.value.findIndex(p => p && p.id === playerId)
  if (idx !== -1) {
    addMessage('系统', `${players.value[idx].name} 离开了房间`)
    players.value[idx] = null
  }
}

function handleRoomState(payload) {
  const { players: serverPlayers } = payload
  for (let i = 0; i < 4; i++) {
    if (serverPlayers[i]) {
      players.value[i] = serverPlayers[i]
    }
  }
}

function handleRoomCreated(payload) {
  roomCode.value = payload.roomCode
  isHost.value = true
  addMessage('系统', `房间已创建，房间号：${payload.roomCode}`)
}

function handleError(payload) {
  alert(payload.message)
  router.push('/')
}

function handlePlayerReady(payload) {
  const { playerId, ready } = payload
  const playerIndex = players.value.findIndex(p => p && p.id === playerId)
  if (playerIndex !== -1) {
    players.value[playerIndex].ready = ready
  }
  checkAllReady()
}

function handleGameStart() {
  router.push({
    path: '/game',
    query: { roomCode: roomCode.value }
  })
}

function handleChatMessage(payload) {
  const { sender, content } = payload
  addMessage(sender, content)
}

function toggleReady() {
  isReady.value = !isReady.value
  
  if (players.value[3]) {
    players.value[3].ready = isReady.value
  }
  
  websocket.send('player_ready', {
    roomCode: roomCode.value,
    playerId: userInfo.value.id,
    ready: isReady.value
  })
  
  checkAllReady()
  addMessage('系统', isReady.value ? '你已准备' : '你取消了准备')
}

function checkAllReady() {
  const activePlayers = players.value.filter(p => p !== null)
  allReady.value = activePlayers.length === 4 && activePlayers.every(p => p.ready)
  
  statusText.value = allReady.value 
    ? '所有人已准备，可以开始游戏！' 
    : `等待玩家加入... (${activePlayers.length}/4)`
}

function startGame() {
  if (!allReady.value) {
    alert('还有玩家未准备')
    return
  }
  
  if (!isHost.value) {
    alert('只有房主可以开始游戏')
    return
  }
  
  websocket.send('start_game', { roomCode: roomCode.value })
}

function shareRoom() {
  showShareModal.value = true
}

function copyCode() {
  navigator.clipboard.writeText(roomCode.value)
    .then(() => {
      alert('房间号已复制')
      showShareModal.value = false
    })
    .catch(() => {
      alert('复制失败，请手动复制：' + roomCode.value)
    })
}

function addMessage(sender, content) {
  messages.value.push({
    id: Date.now(),
    sender,
    content
  })
  
  nextTick(() => {
    if (chatMessagesRef.value) {
      chatMessagesRef.value.scrollTop = chatMessagesRef.value.scrollHeight
    }
  })
}

function sendMessage() {
  if (!chatMessage.value.trim()) return
  
  const msg = chatMessage.value.trim()
  
  addMessage(userInfo.value.nickname, msg)
  
  websocket.send('chat_message', {
    roomCode: roomCode.value,
    sender: userInfo.value.nickname,
    content: msg
  })
  
  chatMessage.value = ''
}
</script>

<style scoped>
.room-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 20px;
  background: linear-gradient(135deg, #1a6b3c 0%, #0d4f2b 100%);
}

.room-header {
  text-align: center;
  margin-bottom: 30px;
}

.room-title {
  font-size: 28px;
  font-weight: bold;
  color: #ffd700;
}

.room-status {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 8px;
}

/* 玩家区域 */
.players-section {
  position: relative;
  width: 100%;
  height: 300px;
  margin-bottom: 30px;
}

.seat {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.seat-top {
  top: 0;
  left: 50%;
  transform: translateX(-50%);
}

.seat-left {
  left: 20px;
  top: 50%;
  transform: translateY(-50%);
}

.seat-right {
  right: 20px;
  top: 50%;
  transform: translateY(-50%);
}

.seat-bottom {
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
}

.player-info {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.player-avatar-wrapper {
  position: relative;
  width: 60px;
  height: 60px;
}

.player-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 2px solid #ffd700;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
}

.ready-badge {
  position: absolute;
  top: -5px;
  right: -10px;
  background: #4caf50;
  color: #ffffff;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.player-name {
  font-size: 14px;
  color: #ffffff;
  margin-top: 8px;
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.empty-seat {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.seat-icon {
  font-size: 40px;
  opacity: 0.5;
}

.seat-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
  margin-top: 8px;
}

/* 操作按钮 */
.action-section {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
}

.action-btn {
  flex: 1;
}

/* 聊天区域 */
.chat-section {
  width: 100%;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 15px;
  padding: 15px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 15px;
  max-height: 150px;
}

.message {
  margin-bottom: 8px;
  font-size: 14px;
}

.message-sender {
  color: #ffd700;
  font-weight: bold;
}

.message-content {
  color: #ffffff;
}

.chat-input-area {
  display: flex;
  gap: 10px;
}

.chat-input {
  flex: 1;
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 20px;
  padding: 10px 15px;
  color: #ffffff;
  font-size: 14px;
}

.chat-input::placeholder {
  color: rgba(255, 255, 255, 0.5);
}

.send-btn {
  background: linear-gradient(180deg, #ff9500, #ff6b00);
  color: #ffffff;
  border: none;
  border-radius: 20px;
  padding: 10px 20px;
  font-size: 14px;
  cursor: pointer;
}

/* 分享弹窗 */
.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(5px);
}

.modal-content {
  background: linear-gradient(180deg, #2a7a4a, #1a5a3a);
  border-radius: 20px;
  padding: 30px;
  width: 80%;
  max-width: 350px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.2);
  text-align: center;
}

.modal-title {
  font-size: 24px;
  font-weight: bold;
  color: #ffd700;
  margin-bottom: 25px;
}

.share-code {
  background: rgba(0, 0, 0, 0.3);
  border-radius: 15px;
  padding: 20px;
  margin-bottom: 20px;
}

.code-label {
  display: block;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 10px;
}

.code-value {
  display: block;
  font-size: 36px;
  font-weight: bold;
  color: #ffd700;
  letter-spacing: 8px;
}

.share-hint {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 25px;
}

.modal-btn {
  width: 100%;
}
</style>