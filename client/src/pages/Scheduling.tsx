/**
 * 排班管理頁面 - 仿原始考勤管理系統風格
 * 功能：安排班表、開啟本週費用排班表、列印本週班表
 * 包含例假日及休息日標示
 */
import { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';

interface Employee {
  id: string;
  name: string;
  position: string;
  employeeType?: string;
  hourlyRate: number;
  department?: string;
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
  const [selectedShift, setSelectedShift] = useState('全部');
  const [editingCell, setEditingCell] = useState<string | null>(null);
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editDayType, setEditDayType] = useState('工作日');
  const [showCostTable, setShowCostTable] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) { setLocation('/login'); return; }
    setUser(currentUser);
    const emps: Employee[] = JSON.parse(localStorage.getItem('employees') || '[]');
    setEmployees(emps);
    const scheds: ScheduleEntry[] = JSON.parse(localStorage.getItem('schedules') || '[]');
    setSchedules(scheds);
  }, [setLocation]);

  const weekDates = useMemo(() => {
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - now.getDay() + 1 + weekOffset * 7);
    const dates: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      dates.push(d);
    }
    return dates;
  }, [weekOffset]);

  const weekRangeStr = useMemo(() => {
    const fmt = (d: Date) =>
      `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    return `${fmt(weekDates[0])}~${fmt(weekDates[6])}`;
  }, [weekDates]);

  const dayNames = ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'];

  const getScheduleForCell = (empId: string, date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return schedules.find((s) => s.employeeId === empId && s.date === dateStr);
  };

  const getDayType = (date: Date, empId?: string): string => {
    if (empId) {
      const dateStr = date.toISOString().split('T')[0];
      const s = schedules.find((s) => s.employeeId === empId && s.date === dateStr);
      if (s?.dayType) return s.dayType;
    }
    const dow = date.getDay();
    if (dow === 0) return '例假日';
    if (dow === 6) return '休息日';
    return '工作日';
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
    const dateStr = date.toISOString().split('T')[0];
    const hours = calculateHours(editStart, editEnd);
    const newSchedules = schedules.filter(
      (s) => !(s.employeeId === empId && s.date === dateStr)
    );
    if (editStart && editEnd) {
      newSchedules.push({ employeeId: empId, date: dateStr, startTime: editStart, endTime: editEnd, hours, dayType: editDayType });
    } else if (editDayType !== '工作日') {
      newSchedules.push({ employeeId: empId, date: dateStr, startTime: '', endTime: '', hours: 0, dayType: editDayType });
    }
    setSchedules(newSchedules);
    localStorage.setItem('schedules', JSON.stringify(newSchedules));
    setEditingCell(null);
    toast.success('排班已保存');
  };

  const getEmployeeWeekHours = (empId: string) => weekDates.reduce((t, d) => t + (getScheduleForCell(empId, d)?.hours || 0), 0);
  const getEmployeeWeekCost = (empId: string) => { const e = employees.find((e) => e.id === empId); return e ? getEmployeeWeekHours(empId) * e.hourlyRate : 0; };
  const getDayTotalHours = (date: Date) => employees.reduce((t, e) => t + (getScheduleForCell(e.id, date)?.hours || 0), 0);
  const getDayTotalCost = (date: Date) => employees.reduce((t, e) => t + (getScheduleForCell(e.id, date)?.hours || 0) * e.hourlyRate, 0);

  const [showPrintPreview, setShowPrintPreview] = useState(false);

  const handlePrint = () => {
    setShowPrintPreview(true);
    toast.success('已開啟列印預覽，請點擊「列印」按鈕進行列印');
  };

  const executePrint = () => {
    const el = printRef.current;
    if (!el) return;
    const w = window.open('', '_blank');
    if (!w) { toast.error('無法開啟列印視窗'); return; }
    w.document.write(`<html><head><title>本週班表 - ${weekRangeStr}</title>
      <style>body{font-family:'Microsoft JhengHei',sans-serif;font-size:11px;margin:10px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #333;padding:4px 6px;text-align:center}th{background:#e0e0e0;font-weight:bold}.title{font-size:16px;font-weight:bold;text-align:center;margin-bottom:10px}.info{font-size:11px;margin-bottom:8px}.holiday{background:#ffe0e0}.restday{background:#e0f0ff}.total-row{background:#f0f0f0;font-weight:bold}@media print{body{margin:5mm}}</style></head><body>
      <div class="title">當週人事費用推估參考</div>
      <div class="info">營業日期：${weekRangeStr}<br/>店號/店名：${user?.department || '總部'}<br/>製表日期：${new Date().toLocaleString('zh-TW')}</div>
      ${el.innerHTML}
      <div style="margin-top:10px;font-size:10px;color:#666">*報表僅計算在本店上班的排班排班類工時(非審核工時)。<br/>*正職員工休息日、例假日、國定假日未上班均須納入人事費用參考。</div>
      </body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 500);
  };

  const getDayTypeColor = (dt: string) => {
    if (dt === '例假日') return 'bg-[#ffe0e0]';
    if (dt === '休息日') return 'bg-[#e0f0ff]';
    return '';
  };

  const getDayTypeBadge = (dt: string) => {
    if (dt === '例假日') return <span className="inline-block px-1 py-0.5 text-[8px] bg-[#ff4444] text-white rounded-sm ml-1">例假</span>;
    if (dt === '休息日') return <span className="inline-block px-1 py-0.5 text-[8px] bg-[#4488ff] text-white rounded-sm ml-1">休息</span>;
    return null;
  };

  if (!user) return null;

  return (
    <SystemLayout activeMenu="scheduling" activeSubMenu="/scheduling">
      <div className="max-w-full mx-auto">
        {/* 排班作業標題區 */}
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm flex items-center justify-between">
          <span className="text-sm font-bold">排班作業</span>
          <div className="flex gap-2">
            <button onClick={() => setShowCostTable(false)} className={`px-3 py-1 text-[11px] rounded-sm border ${!showCostTable ? 'bg-white text-[#4a6fa5] border-white font-bold' : 'bg-transparent text-white border-white/50 hover:bg-white/20'}`}>
              安排班表
            </button>
            <button onClick={() => setShowCostTable(true)} className={`px-3 py-1 text-[11px] rounded-sm border ${showCostTable ? 'bg-white text-[#4a6fa5] border-white font-bold' : 'bg-transparent text-white border-white/50 hover:bg-white/20'}`}>
              開啟本週費用排班表
            </button>
            <button onClick={handlePrint} className="px-3 py-1 text-[11px] rounded-sm border bg-transparent text-white border-white/50 hover:bg-white/20">
              列印本週班表
            </button>
          </div>
        </div>

        {/* 查詢條件區域 */}
        <div className="bg-white border border-[#999] border-t-0 p-3 mb-0">
          <div className="flex items-center gap-4 flex-wrap mb-3">
            <label className="text-xs text-[#333] font-medium">請選擇門市：</label>
            <select className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"><option>總部</option></select>
            <select className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"><option>總部</option></select>
            <select className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"><option>總部</option></select>
          </div>
          <div className="flex items-center gap-4 flex-wrap mb-3">
            <label className="text-xs text-[#333] font-medium">請選擇週區間：</label>
            <input type="text" value={weekRangeStr} readOnly className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-[#f8f8f8] text-[#333] w-48" />
            <button onClick={() => setWeekOffset((o) => o - 1)} className="px-2 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]">◀ 上週</button>
            <button onClick={() => setWeekOffset(0)} className="px-2 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]">本週</button>
            <button onClick={() => setWeekOffset((o) => o + 1)} className="px-2 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]">下週 ▶</button>
          </div>
          <div className="flex items-center gap-4 flex-wrap mb-2">
            <label className="text-xs text-[#333] font-medium">工作類型：</label>
            <select value={selectedWorkType} onChange={(e) => setSelectedWorkType(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
              <option value="全部">全部</option><option value="正職">正職</option><option value="兼職">兼職</option>
            </select>
            <label className="text-xs text-[#333] font-medium ml-4">時段（24小時制）：</label>
            <select value={selectedShift} onChange={(e) => setSelectedShift(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
              <option value="全部">全部</option><option>早班 06:00-14:00</option><option>中班 14:00-22:00</option><option>晚班 22:00-06:00</option>
            </select>
            <button className="px-3 py-1 text-xs bg-[#4a6fa5] text-white rounded-sm hover:bg-[#3a5f95]">確定</button>
            <span className="text-[10px] text-[#cc0000]">※請確認「週區間」、「工作類型」後，點擊「確定」即可帶出班表。</span>
          </div>
          {/* 圖例 */}
          <div className="flex items-center gap-4 mt-2 text-[10px] border-t border-[#e0e0e0] pt-2">
            <span className="font-medium text-[#333]">圖例：</span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-[#ffe0e0] border border-[#ff9999]"></span> 例假日</span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-[#e0f0ff] border border-[#99ccff]"></span> 休息日</span>
            <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 bg-white border border-[#ccc]"></span> 工作日</span>
          </div>
        </div>

        {/* 開啟本週費用排班表 checkbox */}
        <div className="bg-[#f0f0f0] border border-[#999] border-t-0 px-3 py-2 flex items-center gap-2">
          <input type="checkbox" checked={showCostTable} onChange={(e) => setShowCostTable(e.target.checked)} id="costToggle" className="accent-[#4a6fa5]" />
          <label htmlFor="costToggle" className="text-xs text-[#333] font-medium cursor-pointer">開啟本週費用排班表</label>
        </div>

        {/* 排班表格 */}
        <div className="overflow-x-auto" ref={printRef}>
          <table className="w-full text-[11px] border-collapse bg-white">
            <thead>
              <tr className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0]">
                <th className="border border-[#ccc] px-2 py-2 text-[#333] font-semibold w-20" rowSpan={2}>員工編號</th>
                <th className="border border-[#ccc] px-2 py-2 text-[#333] font-semibold w-16" rowSpan={2}>姓名</th>
                {weekDates.map((date, i) => {
                  const dt = getDayType(date);
                  return (
                    <th key={i} className={`border border-[#ccc] px-1 py-1 text-[#333] font-semibold min-w-[100px] ${getDayTypeColor(dt)}`}>
                      <div className="text-[10px]">{`${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`}</div>
                      <div className="flex items-center justify-center">{dayNames[i]}{getDayTypeBadge(dt)}</div>
                    </th>
                  );
                })}
                <th className="border border-[#ccc] px-2 py-2 text-[#333] font-semibold w-14" rowSpan={2}>工時</th>
                {showCostTable && <th className="border border-[#ccc] px-2 py-2 text-[#333] font-semibold w-16" rowSpan={2}>費用<br/><span className="text-[9px] font-normal">小記</span></th>}
              </tr>
              <tr className="bg-[#f0f0f0]">
                {weekDates.map((date, i) => {
                  const dt = getDayType(date);
                  return <th key={i} className={`border border-[#ccc] px-1 py-1 text-[9px] text-[#666] font-normal ${getDayTypeColor(dt)}`}>建議工時：25~29</th>;
                })}
              </tr>
            </thead>
            <tbody>
              {employees.length === 0 ? (
                <tr><td colSpan={showCostTable ? 11 : 10} className="border border-[#ccc] px-4 py-8 text-center text-[#999]">暫無員工資料，請先至「員工資料」新增員工後再進行排班。</td></tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-[#f5f5f5]">
                    <td className="border border-[#ccc] px-2 py-1 text-[#333] font-mono text-center">{emp.id}</td>
                    <td className="border border-[#ccc] px-2 py-1 text-[#333]">{emp.name}</td>
                    {weekDates.map((date, di) => {
                      const schedule = getScheduleForCell(emp.id, date);
                      const cellKey = `${emp.id}-${date.toISOString().split('T')[0]}`;
                      const dt = schedule?.dayType || getDayType(date);
                      return (
                        <td key={di} className={`border border-[#ccc] px-1 py-1 text-center cursor-pointer hover:bg-[#e8f0ff] min-w-[100px] ${getDayTypeColor(dt)}`}
                          onClick={() => { if (editingCell !== cellKey) { setEditingCell(cellKey); setEditStart(schedule?.startTime || ''); setEditEnd(schedule?.endTime || ''); setEditDayType(dt); } }}>
                          {editingCell === cellKey ? (
                            <div className="flex flex-col gap-1 p-1">
                              <select value={editDayType} onChange={(e) => setEditDayType(e.target.value)} className="text-[9px] border border-[#999] rounded-sm px-1 py-0.5 w-full" onClick={(e) => e.stopPropagation()}>
                                <option value="工作日">工作日</option><option value="例假日">例假日</option><option value="休息日">休息日</option>
                              </select>
                              {editDayType === '工作日' && (
                                <>
                                  <input type="time" value={editStart} onChange={(e) => setEditStart(e.target.value)} className="text-[10px] border border-[#999] rounded-sm px-1 py-0.5 w-full" onClick={(e) => e.stopPropagation()} />
                                  <input type="time" value={editEnd} onChange={(e) => setEditEnd(e.target.value)} className="text-[10px] border border-[#999] rounded-sm px-1 py-0.5 w-full" onClick={(e) => e.stopPropagation()} />
                                </>
                              )}
                              <div className="flex gap-1">
                                <button onClick={(e) => { e.stopPropagation(); handleSaveCell(emp.id, date); }} className="text-[9px] bg-[#4a6fa5] text-white px-1 py-0.5 rounded-sm flex-1">存</button>
                                <button onClick={(e) => { e.stopPropagation(); setEditingCell(null); }} className="text-[9px] bg-[#999] text-white px-1 py-0.5 rounded-sm flex-1">取消</button>
                              </div>
                            </div>
                          ) : schedule && schedule.startTime ? (
                            <div><div className="text-[10px] text-[#333]">{schedule.startTime}~{schedule.endTime}</div><div className="text-[9px] text-[#666]">{schedule.hours}h</div></div>
                          ) : dt !== '工作日' ? (
                            <div className="text-[10px] text-[#999] italic">{dt}</div>
                          ) : (
                            <span className="text-[10px] text-[#ccc]">-</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="border border-[#ccc] px-2 py-1 text-center text-[#333] font-semibold">{getEmployeeWeekHours(emp.id).toFixed(1)}</td>
                    {showCostTable && <td className="border border-[#ccc] px-2 py-1 text-center text-[#333] font-semibold">{getEmployeeWeekCost(emp.id).toFixed(0)}</td>}
                  </tr>
                ))
              )}
              {/* 合計行 */}
              {employees.length > 0 && (
                <>
                  <tr className="bg-[#e8e8e8] font-semibold">
                    <td colSpan={2} className="border border-[#ccc] px-2 py-1 text-[#333]">本店上班總計(A)</td>
                    {weekDates.map((d, i) => <td key={i} className="border border-[#ccc] px-2 py-1 text-center text-[#333]">{getDayTotalHours(d).toFixed(1)}</td>)}
                    <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">{employees.reduce((t, e) => t + getEmployeeWeekHours(e.id), 0).toFixed(1)}</td>
                    {showCostTable && <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">{employees.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0).toFixed(0)}</td>}
                  </tr>
                  {showCostTable && (
                    <>
                      <tr className="bg-[#e0e0e0] font-semibold">
                        <td colSpan={2} className="border border-[#ccc] px-2 py-1 text-[#333]">本店上班費用(A1)</td>
                        {weekDates.map((d, i) => <td key={i} className="border border-[#ccc] px-2 py-1 text-center text-[#333]">{getDayTotalCost(d).toFixed(0)}</td>)}
                        <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">-</td>
                        <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">{employees.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0).toFixed(0)}</td>
                      </tr>
                      <tr className="bg-[#f0f0f0]">
                        <td colSpan={2} className="border border-[#ccc] px-2 py-1 text-[#333] text-[10px]">他店支援總計(B)</td>
                        {weekDates.map((_, i) => <td key={i} className="border border-[#ccc] px-2 py-1 text-center text-[#333]">0.0</td>)}
                        <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">0.0</td>
                        <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">0</td>
                      </tr>
                      <tr className="bg-[#f0f0f0]">
                        <td colSpan={2} className="border border-[#ccc] px-2 py-1 text-[#333] text-[10px]">他店支援費用(B1)</td>
                        {weekDates.map((_, i) => <td key={i} className="border border-[#ccc] px-2 py-1 text-center text-[#333]">0</td>)}
                        <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">-</td>
                        <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">0</td>
                      </tr>
                      <tr className="bg-[#d8d8d8] font-bold">
                        <td colSpan={2} className="border border-[#ccc] px-2 py-1 text-[#333]">全店工時總計(A+B)</td>
                        {weekDates.map((d, i) => <td key={i} className="border border-[#ccc] px-2 py-1 text-center text-[#333]">{getDayTotalHours(d).toFixed(1)}</td>)}
                        <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">{employees.reduce((t, e) => t + getEmployeeWeekHours(e.id), 0).toFixed(1)}</td>
                        <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">-</td>
                      </tr>
                      <tr className="bg-[#d0d0d0] font-bold">
                        <td colSpan={2} className="border border-[#ccc] px-2 py-1 text-[#333]">全店工時費用(A1+B1)</td>
                        {weekDates.map((d, i) => <td key={i} className="border border-[#ccc] px-2 py-1 text-center text-[#333]">{getDayTotalCost(d).toFixed(0)}</td>)}
                        <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">-</td>
                        <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">{employees.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0).toFixed(0)}</td>
                      </tr>
                    </>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* 底部信息 */}
        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2 text-[10px] text-[#666]">
          <p>📌 上次修改人：{user?.name || '-'} 　上次修改時間：{new Date().toLocaleString('zh-TW')}</p>
          <p className="mt-1">*報表僅計算在本店上班的排班排班類工時(非審核工時)。</p>
          <p>*正職員工休息日、例假日、國定假日未上班均須納入人事費用參考。</p>
        </div>
      </div>

      {/* 列印預覽彈窗 */}
      {showPrintPreview && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-sm shadow-xl max-w-4xl w-full max-h-[90vh] overflow-auto m-4">
            <div className="bg-[#4a6fa5] text-white px-4 py-2 flex items-center justify-between">
              <span className="text-sm font-bold">列印預覽 - 當週人事費用推估參考</span>
              <div className="flex gap-2">
                <button onClick={executePrint} className="px-3 py-1 text-xs bg-white text-[#4a6fa5] rounded-sm font-bold hover:bg-gray-100">列印</button>
                <button onClick={() => setShowPrintPreview(false)} className="px-3 py-1 text-xs bg-transparent text-white border border-white/50 rounded-sm hover:bg-white/20">關閉</button>
              </div>
            </div>
            <div className="p-4">
              <div className="text-center text-base font-bold mb-2">當週人事費用推估參考</div>
              <div className="text-xs mb-3">
                <p>營業日期：{weekRangeStr}</p>
                <p>店號/店名：{user?.department || '總部'}</p>
                <p>製表日期：{new Date().toLocaleString('zh-TW')}</p>
              </div>
              <table className="w-full text-[10px] border-collapse">
                <thead>
                  <tr className="bg-[#e0e0e0]">
                    <th className="border border-[#333] px-2 py-1">員工編號</th>
                    <th className="border border-[#333] px-2 py-1">姓名</th>
                    {weekDates.map((d, i) => (
                      <th key={i} className={`border border-[#333] px-1 py-1 ${getDayType(d) === '例假日' ? 'bg-[#ffe0e0]' : getDayType(d) === '休息日' ? 'bg-[#e0f0ff]' : ''}`}>
                        {`${d.getMonth()+1}/${d.getDate()}`}<br/>{dayNames[i]}
                      </th>
                    ))}
                    <th className="border border-[#333] px-2 py-1">工時</th>
                    <th className="border border-[#333] px-2 py-1">費用小計</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.length === 0 ? (
                    <tr><td colSpan={10} className="border border-[#333] px-2 py-4 text-center text-[#999]">暫無員工資料</td></tr>
                  ) : employees.map((emp) => (
                    <tr key={emp.id}>
                      <td className="border border-[#333] px-2 py-1">{emp.id}</td>
                      <td className="border border-[#333] px-2 py-1">{emp.name}</td>
                      {weekDates.map((d, i) => {
                        const s = getScheduleForCell(emp.id, d);
                        const dt = getDayType(d, emp.id);
                        return (
                          <td key={i} className={`border border-[#333] px-1 py-1 ${dt === '例假日' ? 'bg-[#ffe0e0]' : dt === '休息日' ? 'bg-[#e0f0ff]' : ''}`}>
                            {s?.startTime && s?.endTime ? `${s.startTime}-${s.endTime}` : dt !== '工作日' ? dt : '-'}
                            {s?.hours ? <div>{s.hours}h</div> : null}
                          </td>
                        );
                      })}
                      <td className="border border-[#333] px-2 py-1 font-bold">{getEmployeeWeekHours(emp.id)}</td>
                      <td className="border border-[#333] px-2 py-1 font-bold">{getEmployeeWeekCost(emp.id).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-3 text-[9px] text-[#666]">
                <p>*報表僅計算在本店上班的排班排班類工時(非審核工時)。</p>
                <p>*正職員工休息日、例假日、國定假日未上班均須納入人事費用參考。</p>
                <p>*公司內部文件，禁止外洩。</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </SystemLayout>
  );
}
