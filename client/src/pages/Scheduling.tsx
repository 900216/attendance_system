/**
 * 排班管理頁面 - 依勞基法制度
 * 功能：安排班表、費用排班表、列印班表
 * 國定假日醒目標示、加班費自動計算、勞基法合規檢查
 */
import { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';
import {
  isNationalHoliday,
  getDayTypeByLaw,
  getDayTypeName,
  calculateOvertimePay,
  validateScheduleByLaw,
  LABOR_LAW_2026,
  getZones,
  getStores,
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
  monthlySalary?: number;
}

interface ScheduleEntry {
  employeeId: string;
  date: string;
  startTime: string;
  endTime: string;
  hours: number;
  dayType?: string;
}

export default function Scheduling() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedWorkType, setSelectedWorkType] = useState('全部');
  const [editingCell, setEditingCell] = useState<string | null>(null);
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editDayType, setEditDayType] = useState('工作日');
  const [showCostTable, setShowCostTable] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [showWarnings, setShowWarnings] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  const [selectedZone, setSelectedZone] = useState('');
  const [selectedStore, setSelectedStore] = useState('');
  const [zones, setZonesState] = useState<Zone[]>([]);
  const [filteredStores, setFilteredStores] = useState<Store[]>([]);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) { setLocation('/login'); return; }
    setUser(currentUser);
    const emps: Employee[] = JSON.parse(localStorage.getItem('employees') || '[]');
    setEmployees(emps);
    const scheds: ScheduleEntry[] = JSON.parse(localStorage.getItem('schedules') || '[]');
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

  const dayNames = ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'];
  const shortDayNames = ['(一)', '(二)', '(三)', '(四)', '(五)', '(六)', '(日)'];

  const fmtDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const getScheduleForCell = (empId: string, date: Date) => {
    const dateStr = fmtDate(date);
    return schedules.find(s => s.employeeId === empId && s.date === dateStr);
  };

  const getSmartDayType = (date: Date): { type: string; label: string; isHoliday: boolean; holidayName?: string } => {
    const dateStr = fmtDate(date);
    const holiday = isNationalHoliday(dateStr);
    const lawType = getDayTypeByLaw(dateStr);

    if (holiday) return { type: 'national_holiday', label: `國定假日`, isHoliday: true, holidayName: holiday.name };
    if (lawType === 'holiday') return { type: 'holiday', label: '例假日', isHoliday: true };
    if (lawType === 'restday') return { type: 'restday', label: '休息日', isHoliday: false };
    return { type: 'workday', label: '工作日', isHoliday: false };
  };

  const getDayBgColor = (date: Date) => {
    const info = getSmartDayType(date);
    if (info.type === 'national_holiday') return 'bg-[#ff2222]/10';
    if (info.type === 'holiday') return 'bg-[#ffe0e0]';
    if (info.type === 'restday') return 'bg-[#e0f0ff]';
    return '';
  };

  const getDayHeaderBg = (date: Date) => {
    const info = getSmartDayType(date);
    if (info.type === 'national_holiday') return 'bg-[#ff2222] text-white';
    if (info.type === 'holiday') return 'bg-[#ffcccc] text-[#cc0000]';
    if (info.type === 'restday') return 'bg-[#cce0ff] text-[#0055aa]';
    return 'bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] text-[#333]';
  };

  const calculateHours = (start: string, end: string): number => {
    if (!start || !end) return 0;
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    let hours = eh + em / 60 - (sh + sm / 60);
    if (hours < 0) hours += 24;
    return Math.round(hours * 10) / 10;
  };

  const handleSaveCell = (empId: string, date: Date) => {
    const dateStr = fmtDate(date);
    const hours = calculateHours(editStart, editEnd);
    const newSchedules = schedules.filter(s => !(s.employeeId === empId && s.date === dateStr));
    const info = getSmartDayType(date);

    if (editStart && editEnd) {
      newSchedules.push({ employeeId: empId, date: dateStr, startTime: editStart, endTime: editEnd, hours, dayType: editDayType || info.label });
    } else if (editDayType && editDayType !== '工作日') {
      newSchedules.push({ employeeId: empId, date: dateStr, startTime: '', endTime: '', hours: 0, dayType: editDayType });
    }
    setSchedules(newSchedules);
    localStorage.setItem('schedules', JSON.stringify(newSchedules));
    setEditingCell(null);

    // 勞基法合規檢查
    const emp = employees.find(e => e.id === empId);
    if (emp && hours > 0) {
      if (hours > LABOR_LAW_2026.regularHoursPerDay) {
        const overtime = hours - LABOR_LAW_2026.regularHoursPerDay;
        toast.warning(`${emp.name} 本日工時 ${hours}h，超過法定 ${LABOR_LAW_2026.regularHoursPerDay}h，加班 ${overtime}h`);
      }
      if (info.type === 'national_holiday') {
        toast.warning(`${emp.name} 於國定假日（${info.holidayName}）出勤，需加倍發給工資`);
      }
    }
    toast.success('排班已保存');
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
        // 國定假日/例假日：加倍
        const { pay } = calculateOvertimePay(rate, s.hours, lawType);
        total += pay;
      } else if (lawType === 'restday') {
        if (s.hours <= 8) {
          total += rate * s.hours;
        } else {
          total += rate * 8;
          const { pay } = calculateOvertimePay(rate, s.hours - 8, 'restday');
          total += pay;
        }
      } else {
        // 平日
        if (s.hours <= 8) {
          total += rate * s.hours;
        } else {
          total += rate * 8;
          const { pay } = calculateOvertimePay(rate, s.hours - 8, 'workday');
          total += pay;
        }
      }
    });
    return Math.round(total);
  };

  const getDayTotalHours = (date: Date) => filteredEmps.reduce((t, e) => t + (getScheduleForCell(e.id, date)?.hours || 0), 0);
  const getDayTotalCost = (date: Date) => {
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
      const result = validateScheduleByLaw(weekScheds, (emp.employeeType === '時薪制人員' || emp.employeeType === '時薪制' || emp.employeeType === 'parttime') ? 'parttime' : 'fulltime');
      if (!result.valid) {
        result.warnings.forEach(w => warnings.push(`${emp.name}：${w}`));
      }
    });
    return warnings;
  }, [employees, schedules, weekDates]);

  const filteredEmps = useMemo(() => {
    if (selectedWorkType === '全部') return employees;
    if (selectedWorkType === '正職') return employees.filter(e => e.employeeType !== '時薪制人員' && e.employeeType !== '時薪制' && e.employeeType !== 'parttime');
    if (selectedWorkType === '時薪') return employees.filter(e => e.employeeType === '時薪制人員' || e.employeeType === '時薪制' || e.employeeType === 'parttime');
    return employees;
  }, [employees, selectedWorkType]);

  const handlePrint = () => { setShowPrintPreview(true); };

  const executePrint = () => {
    const el = printRef.current;
    if (!el) return;
    const storeName = filteredStores.find(s => s.id === selectedStore)?.name || '總部';
    const storeCode = filteredStores.find(s => s.id === selectedStore)?.code || '';
    const w = window.open('', '_blank');
    if (!w) { toast.error('無法開啟列印視窗'); return; }
    w.document.write(`<html><head><title>當週人事費用推估參考</title>
      <style>body{font-family:'Microsoft JhengHei',sans-serif;font-size:11px;margin:10px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #333;padding:4px 6px;text-align:center}th{background:#e0e0e0;font-weight:bold}.title{font-size:16px;font-weight:bold;text-align:center;margin-bottom:10px}.info{font-size:11px;margin-bottom:8px}.national-holiday{background:#ff2222;color:white}.holiday{background:#ffe0e0;color:#cc0000}.restday{background:#e0f0ff;color:#0055aa}@media print{body{margin:5mm}}</style></head><body>
      <div class="title">當週人事費用推估參考</div>
      <div class="info">營業日期：${weekRangeStr}<br/>店號/店名：${storeCode} / ${storeName}<br/>員工編號：${user?.id || ''}<br/>製表日期：${new Date().toLocaleString('zh-TW')}</div>
      ${el.innerHTML}
      <div style="margin-top:10px;font-size:10px;color:#666">
      *報表僅計算在本店上班的排班類工時(非審核工時)。<br/>
      *正職員工休息日、例假日、國定假日出勤需依勞基法加倍發給工資。<br/>
      *一門市所計算的排班類工時，僅取員工在各段排班的計時加總本單位發生工時*平均時薪（不計算假日加班費用）。<br/>
      *公司內部文件，禁止外洩。
      </div></body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 500);
  };

  if (!user) return null;

  return (
    <SystemLayout activeMenu="scheduling" activeSubMenu="/scheduling">
      <div className="max-w-full mx-auto">
        {/* 標題區 */}
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm flex items-center justify-between">
          <span className="text-sm font-bold">排班作業（依勞基法制度）</span>
          <div className="flex gap-2">
            <button onClick={() => setShowCostTable(false)} className={`px-3 py-1 text-[11px] rounded-sm border ${!showCostTable ? 'bg-white text-[#4a6fa5] border-white font-bold' : 'bg-transparent text-white border-white/50 hover:bg-white/20'}`}>安排班表</button>
            <button onClick={() => setShowCostTable(true)} className={`px-3 py-1 text-[11px] rounded-sm border ${showCostTable ? 'bg-white text-[#4a6fa5] border-white font-bold' : 'bg-transparent text-white border-white/50 hover:bg-white/20'}`}>開啟本週費用排班表</button>
            <button onClick={handlePrint} className="px-3 py-1 text-[11px] rounded-sm border bg-transparent text-white border-white/50 hover:bg-white/20">列印本週班表</button>
          </div>
        </div>

        {/* 查詢條件 */}
        <div className="bg-white border border-[#999] border-t-0 p-3">
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <label className="text-xs text-[#333] font-medium">ZONE：</label>
            <select value={selectedZone} onChange={e => setSelectedZone(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
              {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
            <label className="text-xs text-[#333] font-medium">門市：</label>
            <select value={selectedStore} onChange={e => setSelectedStore(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
              {filteredStores.map(s => <option key={s.id} value={s.id}>{s.code} {s.name}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <label className="text-xs text-[#333] font-medium">排班週區間：</label>
            <input type="text" value={weekRangeStr} readOnly className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-[#f8f8f8] text-[#333] w-52" />
            <button onClick={() => setWeekOffset(o => o - 1)} className="px-2 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]">◀ 上週</button>
            <button onClick={() => setWeekOffset(0)} className="px-2 py-1 text-xs bg-[#4a6fa5] text-white rounded-sm hover:bg-[#3a5f95]">本週</button>
            <button onClick={() => setWeekOffset(o => o + 1)} className="px-2 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]">下週 ▶</button>
            <label className="text-xs text-[#333] font-medium ml-4">人員類型：</label>
            <select value={selectedWorkType} onChange={e => setSelectedWorkType(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
              <option value="全部">全部</option><option value="正職">正職人員</option><option value="時薪">時薪制人員</option>
            </select>
          </div>

          {/* 圖例 */}
          <div className="flex items-center gap-4 mt-2 text-[10px] border-t border-[#e0e0e0] pt-2">
            <span className="font-semibold text-[#333]">圖例：</span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-[#ff2222] rounded-sm"></span><span className="text-[#333]">國定假日</span></span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-[#ffe0e0] border border-[#ff9999] rounded-sm"></span><span className="text-[#333]">例假日(週日)</span></span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-[#e0f0ff] border border-[#99ccff] rounded-sm"></span><span className="text-[#333]">休息日(週六)</span></span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-white border border-[#ccc] rounded-sm"></span><span className="text-[#333]">工作日</span></span>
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

        {/* 費用 checkbox */}
        <div className="bg-[#f0f0f0] border border-[#999] border-t-0 px-3 py-2 flex items-center gap-2">
          <input type="checkbox" checked={showCostTable} onChange={e => setShowCostTable(e.target.checked)} id="costToggle" className="accent-[#4a6fa5]" />
          <label htmlFor="costToggle" className="text-xs text-[#333]">顯示費用欄位（依勞基法計算加班費）</label>
        </div>

        {/* 排班表格 */}
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] border-collapse bg-white">
            <thead>
              <tr>
                <th className="border border-[#999] px-2 py-2 bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] text-[#333] font-semibold w-20 sticky left-0 z-10" rowSpan={2}>員工編號</th>
                <th className="border border-[#999] px-2 py-2 bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] text-[#333] font-semibold w-16 sticky left-20 z-10" rowSpan={2}>姓名</th>
                {weekDates.map((date, i) => {
                  const info = getSmartDayType(date);
                  return (
                    <th key={i} className={`border border-[#999] px-1 py-1 font-semibold min-w-[110px] ${getDayHeaderBg(date)}`}>
                      <div className="text-[10px]">{`${date.getMonth() + 1}/${String(date.getDate()).padStart(2, '0')}`} {shortDayNames[i]}</div>
                      {info.type === 'national_holiday' && (
                        <div className="text-[8px] font-normal mt-0.5 bg-white/20 rounded-sm px-1">{info.holidayName}</div>
                      )}
                      {info.type !== 'national_holiday' && info.type !== 'workday' && (
                        <div className="text-[8px] font-normal mt-0.5">{info.label}</div>
                      )}
                    </th>
                  );
                })}
                <th className="border border-[#999] px-2 py-2 bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] text-[#333] font-semibold w-14" rowSpan={2}>
                  工時<br/><span className="text-[8px] font-normal">小計</span>
                </th>
                {showCostTable && (
                  <th className="border border-[#999] px-2 py-2 bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] text-[#333] font-semibold w-16" rowSpan={2}>
                    費用<br/><span className="text-[8px] font-normal">小計</span>
                  </th>
                )}
              </tr>
              <tr>
                {weekDates.map((date, i) => {
                  const info = getSmartDayType(date);
                  return (
                    <th key={i} className={`border border-[#999] px-1 py-1 text-[8px] font-normal ${getDayBgColor(date)}`}>
                      {info.type === 'national_holiday' ? (
                        <span className="text-[#cc0000] font-semibold">加倍工資</span>
                      ) : info.type === 'restday' ? (
                        <span className="text-[#0055aa]">建議工時：30.0~40.0</span>
                      ) : (
                        <span className="text-[#666]">建議工時：30.0~40.0</span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {filteredEmps.length === 0 ? (
                <tr><td colSpan={showCostTable ? 11 : 10} className="border border-[#999] px-4 py-8 text-center text-[#999]">暫無員工資料，請先至「員工資料」新增員工後再進行排班。</td></tr>
              ) : (
                filteredEmps.map(emp => {
                  const weekHours = getEmployeeWeekHours(emp.id);
                  const weekCost = getEmployeeWeekCost(emp.id);
                  const isOvertime = weekHours > LABOR_LAW_2026.regularHoursPerWeek;
                  return (
                    <tr key={emp.id} className="hover:bg-[#f5f5f5]">
                      <td className="border border-[#999] px-2 py-1 text-[#333] font-mono text-center sticky left-0 bg-white z-10">{emp.id}</td>
                      <td className="border border-[#999] px-2 py-1 text-[#333] sticky left-20 bg-white z-10">
                        <div>{emp.name}</div>
                        <div className="text-[8px] text-[#999]">{emp.employeeType === '時薪制人員' || emp.employeeType === '時薪制' || emp.employeeType === 'parttime' ? '時薪' : '正職'}</div>
                      </td>
                      {weekDates.map((date, di) => {
                        const schedule = getScheduleForCell(emp.id, date);
                        const cellKey = `${emp.id}-${fmtDate(date)}`;
                        const info = getSmartDayType(date);

                        return (
                          <td key={di} className={`border border-[#999] px-1 py-1 text-center cursor-pointer hover:bg-[#e8f0ff] min-w-[110px] ${getDayBgColor(date)}`}
                            onClick={() => {
                              if (editingCell !== cellKey) {
                                setEditingCell(cellKey);
                                setEditStart(schedule?.startTime || '');
                                setEditEnd(schedule?.endTime || '');
                                setEditDayType(schedule?.dayType || info.label);
                              }
                            }}>
                            {editingCell === cellKey ? (
                              <div className="flex flex-col gap-1 p-1" onClick={e => e.stopPropagation()}>
                                <select value={editDayType} onChange={e => setEditDayType(e.target.value)} className="text-[9px] border border-[#999] rounded-sm px-1 py-0.5 w-full">
                                  <option value="工作日">工作日</option><option value="例假日">例假日</option><option value="休息日">休息日</option><option value="國定假日">國定假日</option>
                                  <option value="特代休">特代休</option><option value="病假">病假</option><option value="事假">事假</option><option value="公出">公出</option><option value="喪假">喪假</option><option value="生理假">生理假</option>
                                </select>
                                {(editDayType === '工作日' || editDayType === '國定假日' || editDayType === '公出') && (
                                  <>
                                    <input type="time" value={editStart} onChange={e => setEditStart(e.target.value)} className="text-[10px] border border-[#999] rounded-sm px-1 py-0.5 w-full" />
                                    <input type="time" value={editEnd} onChange={e => setEditEnd(e.target.value)} className="text-[10px] border border-[#999] rounded-sm px-1 py-0.5 w-full" />
                                  </>
                                )}
                                <div className="flex gap-1">
                                  <button onClick={() => handleSaveCell(emp.id, date)} className="text-[9px] bg-[#4a6fa5] text-white px-1 py-0.5 rounded-sm flex-1">存</button>
                                  <button onClick={() => setEditingCell(null)} className="text-[9px] bg-[#999] text-white px-1 py-0.5 rounded-sm flex-1">取消</button>
                                </div>
                              </div>
                            ) : schedule && schedule.startTime ? (
                              <div>
                                <div className="text-[10px] text-[#333]">{schedule.startTime}~{schedule.endTime}</div>
                                <div className="text-[9px] text-[#666]">{schedule.hours}h</div>
                                {schedule.hours > 8 && <div className="text-[8px] text-[#cc0000] font-bold">+{(schedule.hours - 8).toFixed(1)}h加班</div>}
                              </div>
                            ) : schedule?.dayType && schedule.dayType !== '工作日' ? (
                              <div className={`text-[10px] font-medium ${info.type === 'national_holiday' ? 'text-[#cc0000]' : 'text-[#666]'}`}>
                                {schedule.dayType}
                              </div>
                            ) : info.type !== 'workday' ? (
                              <div className={`text-[10px] italic ${info.type === 'national_holiday' ? 'text-[#cc0000] font-bold' : 'text-[#999]'}`}>
                                {info.label}
                                {info.holidayName && <div className="text-[8px]">{info.holidayName}</div>}
                              </div>
                            ) : (
                              <span className="text-[10px] text-[#ccc]">-</span>
                            )}
                          </td>
                        );
                      })}
                      <td className={`border border-[#999] px-2 py-1 text-center font-semibold ${isOvertime ? 'text-[#cc0000] bg-[#fff0f0]' : 'text-[#333]'}`}>
                        {weekHours.toFixed(1)}
                        {isOvertime && <div className="text-[8px]">超時!</div>}
                      </td>
                      {showCostTable && (
                        <td className="border border-[#999] px-2 py-1 text-center text-[#333] font-semibold">{weekCost.toLocaleString()}</td>
                      )}
                    </tr>
                  );
                })
              )}
              {/* 合計行 */}
              {filteredEmps.length > 0 && (
                <>
                  <tr className="bg-[#e8e8e8] font-semibold">
                    <td colSpan={2} className="border border-[#999] px-2 py-1 text-[#333] text-[10px]">本店上班總計(A)</td>
                    {weekDates.map((d, i) => <td key={i} className="border border-[#999] px-2 py-1 text-center text-[#333]">{getDayTotalHours(d).toFixed(1)}</td>)}
                    <td className="border border-[#999] px-2 py-1 text-center text-[#333]">{filteredEmps.reduce((t, e) => t + getEmployeeWeekHours(e.id), 0).toFixed(1)}</td>
                    {showCostTable && <td className="border border-[#999] px-2 py-1 text-center text-[#333]">{filteredEmps.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0).toLocaleString()}</td>}
                  </tr>
                  {showCostTable && (
                    <>
                      <tr className="bg-[#f0f0f0]">
                        <td colSpan={2} className="border border-[#999] px-2 py-1 text-[#333] text-[10px]">他店支援總計(B)</td>
                        {weekDates.map((_, i) => <td key={i} className="border border-[#999] px-2 py-1 text-center text-[#999]">0.0</td>)}
                        <td className="border border-[#999] px-2 py-1 text-center text-[#999]">0.0</td>
                        <td className="border border-[#999] px-2 py-1 text-center text-[#999]">0</td>
                      </tr>
                      <tr className="bg-[#d8d8d8] font-bold">
                        <td colSpan={2} className="border border-[#999] px-2 py-1 text-[#333] text-[10px]">全店工時總計(A+B)</td>
                        {weekDates.map((d, i) => <td key={i} className="border border-[#999] px-2 py-1 text-center text-[#333]">{getDayTotalHours(d).toFixed(1)}</td>)}
                        <td className="border border-[#999] px-2 py-1 text-center text-[#333]">{filteredEmps.reduce((t, e) => t + getEmployeeWeekHours(e.id), 0).toFixed(1)}</td>
                        <td className="border border-[#999] px-2 py-1 text-center text-[#333]">-</td>
                      </tr>
                      <tr className="bg-[#d0d0d0] font-bold">
                        <td colSpan={2} className="border border-[#999] px-2 py-1 text-[#333] text-[10px]">全店工時費用(A1+B1)</td>
                        {weekDates.map((d, i) => <td key={i} className="border border-[#999] px-2 py-1 text-center text-[#333]">{Math.round(getDayTotalCost(d)).toLocaleString()}</td>)}
                        <td className="border border-[#999] px-2 py-1 text-center text-[#333]">-</td>
                        <td className="border border-[#999] px-2 py-1 text-center text-[#333]">{filteredEmps.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0).toLocaleString()}</td>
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
          <p>*報表僅計算在本店上班的排班類工時(非審核工時)。費用依勞基法計算（含平日加班費、休息日加班費、國定假日加倍工資）。</p>
          <p>*正職員工上班超過{LABOR_LAW_2026.regularHoursPerDay}小時，超出部分前2小時加給 {LABOR_LAW_2026.overtimeLimit2} 倍，後2小時加給 {LABOR_LAW_2026.overtimeLimit4} 倍。</p>
          <p>*國定假日出勤前8小時加倍發給（x{LABOR_LAW_2026.holidayOvertimeFirst8}），超過8小時再加給 x{LABOR_LAW_2026.holidayOvertimeAfter8}。</p>
          <p>*公司內部文件，禁止外洩。</p>
        </div>
      </div>

      {/* 列印預覽 */}
      {showPrintPreview && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-sm shadow-xl max-w-5xl w-full max-h-[90vh] overflow-auto m-4">
            <div className="bg-[#4a6fa5] text-white px-4 py-2 flex items-center justify-between sticky top-0 z-10">
              <span className="text-sm font-bold">列印預覽 - 當週人事費用推估參考</span>
              <div className="flex gap-2">
                <button onClick={executePrint} className="px-3 py-1 text-xs bg-white text-[#4a6fa5] rounded-sm font-bold hover:bg-gray-100">列印</button>
                <button onClick={() => setShowPrintPreview(false)} className="px-3 py-1 text-xs bg-transparent text-white border border-white/50 rounded-sm hover:bg-white/20">關閉</button>
              </div>
            </div>
            <div className="p-4" ref={printRef}>
              <div className="text-center text-base font-bold mb-2">當週人事費用推估參考</div>
              <div className="text-xs mb-3">
                <p>營業日期：{weekRangeStr}</p>
                <p>店號/店名：{filteredStores.find(s => s.id === selectedStore)?.code || ''} / {filteredStores.find(s => s.id === selectedStore)?.name || '總部'}</p>
                <p>員工編號：{user?.id || ''}</p>
                <p>製表日期：{new Date().toLocaleString('zh-TW')}</p>
              </div>
              <table className="w-full text-[10px] border-collapse">
                <thead>
                  <tr className="bg-[#e0e0e0]">
                    <th className="border border-[#333] px-2 py-1">員工編號</th>
                    <th className="border border-[#333] px-2 py-1">姓名</th>
                    {weekDates.map((d, i) => {
                      const info = getSmartDayType(d);
                      const headerClass = info.type === 'national_holiday' ? 'bg-[#ff2222] text-white' : info.type === 'holiday' ? 'bg-[#ffe0e0] text-[#cc0000]' : info.type === 'restday' ? 'bg-[#e0f0ff] text-[#0055aa]' : '';
                      return (
                        <th key={i} className={`border border-[#333] px-1 py-1 ${headerClass}`}>
                          {`${d.getMonth() + 1}/${d.getDate()}`}{shortDayNames[i]}
                          {info.holidayName && <div className="text-[8px] font-normal">{info.holidayName}</div>}
                        </th>
                      );
                    })}
                    <th className="border border-[#333] px-2 py-1">工時<br/>小計</th>
                    <th className="border border-[#333] px-2 py-1">費用<br/>小計</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmps.length === 0 ? (
                    <tr><td colSpan={11} className="border border-[#333] px-2 py-4 text-center text-[#999]">暫無員工資料</td></tr>
                  ) : filteredEmps.map(emp => (
                    <tr key={emp.id}>
                      <td className="border border-[#333] px-2 py-1 text-center">{emp.id}</td>
                      <td className="border border-[#333] px-2 py-1">{emp.name}</td>
                      {weekDates.map((d, i) => {
                        const s = getScheduleForCell(emp.id, d);
                        const info = getSmartDayType(d);
                        const cellBg = info.type === 'national_holiday' ? 'bg-[#ff2222]/10' : info.type === 'holiday' ? 'bg-[#ffe0e0]' : info.type === 'restday' ? 'bg-[#e0f0ff]' : '';
                        return (
                          <td key={i} className={`border border-[#333] px-1 py-1 text-center ${cellBg}`}>
                            {s?.startTime && s?.endTime ? (
                              <div>
                                <div>{s.startTime}-{s.endTime}</div>
                                <div>{s.hours}h</div>
                              </div>
                            ) : s?.dayType ? s.dayType : info.type !== 'workday' ? info.label : '-'}
                          </td>
                        );
                      })}
                      <td className="border border-[#333] px-2 py-1 text-center font-bold">{getEmployeeWeekHours(emp.id).toFixed(1)}</td>
                      <td className="border border-[#333] px-2 py-1 text-center font-bold">{getEmployeeWeekCost(emp.id).toLocaleString()}</td>
                    </tr>
                  ))}
                  {filteredEmps.length > 0 && (
                    <tr className="bg-[#e0e0e0] font-bold">
                      <td colSpan={2} className="border border-[#333] px-2 py-1">合計</td>
                      {weekDates.map((d, i) => <td key={i} className="border border-[#333] px-2 py-1 text-center">{getDayTotalHours(d).toFixed(1)}</td>)}
                      <td className="border border-[#333] px-2 py-1 text-center">{filteredEmps.reduce((t, e) => t + getEmployeeWeekHours(e.id), 0).toFixed(1)}</td>
                      <td className="border border-[#333] px-2 py-1 text-center">{filteredEmps.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0).toLocaleString()}</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <div className="mt-3 text-[9px] text-[#666]">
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
