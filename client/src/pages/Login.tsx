/*
 * 登入頁面 - 深色科技風格
 * 深色背景 + 科技感動畫 + 漸層效果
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* 背景裝飾 - 深色科技風格 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* 彩色光球 */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500 rounded-full mix-blend-screen filter blur-3xl opacity-15 animate-blob"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-purple-500 rounded-full mix-blend-screen filter blur-3xl opacity-15 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-cyan-500 rounded-full mix-blend-screen filter blur-3xl opacity-15 animate-blob animation-delay-4000"></div>
        
        {/* 網格背景 */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.08)_1px,transparent_1px)] bg-[size:50px_50px] opacity-30"></div>
        
        {/* 掃描線效果 */}
        <div className="absolute inset-0 bg-[linear-gradient(0deg,transparent_24%,rgba(59,130,246,0.05)_25%,rgba(59,130,246,0.05)_26%,transparent_27%,transparent_74%,rgba(59,130,246,0.05)_75%,rgba(59,130,246,0.05)_76%,transparent_77%,transparent)] bg-[size:50px_4px] animate-scan"></div>
      </div>

      {/* 登入卡片 */}
      <div className="relative z-10 w-full max-w-md animate-fadeInUp">
        <Card className="shadow-2xl border-2 border-blue-500/40 hover:border-blue-500/60 bg-slate-900/70 backdrop-blur-xl hover:shadow-blue-500/20 transition-all duration-300">
          <CardHeader className="space-y-4 text-center pb-6 border-b border-blue-500/20">
            {/* 圖片圈起來效果 */}
            <div className="flex justify-center mb-2">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-purple-500 to-cyan-500 rounded-full blur-lg opacity-60 animate-pulse"></div>
                <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-lg border-2 border-blue-400/50 animate-glow">
                  <span className="text-3xl font-bold text-white">考</span>
                </div>
              </div>
            </div>
            
            <CardTitle className="text-3xl bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent font-bold">
              考勤管理系統
            </CardTitle>
            <CardDescription className="text-blue-300/80 text-base font-semibold">Rostering System</CardDescription>
            <p className="text-xs text-blue-400/60 font-mono">{currentTime.toLocaleString('zh-TW')}</p>
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            {/* 登入表單 */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-blue-300">帳號</label>
                <input
                  type="text"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="員工編號"
                  className="w-full px-4 py-3 bg-slate-800/50 border-2 border-blue-500/30 hover:border-blue-500/50 rounded-lg text-white placeholder-blue-400/50 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition backdrop-blur-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-blue-300">密碼</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="請輸入密碼"
                  className="w-full px-4 py-3 bg-slate-800/50 border-2 border-blue-500/30 hover:border-blue-500/50 rounded-lg text-white placeholder-blue-400/50 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition backdrop-blur-sm"
                />
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-500 via-purple-500 to-cyan-500 hover:from-blue-600 hover:via-purple-600 hover:to-cyan-600 text-white font-bold py-3 rounded-lg transition transform hover:scale-105 disabled:opacity-50 shadow-lg shadow-blue-500/50 hover:shadow-blue-500/75 relative overflow-hidden group"
              >
                <span className="relative z-10">{isLoading ? '登入中...' : '登入'}</span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transform -skew-x-12 group-hover:translate-x-full transition-all duration-500"></div>
              </Button>
            </form>

            {/* 簽到簽退按鈕 */}
            <div className="pt-4 border-t border-blue-500/20">
              <Button
                onClick={handleCheckIn}
                className="w-full bg-gradient-to-r from-green-500 to-cyan-500 hover:from-green-600 hover:to-cyan-600 text-white font-semibold py-3 rounded-lg transition transform hover:scale-105 shadow-lg shadow-green-500/30 hover:shadow-green-500/50"
              >
                快速簽到/簽退
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 底部提示 */}
        <div className="mt-6 text-center text-xs text-blue-400/60 space-y-1 font-mono">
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
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes glow {
          0%, 100% { box-shadow: 0 0 20px rgba(59, 130, 246, 0.6), inset 0 0 20px rgba(59, 130, 246, 0.3); }
          50% { box-shadow: 0 0 40px rgba(59, 130, 246, 0.8), inset 0 0 30px rgba(59, 130, 246, 0.5); }
        }
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100%); }
        }
        .animate-blob { animation: blob 7s infinite; }
        .animation-delay-2000 { animation-delay: 2s; }
        .animation-delay-4000 { animation-delay: 4s; }
        .animate-fadeInUp { animation: fadeInUp 0.8s ease-out; }
        .animate-glow { animation: glow 2s ease-in-out infinite; }
        .animate-scan { animation: scan 8s linear infinite; }
      `}</style>
    </div>
  );
}
