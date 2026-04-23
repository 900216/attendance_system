/**
 * 排班管理頁面 - 仿原始考勤管理系統風格
 * 包含週區間選擇、工作類型、建議工時、排班表格
 */

import { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';

interface Employee {
  id: string;
  name: string;
  position: string;
  hourlyRate: number;
}

interface ScheduleEntry {
  employeeId: string;
  date: string;
  startTime: string;
  endTime: string;
  hours: number;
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

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);

    const emps: Employee[] = JSON.parse(localStorage.getItem('employees') || '[]');
    setEmployees(emps);

    const scheds: ScheduleEntry[] = JSON.parse(localStorage.getItem('schedules') || '[]');
    setSchedules(scheds);
  }, [setLocation]);

  // 計算當前週的日期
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
      newSchedules.push({
        employeeId: empId,
        date: dateStr,
        startTime: editStart,
        endTime: editEnd,
        hours,
      });
    }

    setSchedules(newSchedules);
    localStorage.setItem('schedules', JSON.stringify(newSchedules));
    setEditingCell(null);
    toast.success('排班已保存');
  };

  const getEmployeeWeekHours = (empId: string) => {
    return weekDates.reduce((total, date) => {
      const schedule = getScheduleForCell(empId, date);
      return total + (schedule?.hours || 0);
    }, 0);
  };

  const getEmployeeWeekCost = (empId: string) => {
    const emp = employees.find((e) => e.id === empId);
    if (!emp) return 0;
    return getEmployeeWeekHours(empId) * emp.hourlyRate;
  };

  const getDayTotalHours = (date: Date) => {
    return employees.reduce((total, emp) => {
      const schedule = getScheduleForCell(emp.id, date);
      return total + (schedule?.hours || 0);
    }, 0);
  };

  const getDayTotalCost = (date: Date) => {
    return employees.reduce((total, emp) => {
      const schedule = getScheduleForCell(emp.id, date);
      return total + (schedule?.hours || 0) * emp.hourlyRate;
    }, 0);
  };

  if (!user) return null;

  return (
    <SystemLayout activeMenu="scheduling" activeSubMenu="/scheduling">
      <div className="max-w-full mx-auto">
        {/* 排班作業標題區 */}
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm flex items-center gap-2">
          <span className="text-sm font-bold">排班作業</span>
        </div>

        {/* 查詢條件區域 */}
        <div className="bg-white border border-[#999] border-t-0 p-3 mb-0">
          <div className="flex items-center gap-4 flex-wrap mb-3">
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#333] font-medium">請選擇門市：</label>
              <select className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
                <option>總部</option>
              </select>
              <select className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
                <option>總部</option>
              </select>
              <select className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
                <option>總部</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap mb-3">
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#333] font-medium">請選擇週區間：</label>
              <input
                type="text"
                value={weekRangeStr}
                readOnly
                className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-[#f8f8f8] text-[#333] w-48"
              />
              <button
                onClick={() => setWeekOffset((o) => o - 1)}
                className="px-2 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]"
              >
                ◀ 上週
              </button>
              <button
                onClick={() => setWeekOffset(0)}
                className="px-2 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]"
              >
                本週
              </button>
              <button
                onClick={() => setWeekOffset((o) => o + 1)}
                className="px-2 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]"
              >
                下週 ▶
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#333] font-medium">工作類型：</label>
              <select
                value={selectedWorkType}
                onChange={(e) => setSelectedWorkType(e.target.value)}
                className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
              >
                <option>全部</option>
                <option>正職</option>
                <option>兼職</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#333] font-medium">時段（24小時制）：</label>
              <select className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
                <option>全部</option>
                <option>早班 06:00-14:00</option>
                <option>中班 14:00-22:00</option>
                <option>晚班 22:00-06:00</option>
              </select>
            </div>
            <button className="px-3 py-1 text-xs bg-[#4a6fa5] text-white border border-[#3a5f95] rounded-sm hover:bg-[#3a5f95] font-medium">
              確定
            </button>
            <span className="text-[10px] text-[#cc0000]">
              ※請確認「週區間」、「工作類型」後，點擊「確定」即可帶出班表。
            </span>
          </div>
        </div>

        {/* 開啟本週費用排班表按鈕 */}
        <div className="bg-[#fff3cd] border border-[#ffc107] border-t-0 px-3 py-2 flex items-center gap-2">
          <span className="text-xs text-[#856404] font-medium">
            📋 開啟本週費用排班表
          </span>
        </div>

        {/* 排班表格 */}
        <div className="bg-white border border-[#999] border-t-0 overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-[#e8e8e8]">
                <th className="border border-[#ccc] px-2 py-1.5 text-[#333] font-semibold text-left min-w-[60px]" rowSpan={2}>
                  員工編號
                </th>
                <th className="border border-[#ccc] px-2 py-1.5 text-[#333] font-semibold text-left min-w-[60px]" rowSpan={2}>
                  姓名
                </th>
                {weekDates.map((date, i) => (
                  <th
                    key={i}
                    className={`border border-[#ccc] px-2 py-1 text-center min-w-[100px] ${
                      i >= 5 ? 'bg-[#ffe0e0]' : 'bg-[#e8e8e8]'
                    }`}
                  >
                    <div className="text-[10px] text-[#666]">
                      {date.getFullYear()}/{String(date.getMonth() + 1).padStart(2, '0')}/{String(date.getDate()).padStart(2, '0')}
                    </div>
                    <div className="text-[#333] font-semibold">{dayNames[i]}</div>
                  </th>
                ))}
                <th className="border border-[#ccc] px-2 py-1.5 text-[#333] font-semibold text-center min-w-[50px]" rowSpan={2}>
                  工時
                </th>
                <th className="border border-[#ccc] px-2 py-1.5 text-[#333] font-semibold text-center min-w-[60px]" rowSpan={2}>
                  費用
                </th>
              </tr>
              <tr className="bg-[#f0f0f0]">
                {weekDates.map((_, i) => (
                  <th
                    key={i}
                    className={`border border-[#ccc] px-2 py-1 text-center text-[10px] text-[#666] ${
                      i >= 5 ? 'bg-[#fff0f0]' : 'bg-[#f0f0f0]'
                    }`}
                  >
                    建議工時：25~29
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={11} className="border border-[#ccc] px-4 py-8 text-center text-[#999]">
                    暫無員工資料。請先至「員工資料」新增員工後再進行排班。
                  </td>
                </tr>
              ) : (
                employees.map((emp, empIdx) => (
                  <tr key={emp.id} className={empIdx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}>
                    <td className="border border-[#ccc] px-2 py-1 text-[#333] font-mono">
                      {emp.id}
                    </td>
                    <td className="border border-[#ccc] px-2 py-1 text-[#333]">
                      {emp.name}
                    </td>
                    {weekDates.map((date, di) => {
                      const cellKey = `${emp.id}-${date.toISOString().split('T')[0]}`;
                      const schedule = getScheduleForCell(emp.id, date);
                      const isEditing = editingCell === cellKey;

                      return (
                        <td
                          key={di}
                          className={`border border-[#ccc] px-1 py-1 text-center cursor-pointer hover:bg-[#e8f0ff] ${
                            di >= 5 ? 'bg-[#fff8f8]' : ''
                          }`}
                          onClick={() => {
                            if (!isEditing) {
                              setEditingCell(cellKey);
                              setEditStart(schedule?.startTime || '09:00');
                              setEditEnd(schedule?.endTime || '18:00');
                            }
                          }}
                        >
                          {isEditing ? (
                            <div className="flex flex-col gap-1">
                              <input
                                type="time"
                                value={editStart}
                                onChange={(e) => setEditStart(e.target.value)}
                                className="text-[10px] border border-[#999] rounded-sm px-1 py-0.5 w-full"
                                onClick={(e) => e.stopPropagation()}
                              />
                              <input
                                type="time"
                                value={editEnd}
                                onChange={(e) => setEditEnd(e.target.value)}
                                className="text-[10px] border border-[#999] rounded-sm px-1 py-0.5 w-full"
                                onClick={(e) => e.stopPropagation()}
                              />
                              <div className="flex gap-1">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSaveCell(emp.id, date);
                                  }}
                                  className="text-[9px] bg-[#4a6fa5] text-white px-1 py-0.5 rounded-sm flex-1"
                                >
                                  存
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingCell(null);
                                  }}
                                  className="text-[9px] bg-[#999] text-white px-1 py-0.5 rounded-sm flex-1"
                                >
                                  取消
                                </button>
                              </div>
                            </div>
                          ) : schedule ? (
                            <div>
                              <div className="text-[10px] text-[#333]">
                                {schedule.startTime}~{schedule.endTime}
                              </div>
                              <div className="text-[9px] text-[#666]">
                                {schedule.hours}h
                              </div>
                            </div>
                          ) : (
                            <span className="text-[10px] text-[#ccc]">-</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="border border-[#ccc] px-2 py-1 text-center text-[#333] font-semibold">
                      {getEmployeeWeekHours(emp.id).toFixed(1)}
                    </td>
                    <td className="border border-[#ccc] px-2 py-1 text-center text-[#333] font-semibold">
                      {getEmployeeWeekCost(emp.id).toFixed(0)}
                    </td>
                  </tr>
                ))
              )}

              {/* 合計行 */}
              {employees.length > 0 && (
                <>
                  <tr className="bg-[#e8e8e8] font-semibold">
                    <td colSpan={2} className="border border-[#ccc] px-2 py-1 text-[#333]">
                      本店上班總計(A)
                    </td>
                    {weekDates.map((date, di) => (
                      <td key={di} className="border border-[#ccc] px-2 py-1 text-center text-[#333]">
                        {getDayTotalHours(date).toFixed(1)}
                      </td>
                    ))}
                    <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">
                      {employees.reduce((t, e) => t + getEmployeeWeekHours(e.id), 0).toFixed(1)}
                    </td>
                    <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">
                      {employees.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0).toFixed(0)}
                    </td>
                  </tr>
                  <tr className="bg-[#e0e0e0] font-semibold">
                    <td colSpan={2} className="border border-[#ccc] px-2 py-1 text-[#333]">
                      本店上班費用(A1)
                    </td>
                    {weekDates.map((date, di) => (
                      <td key={di} className="border border-[#ccc] px-2 py-1 text-center text-[#333]">
                        {getDayTotalCost(date).toFixed(0)}
                      </td>
                    ))}
                    <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">
                      -
                    </td>
                    <td className="border border-[#ccc] px-2 py-1 text-center text-[#333]">
                      {employees.reduce((t, e) => t + getEmployeeWeekCost(e.id), 0).toFixed(0)}
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* 底部信息 */}
        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2 text-[10px] text-[#666]">
          <p>📌 上次修改人：{user?.name || '-'} 　上次修改時間：{new Date().toLocaleString('zh-TW')}</p>
          <p className="mt-1">*報表僅計算在本店上班的排班排班類工時(非審核工時)。</p>
        </div>
      </div>
    </SystemLayout>
  );
}
