<template>
  <div class="game-container">
    <!-- 顶部信息栏 -->
    <div class="top-bar">
      <div class="room-info">
        <span class="room-code">房间 {{ roomCode }}</span>
      </div>
      <div class="game-info">
        <span class="round-info">第 {{ round }} 局</span>
        <span v-if="dizhuIndex >= 0" class="dizhu-info">
          地主：{{ players[dizhuIndex].name }}
        </span>
      </div>
    </div>

    <!-- 对手区域 -->
    <div class="opponents-area">
      <!-- 上家 -->
      <div class="opponent opponent-left">
        <div class="opponent-info">
          <div class="opponent-avatar-wrapper">
            <img :src="players[1].avatar" class="opponent-avatar" />
          </div>
          <span class="opponent-name">{{ players[1].name }}</span>
          <span class="opponent-cards">{{ players[1].cardCount }}张</span>
        </div>
        <div v-if="playedCards[1].length > 0" class="opponent-played">
          <div 
            v-for="card in playedCards[1]" 
            :key="card.id" 
            class="mini-card"
          >
            <span class="mini-card-rank">{{ card.rank }}</span>
            <span 
              class="mini-card-suit" 
              :style="{ color: (card.suit === '♥' || card.suit === '♦') ? '#ff4444' : '#000000' }"
            >
              {{ card.suit }}
            </span>
          </div>
        </div>
      </div>

      <!-- 对家 -->
      <div class="opponent opponent-top">
        <div class="opponent-info">
          <div class="opponent-avatar-wrapper">
            <img :src="players[0].avatar" class="opponent-avatar" />
          </div>
          <span class="opponent-name">{{ players[0].name }}</span>
          <span class="opponent-cards">{{ players[0].cardCount }}张</span>
        </div>
        <div v-if="playedCards[0].length > 0" class="opponent-played">
          <div 
            v-for="card in playedCards[0]" 
            :key="card.id" 
            class="mini-card"
          >
            <span class="mini-card-rank">{{ card.rank }}</span>
            <span 
              class="mini-card-suit" 
              :style="{ color: (card.suit === '♥' || card.suit === '♦') ? '#ff4444' : '#000000' }"
            >
              {{ card.suit }}
            </span>
          </div>
        </div>
      </div>

      <!-- 下家 -->
      <div class="opponent opponent-right">
        <div class="opponent-info">
          <div class="opponent-avatar-wrapper">
            <img :src="players[2].avatar" class="opponent-avatar" />
          </div>
          <span class="opponent-name">{{ players[2].name }}</span>
          <span class="opponent-cards">{{ players[2].cardCount }}张</span>
        </div>
        <div v-if="playedCards[2].length > 0" class="opponent-played">
          <div 
            v-for="card in playedCards[2]" 
            :key="card.id" 
            class="mini-card"
          >
            <span class="mini-card-rank">{{ card.rank }}</span>
            <span 
              class="mini-card-suit" 
              :style="{ color: (card.suit === '♥' || card.suit === '♦') ? '#ff4444' : '#000000' }"
            >
              {{ card.suit }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 通知弹幕 -->
    <div class="notifications">
      <div v-for="n in notifications" :key="n.id" class="notification">
        {{ n.text }}
      </div>
    </div>

    <!-- 底牌区域（地主确定后才显示） -->
    <div v-if="dizhuIndex >= 0 && dizhuCards.length > 0" class="dizhu-cards">
      <span class="dizhu-label">底牌</span>
      <div class="dizhu-card-list">
        <div 
          v-for="card in dizhuCards" 
          :key="card.id" 
          class="dizhu-card"
        >
          <span class="dizhu-card-rank">{{ card.rank }}</span>
          <span 
            class="dizhu-card-suit" 
            :style="{ color: (card.suit === '♥' || card.suit === '♦') ? '#ff4444' : '#000000' }"
          >
            {{ card.suit }}
          </span>
        </div>
      </div>
    </div>

    <!-- 自己出牌区域 -->
    <div v-if="playedCards[3].length > 0" class="my-played">
      <div 
        v-for="card in playedCards[3]" 
        :key="card.id" 
        class="played-card"
      >
        <span class="played-card-rank">{{ card.rank }}</span>
        <span 
          class="played-card-suit" 
          :style="{ color: (card.suit === '♥' || card.suit === '♦') ? '#ff4444' : '#000000' }"
        >
          {{ card.suit }}
        </span>
      </div>
    </div>

    <!-- 操作提示 -->
    <div v-if="actionHint" class="action-hint">
      <span class="hint-text">{{ actionHint }}</span>
    </div>

    <!-- 叫地主阶段 -->
    <div v-if="gamePhase === 'bid'" class="bid-section">
      <!-- 明牌展示 -->
      <div v-if="revealedCard" class="revealed-card-area">
        <span class="revealed-label">明牌</span>
        <div class="revealed-card">
          <span class="revealed-card-rank">{{ revealedCard.rank }}</span>
          <span
            class="revealed-card-suit"
            :style="{ color: (revealedCard.suit === '♥' || revealedCard.suit === '♦') ? '#ff4444' : '#000000' }"
          >{{ revealedCard.suit }}</span>
        </div>
      </div>
      <span class="bid-title">{{ actionHint }}</span>
      <div v-if="isMyTurn" class="bid-buttons">
        <button class="btn btn-secondary bid-btn" @click="passBid">不要</button>
        <button class="btn bid-btn" @click="callDizhu">要地主</button>
      </div>
    </div>

    <!-- 查分阶段提示 -->
    <div v-if="allBidPassed && gamePhase === 'bid'" class="scoring-hint">
      <span>所有人不要，进入查分阶段...</span>
    </div>

    <!-- 出牌阶段 -->
    <div v-if="gamePhase === 'play' && isMyTurn" class="play-section">
      <div class="play-buttons">
        <button 
          v-if="!mustPlay" 
          class="btn btn-secondary play-btn" 
          @click="passPlay"
        >
          不出
        </button>
        <button 
          class="btn play-btn" 
          :disabled="selectedCards.length === 0" 
          @click="playCards"
        >
          出牌
        </button>
      </div>
    </div>

    <!-- 自己的手牌 -->
    <div class="my-cards">
      <div class="cards-container">
        <div 
          v-for="(card, index) in myCards" 
          :key="card.id" 
          class="card-wrapper"
          :class="{ 
            'card-selected': card.selected, 
            'card-laizi': card.isLaiZi 
          }"
          @click="selectCard(index)"
        >
          <div class="card-face">
            <template v-if="card.isLaiZi">
              <span class="card-rank laizi-rank">万</span>
              <span class="card-suit laizi-suit">能</span>
            </template>
            <template v-else>
              <span class="card-rank">{{ card.rank }}</span>
              <span
                class="card-suit"
                :style="{ color: (card.suit === '♥' || card.suit === '♦') ? '#ff4444' : '#000000' }"
              >{{ card.suit }}</span>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- 游戏结束弹窗 -->
    <div v-if="gameOver" class="modal">
      <div class="modal-content game-over-modal">
        <h2 class="game-over-title">
          {{ winner === 'dizhu' ? '地主胜利！' : '农民胜利！' }}
        </h2>
        <div class="game-over-info">
          <span>地主：{{ players[dizhuIndex].name }}</span>
          <span>倍数：{{ multiplier }}x</span>
          <span v-if="scoreMultiplier > 1" class="score-detail">查分翻倍：{{ scoreMultiplier }}x</span>
        </div>
        <div v-if="allBidPassed" class="game-over-scores">
          <span class="scores-title">查分结果：</span>
          <span v-for="(s, i) in playerScores" :key="i">
            {{ players[i].name }}：{{ s }}分
          </span>
        </div>
        <div class="game-over-buttons">
          <button class="btn btn-secondary" @click="backToRoom">返回房间</button>
          <button class="btn" @click="playAgain">再来一局</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { deal, sortCards, getCardType, CARD_TYPE, compareCards, calculatePlayerScore, getScoreMultiplier } from '../utils/card'
import websocket from '../utils/websocket'

const router = useRouter()
const route = useRoute()

// ---- 基础状态 ----
const roomCode = ref('')
const round = ref(1)
const gamePhase = ref('waiting') // waiting | bid | play | over
const players = ref([
  { name: '玩家1', avatar: '', cardCount: 0 },
  { name: '玩家2', avatar: '', cardCount: 0 },
  { name: '玩家3', avatar: '', cardCount: 0 },
  { name: '我', avatar: '', cardCount: 0 }
])
const myCards = ref([])
const dizhuCards = ref([])
const dizhuIndex = ref(-1)
const currentPlayer = ref(0)
const isMyTurn = ref(false)
const mustPlay = ref(false)
const selectedCards = ref([])
const playedCards = ref([[], [], [], []])
const actionHint = ref('')
const multiplier = ref(1)
const winner = ref('')
const gameOver = ref(false)

// ---- 叫地主状态 ----
const revealedCard = ref(null)
const revealedPlayerIndex = ref(-1)
const currentBidder = ref(-1)
const allBidPassed = ref(false)
const playerScores = ref([0, 0, 0, 0])
const scoreMultiplier = ref(1)

// ---- 出牌回合状态 ----
const trickCards = ref(null)       // 当前回合最大的牌
const trickPlayer = ref(-1)       // 当前回合出最大牌的玩家
const trickCardType = ref(null)   // 当前回合牌型
const consecutivePasses = ref(0)  // 连续不出的次数

// ---- 通知 ----
const notifications = ref([])

const userInfo = ref(null)

onMounted(() => {
  const saved = localStorage.getItem('doudizhu_user')
  if (saved) {
    userInfo.value = JSON.parse(saved)
  }
  roomCode.value = route.query.roomCode || ''

  // 注册 WebSocket 消息处理
  websocket.on('game_deal', handleGameDeal)
  websocket.on('bid_decision', handleBidDecision)
  websocket.on('card_played', handleCardPlayed)
  websocket.on('game_over', handleGameOverWS)

  // 初始化游戏
  initGame()
})

onUnmounted(() => {
  websocket.off('game_deal', handleGameDeal)
  websocket.off('bid_decision', handleBidDecision)
  websocket.off('card_played', handleCardPlayed)
  websocket.off('game_over', handleGameOverWS)
})

// ========== 游戏初始化 ==========

function initGame() {
  // 重置所有状态
  gamePhase.value = 'waiting'
  dizhuIndex.value = -1
  currentPlayer.value = 0
  isMyTurn.value = false
  mustPlay.value = false
  selectedCards.value = []
  playedCards.value = [[], [], [], []]
  actionHint.value = '等待发牌...'
  multiplier.value = 1
  gameOver.value = false
  winner.value = ''
  revealedCard.value = null
  revealedPlayerIndex.value = -1
  allBidPassed.value = false
  playerScores.value = [0, 0, 0, 0]
  scoreMultiplier.value = 1
  trickCards.value = null
  trickPlayer.value = -1
  trickCardType.value = null
  consecutivePasses.value = 0

  // 本地发牌（同一房间内各客户端结果一致，因为同时调用 deal）
  const { players: dealtPlayers, dizhuCards: dealtDizhuCards, revealedCard: revealed, revealedPlayerIndex: revealedIdx } = deal()

  const myCardsData = sortCards(dealtPlayers[0])
  const playersData = players.value.map((p, i) => ({
    ...p,
    cardCount: dealtPlayers[i].length
  }))

  if (userInfo.value) {
    playersData[3].name = userInfo.value.nickname
    playersData[3].avatar = userInfo.value.avatar
  }

  myCards.value = myCardsData
  dizhuCards.value = dealtDizhuCards
  players.value = playersData
  revealedCard.value = revealed
  revealedPlayerIndex.value = revealedIdx

  // 进入叫地主阶段
  gamePhase.value = 'bid'
  currentBidder.value = revealedIdx
  isMyTurn.value = (revealedIdx === 3)
  actionHint.value = revealedIdx === 3
    ? '你起到了明牌，请选择是否叫地主'
    : `等待 ${playersData[revealedIdx].name} 选择...`
}

// ========== 叫地主 ==========

function callDizhu() {
  websocket.send('bid_decision', {
    roomCode: roomCode.value,
    playerIndex: 3,
    decision: 'accept'
  })
}

function passBid() {
  isMyTurn.value = false
  actionHint.value = '等待其他玩家选择...'
  websocket.send('bid_decision', {
    roomCode: roomCode.value,
    playerIndex: 3,
    decision: 'pass'
  })
}

function handleBidDecision(payload) {
  const { playerIndex, decision } = payload

  if (decision === 'accept') {
    becomeDizhu(playerIndex)
  } else {
    // 该玩家不要，轮到下一个
    nextBidder()
  }
}

function becomeDizhu(playerIndex) {
  dizhuIndex.value = playerIndex
  gamePhase.value = 'play'
  currentPlayer.value = playerIndex

  // 地主获得底牌
  if (playerIndex === 3) {
    const newCards = sortCards([...myCards.value, ...dizhuCards.value])
    myCards.value = newCards
    players.value[3].cardCount = newCards.length
  } else {
    players.value[playerIndex].cardCount += dizhuCards.value.length
  }

  if (playerIndex === 3) {
    actionHint.value = '你是地主，请出牌'
    isMyTurn.value = true
    mustPlay.value = true
  } else {
    actionHint.value = `${players.value[playerIndex].name} 是地主，等待出牌...`
    isMyTurn.value = false
  }
}

function nextBidder() {
  const next = (currentBidder.value + 1) % 4

  // 回到起牌者 = 所有人都不要
  if (next === revealedPlayerIndex.value) {
    allBidPassed.value = true
    enterScoringPhase()
    return
  }

  currentBidder.value = next

  if (next === 3) {
    isMyTurn.value = true
    actionHint.value = '请决定是否要地主'
  } else {
    isMyTurn.value = false
    actionHint.value = `等待 ${players.value[next].name} 选择...`
  }
}

function enterScoringPhase() {
  // 只能计算自己的分数，其他玩家由各自客户端计算
  const myScore = calculatePlayerScore(myCards.value)
  playerScores.value = [0, 0, 0, 0]
  playerScores.value[3] = myScore

  showNotification(`你的手牌分数：${myScore}分`)

  // 广播自己的分数给其他玩家
  websocket.send('card_played', {
    roomCode: roomCode.value,
    playerIndex: 3,
    cards: [],
    score: myScore,
    isScoreBroadcast: true
  })

  actionHint.value = '查分阶段，等待所有玩家上报分数...'

  // 延迟后根据最高分决定地主（简化：用本地计算的分数）
  setTimeout(() => {
    const maxScore = Math.max(...playerScores.value)
    const winnerIdx = playerScores.value.indexOf(maxScore)

    scoreMultiplier.value = getScoreMultiplier(maxScore)
    multiplier.value *= scoreMultiplier.value

    dizhuIndex.value = winnerIdx
    gamePhase.value = 'play'

    if (winnerIdx === 3) {
      actionHint.value = `你分数最高(${maxScore}分)，成为地主但默认判负`
      setTimeout(() => gameOverFunc(3, true), 2000)
    } else {
      actionHint.value = `${players.value[winnerIdx].name} 分数最高(${maxScore}分)，成为地主但默认判负`
      setTimeout(() => gameOverFunc(winnerIdx, true), 2000)
    }
  }, 3000)
}

// ========== 出牌 ==========

function selectCard(index) {
  const newCards = [...myCards.value]
  newCards[index].selected = !newCards[index].selected
  myCards.value = newCards
  selectedCards.value = newCards.filter(c => c.selected)
}

function playCards() {
  if (selectedCards.value.length === 0) {
    alert('请选择要出的牌')
    return
  }

  const cardType = getCardType(selectedCards.value)
  if (cardType.type === CARD_TYPE.INVALID) {
    alert('无效的牌型')
    return
  }

  // 如果当前回合已有人出牌，必须压过他
  if (trickCards.value && trickCards.value.length > 0) {
    if (!compareCards(trickCards.value, selectedCards.value)) {
      alert('出的牌必须大过当前回合')
      return
    }
  }

  // 炸弹/火箭翻倍
  if (cardType.type === CARD_TYPE.BOMB || cardType.type === CARD_TYPE.BOMB_DOUBLE || cardType.type === CARD_TYPE.ROCKET) {
    multiplier.value *= 2
    showNotification(cardType.type === CARD_TYPE.ROCKET ? '火箭！倍数翻倍！' : '炸弹！倍数翻倍！')
  }

  // 保存出的牌，更新手牌
  const played = [...selectedCards.value]
  const remainingCards = myCards.value.filter(c => !c.selected)
  players.value[3].cardCount = remainingCards.length

  myCards.value = sortCards(remainingCards)
  playedCards.value[3] = played
  selectedCards.value = []
  isMyTurn.value = false
  actionHint.value = ''

  // 通知其他玩家
  websocket.send('card_played', {
    roomCode: roomCode.value,
    playerIndex: 3,
    cards: played
  })

  // 检查是否出完
  if (remainingCards.length === 0) {
    gameOverFunc(3)
    return
  }

  // 更新本地回合状态
  trickCards.value = played
  trickPlayer.value = 3
  trickCardType.value = cardType
  consecutivePasses.value = 0

  // 轮到下一位
  nextTurn()
}

function passPlay() {
  playedCards.value[3] = []
  isMyTurn.value = false
  actionHint.value = '不出'

  websocket.send('card_played', {
    roomCode: roomCode.value,
    playerIndex: 3,
    cards: []
  })

  handlePass()
}

function handlePass() {
  consecutivePasses.value++

  // 3人不出 = 回合结束，最后出牌的人领出
  if (consecutivePasses.value >= 3) {
    showNotification(`${players.value[trickPlayer.value].name} 获得领出权`)
    trickCards.value = null
    trickCardType.value = null
    consecutivePasses.value = 0
    clearPlayedCards()

    currentPlayer.value = trickPlayer.value
    if (trickPlayer.value === 3) {
      isMyTurn.value = true
      mustPlay.value = true
      actionHint.value = '轮到你领出'
    } else {
      actionHint.value = `等待 ${players.value[trickPlayer.value].name} 出牌...`
    }
    return
  }

  nextTurn()
}

function nextTurn() {
  const next = (currentPlayer.value + 1) % 4
  currentPlayer.value = next

  if (next === 3) {
    isMyTurn.value = true
    mustPlay.value = false
    actionHint.value = trickCards.value ? '请出牌（必须大过当前回合）或不出' : '请出牌'
  } else {
    isMyTurn.value = false
    actionHint.value = `等待 ${players.value[next].name} 出牌...`
  }
}

function clearPlayedCards() {
  playedCards.value = [[], [], [], []]
}

// ========== WebSocket 消息处理 ==========

function handleGameDeal(payload) {
  // 从服务器接收发牌数据（多人同步）
  const { myHand, dizhuCards: dzCards, revealedCard: revealed, revealedPlayerIndex: revealedIdx, playerCount } = payload

  myCards.value = sortCards(myHand)
  dizhuCards.value = dzCards
  revealedCard.value = revealed
  revealedPlayerIndex.value = revealedIdx

  for (let i = 0; i < 4; i++) {
    players.value[i].cardCount = playerCount[i]
  }

  gamePhase.value = 'bid'
  currentBidder.value = revealedIdx
  isMyTurn.value = (revealedIdx === 3)
  actionHint.value = revealedIdx === 3
    ? '你起到了明牌，请选择是否叫地主'
    : `等待 ${players.value[revealedIdx].name} 选择...`
}

function handleCardPlayed(payload) {
  const { playerIndex, cards, score, isScoreBroadcast } = payload

  // 查分阶段的分数广播
  if (isScoreBroadcast && typeof score === 'number') {
    playerScores.value[playerIndex] = score
    return
  }

  // 跳过自己的出牌（本地已处理）
  if (playerIndex === 3) return

  if (cards.length === 0) {
    // 不出
    playedCards.value[playerIndex] = []
    handlePass()
  } else {
    // 出牌
    const newPlayedCards = [...playedCards.value]
    newPlayedCards[playerIndex] = cards
    playedCards.value = newPlayedCards

    players.value[playerIndex].cardCount -= cards.length

    // 更新回合状态
    trickCards.value = cards
    trickPlayer.value = playerIndex
    trickCardType.value = getCardType(cards)
    consecutivePasses.value = 0

    // 炸弹/火箭翻倍
    if (trickCardType.value.type === CARD_TYPE.BOMB || trickCardType.value.type === CARD_TYPE.BOMB_DOUBLE || trickCardType.value.type === CARD_TYPE.ROCKET) {
      multiplier.value *= 2
      showNotification(trickCardType.value.type === CARD_TYPE.ROCKET ? '火箭！倍数翻倍！' : '炸弹！倍数翻倍！')
    }

    // 检查是否出完
    if (players.value[playerIndex].cardCount <= 0) {
      gameOverFunc(playerIndex)
      return
    }

    nextTurn()
  }
}

function handleGameOverWS(payload) {
  const { winnerIndex } = payload
  gameOverFunc(winnerIndex)
}

// ========== 游戏结束 ==========

function gameOverFunc(winnerIndex, scoringLoss = false) {
  const isDizhuWin = scoringLoss ? false : (winnerIndex === dizhuIndex.value)

  gameOver.value = true
  gamePhase.value = 'over'
  winner.value = isDizhuWin ? 'dizhu' : 'farmer'
  actionHint.value = isDizhuWin ? '地主胜利！' : '农民胜利！'

  websocket.send('game_over', {
    roomCode: roomCode.value,
    winnerIndex
  })
}

// ========== 通知系统 ==========

function showNotification(text) {
  const id = Date.now()
  notifications.value.push({ id, text })
  setTimeout(() => {
    notifications.value = notifications.value.filter(n => n.id !== id)
  }, 3000)
}

function backToRoom() {
  router.push({
    path: '/room',
    query: { mode: 'join', code: roomCode.value }
  })
}

function playAgain() {
  round.value++
  initGame()
}
</script>

<style scoped>
.game-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #1a6b3c 0%, #0d4f2b 100%);
}

/* 顶部信息栏 */
.top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background: rgba(0, 0, 0, 0.3);
}

.room-code {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

.game-info {
  display: flex;
  gap: 15px;
  align-items: center;
}

.round-info, .dizhu-info {
  font-size: 14px;
  color: #ffd700;
}

/* 对手区域 */
.opponents-area {
  flex: 1;
  position: relative;
  padding: 15px;
}

.opponent {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.opponent-left {
  left: 15px;
  top: 50%;
  transform: translateY(-50%);
}

.opponent-top {
  top: 15px;
  left: 50%;
  transform: translateX(-50%);
}

.opponent-right {
  right: 15px;
  top: 50%;
  transform: translateY(-50%);
}

.opponent-info {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.opponent-avatar-wrapper {
  width: 50px;
  height: 50px;
}

.opponent-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 2px solid #ffd700;
}

.opponent-name {
  font-size: 12px;
  color: #ffffff;
  margin-top: 6px;
  max-width: 70px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.opponent-cards {
  font-size: 11px;
  color: #ffd700;
  margin-top: 4px;
}

.opponent-played {
  display: flex;
  gap: 3px;
  margin-top: 8px;
}

.mini-card {
  width: 25px;
  height: 35px;
  background: #ffffff;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.mini-card-rank {
  font-size: 10px;
  font-weight: bold;
  color: #000000;
}

.mini-card-suit {
  font-size: 9px;
}

/* 底牌区域 */
.dizhu-cards {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 8px 0;
}

.dizhu-label {
  font-size: 14px;
  color: #ffd700;
}

.dizhu-card-list {
  display: flex;
  gap: 5px;
}

.dizhu-card {
  width: 35px;
  height: 50px;
  background: #ffffff;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.dizhu-card-rank {
  font-size: 12px;
  font-weight: bold;
  color: #000000;
}

.dizhu-card-suit {
  font-size: 10px;
}

/* 自己出牌区域 */
.my-played {
  display: flex;
  justify-content: center;
  gap: 5px;
  padding: 8px 0;
}

.played-card {
  width: 45px;
  height: 65px;
  background: #ffffff;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.played-card-rank {
  font-size: 16px;
  font-weight: bold;
  color: #000000;
}

.played-card-suit {
  font-size: 12px;
}

/* 操作提示 */
.action-hint {
  text-align: center;
  padding: 8px 0;
}

.hint-text {
  font-size: 18px;
  color: #ffd700;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
}

/* 叫地主区域 */
.bid-section {
  text-align: center;
  padding: 15px 0;
}

.bid-title {
  font-size: 20px;
  color: #ffffff;
  display: block;
  margin-bottom: 15px;
}

.bid-buttons {
  display: flex;
  justify-content: center;
  gap: 20px;
}

.bid-btn {
  min-width: 120px;
}

/* 出牌区域 */
.play-section {
  padding: 15px 0;
}

.play-buttons {
  display: flex;
  justify-content: center;
  gap: 20px;
}

.play-btn {
  min-width: 120px;
}

.play-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 手牌区域 */
.my-cards {
  background: rgba(0, 0, 0, 0.3);
  padding: 15px 0;
}

.cards-container {
  display: flex;
  padding: 0 15px;
  overflow-x: auto;
}

.card-wrapper {
  display: inline-block;
  width: 55px;
  height: 80px;
  margin-right: -20px;
  transition: all 0.2s ease;
  position: relative;
  cursor: pointer;
}

.card-wrapper:last-child {
  margin-right: 0;
}

.card-selected {
  transform: translateY(-15px);
}

.card-laizi .card-face {
  background: linear-gradient(135deg, #ffd700, #ffaa00);
  border: 2px solid #ff6600;
}

.card-face {
  width: 100%;
  height: 100%;
  background: #ffffff;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  border: 1px solid #e0e0e0;
}

.card-rank {
  font-size: 18px;
  font-weight: bold;
  color: #000000;
}

.card-suit {
  font-size: 14px;
}

/* 游戏结束弹窗 */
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
}

.game-over-modal {
  text-align: center;
}

.game-over-title {
  font-size: 32px;
  font-weight: bold;
  color: #ffd700;
  margin-bottom: 20px;
}

.game-over-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 25px;
  font-size: 16px;
  color: #ffffff;
}

.game-over-buttons {
  display: flex;
  gap: 15px;
}

/* 明牌区域 */
.revealed-card-area {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 10px;
}

.revealed-label {
  font-size: 14px;
  color: #ffd700;
}

.revealed-card {
  width: 50px;
  height: 70px;
  background: linear-gradient(135deg, #ffd700, #ffaa00);
  border: 2px solid #ff6600;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(255, 170, 0, 0.5);
}

.revealed-card-rank {
  font-size: 20px;
  font-weight: bold;
  color: #000000;
}

.revealed-card-suit {
  font-size: 16px;
}

/* 查分提示 */
.scoring-hint {
  text-align: center;
  padding: 10px 0;
  animation: pulse 1.5s infinite;
}

.scoring-hint span {
  font-size: 16px;
  color: #ff6b6b;
  font-weight: bold;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

/* 查分结果 */
.game-over-scores {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 20px;
  font-size: 14px;
  color: #ffffff;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  padding: 10px;
}

.scores-title {
  color: #ffd700;
  font-weight: bold;
  margin-bottom: 4px;
}

.score-detail {
  color: #ff6b6b;
  font-weight: bold;
}

/* 赖子牌显示 */
.laizi-rank {
  color: #ff6600 !important;
  font-size: 20px !important;
}

.laizi-suit {
  color: #ff6600 !important;
  font-size: 14px !important;
}

/* 通知弹幕 */
.notifications {
  position: fixed;
  top: 60px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 999;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}

.notification {
  background: rgba(255, 0, 0, 0.85);
  color: #ffffff;
  font-size: 18px;
  font-weight: bold;
  padding: 10px 24px;
  border-radius: 8px;
  box-shadow: 0 4px 15px rgba(255, 0, 0, 0.4);
  animation: notifyIn 0.3s ease-out;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
}

@keyframes notifyIn {
  from {
    opacity: 0;
    transform: translateY(-20px) scale(0.8);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>