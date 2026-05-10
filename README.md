# 四人斗地主 H5 网页版

一个基于 Vue3 + WebSocket 的四人斗地主网页游戏，可以通过微信浏览器直接访问，无需审批。

## 功能特性

- 🎮 四人实时对战
- 🃏 两副牌 + 癞子牌（109张）
- 👥 房间系统（6位房间号）
- 💬 实时聊天
- 🎯 完整的斗地主规则
- 📱 移动端适配

## 技术栈

- **前端**: Vue3 + Vite + Vant4
- **后端**: Node.js + Express + WebSocket
- **通信**: WebSocket 实时通信

## 快速开始

### 1. 安装依赖

```bash
cd doudizhu-h5
npm install
```

### 2. 启动后端服务

```bash
npm run server
```

后端服务将在 `http://localhost:3001` 启动

### 3. 启动前端开发服务器

```bash
npm run dev
```

前端将在 `http://localhost:3000` 启动

### 4. 访问游戏

在浏览器中打开 `http://localhost:3000`

## 部署到服务器

### 1. 构建前端

```bash
npm run build
```

构建产物将在 `dist` 目录中

### 2. 部署后端

将 `server` 目录部署到你的服务器，运行：

```bash
node server/index.js
```

### 3. 配置 Nginx

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        root /path/to/dist;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /ws {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

## 游戏规则

### 基本规则
- 4人游戏，1个地主 vs 3个农民
- 两副牌 + 1张癞子牌 = 109张
- 每人25张牌，9张底牌
- 癞子牌不能配大小王

### 牌型
- 单张、对子、三张
- 三带一、三带二
- 顺子（5+连续单张）
- 连对（3+连续对子）
- 飞机（2+三张）
- 炸弹（4张相同）
- 软翻倍（6张相同）
- 火箭（双王）

### 胜负判定
- 地主先出完所有牌，地主胜利
- 任一农民先出完所有牌，农民胜利

## 项目结构

```
doudizhu-h5/
├── src/
│   ├── components/      # 组件
│   ├── views/           # 页面
│   │   ├── Home.vue     # 首页
│   │   ├── Room.vue     # 房间
│   │   └── Game.vue     # 游戏
│   ├── utils/           # 工具
│   │   ├── card.js      # 卡牌逻辑
│   │   └── websocket.js # WebSocket客户端
│   ├── router/          # 路由
│   ├── App.vue          # 根组件
│   └── main.js          # 入口文件
├── server/
│   └── index.js         # WebSocket服务
├── package.json
├── vite.config.js
└── index.html
```

## 注意事项

1. **仅限好友使用**: 此游戏仅供好友间娱乐使用
2. **无需审批**: H5网页版无需微信小程序审批
3. **跨域问题**: 开发环境已配置代理，生产环境需要配置Nginx
4. **WebSocket**: 需要服务器支持WebSocket连接

## 常见问题

### Q: 如何邀请好友一起玩？
A: 创建房间后，将6位房间号发送给好友，好友输入房间号即可加入。

### Q: 支持哪些浏览器？
A: 支持所有现代浏览器，推荐使用微信内置浏览器。

### Q: 可以在手机上玩吗？
A: 可以，已做移动端适配。

## 开发计划

- [ ] 完善飞机、四带二等复杂牌型
- [ ] 添加音效系统
- [ ] 添加动画效果
- [ ] 支持断线重连
- [ ] 添加游戏记录

## 许可证

MIT License