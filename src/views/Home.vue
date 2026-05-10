<template>
  <div class="home-container">
    <!-- 标题区域 -->
    <div class="header fade-in">
      <h1 class="title">四人斗地主</h1>
      <p class="subtitle">好友对战，欢乐加倍</p>
    </div>

    <!-- 用户信息 -->
    <div class="user-section fade-in">
      <div v-if="userInfo" class="user-info">
        <div class="avatar-wrapper">
          <img :src="userInfo.avatar" class="avatar" />
        </div>
        <span class="nickname">{{ userInfo.nickname }}</span>
        <button class="btn btn-secondary switch-btn" @click="logout">切换身份</button>
      </div>
      <div v-else class="login-section">
        <input 
          v-model="nickname" 
          class="nickname-input" 
          placeholder="输入你的昵称"
          maxlength="10"
        />
        <button class="btn" @click="login">进入游戏</button>
      </div>
    </div>

    <!-- 功能按钮 -->
    <div class="menu-section fade-in">
      <button class="btn menu-btn" @click="createRoom">
        <span class="btn-icon">🎮</span>
        <span>创建房间</span>
      </button>
      
      <button class="btn btn-secondary menu-btn" @click="showJoinModal = true">
        <span class="btn-icon">🚪</span>
        <span>加入房间</span>
      </button>
    </div>

    <!-- 加入房间弹窗 -->
    <div v-if="showJoinModal" class="modal" @click.self="showJoinModal = false">
      <div class="modal-content">
        <h3 class="modal-title">加入房间</h3>
        <input
          v-model="roomCode"
          class="room-input"
          placeholder="请输入6位房间号"
          maxlength="6"
          inputmode="numeric"
        />
        <div class="modal-buttons">
          <button class="btn btn-secondary modal-btn" @click="showJoinModal = false">取消</button>
          <button class="btn modal-btn" @click="joinRoom">加入</button>
        </div>
      </div>
    </div>

    <!-- 底部信息 -->
    <div class="footer fade-in">
      <p class="text-small">仅供好友间娱乐使用</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const userInfo = ref(null)
const nickname = ref('')
const showJoinModal = ref(false)
const roomCode = ref('')

onMounted(() => {
  // 检查本地存储的用户信息
  const saved = localStorage.getItem('doudizhu_user')
  if (saved) {
    userInfo.value = JSON.parse(saved)
  }
})

function login() {
  if (!nickname.value.trim()) {
    alert('请输入昵称')
    return
  }
  
  const user = {
    id: Date.now().toString(),
    nickname: nickname.value.trim(),
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${nickname.value}`
  }
  
  userInfo.value = user
  localStorage.setItem('doudizhu_user', JSON.stringify(user))
}

function createRoom() {
  if (!userInfo.value) {
    alert('请先输入昵称')
    return
  }
  
  router.push({
    path: '/room',
    query: { mode: 'create' }
  })
}

function logout() {
  localStorage.removeItem('doudizhu_user')
  userInfo.value = null
  nickname.value = ''
}

function joinRoom() {
  if (!userInfo.value) {
    alert('请先输入昵称')
    return
  }
  
  if (!roomCode.value || roomCode.value.length !== 6) {
    alert('请输入6位房间号')
    return
  }
  
  showJoinModal.value = false
  
  router.push({
    path: '/room',
    query: { mode: 'join', code: roomCode.value }
  })
}
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: linear-gradient(135deg, #1a6b3c 0%, #0d4f2b 100%);
}

.header {
  text-align: center;
  margin-bottom: 60px;
}

.title {
  font-size: 48px;
  font-weight: bold;
  color: #ffd700;
  text-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
  margin-bottom: 10px;
}

.subtitle {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.8);
}

.user-section {
  margin-bottom: 60px;
}

.user-info {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.avatar-wrapper {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  overflow: hidden;
  border: 3px solid #ffd700;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
  margin-bottom: 15px;
}

.avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.nickname {
  font-size: 20px;
  color: #ffffff;
}

.switch-btn {
  margin-top: 15px;
  font-size: 14px;
  padding: 8px 20px;
}

.login-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.nickname-input {
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 25px;
  padding: 12px 24px;
  color: #ffffff;
  font-size: 16px;
  width: 250px;
  text-align: center;
}

.nickname-input::placeholder {
  color: rgba(255, 255, 255, 0.5);
}

.menu-section {
  width: 100%;
  max-width: 300px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.menu-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
}

.btn-icon {
  font-size: 24px;
}

/* 弹窗样式 */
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

.modal-title {
  font-size: 24px;
  font-weight: bold;
  color: #ffd700;
  text-align: center;
  margin-bottom: 25px;
}

.room-input {
  text-align: center;
  font-size: 28px;
  letter-spacing: 10px;
  margin-bottom: 25px;
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 15px;
  padding: 15px;
  color: #ffffff;
  width: 100%;
}

.room-input::placeholder {
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: normal;
  font-size: 16px;
}

.modal-buttons {
  display: flex;
  gap: 15px;
}

.modal-btn {
  flex: 1;
}

.footer {
  position: absolute;
  bottom: 30px;
  text-align: center;
}

.text-small {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.5);
}
</style>