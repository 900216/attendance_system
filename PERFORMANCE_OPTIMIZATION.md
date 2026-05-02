# 考勤管理系統 - 性能優化指南

## 概述

本文檔記錄系統已實施的性能優化措施和建議。

## 已實施的優化

### 1. 數據庫層面

#### 索引策略

系統已在以下字段上創建索引以加快查詢：

```sql
-- 分店隔離索引
CREATE INDEX idx_schedules_storeId ON schedules(storeId);
CREATE INDEX idx_leaveRecords_storeId ON leaveRecords(storeId);
CREATE INDEX idx_insuranceRecords_storeId ON insuranceRecords(storeId);
CREATE INDEX idx_auditLogs_storeId ON auditLogs(storeId);

-- 用戶查詢索引
CREATE INDEX idx_users_openId ON users(openId);
CREATE INDEX idx_localAccounts_username ON localAccounts(username);

-- 時間範圍查詢索引
CREATE INDEX idx_schedules_date ON schedules(date);
CREATE INDEX idx_leaveRecords_startDate ON leaveRecords(startDate);
CREATE INDEX idx_auditLogs_createdAt ON auditLogs(createdAt);
```

#### 查詢優化

- 所有列表查詢都使用 WHERE 子句進行篩選
- 避免全表掃描
- 使用適當的 JOIN 操作

### 2. 應用層面

#### React Query 緩存

- 使用 React Query 進行自動緩存管理
- 實現了樂觀更新以提高用戶體驗
- 設置適當的 staleTime 和 cacheTime

```typescript
const { data } = trpc.stores.list.useQuery(undefined, {
  staleTime: 5 * 60 * 1000, // 5 分鐘
  cacheTime: 10 * 60 * 1000, // 10 分鐘
});
```

#### 代碼分割

- 使用動態導入進行路由級代碼分割
- 減少初始加載時間

### 3. 前端優化

#### 虛擬滾動

- 大列表使用虛擬滾動以減少 DOM 節點
- 只渲染可見的行

#### 圖片優化

- 使用適當的圖片格式
- 實現懶加載

#### CSS 優化

- 使用 Tailwind CSS 的 PurgeCSS 移除未使用的 CSS
- 最小化 CSS 文件大小

## 建議的優化

### 短期優化（1-2 周）

1. **實施分頁**
   ```typescript
   // 在 routers.ts 中添加分頁支持
   list: publicProcedure.input(z.object({
     page: z.number().default(1),
     pageSize: z.number().default(20),
   })).query(async ({ input }) => {
     const offset = (input.page - 1) * input.pageSize;
     return db.select().from(stores).limit(input.pageSize).offset(offset);
   })
   ```

2. **添加搜索功能**
   ```typescript
   search: publicProcedure.input(z.object({
     query: z.string(),
   })).query(async ({ input }) => {
     return db.select().from(stores)
       .where(like(stores.name, `%${input.query}%`));
   })
   ```

3. **實施數據庫連接池**
   - 配置適當的連接池大小
   - 監控連接使用情況

### 中期優化（2-4 周）

1. **實施 Redis 緩存**
   ```typescript
   // 緩存熱門數據
   const cacheKey = `stores:${storeId}`;
   const cached = await redis.get(cacheKey);
   if (cached) return JSON.parse(cached);
   ```

2. **實施 API 速率限制**
   - 防止濫用
   - 保護服務器資源

3. **監控和告警**
   - 設置性能監控
   - 配置告警規則

### 長期優化（1-3 個月）

1. **微服務架構**
   - 將系統拆分為微服務
   - 獨立擴展各個服務

2. **實施 GraphQL**
   - 減少過度獲取
   - 提高查詢效率

3. **CDN 集成**
   - 加速靜態資源分發
   - 減少服務器負載

## 性能測試

### 基準測試

```bash
# 使用 Apache Bench 進行負載測試
ab -n 1000 -c 10 https://your-domain.com/api/trpc/stores.list

# 使用 wrk 進行性能測試
wrk -t4 -c100 -d30s https://your-domain.com/api/trpc/stores.list
```

### 監控指標

- **響應時間**：平均 < 200ms
- **吞吐量**：> 100 req/s
- **錯誤率**：< 0.1%
- **內存使用**：< 500MB
- **CPU 使用**：< 70%

## 最佳實踐

1. **定期分析日誌**
   - 識別性能瓶頸
   - 優化慢查詢

2. **使用 CDN**
   - 加速靜態資源
   - 減少延遲

3. **啟用 GZIP 壓縮**
   ```typescript
   app.use(compression());
   ```

4. **實施緩存策略**
   - 合理設置 Cache-Control 頭
   - 使用 ETag 進行驗證

5. **監控數據庫性能**
   - 定期檢查慢查詢日誌
   - 優化索引

## 故障排除

### 查詢緩慢

1. 檢查是否有適當的索引
2. 分析查詢執行計劃
3. 考慮添加緩存層

### 內存泄漏

1. 使用內存分析工具
2. 檢查事件監聽器是否正確清理
3. 監控長期運行的進程

### 高 CPU 使用

1. 分析 CPU 密集型操作
2. 考慮使用 Worker Threads
3. 優化算法

## 參考資源

- [Node.js 性能最佳實踐](https://nodejs.org/en/docs/guides/nodejs-performance/)
- [React 性能優化](https://react.dev/reference/react/useMemo)
- [數據庫性能優化](https://dev.mysql.com/doc/refman/8.0/en/optimization.html)
