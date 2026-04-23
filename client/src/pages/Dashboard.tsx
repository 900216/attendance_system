/**
 * 主儀表板頁面 - 工作清單模式
 * 正職國定假日表（依行政院頒布）
 * ZONE/門市選擇
 */

import { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import {
  getHolidaysForYear,
  getMonthHolidays,
  isNationalHoliday,
  getZones,
  getStores,
  getStoresByZone,
  getDayTypeByLaw,
  type Holiday,
  type Zone,
  type Store,
} from '@/lib/holidays';

interface WorkItem {
  id: string;
  title: string;
  category: string;
  dateRange: string;
  date: string;
  status: '未完成' | '已完成';
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedZone, setSelectedZone] = useState('');
  const [selectedStore, setSelectedStore] = useState('');
  const [zones, setZones] = useState<Zone[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [filteredStores, setFilteredStores] = useState<Store[]>([]);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) { setLocation('/login'); return; }
    setUser(currentUser);
    const z = getZones();
    const s = getStores();
    setZones(z);
    setStores(s);
    if (z.length > 0) {
      setSelectedZone(z[0].id);
      setFilteredStores(s.filter(st => st.zoneId === z[0].id));
      if (s.filter(st => st.zoneId === z[0].id).length > 0) {
        setSelectedStore(s.filter(st => st.zoneId === z[0].id)[0].id);
      }
    }
  }, [setLocation]);

  useEffect(() => {
    if (selectedZone) {
      const fs = getStoresByZone(selectedZone);
      setFilteredStores(fs);
      if (fs.length > 0 && !fs.find(s => s.id === selectedStore)) {
        setSelectedStore(fs[0].id);
      }
    }
  }, [selectedZone]);

  const workItems: WorkItem[] = [
    { id: '1', title: '排班作業', category: '排班作業', dateRange: getWeekRange(), date: new Date().toLocaleDateString('zh-TW'), status: '未完成' },
    { id: '2', title: '審核作業', category: '審核作業', dateRange: '', date: new Date().toLocaleDateString('zh-TW'), status: '已完成' },
    { id: '3', title: '盤點作業', category: '盤點作業', dateRange: getMonthRange(), date: new Date().toLocaleDateString('zh-TW'), status: '已完成' },
  ];

  function getWeekRange() {
    const now = new Date();
    const start = new Date(now);
    start.setDate(now.getDate() - now.getDay() + 1);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const fmt = (d: Date) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    return `${fmt(start)}~${fmt(end)}`;
  }

  function getMonthRange() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const fmt = (d: Date) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    return `${fmt(start)}~${fmt(end)}`;
  }

  const generateCalendar = (year: number, month: number) => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const weeks: (number | null)[][] = [];
    let currentWeek: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) currentWeek.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      currentWeek.push(day);
      if (currentWeek.length === 7) { weeks.push(currentWeek); currentWeek = []; }
    }
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null);
      weeks.push(currentWeek);
    }
    return weeks;
  };

  const prevMonth = new Date(currentMonth);
  prevMonth.setMonth(prevMonth.getMonth() - 1);
  const nextMonth = new Date(currentMonth);
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  const today = new Date();

  // 取得當年度國定假日
  const currentYear = currentMonth.getFullYear();
  const yearHolidays = useMemo(() => getHolidaysForYear(currentYear), [currentYear]);

  // 取得當前選擇的門市名稱
  const currentStoreName = stores.find(s => s.id === selectedStore)?.name || '總部';
  const currentStoreCode = stores.find(s => s.id === selectedStore)?.code || '';

  if (!user) return null;

  return (
    <SystemLayout>
      <div className="max-w-6xl mx-auto">
        {/* ZONE/門市選擇區域 */}
        <div className="bg-white border border-[#999] rounded-sm mb-4 p-3">
          <div className="flex items-center gap-4 flex-wrap">
            <label className="text-xs text-[#333] font-medium">ZONE：</label>
            <select
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
            >
              {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
            <label className="text-xs text-[#333] font-medium">區：</label>
            <select className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
              {filteredStores.length > 0 ? (
                Array.from(new Set(filteredStores.map(s => s.district || ''))).filter(Boolean).map(d => (
                  <option key={d} value={d}>{d}</option>
                ))
              ) : <option>全部</option>}
            </select>
            <label className="text-xs text-[#333] font-medium">門市：</label>
            <select
              value={selectedStore}
              onChange={(e) => setSelectedStore(e.target.value)}
              className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
            >
              {filteredStores.map(s => <option key={s.id} value={s.id}>{s.code} {s.name}</option>)}
            </select>
          </div>
        </div>

        {/* 工作清單 */}
        <div className="bg-white border border-[#999] rounded-sm mb-4">
          <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] border-b border-[#999] px-3 py-2">
            <h2 className="text-sm font-bold text-[#333]">工作清單列表</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#f0f0f0] border-b border-[#ccc]">
                  <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">工作</th>
                  <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">工作類別</th>
                  <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">日期</th>
                  <th className="px-3 py-2 text-left text-[#333] font-semibold">狀態</th>
                </tr>
              </thead>
              <tbody>
                {workItems.map((item, idx) => (
                  <tr key={item.id} className={`border-b border-[#e0e0e0] hover:bg-[#e8f0ff] cursor-pointer ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}
                    onClick={() => { if (item.category === '排班作業') setLocation('/scheduling'); }}>
                    <td className="px-3 py-2 text-[#333] border-r border-[#e0e0e0]">
                      <span className="text-[#0066cc] underline cursor-pointer">{item.title}{item.dateRange && `(${item.dateRange})`}</span>
                    </td>
                    <td className="px-3 py-2 text-[#333] border-r border-[#e0e0e0]">{item.category}</td>
                    <td className="px-3 py-2 text-[#333] border-r border-[#e0e0e0]">{item.date}</td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${item.status === '未完成' ? 'bg-[#fff3cd] text-[#856404] border border-[#ffc107]' : 'bg-[#d4edda] text-[#155724] border border-[#28a745]'}`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 正職國定假日表 - 三個月日曆 */}
        <div className="bg-white border border-[#999] rounded-sm mb-4">
          <div className="bg-gradient-to-b from-[#4a6fa5] to-[#3a5f95] border-b border-[#999] px-3 py-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">正職國定假日表（依行政院人事行政總處公告）</h2>
            <div className="flex gap-2">
              <button onClick={() => { const d = new Date(currentMonth); d.setMonth(d.getMonth() - 3); setCurrentMonth(d); }}
                className="px-2 py-0.5 text-[10px] bg-white/20 text-white rounded-sm hover:bg-white/30 border border-white/30">◀ 前三月</button>
              <button onClick={() => setCurrentMonth(new Date())}
                className="px-2 py-0.5 text-[10px] bg-white text-[#4a6fa5] rounded-sm font-bold hover:bg-gray-100">本月</button>
              <button onClick={() => { const d = new Date(currentMonth); d.setMonth(d.getMonth() + 3); setCurrentMonth(d); }}
                className="px-2 py-0.5 text-[10px] bg-white/20 text-white rounded-sm hover:bg-white/30 border border-white/30">後三月 ▶</button>
            </div>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[prevMonth, currentMonth, nextMonth].map((monthDate, mi) => {
              const year = monthDate.getFullYear();
              const month = monthDate.getMonth();
              const weeks = generateCalendar(year, month);
              const isCurrentMonth = mi === 1;
              const monthHolidays = getMonthHolidays(year, month + 1);

              return (
                <div key={mi} className="border border-[#ccc] rounded-sm">
                  <div className={`text-center py-1.5 text-xs font-bold border-b border-[#ccc] ${isCurrentMonth ? 'bg-[#4a6fa5] text-white' : 'bg-[#e8e8e8] text-[#333]'}`}>
                    {year}年{month + 1}月
                  </div>
                  <table className="w-full text-[10px]">
                    <thead>
                      <tr className="bg-[#f0f0f0]">
                        {['日', '一', '二', '三', '四', '五', '六'].map((d) => (
                          <th key={d} className={`py-1 text-center font-semibold ${d === '六' || d === '日' ? 'text-[#cc0000]' : 'text-[#333]'}`}>{d}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {weeks.map((week, wi) => (
                        <tr key={wi}>
                          {week.map((day, di) => {
                            if (!day) return <td key={di} className="py-1.5 text-center"></td>;

                            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                            const holiday = isNationalHoliday(dateStr);
                            const dayType = getDayTypeByLaw(dateStr);
                            const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                            const isWeekend = di === 0 || di === 6;

                            let cellClass = 'py-1.5 text-center relative ';
                            let textClass = '';

                            if (isToday) {
                              cellClass += 'font-bold ';
                              textClass = 'bg-[#4a6fa5] text-white rounded-full w-5 h-5 flex items-center justify-center mx-auto text-[9px]';
                            } else if (dayType === 'national_holiday') {
                              cellClass += 'font-bold ';
                              textClass = 'bg-[#ff2222] text-white rounded-full w-5 h-5 flex items-center justify-center mx-auto text-[9px]';
                            } else if (isWeekend) {
                              textClass = 'text-[#cc0000]';
                            } else {
                              textClass = 'text-[#333]';
                            }

                            return (
                              <td key={di} className={cellClass} title={holiday ? holiday.name : ''}>
                                {textClass.includes('flex') ? (
                                  <div className={textClass}>{day}</div>
                                ) : (
                                  <span className={textClass}>{day}</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {/* 該月國定假日列表 */}
                  {monthHolidays.length > 0 && (
                    <div className="border-t border-[#e0e0e0] px-2 py-1.5 bg-[#fffaf0]">
                      {monthHolidays.map((h, i) => (
                        <div key={i} className="flex items-center gap-1 text-[9px] leading-relaxed">
                          <span className="inline-block w-2 h-2 rounded-full bg-[#ff2222] shrink-0"></span>
                          <span className="text-[#333]">
                            {h.date.split('-')[1]}/{h.date.split('-')[2]} {h.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 圖例說明 */}
          <div className="px-4 pb-3 flex items-center gap-6 text-[10px] border-t border-[#e0e0e0] pt-2 mx-4">
            <span className="font-semibold text-[#333]">圖例：</span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-4 h-4 rounded-full bg-[#ff2222] text-white text-[8px] flex items-center justify-center leading-none">1</span>
              <span className="text-[#333]">國定假日</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-4 h-4 rounded-full bg-[#4a6fa5] text-white text-[8px] flex items-center justify-center leading-none">1</span>
              <span className="text-[#333]">今日</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="text-[#cc0000] font-bold">六/日</span>
              <span className="text-[#333]">例假日/休息日</span>
            </span>
          </div>
        </div>

        {/* 年度國定假日一覽表 */}
        <div className="bg-white border border-[#999] rounded-sm">
          <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] border-b border-[#999] px-3 py-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#333]">{currentYear} 年度國定假日一覽表（依行政院人事行政總處公告）</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#f0f0f0] border-b border-[#ccc]">
                  <th className="px-3 py-2 text-center text-[#333] font-semibold border-r border-[#ddd] w-8">#</th>
                  <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">假日名稱</th>
                  <th className="px-3 py-2 text-center text-[#333] font-semibold border-r border-[#ddd]">日期</th>
                  <th className="px-3 py-2 text-center text-[#333] font-semibold border-r border-[#ddd]">星期</th>
                  <th className="px-3 py-2 text-left text-[#333] font-semibold">備註</th>
                </tr>
              </thead>
              <tbody>
                {yearHolidays.filter(h => h.type === 'national').map((h, idx) => {
                  const d = new Date(h.date + 'T00:00:00');
                  const dayNames = ['日', '一', '二', '三', '四', '五', '六'];
                  const dow = d.getDay();
                  const isSubstitute = h.name.includes('補假');
                  const isPast = d < today;

                  return (
                    <tr key={idx} className={`border-b border-[#e0e0e0] ${isSubstitute ? 'bg-[#fff8e0]' : idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'} ${isPast ? 'opacity-60' : ''}`}>
                      <td className="px-3 py-1.5 text-center text-[#666] border-r border-[#e0e0e0]">{idx + 1}</td>
                      <td className="px-3 py-1.5 border-r border-[#e0e0e0]">
                        <span className={`font-medium ${isSubstitute ? 'text-[#996600]' : 'text-[#cc0000]'}`}>
                          {h.name}
                        </span>
                      </td>
                      <td className="px-3 py-1.5 text-center border-r border-[#e0e0e0]">
                        <span className="font-mono text-[#333]">{h.date.replace(/-/g, '/')}</span>
                      </td>
                      <td className="px-3 py-1.5 text-center border-r border-[#e0e0e0]">
                        <span className={`${dow === 0 || dow === 6 ? 'text-[#cc0000] font-bold' : 'text-[#333]'}`}>
                          星期{dayNames[dow]}
                        </span>
                      </td>
                      <td className="px-3 py-1.5 text-[#666]">
                        {isSubstitute ? '補假日' : dow === 0 ? '適逢週日，次日(週一)補假' : dow === 6 ? '適逢週六，前日(週五)補假' : ''}
                        {isPast ? ' (已過)' : ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-3 py-2 text-[10px] text-[#666] border-t border-[#e0e0e0] bg-[#f8f8f8]">
            <p>※ 依據《勞動基準法》第37條及《紀念日及節日實施辦法》，國定假日出勤應加倍發給工資。</p>
            <p>※ 國定假日遇週六提前至週五補假，遇週日順延至週一補假。</p>
            <p>※ 正職員工於國定假日出勤，工資應加倍發給（原有工資照給外，再加發一日工資）。</p>
          </div>
        </div>
      </div>
    </SystemLayout>
  );
}
