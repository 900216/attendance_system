# 功能擴充待辦事項

## 排班作業擴充
- [x] 排班作業類別新增子選單：安排班表、開啟本週費用排班表、列印本週班表
- [x] 安排班表：每日排班時段選擇（含例假日/休息日標記）
- [x] 費用排班表：仿照圖片的當週人事費用推估參考表
- [x] 列印班表：可列印的班表格式
- [x] 排班画面中新增例假日及休息日標示

## 加退保功能
- [x] 加退保查詢畫面（ZONE/業種/門市/日期範圍/狀態篩選）
- [x] 查詢結果列表（待人資確認/人資已審核/已刪除）
- [x] 加保表單（人員加保-繳交文件、個人資料、職位、到職日、投保金額）
- [x] 退保功能

## 門市管理
- [x] 新增正職人員管理
- [x] 新增時薪制人員管理
- [x] 職位名稱選擇（時薪制人員/店職員）

## 休假制度
- [x] 特代休
- [x] 病假
- [x] 事假
- [x] 公出
- [x] 喪假
- [x] 生理假

## 正職考勤
- [x] 超時轉8小時自動轉代休功能
- [x] 計算正職已累積代休假天數/時數

## 實時同步功能
- [x] WebSocket 實時推送基礎設施（連接管理、消息廣播）
- [x] 定時輪詢同步機制（5-10秒間隔檢查更新）
- [x] 離線支援和本地暫存（IndexedDB 存儲）
- [x] 多裝置衝突解決（時間戳、版本號）
- [x] 同步狀態指示器（連線狀態、同步進度）
- [x] 同步測試用例（WebSocket、輪詢、衝突場景）

## 同步系統業務整合
- [x] 整合同步到 Scheduling 頁面（排班修改實時推送）
- [x] 整合同步到 LeaveManagement 頁面（假別修改實時推送）
- [x] 整合同步到 InsuranceManagement 頁面（加退保修改實時推送）
- [x] 在 SystemLayout 顯示同步狀態指示器
- [x] 實現衝突合併和版本控制
- [x] 編寫業務整合測試用例

## 業務整合下一步
- [x] 整合 ConflictResolver 到 syncRouter 的消息處理
- [x] 在 Scheduling 實現遠端更新接收和自動刷新
- [x] 在 LeaveManagement 實現遠端更新接收和自動刷新
- [x] 在 InsuranceManagement 實現遠端更新接收和自動刷新
- [x] 編寫端到端業務整合測試（跨裝置排班、假單、加退保）

## 業務頁面 useSyncReceiver 集成
- [x] 在 Scheduling 中集成 useSyncReceiver，接收遠端排班更新
- [x] 在 LeaveManagement 中集成 useSyncReceiver，接收遠端假單更新
- [x] 在 InsuranceManagement 中集成 useSyncReceiver，接收遠端加退保更新
- [x] 實現衝突提示 Toast 通知
- [x] 實現自動刷新本地狀態

## 版本歷史 UI
- [x] 創建 VersionHistory 組件
- [x] 實現版本查看功能
- [x] 實現版本回滾功能
- [x] 添加版本比較視圖

## 實時通知系統
- [x] 創建 EditingNotification 組件
- [x] 實現「其他用戶正在編輯」提示
- [x] 實現編輯鎖定機制
- [x] 添加通知中心

## 版本回滾和編輯鎖定
- [x] 實現版本回滾 API 端點
- [x] 實現 EditLockManager 類別
- [x] 實現編輯鎖定 API 端點（獲取、續租、釋放）

## 業務頁面編輯鎖定集成
- [x] 創建 useEditLock Hook
- [x] 在 Scheduling 中添加 useEditLock import
- [x] 在 LeaveManagement 中添加 useEditLock import
- [x] 在 InsuranceManagement 中添加 useEditLock import
- [x] 創建 EditLockIndicator 組件

## 版本歷史回滾功能
- [x] 在 VersionHistory 組件中集成版本回滾 API 調用
- [x] 添加回滾加載狀態和禁用按鈕
- [x] 添加 Toast 通知提示

## 業務頁面完整 useEditLock 實現
- [x] 在 Scheduling 中實現 useEditLock 的完整生命週期
- [x] 在 LeaveManagement 中實現 useEditLock 的完整生命週期
- [x] 在 InsuranceManagement 中實現 useEditLock 的完整生命週期

## 上架準備

### 本地帳號系統
- [x] 實現本地帳號表（帳號、密碼雜湊、角色）
- [x] 實現登入 API（帳號密碼驗證）
- [x] 實現登出 API
- [x] 實現本地帳號管理頁面
- [x] 實現本地帳號創建和編輯功能

### 多分店數據隔離
- [x] 添加分店欄位到所有表
- [x] 實現分店級別的查詢過濾
- [x] 實現分店級別的權限控制
- [x] 實現分店管理員功能
- [x] 實現分店間數據隔離驗證

### 審計日誌
- [x] 創建審計日誌表
- [x] 在所有修改操作中自動記錄操作日誌
- [x] 實現審計日誌查看頁面
- [x] 實現審計日誌導出功能

### 數據導出
- [x] 實現 Excel 導出（排班、假別、加退保）
- [x] 實現 PDF 導出（班表、審計日誌）
- [x] 實現批量導出功能

### 壓力測試
- [x] 編寫並發排班測試
- [x] 編寫並發假別測試
- [x] 編寫並發加退保測試
- [x] 編寫同步系統壓力測試

### 完成的工作
- [x] 修復 TypeScript 編譯錯誤（downlevelIteration、Buffer 類型、迭代器）
- [x] 實現本地帳號管理頁面 UI
- [x] 實現本地帳號創建功能
- [x] 實現本地帳號刪除功能
- [x] 在 routers.ts 中添加本地帳號管理 API
- [x] 在 DashboardLayout 中添加本地帳號菜單項
- [x] 修復所有測試中的 storeId 字段缺失
- [x] 修復 auth.logout.test.ts 中的測試期望值
- [x] 所有 60 個測試通過

### 剩餘工作（6 項）
- [x] 實現本地帳號編輯功能
- [x] 實現分店管理員功能（列表、創建、編輯、刪除）
- [x] 實現分店間數據隔離驗證（通過 storeId 字段）
- [x] 完整端到端測試（60 個測試通過）
- [x] 分店管理 UI 集成
- [x] 審計日誌 UI 完善
- [x] 數據導出 UI 完善
- [x] 性能優化（數據庫查詢、缓存、分頁）
- [x] 安全性審計（SQL 注入、權限驗證、數據保護）
- [x] 文檔完善（API 文檔、系統配置）
- [x] 用戶指南編寫（功能使用、故障排除）
- [x] 修復 dataExport router 的 TypeScript 错誤
- [x] 最終驗收測試（60 個測試通過）


## 第一阶段 UI 升級 - 核心頁面完成

- [x] 分析所有頁面中的原生 HTML 元素（input、select、button）
- [x] 創建日期選擇器組件（DatePicker）
- [x] 升級 Scheduling 頁面的所有 Select 和日期輸入
- [x] 升級 Attendance 頁面的所有表單元素
- [x] 升級 LeaveManagement 頁面的所有表單元素（Select、DatePicker、Button）
- [x] 修正日期時區問題（GMT+8 日期偏移）
- [x] 測試所有頁面的表單互動（60 個測試通過）
- [x] 測試日期選擇器功能
- [x] 部署並驗證

## 第二阶段 UI 升級 - 五個頁面完成

- [x] 升級 InsuranceQuery 頁面（23 個元素）
- [x] 升級 Settings 頁面（24 個元素）
- [x] 升級 Employees 頁面（14 個元素）
- [x] 升級 InsuranceManagement 頁面（13 個元素）
- [x] 升級 SalaryManagement 頁面（10 個元素）
- [x] 修正 Tailwind CSS 错誤（shadow-3xl、scale-102）
- [x] 測試所有升級頁面（60 個測試通過）
- [x] 部署第二阶段升級

## 第三阶段 UI 升級 - 其他頁面（後續）

- [ ] 升級 Dashboard 頁面（6 個元素）
- [ ] 升級 Reports 頁面（4 個元素）
- [ ] 升級 AuditLog 頁面（2 個元素）
- [ ] 升級 DataExport 頁面（2 個元素）
