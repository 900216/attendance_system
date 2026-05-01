import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Download } from 'lucide-react';

export default function AuditLog() {
  const [filters, setFilters] = useState({
    action: '',
    entityType: '',
    startDate: '',
    endDate: '',
  });

  // 查詢審計日誌
  const { data: logs = [], isLoading, refetch } = trpc.audit.list.useQuery({
    action: filters.action || undefined,
    entityType: filters.entityType || undefined,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
  });

  // 導出審計日誌
  const exportMutation = trpc.audit.export.useMutation({
    onSuccess: (data: any) => {
      // 創建下載鏈接
      const element = document.createElement('a');
      element.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(data.csv));
      element.setAttribute('download', `audit-log-${new Date().toISOString().split('T')[0]}.csv`);
      element.style.display = 'none';
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
      toast.success('審計日誌導出成功');
    },
    onError: (error: any) => {
      toast.error(error.message || '導出失敗');
    },
  });

  const handleExport = async () => {
    await exportMutation.mutateAsync({
      action: filters.action || undefined,
      entityType: filters.entityType || undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">審計日誌</h1>
        <Button onClick={handleExport} disabled={exportMutation.isPending} className="gap-2">
          <Download size={16} />
          導出 CSV
        </Button>
      </div>

      {/* 篩選器 */}
      <Card>
        <CardHeader>
          <CardTitle>篩選條件</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium">操作類型</label>
              <Select value={filters.action} onValueChange={(value) => setFilters({ ...filters, action: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="選擇操作" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">全部</SelectItem>
                  <SelectItem value="CREATE">創建</SelectItem>
                  <SelectItem value="UPDATE">更新</SelectItem>
                  <SelectItem value="DELETE">刪除</SelectItem>
                  <SelectItem value="LOGIN">登入</SelectItem>
                  <SelectItem value="LOGOUT">登出</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">實體類型</label>
              <Select value={filters.entityType} onValueChange={(value) => setFilters({ ...filters, entityType: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="選擇類型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">全部</SelectItem>
                  <SelectItem value="schedule">排班</SelectItem>
                  <SelectItem value="leave">請假</SelectItem>
                  <SelectItem value="insurance">加退保</SelectItem>
                  <SelectItem value="account">帳號</SelectItem>
                  <SelectItem value="store">分店</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">開始日期</label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium">結束日期</label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => refetch()}>搜尋</Button>
            <Button
              variant="outline"
              onClick={() => setFilters({ action: '', entityType: '', startDate: '', endDate: '' })}
            >
              重設
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 日誌列表 */}
      {isLoading ? (
        <div className="text-center py-8">載入中...</div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>日誌記錄 ({logs.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-4">時間</th>
                    <th className="text-left py-2 px-4">用戶</th>
                    <th className="text-left py-2 px-4">操作</th>
                    <th className="text-left py-2 px-4">實體類型</th>
                    <th className="text-left py-2 px-4">實體 ID</th>
                    <th className="text-left py-2 px-4">詳情</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log: any) => (
                    <tr key={log.id} className="border-b hover:bg-muted/50">
                      <td className="py-2 px-4">{new Date().toLocaleString()}</td>
                      <td className="py-2 px-4">{log.userId}</td>
                      <td className="py-2 px-4">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2 px-4">{log.entityType}</td>
                      <td className="py-2 px-4">{log.entityId}</td>
                      <td className="py-2 px-4 text-xs text-muted-foreground">
                        {log.details ? JSON.stringify(log.details).substring(0, 50) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {logs.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  暫無日誌記錄
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
