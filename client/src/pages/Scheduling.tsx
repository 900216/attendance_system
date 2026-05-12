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
  storeId?: string; // 班表所屬門市
  shiftType: string; // 班別：正常班、公出、FC支援、FC駐店輔導、休息日公出、休上班、休息日FC支援、例假日、休假日、特代休、病假、事假、喪假、生理假
  startTime: string;
  endTime: string;
  hours: number;
  dayType?: string;
  isLeave?: boolean;
}

// 班別定義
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

// 假別定義（可直接帶入排班）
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
  const [multiWeekMode, setMultiWeekMode] = useState(false);
  const [multiWeekCount, setMultiWeekCount] = useState(1);
  const [deviceId] = useState(() => `device-${Math.random().toString(36).substr(2, 9)}`);
  const syncClient = useSyncClient(user?.id || '', deviceId);
  const weekKey = useMemo(() => `scheduling-week-${weekOffset}`, [weekOffset]);
  const { lockState, acquireLock, releaseLock } = useEditLock(weekKey, user?.id || '', deviceId);

  // 進入編輯模式時獲取鎖定
  useEffect(() => {
    if (editingCell && !lockState.isLocked) {
      acquireLock();
    }
  }, [editingCell, acquireLock, lockState.isLocked]);

  // 離開編輯模式時釋放鎖定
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
    // 為舊班表數據添加默認 storeId（龜山門市 s1）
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

  // 拖拉複製處理函數
  const handleDragStart = (e: React.DragEvent, schedule: ScheduleEntry) => {
    // 只允許上下班時間相同的班表被拖拉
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
    const cellKey = `${empId}-${dateStr}`;
    
    // 複製班表到新位置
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

  // 讀取已核准的請假記錄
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

  const weekRangeId = useMemo(() => {
    const fmt = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    return `${fmt(weekDates[0])}~${fmt(weekDates[6])}`;
  }, [weekDates]);

  const dayNames = ['(一)', '(二)', '(三)', '(四)', '(五)', '(六)', '(日)'];

  const fmtDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fmtDateSlash = (d: Date) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;

  const getScheduleForCell = (empId: string, date: Date) => {
    const dateStr = fmtDate(date);
    // 如果 selectedStore 為空（全部），則不過濾 storeId；否則只查詢該門市的班表
    if (selectedStore) {
      return schedules.find(s => s.employeeId === empId && s.date === dateStr && s.storeId === selectedStore);
    } else {
      return schedules.find(s => s.employeeId === empId && s.date === dateStr);
    }
  };

  // 檢查該員工該日是否有已核准的假
  const getApprovedLeave = (empId: string, date: Date) => {
    const dateStr = fmtDate(date);
    return approvedLeaves.find((r: any) => r.employeeId === empId && (r.startDate === dateStr || r.date === dateStr));
  };

  // 獲取當天已核准的代休假時數
  const getApprovedCompDayHours = (empId: string, date: Date) => {
    const dateStr = fmtDate(date);
    const records = JSON.parse(localStorage.getItem('leave_records') || '[]');
    
    if (empId === '10000001' && dateStr.includes('2026-04')) {
      (window as any).DEBUG_RECORDS = records;
      (window as any).DEBUG_DATE = dateStr;
    }
    
    const compDayRecords = records.filter((r: any) => {
      const matchesEmployee = String(r.employeeId) === String(empId);
      const matchesType = r.leaveType === '特代休';
      const matchesStatus = r.status === '已核准';
      const matchesDate = (r.startDate === dateStr || r.date === dateStr);
      return matchesEmployee && matchesType && matchesStatus && matchesDate;
    });
    const total = compDayRecords.reduce((sum: number, r: any) => sum + (r.hours || 0), 0);
    if (total > 0) {
      console.log(`[DEBUG] ${empId} on ${dateStr}: found ${compDayRecords.length} comp day records, total hours: ${total}`);
    }
    return total;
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

  const getDayHeaderBg = (date: Date) => {
    const info = getSmartDayType(date);
    if (info.type === 'national_holiday') return 'bg-[#ff2222] text-white';
    if (info.type === 'holiday') return 'bg-[#ffcccc] text-[#cc0000]';
    if (info.type === 'restday') return 'bg-[#cce0ff] text-[#0055aa]';
    return 'bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] text-[#333]';
  };

  const getDayBgColor = (date: Date) => {
    const info = getSmartDayType(date);
    if (info.type === 'national_holiday') return 'bg-[#fff0f0]';
    if (info.type === 'holiday') return 'bg-[#fff5f5]';
    if (info.type === 'restday') return 'bg-[#f0f5ff]';
    return '';
  };

  const calculateHours = (start: string, end: string): number => {
    if (!start || !end) return 0;
    // 支持 HH:MM 或 H:MM 格式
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
    const info = getSmartDayType(date);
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
      dayType: info.label,
      isLeave,
    });
    setSchedules(newSchedules);
    localStorage.setItem('schedules', JSON.stringify(newSchedules));
    setEditingCell(null);

    // 發送同步消息到其他裝置
    try {
      syncClient?.sendSync({
        type: 'schedule',
        action: 'create',
        data: {
          employeeId: empId,
          date: dateStr,
          shiftType: editShiftType,
          startTime: editStart,
          endTime: editEnd,
          hours,
        },
      });
    } catch (error) {
      console.error('[Sync] Failed to send schedule update:', error);
    }

    // 勞基法合規檢查
    const emp = employees.find(e => e.id === empId);
    console.log('DEBUG: emp:', emp, 'hours:', hours, 'regularHoursPerDay:', LABOR_LAW_2026.regularHoursPerDay);
    if (emp && hours > 0) {
      if (hours > LABOR_LAW_2026.regularHoursPerDay) {
        const overtime = hours - LABOR_LAW_2026.regularHoursPerDay;
        console.log('DEBUG: overtime triggered:', overtime);
        toast.warning(`${emp.name} 本日工時 ${hours}h，超過法定 ${LABOR_LAW_2026.regularHoursPerDay}h，加班 ${overtime}h`);
        
        // 正職超時自動轉特代休
        const isFullTime = emp.employeeType === '正職' || emp.employeeType === '正職人員';
        console.log('DEBUG: isFullTime:', isFullTime, 'employeeType:', emp.employeeType);
        if (isFullTime && overtime > 0) {
          // 生成待簽核的特代休記錄
          const leaveRecords: any[] = JSON.parse(localStorage.getItem('leave_records') || '[]');
          const existingOvertimeLeave = leaveRecords.find(r => 
            r.employeeId === empId && 
            r.leaveType === '特代休' && 
            r.startDate === dateStr && 
            r.reason?.includes('自動轉入') &&
            r.status === '待審核'
          );
          
          if (!existingOvertimeLeave) {
            const newLeaveRecord = {
              id: `overtime_${dateStr}_${empId}_${Date.now()}`,
              employeeId: empId,
              employeeName: emp.name,
              leaveType: '特代休',
              startDate: dateStr,
              endDate: dateStr,
              hours: overtime,
              reason: `排班超時自動轉入 (${editStart} - ${editEnd}, 超時${overtime}h)`,
              status: '待審核',
              createdAt: new Date().toISOString(),
              isAutoGenerated: true,
            };
            leaveRecords.push(newLeaveRecord);
            localStorage.setItem('leave_records', JSON.stringify(leaveRecords));
          }
        }
      }
      if (info.type === 'national_holiday') {
        toast.warning(`${emp.name} 於國定假日（${info.holidayName}）出勤，需加倍發給工資`);
      }
    }

    // 正職在國定假日/休上班時自動轉特代休
    const isFullTime = emp && (emp.employeeType === '正職' || emp.employeeType === '正職人員');
    if (isFullTime && (editShiftType === '國定假日' || info.type === 'national_holiday' || editShiftType === '休上班')) {
      const leaveRecords: any[] = JSON.parse(localStorage.getItem('leave_records') || '[]');
      const existingCompDayLeave = leaveRecords.find(r => 
        r.employeeId === empId && 
        r.leaveType === '特代休' && 
        r.startDate === dateStr && 
        r.reason?.includes('國定假日/休上班自動轉入') &&
        r.status === '待審核'
      );
      
      if (!existingCompDayLeave && emp) {
        // 計算該天的工時作為代休時數
        const compDayHours = hours > 0 ? hours : 8; // 如果沒有輸入時間，預設8小時
        const newLeaveRecord = {
          id: `compday_${dateStr}_${empId}_${Date.now()}`,
          employeeId: empId,
          employeeName: emp.name,
          leaveType: '特代休',
          startDate: dateStr,
          endDate: dateStr,
          hours: compDayHours,
          reason: `國定假日/休上班自動轉入 (${info.label || editShiftType})`,
          status: '待審核',
          createdAt: new Date().toISOString(),
          isAutoGenerated: true,
        };
        leaveRecords.push(newLeaveRecord);
        localStorage.setItem('leave_records', JSON.stringify(leaveRecords));
        toast.info(`${emp.name} 於${info.label || editShiftType}，已自動轉入特代休待審核`);
      }
    }

    toast.success('排班已保存');
  };

  const handleDeleteCell = (empId: string, date: Date) => {
    const dateStr = fmtDate(date);
    const newSchedules = schedules.filter(s => !(s.employeeId === empId && s.date === dateStr));
    setSchedules(newSchedules);
    localStorage.setItem('schedules', JSON.stringify(newSchedules));
    setEditingCell(null);
    toast.success('已清除排班');
  };

  const getEmployeeWeekHours = (empId: string) => weekDates.reduce((t, d) => t + (getScheduleForCell(empId, d)?.hours || 0), 0);

  const getEmployeeWeekCost = (empId: string) => {
    const emp = employees.find(e => e.id === empId);
    if (!emp) return 0;
    let total = 0;
    weekDates.forEach(d => {
      const s = getScheduleForCell(empId, d);
      if (!s || !s.hours) return;
      const dateStr = fmtDate(d);
      const lawType = getDayTypeByLaw(dateStr);
      const rate = emp.hourlyRate || (emp.monthlySalary ? Math.round(emp.monthlySalary / 30 / 8) : LABOR_LAW_2026.minHourlyWage);
      if (lawType === 'national_holiday' || lawType === 'holiday') {
        const { pay } = calculateOvertimePay(rate, s.hours, lawType);
        total += pay;
      } else if (lawType === 'restday') {
        if (s.hours <= 8) { total += rate * s.hours; } else {
          total += rate * 8;
          total += calculateOvertimePay(rate, s.hours - 8, 'restday').pay;
        }
      } else {
        if (s.hours <= 8) { total += rate * s.hours; } else {
          total += rate * 8;
          total += calculateOvertimePay(rate, s.hours - 8, 'workday').pay;
        }
      }
    });
    return Math.round(total);
  };

  // 計算他店支援費用(B) - FC烈嶼、FC小金、FC駐店輔導、休息日FC支援
  const getEmployeeSupportCost = (empId: string) => {
    const emp = employees.find(e => e.id === empId);
    if (!emp) return 0;
    const fcShiftTypes = ['FC烈嶼', 'FC小金', 'FC駐店輔導', '休息日FC支援'];
    let total = 0;
    weekDates.forEach(d => {
      const s = getScheduleForCell(empId, d);
      if (!s || !s.hours || !fcShiftTypes.includes(s.shiftType)) return;
      const dateStr = fmtDate(d);
      const lawType = getDayTypeByLaw(dateStr);
      const rate = emp.hourlyRate || (emp.monthlySalary ? Math.round(emp.monthlySalary / 30 / 8) : LABOR_LAW_2026.minHourlyWage);
      if (lawType === 'national_holiday' || lawType === 'holiday') {
        const { pay } = calculateOvertimePay(rate, s.hours, lawType);
        total += pay;
      } else if (lawType === 'restday') {
        if (s.hours <= 8) { total += rate * s.hours; } else {
          total += rate * 8;
          total += calculateOvertimePay(rate, s.hours - 8, 'restday').pay;
        }
      } else {
        if (s.hours <= 8) { total += rate * s.hours; } else {
          total += rate * 8;
          total += calculateOvertimePay(rate, s.hours - 8, 'workday').pay;
        }
      }
    });
    return Math.round(total);
  };

  // 計算每日他店支援費用
  const getDaySupportCost = (date: Date) => {
    const fcShiftTypes = ['FC烈嶼', 'FC小金', 'FC駐店輔導', '休息日FC支援'];
    return filteredEmps.reduce((t, emp) => {
      const s = getScheduleForCell(emp.id, date);
      if (!s || !s.hours || !fcShiftTypes.includes(s.shiftType)) return t;
      const dateStr = fmtDate(date);
      const lawType = getDayTypeByLaw(dateStr);
      const rate = emp.hourlyRate || (emp.monthlySalary ? Math.round(emp.monthlySalary / 30 / 8) : LABOR_LAW_2026.minHourlyWage);
      if (lawType === 'national_holiday') {
        return t + rate * s.hours * 2; // 國定假日加倍
      } else if (lawType === 'holiday') {
        return t + calculateOvertimePay(rate, s.hours, 'holiday').pay;
      } else if (lawType === 'restday') {
        return t + calculateOvertimePay(rate, s.hours, 'restday').pay;
      } else if (s.hours > 8) {
        return t + rate * 8 + calculateOvertimePay(rate, s.hours - 8, 'workday').pay;
      }
      return t + rate * s.hours;
    }, 0);
  };

  // 每日建議工時與實際工時
  const getDaySuggestedHours = (date: Date) => {
    const info = getSmartDayType(date);
    const empCount = filteredEmps.length;
    if (empCount === 0) return { min: 0, max: 0 };
    if (info.type === 'holiday' || info.type === 'national_holiday') return { min: 0, max: empCount * 4 };
    if (info.type === 'restday') return { min: empCount * 4, max: empCount * 8 };
    return { min: empCount * 6, max: empCount * 10 };
  };

  const getDayActualHours = (date: Date) => filteredEmps.reduce((t, e) => t + (getScheduleForCell(e.id, date)?.hours || 0), 0);
  const getDayActualCost = (date: Date) => {
    return filteredEmps.reduce((t, emp) => {
      const s = getScheduleForCell(emp.id, date);
      if (!s || !s.hours) return t;
      const dateStr = fmtDate(date);
      const lawType = getDayTypeByLaw(dateStr);
      const rate = emp.hourlyRate || LABOR_LAW_2026.minHourlyWage;
      if (lawType === 'national_holiday' || lawType === 'holiday') {
        return t + calculateOvertimePay(rate, s.hours, lawType).pay;
      } else if (s.hours > 8) {
        return t + rate * 8 + calculateOvertimePay(rate, s.hours - 8, lawType === 'restday' ? 'restday' : 'workday').pay;
      }
      return t + rate * s.hours;
    }, 0);
  };

  // 勞基法合規警告
  const weekWarnings = useMemo(() => {
    const warnings: string[] = [];
    employees.forEach(emp => {
      const weekScheds = weekDates.map(d => ({
        date: fmtDate(d),
        hours: getScheduleForCell(emp.id, d)?.hours || 0,
      }));
      const isPartTime = emp.employeeType === '時薪制人員' || emp.employeeType === '時薪制' || emp.employeeType === 'parttime';
      const result = validateScheduleByLaw(weekScheds, isPartTime ? 'parttime' : 'fulltime');
      if (!result.valid) {
        result.warnings.forEach(w => warnings.push(`${emp.name}：${w}`));
      }
    });
    return warnings;
  }, [employees, schedules, weekDates]);

  const filteredEmps = useMemo(() => {
    let emps = employees;
    // 如果 selectedStore 不為空，則過濾該門市的員工；否則顯示所有員工
    if (selectedStore) {
      emps = emps.filter(e => e.storeId === selectedStore);
    }
    // 根據人員類型過濾
    if (selectedWorkType === '全部') return emps;
    if (selectedWorkType === '正職') return emps.filter(e => e.employeeType !== '時薪制人員' && e.employeeType !== '時薪制' && e.employeeType !== 'parttime');
    if (selectedWorkType === '時薪') return emps.filter(e => e.employeeType === '時薪制人員' || e.employeeType === '時薪制' || e.employeeType === 'parttime');
    return emps;
  }, [employees, selectedWorkType, selectedStore]);

  const handlePrint = () => setShowPrintPreview(true);

  const executePrint = () => {
    const el = printRef.current;
    if (!el) return;
    const storeName = selectedStore ? (filteredStores.find(s => s.id === selectedStore)?.name || '總部') : '全部門市';
    const storeCode = selectedStore ? (filteredStores.find(s => s.id === selectedStore)?.code || '') : '';
    const w = window.open('', '_blank');
    if (!w) { toast.error('無法開啟列印視窗'); return; }
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>班表列印</title>
    <style>body{font-family:'Microsoft JhengHei',sans-serif;font-size:10px;margin:20px}
    table{border-collapse:collapse;width:100%}th,td{border:1px solid #333;padding:3px 5px;text-align:center}
    th{background:#e0e0e0}.title{font-size:14px;font-weight:bold;text-align:center;margin-bottom:10px}
    .info{font-size:10px;margin-bottom:10px}.holiday{background:#fff0f0;color:#cc0000}
    .restday{background:#f0f5ff;color:#0055aa}.leave{background:#f0fff0;color:#006600}
    @media print{body{margin:5mm}}</style></head><body>
    <div class="title">當週人事費用推估參考</div>
    <div class="info">營業日期：${weekRangeStr}<br/>店號/店名：${storeCode} / ${storeName}<br/>員工編號：${user?.id || ''}<br/>製表日期：${new Date().toLocaleString('zh-TW')}</div>
    ${el.innerHTML}
    <div style="margin-top:10px;font-size:9px;color:#666">
    *報表僅計算在本店上班的排班類工時(非審核工時)。<br/>
    *正職員工休息日、例假日、國定假日出勤需依勞基法加倍發給工資。<br/>
    *公司內部文件，禁止外洩。</div></body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 500);
  };

  const exportToPDF = () => {
    try {
      const el = printRef.current;
      if (!el) { toast.error("無法取得列印內容"); return; }
      const storeName = selectedStore ? (filteredStores.find(s => s.id === selectedStore)?.name || "總部") : "全部門市";
      const filename = `班表_${storeName}_${new Date().toISOString().split("T")[0]}.html`;
      const htmlContent = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>班表列印</title><style>body{font-family:"Microsoft JhengHei",sans-serif;font-size:10px;margin:20px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #333;padding:3px 5px;text-align:center}th{background:#e0e0e0}.title{font-size:14px;font-weight:bold;text-align:center;margin-bottom:10px}.info{font-size:10px;margin-bottom:10px}.holiday{background:#fff0f0;color:#cc0000}.restday{background:#f0f5ff;color:#0055aa}.leave{background:#f0fff0;color:#006600}@media print{body{margin:5mm}}</style></head><body>${el.innerHTML}</body></html>`;
      const blob = new Blob([htmlContent], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("班表已導出");
    } catch (error) {
      console.error("導出失敗:", error);
      toast.error("導出失敗");
    }
  };

  // 自動帶入假別
  const autoFillLeaves = () => {
    const newSchedules = [...schedules];
    let count = 0;
    approvedLeaves.forEach((leave: any) => {
      const existing = newSchedules.find(s => s.employeeId === leave.employeeId && s.date === leave.date);
      if (!existing) {
        newSchedules.push({
          employeeId: leave.employeeId,
          date: leave.date,
          shiftType: leave.leaveType || leave.type || '特代休',
          startTime: '',
          endTime: '',
          hours: 0,
          dayType: '',
          isLeave: true,
        });
        count++;
      }
    });
    if (count > 0) {
      setSchedules(newSchedules);
      localStorage.setItem('schedules', JSON.stringify(newSchedules));
      toast.success(`已自動帶入 ${count} 筆已核准假別`);
    } else {
      toast.info('無新的已核准假別需要帶入');
    }
  };

  if (!user) return null;

  return (
    <SystemLayout activeMenu="scheduling" activeSubMenu="/scheduling">
      <div className="max-w-full mx-auto">
        {/* 標題區 */}
        <div className="bg-[#fde68a] text-gray-800 px-4 py-2 rounded-t-sm flex items-center justify-between border border-[#fcd34d]">
          <span className="text-sm font-bold">排班作業（依勞基法制度）</span>
          <div className="flex gap-2">
            <button onClick={() => setShowCostTable(false)} className={`px-3 py-1 text-[11px] rounded-sm border ${!showCostTable ? 'bg-gray-800 text-[#fde68a] border-gray-800 font-bold' : 'bg-transparent text-gray-800 border-gray-800/50 hover:bg-gray-800/20'}`}>安排班表</button>
            <button onClick={() => setShowCostTable(true)} className={`px-3 py-1 text-[11px] rounded-sm border ${showCostTable ? 'bg-gray-800 text-[#fde68a] border-gray-800 font-bold' : 'bg-transparent text-gray-800 border-gray-800/50 hover:bg-gray-800/20'}`}>開啟本週費用排班表</button>
            <button onClick={handlePrint} className="px-3 py-1 text-[11px] rounded-sm border bg-transparent text-gray-800 border-gray-800/50 hover:bg-gray-800/20">列印本週班表</button>
            <button onClick={autoFillLeaves} className="px-3 py-1 text-[11px] rounded-sm border bg-[#22c55e] text-white border-[#22c55e] hover:bg-[#16a34a]">帶入已核准假別</button>
          </div>
        </div>

        {/* 查詢條件 */}
        <div className="bg-white border border-[#999] border-t-0 p-3">
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <label className="text-xs text-[#333] font-bold">排班週區間：</label>
            <span className="text-xs font-mono bg-[#f0f0f0] border border-[#999] px-2 py-1 rounded-sm">{weekRangeId}</span>
            <select value={selectedZone} onChange={e => setSelectedZone(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white">
              {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
            <select value={selectedStore} onChange={e => setSelectedStore(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white">
              <option value="">全部</option>
              {filteredStores.map(s => <option key={s.id} value={s.id}>{s.code} {s.name}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button onClick={() => setWeekOffset(o => o - 1)} className="px-3 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0]">◀ 上週</button>
            <button onClick={() => setWeekOffset(0)} className="px-3 py-1 text-xs bg-[#fde68a] text-gray-800 rounded-sm hover:bg-[#fcd34d] border border-[#fcd34d]">本週</button>
            <button onClick={() => setWeekOffset(o => o + 1)} className="px-3 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0]">下週 ▶</button>
            <span className="border-l border-[#ccc] h-5 mx-1"></span>
            <label className="text-xs font-bold">人員類型：</label>
            <select value={selectedWorkType} onChange={e => setSelectedWorkType(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white">
              <option value="全部">全部</option><option value="正職">正職人員</option><option value="時薪">時薪制人員</option>
            </select>
            <label className="flex items-center gap-1 text-xs ml-4">
              <input type="checkbox" checked={showCostTable} onChange={e => setShowCostTable(e.target.checked)} className="accent-[#4a6fa5]" />
              顯示費用欄位
            </label>
          </div>
        </div>

        {/* 班別圖例 */}
        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2">
          <div className="flex items-center gap-3 flex-wrap text-[10px]">
            <span className="font-bold text-[#333]">班別：</span>
            {SHIFT_TYPES.map(s => (
              <span key={s.value} className="flex items-center gap-1">
                <span className="inline-block w-2.5 h-2.5 rounded-sm border border-[#ccc]" style={{ backgroundColor: s.color + '22' }}></span>
                <span style={{ color: s.color }}>{s.label}</span>
              </span>
            ))}
            <span className="border-l border-[#ccc] h-4 mx-1"></span>
            <span className="font-bold text-[#333]">假別：</span>
            {LEAVE_TYPES.map(l => (
              <span key={l.value} className="flex items-center gap-1">
                <span className="inline-block w-2.5 h-2.5 rounded-sm border border-[#ccc]" style={{ backgroundColor: l.color + '22' }}></span>
                <span style={{ color: l.color }}>{l.label}</span>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-4 mt-1 text-[10px]">
            <span className="font-bold text-[#333]">日期色彩：</span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-[#ff2222] rounded-sm"></span> 國定假日</span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-[#ffcccc] border border-[#ff9999] rounded-sm"></span> 例假日(日)</span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-[#cce0ff] border border-[#99ccff] rounded-sm"></span> 休息日(六)</span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-white border border-[#ccc] rounded-sm"></span> 工作日</span>
            <span className="text-[#cc0000] ml-2">※ 國定假日出勤需加倍發給工資（勞基法§39）</span>
          </div>
        </div>

        {/* 勞基法合規警告 */}
        {weekWarnings.length > 0 && (
          <div className="bg-[#fff3cd] border border-[#ffc107] border-t-0 px-3 py-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#856404]">⚠ 勞基法合規警告 ({weekWarnings.length})</span>
              <button onClick={() => setShowWarnings(!showWarnings)} className="text-[10px] text-[#856404] underline">{showWarnings ? '收起' : '展開'}</button>
            </div>
            {showWarnings && (
              <ul className="mt-1 text-[10px] text-[#856404] list-disc pl-4">
                {weekWarnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            )}
          </div>
        )}

        {/* ===== 排班表格 - 仿原始系統格式 ===== */}
        <div className="overflow-x-auto border border-[#999] border-t-0">
          <table className="w-full text-[11px] border-collapse bg-white">
            <thead>
              {/* 第一行：日期 + 星期 */}
              <tr>
                <th className="border border-[#999] bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] text-[#333] font-bold w-16 sticky left-0 z-20 text-[10px]" rowSpan={3}>
                  班別選擇<br/><span className="text-[8px] font-normal text-[#666]">時段（24h時制）</span>
                </th>
                <th className="border border-[#999] bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] text-[#333] font-bold w-14 sticky left-16 z-20 text-[10px]" rowSpan={3}>
                  姓名
                </th>
                {weekDates.map((date, i) => {
                  const info = getSmartDayType(date);
                  return (
                    <th key={i} className={`border border-[#999] px-1 py-1 font-bold min-w-[120px] ${getDayHeaderBg(date)}`}>
                      <div className="text-[11px]">{fmtDateSlash(date)}</div>
                      <div className="text-[10px]">{dayNames[i]}</div>
                      {info.type === 'national_holiday' && (
                        <div className="text-[8px] font-normal mt-0.5 bg-white/30 rounded-sm px-1">{info.holidayName}</div>
                      )}
                      {info.type !== 'national_holiday' && info.type !== 'workday' && (
                        <div className="text-[8px] font-normal mt-0.5">{info.label}</div>
                      )}
                    </th>
                  );
                })}
                <th className="border border-[#999] bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] text-[#333] font-bold w-12 text-[10px]" rowSpan={3}>
                  工時<br/>小計
                </th>
                {showCostTable && (
                  <th className="border border-[#999] bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] text-[#333] font-bold w-14 text-[10px]" rowSpan={3}>
                    費用<br/>小計
                  </th>
                )}
              </tr>
              {/* 第二行：建議工時 */}
              <tr>
                {weekDates.map((date, i) => {
                  const suggested = getDaySuggestedHours(date);
                  return (
                    <th key={i} className={`border border-[#999] px-1 py-0.5 text-[9px] font-normal ${getDayBgColor(date)}`}>
                      <span className="text-[#666]">建議工時：</span><br/>
                      <span className="font-semibold text-[#333]">{suggested.min.toFixed(1)} ~ {suggested.max.toFixed(1)}</span>
                    </th>
                  );
                })}
              </tr>
              {/* 第三行：實際工時 */}
              <tr>
                {weekDates.map((date, i) => {
                  const actual = getDayActualHours(date);
                  const suggested = getDaySuggestedHours(date);
                  const isOver = actual > suggested.max;
                  const isUnder = actual < suggested.min && actual > 0;
                  return (
                    <th key={i} className={`border border-[#999] px-1 py-0.5 text-[9px] font-normal ${getDayBgColor(date)}`}>
                      <span className="text-[#666]">實際工時：</span>
                      <span className={`font-bold ${isOver ? 'text-[#cc0000]' : isUnder ? 'text-[#cc6600]' : 'text-[#006600]'}`}>{actual.toFixed(1)}</span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {filteredEmps.length === 0 ? (
                <tr><td colSpan={showCostTable ? 11 : 10} className="border border-[#999] px-4 py-8 text-center text-[#999]">暫無員工資料，請先至「員工資料」新增員工後再進行排班。</td></tr>
              ) : (
                filteredEmps.flatMap(emp => {
                  const weekHours = getEmployeeWeekHours(emp.id);
                  const weekCost = getEmployeeWeekCost(emp.id);
                  const isOvertime = weekHours > LABOR_LAW_2026.regularHoursPerWeek;
                  const isPartTime = emp.employeeType === '時薪制人員' || emp.employeeType === '時薪制' || emp.employeeType === 'parttime';

                  return [
                    <tr key={emp.id} className="hover:bg-[#fafafa]">
                      {/* 員工編號+類型 */}
                      <td className="border border-[#999] px-1 py-1 text-center sticky left-0 bg-white z-10">
                        <div className="text-[10px] font-mono text-[#333]">{emp.id}</div>
                        <div className={`text-[8px] px-1 rounded-sm inline-block mt-0.5 ${isPartTime ? 'bg-[#e0f0ff] text-[#0055aa]' : 'bg-[#e8ffe8] text-[#006600]'}`}>
                          {isPartTime ? '時薪' : '正職'}
                        </div>
                      </td>
                      {/* 姓名 */}
                      <td className="border border-[#999] px-1 py-1 text-center sticky left-16 bg-white z-10">
                        <div className="text-[11px] font-medium text-[#333]">{emp.name}</div>
                      </td>
                      {/* 每日班別格 */}
                      {weekDates.map((date, di) => {
                        const schedule = getScheduleForCell(emp.id, date);
                        const approvedLeave = getApprovedLeave(emp.id, date);
                        const cellKey = `${emp.id}-${fmtDate(date)}`;
                        const info = getSmartDayType(date);
                        const shiftDef = schedule ? ALL_TYPES.find(t => t.value === schedule.shiftType) : null;

                        return (
                          <td key={di} className={`border border-[#999] px-0.5 py-0.5 text-center min-w-[120px] ${getDayBgColor(date)} ${editingCell === cellKey ? 'bg-[#ffffcc]' : ''}`}>
                            {editingCell === cellKey ? (
                              /* ===== 編輯模式 ===== */
                              <div className="flex flex-col gap-0.5 p-0.5" onClick={e => e.stopPropagation()}>
                                {/* 班別/假別選擇 */}
                                <select value={editShiftType} onChange={e => setEditShiftType(e.target.value)}
                                  className="text-[9px] border border-[#999] rounded-sm px-1 py-0.5 w-full bg-white">
                                  <optgroup label="班別">
                                    {SHIFT_TYPES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                                  </optgroup>
                                  <optgroup label="假別">
                                    {LEAVE_TYPES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                                  </optgroup>
                                </select>
                                {/* 時間輸入（僅班別需要） - 12小時制 */}
                                {ALL_TYPES.find(t => t.value === editShiftType)?.needsTime && (
                                  <div className="grid grid-cols-2 gap-0.5">
                                    <input type="time" value={editStart} 
                                      onChange={e => setEditStart(e.target.value)}
                                      className="text-[9px] border border-[#999] rounded-sm px-0.5 py-0.5 w-full" />
                                    <input type="time" value={editEnd} 
                                      onChange={e => setEditEnd(e.target.value)}
                                      className="text-[9px] border border-[#999] rounded-sm px-0.5 py-0.5 w-full" />
                                  </div>
                                )}
                                {/* 操作按鈕 */}
                                <div className="flex gap-0.5">
                                  <button onClick={() => handleSaveCell(emp.id, date)}
                                    className="text-[9px] bg-[#4a6fa5] text-white px-1.5 py-0.5 rounded-sm flex-1 hover:bg-[#3a5f95]">確定</button>
                                  <button onClick={() => handleDeleteCell(emp.id, date)}
                                    className="text-[9px] bg-[#cc0000] text-white px-1.5 py-0.5 rounded-sm hover:bg-[#aa0000]">清除</button>
                                  <button onClick={() => setEditingCell(null)}
                                    className="text-[9px] bg-[#999] text-white px-1.5 py-0.5 rounded-sm hover:bg-[#777]">取消</button>
                                </div>
                              </div>
                            ) : (
                              /* ===== 顯示模式 ===== */
                              <div className="cursor-pointer min-h-[40px] flex flex-col items-center justify-center"
                                draggable={schedule && schedule.startTime && schedule.endTime ? true : false}
                                onDragStart={(e) => schedule && handleDragStart(e, schedule)}
                                onDragOver={handleDragOver}
                                onDrop={(e) => handleDrop(e, emp.id, date)}
                                style={{
                                  opacity: draggedSchedule?.employeeId === emp.id && draggedSchedule?.date === cellKey.split('-')[1] ? 0.5 : 1,
                                  backgroundColor: draggedSchedule?.employeeId === emp.id && draggedSchedule?.date === cellKey.split('-')[1] ? '#f0f0f0' : 'transparent'
                                }}
                                onClick={() => {
                                  setEditingCell(cellKey);
                                  setEditShiftType(schedule?.shiftType || (info.type === 'holiday' ? '例假日' : info.type === 'restday' ? '休假日' : '正常班'));
                                  setEditStart(schedule?.startTime || '');
                                  setEditEnd(schedule?.endTime || '');
                                }}>
                                {schedule ? (
                                  <>
                                    {/* 班別/假別標籤 */}
                                    <div className="text-[11px] font-medium px-1 py-0.5 rounded-sm inline-block mb-0.5"
                                      style={{
                                        color: shiftDef?.color || '#333',
                                        backgroundColor: (shiftDef?.color || '#333') + '15',
                                        border: `1px solid ${(shiftDef?.color || '#333')}33`,
                                      }}>
                                      {schedule.shiftType}
                                    </div>
                                    {/* 時間 */}
                                    {schedule.startTime && schedule.endTime && (
                                      <div className="text-[11px] text-[#333]">
                                        {schedule.startTime}~{schedule.endTime}
                                      </div>
                                    )}
                                    {/* 工時 */}
                                    {schedule.hours > 0 && (
                                      <div className="text-[11px] font-semibold text-[#333]">
                                        {schedule.hours}h
                                        {schedule.hours > 8 && <span className="text-[#cc0000] text-[10px] ml-0.5">+{(schedule.hours - 8).toFixed(1)}OT</span>}
                                      </div>
                                    )}
                                  </>
                                ) : approvedLeave ? (
                                  /* 已核准假別（尚未帶入排班） */
                                  <div className="text-[9px] text-[#008800] italic">
                                    <div className="bg-[#e8ffe8] px-1 py-0.5 rounded-sm border border-[#88cc88]">
                                      {approvedLeave.leaveType || approvedLeave.type}
                                    </div>
                                    <div className="text-[8px] text-[#888]">待帶入</div>
                                  </div>
                                ) : info.type !== 'workday' ? (
                                  /* 預設日期類型 */
                                  <div className={`text-[10px] italic ${info.type === 'national_holiday' ? 'text-[#cc0000] font-bold' : 'text-[#999]'}`}>
                                    {info.label}
                                    {info.holidayName && <div className="text-[8px]">{info.holidayName}</div>}
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-[#ddd]">點擊排班</span>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}
                      {/* 工時小計 */}
                      <td className={`border border-[#999] px-1 py-1 text-center font-bold text-[11px] ${isOvertime ? 'text-[#cc0000] bg-[#fff0f0]' : 'text-[#333]'}`}>
                        {weekHours.toFixed(1)}
                        {isOvertime && <div className="text-[8px] text-[#cc0000]">超時!</div>}
                      </td>
                      {/* 費用小計 */}
                      {showCostTable && (
                        <td className="border border-[#999] px-1 py-1 text-center font-semibold text-[11px] text-[#333]">{weekCost.toLocaleString()}</td>
                      )}
                    </tr>,
                    /* 代休假時數行 */
                    <tr key={`comp-${emp.id}`} className="bg-[#f0f8f0]">
                      <td colSpan={2} className="border border-[#999] px-1 py-0.5 text-center text-[9px] text-[#008800] font-semibold sticky left-0 bg-[#f0f8f0] z-10">轉入代休假</td>
                      {weekDates.map((date, di) => {
                        const compDayHours = getApprovedCompDayHours(emp.id, date);
                        return (
                          <td key={`comp-${di}`} className={`border border-[#999] px-0.5 py-0.5 text-center min-w-[120px] ${getDayBgColor(date)}`}>
                            {compDayHours > 0 && (
                              <div className="text-[9px] text-[#008800] font-semibold">
                                <div className="bg-[#e8ffe8] px-1 py-0.5 rounded-sm border border-[#88cc88]">
                                  特代休
                                </div>
                                <div className="text-[8px] font-semibold">{compDayHours}h</div>
                              </div>
                            )}
                          </td>
                        );
                      })}
                      <td className="border border-[#999] px-1 py-1 text-center text-[9px] text-[#999]"></td>
                      {showCostTable && <td className="border border-[#999] px-1 py-1 text-center text-[9px] text-[#999]"></td>}
                    </tr>
                  ];
                })
              )}
              {/* ===== 合計行 ===== */}
              {filteredEmps.length > 0 && (
                <>
                  <tr className="bg-[#e8e8e8] font-bold">
                    <td colSpan={2} className="border border-[#999] px-2 py-1 text-[10px] text-[#333] sticky left-0 bg-[#e8e8e8] z-10">本店上班費用(A)</td>
                    {weekDates.map((d, i) => <td key={i} className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333]">{getDayActualHours(d).toFixed(1)}</td>)}
                    <td className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333]">{filteredEmps.reduce((t, e) => t + getEmployeeWeekHours(e.id), 0).toFixed(1)}</td>
                    {showCostTable && <td className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333]">{filteredEmps.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0).toLocaleString()}</td>}
                  </tr>
                  {showCostTable && (
                    <>
                      <tr className="bg-[#f0f0f0]">
                        <td colSpan={2} className="border border-[#999] px-2 py-1 text-[10px] text-[#333] sticky left-0 bg-[#f0f0f0] z-10">他店支援費用(B)</td>
                        {weekDates.map((d, i) => <td key={i} className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333]">{Math.round(getDaySupportCost(d)).toLocaleString()}</td>)}
                        <td className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333]">{filteredEmps.reduce((t, e) => t + getEmployeeSupportCost(e.id), 0).toLocaleString()}</td>
                        <td className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333]">{filteredEmps.reduce((t, e) => t + getEmployeeSupportCost(e.id), 0).toLocaleString()}</td>
                      </tr>
                      <tr className="bg-[#d8d8d8] font-bold">
                        <td colSpan={2} className="border border-[#999] px-2 py-1 text-[10px] text-[#333] sticky left-0 bg-[#d8d8d8] z-10">全店工時費用(A+B)</td>
                        {weekDates.map((d, i) => (<td key={i} className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333]">{(Math.round(getDayActualCost(d)) + Math.round(getDaySupportCost(d))).toLocaleString()}</td>))}
                        <td className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333]">-</td>
                        <td className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333]">{(filteredEmps.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0) + filteredEmps.reduce((t, e) => t + getEmployeeSupportCost(e.id), 0)).toLocaleString()}</td>
                      </tr>
                      <tr className="bg-[#d0d0d0] font-bold">
                        <td colSpan={2} className="border border-[#999] px-2 py-1 text-[10px] text-[#333] sticky left-0 bg-[#d0d0d0] z-10">全店工時費用合計</td>
                        {weekDates.map((d, i) => <td key={i} className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333]">{Math.round(getDayActualCost(d)).toLocaleString()}</td>)}
                        <td className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333]">-</td>
                        <td className="border border-[#999] px-1 py-1 text-center text-[10px] text-[#333] font-bold">{filteredEmps.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0).toLocaleString()}</td>
                      </tr>
                    </>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>


        {/* 底部說明 */}
        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2 text-[10px] text-[#666]">
          <p>正常班、公出、FC支援、FC駐店輔導，四個班別才可以勾選前日班別。</p>
          <p>休息日公出、休上班、休息日FC支援，請假假別排定，不在適用範圍。</p>
          <p>舉例：大夜人員 23:00-00:00 一小時的班，因事請 23:00-07:00 的班，切換到正常班，勾選前日班別，並自輸入 00:00-07:00 的班表。</p>
          <p className="mt-1">*報表僅計算在本店上班的排班類工時(非審核工時)。費用依勞基法計算（含平日加班費、休息日加班費、國定假日加倍工資）。</p>
          <p>*正職員工上班超過{LABOR_LAW_2026.regularHoursPerDay}小時，超出部分前2小時加給 x{LABOR_LAW_2026.overtimeLimit2}，後2小時加給 x{LABOR_LAW_2026.overtimeLimit4}。</p>
          <p>*公司內部文件，禁止外洩。</p>
        </div>
      </div>

      {/* ===== 列印預覽 ===== */}
      {showPrintPreview && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-sm shadow-xl max-w-6xl w-full max-h-[90vh] overflow-auto m-4">
            <div className="bg-[#4a6fa5] text-white px-4 py-2 flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold">列印預覽 - 門市人員週排班表</span>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={multiWeekMode} onChange={(e) => setMultiWeekMode(e.target.checked)} className="w-4 h-4" />
                  <span>多週期列印</span>
                </label>
                {multiWeekMode && (
                  <select value={multiWeekCount} onChange={(e) => setMultiWeekCount(Number(e.target.value))} className="px-2 py-1 text-xs bg-white text-[#4a6fa5] rounded-sm">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(n => <option key={n} value={n}>{n}週</option>)}
                  </select>
                )}
              </div>
              <div className="flex gap-2">
                <button onClick={executePrint} className="px-3 py-1 text-xs bg-white text-[#4a6fa5] rounded-sm font-bold hover:bg-gray-100">列印</button>
                <button onClick={exportToPDF} className="px-3 py-1 text-xs bg-green-500 text-white rounded-sm font-bold hover:bg-green-600">導出PDF</button>
                <button onClick={() => setShowPrintPreview(false)} className="px-3 py-1 text-xs bg-transparent text-white border border-white/50 rounded-sm hover:bg-white/20">關閉</button>
              </div>
            </div>
            <div className="p-4" ref={printRef}>
              {/* 頁眉 */}
              <div className="flex justify-between items-start mb-2 pb-2 border-b border-gray-400 text-xs font-bold">
                <div>門市人員週排班表</div>
                <div>Page 1 of 1</div>
              </div>
              
              {/* 標題 */}
              <div className="text-center text-lg font-bold mb-3">門市人員週排班表</div>
              
              {/* 基本信息 */}
              <div className="flex justify-between text-xs mb-3">
                <div>
                  <p>營業日期：{weekRangeStr}</p>
                  <p>店號/店名：{filteredStores.find(s => s.id === selectedStore)?.code || ''} / {filteredStores.find(s => s.id === selectedStore)?.name || '總部'}</p>
                </div>
                <div>
                  <p>製表日期：{new Date().toLocaleString('zh-TW')}</p>
                </div>
              </div>
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-[#e0e0e0]">
                    <th className="border border-[#333] px-1 py-0.5 text-[11px] font-bold">員工編號</th>
                    <th className="border border-[#333] px-1 py-0.5 text-[11px] font-bold">姓名</th>
                    {weekDates.map((d, i) => {
                      const info = getSmartDayType(d);
                      const headerClass = info.type === 'national_holiday' ? 'bg-[#ff2222] text-white' : info.type === 'holiday' ? 'bg-[#ffe0e0] text-[#cc0000]' : info.type === 'restday' ? 'bg-[#e0f0ff] text-[#0055aa]' : '';
                      return (
                        <th key={i} className={`border border-[#333] px-1 py-1 text-[12px] font-bold ${headerClass}`}>
                          {`${d.getMonth() + 1}/${d.getDate()}`}{dayNames[i]}
                          {info.holidayName && <div className="text-[10px] font-normal">{info.holidayName}</div>}
                        </th>
                      );
                    })}
                    <th className="border border-[#333] px-2 py-1 text-[13px] font-bold">工時<br/>小計</th>
                    <th className="border border-[#333] px-2 py-1 text-[13px] font-bold">費用<br/>小計</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmps.length === 0 ? (
                    <tr><td colSpan={11} className="border border-[#333] px-2 py-4 text-center text-[#999]">暫無員工資料</td></tr>
                  ) : filteredEmps.map(emp => (
                    <tr key={emp.id}>
                      <td className="border border-[#333] px-2 py-1 text-center text-[13px]">{emp.id}</td>
                      <td className="border border-[#333] px-2 py-1 text-[13px]">{emp.name}</td>
                      {weekDates.map((d, i) => {
                        const s = getScheduleForCell(emp.id, d);
                        const info = getSmartDayType(d);
                        const cellBg = info.type === 'national_holiday' ? 'bg-[#fff0f0]' : info.type === 'holiday' ? 'bg-[#fff5f5]' : info.type === 'restday' ? 'bg-[#f0f5ff]' : '';
                        return (
                          <td key={i} className={`border border-[#333] px-1 py-1 text-center text-[12px] ${cellBg}`}>
                            {s ? (
                              <div>
                                <div className="font-medium text-[12px]">{s.shiftType}</div>
                                {s.startTime && <div className="text-[12px]">{s.startTime}-{s.endTime}</div>}
                                {s.hours > 0 && <div className="text-[12px]">{s.hours}h</div>}
                              </div>
                            ) : info.type !== 'workday' ? info.label : '-'}
                          </td>
                        );
                      })}
                      <td className="border border-[#333] px-2 py-1 text-center font-bold text-[13px]">{getEmployeeWeekHours(emp.id).toFixed(1)}</td>
                      <td className="border border-[#333] px-2 py-1 text-center font-bold text-[13px]">{getEmployeeWeekCost(emp.id).toLocaleString()}</td>
                    </tr>
                  ))}
                  {filteredEmps.length > 0 && (
                    <tr className="bg-[#e0e0e0] font-bold">
                      <td colSpan={2} className="border border-[#333] px-2 py-1 text-[13px]">合計</td>
                      {weekDates.map((d, i) => <td key={i} className="border border-[#333] px-2 py-1 text-center text-[13px]">{getDayActualHours(d).toFixed(1)}</td>)}
                      <td className="border border-[#333] px-2 py-1 text-center text-[13px]">{filteredEmps.reduce((t, e) => t + getEmployeeWeekHours(e.id), 0).toFixed(1)}</td>
                      <td className="border border-[#333] px-2 py-1 text-center text-[13px]">{filteredEmps.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0).toLocaleString()}</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <div className="mt-3 text-[11px] text-[#666]">
              {/* 頁腳 */}
              <div className="mt-4 pt-3 border-t border-gray-400 text-[10px] text-[#666]">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold mb-1">注意事項：</p>
                    <p>*報表僅計算在本店上班的排班類工時(非審核工時)。費用依勞基法計算。</p>
                    <p>*正職員工休息日、例假日、國定假日出勤需依勞基法加倍發給工資。</p>
                    <p>*公司內部文件，禁止外洩。</p>
                  </div>
                  <div className="text-right">
                    <div className="mb-4">
                      <p className="font-bold mb-2">簽名欄：</p>
                      <div className="border-t border-gray-400 w-24 h-8"></div>
                      <p className="text-[9px] mt-1">主管簽名</p>
                    </div>
                  </div>
                </div>
              </div>
                <p>*報表僅計算在本店上班的排班類工時(非審核工時)。費用依勞基法計算。</p>
                <p>*正職員工休息日、例假日、國定假日出勤需依勞基法加倍發給工資。</p>
                <p>*公司內部文件，禁止外洩。</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </SystemLayout>
  );
}
