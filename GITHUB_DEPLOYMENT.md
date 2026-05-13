# GitHub 上架完整指南

本指南將帶您一步步將考勤管理系統上架到 GitHub。

## 📋 前置準備

### 1. 創建 GitHub 帳戶
- 訪問 [github.com](https://github.com)
- 點擊 "Sign up" 創建新帳戶
- 驗證郵箱並完成設置

### 2. 安裝 Git
```bash
# macOS
brew install git

# Ubuntu/Debian
sudo apt-get install git

# Windows
# 從 https://git-scm.com/download/win 下載安裝
```

### 3. 配置 Git
```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

### 4. 生成 SSH 密鑰（推薦）
```bash
ssh-keygen -t ed25519 -C "your.email@example.com"
# 或使用 RSA
ssh-keygen -t rsa -b 4096 -C "your.email@example.com"

# 複製公鑰
cat ~/.ssh/id_ed25519.pub
```

在 GitHub 設置中添加 SSH 密鑰：
1. 訪問 https://github.com/settings/keys
2. 點擊 "New SSH key"
3. 粘貼您的公鑰

## 🚀 上架步驟

### 第 1 步：在 GitHub 創建倉庫

1. 登錄 GitHub
2. 點擊右上角的 "+" 按鈕
3. 選擇 "New repository"
4. 填入以下信息：
   - **Repository name**: `attendance_system`
   - **Description**: `企業級考勤和班表管理系統`
   - **Visibility**: 選擇 Public（公開）或 Private（私有）
   - **Initialize with**: 不勾選（我們將推送現有代碼）
5. 點擊 "Create repository"

### 第 2 步：初始化本地 Git 倉庫

```bash
cd /home/ubuntu/attendance_system

# 初始化 Git
git init

# 添加遠程倉庫
git remote add origin https://github.com/yourusername/attendance_system.git
# 或使用 SSH（如已配置）
git remote add origin git@github.com:yourusername/attendance_system.git

# 驗證遠程配置
git remote -v
```

### 第 3 步：添加 .gitignore 文件

確保 `.gitignore` 文件存在並包含以下內容：

```
node_modules/
dist/
build/
.env
.env.local
.env.*.local
*.log
.DS_Store
.vscode/
.idea/
*.swp
.turbo/
.next/
coverage/
```

### 第 4 步：提交代碼

```bash
# 添加所有文件
git add .

# 查看待提交文件
git status

# 創建首次提交
git commit -m "feat: initial commit - attendance rostering system"

# 推送到 GitHub
git branch -M main
git push -u origin main
```

### 第 5 步：添加 GitHub 主題（可選）

在倉庫設置中添加主題，幫助用戶發現您的項目：

1. 訪問倉庫設置
2. 找到 "Topics" 部分
3. 添加相關主題，例如：
   - `attendance`
   - `scheduling`
   - `rostering`
   - `react`
   - `typescript`
   - `tRPC`

## 📝 發佈 Release

### 創建 Release 版本

```bash
# 創建標籤
git tag -a v1.0.0 -m "Release version 1.0.0"

# 推送標籤到 GitHub
git push origin v1.0.0
```

或在 GitHub 網頁界面：

1. 訪問倉庫頁面
2. 點擊 "Releases"
3. 點擊 "Create a new release"
4. 填入以下信息：
   - **Tag version**: `v1.0.0`
   - **Release title**: `v1.0.0 - Initial Release`
   - **Description**: 添加發佈說明
5. 點擊 "Publish release"

## 🔧 配置 GitHub Actions

### 啟用 Actions

1. 訪問倉庫的 "Actions" 標籤
2. 點擊 "I understand my workflows, go ahead and enable them"

### 設置 Secrets

某些工作流可能需要敏感信息。在倉庫設置中添加：

1. 訪問 Settings → Secrets and variables → Actions
2. 點擊 "New repository secret"
3. 添加以下 secrets（如需要）：
   - `DEPLOY_KEY`: 部署密鑰
   - `DATABASE_URL`: 數據庫連接字符串
   - 其他敏感配置

## 📊 倉庫設置最佳實踐

### 1. 啟用分支保護

1. 訪問 Settings → Branches
2. 點擊 "Add rule"
3. 配置 `main` 分支：
   - ✅ Require a pull request before merging
   - ✅ Require status checks to pass
   - ✅ Require branches to be up to date

### 2. 配置代碼審查

1. 訪問 Settings → Code and automation → Code review limits
2. 啟用代碼審查限制

### 3. 啟用 Dependabot

1. 訪問 Settings → Code security and analysis
2. 啟用 "Dependabot alerts"
3. 啟用 "Dependabot security updates"

### 4. 配置 Wiki（可選）

1. 訪問 Settings → Options
2. 啟用 "Wiki"
3. 添加項目文檔

## 🎯 推廣您的項目

### 1. 完善 README

確保 README 包含：
- 清晰的項目描述
- 功能列表
- 安裝說明
- 使用示例
- 貢獻指南
- 許可證信息

### 2. 添加徽章

在 README 中添加徽章：

```markdown
[![CI/CD](https://github.com/yourusername/attendance_system/workflows/CI%2FCD/badge.svg)](https://github.com/yourusername/attendance_system/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-22.13.0-green)](https://nodejs.org/)
```

### 3. 提交到 Awesome 列表

在相關的 Awesome 列表中提交您的項目：
- [awesome-react](https://github.com/enaqx/awesome-react)
- [awesome-nodejs](https://github.com/sindresorhus/awesome-nodejs)
- [awesome-typescript](https://github.com/dzharii/awesome-typescript)

### 4. 發佈到 npm（可選）

如果您想將包發佈到 npm：

```bash
# 登錄 npm
npm login

# 發佈包
npm publish
```

## 🔐 安全最佳實踐

### 1. 不要提交敏感信息

確保以下文件不被提交：
- `.env` 和 `.env.local`
- 私鑰文件
- 數據庫密碼
- API 密鑰

### 2. 定期更新依賴

```bash
# 檢查過時的依賴
pnpm outdated

# 更新依賴
pnpm update
```

### 3. 使用 Dependabot

啟用 Dependabot 自動檢查和更新依賴。

## 📈 監控和維護

### 1. 查看統計信息

在倉庫頁面查看：
- Stars（星標數）
- Forks（分叉數）
- Watchers（監視者數）
- Issues 和 Pull Requests

### 2. 回應社區

定期檢查和回應：
- Issues
- Pull Requests
- Discussions

### 3. 發佈更新

定期發佈新版本和更新：

```bash
# 創建新分支
git checkout -b develop

# 進行更改
# ...

# 提交
git add .
git commit -m "feat: add new feature"

# 推送
git push origin develop

# 在 GitHub 創建 Pull Request
# 審查後合併到 main
# 創建新 Release
```

## 🆘 常見問題

### Q: 如何更改倉庫名稱？
A: 訪問 Settings → General，在 "Repository name" 部分修改。

### Q: 如何轉移倉庫所有權？
A: 訪問 Settings → Danger zone → Transfer ownership。

### Q: 如何刪除倉庫？
A: 訪問 Settings → Danger zone → Delete this repository。

### Q: 如何恢復已刪除的倉庫？
A: 在 GitHub 設置中訪問 "Deleted repositories"，可在 90 天內恢復。

## 📚 相關資源

- [GitHub 文檔](https://docs.github.com/)
- [Git 官方文檔](https://git-scm.com/doc)
- [GitHub CLI](https://cli.github.com/)
- [GitHub Desktop](https://desktop.github.com/)

## ✅ 上架檢查清單

在上架前，請確保：

- [ ] README.md 已完成
- [ ] LICENSE 文件已添加
- [ ] CONTRIBUTING.md 已添加
- [ ] .gitignore 已配置
- [ ] GitHub Actions 工作流已設置
- [ ] 所有測試通過
- [ ] 代碼已格式化和檢查
- [ ] 沒有敏感信息被提交
- [ ] 倉庫設置已優化
- [ ] 首個 Release 已發佈

---

祝您的項目在 GitHub 上取得成功！🎉

**需要幫助？** 訪問 [GitHub Support](https://support.github.com/)
