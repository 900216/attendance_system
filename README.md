# 考勤管理系統 (Attendance Rostering System)

一個功能完整的企業級考勤和班表管理系統，採用 React 19 + Express 4 + tRPC 11 + MySQL 技術棧構建。

**English:** [English README](./README.en.md)

## 🌟 核心功能

### 📊 班表管理
- **週期排班** - 支援多週期班表規劃和編輯
- **拖拽操作** - 直觀的班表編輯體驗
- **班別管理** - 支援正常班、公出、FC支援等多種班別
- **假別管理** - 完整的請假類型和審核流程
- **成本計算** - 自動計算工時費用和勞基法合規性

### 📋 考勤記錄
- **簽到簽出** - 實時考勤記錄
- **遲到早退** - 自動檢測和提醒
- **班表對比** - 實際考勤與計劃班表對比
- **異常處理** - 支援異常考勤申報和審核

### 📢 公告管理
- **公告發佈** - 支援多優先級和類型的公告
- **定時發佈** - 支援定時和過期時間設置
- **權限控制** - 基於角色的發佈和管理權限
- **實時推送** - 系統級別的實時公告通知

### 👥 人員管理
- **員工檔案** - 完整的員工信息管理
- **部門組織** - 支援多層級組織結構
- **門市管理** - 支援多門市和區域管理
- **角色權限** - 靈活的 RBAC 權限系統

### 📈 數據分析
- **班表分析** - 班表覆蓋率和效率分析
- **成本分析** - 工時成本和預算分析
- **考勤統計** - 遲到率、缺勤率等統計
- **報表導出** - 支援 PDF 和 Excel 導出

## 🚀 快速開始

### 系統要求

- Node.js 22.13.0 或更高版本
- pnpm 10.4.1 或更高版本
- MySQL 8.0 或 TiDB 5.0 或更高版本
- 現代瀏覽器（Chrome、Firefox、Safari、Edge）

### 安裝步驟

1. **克隆倉庫**
```bash
git clone https://github.com/yourusername/attendance_system.git
cd attendance_system
```

2. **安裝依賴**
```bash
pnpm install
```

3. **配置環境變數**
```bash
# 複製示例配置
cp .env.example .env.local

# 編輯 .env.local 並填入您的配置
# DATABASE_URL=mysql://user:password@localhost:3306/attendance
# VITE_APP_ID=your_oauth_app_id
# JWT_SECRET=your_jwt_secret
```

4. **初始化數據庫**
```bash
pnpm db:push
```

5. **啟動開發服務器**
```bash
pnpm dev
```

訪問 `http://localhost:3000` 開始使用。

## 📦 項目結構

```
attendance_system/
├── client/                    # 前端應用
│   ├── src/
│   │   ├── pages/            # 頁面組件
│   │   ├── components/       # 可復用組件
│   │   ├── hooks/            # 自定義 hooks
│   │   ├── lib/              # 工具函數
│   │   ├── contexts/         # React contexts
│   │   ├── App.tsx           # 主應用組件
│   │   └── main.tsx          # 應用入口
│   ├── public/               # 靜態資源
│   └── index.html            # HTML 模板
├── server/                    # 後端應用
│   ├── routers.ts            # tRPC 路由定義
│   ├── db.ts                 # 數據庫查詢助手
│   ├── storage.ts            # 文件存儲助手
│   └── _core/                # 核心基礎設施
├── drizzle/                   # 數據庫架構
│   ├── schema.ts             # 表定義
│   ├── relations.ts          # 表關係
│   └── migrations/           # 遷移文件
├── shared/                    # 共享代碼
│   ├── types.ts              # 類型定義
│   └── const.ts              # 常數定義
└── vitest.config.ts          # 測試配置
```

## 🛠️ 可用命令

```bash
# 開發
pnpm dev              # 啟動開發服務器
pnpm build            # 構建生產版本
pnpm preview          # 預覽生產構建

# 測試
pnpm test             # 運行所有測試
pnpm test:watch       # 監視模式運行測試

# 代碼質量
pnpm format           # 格式化代碼
pnpm lint             # 檢查代碼質量

# 數據庫
pnpm db:push          # 推送數據庫架構變更
pnpm db:studio        # 打開 Drizzle Studio
```

## 📊 技術棧

### 前端
- **React 19** - UI 框架
- **Tailwind CSS 4** - 樣式框架
- **tRPC** - 端到端類型安全的 API
- **Wouter** - 輕量級路由
- **shadcn/ui** - 高質量 UI 組件庫
- **Lucide React** - 圖標庫

### 後端
- **Express 4** - Web 框架
- **tRPC 11** - RPC 框架
- **Drizzle ORM** - 數據庫 ORM
- **MySQL 2** - MySQL 驅動
- **Jose** - JWT 處理

### 開發工具
- **TypeScript 5.9** - 類型檢查
- **Vite** - 構建工具
- **Vitest** - 測試框架
- **Prettier** - 代碼格式化
- **ESLint** - 代碼檢查

## 🔐 安全性

- **OAuth 2.0** - Manus OAuth 集成
- **JWT 認證** - 基於 JWT 的會話管理
- **RBAC** - 基於角色的訪問控制
- **SQL 注入防護** - 使用 ORM 防護
- **CORS** - 跨域資源共享配置
- **環境變數** - 敏感信息加密存儲

## 📈 性能

- **代碼分割** - 自動代碼分割優化
- **緩存策略** - tRPC 查詢緩存
- **數據庫索引** - 優化的數據庫索引
- **CDN 友好** - 靜態資源 CDN 優化

## 🧪 測試

項目包含 77 個單元測試，涵蓋：

- 認證和授權
- 班表管理業務邏輯
- 考勤記錄處理
- 公告系統功能
- 數據驗證和錯誤處理

運行測試：
```bash
pnpm test
```

## 📝 API 文檔

### 主要 tRPC 路由

#### 認證
- `auth.me` - 獲取當前用戶信息
- `auth.logout` - 登出

#### 班表管理
- `scheduling.getSchedules` - 獲取班表
- `scheduling.updateSchedule` - 更新班表
- `scheduling.deleteSchedule` - 刪除班表

#### 考勤記錄
- `attendance.getRecords` - 獲取考勤記錄
- `attendance.createRecord` - 創建考勤記錄

#### 公告管理
- `announcements.list` - 獲取公告列表
- `announcements.create` - 創建公告
- `announcements.update` - 更新公告
- `announcements.delete` - 刪除公告

詳細 API 文檔請參考 `server/routers.ts`。

## 🚢 部署

### Manus 平台部署

本項目已針對 Manus 平台優化，可直接部署：

1. 在 Manus 管理界面點擊 "Publish" 按鈕
2. 系統將自動構建和部署
3. 訪問分配的域名即可使用

### 自託管部署

如需自託管，請參考 [部署指南](./DEPLOYMENT.md)。

## 🤝 貢獻

歡迎貢獻！請參考 [貢獻指南](./CONTRIBUTING.md) 了解如何開始。

## 📄 許可證

本項目採用 [MIT 許可證](./LICENSE)。

## 📞 支持

- 📧 Email: support@example.com
- 💬 Issues: [GitHub Issues](https://github.com/yourusername/attendance_system/issues)
- 📖 文檔: [完整文檔](./docs/)

## 🙏 致謝

感謝所有貢獻者和使用者的支持！

---

**最後更新：** 2026 年 5 月 14 日  
**版本：** 1.0.0  
**狀態：** ✅ 生產就緒
