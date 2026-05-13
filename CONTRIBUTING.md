# 貢獻指南

感謝您對考勤管理系統的興趣！本指南將幫助您了解如何貢獻代碼。

## 行為準則

我們致力於提供一個熱情、尊重和包容的社區。所有參與者都應該遵守我們的 [行為準則](./CODE_OF_CONDUCT.md)。

## 開始貢獻

### 1. Fork 倉庫

點擊 GitHub 上的 "Fork" 按鈕創建您的副本。

### 2. 克隆您的 Fork

```bash
git clone https://github.com/yourusername/attendance_system.git
cd attendance_system
```

### 3. 創建功能分支

```bash
git checkout -b feature/your-feature-name
# 或修復 bug
git checkout -b fix/bug-name
```

### 4. 設置開發環境

```bash
pnpm install
cp .env.example .env.local
# 編輯 .env.local 配置您的環境
pnpm db:push
pnpm dev
```

## 開發工作流

### 代碼風格

- 遵循 ESLint 規則：`pnpm lint`
- 使用 Prettier 格式化：`pnpm format`
- 使用 TypeScript 進行類型檢查

### 提交消息格式

遵循 [Conventional Commits](https://www.conventionalcommits.org/) 規範：

```
<type>(<scope>): <subject>

<body>

<footer>
```

**類型：**
- `feat:` 新功能
- `fix:` 修復 bug
- `docs:` 文檔更新
- `style:` 代碼風格改進（不影響功能）
- `refactor:` 代碼重構
- `perf:` 性能優化
- `test:` 測試相關
- `chore:` 構建、依賴等

**示例：**
```
feat(scheduling): add multi-week printing support

Implement multi-week schedule printing functionality with
customizable week count selection.

Closes #123
```

### 編寫測試

所有新功能都必須包含測試。測試應該放在 `server/` 目錄中，使用 `.test.ts` 後綴。

```bash
# 運行測試
pnpm test

# 監視模式
pnpm test:watch
```

**測試示例：**
```typescript
import { describe, it, expect } from 'vitest';

describe('Feature Name', () => {
  it('should do something', () => {
    expect(true).toBe(true);
  });
});
```

### 數據庫架構變更

如果修改了 `drizzle/schema.ts`，需要生成遷移文件：

```bash
pnpm db:push
```

## 提交 Pull Request

### 1. 推送您的分支

```bash
git push origin feature/your-feature-name
```

### 2. 在 GitHub 上創建 Pull Request

- 使用清晰的標題描述您的更改
- 在描述中詳細說明您的更改
- 鏈接相關的 Issue（如 `Closes #123`）
- 確保所有檢查通過

### 3. PR 檢查清單

在提交 PR 前，請確保：

- [ ] 代碼遵循項目風格指南
- [ ] 已運行 `pnpm format` 和 `pnpm lint`
- [ ] 添加或更新了相關測試
- [ ] 所有測試通過（`pnpm test`）
- [ ] 生產構建成功（`pnpm build`）
- [ ] 更新了相關文檔
- [ ] 提交消息遵循 Conventional Commits 格式

## 報告 Bug

### 創建 Issue

1. 檢查是否已有相同的 Issue
2. 使用 "Bug Report" 模板
3. 提供以下信息：
   - 清晰的標題
   - 詳細的描述
   - 重現步驟
   - 預期行為
   - 實際行為
   - 環境信息（OS、瀏覽器、Node 版本等）
   - 相關的錯誤日誌或截圖

## 建議功能

### 創建 Feature Request

1. 檢查是否已有相同的請求
2. 使用 "Feature Request" 模板
3. 提供以下信息：
   - 清晰的標題
   - 功能描述
   - 使用場景
   - 可能的實現方式

## 代碼審查

所有 PR 都需要至少一次代碼審查。審查者將檢查：

- 代碼質量和風格
- 測試覆蓋率
- 性能影響
- 安全性問題
- 文檔完整性

## 項目結構

```
attendance_system/
├── client/              # 前端應用
│   └── src/
│       ├── pages/       # 頁面組件
│       ├── components/  # 可復用組件
│       └── lib/         # 工具函數
├── server/              # 後端應用
│   ├── routers.ts       # tRPC 路由
│   └── db.ts            # 數據庫助手
├── drizzle/             # 數據庫架構
└── shared/              # 共享代碼
```

## 常見任務

### 添加新頁面

1. 在 `client/src/pages/` 創建新組件
2. 在 `client/src/App.tsx` 添加路由
3. 添加相應的測試

### 添加新 API 端點

1. 在 `server/routers.ts` 添加新 procedure
2. 添加相應的數據庫查詢助手
3. 添加測試

### 修改數據庫架構

1. 編輯 `drizzle/schema.ts`
2. 運行 `pnpm db:push`
3. 更新相關的查詢助手

## 獲取幫助

- 📖 查看 [文檔](./docs/)
- 💬 在 [Discussions](https://github.com/yourusername/attendance_system/discussions) 提問
- 🐛 報告 [Bug](https://github.com/yourusername/attendance_system/issues)
- 💡 提出 [功能建議](https://github.com/yourusername/attendance_system/issues)

## 許可證

通過貢獻，您同意您的代碼將在 [MIT 許可證](./LICENSE) 下發佈。

---

感謝您的貢獻！🎉
