/**
 * 主儀表板頁面
 * 設計風格：現代企業應用，側邊欄導航 + 主內容區域
 * 功能：顯示概覽信息、快速操作、最近活動
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { localStorage_util } from '@/lib/storage';
import { toast } from 'sonner';
import {
  Menu,
  LogOut,
  Calendar,
  Users,
  Clock,
  FileText,
  Settings,
  ChevronRight,
} from 'lucide-react';

interface User {
  id: string;
  name: string;
  position: string;
  department: string;
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);

    // 更新時間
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

  const menuItems = [
    {
      icon: Calendar,
      label: '排班管理',
      description: '管理班表和工作排程',
      href: '/scheduling',
    },
    {
      icon: Clock,
      label: '出勤記錄',
      description: '簽到/簽退和出勤查詢',
      href: '/attendance',
    },
    {
      icon: Users,
      label: '員工管理',
      description: '員工資料和職位管理',
      href: '/employees',
    },
    {
      icon: FileText,
      label: '費用報表',
      description: '費用估算和報表生成',
      href: '/reports',
    },
    {
      icon: Settings,
      label: '系統設置',
      description: '系統配置和個人設置',
      href: '/settings',
    },
  ];

  if (!user) {
    return null;
  }

  return (
    <div className="flex h-screen bg-background">
      {/* 側邊欄 */}
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-sidebar border-r border-sidebar-border transition-all duration-300 flex flex-col`}
      >
        {/* 側邊欄頭部 */}
        <div className="p-4 border-b border-sidebar-border flex items-center justify-between">
          {sidebarOpen && (
            <h2 className="text-lg font-bold text-sidebar-foreground">考勤系統</h2>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1 hover:bg-sidebar-accent rounded-md transition-colors"
          >
            <Menu size={20} className="text-sidebar-foreground" />
          </button>
        </div>

        {/* 用戶信息 */}
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-sidebar-primary flex items-center justify-center text-sidebar-primary-foreground font-bold">
              {user.id.charAt(0)}
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate">
                  {user.name}
                </p>
                <p className="text-xs text-sidebar-accent-foreground/70 truncate">
                  {user.position}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 導航菜單 */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.href}
              onClick={() => setLocation(item.href)}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-md hover:bg-sidebar-accent transition-colors group"
              title={item.label}
            >
              <item.icon size={20} className="text-sidebar-foreground flex-shrink-0" />
              {sidebarOpen && (
                <div className="flex-1 text-left min-w-0">
                  <p className="text-sm font-medium text-sidebar-foreground truncate">
                    {item.label}
                  </p>
                  <p className="text-xs text-sidebar-accent-foreground/60 truncate">
                    {item.description}
                  </p>
                </div>
              )}
            </button>
          ))}
        </nav>

        {/* 側邊欄底部 */}
        <div className="p-4 border-t border-sidebar-border">
          <Button
            onClick={handleLogout}
            variant="ghost"
            className="w-full justify-start gap-2 text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <LogOut size={18} />
            {sidebarOpen && <span>登出</span>}
          </Button>
        </div>
      </aside>

      {/* 主內容區域 */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* 頂部工具欄 */}
        <header className="bg-card border-b border-border px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">歡迎回來</h1>
            <p className="text-sm text-muted-foreground">
              {currentTime.toLocaleString('zh-TW', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">部門：{user.department}</p>
            <p className="text-sm text-muted-foreground">編號：{user.id}</p>
          </div>
        </header>

        {/* 主內容 */}
        <div className="flex-1 overflow-auto">
          <div className="p-8 max-w-7xl mx-auto">
            {/* 快速統計 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <Card className="p-6 border-border/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">今日工時</p>
                    <p className="text-3xl font-bold text-foreground">8.0</p>
                    <p className="text-xs text-muted-foreground mt-1">小時</p>
                  </div>
                  <Clock size={32} className="text-primary/20" />
                </div>
              </Card>

              <Card className="p-6 border-border/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">本週工時</p>
                    <p className="text-3xl font-bold text-foreground">40.0</p>
                    <p className="text-xs text-muted-foreground mt-1">小時</p>
                  </div>
                  <Calendar size={32} className="text-primary/20" />
                </div>
              </Card>

              <Card className="p-6 border-border/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">出勤率</p>
                    <p className="text-3xl font-bold text-accent">100%</p>
                    <p className="text-xs text-muted-foreground mt-1">本月</p>
                  </div>
                  <Users size={32} className="text-accent/20" />
                </div>
              </Card>

              <Card className="p-6 border-border/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">待審批</p>
                    <p className="text-3xl font-bold text-foreground">0</p>
                    <p className="text-xs text-muted-foreground mt-1">項目</p>
                  </div>
                  <FileText size={32} className="text-primary/20" />
                </div>
              </Card>
            </div>

            {/* 快速操作 */}
            <div className="mb-8">
              <h2 className="text-xl font-bold text-foreground mb-4">快速操作</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {menuItems.map((item) => (
                  <button
                    key={item.href}
                    onClick={() => setLocation(item.href)}
                    className="group p-6 bg-card border border-border/50 rounded-lg hover:border-primary/30 hover:shadow-md transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="p-3 bg-primary/10 rounded-lg group-hover:bg-primary/20 transition-colors">
                        <item.icon size={24} className="text-primary" />
                      </div>
                      <ChevronRight
                        size={20}
                        className="text-muted-foreground group-hover:text-primary transition-colors"
                      />
                    </div>
                    <h3 className="font-semibold text-foreground text-left mb-1">
                      {item.label}
                    </h3>
                    <p className="text-sm text-muted-foreground text-left">
                      {item.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* 最近活動 */}
            <div>
              <h2 className="text-xl font-bold text-foreground mb-4">最近活動</h2>
              <Card className="p-6 border-border/50">
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-4 border-b border-border/30">
                    <div>
                      <p className="font-medium text-foreground">系統初始化</p>
                      <p className="text-sm text-muted-foreground">歡迎使用考勤管理系統</p>
                    </div>
                    <span className="text-xs text-muted-foreground">剛剛</span>
                  </div>
                  <p className="text-center text-sm text-muted-foreground py-4">
                    暫無其他活動記錄
                  </p>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
