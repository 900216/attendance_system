/*
 * 管理員初始化頁面 - 首次使用時設置管理員帳號
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';

export default function AdminSetup() {
  const [, setLocation] = useLocation();
  const [adminName, setAdminName] = useState('');
  const [adminId, setAdminId] = useState('10000000');
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // 檢查是否已初始化
    const employees = JSON.parse(localStorage.getItem('employees') || '[]');
    if (employees.length > 0) {
      setLocation('/login');
    }
  }, [setLocation]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!adminName.trim()) {
      toast.error('請輸入管理員名稱');
      return;
    }
    if (!adminId.trim()) {
      toast.error('請輸入管理員編號');
      return;
    }
    if (!adminPassword.trim()) {
      toast.error('請輸入密碼');
      return;
    }
    if (adminPassword.length < 6) {
      toast.error('密碼至少需要 6 個字符');
      return;
    }
    if (adminPassword !== confirmPassword) {
      toast.error('密碼不一致');
      return;
    }

    setIsLoading(true);
    try {
      // 創建管理員帳號
      const adminEmployee = {
        id: adminId.padStart(8, '0'),
        name: adminName,
        personType: '正職人員',
        position: '系統管理員',
        department: '行政',
        store: '201520',
        zone: 'z1',
        idNumber: 'A123456789',
        joinDate: new Date().toISOString().split('T')[0],
        hireDate: new Date().toISOString().split('T')[0],
        monthlySalary: 50000,
        status: '在職',
        compDayBalance: 0,
        password: adminPassword,
        role: 'admin',
      };

      localStorage.setItem('employees', JSON.stringify([adminEmployee]));
      toast.success('管理員帳號已創建，請使用新帳號登入');
      setLocation('/login');
    } catch {
      toast.error('設置失敗，請重試');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0e27] via-[#1a1f3a] to-[#0f1729] flex items-center justify-center p-4 relative overflow-hidden">
      {/* 背景動畫效果 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      {/* 初始化卡片 */}
      <div className="relative z-10 w-full max-w-md">
        <div className="bg-[#1a1f3a]/80 backdrop-blur-xl border border-blue-500/30 rounded-2xl shadow-2xl p-8 space-y-6">
          {/* 標題 */}
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">考勤管理系統</h1>
            <p className="text-sm text-blue-300/60">首次使用 - 管理員初始化</p>
            <p className="text-xs text-gray-400 mt-2">請設置系統管理員帳號</p>
          </div>

          {/* 初始化表單 */}
          <form onSubmit={handleSetup} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-blue-300 mb-2">管理員名稱</label>
              <input
                type="text"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="例如：系統管理員"
                className="w-full px-4 py-2 bg-[#0a0e27] border border-blue-500/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-blue-300 mb-2">員工編號</label>
              <input
                type="text"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                placeholder="預設：10000000"
                className="w-full px-4 py-2 bg-[#0a0e27] border border-blue-500/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-blue-300 mb-2">密碼</label>
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="至少 6 個字符"
                className="w-full px-4 py-2 bg-[#0a0e27] border border-blue-500/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-blue-300 mb-2">確認密碼</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="再次輸入密碼"
                className="w-full px-4 py-2 bg-[#0a0e27] border border-blue-500/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2 px-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold rounded-lg hover:from-blue-600 hover:to-purple-600 disabled:opacity-50 transition transform hover:scale-105"
            >
              {isLoading ? '初始化中...' : '完成初始化'}
            </button>
          </form>

          {/* 提示信息 */}
          <div className="pt-4 border-t border-blue-500/20">
            <p className="text-xs text-gray-400 text-center">
              初始化後，您可以使用設置的帳號登入系統
            </p>
          </div>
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
