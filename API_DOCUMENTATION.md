# 考勤管理系統 API 文檔

## 概述

本文檔描述考勤管理系統的 tRPC API 端點和使用方法。

## 認證

所有 API 端點都需要通過 OAuth 認證。系統支持兩種角色：
- **admin**：系統管理員，可訪問所有功能
- **manager**：分店經理，只能訪問自己分店的數據
- **staff**：員工，只能訪問自己的數據

## API 端點

### 本地帳號管理 (localAuth)

#### 列表本地帳號
```
trpc.localAuth.list.useQuery()
```
返回所有本地帳號列表。

#### 創建本地帳號
```
trpc.localAuth.create.useMutation({
  username: string,
  password: string,
  role: 'admin' | 'manager' | 'staff',
  storeId?: string
})
```

#### 編輯本地帳號
```
trpc.localAuth.update.useMutation({
  id: number,
  username?: string,
  password?: string,
  role?: string,
  storeId?: string
})
```

#### 刪除本地帳號
```
trpc.localAuth.delete.useMutation({
  id: string
})
```

### 分店管理 (stores)

#### 列表分店
```
trpc.stores.list.useQuery()
```
返回所有分店列表。

#### 創建分店
```
trpc.stores.create.useMutation({
  id: string,
  name: string,
  zoneId: string,
  address?: string,
  phone?: string
})
```

#### 編輯分店
```
trpc.stores.update.useMutation({
  id: string,
  name?: string,
  zoneId?: string,
  address?: string,
  phone?: string
})
```

#### 刪除分店
```
trpc.stores.delete.useMutation({
  id: string
})
```

### 審計日誌 (audit)

#### 列表審計日誌
```
trpc.audit.list.useQuery({
  action?: string,
  entityType?: string,
  startDate?: string,
  endDate?: string
})
```

#### 導出審計日誌
```
trpc.audit.export.useMutation({
  action?: string,
  entityType?: string,
  startDate?: string,
  endDate?: string
})
```
返回 CSV 格式的審計日誌。

### 數據導出 (dataExport)

#### 導出數據
```
trpc.dataExport.export.useMutation({
  type: 'schedule' | 'leave' | 'insurance',
  format: 'csv' | 'json',
  startDate: string,
  endDate: string,
  fields: string[]
})
```

## 數據隔離

系統實現了嚴格的數據隔離：
- **Admin** 可以訪問所有分店的數據
- **Manager** 只能訪問自己分店的數據
- **Staff** 只能訪問自己的數據

所有查詢和修改操作都會根據用戶角色和分店 ID 自動過濾數據。

## 錯誤處理

所有 API 端點都返回標準的錯誤響應：
```json
{
  "code": "ERROR_CODE",
  "message": "Error message"
}
```

常見錯誤代碼：
- `UNAUTHORIZED`: 未授權
- `FORBIDDEN`: 禁止訪問
- `NOT_FOUND`: 資源不存在
- `INVALID_INPUT`: 輸入無效
- `INTERNAL_SERVER_ERROR`: 服務器內部錯誤

## 使用示例

### React 組件中使用
```tsx
import { trpc } from '@/lib/trpc';

function MyComponent() {
  const { data: stores } = trpc.stores.list.useQuery();
  
  const createStore = trpc.stores.create.useMutation({
    onSuccess: () => {
      toast.success('分店創建成功');
    }
  });
  
  return (
    <div>
      {stores?.map(store => (
        <div key={store.id}>{store.name}</div>
      ))}
    </div>
  );
}
```

## 性能考慮

- 所有查詢都應使用適當的篩選條件以減少數據量
- 大量數據導出時，建議使用分頁或日期範圍限制
- 審計日誌查詢應指定時間範圍以提高性能
