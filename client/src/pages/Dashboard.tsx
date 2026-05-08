/**
 * 主儀表板頁面 - 淺色主題 + 玻璃態卡片
 * 正職國定假日表（依行政院頒布）
 * ZONE/門市選擇
 */
import { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  today.setHours(0, 0, 0, 0);

  const currentYear = currentMonth.getFullYear();
  const yearHolidays = useMemo(() => getHolidaysForYear(currentYear), [currentYear]);

  if (!user) return null;

  return (
    <SystemLayout>
      <div className="max-w-6xl mx-auto space-y-4">
        {/* ZONE/門市選擇區域 */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4 flex-wrap">
              <label className="text-sm font-medium text-foreground">ZONE：</label>
              <Select value={selectedZone} onValueChange={setSelectedZone}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="選擇 ZONE" />
                </SelectTrigger>
                <SelectContent>
                  {zones.map(z => (
                    <SelectItem key={z.id} value={z.id}>{z.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <label className="text-sm font-medium text-foreground">區：</label>
              <Select>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="選擇區" />
                </SelectTrigger>
                <SelectContent>
                  {filteredStores.length > 0 ? (
                    Array.from(new Set(filteredStores.map(s => s.district || ''))).filter(Boolean).map(d => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))
                  ) : (
                    <SelectItem value="all">全部</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <label className="text-sm font-medium text-foreground">門市：</label>
              <Select value={selectedStore} onValueChange={setSelectedStore}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="選擇門市" />
                </SelectTrigger>
                <SelectContent>
                  {filteredStores.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.code} {s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* 工作清單 */}
        <Card>
          <CardHeader className="bg-gradient-to-r from-blue-50 to-purple-50 border-b border-border">
            <CardTitle className="text-base text-foreground">工作清單</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-2">
              {workItems.map(item => (
                <div key={item.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-slate-50 transition cursor-pointer"
                  onClick={() => { if (item.category === '排班作業') setLocation('/scheduling'); }}>
                  <div>
                    <p className="font-medium text-foreground">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.dateRange || item.date}</p>
                  </div>
                  <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
                    item.status === '已完成' 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 正職國定假日表 */}
        <Card>
          <CardHeader className="bg-gradient-to-r from-blue-50 to-purple-50 border-b border-border flex flex-row items-center justify-between">
            <CardTitle className="text-base text-foreground">
              {currentYear} 年度國定假日一覽表
            </CardTitle>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => { const d = new Date(currentMonth); d.setMonth(d.getMonth() - 1); setCurrentMonth(d); }}
              >
                ◀ 上月
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => setCurrentMonth(new Date())}
              >
                本月
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => { const d = new Date(currentMonth); d.setMonth(d.getMonth() + 1); setCurrentMonth(d); }}
              >
                下月 ▶
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gradient-to-r from-slate-100 to-slate-50 border-b border-border">
                    <th className="px-3 py-2.5 text-center w-8 font-semibold text-foreground">#</th>
                    <th className="px-3 py-2.5 text-left font-semibold text-foreground">假日名稱</th>
                    <th className="px-3 py-2.5 text-center font-semibold text-foreground">日期</th>
                    <th className="px-3 py-2.5 text-center font-semibold text-foreground">星期</th>
                    <th className="px-3 py-2.5 text-left font-semibold text-foreground">備註</th>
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
                      <tr key={idx} className={`border-b border-border hover:bg-slate-50 transition ${isPast ? 'opacity-50' : ''}`}>
                        <td className="px-3 py-2 text-center font-mono text-muted-foreground">{idx + 1}</td>
                        <td className="px-3 py-2">
                          <span className={`font-medium ${isSubstitute ? 'text-orange-600' : 'text-red-600'}`}>
                            {h.name}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center font-mono text-foreground">
                          {h.date.replace(/-/g, '/')}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={`font-medium ${dow === 0 || dow === 6 ? 'text-red-600' : 'text-foreground'}`}>
                            星期{dayNames[dow]}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {isSubstitute ? '補假日' : dow === 0 ? '適逢週日，次日(週一)補假' : dow === 6 ? '適逢週六，前日(週五)補假' : ''}
                          {isPast ? ' (已過)' : ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-border text-xs text-muted-foreground space-y-1">
              <p>※ 依據《勞動基準法》第37條及《紀念日及節日實施辦法》，國定假日出勤應加倍發給工資。</p>
              <p>※ 國定假日遇週六提前至週五補假，遇週日順延至週一補假。</p>
              <p>※ 正職員工於國定假日出勤，工資應加倍發給（原有工資照給外，再加發一日工資）。</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </SystemLayout>
  );
}
