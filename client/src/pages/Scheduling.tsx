/**
 * 排班管理頁面 - 依勞基法制度
 * 仿原始考勤系統排班畫面：
 * - 每日顯示日期/星期、建議工時範圍、實際工時
 * - 每位員工有班別選擇格（正常班、公出、FC支援、FC駐店輔導、休息日公出、休上班、休息日FC支援等）
 * - 假別可直接帶入排班（特代休、病假、事假、公出、喪假、生理假）
 * - 國定假日醒目標示、加班費自動計算
 */
import { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import { useSyncReceiver } from '@/lib/useSyncReceiver';
import { useEditLock } from '@/lib/useEditLock';
import { useSyncClient } from '@/lib/syncClient';
import SystemLayout from '@/components/SystemLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  isNationalHoliday,
  getDayTypeByLaw,
  calculateOvertimePay,
  validateScheduleByLaw,
  LABOR_LAW_2026,
  getZones,
  getStoresByZone,
  type Zone,
  type Store,
} from '@/lib/holidays';

interface Employee {
  id: string;
  name: string;
  position: string;
  employeeType?: string;
  hourlyRate: number;
  department?: string;
  storeId?: string;
  monthlySalary?: number;
  compDayBalance?: number;
}

interface ScheduleEntry {
  employeeId: string;
  date: string;
  storeId?: string;
  shiftType: string;
  startTime: string;
  endTime: string;
  hours: number;
  dayType?: string;
  isLeave?: boolean;
}

const SHIFT_TYPES = [
  { value: '正常班', label: '正常班', color: '#333', needsTime: true },
  { value: '公出', label: '公出', color: '#0066cc', needsTime: true },
  { value: 'FC烈嶼', label: 'FC烈嶼', color: '#6633cc', needsTime: true, isSupportShift: true },
  { value: 'FC小金', label: 'FC小金', color: '#6633cc', needsTime: true, isSupportShift: true },
  { value: 'FC駐店輔導', label: 'FC駐店輔導', color: '#cc6600', needsTime: true },
  { value: '休息日公出', label: '休息日公出', color: '#cc3300', needsTime: true },
  { value: '休上班', label: '休上班', color: '#993300', needsTime: true },
  { value: '休息日FC支援', label: '休息日FC支援', color: '#660099', needsTime: true },
];

const LEAVE_TYPES = [
  { value: '例假日', label: '例假日', color: '#cc0000', needsTime: false },
  { value: '休假日', label: '休假日', color: '#0055aa', needsTime: false },
  { value: '特代休', label: '特代休', color: '#008800', needsTime: false },
  { value: '病假', label: '病假', color: '#cc6600', needsTime: false },
  { value: '事假', label: '事假', color: '#996600', needsTime: false },
  { value: '喪假', label: '喪假', color: '#333333', needsTime: false },
  { value: '生理假', label: '生理假', color: '#cc0066', needsTime: false },
];

const ALL_TYPES = [...SHIFT_TYPES, ...LEAVE_TYPES];

export default function Scheduling() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedWorkType, setSelectedWorkType] = useState('全部');
  const [editingCell, setEditingCell] = useState<string | null>(null);
  const [editShiftType, setEditShiftType] = useState('正常班');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [showCostTable, setShowCostTable] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [showWarnings, setShowWarnings] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  const [selectedZone, setSelectedZone] = useState('');
  const [selectedStore, setSelectedStore] = useState('');
  const [zones, setZonesState] = useState<Zone[]>([]);
  const [filteredStores, setFilteredStores] = useState<Store[]>([]);
  const [draggedSchedule, setDraggedSchedule] = useState<ScheduleEntry | null>(null);
  const [deviceId] = useState(() => `device-${Math.random().toString(36).substr(2, 9)}`);
  const syncClient = useSyncClient(user?.id || '', deviceId);
  const weekKey = useMemo(() => `scheduling-week-${weekOffset}`, [weekOffset]);
  const { lockState, acquireLock, releaseLock } = useEditLock(weekKey, user?.id || '', deviceId);

  useEffect(() => {
    if (editingCell && !lockState.isLocked) {
      acquireLock();
    }
  }, [editingCell, acquireLock, lockState.isLocked]);

  useEffect(() => {
    return () => {
      if (editingCell) {
        releaseLock();
      }
    };
  }, [editingCell, releaseLock]);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) { setLocation('/login'); return; }
    setUser(currentUser);
    const emps: Employee[] = JSON.parse(localStorage.getItem('employees') || '[]');
    setEmployees(emps);
    let scheds: ScheduleEntry[] = JSON.parse(localStorage.getItem('schedules') || '[]');
    scheds = scheds.map(s => ({
      ...s,
      storeId: s.storeId || 's1'
    }));
    localStorage.setItem('schedules', JSON.stringify(scheds));
    setSchedules(scheds);
    const z = getZones();
    setZonesState(z);
    if (z.length > 0) {
      setSelectedZone(z[0].id);
      const fs = getStoresByZone(z[0].id);
      setFilteredStores(fs);
      if (fs.length > 0) setSelectedStore(fs[0].id);
    }
  }, [setLocation]);

  useEffect(() => {
    if (selectedZone) {
      const fs = getStoresByZone(selectedZone);
      setFilteredStores(fs);
      if (fs.length > 0 && !fs.find(s => s.id === selectedStore)) setSelectedStore(fs[0].id);
    }
  }, [selectedZone]);

  const handleDragStart = (e: React.DragEvent, schedule: ScheduleEntry) => {
    if (schedule.startTime && schedule.endTime) {
      setDraggedSchedule(schedule);
      e.dataTransfer.effectAllowed = 'copy';
    } else {
      e.preventDefault();
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent, empId: string, date: Date) => {
    e.preventDefault();
    if (!draggedSchedule) return;
    
    const dateStr = fmtDate(date);
    const newSchedule: ScheduleEntry = {
      ...draggedSchedule,
      employeeId: empId,
      date: dateStr,
      storeId: selectedStore
    };
    
    const updated = schedules.map(s => 
      s.employeeId === empId && s.date === dateStr ? newSchedule : s
    );
    
    if (!updated.find(s => s.employeeId === empId && s.date === dateStr)) {
      updated.push(newSchedule);
    }
    
    setSchedules(updated);
    localStorage.setItem('schedules', JSON.stringify(updated));
    setDraggedSchedule(null);
  };

  const approvedLeaves = useMemo(() => {
    const records = JSON.parse(localStorage.getItem('leave_records') || '[]');
    return records.filter((r: any) => r.status === '已核准');
  }, [schedules]);

  const weekDates = useMemo(() => {
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - now.getDay() + 1 + weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [weekOffset]);

  const weekRangeStr = useMemo(() => {
    const fmt = (d: Date) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    return `${fmt(weekDates[0])}~${fmt(weekDates[6])}`;
  }, [weekDates]);

  const dayNames = ['(一)', '(二)', '(三)', '(四)', '(五)', '(六)', '(日)'];

  const fmtDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fmtDateSlash = (d: Date) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;

  const getScheduleForCell = (empId: string, date: Date) => {
    const dateStr = fmtDate(date);
    if (selectedStore) {
      return schedules.find(s => s.employeeId === empId && s.date === dateStr && s.storeId === selectedStore);
    } else {
      return schedules.find(s => s.employeeId === empId && s.date === dateStr);
    }
  };

  const getSmartDayType = (date: Date): { type: string; label: string; isHoliday: boolean; holidayName?: string } => {
    const dateStr = fmtDate(date);
    const holiday = isNationalHoliday(dateStr);
    const lawType = getDayTypeByLaw(dateStr);
    if (holiday) return { type: 'national_holiday', label: '國定假日', isHoliday: true, holidayName: holiday.name };
    if (lawType === 'holiday') return { type: 'holiday', label: '例假日', isHoliday: true };
    if (lawType === 'restday') return { type: 'restday', label: '休息日', isHoliday: false };
    return { type: 'workday', label: '工作日', isHoliday: false };
  };

  const calculateHours = (start: string, end: string): number => {
    if (!start || !end) return 0;
    const startParts = start.trim().split(':');
    const endParts = end.trim().split(':');
    if (startParts.length !== 2 || endParts.length !== 2) return 0;
    const [sh, sm] = startParts.map(Number);
    const [eh, em] = endParts.map(Number);
    if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return 0;
    let hours = eh + em / 60 - (sh + sm / 60);
    if (hours < 0) hours += 24;
    return Math.round(hours * 10) / 10;
  };

  const handleSaveCell = (empId: string, date: Date) => {
    const dateStr = fmtDate(date);
    const shiftDef = ALL_TYPES.find(t => t.value === editShiftType);
    const isLeave = LEAVE_TYPES.some(l => l.value === editShiftType);
    const hours = shiftDef?.needsTime ? calculateHours(editStart, editEnd) : 0;

    const newSchedules = schedules.filter(s => !(s.employeeId === empId && s.date === dateStr));
    const employee = employees.find(e => e.id === empId);
    newSchedules.push({
      employeeId: empId,
      date: dateStr,
      storeId: employee?.storeId || selectedStore,
      shiftType: editShiftType,
      startTime: shiftDef?.needsTime ? editStart : '',
      endTime: shiftDef?.needsTime ? editEnd : '',
      hours,
      isLeave,
    });
    setSchedules(newSchedules);
    localStorage.setItem('schedules', JSON.stringify(newSchedules));
    setEditingCell(null);
    toast.success('排班已保存');
  };

  const handleDeleteCell = (empId: string, date: Date) => {
    const dateStr = fmtDate(date);
    const newSchedules = schedules.filter(s => !(s.employeeId === empId && s.date === dateStr));
    setSchedules(newSchedules);
    localStorage.setItem('schedules', JSON.stringify(newSchedules));
    setEditingCell(null);
    toast.success('班表已清除');
  };

  const filteredEmps = employees.filter(emp => {
    if (selectedWorkType === '全部') return true;
    if (selectedWorkType === '正職') return emp.employeeType !== '時薪制人員' && emp.employeeType !== '時薪制' && emp.employeeType !== 'parttime';
    if (selectedWorkType === '時薪') return emp.employeeType === '時薪制人員' || emp.employeeType === '時薪制' || emp.employeeType === 'parttime';
    return true;
  });

  const getEmployeeWeekHours = (empId: string) => {
    return weekDates.reduce((sum, date) => {
      const schedule = getScheduleForCell(empId, date);
      return sum + (schedule?.hours || 0);
    }, 0);
  };

  const weekWarnings = useMemo(() => {
    const warnings: string[] = [];
    filteredEmps.forEach(emp => {
      const weekHours = getEmployeeWeekHours(emp.id);
      if (weekHours > LABOR_LAW_2026.regularHoursPerWeek) {
        warnings.push(`${emp.name} 本週工時 ${weekHours.toFixed(1)} 小時，超過法定 ${LABOR_LAW_2026.regularHoursPerWeek} 小時`);
      }
    });
    return warnings;
  }, [filteredEmps, weekDates, schedules]);

  return (
    <SystemLayout>
      <div className="p-6 space-y-6 animate-fade-in">
        {/* 標題卡片 */}
        <Card className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-2 border-blue-500/30">
          <CardHeader>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              排班作業（依勞基法制度）
            </CardTitle>
          </CardHeader>
        </Card>

        {/* 控制面板 */}
        <Card className="border-2 border-blue-500/30 bg-white/80 backdrop-blur-sm">
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* 區域選擇 */}
              <div>
                <label className="text-sm font-semibold text-slate-700 mb-2 block">區域</label>
                <Select value={selectedZone} onValueChange={setSelectedZone}>
                  <SelectTrigger className="border-2 border-blue-500/30">
                    <SelectValue placeholder="選擇區域" />
                  </SelectTrigger>
                  <SelectContent>
                    {zones.map(zone => (
                      <SelectItem key={zone.id} value={zone.id}>{zone.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 門市選擇 */}
              <div>
                <label className="text-sm font-semibold text-slate-700 mb-2 block">門市</label>
                <Select value={selectedStore} onValueChange={setSelectedStore}>
                  <SelectTrigger className="border-2 border-blue-500/30">
                    <SelectValue placeholder="選擇門市" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredStores.map(store => (
                      <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 員工類型篩選 */}
              <div>
                <label className="text-sm font-semibold text-slate-700 mb-2 block">員工類型</label>
                <Select value={selectedWorkType} onValueChange={setSelectedWorkType}>
                  <SelectTrigger className="border-2 border-blue-500/30">
                    <SelectValue placeholder="選擇類型" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="全部">全部</SelectItem>
                    <SelectItem value="正職">正職</SelectItem>
                    <SelectItem value="時薪">時薪</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 週次導航 */}
              <div>
                <label className="text-sm font-semibold text-slate-700 mb-2 block">週次</label>
                <div className="flex gap-2">
                  <Button onClick={() => setWeekOffset(weekOffset - 1)} variant="outline" className="flex-1">
                    上週
                  </Button>
                  <Button onClick={() => setWeekOffset(weekOffset + 1)} variant="outline" className="flex-1">
                    下週
                  </Button>
                </div>
              </div>
            </div>

            {/* 操作按鈕 */}
            <div className="flex gap-2 flex-wrap">
              <Button onClick={() => setShowCostTable(!showCostTable)} variant="outline">
                {showCostTable ? '隱藏' : '顯示'}費用表
              </Button>
              <Button onClick={() => setShowPrintPreview(!showPrintPreview)} variant="outline">
                {showPrintPreview ? '隱藏' : '顯示'}列印預覽
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 日期色彩說明 */}
        <Card className="border-2 border-blue-500/30 bg-white/80 backdrop-blur-sm">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4 flex-wrap text-sm">
              <span className="font-bold text-slate-700">日期色彩：</span>
              <span className="flex items-center gap-2"><span className="w-4 h-4 bg-red-500 rounded"></span> 國定假日</span>
              <span className="flex items-center gap-2"><span className="w-4 h-4 bg-red-100 border border-red-300 rounded"></span> 例假日</span>
              <span className="flex items-center gap-2"><span className="w-4 h-4 bg-blue-100 border border-blue-300 rounded"></span> 休息日</span>
              <span className="flex items-center gap-2"><span className="w-4 h-4 bg-white border border-slate-300 rounded"></span> 工作日</span>
            </div>
          </CardContent>
        </Card>

        {/* 勞基法合規警告 */}
        {weekWarnings.length > 0 && (
          <Card className="border-2 border-yellow-500/30 bg-yellow-50/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <span className="font-bold text-yellow-700">⚠ 勞基法合規警告 ({weekWarnings.length})</span>
                <Button onClick={() => setShowWarnings(!showWarnings)} variant="ghost" size="sm">
                  {showWarnings ? '收起' : '展開'}
                </Button>
              </div>
              {showWarnings && (
                <ul className="mt-4 space-y-2 text-yellow-700">
                  {weekWarnings.map((w, i) => <li key={i} className="flex items-start gap-2"><span>•</span> {w}</li>)}
                </ul>
              )}
            </CardContent>
          </Card>
        )}

        {/* 排班表格 */}
        <Card className="border-2 border-blue-500/30 bg-white/80 backdrop-blur-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-blue-50 to-purple-50">
                    <th className="border border-blue-200 px-4 py-2 text-left font-semibold text-slate-700">班別選擇</th>
                    <th className="border border-blue-200 px-4 py-2 text-left font-semibold text-slate-700">姓名</th>
                    {weekDates.map((date, i) => (
                      <th key={i} className="border border-blue-200 px-4 py-2 text-center font-semibold text-slate-700">
                        <div>{fmtDateSlash(date)}</div>
                        <div className="text-xs text-slate-600">{dayNames[i]}</div>
                      </th>
                    ))}
                    <th className="border border-blue-200 px-4 py-2 text-center font-semibold text-slate-700">工時小計</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmps.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="border border-blue-200 px-4 py-8 text-center text-slate-500">
                        暫無員工資料，請先至「員工資料」新增員工後再進行排班。
                      </td>
                    </tr>
                  ) : (
                    filteredEmps.map(emp => {
                      const weekHours = getEmployeeWeekHours(emp.id);
                      return (
                        <tr key={emp.id} className="hover:bg-blue-50/50 transition-colors">
                          <td className="border border-blue-200 px-4 py-2 font-mono text-slate-700">{emp.id}</td>
                          <td className="border border-blue-200 px-4 py-2 font-medium text-slate-700">{emp.name}</td>
                          {weekDates.map((date, di) => {
                            const schedule = getScheduleForCell(emp.id, date);
                            const cellKey = `${emp.id}-${fmtDate(date)}`;
                            return (
                              <td key={di} className="border border-blue-200 px-4 py-2 text-center cursor-pointer hover:bg-blue-100/50 transition-colors"
                                onClick={() => {
                                  setEditingCell(cellKey);
                                  setEditShiftType(schedule?.shiftType || '正常班');
                                  setEditStart(schedule?.startTime || '');
                                  setEditEnd(schedule?.endTime || '');
                                }}>
                                {editingCell === cellKey ? (
                                  <div className="space-y-2 p-2 bg-yellow-50 rounded">
                                    <Select value={editShiftType} onValueChange={setEditShiftType}>
                                      <SelectTrigger className="w-full h-8 text-xs">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {ALL_TYPES.map(t => (
                                          <SelectItem key={t.value} value={t.value}>
                                            {t.label}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    {ALL_TYPES.find(t => t.value === editShiftType)?.needsTime && (
                                      <div className="grid grid-cols-2 gap-1">
                                        <input type="time" value={editStart} onChange={e => setEditStart(e.target.value)}
                                          className="border border-blue-300 rounded px-2 py-1 text-xs" />
                                        <input type="time" value={editEnd} onChange={e => setEditEnd(e.target.value)}
                                          className="border border-blue-300 rounded px-2 py-1 text-xs" />
                                      </div>
                                    )}
                                    <div className="flex gap-1">
                                      <Button onClick={() => handleSaveCell(emp.id, date)} size="sm" className="flex-1 text-xs">確定</Button>
                                      <Button onClick={() => handleDeleteCell(emp.id, date)} size="sm" variant="destructive" className="text-xs">清除</Button>
                                      <Button onClick={() => setEditingCell(null)} size="sm" variant="outline" className="text-xs">取消</Button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="text-sm">
                                    {schedule ? (
                                      <div>
                                        <div className="font-semibold text-blue-600">{schedule.shiftType}</div>
                                        {schedule.startTime && schedule.endTime && (
                                          <div className="text-xs text-slate-600">{schedule.startTime} ~ {schedule.endTime}</div>
                                        )}
                                      </div>
                                    ) : (
                                      <span className="text-slate-400">-</span>
                                    )}
                                  </div>
                                )}
                              </td>
                            );
                          })}
                          <td className="border border-blue-200 px-4 py-2 text-center font-semibold text-blue-600">{weekHours.toFixed(1)}h</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </SystemLayout>
  );
}
