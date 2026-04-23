/**
 * 排班管理頁面
 * 功能：班表建立、編輯、查詢和工時分配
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
  Plus,
  Edit2,
  Trash2,
  Calendar,
  Clock,
} from 'lucide-react';

interface Schedule {
  id: string;
  employeeId: string;
  date: string;
  startTime: string;
  endTime: string;
  shiftType: string;
  hours: number;
}

export default function Scheduling() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<Partial<Schedule>>({
    employeeId: '',
    date: selectedDate,
    startTime: '09:00',
    endTime: '17:00',
    shiftType: '標準班',
    hours: 8,
  });

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);
    loadSchedules();
  }, [setLocation]);

  const loadSchedules = () => {
    // 從 localStorage 加載排班數據
    const data = localStorage.getItem('schedules');
    if (data) {
      setSchedules(JSON.parse(data));
    }
  };

  const saveSchedules = (data: Schedule[]) => {
    localStorage.setItem('schedules', JSON.stringify(data));
    setSchedules(data);
  };

  const calculateHours = (startTime: string, endTime: string) => {
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    const startMinutes = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;
    return Math.max(0, (endMinutes - startMinutes) / 60);
  };

  const handleAddSchedule = () => {
    if (!formData.employeeId || !formData.date || !formData.startTime || !formData.endTime) {
      toast.error('請填寫所有必填欄位');
      return;
    }

    const hours = calculateHours(formData.startTime!, formData.endTime!);
    const newSchedule: Schedule = {
      id: Date.now().toString(),
      employeeId: formData.employeeId!,
      date: formData.date!,
      startTime: formData.startTime!,
      endTime: formData.endTime!,
      shiftType: formData.shiftType || '標準班',
      hours,
    };

    saveSchedules([...schedules, newSchedule]);
    setFormData({
      employeeId: '',
      date: selectedDate,
      startTime: '09:00',
      endTime: '17:00',
      shiftType: '標準班',
      hours: 8,
    });
    setShowForm(false);
    toast.success('排班已添加');
  };

  const handleDeleteSchedule = (id: string) => {
    saveSchedules(schedules.filter((s) => s.id !== id));
    toast.success('排班已刪除');
  };

  const filteredSchedules = schedules.filter((s) => s.date === selectedDate);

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
        <h1 className="text-2xl font-bold text-foreground">排班管理</h1>
      </header>

      <div className="p-8 max-w-6xl mx-auto">
        {/* 日期選擇和操作 */}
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
            <Button
              onClick={() => setShowForm(!showForm)}
              className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
            >
              <Plus size={18} />
              添加排班
            </Button>
          </div>
        </Card>

        {/* 添加排班表單 */}
        {showForm && (
          <Card className="p-6 mb-6 border-border/50">
            <h3 className="text-lg font-semibold text-foreground mb-4">新增排班</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  員工編號
                </label>
                <Input
                  type="text"
                  placeholder="輸入員工編號"
                  value={formData.employeeId || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, employeeId: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  班別類型
                </label>
                <select
                  value={formData.shiftType || '標準班'}
                  onChange={(e) =>
                    setFormData({ ...formData, shiftType: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
                >
                  <option>標準班</option>
                  <option>早班</option>
                  <option>晚班</option>
                  <option>夜班</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  開始時間
                </label>
                <Input
                  type="time"
                  value={formData.startTime || '09:00'}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      startTime: e.target.value,
                      hours: calculateHours(
                        e.target.value,
                        formData.endTime || '17:00'
                      ),
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  結束時間
                </label>
                <Input
                  type="time"
                  value={formData.endTime || '17:00'}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      endTime: e.target.value,
                      hours: calculateHours(formData.startTime || '09:00', e.target.value),
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  工時（小時）
                </label>
                <Input
                  type="number"
                  value={formData.hours || 0}
                  readOnly
                  className="bg-secondary"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleAddSchedule}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                保存
              </Button>
              <Button
                onClick={() => setShowForm(false)}
                variant="outline"
                className="border-border"
              >
                取消
              </Button>
            </div>
          </Card>
        )}

        {/* 排班列表 */}
        <Card className="border-border/50">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/30 bg-secondary/30">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    員工編號
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    班別類型
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    開始時間
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    結束時間
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    工時
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredSchedules.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                      此日期暫無排班記錄
                    </td>
                  </tr>
                ) : (
                  filteredSchedules.map((schedule) => (
                    <tr
                      key={schedule.id}
                      className="border-b border-border/30 hover:bg-secondary/20 transition-colors"
                    >
                      <td className="px-6 py-3 text-foreground">{schedule.employeeId}</td>
                      <td className="px-6 py-3 text-foreground">{schedule.shiftType}</td>
                      <td className="px-6 py-3 text-foreground">{schedule.startTime}</td>
                      <td className="px-6 py-3 text-foreground">{schedule.endTime}</td>
                      <td className="px-6 py-3 text-foreground">{schedule.hours}h</td>
                      <td className="px-6 py-3">
                        <div className="flex gap-2">
                          <button className="p-2 hover:bg-secondary rounded-md transition-colors">
                            <Edit2 size={16} className="text-primary" />
                          </button>
                          <button
                            onClick={() => handleDeleteSchedule(schedule.id)}
                            className="p-2 hover:bg-destructive/10 rounded-md transition-colors"
                          >
                            <Trash2 size={16} className="text-destructive" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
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
                <p className="text-sm text-muted-foreground">此日期排班數</p>
                <p className="text-2xl font-bold text-foreground">
                  {filteredSchedules.length}
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-4 border-border/50">
            <div className="flex items-center gap-3">
              <Clock size={24} className="text-accent/50" />
              <div>
                <p className="text-sm text-muted-foreground">總工時</p>
                <p className="text-2xl font-bold text-foreground">
                  {filteredSchedules.reduce((sum, s) => sum + s.hours, 0).toFixed(1)}h
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-4 border-border/50">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/50" />
              <div>
                <p className="text-sm text-muted-foreground">平均工時</p>
                <p className="text-2xl font-bold text-foreground">
                  {filteredSchedules.length > 0
                    ? (
                        filteredSchedules.reduce((sum, s) => sum + s.hours, 0) /
                        filteredSchedules.length
                      ).toFixed(1)
                    : 0}
                  h
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
