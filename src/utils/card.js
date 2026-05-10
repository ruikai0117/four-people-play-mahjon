/**
 * 四人斗地主 - 牌型定义和规则
 * 两副牌 + 1张癞子牌 = 109张
 * 癞子牌不能配大小王
 */

// 牌的花色
const SUITS = ['♠', '♥', '♣', '♦']

// 牌的点数
const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2']

// 点数权重
const RANK_WEIGHT = {
  '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
  '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14, '2': 15,
  'joker': 16, 'JOKER': 17
}

// 牌型枚举
const CARD_TYPE = {
  INVALID: 0,        // 无效
  SINGLE: 1,         // 单张
  PAIR: 2,           // 对子
  TRIPLE: 3,         // 三张
  TRIPLE_TWO: 4,     // 三带二（只能带对子）
  STRAIGHT: 5,       // 顺子（5+）
  STRAIGHT_PAIR: 6,  // 连对（3+对）
  PLANE: 7,          // 飞机（2+三张）
  PLANE_TWO: 8,      // 飞机带对（只能带对子）
  BOMB: 9,           // 炸弹（4张相同）
  BOMB_DOUBLE: 10,   // 软翻倍（6张相同）
  ROCKET: 11,        // 火箭（四王）
  JOKER_PAIR: 12     // 对王（只能压对子）
}

// 计分类型
const SCORE_TYPE = {
  BOMB: 3,           // 4个相同 = 3分
  BOMB_DOUBLE: 6,    // 6个相同 = 6分
  LAI_ZI: 3          // 癞子 = 3分
}

/**
 * 创建一副完整的牌（两副牌 + 癞子）
 */
function createDeck() {
  const deck = []
  let id = 0

  // 两副牌
  for (let i = 0; i < 2; i++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({
          id: id++,
          suit,
          rank,
          weight: RANK_WEIGHT[rank],
          isJoker: false,
          isLaiZi: false
        })
      }
    }
    // 小王
    deck.push({
      id: id++,
      suit: '',
      rank: 'joker',
      weight: RANK_WEIGHT['joker'],
      isJoker: true,
      isLaiZi: false
    })
    // 大王
    deck.push({
      id: id++,
      suit: '',
      rank: 'JOKER',
      weight: RANK_WEIGHT['JOKER'],
      isJoker: true,
      isLaiZi: false
    })
  }

  // 癞子牌（用特殊标识）
  deck.push({
    id: id++,
    suit: '★',
    rank: 'LAI',
    weight: 0,
    isJoker: false,
    isLaiZi: true
  })

  return deck
}

/**
 * 洗牌（Fisher-Yates 算法）
 */
function shuffle(deck) {
  const arr = [...deck]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/**
 * 发牌
 * 每人25张（其中一人含明牌），9张底牌，随机1张明牌
 */
function deal() {
  const deck = shuffle(createDeck())
  const dizhuCards = deck.slice(100, 109)

  // 从已发的100张牌中随机选一张作为明牌
  const revealedIndex = Math.floor(Math.random() * 100)
  const revealedCard = deck[revealedIndex]
  const revealedPlayerIndex = Math.floor(revealedIndex / 25)

  const players = [
    deck.slice(0, 25),
    deck.slice(25, 50),
    deck.slice(50, 75),
    deck.slice(75, 100)
  ]

  return {
    players,
    dizhuCards,
    revealedCard,
    revealedPlayerIndex
  }
}

/**
 * 对牌进行排序
 */
function sortCards(cards) {
  return [...cards].sort((a, b) => {
    if (a.weight !== b.weight) {
      return b.weight - a.weight
    }
    return SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit)
  })
}

/**
 * 统计牌的数量
 */
function countCards(cards) {
  const count = {}
  for (const card of cards) {
    if (!card.isLaiZi) {
      count[card.rank] = (count[card.rank] || 0) + 1
    }
  }
  return count
}

/**
 * 获取癞子牌数量
 */
function getLaiZiCount(cards) {
  return cards.filter(c => c.isLaiZi).length
}

/**
 * 计算手牌分数（用于查分环节）
 * 4个相同=3分, 6个相同=6分, 大王=2分, 小王=1分, 癞子=3分
 * 累加>=6分时倍数翻倍
 */
function calculatePlayerScore(cards) {
  let score = 0
  const count = countCards(cards)

  // 计算炸弹
  for (const rank in count) {
    if (count[rank] === 4) {
      score += SCORE_TYPE.BOMB
    } else if (count[rank] === 6) {
      score += SCORE_TYPE.BOMB_DOUBLE
    }
  }

  // 计算大小王
  for (const card of cards) {
    if (card.rank === 'JOKER') score += 2
    else if (card.rank === 'joker') score += 1
  }

  // 计算癞子牌
  const laiZiCount = getLaiZiCount(cards)
  score += laiZiCount * SCORE_TYPE.LAI_ZI

  return score
}

/**
 * 计算查分阶段的倍数
 * 总分>=6则翻倍
 */
function getScoreMultiplier(score) {
  return score >= 6 ? 2 : 1
}

/**
 * 检测牌型（支持癞子万能牌）
 * 癞子可以替代任何普通牌（不能替代大小王）
 * 返回 { type, mainRank, weight, length }
 */
function getCardType(cards) {
  if (!cards || cards.length === 0) {
    return { type: CARD_TYPE.INVALID }
  }

  const len = cards.length
  const laiZiCount = getLaiZiCount(cards)
  const realCards = cards.filter(c => !c.isLaiZi)
  const count = countCards(realCards)

  // 火箭（四王）- 最大的牌
  if (len === 4 && realCards.every(c => c.isJoker)) {
    return { type: CARD_TYPE.ROCKET, weight: 200 }
  }

  // 对王（两张小王或两张大王，只能压对子）
  if (len === 2 && laiZiCount === 0 && realCards.every(c => c.isJoker)) {
    return { type: CARD_TYPE.JOKER_PAIR, weight: 100 }
  }

  // 单张
  if (len === 1) {
    return { type: CARD_TYPE.SINGLE, mainRank: cards[0].rank, weight: cards[0].weight }
  }

  // 对子（含癞子）
  if (len === 2) {
    const ranks = Object.keys(count)
    const values = Object.values(count)
    if (ranks.length === 1 && values[0] + laiZiCount === 2) {
      return { type: CARD_TYPE.PAIR, mainRank: ranks[0], weight: RANK_WEIGHT[ranks[0]] }
    }
    if (laiZiCount === 2) {
      return { type: CARD_TYPE.PAIR, mainRank: '3', weight: 3 }
    }
  }

  // 炸弹（4张相同，含癞子）
  for (const rank of RANKS) {
    const real = count[rank] || 0
    if (real + laiZiCount === 4 && len === 4 && real >= 1) {
      return { type: CARD_TYPE.BOMB, mainRank: rank, weight: RANK_WEIGHT[rank] + 50 }
    }
  }

  // 软翻倍（6张相同，含癞子）
  if (len === 6) {
    for (const rank of RANKS) {
      const real = count[rank] || 0
      if (real + laiZiCount === 6 && real >= 1) {
        return { type: CARD_TYPE.BOMB_DOUBLE, mainRank: rank, weight: RANK_WEIGHT[rank] + 100 }
      }
    }
  }

  // 三张（含癞子）
  if (len === 3) {
    const ranks = Object.keys(count)
    const values = Object.values(count)
    if (ranks.length === 1 && values[0] + laiZiCount === 3) {
      return { type: CARD_TYPE.TRIPLE, mainRank: ranks[0], weight: RANK_WEIGHT[ranks[0]] }
    }
    if (laiZiCount === 3) {
      return { type: CARD_TYPE.TRIPLE, mainRank: '3', weight: 3 }
    }
  }

  // 三带二（含癞子，只能带对子）
  if (len === 5) {
    for (const tripleRank of RANKS) {
      const tripleReal = count[tripleRank] || 0
      if (tripleReal + laiZiCount < 3 || tripleReal < 1) continue
      const usedLaiZiForTriple = Math.max(0, 3 - tripleReal)
      const remainingLaiZi = laiZiCount - usedLaiZiForTriple
      const remainingCards = len - 3 - usedLaiZiForTriple
      if (remainingCards !== 2) continue

      let canFormPair = false
      for (const pairRank of RANKS) {
        if (pairRank === tripleRank) continue
        const pairReal = count[pairRank] || 0
        if (pairReal + remainingLaiZi === 2 && pairReal >= 1) {
          canFormPair = true; break
        }
      }
      if (!canFormPair && remainingLaiZi >= 2) canFormPair = true

      if (canFormPair) {
        return { type: CARD_TYPE.TRIPLE_TWO, mainRank: tripleRank, weight: RANK_WEIGHT[tripleRank] }
      }
    }
  }

  // 顺子（5+连续单张，含癞子，不能含2和王）
  if (len >= 5) {
    const normalRanks = RANKS.filter(r => r !== '2')
    const available = {}
    for (const rank of normalRanks) available[rank] = count[rank] || 0

    for (let i = 0; i <= normalRanks.length - len; i++) {
      let laiziLeft = laiZiCount
      let valid = true
      for (let j = 0; j < len; j++) {
        const rank = normalRanks[i + j]
        if (available[rank] >= 1) continue
        if (laiziLeft > 0) { laiziLeft--; continue }
        valid = false; break
      }
      if (valid) {
        return {
          type: CARD_TYPE.STRAIGHT,
          mainRank: normalRanks[i],
          length: len,
          weight: RANK_WEIGHT[normalRanks[i + len - 1]]
        }
      }
    }
  }

  // 连对（3+连续对子，含癞子，不能含2）
  if (len >= 6 && len % 2 === 0) {
    const numPairs = len / 2
    const normalRanks = RANKS.filter(r => r !== '2')
    const available = {}
    for (const rank of normalRanks) available[rank] = count[rank] || 0

    for (let i = 0; i <= normalRanks.length - numPairs; i++) {
      let laiziLeft = laiZiCount
      let valid = true
      for (let j = 0; j < numPairs; j++) {
        const rank = normalRanks[i + j]
        const deficit = Math.max(0, 2 - available[rank])
        if (deficit > laiziLeft) { valid = false; break }
        laiziLeft -= deficit
      }
      if (valid) {
        return {
          type: CARD_TYPE.STRAIGHT_PAIR,
          mainRank: normalRanks[i],
          length: numPairs,
          weight: RANK_WEIGHT[normalRanks[i + numPairs - 1]]
        }
      }
    }
  }

  // 飞机（2+连续三张，含癞子，不能含2）
  if (len >= 6 && len % 3 === 0) {
    const numTriples = len / 3
    const normalRanks = RANKS.filter(r => r !== '2')
    const available = {}
    for (const rank of normalRanks) available[rank] = count[rank] || 0

    for (let i = 0; i <= normalRanks.length - numTriples; i++) {
      let laiziLeft = laiZiCount
      let valid = true
      for (let j = 0; j < numTriples; j++) {
        const rank = normalRanks[i + j]
        const deficit = Math.max(0, 3 - available[rank])
        if (deficit > laiziLeft) { valid = false; break }
        laiziLeft -= deficit
      }
      if (valid) {
        return {
          type: CARD_TYPE.PLANE,
          mainRank: normalRanks[i],
          length: numTriples,
          weight: RANK_WEIGHT[normalRanks[i + numTriples - 1]]
        }
      }
    }
  }

  // 飞机带对（含癞子，只能带对子，不能含2）
  if (len >= 10 && len % 5 === 0) {
    const numGroups = len / 5
    const normalRanks = RANKS.filter(r => r !== '2')
    const available = {}
    for (const rank of normalRanks) available[rank] = count[rank] || 0

    for (let i = 0; i <= normalRanks.length - numGroups; i++) {
      let laiziLeft = laiZiCount
      let valid = true
      const tempAvail = { ...available }
      for (let j = 0; j < numGroups; j++) {
        const rank = normalRanks[i + j]
        const deficit = Math.max(0, 3 - tempAvail[rank])
        if (deficit > laiziLeft) { valid = false; break }
        laiziLeft -= deficit
        tempAvail[rank] = Math.max(0, tempAvail[rank] - 3)
      }
      if (!valid) continue

      const pairsNeeded = numGroups
      let pairsFormed = 0
      const avail2 = { ...tempAvail }
      for (const rank of normalRanks) {
        if (avail2[rank] >= 2) { pairsFormed++; avail2[rank] -= 2 }
        if (pairsFormed >= pairsNeeded) break
      }
      if (pairsFormed + laiziLeft >= pairsNeeded) {
        return {
          type: CARD_TYPE.PLANE_TWO,
          mainRank: normalRanks[i],
          length: numGroups,
          weight: RANK_WEIGHT[normalRanks[i + numGroups - 1]]
        }
      }
    }
  }

  return { type: CARD_TYPE.INVALID }
}

/**
 * 比较两手牌的大小
 * 返回 true 表示 cards2 > cards1
 */
function compareCards(cards1, cards2) {
  const type1 = getCardType(cards1)
  const type2 = getCardType(cards2)

  if (type1.type === CARD_TYPE.INVALID) return true
  if (type2.type === CARD_TYPE.INVALID) return false

  // 火箭最大（四王）
  if (type2.type === CARD_TYPE.ROCKET) return true
  if (type1.type === CARD_TYPE.ROCKET) return false

  // 软翻倍 > 炸弹
  if (type2.type === CARD_TYPE.BOMB_DOUBLE && type1.type !== CARD_TYPE.BOMB_DOUBLE) return true
  if (type1.type === CARD_TYPE.BOMB_DOUBLE && type2.type !== CARD_TYPE.BOMB_DOUBLE) return false

  // 炸弹 > 非炸弹
  if (type2.type === CARD_TYPE.BOMB && type1.type !== CARD_TYPE.BOMB && type1.type !== CARD_TYPE.BOMB_DOUBLE) return true
  if (type1.type === CARD_TYPE.BOMB && type2.type !== CARD_TYPE.BOMB && type2.type !== CARD_TYPE.BOMB_DOUBLE) return false

  // 对王只能压对子
  if (type2.type === CARD_TYPE.JOKER_PAIR && type1.type === CARD_TYPE.PAIR) return true
  if (type1.type === CARD_TYPE.JOKER_PAIR && type2.type === CARD_TYPE.PAIR) return false

  // 同类型比较
  if (type1.type === type2.type && type1.length === type2.length) {
    return type2.weight > type1.weight
  }

  return false
}

export {
  SUITS,
  RANKS,
  RANK_WEIGHT,
  CARD_TYPE,
  SCORE_TYPE,
  createDeck,
  shuffle,
  deal,
  sortCards,
  getCardType,
  compareCards,
  getLaiZiCount,
  calculatePlayerScore,
  getScoreMultiplier
}