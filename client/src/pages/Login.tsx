/*
 * 登入頁面 - 黃色背景、白色卡片、彩色按鈕設計
 */
import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';

// 初始化默認員工帳號
const initializeDefaultEmployees = () => {
  const existingEmployees = JSON.parse(localStorage.getItem('employees') || '[]');
  if (existingEmployees.length > 0) return;
  
  const defaultEmployees = [
    {
      id: '10000000',
      name: '系統管理員',
      personType: '正職人員',
      position: '系統管理員',
      department: '行政',
      store: '201520',
      zone: 'z1',
      idNumber: 'A123456789',
      joinDate: '2026-01-01',
      hireDate: '2026-01-01',
      monthlySalary: 50000,
      status: '在職',
      compDayBalance: 0,
      password: 'password',
      role: 'admin',
    },
    {
      id: '10000001',
      name: '李明',
      personType: '正職人員',
      position: '店職員',
      department: '門市',
      store: '201520',
      zone: 'z1',
      idNumber: 'A123456789',
      joinDate: '2026-01-01',
      hireDate: '2026-04-25',
      monthlySalary: 28590,
      status: '在職',
      compDayBalance: 4.5,
      password: 'password',
      role: 'staff',
    },
    {
      id: '10000002',
      name: '王小美',
      personType: '正職人員',
      position: '店職員',
      department: '門市',
      store: '201521',
      zone: 'z1',
      idNumber: 'A123456789',
      joinDate: '2026-01-01',
      hireDate: '2026-04-25',
      monthlySalary: 28590,
      status: '在職',
      compDayBalance: 0,
      password: 'password',
      role: 'staff',
    },
  ];
  
  localStorage.setItem('employees', JSON.stringify(defaultEmployees));
};

// 公告列表組件
function AnnouncementsList() {
  const { data: announcements = [] } = trpc.announcement.list.useQuery({
    storeId: undefined,
  });

  const today = new Date().toISOString().split('T')[0];
  const activeAnnouncements = announcements.filter((a: any) => {
    const isPublished = a.publishedAt <= today;
    const isNotExpired = !a.expiresAt || a.expiresAt >= today;
    return a.isActive && isPublished && isNotExpired;
  });

  if (activeAnnouncements.length === 0) {
    return (
      <div className="space-y-3">
        <div className="flex gap-3 p-3 rounded" style={{ background: '#fef2f2', borderLeft: '4px solid #ef4444' }}>
          <span className="text-lg">🔔</span>
          <div>
            <p className="font-semibold text-sm" style={{ color: '#991b1b' }}>緊急公告</p>
            <p className="text-xs" style={{ color: '#7f1d1d' }}>系統測試期間，密碼錯誤請使用「密碼還原」功能。</p>
          </div>
        </div>
        <div className="flex gap-3 p-3 rounded" style={{ background: '#eff6ff', borderLeft: '4px solid #3b82f6' }}>
          <span className="text-lg">📢</span>
          <div>
            <p className="font-semibold text-sm" style={{ color: '#1e40af' }}>一般公告</p>
            <p className="text-xs" style={{ color: '#1e3a8a' }}>系統升級維護時間：每週日 02:00-04:00</p>
          </div>
        </div>
      </div>
    );
  }

  // 按優先級排序公告（高 > 中 > 低）
  const priorityOrder = { '高': 0, '中': 1, '低': 2 };
  const sortedAnnouncements = [...activeAnnouncements].sort((a, b) => {
    const priorityA = priorityOrder[a.priority as keyof typeof priorityOrder] ?? 1;
    const priorityB = priorityOrder[b.priority as keyof typeof priorityOrder] ?? 1;
    return priorityA - priorityB;
  });

  return (
    <div className="space-y-3">
      {sortedAnnouncements.map((announcement: any) => {
        const bgColor = announcement.type === '緊急公告' ? '#fef2f2' : announcement.type === '維護通知' ? '#fef3c7' : '#eff6ff';
        const borderColor = announcement.type === '緊急公告' ? '#ef4444' : announcement.type === '維護通知' ? '#f59e0b' : '#3b82f6';
        const titleColor = announcement.type === '緊急公告' ? '#991b1b' : announcement.type === '維護通知' ? '#92400e' : '#1e40af';
        const textColor = announcement.type === '緊急公告' ? '#7f1d1d' : announcement.type === '維護通知' ? '#78350f' : '#1e3a8a';
        const icon = announcement.type === '緊急公告' ? '🔔' : announcement.type === '維護通知' ? '🔧' : '📢';

        return (
          <div key={announcement.id} className="flex gap-3 p-3 rounded" style={{ background: bgColor, borderLeft: `4px solid ${borderColor}` }}>
            <span className="text-lg">{icon}</span>
            <div>
              <p className="font-semibold text-sm" style={{ color: titleColor }}>{announcement.type}</p>
              <p className="text-xs" style={{ color: textColor }}>{announcement.content}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function Login() {
  const [, setLocation] = useLocation();
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    initializeDefaultEmployees();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId.trim()) { toast.error('請輸入帳號'); return; }
    if (!password.trim()) { toast.error('請輸入密碼'); return; }
    setIsLoading(true);
    try {
      const employees = JSON.parse(localStorage.getItem('employees') || '[]');
      const emp = employees.find((e: any) => e.id === employeeId.padStart(8, '0'));
      if (!emp) { toast.error('帳號不存在'); setIsLoading(false); return; }
      if (emp.password !== password) { toast.error('密碼錯誤'); setIsLoading(false); return; }
      const user = {
        id: emp.id,
        name: emp.name,
        position: emp.position,
        department: emp.department,
        role: emp.role || 'staff',
        loginTime: new Date().toISOString(),
      };
      localStorage_util.setUser(user);
      toast.success('登入成功');
      setLocation('/dashboard');
    } catch {
      toast.error('登入失敗，請重試');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckIn = () => {
    if (!employeeId.trim()) { toast.error('請輸入帳號'); return; }
    const now = new Date().toTimeString().split(' ')[0];
    const records = JSON.parse(localStorage.getItem('attendance') || '[]');
    const today = new Date().toISOString().split('T')[0];
    const existing = records.find((r: any) => r.employeeId === employeeId && r.date === today);
    if (existing) {
      records.push({ employeeId, date: today, checkOut: now, type: 'checkout' });
      toast.success(`簽退成功 - ${now}`);
    } else {
      records.push({ employeeId, date: today, checkIn: now, type: 'checkin' });
      toast.success(`簽到成功 - ${now}`);
    }
    localStorage.setItem('attendance', JSON.stringify(records));
  };

  const handleCheckOut = () => {
    if (!employeeId.trim()) { toast.error('請輸入帳號'); return; }
    const now = new Date().toTimeString().split(' ')[0];
    const records = JSON.parse(localStorage.getItem('attendance') || '[]');
    const today = new Date().toISOString().split('T')[0];
    records.push({ employeeId, date: today, checkOut: now, type: 'checkout' });
    toast.success(`簽退成功 - ${now}`);
    localStorage.setItem('attendance', JSON.stringify(records));
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: '#fef3c7' }}>
      {/* 登入卡片容器 */}
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl p-8 space-y-6" style={{ border: '3px solid #f59e0b' }}>
          
          {/* 標題區 */}
          <div className="text-center space-y-2 pb-4 border-b-2" style={{ borderColor: '#f59e0b' }}>
            <div className="flex items-center justify-center gap-2">
              <span className="text-3xl">🌸</span>
              <h1 className="text-2xl font-bold" style={{ color: '#92400e' }}>考勤管理系統</h1>
            </div>
            <p className="text-sm italic" style={{ color: '#b45309' }}>Rostering System</p>
            <p className="text-xs" style={{ color: '#78350f' }}>{currentTime.toLocaleString('zh-TW')}</p>
          </div>

          {/* 公告欄 - 動態顯示 */}
          <AnnouncementsList />

          {/* 登入表單 */}
          <form onSubmit={handleLogin} className="space-y-4 p-4 rounded-lg" style={{ background: '#fefce8', border: '2px solid #f59e0b' }}>
            {/* 帳號欄位 */}
            <div className="flex items-center gap-3">
              <span className="text-2xl">👤</span>
              <div className="flex-1">
                <label className="block text-xs font-semibold mb-1" style={{ color: '#78350f' }}>帳號</label>
                <input 
                  type="text" 
                  value={employeeId} 
                  onChange={(e) => setEmployeeId(e.target.value)} 
                  placeholder="員工編號"
                  className="w-full px-3 py-2 border rounded text-sm"
                  style={{ borderColor: '#d97706', color: '#78350f' }}
                />
              </div>
            </div>

            {/* 密碼欄位 */}
            <div className="flex items-center gap-3">
              <span className="text-2xl">🔒</span>
              <div className="flex-1">
                <label className="block text-xs font-semibold mb-1" style={{ color: '#78350f' }}>密碼</label>
                <input 
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  placeholder="密碼"
                  className="w-full px-3 py-2 border rounded text-sm"
                  style={{ borderColor: '#d97706', color: '#78350f' }}
                />
              </div>
            </div>

            {/* 按鈕組 */}
            <div className="space-y-3 pt-2">
              {/* 簽到/簽退按鈕 */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCheckIn}
                  className="flex-1 py-2 px-3 font-semibold rounded text-white text-sm flex items-center justify-center gap-2"
                  style={{ background: '#f59e0b' }}
                >
                  📥 簽到
                </button>
                <button
                  type="button"
                  onClick={handleCheckOut}
                  className="flex-1 py-2 px-3 font-semibold rounded text-white text-sm flex items-center justify-center gap-2"
                  style={{ background: '#ef4444' }}
                >
                  📤 簽退
                </button>
              </div>

              {/* 登入按鈕 */}
              <button 
                type="submit" 
                disabled={isLoading}
                className="w-full py-2 px-4 font-semibold rounded text-white text-sm flex items-center justify-center gap-2"
                style={{ background: '#22c55e' }}
              >
                🔐 {isLoading ? '登入中...' : '登入'}
              </button>
            </div>
          </form>

          {/* 演示帳號提示 */}
          <div className="p-3 rounded text-xs" style={{ background: '#fefce8', border: '1px solid #f59e0b' }}>
            <p className="font-semibold mb-1" style={{ color: '#92400e' }}>💡 演示帳號：</p>
            <p style={{ color: '#78350f' }}>管理員：admin / 123456（可編輯排班）</p>
            <p style={{ color: '#78350f' }}>員工：user12345 / 123456（僅查看）</p>
          </div>
        </div>
      </div>
    </div>
  );
}
