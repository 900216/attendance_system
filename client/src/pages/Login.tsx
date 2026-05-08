/*
 * 登入頁面 - 玻璃態科技風格
 * 淺色背景 + 玻璃態卡片 + 科技感動畫
 */
import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

// 初始化默認員工帳號
const initializeDefaultEmployees = () => {
  const existingEmployees = JSON.parse(localStorage.getItem('employees') || '[]');
  if (existingEmployees.length > 0) return; // 如果已有員工，不再初始化
  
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

export default function Login() {
  const [, setLocation] = useLocation();
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    // 初始化默認員工帳號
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      {/* 背景裝飾 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      {/* 登入卡片 */}
      <div className="relative z-10 w-full max-w-md">
        <Card className="shadow-xl hover:shadow-2xl transition-all duration-300">
          <CardHeader className="space-y-2 text-center">
            <CardTitle className="text-3xl bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              考勤管理系統
            </CardTitle>
            <CardDescription className="text-base">Rostering System</CardDescription>
            <p className="text-xs text-muted-foreground">{currentTime.toLocaleString('zh-TW')}</p>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* 登入表單 */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-foreground">帳號</label>
                <input
                  type="text"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="員工編號"
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-foreground">密碼</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="請輸入密碼"
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                />
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-2 rounded-lg transition transform hover:scale-105 disabled:opacity-50"
              >
                {isLoading ? '登入中...' : '登入'}
              </Button>
            </form>

            {/* 簽到簽退按鈕 */}
            <div className="pt-4 border-t border-border">
              <Button
                onClick={handleCheckIn}
                variant="outline"
                className="w-full text-green-600 border-green-500/50 hover:bg-green-50 transition"
              >
                快速簽到/簽退
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 底部提示 */}
        <div className="mt-6 text-center text-xs text-muted-foreground space-y-1">
          <p>預設帳號：10000001 或 10000000 | 密碼：password</p>
          <p>10000001 為一般職員 | 10000000 為管理員</p>
        </div>
      </div>

      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        .animate-blob { animation: blob 7s infinite; }
        .animation-delay-2000 { animation-delay: 2s; }
        .animation-delay-4000 { animation-delay: 4s; }
      `}</style>
    </div>
  );
}
