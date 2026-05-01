# 考勤管理系統 - 系統配置文檔

## 系統架構

考勤管理系統採用現代化的前後端分離架構：

### 技術棧

**前端：**
- React 19 + TypeScript
- Tailwind CSS 4
- tRPC 11 (類型安全的 RPC)
- React Query (數據管理)
- Wouter (路由)

**後端：**
- Express 4
- tRPC 11 (API 層)
- Drizzle ORM (數據庫訪問)
- MySQL/TiDB (數據庫)

### 數據庫模式

系統包含以下主要表：

#### 用戶表 (users)
- id: 主鍵
- openId: OAuth ID
- email: 電子郵件
- role: 角色 (admin/user)
- storeId: 分店 ID

#### 本地帳號表 (localAccounts)
- id: 主鍵
- username: 帳號名稱
- password: 密碼（加密）
- role: 角色 (admin/manager/staff)
- storeId: 分店 ID
- createdAt: 創建時間

#### 分店表 (stores)
- id: 主鍵
- name: 分店名稱
- zoneId: 區域 ID
- address: 地址
- phone: 電話

#### 排班表 (schedules)
- id: 主鍵
- employeeId: 員工 ID
- date: 日期
- shift: 班次
- storeId: 分店 ID

#### 請假表 (leaveRecords)
- id: 主鍵
- employeeId: 員工 ID
- startDate: 開始日期
- endDate: 結束日期
- reason: 原因
- status: 狀態
- storeId: 分店 ID

#### 加退保表 (insuranceRecords)
- id: 主鍵
- employeeId: 員工 ID
- type: 類型 (加保/退保)
- effectiveDate: 生效日期
- status: 狀態
- storeId: 分店 ID

#### 審計日誌表 (auditLogs)
- id: 主鍵
- userId: 用戶 ID
- username: 用戶名
- action: 操作類型 (CREATE/UPDATE/DELETE)
- entityType: 實體類型
- entityId: 實體 ID
- changes: 變更詳情
- ipAddress: IP 地址
- userAgent: 用戶代理

## 環境變量

系統需要以下環境變量：

```
# 數據庫
DATABASE_URL=mysql://user:password@host:port/database

# OAuth
VITE_APP_ID=your_app_id
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://manus.im/login

# 安全
JWT_SECRET=your_jwt_secret

# 所有者信息
OWNER_NAME=owner_name
OWNER_OPEN_ID=owner_open_id

# API
BUILT_IN_FORGE_API_URL=https://api.manus.im
BUILT_IN_FORGE_API_KEY=your_api_key
VITE_FRONTEND_FORGE_API_URL=https://api.manus.im
VITE_FRONTEND_FORGE_API_KEY=your_frontend_api_key
```

## 部署指南

### 開發環境

1. 安裝依賴：
```bash
pnpm install
```

2. 設置環境變量：
```bash
cp .env.example .env.local
# 編輯 .env.local 填入實際值
```

3. 初始化數據庫：
```bash
pnpm db:push
```

4. 啟動開發服務器：
```bash
pnpm dev
```

### 生產環境

1. 構建應用：
```bash
pnpm build
```

2. 啟動服務器：
```bash
pnpm start
```

## 安全考慮

### 認證和授權

- 所有 API 端點都需要 OAuth 認證
- 使用 JWT 令牌進行會話管理
- 支持基於角色的訪問控制 (RBAC)

### 數據保護

- 所有敏感數據都應加密存儲
- 密碼使用 bcrypt 進行哈希
- 實現了嚴格的數據隔離（按分店）

### 審計日誌

- 所有重要操作都被記錄
- 審計日誌包含用戶、操作、時間戳等信息
- 支持審計日誌導出

## 性能優化

### 數據庫優化

- 在 storeId 上創建索引以加快查詢
- 在 userId 上創建索引以加快用戶查詢
- 使用適當的 JOIN 以減少查詢次數

### 應用層優化

- 使用 React Query 進行數據緩存
- 實現了樂觀更新以提高用戶體驗
- 支持分頁以處理大量數據

### 前端優化

- 使用代碼分割以減少初始加載時間
- 實現了虛擬滾動以處理大列表
- 使用 CSS 模塊以避免樣式衝突

## 監控和日誌

### 日誌位置

- 開發服務器日誌：`.manus-logs/devserver.log`
- 瀏覽器控制台日誌：`.manus-logs/browserConsole.log`
- 網絡請求日誌：`.manus-logs/networkRequests.log`
- 會話重放日誌：`.manus-logs/sessionReplay.log`

### 常見問題

#### 數據庫連接失敗
- 檢查 DATABASE_URL 是否正確
- 確保數據庫服務器運行
- 檢查網絡連接

#### OAuth 認證失敗
- 確保 VITE_APP_ID 正確
- 檢查 OAUTH_SERVER_URL 是否可訪問
- 驗證回調 URL 配置

#### 性能問題
- 檢查數據庫查詢是否有索引
- 使用 React DevTools Profiler 分析前端性能
- 考慮實現分頁或虛擬滾動

## 備份和恢復

### 數據庫備份

定期備份數據庫以防止數據丟失：

```bash
# MySQL 備份
mysqldump -u user -p database > backup.sql

# 恢復
mysql -u user -p database < backup.sql
```

### 應用備份

保存應用配置和環境變量的備份副本。

## 支持和聯繫

如有問題或需要支持，請聯繫系統管理員。
