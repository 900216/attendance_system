/**
 * 系統佈局組件
 * 仿原始考勤管理系統風格：頂部導航欄 + 子選單 + 主內容區域
 * 設計風格：傳統企業應用，灰色調，表格導向
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import { toast } from 'sonner';

interface SubMenuItem {
  label: string;
  href: string;
}

interface MenuItem {
  label: string;
  key: string;
  subItems: SubMenuItem[];
}

const menuConfig: MenuItem[] = [
  {
    label: '出勤管理',
    key: 'attendance',
    subItems: [
      { label: '簽到/簽退', href: '/attendance' },
      { label: '出勤記錄查詢', href: '/attendance' },
      { label: '加退保作業後查詢', href: '/insurance-query' },
    ],
  },
  {
    label: '班表作業',
    key: 'scheduling',
    subItems: [
      { label: '安排班表', href: '/scheduling' },
      { label: '開啟本週費用排班表', href: '/scheduling?tab=cost' },
      { label: '列印本週班表', href: '/scheduling?tab=print' },
      { label: '休假管理', href: '/leave-management' },
    ],
  },
  {
    label: '員工資料',
    key: 'employees',
    subItems: [
      { label: '員工基本資料維護', href: '/employees' },
      { label: '加保作業', href: '/insurance-query?tab=add' },
      { label: '退保作業', href: '/insurance-query?tab=remove' },
      { label: '員工基本資料查詢', href: '/employees' },
    ],
  },
  {
    label: '系統管理',
    key: 'system',
    subItems: [
      { label: '薪資管理', href: '/salary' },
      { label: '費用報表', href: '/reports' },
      { label: '系統設置', href: '/settings' },
      { label: '數據管理', href: '/settings' },
    ],
  },
];

interface SystemLayoutProps {
  children: React.ReactNode;
  activeMenu?: string;
  activeSubMenu?: string;
}

export default function SystemLayout({
  children,
  activeMenu,
  activeSubMenu,
}: SystemLayoutProps) {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);

    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, [setLocation]);

  const handleLogout = () => {
    localStorage_util.clearUser();
    toast.success('已登出');
    setLocation('/login');
  };

  const formatDate = (date: Date) => {
    const days = ['日', '一', '二', '三', '四', '五', '六'];
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const day = days[date.getDay()];
    return `${y}/${m}/${d} 星期${day}`;
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('zh-TW', { hour12: false });
  };

  if (!user) {
    return null;
  }

  // 找到當前活動的主選單
  const activeMenuItem = menuConfig.find((m) => m.key === activeMenu);

  return (
    <div className="min-h-screen bg-[#e8e8e8] flex flex-col">
      {/* ===== 頂部系統標題欄 ===== */}
      <header className="bg-gradient-to-b from-[#d0d0d0] to-[#b8b8b8] border-b border-[#999] shadow-sm">
        {/* 第一行：系統名稱 + 日期時間 + 用戶信息 */}
        <div className="flex items-center justify-between px-4 py-2">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#2d5a27] rounded flex items-center justify-center">
                <span className="text-white text-xs font-bold">考</span>
              </div>
              <div>
                <h1 className="text-base font-bold text-[#333] leading-tight">
                  考勤管理系統
                </h1>
                <p className="text-[10px] text-[#666] leading-tight">
                  Rostering System
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right">
              <p className="text-xs text-[#444]">
                {formatDate(currentTime)} {formatTime(currentTime)}
              </p>
            </div>
            <div className="flex items-center gap-3 border-l border-[#999] pl-4">
              <div className="text-right">
                <p className="text-xs text-[#444]">
                  門市：{user.department || '總部'}
                </p>
                <p className="text-xs text-[#444]">
                  {user.name} ({user.id})
                </p>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => setLocation('/dashboard')}
                  className="px-2 py-1 text-[11px] bg-[#f0f0f0] border border-[#999] rounded hover:bg-[#e0e0e0] active:bg-[#d0d0d0] text-[#333]"
                >
                  工作清單
                </button>
                <button
                  onClick={handleLogout}
                  className="px-2 py-1 text-[11px] bg-[#f0f0f0] border border-[#999] rounded hover:bg-[#e0e0e0] active:bg-[#d0d0d0] text-[#333]"
                >
                  登出
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 第二行：主導航選單 */}
        <div className="flex items-center bg-gradient-to-b from-[#c8c8c8] to-[#a8a8a8] border-t border-[#999] px-4">
          {menuConfig.map((menu) => (
            <div
              key={menu.key}
              className="relative"
              onMouseEnter={() => setHoveredMenu(menu.key)}
              onMouseLeave={() => setHoveredMenu(null)}
            >
              <button
                className={`px-5 py-2 text-sm font-medium border-r border-[#999] transition-colors ${
                  activeMenu === menu.key
                    ? 'bg-[#4a6fa5] text-white'
                    : 'text-[#333] hover:bg-[#b8b8b8]'
                }`}
              >
                {menu.label}
              </button>

              {/* 下拉選單 */}
              {hoveredMenu === menu.key && (
                <div className="absolute top-full left-0 z-50 bg-white border border-[#999] shadow-lg min-w-[180px]">
                  {menu.subItems.map((sub) => (
                    <button
                      key={sub.href}
                      onClick={() => {
                        setLocation(sub.href);
                        setHoveredMenu(null);
                      }}
                      className={`w-full text-left px-4 py-2 text-sm border-b border-[#e0e0e0] last:border-b-0 transition-colors ${
                        activeSubMenu === sub.href
                          ? 'bg-[#4a6fa5] text-white'
                          : 'text-[#333] hover:bg-[#e8f0ff]'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </header>

      {/* ===== 子選單欄（如果有活動的主選單） ===== */}
      {activeMenuItem && (
        <div className="bg-[#f0f0f0] border-b border-[#ccc] px-4 py-1 flex items-center gap-1">
          <span className="text-xs text-[#666] mr-2">{activeMenuItem.label} &gt;</span>
          {activeMenuItem.subItems.map((sub) => (
            <button
              key={sub.href}
              onClick={() => setLocation(sub.href)}
              className={`px-3 py-1 text-xs rounded transition-colors ${
                activeSubMenu === sub.href
                  ? 'bg-[#4a6fa5] text-white'
                  : 'bg-white border border-[#ccc] text-[#333] hover:bg-[#e8f0ff]'
              }`}
            >
              {sub.label}
            </button>
          ))}
        </div>
      )}

      {/* ===== 主內容區域 ===== */}
      <main className="flex-1 p-4">{children}</main>

      {/* ===== 底部狀態欄 ===== */}
      <footer className="bg-[#d0d0d0] border-t border-[#999] px-4 py-1 flex items-center justify-between">
        <p className="text-[10px] text-[#666]">
          考勤管理系統 v1.0 - 單機離線版
        </p>
        <p className="text-[10px] text-[#666]">
          數據存儲：本地 | 狀態：正常
        </p>
      </footer>
    </div>
  );
}
