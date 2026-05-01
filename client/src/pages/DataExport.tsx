import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Download, FileText } from 'lucide-react';

export default function DataExport() {
  const [exportType, setExportType] = useState('schedule');
  const [format, setFormat] = useState('csv');
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: '',
  });
  const [selectedFields, setSelectedFields] = useState({
    schedule: ['date', 'employeeId', 'shift', 'store'],
    leave: ['startDate', 'endDate', 'reason', 'status'],
    insurance: ['effectiveDate', 'type', 'status'],
  });

  // 導出數據
  const exportMutation = trpc.dataExport.export.useMutation({
    onSuccess: (data: any) => {
      // 創建下載鏈接
      const element = document.createElement('a');
      const filename = `${exportType}-${new Date().toISOString().split('T')[0]}.${format}`;
      
      if (format === 'csv') {
        element.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(data.content));
      } else if (format === 'json') {
        element.setAttribute('href', 'data:application/json;charset=utf-8,' + encodeURIComponent(data.content));
      }
      
      element.setAttribute('download', filename);
      element.style.display = 'none';
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
      toast.success('數據導出成功');
    },
    onError: (error: any) => {
      toast.error(error.message || '導出失敗');
    },
  });

  const handleExport = async () => {
    if (!dateRange.startDate || !dateRange.endDate) {
      toast.error('請選擇日期範圍');
      return;
    }

    await exportMutation.mutateAsync({
      type: exportType,
      format,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      fields: selectedFields[exportType as keyof typeof selectedFields],
    });
  };

  const toggleField = (field: string) => {
    const key = exportType as keyof typeof selectedFields;
    setSelectedFields({
      ...selectedFields,
      [key]: selectedFields[key].includes(field)
        ? selectedFields[key].filter((f) => f !== field)
        : [...selectedFields[key], field],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">數據導出</h1>
      </div>

      {/* 導出配置 */}
      <Card>
        <CardHeader>
          <CardTitle>導出配置</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 左側：導出類型和格式 */}
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">導出類型</label>
                <Select value={exportType} onValueChange={setExportType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="schedule">排班數據</SelectItem>
                    <SelectItem value="leave">請假數據</SelectItem>
                    <SelectItem value="insurance">加退保數據</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">導出格式</label>
                <Select value={format} onValueChange={setFormat}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="csv">CSV</SelectItem>
                    <SelectItem value="json">JSON</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">開始日期</label>
                <Input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">結束日期</label>
                <Input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                />
              </div>
            </div>

            {/* 右側：字段選擇 */}
            <div>
              <label className="text-sm font-medium mb-3 block">選擇要導出的字段</label>
              <div className="space-y-2">
                {exportType === 'schedule' && (
                  <>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedFields.schedule.includes('date')}
                        onCheckedChange={() => toggleField('date')}
                      />
                      <label className="text-sm">日期</label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedFields.schedule.includes('employeeId')}
                        onCheckedChange={() => toggleField('employeeId')}
                      />
                      <label className="text-sm">員工編號</label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedFields.schedule.includes('shift')}
                        onCheckedChange={() => toggleField('shift')}
                      />
                      <label className="text-sm">班次</label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedFields.schedule.includes('store')}
                        onCheckedChange={() => toggleField('store')}
                      />
                      <label className="text-sm">分店</label>
                    </div>
                  </>
                )}
                {exportType === 'leave' && (
                  <>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedFields.leave.includes('startDate')}
                        onCheckedChange={() => toggleField('startDate')}
                      />
                      <label className="text-sm">開始日期</label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedFields.leave.includes('endDate')}
                        onCheckedChange={() => toggleField('endDate')}
                      />
                      <label className="text-sm">結束日期</label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedFields.leave.includes('reason')}
                        onCheckedChange={() => toggleField('reason')}
                      />
                      <label className="text-sm">原因</label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedFields.leave.includes('status')}
                        onCheckedChange={() => toggleField('status')}
                      />
                      <label className="text-sm">狀態</label>
                    </div>
                  </>
                )}
                {exportType === 'insurance' && (
                  <>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedFields.insurance.includes('effectiveDate')}
                        onCheckedChange={() => toggleField('effectiveDate')}
                      />
                      <label className="text-sm">生效日期</label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedFields.insurance.includes('type')}
                        onCheckedChange={() => toggleField('type')}
                      />
                      <label className="text-sm">類型</label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedFields.insurance.includes('status')}
                        onCheckedChange={() => toggleField('status')}
                      />
                      <label className="text-sm">狀態</label>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex gap-2">
            <Button onClick={handleExport} disabled={exportMutation.isPending} className="gap-2">
              <Download size={16} />
              {exportMutation.isPending ? '導出中...' : '導出數據'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 導出歷史 */}
      <Card>
        <CardHeader>
          <CardTitle>導出說明</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-muted-foreground">
            <div className="flex gap-2">
              <FileText size={16} className="flex-shrink-0 mt-0.5" />
              <div>
                <strong>CSV 格式：</strong>適合在 Excel 或其他電子表格應用中打開和編輯
              </div>
            </div>
            <div className="flex gap-2">
              <FileText size={16} className="flex-shrink-0 mt-0.5" />
              <div>
                <strong>JSON 格式：</strong>適合進行數據集成或程序化處理
              </div>
            </div>
            <div className="flex gap-2">
              <FileText size={16} className="flex-shrink-0 mt-0.5" />
              <div>
                <strong>日期範圍：</strong>選擇要導出的數據時間範圍
              </div>
            </div>
            <div className="flex gap-2">
              <FileText size={16} className="flex-shrink-0 mt-0.5" />
              <div>
                <strong>字段選擇：</strong>只導出需要的字段，減少文件大小
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
