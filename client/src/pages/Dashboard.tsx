/**
 * 主儀表板頁面 - 鮮豔科技風格
 * 正職國定假日表（依行政院頒布）
 * ZONE/門市選擇
 */

import { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  getHolidaysForYear,
  getMonthHolidays,
  isNationalHoliday,
  getZones,
  getStores,
  getStoresByZone,
  getDayTypeByLaw,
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

  const currentYear = currentMonth.getFullYear();
  const yearHolidays = useMemo(() => getHolidaysForYear(currentYear), [currentYear]);

  if (!user) return null;

  return (
    <SystemLayout>
      <div className="max-w-6xl mx-auto space-y-4">
        {/* ZONE/門市選擇區域 */}
        <div className="tech-card rounded-lg p-4">
          <div className="flex items-center gap-4 flex-wrap">
            <label className="text-xs font-medium" style={{ color: 'oklch(0.7 0.1 195)' }}>ZONE：</label>
            <Select value={selectedZone} onValueChange={(val) => setSelectedZone(val)}>
              <SelectTrigger className="text-xs h-8 w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {zones.map(z => <SelectItem key={z.id} value={z.id}>{z.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <label className="text-xs font-medium" style={{ color: 'oklch(0.7 0.1 195)' }}>區：</label>
            <Select>
              <SelectTrigger className="text-xs h-8 w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {filteredStores.length > 0 ? (
                  Array.from(new Set(filteredStores.map(s => s.district || ''))).filter(Boolean).map(d => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))
                ) : <SelectItem value="all">全部</SelectItem>}
              </SelectContent>
            </Select>
            <label className="text-xs font-medium" style={{ color: 'oklch(0.7 0.1 195)' }}>門市：</label>
            <Select value={selectedStore} onValueChange={(val) => setSelectedStore(val)}>
              <SelectTrigger className="text-xs h-8 w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {filteredStores.map(s => <SelectItem key={s.id} value={s.id}>{s.code} {s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 工作清單 */}
        <div className="tech-card rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 flex items-center justify-between"
            style={{
              background: 'linear-gradient(90deg, oklch(0.2 0.06 240) 0%, oklch(0.16 0.04 260) 100%)',
              borderBottom: '1px solid oklch(0.4 0.1 240 / 40%)',
            }}>
            <h2 className="text-sm font-bold neon-text-cyan">工作清單列表</h2>
            <div className="w-2 h-2 rounded-full" style={{ background: 'oklch(0.75 0.2 155)', boxShadow: '0 0 8px oklch(0.75 0.2 155 / 60%)' }} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs tech-table">
              <thead>
                <tr>
                  <th className="px-3 py-2.5 text-left text-xs">工作</th>
                  <th className="px-3 py-2.5 text-left text-xs">工作類別</th>
                  <th className="px-3 py-2.5 text-left text-xs">日期</th>
                  <th className="px-3 py-2.5 text-left text-xs">狀態</th>
                </tr>
              </thead>
              <tbody>
                {workItems.map((item) => (
                  <tr key={item.id} className="cursor-pointer transition-all"
                    onClick={() => { if (item.category === '排班作業') setLocation('/scheduling'); }}>
                    <td className="px-3 py-2.5" style={{ borderRight: '1px solid oklch(0.25 0.03 260 / 40%)' }}>
                      <span className="cursor-pointer hover:underline" style={{ color: 'oklch(0.75 0.18 195)' }}>
                        {item.title}{item.dateRange && `(${item.dateRange})`}
                      </span>
                    </td>
                    <td className="px-3 py-2.5" style={{ borderRight: '1px solid oklch(0.25 0.03 260 / 40%)' }}>{item.category}</td>
                    <td className="px-3 py-2.5 font-mono" style={{ borderRight: '1px solid oklch(0.25 0.03 260 / 40%)' }}>{item.date}</td>
                    <td className="px-3 py-2.5">
                      {item.status === '未完成' ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold"
                          style={{
                            background: 'oklch(0.3 0.08 55 / 40%)',
                            color: 'oklch(0.85 0.15 55)',
                            border: '1px solid oklch(0.6 0.15 55 / 40%)',
                            boxShadow: '0 0 6px oklch(0.75 0.2 55 / 20%)',
                          }}>
                          ⚡ {item.status}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold"
                          style={{
                            background: 'oklch(0.25 0.06 155 / 40%)',
                            color: 'oklch(0.8 0.15 155)',
                            border: '1px solid oklch(0.5 0.12 155 / 40%)',
                          }}>
                          ✓ {item.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 正職國定假日表 - 三個月日曆 */}
        <div className="tech-card rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 flex items-center justify-between"
            style={{
              background: 'linear-gradient(90deg, oklch(0.22 0.08 240) 0%, oklch(0.18 0.06 260) 100%)',
              borderBottom: '2px solid oklch(0.5 0.15 240 / 50%)',
            }}>
            <h2 className="text-sm font-bold neon-text-blue">正職國定假日表（依行政院人事行政總處公告）</h2>
            <div className="flex gap-2">
              <Button onClick={() => { const d = new Date(currentMonth); d.setMonth(d.getMonth() - 3); setCurrentMonth(d); }}
                size="sm" className="text-[10px] h-7">◀ 前三月</Button>
              <Button onClick={() => setCurrentMonth(new Date())}
                size="sm" className="text-[10px] h-7 font-bold">本月</Button>
              <Button onClick={() => { const d = new Date(currentMonth); d.setMonth(d.getMonth() + 3); setCurrentMonth(d); }}
                size="sm" className="text-[10px] h-7">後三月 ▶</Button>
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
                <div key={mi} className="rounded-lg overflow-hidden"
                  style={{
                    border: isCurrentMonth ? '1px solid oklch(0.5 0.15 240 / 60%)' : '1px solid oklch(0.3 0.05 260 / 50%)',
                    boxShadow: isCurrentMonth ? '0 0 15px oklch(0.7 0.2 240 / 15%)' : 'none',
                  }}>
                  <div className="text-center py-2 text-xs font-bold"
                    style={{
                      background: isCurrentMonth
                        ? 'linear-gradient(90deg, oklch(0.35 0.15 240), oklch(0.3 0.12 260))'
                        : 'oklch(0.18 0.03 260)',
                      color: isCurrentMonth ? 'oklch(0.95 0.02 195)' : 'oklch(0.7 0.06 240)',
                      textShadow: isCurrentMonth ? '0 0 10px oklch(0.8 0.18 195 / 50%)' : 'none',
                      borderBottom: '1px solid oklch(0.3 0.05 240 / 40%)',
                    }}>
                    {year}年{month + 1}月
                  </div>
                  <table className="w-full text-[10px]" style={{ background: 'oklch(0.13 0.025 260)' }}>
                    <thead>
                      <tr style={{ background: 'oklch(0.17 0.03 260)' }}>
                        {['日', '一', '二', '三', '四', '五', '六'].map((d) => (
                          <th key={d} className="py-1.5 text-center font-semibold"
                            style={{ color: d === '六' || d === '日' ? 'oklch(0.7 0.2 25)' : 'oklch(0.65 0.06 240)' }}>
                            {d}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {weeks.map((week, wi) => (
                        <tr key={wi}>
                          {week.map((day, di) => {
                            if (!day) return <td key={di} className="py-2 text-center"></td>;

                            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                            const holiday = isNationalHoliday(dateStr);
                            const dayType = getDayTypeByLaw(dateStr);
                            const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                            const isWeekend = di === 0 || di === 6;

                            let cellStyle: React.CSSProperties = {};
                            let textEl: React.ReactNode;

                            if (isToday) {
                              textEl = (
                                <div className="w-6 h-6 rounded-full flex items-center justify-center mx-auto text-[10px] font-bold"
                                  style={{
                                    background: 'linear-gradient(135deg, oklch(0.5 0.18 195), oklch(0.4 0.15 240))',
                                    color: 'white',
                                    boxShadow: '0 0 10px oklch(0.8 0.18 195 / 60%)',
                                  }}>
                                  {day}
                                </div>
                              );
                            } else if (dayType === 'national_holiday' || holiday) {
                              textEl = (
                                <div className="w-6 h-6 rounded-full flex items-center justify-center mx-auto text-[10px] font-bold"
                                  style={{
                                    background: 'linear-gradient(135deg, oklch(0.5 0.22 25), oklch(0.4 0.2 15))',
                                    color: 'white',
                                    boxShadow: '0 0 10px oklch(0.65 0.25 25 / 50%)',
                                  }}>
                                  {day}
                                </div>
                              );
                            } else if (isWeekend) {
                              textEl = <span style={{ color: 'oklch(0.65 0.18 25)' }}>{day}</span>;
                            } else {
                              textEl = <span style={{ color: 'oklch(0.75 0.03 240)' }}>{day}</span>;
                            }

                            return (
                              <td key={di} className="py-2 text-center" style={cellStyle} title={holiday ? holiday.name : ''}>
                                {textEl}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {monthHolidays.length > 0 && (
                    <div className="px-2 py-2" style={{ background: 'oklch(0.15 0.04 25 / 30%)', borderTop: '1px solid oklch(0.3 0.06 25 / 30%)' }}>
                      {monthHolidays.map((h, i) => (
                        <div key={i} className="flex items-center gap-1.5 text-[9px] leading-relaxed">
                          <span className="inline-block w-2 h-2 rounded-full shrink-0"
                            style={{ background: 'oklch(0.65 0.25 25)', boxShadow: '0 0 4px oklch(0.65 0.25 25 / 60%)' }} />
                          <span style={{ color: 'oklch(0.8 0.08 25)' }}>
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
          <div className="px-4 pb-3 flex items-center gap-6 text-[10px] pt-2 mx-4"
            style={{ borderTop: '1px solid oklch(0.3 0.05 240 / 30%)' }}>
            <span className="font-semibold" style={{ color: 'oklch(0.7 0.08 240)' }}>圖例：</span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-4 h-4 rounded-full text-white text-[8px] flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, oklch(0.5 0.22 25), oklch(0.4 0.2 15))', boxShadow: '0 0 6px oklch(0.65 0.25 25 / 40%)' }}>1</span>
              <span style={{ color: 'oklch(0.75 0.08 25)' }}>國定假日</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-4 h-4 rounded-full text-white text-[8px] flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, oklch(0.5 0.18 195), oklch(0.4 0.15 240))', boxShadow: '0 0 6px oklch(0.8 0.18 195 / 40%)' }}>1</span>
              <span style={{ color: 'oklch(0.75 0.1 195)' }}>今日</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="font-bold" style={{ color: 'oklch(0.65 0.18 25)' }}>六/日</span>
              <span style={{ color: 'oklch(0.65 0.06 240)' }}>例假日/休息日</span>
            </span>
          </div>
        </div>

        {/* 年度國定假日一覽表 */}
        <div className="tech-card rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 flex items-center justify-between"
            style={{
              background: 'linear-gradient(90deg, oklch(0.2 0.06 240) 0%, oklch(0.16 0.04 260) 100%)',
              borderBottom: '1px solid oklch(0.4 0.1 240 / 40%)',
            }}>
            <h2 className="text-sm font-bold neon-text-cyan">{currentYear} 年度國定假日一覽表（依行政院人事行政總處公告）</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs tech-table">
              <thead>
                <tr>
                  <th className="px-3 py-2.5 text-center w-8">#</th>
                  <th className="px-3 py-2.5 text-left">假日名稱</th>
                  <th className="px-3 py-2.5 text-center">日期</th>
                  <th className="px-3 py-2.5 text-center">星期</th>
                  <th className="px-3 py-2.5 text-left">備註</th>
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
                    <tr key={idx} style={{ opacity: isPast ? 0.5 : 1 }}>
                      <td className="px-3 py-2 text-center font-mono" style={{ color: 'oklch(0.55 0.06 240)', borderRight: '1px solid oklch(0.25 0.03 260 / 40%)' }}>{idx + 1}</td>
                      <td className="px-3 py-2" style={{ borderRight: '1px solid oklch(0.25 0.03 260 / 40%)' }}>
                        <span className="font-medium" style={{
                          color: isSubstitute ? 'oklch(0.8 0.15 55)' : 'oklch(0.75 0.2 25)',
                          textShadow: isSubstitute ? 'none' : '0 0 6px oklch(0.65 0.25 25 / 30%)',
                        }}>
                          {h.name}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center font-mono" style={{ borderRight: '1px solid oklch(0.25 0.03 260 / 40%)', color: 'oklch(0.8 0.05 240)' }}>
                        {h.date.replace(/-/g, '/')}
                      </td>
                      <td className="px-3 py-2 text-center" style={{ borderRight: '1px solid oklch(0.25 0.03 260 / 40%)' }}>
                        <span style={{ color: dow === 0 || dow === 6 ? 'oklch(0.7 0.2 25)' : 'oklch(0.75 0.05 240)', fontWeight: dow === 0 || dow === 6 ? 700 : 400 }}>
                          星期{dayNames[dow]}
                        </span>
                      </td>
                      <td className="px-3 py-2" style={{ color: 'oklch(0.6 0.05 240)' }}>
                        {isSubstitute ? '補假日' : dow === 0 ? '適逢週日，次日(週一)補假' : dow === 6 ? '適逢週六，前日(週五)補假' : ''}
                        {isPast ? ' (已過)' : ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2.5 text-[10px]"
            style={{ borderTop: '1px solid oklch(0.3 0.05 240 / 30%)', background: 'oklch(0.12 0.025 260 / 60%)', color: 'oklch(0.55 0.06 240)' }}>
            <p>※ 依據《勞動基準法》第37條及《紀念日及節日實施辦法》，國定假日出勤應加倍發給工資。</p>
            <p>※ 國定假日遇週六提前至週五補假，遇週日順延至週一補假。</p>
            <p>※ 正職員工於國定假日出勤，工資應加倍發給（原有工資照給外，再加發一日工資）。</p>
          </div>
        </div>
      </div>
    </SystemLayout>
  );
}
