# 快速開始指南

## 5 分鐘快速上手

### 1. 克隆倉庫
```bash
git clone https://github.com/yourusername/attendance_system.git
cd attendance_system
```

### 2. 安裝依賴
```bash
pnpm install
```

### 3. 配置環境
```bash
# 複製示例配置
cp .env.example .env.local

# 編輯 .env.local 並填入您的配置
# 最少需要：
# DATABASE_URL=mysql://user:password@localhost:3306/attendance
# VITE_APP_ID=your_oauth_app_id
# JWT_SECRET=your_jwt_secret
```

### 4. 初始化數據庫
```bash
pnpm db:push
```

### 5. 啟動開發服務器
```bash
pnpm dev
```

訪問 `http://localhost:3000` 開始使用！

---

## 演示帳號

**管理員帳號：**
- 用戶名：`admin`
- 密碼：`123456`

**普通員工帳號：**
- 用戶名：`user1`
- 密碼：`123456`

---

## 常用命令

```bash
# 開發
pnpm dev              # 啟動開發服務器
pnpm build            # 構建生產版本

# 測試
pnpm test             # 運行所有測試
pnpm test:watch       # 監視模式

# 代碼質量
pnpm format           # 格式化代碼
pnpm lint             # 檢查代碼

# 數據庫
pnpm db:push          # 推送架構變更
pnpm db:studio        # 打開 Drizzle Studio
```

---

## 主要功能

### 📊 班表管理
- 創建和編輯班表
- 支援多種班別（正常班、公出等）
- 自動成本計算

### 📋 考勤記錄
- 簽到簽出記錄
- 遲到早退檢測
- 異常申報

### 📢 公告管理
- 發佈系統公告
- 定時和過期設置
- 權限控制

### 👥 人員管理
- 員工檔案
- 部門組織
- 角色權限

---

## 項目結構

```
attendance_system/
├── client/              # 前端
│   └── src/
│       ├── pages/       # 頁面
│       ├── components/  # 組件
│       └── lib/         # 工具
├── server/              # 後端
│   ├── routers.ts       # API
│   └── db.ts            # 數據庫
├── drizzle/             # 數據庫架構
└── README.md            # 完整文檔
```

---

## 需要幫助？

- 📖 查看 [完整文檔](./README.md)
- 🐛 報告 [Bug](https://github.com/yourusername/attendance_system/issues)
- 💡 提出 [功能建議](https://github.com/yourusername/attendance_system/issues)
- 🤝 參與 [貢獻](./CONTRIBUTING.md)

---

**準備好了？** 開始編碼吧！🚀
