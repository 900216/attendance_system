/**
 * 休假管理頁面 - 仿原始考勤管理系統風格
 * 功能：特代休、病假、事假、公出、喪假、生理假
 * 正職超時8小時轉代休功能、代休累積計算
 */
import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import { useSyncClient } from '@/lib/syncClient';
import { useSyncReceiver } from '@/lib/useSyncReceiver';
import { useEditLock } from '@/lib/useEditLock';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';

// 日期轉換工具函數
const toLocalDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface Employee {
  id: string;
  name: string;
  position: string;
  employeeType: '正職' | '時薪制';
  compDayBalance: number;
  status: 'active' | 'inactive';
}

interface LeaveRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  hours: number;
  reason: string;
  status: '待審核' | '已核准' | '已駁回';
  createdAt: string;
}

interface OvertimeRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  scheduledHours: number;
  actualHours: number;
  overtimeHours: number;
  convertedToCompDay: boolean;
  compDayHours: number;
}

const LEAVE_TYPES = [
  { value: '特代休', label: '特代休', color: 'bg-[#007bff]' },
  { value: '病假', label: '病假', color: 'bg-[#dc3545]' },
  { value: '事假', label: '事假', color: 'bg-[#ffc107]' },
  { value: '公出', label: '公出', color: 'bg-[#28a745]' },
  { value: '喪假', label: '喪假', color: 'bg-[#6c757d]' },
  { value: '生理假', label: '生理假', color: 'bg-[#e83e8c]' },
];

type ViewMode = 'leave' | 'overtime' | 'compDay';

export default function LeaveManagement() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [deviceId] = useState(() => `device-${Math.random().toString(36).substr(2, 9)}`);
  const syncClient = useSyncClient(user?.id || '', deviceId);
  const leaveKey = 'leave-management';
  const { lockState, acquireLock, releaseLock } = useEditLock(leaveKey, user?.id || '', deviceId);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leaveRecords, setLeaveRecords] = useState<LeaveRecord[]>([]);
  const [overtimeRecords, setOvertimeRecords] = useState<OvertimeRecord[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('leave');
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [showOvertimeForm, setShowOvertimeForm] = useState(false);

  const [leaveForm, setLeaveForm] = useState({
    employeeId: '', leaveType: '特代休', startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0], hours: 8, reason: '',
  });

  const [overtimeForm, setOvertimeForm] = useState({
    employeeId: '', date: new Date().toISOString().split('T')[0],
    scheduledHours: 8, actualHours: 10,
  });

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) { setLocation('/login'); return; }
    setUser(currentUser);
    const loadData = () => {
      const emps = JSON.parse(localStorage.getItem('employees') || '[]');
      setEmployees(emps);
      setLeaveRecords(JSON.parse(localStorage.getItem('leave_records') || '[]'));
      setOvertimeRecords(JSON.parse(localStorage.getItem('overtime_records') || '[]'));
    };
    loadData();
    
    // 監聽頁面可見性，當頁面重新獲得焦點時刷新數據
    const handleVisibilityChange = () => {
      if (!document.hidden) loadData();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // 監聽storage事件以捕捉其他標籤頁的變化
    const handleStorageChange = () => { loadData(); };
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [setLocation]);

  const saveLeaveRecords = (data: LeaveRecord[]) => {
    localStorage.setItem('leave_records', JSON.stringify(data));
    setLeaveRecords(data);
  };

  const saveOvertimeRecords = (data: OvertimeRecord[]) => {
    localStorage.setItem('overtime_records', JSON.stringify(data));
    setOvertimeRecords(data);
  };

  const handleSubmitLeave = () => {
    if (!leaveForm.employeeId) { toast.error('請選擇員工'); return; }
    const emp = employees.find((e) => e.id === leaveForm.employeeId);
    if (!emp) { toast.error('員工不存在'); return; }

    // 如果是特代休，檢查餘額
    if (leaveForm.leaveType === '特代休') {
      if ((emp.compDayBalance || 0) < leaveForm.hours) {
        toast.error(`代休餘額不足！目前餘額：${emp.compDayBalance || 0}小時，申請：${leaveForm.hours}小時`);
        return;
      }
    }

    const newRecord: LeaveRecord = {
      id: Date.now().toString(), employeeId: leaveForm.employeeId,
      employeeName: emp.name, leaveType: leaveForm.leaveType,
      startDate: leaveForm.startDate, endDate: leaveForm.endDate,
      hours: leaveForm.hours, reason: leaveForm.reason,
      status: '待審核', createdAt: new Date().toISOString(),
    };
    saveLeaveRecords([...leaveRecords, newRecord]);
    toast.success('請假申請已提交');
    setShowLeaveForm(false);
    setLeaveForm({ employeeId: '', leaveType: '特代休', startDate: new Date().toISOString().split('T')[0], endDate: new Date().toISOString().split('T')[0], hours: 8, reason: '' });
  };

  const handleApproveLeave = (id: string) => {
    const record = leaveRecords.find((r) => r.id === id);
    if (!record) { toast.error('記錄不存在'); return; }

    // 如果核准特代休
    if (record.leaveType === '特代休') {
      const isAutoGenerated = (record as any).isAutoGenerated;
      const updatedEmps = employees.map((e) => {
        if (e.id === record.employeeId) {
          // 自動轉入的特代休：增加代休餘額
          // 手動申請的特代休：扣除代休餘額
          const change = isAutoGenerated ? record.hours : -(record.hours);
          return { ...e, compDayBalance: (e.compDayBalance || 0) + change };
        }
        return e;
      });
      localStorage.setItem('employees', JSON.stringify(updatedEmps));
      setEmployees(updatedEmps);
    }

    const updated = leaveRecords.map((r) => r.id === id ? { ...r, status: '已核准' as const } : r);
    saveLeaveRecords(updated);
    
    // 發送同步消息
    try {
      syncClient?.sendSync({
        type: 'leave',
        action: 'update',
        data: {
          id,
          status: '已核准',
          employeeId: record.employeeId,
          leaveType: record.leaveType,
        },
      });
    } catch (error) {
      console.error('[Sync] Failed to send leave approval:', error);
    }
    
    const isAutoGenerated = (record as any).isAutoGenerated && record.leaveType === '特代休';
    toast.success(isAutoGenerated ? '已核准，代休餘額已增加' : '已核准');
  };

  const handleRejectLeave = (id: string) => {
    const record = leaveRecords.find((r) => r.id === id);
    const updated = leaveRecords.map((r) => r.id === id ? { ...r, status: '已駁回' as const } : r);
    saveLeaveRecords(updated);
    
    // 發送同步消息
    if (record) {
      try {
        syncClient?.sendSync({
          type: 'leave',
          action: 'update',
          data: {
            id,
            status: '已駁回',
            employeeId: record.employeeId,
            leaveType: record.leaveType,
          },
        });
      } catch (error) {
        console.error('[Sync] Failed to send leave rejection:', error);
      }
    }
    
    toast.success('已駁回');
  };

  const handleRevokeLeave = (id: string) => {
    const record = leaveRecords.find((r) => r.id === id);
    if (!record) { toast.error('記錄不存在'); return; }

    // 如果是特代休，需要扣回代休餘額
    if (record.leaveType === '特代休') {
      const isAutoGenerated = (record as any).isAutoGenerated;
      const updatedEmps = employees.map((e) => {
        if (e.id === record.employeeId) {
          // 自動轉入的特代休：扣除代休餘額
          // 手動申請的特代休：增加代休餘額（因為原本是扣除的）
          const change = isAutoGenerated ? -(record.hours) : record.hours;
          return { ...e, compDayBalance: (e.compDayBalance || 0) + change };
        }
        return e;
      });
      localStorage.setItem('employees', JSON.stringify(updatedEmps));
      setEmployees(updatedEmps);
    }

    // 恢復到待審核狀態
    const updated = leaveRecords.map((r) => r.id === id ? { ...r, status: '待審核' as const } : r);
    saveLeaveRecords(updated);
    toast.success('已撤銷核准，恢復為待審核狀態');
  };

  const handleSubmitOvertime = () => {
    if (!overtimeForm.employeeId) { toast.error('請選擇員工'); return; }
    const emp = employees.find((e) => e.id === overtimeForm.employeeId);
    if (!emp) { toast.error('員工不存在'); return; }
    if (emp.employeeType !== '正職') { toast.error('僅正職人員可轉代休'); return; }

    const overtime = overtimeForm.actualHours - overtimeForm.scheduledHours;
    if (overtime <= 0) { toast.error('實際工時未超過排定工時'); return; }

    const convertHours = overtime > 8 ? overtime - 8 : 0;
    const compDayHours = overtime >= 8 ? overtime - 8 : 0;

    // 超時8小時以上的部分轉代休
    if (compDayHours > 0) {
      const updatedEmps = employees.map((e) => {
        if (e.id === overtimeForm.employeeId) {
          return { ...e, compDayBalance: (e.compDayBalance || 0) + compDayHours };
        }
        return e;
      });
      localStorage.setItem('employees', JSON.stringify(updatedEmps));
      setEmployees(updatedEmps);
    }

    const newRecord: OvertimeRecord = {
      id: Date.now().toString(), employeeId: overtimeForm.employeeId,
      employeeName: emp.name, date: overtimeForm.date,
      scheduledHours: overtimeForm.scheduledHours, actualHours: overtimeForm.actualHours,
      overtimeHours: overtime,
      convertedToCompDay: compDayHours > 0, compDayHours,
    };
    saveOvertimeRecords([...overtimeRecords, newRecord]);
    toast.success(compDayHours > 0 ? `已記錄加班，超時${compDayHours}小時已轉入代休` : '已記錄加班');
    setShowOvertimeForm(false);
    setOvertimeForm({ employeeId: '', date: new Date().toISOString().split('T')[0], scheduledHours: 8, actualHours: 10 });
  };

  const getCompDaySummary = () => {
    return employees.filter((e) => e.employeeType === '正職').map((emp) => {
      const totalEarned = overtimeRecords.filter((r) => r.employeeId === emp.id && r.convertedToCompDay).reduce((t, r) => t + r.compDayHours, 0);
      const totalUsed = leaveRecords.filter((r) => r.employeeId === emp.id && r.leaveType === '特代休' && r.status === '已核准').reduce((t, r) => t + r.hours, 0);
      return { ...emp, totalEarned, totalUsed, balance: emp.compDayBalance || 0 };
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case '待審核': return 'bg-[#fff3cd] text-[#856404] border border-[#ffc107]';
      case '已核准': return 'bg-[#d4edda] text-[#155724] border border-[#28a745]';
      case '已駁回': return 'bg-[#f8d7da] text-[#721c24] border border-[#dc3545]';
      default: return '';
    }
  };

  if (!user) return null;

  return (
    <SystemLayout activeMenu="scheduling" activeSubMenu="/leave-management">
      <div className="max-w-full mx-auto">
        {/* 標題區 */}
        <Card className="rounded-t-lg border-0 glass-card">
          <CardHeader className="pb-3 border-b border-blue-500/20">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg text-blue-600">休假管理</CardTitle>
              <div className="flex gap-2">
                <Button
                  variant={viewMode === 'leave' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('leave')}
                  className="text-xs"
                >
                  請假管理
                </Button>
                <Button
                  variant={viewMode === 'overtime' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('overtime')}
                  className="text-xs"
                >
                  加班/轉代休
                </Button>
                <Button
                  variant={viewMode === 'compDay' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('compDay')}
                  className="text-xs"
                >
                  代休餘額總覽
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* ===== 請假管理 ===== */}
        {viewMode === 'leave' && (
          <>
            <div className="bg-[#f0f0f0] border border-[#999] border-t-0 px-3 py-2 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#333] font-bold">假別類型：</span>
                {LEAVE_TYPES.map((lt) => (
                  <span key={lt.value} className="flex items-center gap-1 text-[10px]">
                    <span className={`inline-block w-2.5 h-2.5 rounded-sm ${lt.color}`}></span>
                    <span className="text-[#333]">{lt.label}</span>
                  </span>
                ))}
              </div>
              <Button
                onClick={() => setShowLeaveForm(true)}
                size="sm"
                className="text-xs"
              >
                + 新增請假
              </Button>
            </div>

            {showLeaveForm && (
              <div className="bg-[#fffff0] border border-[#999] border-t-0 p-4">
                <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d8d8d8] px-3 py-2 mb-3 border border-[#ccc]">
                  <h3 className="text-xs font-bold text-[#333]">新增請假申請</h3>
                </div>
                <div className="grid grid-cols-3 gap-3 mb-3 text-[11px]">
                  <div>
                    <label className="block text-[10px] text-[#666] mb-1">員工 *</label>
                    <Select value={leaveForm.employeeId} onValueChange={(value) => setLeaveForm({...leaveForm, employeeId: value})}>
                      <SelectTrigger className="w-full h-8 text-xs">
                        <SelectValue placeholder="請選擇" />
                      </SelectTrigger>
                      <SelectContent>
                        {employees.filter((e) => e.status === 'active').map((e) => (
                          <SelectItem key={e.id} value={e.id}>
                            {e.name} ({e.id}) - {e.employeeType}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#666] mb-1">假別 *</label>
                    <Select value={leaveForm.leaveType} onValueChange={(value) => setLeaveForm({...leaveForm, leaveType: value})}>
                      <SelectTrigger className="w-full h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LEAVE_TYPES.map((lt) => (
                          <SelectItem key={lt.value} value={lt.value}>
                            {lt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#666] mb-1">時數</label>
                    <input type="number" value={leaveForm.hours} onChange={(e) => setLeaveForm({...leaveForm, hours: Number(e.target.value)})} className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#666] mb-1">開始日期</label>
                    <DatePicker
                      value={leaveForm.startDate ? new Date(leaveForm.startDate) : undefined}
                      onChange={(date) => setLeaveForm({...leaveForm, startDate: date ? toLocalDateString(date) : ''})}
                      placeholder="選擇開始日期"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#666] mb-1">結束日期</label>
                    <DatePicker
                      value={leaveForm.endDate ? new Date(leaveForm.endDate) : undefined}
                      onChange={(date) => setLeaveForm({...leaveForm, endDate: date ? toLocalDateString(date) : ''})}
                      placeholder="選擇結束日期"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#666] mb-1">事由</label>
                    <input type="text" value={leaveForm.reason} onChange={(e) => setLeaveForm({...leaveForm, reason: e.target.value})} className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" placeholder="請輸入請假事由" />
                  </div>
                </div>
                {leaveForm.leaveType === '特代休' && leaveForm.employeeId && (
                  <div className="bg-[#e8f4fd] border border-[#b8daff] rounded-sm px-3 py-2 mb-3 text-[11px] text-[#004085]">
                    目前代休餘額：{employees.find((e) => e.id === leaveForm.employeeId)?.compDayBalance || 0} 小時
                  </div>
                )}
                <div className="flex gap-2">
                  <Button
                    onClick={handleSubmitLeave}
                    size="sm"
                    className="text-xs"
                  >
                    提交
                  </Button>
                  <Button
                    onClick={() => setShowLeaveForm(false)}
                    variant="outline"
                    size="sm"
                    className="text-xs"
                  >
                    取消
                  </Button>
                </div>
              </div>
            )}

            <div className="bg-white border border-[#999] border-t-0 overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0]">
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">員工</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-center">假別</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">開始日期</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">結束日期</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-right">時數</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">事由</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-center">狀態</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-center">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {leaveRecords.length === 0 ? (
                    <tr><td colSpan={8} className="border border-[#ccc] px-4 py-6 text-center text-[#999]">暫無請假記錄</td></tr>
                  ) : (
                    leaveRecords.map((r, idx) => {
                      const lt = LEAVE_TYPES.find((t) => t.value === r.leaveType);
                      const isAutoGenerated = (r as any).isAutoGenerated;
                      return (
                        <tr key={r.id} className={`hover:bg-[#e8f0ff] ${isAutoGenerated ? 'bg-[#e8f5ff] border-l-4 border-l-[#007bff]' : idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}>
                          <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">
                            <div className="flex items-center gap-1">
                              {isAutoGenerated && <span className="text-[9px] bg-[#007bff] text-white px-1.5 py-0.5 rounded-sm font-bold">自動</span>}
                              <span>{r.employeeName} ({r.employeeId})</span>
                            </div>
                          </td>
                          <td className="border border-[#ccc] px-3 py-1.5 text-center">
                            <span className={`px-2 py-0.5 rounded-sm text-[10px] text-white font-medium ${lt?.color || 'bg-[#6c757d]'}`}>{r.leaveType}</span>
                          </td>
                          <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.startDate}</td>
                          <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.endDate}</td>
                          <td className="border border-[#ccc] px-3 py-1.5 text-right font-mono text-[#333]">{r.hours}h</td>
                          <td className="border border-[#ccc] px-3 py-1.5 text-[#333] text-[10px]">{r.reason || '-'}</td>
                          <td className="border border-[#ccc] px-3 py-1.5 text-center">
                            <span className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${getStatusColor(r.status)}`}>{r.status}</span>
                          </td>
                          <td className="border border-[#ccc] px-3 py-1.5 text-center">
                            {r.status === '待審核' && (
                              <div className="flex gap-1 justify-center">
                                <Button
                                  onClick={() => handleApproveLeave(r.id)}
                                  size="sm"
                                  className="text-[10px] h-6 px-2"
                                >
                                  核准
                                </Button>
                                <Button
                                  onClick={() => handleRejectLeave(r.id)}
                                  variant="destructive"
                                  size="sm"
                                  className="text-[10px] h-6 px-2"
                                >
                                  駁回
                                </Button>
                              </div>
                            )}
                            {r.status === '已核准' && (
                              <Button
                                onClick={() => handleRevokeLeave(r.id)}
                                variant="secondary"
                                size="sm"
                                className="text-[10px] h-6 px-2"
                              >
                                撤銷
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ===== 加班/轉代休 ===== */}
        {viewMode === 'overtime' && (
          <>
            <div className="bg-[#f0f0f0] border border-[#999] border-t-0 px-3 py-2 flex items-center justify-between">
              <span className="text-xs text-[#333] font-bold">正職考勤 - 超時8小時轉代休</span>
              <Button
                onClick={() => setShowOvertimeForm(true)}
                size="sm"
                className="text-xs"
              >
                + 新增加班記錄
              </Button>
            </div>

            <div className="bg-[#e8f4fd] border border-[#b8daff] border-t-0 px-3 py-2 text-[11px] text-[#004085]">
              <strong>規則說明：</strong>正職人員當日實際工時超過排定工時8小時以上的部分，自動轉入代休餘額。例如排定8小時，實際工作12小時，超時4小時（12-8=4），其中超過8小時的部分（4小時）轉為代休。
            </div>

            {showOvertimeForm && (
              <div className="bg-[#fffff0] border border-[#999] border-t-0 p-4">
                <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d8d8d8] px-3 py-2 mb-3 border border-[#ccc]">
                  <h3 className="text-xs font-bold text-[#333]">新增加班記錄</h3>
                </div>
                <div className="grid grid-cols-4 gap-3 mb-3 text-[11px]">
                  <div>
                    <label className="block text-[10px] text-[#666] mb-1">正職員工 *</label>
                    <Select value={overtimeForm.employeeId} onValueChange={(value) => setOvertimeForm({...overtimeForm, employeeId: value})}>
                      <SelectTrigger className="w-full h-8 text-xs">
                        <SelectValue placeholder="請選擇" />
                      </SelectTrigger>
                      <SelectContent>
                        {employees.filter((e) => e.employeeType === '正職' && e.status === 'active').map((e) => (
                          <SelectItem key={e.id} value={e.id}>
                            {e.name} ({e.id})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#666] mb-1">日期</label>
                    <DatePicker
                      value={overtimeForm.date ? new Date(overtimeForm.date) : undefined}
                      onChange={(date) => setOvertimeForm({...overtimeForm, date: date ? toLocalDateString(date) : ''})}
                      placeholder="選擇日期"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#666] mb-1">排定工時</label>
                    <input type="number" value={overtimeForm.scheduledHours} onChange={(e) => setOvertimeForm({...overtimeForm, scheduledHours: Number(e.target.value)})} className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#666] mb-1">實際工時</label>
                    <input type="number" value={overtimeForm.actualHours} onChange={(e) => setOvertimeForm({...overtimeForm, actualHours: Number(e.target.value)})} className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" />
                  </div>
                </div>
                {overtimeForm.actualHours > overtimeForm.scheduledHours && (
                  <div className="bg-[#fff3cd] border border-[#ffc107] rounded-sm px-3 py-2 mb-3 text-[11px] text-[#856404]">
                    超時 {overtimeForm.actualHours - overtimeForm.scheduledHours} 小時
                    {(overtimeForm.actualHours - overtimeForm.scheduledHours) > 0 && (
                      <span className="ml-2 font-bold">
                        → 轉代休 {overtimeForm.actualHours - overtimeForm.scheduledHours} 小時
                      </span>
                    )}
                  </div>
                )}
                <div className="flex gap-2">
                  <Button
                    onClick={handleSubmitOvertime}
                    size="sm"
                    className="text-xs"
                  >
                    提交
                  </Button>
                  <Button
                    onClick={() => setShowOvertimeForm(false)}
                    variant="outline"
                    size="sm"
                    className="text-xs"
                  >
                    取消
                  </Button>
                </div>
              </div>
            )}

            <div className="bg-white border border-[#999] border-t-0 overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0]">
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">員工</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">日期</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-right">排定工時</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-right">實際工時</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-right">超時</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-center">轉代休</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-right">代休時數</th>
                  </tr>
                </thead>
                <tbody>
                  {overtimeRecords.length === 0 ? (
                    <tr><td colSpan={7} className="border border-[#ccc] px-4 py-6 text-center text-[#999]">暫無加班記錄</td></tr>
                  ) : (
                    overtimeRecords.map((r, idx) => (
                      <tr key={r.id} className={`hover:bg-[#e8f0ff] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}>
                        <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.employeeName} ({r.employeeId})</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.date}</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-right font-mono text-[#333]">{r.scheduledHours}h</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-right font-mono text-[#333]">{r.actualHours}h</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-right font-mono text-[#cc0000] font-bold">{r.overtimeHours}h</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-center">
                          {r.convertedToCompDay ? <span className="text-[10px] bg-[#28a745] text-white px-2 py-0.5 rounded-sm">已轉換</span> : <span className="text-[10px] text-[#999]">-</span>}
                        </td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-right font-mono text-[#333]">{r.compDayHours > 0 ? `${r.compDayHours}h` : '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ===== 代休餘額總覽 ===== */}
        {viewMode === 'compDay' && (
          <>
            <div className="bg-[#f0f0f0] border border-[#999] border-t-0 px-3 py-2">
              <span className="text-xs text-[#333] font-bold">正職人員代休餘額總覽</span>
            </div>
            <div className="bg-[#e8f4fd] border border-[#b8daff] border-t-0 px-3 py-2 text-[11px] text-[#004085]">
              代休餘額 = 累計加班轉代休時數 - 已使用特代休時數
            </div>
            <div className="bg-white border border-[#999] border-t-0 overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0]">
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">員工編號</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">姓名</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">職位</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-right">累計加班轉代休</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-right">已使用代休</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-right">代休餘額</th>
                  </tr>
                </thead>
                <tbody>
                  {getCompDaySummary().length === 0 ? (
                    <tr><td colSpan={6} className="border border-[#ccc] px-4 py-6 text-center text-[#999]">暫無正職人員資料</td></tr>
                  ) : (
                    getCompDaySummary().map((emp, idx) => (
                      <tr key={emp.id} className={`hover:bg-[#e8f0ff] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}>
                        <td className="border border-[#ccc] px-3 py-1.5 text-[#333] font-mono">{emp.id}</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{emp.name}</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{emp.position}</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-right font-mono text-[#28a745] font-bold">{emp.totalEarned}h</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-right font-mono text-[#dc3545] font-bold">{emp.totalUsed}h</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-right font-mono text-[#333] font-bold text-sm">{emp.balance}h</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2 text-[10px] text-[#666]">
          {viewMode === 'leave' && `請假記錄：共 ${leaveRecords.length} 筆`}
          {viewMode === 'overtime' && `加班記錄：共 ${overtimeRecords.length} 筆`}
          {viewMode === 'compDay' && `正職人員：共 ${getCompDaySummary().length} 位`}
        </div>
      </div>
    </SystemLayout>
  );
}
