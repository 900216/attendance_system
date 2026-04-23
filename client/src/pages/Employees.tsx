/**
 * 員工管理頁面
 * 功能：員工資料管理、職位設置、薪資配置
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
  Users,
  Briefcase,
  DollarSign,
} from 'lucide-react';

interface Employee {
  id: string;
  name: string;
  position: string;
  department: string;
  hourlyRate: number;
  joinDate: string;
  status: 'active' | 'inactive';
}

export default function Employees() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<Partial<Employee>>({
    name: '',
    position: '員工',
    department: '一般部門',
    hourlyRate: 150,
    joinDate: new Date().toISOString().split('T')[0],
    status: 'active',
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);
    loadEmployees();
  }, [setLocation]);

  const loadEmployees = () => {
    const data = localStorage.getItem('employees');
    if (data) {
      setEmployees(JSON.parse(data));
    }
  };

  const saveEmployees = (data: Employee[]) => {
    localStorage.setItem('employees', JSON.stringify(data));
    setEmployees(data);
  };

  const handleAddEmployee = () => {
    if (!formData.name || !formData.id) {
      toast.error('請填寫所有必填欄位');
      return;
    }

    if (editingId) {
      // 編輯模式
      const updated = employees.map((e) =>
        e.id === editingId ? { ...e, ...formData } : e
      );
      saveEmployees(updated);
      toast.success('員工資料已更新');
      setEditingId(null);
    } else {
      // 新增模式
      const newEmployee: Employee = {
        id: formData.id!,
        name: formData.name!,
        position: formData.position || '員工',
        department: formData.department || '一般部門',
        hourlyRate: formData.hourlyRate || 150,
        joinDate: formData.joinDate || new Date().toISOString().split('T')[0],
        status: formData.status || 'active',
      };

      if (employees.find((e) => e.id === newEmployee.id)) {
        toast.error('員工編號已存在');
        return;
      }

      saveEmployees([...employees, newEmployee]);
      toast.success('員工已添加');
    }

    setFormData({
      name: '',
      position: '員工',
      department: '一般部門',
      hourlyRate: 150,
      joinDate: new Date().toISOString().split('T')[0],
      status: 'active',
    });
    setShowForm(false);
  };

  const handleEditEmployee = (employee: Employee) => {
    setFormData(employee);
    setEditingId(employee.id);
    setShowForm(true);
  };

  const handleDeleteEmployee = (id: string) => {
    saveEmployees(employees.filter((e) => e.id !== id));
    toast.success('員工已刪除');
  };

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
        <h1 className="text-2xl font-bold text-foreground">員工管理</h1>
      </header>

      <div className="p-8 max-w-6xl mx-auto">
        {/* 操作按鈕 */}
        <div className="mb-6">
          <Button
            onClick={() => {
              setShowForm(!showForm);
              setEditingId(null);
              setFormData({
                name: '',
                position: '員工',
                department: '一般部門',
                hourlyRate: 150,
                joinDate: new Date().toISOString().split('T')[0],
                status: 'active',
              });
            }}
            className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
          >
            <Plus size={18} />
            添加員工
          </Button>
        </div>

        {/* 添加/編輯表單 */}
        {showForm && (
          <Card className="p-6 mb-6 border-border/50">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              {editingId ? '編輯員工' : '新增員工'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  員工編號
                </label>
                <Input
                  type="text"
                  placeholder="輸入 6 位數字編號"
                  value={formData.id || ''}
                  onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                  disabled={!!editingId}
                  maxLength={6}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  姓名
                </label>
                <Input
                  type="text"
                  placeholder="輸入姓名"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  職位
                </label>
                <select
                  value={formData.position || '員工'}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
                >
                  <option>員工</option>
                  <option>主管</option>
                  <option>經理</option>
                  <option>店長</option>
                  <option>副店長</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  部門
                </label>
                <select
                  value={formData.department || '一般部門'}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
                >
                  <option>一般部門</option>
                  <option>銷售部</option>
                  <option>行政部</option>
                  <option>技術部</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  時薪（元/小時）
                </label>
                <Input
                  type="number"
                  placeholder="輸入時薪"
                  value={formData.hourlyRate || 150}
                  onChange={(e) =>
                    setFormData({ ...formData, hourlyRate: parseFloat(e.target.value) })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  入職日期
                </label>
                <Input
                  type="date"
                  value={formData.joinDate || ''}
                  onChange={(e) => setFormData({ ...formData, joinDate: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  狀態
                </label>
                <select
                  value={formData.status || 'active'}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      status: e.target.value as 'active' | 'inactive',
                    })
                  }
                  className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
                >
                  <option value="active">在職</option>
                  <option value="inactive">離職</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleAddEmployee}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {editingId ? '更新' : '保存'}
              </Button>
              <Button
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                variant="outline"
                className="border-border"
              >
                取消
              </Button>
            </div>
          </Card>
        )}

        {/* 員工列表 */}
        <Card className="border-border/50">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/30 bg-secondary/30">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    編號
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    姓名
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    職位
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    部門
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    時薪
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    狀態
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-muted-foreground">
                      暫無員工記錄
                    </td>
                  </tr>
                ) : (
                  employees.map((employee) => (
                    <tr
                      key={employee.id}
                      className="border-b border-border/30 hover:bg-secondary/20 transition-colors"
                    >
                      <td className="px-6 py-3 text-foreground font-medium">{employee.id}</td>
                      <td className="px-6 py-3 text-foreground">{employee.name}</td>
                      <td className="px-6 py-3 text-foreground">{employee.position}</td>
                      <td className="px-6 py-3 text-foreground">{employee.department}</td>
                      <td className="px-6 py-3 text-foreground">
                        ${employee.hourlyRate.toFixed(0)}/h
                      </td>
                      <td className="px-6 py-3">
                        <span
                          className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                            employee.status === 'active'
                              ? 'bg-accent/10 text-accent'
                              : 'bg-destructive/10 text-destructive'
                          }`}
                        >
                          {employee.status === 'active' ? '在職' : '離職'}
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditEmployee(employee)}
                            className="p-2 hover:bg-secondary rounded-md transition-colors"
                          >
                            <Edit2 size={16} className="text-primary" />
                          </button>
                          <button
                            onClick={() => handleDeleteEmployee(employee.id)}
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
              <Users size={24} className="text-primary/50" />
              <div>
                <p className="text-sm text-muted-foreground">總員工數</p>
                <p className="text-2xl font-bold text-foreground">{employees.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4 border-border/50">
            <div className="flex items-center gap-3">
              <Briefcase size={24} className="text-accent/50" />
              <div>
                <p className="text-sm text-muted-foreground">在職員工</p>
                <p className="text-2xl font-bold text-foreground">
                  {employees.filter((e) => e.status === 'active').length}
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-4 border-border/50">
            <div className="flex items-center gap-3">
              <DollarSign size={24} className="text-primary/50" />
              <div>
                <p className="text-sm text-muted-foreground">平均時薪</p>
                <p className="text-2xl font-bold text-foreground">
                  $
                  {employees.length > 0
                    ? (
                        employees.reduce((sum, e) => sum + e.hourlyRate, 0) /
                        employees.length
                      ).toFixed(0)
                    : 0}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
