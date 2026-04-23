/**
 * 出勤記錄頁面
 * 功能：簽到/簽退、出勤查詢和統計
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { localStorage_util } from '@/lib/storage';
import { toast } from 'sonner';
import {
  ChevronLeft,
  LogIn,
  LogOut,
  Check,
  X,
  Clock,
  Calendar,
} from 'lucide-react';

interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  checkInTime: string;
  checkOutTime?: string;
  status: 'present' | 'absent' | 'late' | 'early_leave';
  notes?: string;
}

export default function Attendance() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);
    loadRecords();
  }, [setLocation]);

  useEffect(() => {
    // 查找今天的記錄
    const today = new Date().toISOString().split('T')[0];
    const record = records.find(
      (r) => r.employeeId === user?.id && r.date === today
    );
    setTodayRecord(record || null);
  }, [records, user]);

  const loadRecords = () => {
    const data = localStorage.getItem('attendance');
    if (data) {
      setRecords(JSON.parse(data));
    }
  };

  const saveRecords = (data: AttendanceRecord[]) => {
    localStorage.setItem('attendance', JSON.stringify(data));
    setRecords(data);
  };

  const handleCheckIn = () => {
    const today = new Date().toISOString().split('T')[0];
    const now = new Date().toTimeString().split(' ')[0];

    if (todayRecord) {
      toast.error('今日已簽到，請勿重複簽到');
      return;
    }

    const newRecord: AttendanceRecord = {
      id: Date.now().toString(),
      employeeId: user.id,
      date: today,
      checkInTime: now,
      status: 'present',
    };

    saveRecords([...records, newRecord]);
    toast.success(`簽到成功：${now}`);
  };

  const handleCheckOut = () => {
    if (!todayRecord) {
      toast.error('請先簽到');
      return;
    }

    const now = new Date().toTimeString().split(' ')[0];
    const updated = records.map((r) =>
      r.id === todayRecord.id ? { ...r, checkOutTime: now } : r
    );

    saveRecords(updated);
    toast.success(`簽退成功：${now}`);
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string; label: string }> = {
      present: { bg: 'bg-accent/10', text: 'text-accent', label: '出勤' },
      absent: { bg: 'bg-destructive/10', text: 'text-destructive', label: '缺勤' },
      late: { bg: 'bg-yellow-500/10', text: 'text-yellow-600', label: '遲到' },
      early_leave: { bg: 'bg-orange-500/10', text: 'text-orange-600', label: '早退' },
    };
    const s = statusMap[status] || statusMap.present;
    return (
      <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${s.bg} ${s.text}`}>
        {s.label}
      </span>
    );
  };

  const filteredRecords = records.filter((r) => r.date === selectedDate);

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 頂部導航 */}
      <header className="bg-card border-b border-border px-8 py-4 flex items-center gap-4">
        <button
          onClick={() => setLocation('/dashboard')}
          className="p-2 hover:bg-secondary rounded-md transition-colors"
        >
          <ChevronLeft size={24} className="text-foreground" />
        </button>
        <h1 className="text-2xl font-bold text-foreground">出勤記錄</h1>
      </header>

      <div className="p-8 max-w-6xl mx-auto">
        {/* 今日簽到/簽退卡片 */}
        <Card className="p-8 mb-6 bg-gradient-to-br from-primary/5 to-secondary/5 border-border/50">
          <h2 className="text-xl font-semibold text-foreground mb-6">今日簽到/簽退</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 簽到信息 */}
            <div className="bg-card rounded-lg p-6 border border-border/50">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-muted-foreground">簽到時間</span>
                <LogIn size={20} className="text-primary" />
              </div>
              {todayRecord ? (
                <p className="text-3xl font-bold text-foreground">
                  {todayRecord.checkInTime}
                </p>
              ) : (
                <p className="text-3xl font-bold text-muted-foreground">--:--</p>
              )}
              <Button
                onClick={handleCheckIn}
                disabled={!!todayRecord}
                className="w-full mt-4 bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50"
              >
                <Check size={18} className="mr-2" />
                簽到
              </Button>
            </div>

            {/* 簽退信息 */}
            <div className="bg-card rounded-lg p-6 border border-border/50">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-muted-foreground">簽退時間</span>
                <LogOut size={20} className="text-accent" />
              </div>
              {todayRecord?.checkOutTime ? (
                <p className="text-3xl font-bold text-foreground">
                  {todayRecord.checkOutTime}
                </p>
              ) : (
                <p className="text-3xl font-bold text-muted-foreground">--:--</p>
              )}
              <Button
                onClick={handleCheckOut}
                disabled={!todayRecord || !!todayRecord.checkOutTime}
                className="w-full mt-4 bg-accent hover:bg-accent/90 text-accent-foreground disabled:opacity-50"
              >
                <LogOut size={18} className="mr-2" />
                簽退
              </Button>
            </div>
          </div>
        </Card>

        {/* 出勤記錄查詢 */}
        <Card className="p-6 mb-6 border-border/50">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-foreground mb-2">
                選擇日期
              </label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full"
              />
            </div>
            <Button variant="outline" className="border-border">
              查詢
            </Button>
          </div>
        </Card>

        {/* 出勤記錄列表 */}
        <Card className="border-border/50">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/30 bg-secondary/30">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    日期
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    員工編號
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    簽到時間
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    簽退時間
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    工時
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    狀態
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                      此日期暫無出勤記錄
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((record) => {
                    const checkInTime = new Date(`${record.date}T${record.checkInTime}`);
                    const checkOutTime = record.checkOutTime
                      ? new Date(`${record.date}T${record.checkOutTime}`)
                      : null;
                    const hours = checkOutTime
                      ? (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60)
                      : 0;

                    return (
                      <tr
                        key={record.id}
                        className="border-b border-border/30 hover:bg-secondary/20 transition-colors"
                      >
                        <td className="px-6 py-3 text-foreground">{record.date}</td>
                        <td className="px-6 py-3 text-foreground">{record.employeeId}</td>
                        <td className="px-6 py-3 text-foreground">{record.checkInTime}</td>
                        <td className="px-6 py-3 text-foreground">
                          {record.checkOutTime || '--:--'}
                        </td>
                        <td className="px-6 py-3 text-foreground">
                          {hours > 0 ? hours.toFixed(1) : '--'}h
                        </td>
                        <td className="px-6 py-3">{getStatusBadge(record.status)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* 統計信息 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <Card className="p-4 border-border/50">
            <div className="flex items-center gap-3">
              <Calendar size={24} className="text-primary/50" />
              <div>
                <p className="text-sm text-muted-foreground">此日期記錄數</p>
                <p className="text-2xl font-bold text-foreground">
                  {filteredRecords.length}
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-4 border-border/50">
            <div className="flex items-center gap-3">
              <Check size={24} className="text-accent/50" />
              <div>
                <p className="text-sm text-muted-foreground">出勤人數</p>
                <p className="text-2xl font-bold text-foreground">
                  {filteredRecords.filter((r) => r.status === 'present').length}
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-4 border-border/50">
            <div className="flex items-center gap-3">
              <X size={24} className="text-destructive/50" />
              <div>
                <p className="text-sm text-muted-foreground">缺勤人數</p>
                <p className="text-2xl font-bold text-foreground">
                  {filteredRecords.filter((r) => r.status === 'absent').length}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
