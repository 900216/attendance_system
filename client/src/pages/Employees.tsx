/**
 * 員工管理頁面 - 仿原始考勤管理系統風格
 * 功能：員工基本資料維護
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';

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
      toast.error('請填寫員工編號和姓名');
      return;
    }

    if (editingId) {
      const updated = employees.map((e) =>
        e.id === editingId ? { ...e, ...formData } : e
      );
      saveEmployees(updated);
      toast.success('員工資料已更新');
      setEditingId(null);
    } else {
      if (employees.find((e) => e.id === formData.id)) {
        toast.error('員工編號已存在');
        return;
      }
      const newEmployee: Employee = {
        id: formData.id!,
        name: formData.name!,
        position: formData.position || '員工',
        department: formData.department || '一般部門',
        hourlyRate: formData.hourlyRate || 150,
        joinDate: formData.joinDate || new Date().toISOString().split('T')[0],
        status: formData.status || 'active',
      };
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
    if (confirm('確定要刪除此員工嗎？')) {
      saveEmployees(employees.filter((e) => e.id !== id));
      toast.success('員工已刪除');
    }
  };

  if (!user) return null;

  return (
    <SystemLayout activeMenu="employees" activeSubMenu="/employees">
      <div className="max-w-6xl mx-auto">
        {/* 標題區 */}
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm flex items-center justify-between">
          <span className="text-sm font-bold">員工基本資料維護</span>
          <button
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
            className="px-3 py-1 text-xs bg-white text-[#4a6fa5] border border-white rounded-sm hover:bg-[#e8f0ff] font-medium"
          >
            + 新增員工
          </button>
        </div>

        {/* 新增/編輯表單 */}
        {showForm && (
          <div className="bg-[#fffff0] border border-[#999] border-t-0 p-4">
            <h3 className="text-xs font-bold text-[#333] mb-3">
              {editingId ? '編輯員工資料' : '新增員工資料'}
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
              <div>
                <label className="block text-[10px] text-[#666] mb-1">員工編號</label>
                <input
                  type="text"
                  placeholder="6位數字"
                  value={formData.id || ''}
                  onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                  disabled={!!editingId}
                  maxLength={6}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333] disabled:bg-[#e8e8e8]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">姓名</label>
                <input
                  type="text"
                  placeholder="輸入姓名"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">職位</label>
                <select
                  value={formData.position || '員工'}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
                >
                  <option>員工</option>
                  <option>主管</option>
                  <option>經理</option>
                  <option>店長</option>
                  <option>副店長</option>
                  <option>FT</option>
                  <option>PT</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">部門</label>
                <select
                  value={formData.department || '一般部門'}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
                >
                  <option>一般部門</option>
                  <option>銷售部</option>
                  <option>行政部</option>
                  <option>技術部</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">時薪（元/小時）</label>
                <input
                  type="number"
                  value={formData.hourlyRate || 150}
                  onChange={(e) =>
                    setFormData({ ...formData, hourlyRate: parseFloat(e.target.value) })
                  }
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">入職日期</label>
                <input
                  type="date"
                  value={formData.joinDate || ''}
                  onChange={(e) => setFormData({ ...formData, joinDate: e.target.value })}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">狀態</label>
                <select
                  value={formData.status || 'active'}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })
                  }
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
                >
                  <option value="active">在職</option>
                  <option value="inactive">離職</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleAddEmployee}
                className="px-3 py-1 text-xs bg-[#4a6fa5] text-white border border-[#3a5f95] rounded-sm hover:bg-[#3a5f95] font-medium"
              >
                {editingId ? '更新' : '保存'}
              </button>
              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className="px-3 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]"
              >
                取消
              </button>
            </div>
          </div>
        )}

        {/* 員工列表 */}
        <div className="bg-white border border-[#999] border-t-0 overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-[#e8e8e8]">
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  編號
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  姓名
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  職位
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  部門
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  時薪
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  入職日期
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  狀態
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="border border-[#ccc] px-4 py-8 text-center text-[#999]">
                    暫無員工記錄，請點擊「新增員工」添加。
                  </td>
                </tr>
              ) : (
                employees.map((emp, idx) => (
                  <tr
                    key={emp.id}
                    className={`hover:bg-[#e8f0ff] ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'
                    }`}
                  >
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] font-mono">
                      {emp.id}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                      {emp.name}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                      {emp.position}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                      {emp.department}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                      ${emp.hourlyRate}/h
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                      {emp.joinDate}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${
                          emp.status === 'active'
                            ? 'bg-[#d4edda] text-[#155724] border border-[#28a745]'
                            : 'bg-[#f8d7da] text-[#721c24] border border-[#dc3545]'
                        }`}
                      >
                        {emp.status === 'active' ? '在職' : '離職'}
                      </span>
                    </td>
                    <td className="border border-[#ccc] px-3 py-2">
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleEditEmployee(emp)}
                          className="px-2 py-0.5 text-[10px] bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]"
                        >
                          編輯
                        </button>
                        <button
                          onClick={() => handleDeleteEmployee(emp.id)}
                          className="px-2 py-0.5 text-[10px] bg-[#f8d7da] border border-[#dc3545] rounded-sm hover:bg-[#f5c6cb] text-[#721c24]"
                        >
                          刪除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 統計區域 */}
        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2">
          <div className="flex items-center gap-6 text-[11px] text-[#333]">
            <span>
              <strong>總員工數：</strong>{employees.length}
            </span>
            <span>
              <strong>在職：</strong>{employees.filter((e) => e.status === 'active').length}
            </span>
            <span>
              <strong>離職：</strong>{employees.filter((e) => e.status === 'inactive').length}
            </span>
            <span>
              <strong>平均時薪：</strong>$
              {employees.length > 0
                ? (employees.reduce((s, e) => s + e.hourlyRate, 0) / employees.length).toFixed(0)
                : 0}
            </span>
          </div>
        </div>
      </div>
    </SystemLayout>
  );
}
