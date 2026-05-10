/**
 * 員工管理頁面 - 仿原始考勤管理系統風格
 * 功能：正職人員及時薪制人員管理
 * 角色限制：僅管理員可訪問
 */
import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';
import { getZones, getStores, getStoresByZone, type Zone, type Store } from '@/lib/holidays';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';

// 日期轉換工具函數
const toLocalDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface Employee {
  id: string;
  name: string;
  position: string;
  employeeType: '正職' | '時薪制';
  department: string;
  storeId?: string; // 員工所屬門市
  hourlyRate: number;
  monthlySalary: number;
  joinDate: string;
  birthDate: string;
  idNumber: string;
  status: 'active' | 'inactive';
  compDayBalance: number;
  password?: string; // 帳號密碼
  role?: 'admin' | 'staff'; // 角色：管理員或一般職員
}

export default function Employees() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [filterType, setFilterType] = useState<'全部' | '正職' | '時薪制'>('全部');
  const [zones, setZones] = useState<Zone[]>([]);
  const [filteredStores, setFilteredStores] = useState<Store[]>([]);
  const [selectedZone, setSelectedZone] = useState('');
  const [formData, setFormData] = useState<Partial<Employee>>({
    name: '', position: '店職員', employeeType: '正職', department: '門市', storeId: '',
    hourlyRate: 183, monthlySalary: 28590, joinDate: toLocalDateString(new Date()),
    birthDate: '', idNumber: '', status: 'active', compDayBalance: 0, password: '', role: 'staff',
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) { setLocation('/login'); return; }
    
    // 檢查角色：僅管理員可訪問
    if (currentUser.role !== 'admin') {
      toast.error('您沒有權限訪問此頁面');
      setLocation('/dashboard');
      return;
    }
    
    setUser(currentUser);
    loadEmployees();
    const z = getZones();
    setZones(z);
    if (z.length > 0) {
      setSelectedZone(z[0].id);
      const fs = getStoresByZone(z[0].id);
      setFilteredStores(fs);
    }
  }, [setLocation]);

  const loadEmployees = () => {
    const data = localStorage.getItem('employees');
    if (data) setEmployees(JSON.parse(data));
  };

  const saveEmployees = (data: Employee[]) => {
    localStorage.setItem('employees', JSON.stringify(data));
    setEmployees(data);
  };

  const handleSave = () => {
    if (!formData.name || !formData.id) { toast.error('請填寫員工編號和姓名'); return; }
    if (editingId) {
      const updated = employees.map((e) => e.id === editingId ? { ...e, ...formData } as Employee : e);
      saveEmployees(updated);
      toast.success('員工資料已更新');
      setEditingId(null);
    } else {
      if (employees.find((e) => e.id === formData.id)) { toast.error('員工編號已存在'); return; }
      const newEmp: Employee = {
        id: formData.id!, name: formData.name!, position: formData.position || '店職員',
        employeeType: formData.employeeType || '正職', department: formData.department || '門市',
        storeId: formData.storeId || '',
        hourlyRate: formData.hourlyRate || 183, monthlySalary: formData.monthlySalary || 28590,
        joinDate: formData.joinDate || toLocalDateString(new Date()),
        birthDate: formData.birthDate || '', idNumber: formData.idNumber || '',
        status: formData.status || 'active', compDayBalance: 0,
        password: formData.password || '',
        role: formData.role || 'staff',
      };
      saveEmployees([...employees, newEmp]);
      toast.success('員工已添加');
    }
    setShowForm(false);
    resetForm();
  };

  const handleEdit = (emp: Employee) => {
    setFormData(emp);
    setEditingId(emp.id);
    setShowForm(true);
    setSelectedZone(emp.storeId ? getStores().find(s => s.id === emp.storeId)?.zoneId || zones[0]?.id || '' : zones[0]?.id || '');
  };

  const handleDelete = (id: string) => {
    if (!confirm('確定要刪除此員工嗎？')) return;
    const updated = employees.filter((e) => e.id !== id);
    saveEmployees(updated);
    toast.success('員工已刪除');
  };

  const resetForm = () => {
    setFormData({
      name: '', position: '店職員', employeeType: '正職', department: '門市', storeId: '',
      hourlyRate: 183, monthlySalary: 28590, joinDate: toLocalDateString(new Date()),
      birthDate: '', idNumber: '', status: 'active', compDayBalance: 0, password: '', role: 'staff',
    });
    setEditingId(null);
  };

  const filteredEmployees = employees.filter((e) => filterType === '全部' || e.employeeType === filterType);

  if (!user) return null;

  return (
    <SystemLayout activeMenu="system" activeSubMenu="/employees">
      <div className="max-w-full mx-auto">
        {/* 標題區 */}
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm flex items-center justify-between">
          <span className="text-sm font-bold">員工管理</span>
          <Button
            onClick={() => { setShowForm(!showForm); resetForm(); }}
            size="sm"
            className="text-xs h-7"
          >
            + 新增員工
          </Button>
        </div>

        {/* 篩選列 */}
        <div className="bg-[#f0f0f0] border border-[#999] border-t-0 px-3 py-2 flex items-center gap-4">
          <label className="text-xs text-[#333] font-medium">人員類型：</label>
          {(['全部', '正職', '時薪制'] as const).map((t) => (
            <label key={t} className="flex items-center gap-1 text-xs text-[#333] cursor-pointer">
              <input
                type="radio"
                name="filterType"
                checked={filterType === t}
                onChange={() => setFilterType(t)}
                className="w-4 h-4 accent-[#4a6fa5] cursor-pointer"
              />
              <span>{t}</span>
            </label>
          ))}
          <span className="text-[10px] text-[#666] ml-auto">共 {filteredEmployees.length} 位員工 (正職 {employees.filter(e=>e.employeeType==='正職').length} / 時薪制 {employees.filter(e=>e.employeeType==='時薪制').length})</span>
        </div>

        {/* 新增/編輯表單 */}
        {showForm && (
          <div className="bg-[#fffff0] border border-[#999] border-t-0 p-4">
            <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d8d8d8] px-3 py-2 mb-3 border border-[#ccc]">
              <h3 className="text-xs font-bold text-[#333]">{editingId ? '編輯員工資料' : '新增員工資料'}</h3>
            </div>
            <div className="grid grid-cols-4 gap-3 mb-3 text-[11px]">
              <div>
                <label className="block text-[10px] text-[#666] mb-1">員工編號 *</label>
                <Input
                  placeholder="8位數字"
                  value={formData.id || ''}
                  onChange={(e) => setFormData({...formData, id: e.target.value})}
                  disabled={!!editingId}
                  maxLength={8}
                  className="text-xs h-7"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">姓名 *</label>
                <Input
                  value={formData.name || ''}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="text-xs h-7"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">人員類型 *</label>
                <Select value={formData.employeeType || '正職'} onValueChange={(val) => setFormData({...formData, employeeType: val as '正職' | '時薪制'})}>
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="正職">正職人員</SelectItem>
                    <SelectItem value="時薪制">時薪制人員</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">職位</label>
                <Select value={formData.position || '店職員'} onValueChange={(val) => setFormData({...formData, position: val})}>
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="店經理">店經理</SelectItem>
                    <SelectItem value="副店長">副店長</SelectItem>
                    <SelectItem value="店職員">店職員</SelectItem>
                    <SelectItem value="大夜主管">大夜主管</SelectItem>
                    <SelectItem value="時薪制人員">時薪制人員</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">分區</label>
                <Select value={selectedZone} onValueChange={(val) => {
                  setSelectedZone(val);
                  const fs = getStoresByZone(val);
                  setFilteredStores(fs);
                  setFormData({...formData, storeId: fs.length > 0 ? fs[0].id : ''});
                }}>
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {zones.map(z => <SelectItem key={z.id} value={z.id}>{z.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">門市</label>
                <Select value={formData.storeId || ''} onValueChange={(val) => setFormData({...formData, storeId: val})}>
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredStores.length > 0 ? (
                      filteredStores.map(s => <SelectItem key={s.id} value={s.id}>{s.code} {s.name}</SelectItem>)
                    ) : (
                      <SelectItem value="none" disabled>-- 無可用門市 --</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">部門</label>
                <Select value={formData.department || '門市'} onValueChange={(val) => setFormData({...formData, department: val})}>
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="門市">門市</SelectItem>
                    <SelectItem value="總部">總部</SelectItem>
                    <SelectItem value="物流">物流</SelectItem>
                    <SelectItem value="行政">行政</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">西元生日</label>
                <DatePicker
                  value={formData.birthDate ? new Date(formData.birthDate) : undefined}
                  onChange={(date) => setFormData({...formData, birthDate: date ? toLocalDateString(date) : ''})}
                  placeholder="選擇出生日期"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">身分證字號</label>
                <Input
                  value={formData.idNumber || ''}
                  onChange={(e) => setFormData({...formData, idNumber: e.target.value})}
                  placeholder="A123456789"
                  className="text-xs h-7"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">到職日期</label>
                <DatePicker
                  value={formData.joinDate ? new Date(formData.joinDate) : undefined}
                  onChange={(date) => setFormData({...formData, joinDate: date ? toLocalDateString(date) : ''})}
                  placeholder="選擇到職日期"
                />
              </div>
              {formData.employeeType === '時薪制' ? (
                <div>
                  <label className="block text-[10px] text-[#666] mb-1">時薪（元/小時）</label>
                  <Input
                    type="number"
                    value={formData.hourlyRate || 183}
                    onChange={(e) => setFormData({...formData, hourlyRate: Number(e.target.value)})}
                    className="text-xs h-7"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[10px] text-[#666] mb-1">月薪（元）</label>
                  <Input
                    type="number"
                    value={formData.monthlySalary || 28590}
                    onChange={(e) => setFormData({...formData, monthlySalary: Number(e.target.value)})}
                    className="text-xs h-7"
                  />
                </div>
              )}
              <div>
                <label className="block text-[10px] text-[#666] mb-1">狀態</label>
                <Select value={formData.status || 'active'} onValueChange={(val) => setFormData({...formData, status: val as 'active' | 'inactive'})}>
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">在職</SelectItem>
                    <SelectItem value="inactive">離職</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {formData.employeeType === '正職' && (
                <div>
                  <label className="block text-[10px] text-[#666] mb-1">代休餘額（小時）</label>
                  <Input
                    type="number"
                    value={formData.compDayBalance || 0}
                    onChange={(e) => setFormData({...formData, compDayBalance: Number(e.target.value)})}
                    className="text-xs h-7"
                  />
                </div>
              )}
              <div>
                <label className="block text-[10px] text-[#666] mb-1">帳號密碼</label>
                <Input
                  type="password"
                  value={formData.password || ''}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  placeholder="請輸入密碼"
                  className="text-xs h-7"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">角色</label>
                <Select value={formData.role || 'staff'} onValueChange={(val) => setFormData({...formData, role: val as 'admin' | 'staff'})}>
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="staff">一般職員（查詢班表、薪資、特代休紀錄）</SelectItem>
                    <SelectItem value="admin">管理員（所有功能）</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSave} size="sm" className="text-xs h-7">{editingId ? '更新' : '保存'}</Button>
              <Button onClick={() => { setShowForm(false); resetForm(); }} variant="outline" size="sm" className="text-xs h-7">取消</Button>
            </div>
          </div>
        )}

        {/* 員工列表 */}
        <div className="bg-white border border-[#999] border-t-0 overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0]">
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">編號</th>
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">姓名</th>
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-center">人員類型</th>
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">職位</th>
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">門市</th>
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">部門</th>
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-right">薪資</th>
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">到職日</th>
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-center">狀態</th>
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-right">代休餘額</th>
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-center">角色</th>
                <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-center">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.length === 0 ? (
                <tr><td colSpan={12} className="border border-[#ccc] px-4 py-8 text-center text-[#999]">暫無員工記錄，請點擊「新增員工」添加。</td></tr>
              ) : (
                filteredEmployees.map((emp, idx) => (
                  <tr key={emp.id} className={`hover:bg-[#e8f0ff] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333] font-mono">{emp.id}</td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{emp.name}</td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-center">
                      <span className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${emp.employeeType === '正職' ? 'bg-[#d4edda] text-[#155724] border border-[#28a745]' : 'bg-[#cce5ff] text-[#004085] border border-[#007bff]'}`}>{emp.employeeType}</span>
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{emp.position}</td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">
                      {emp.storeId ? (() => {
                        const store = getStores().find(s => s.id === emp.storeId);
                        return store ? `${store.code} ${store.name}` : '-';
                      })() : '-'}
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{emp.department}</td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333] text-right font-mono">
                      {emp.employeeType === '時薪制' ? `$${emp.hourlyRate}/hr` : `$${(emp.monthlySalary || 0).toLocaleString()}/月`}
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{emp.joinDate}</td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-center">
                      <span className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${emp.status === 'active' ? 'bg-[#d4edda] text-[#155724]' : 'bg-[#f8d7da] text-[#721c24]'}`}>{emp.status === 'active' ? '在職' : '離職'}</span>
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-right font-mono text-[#333]">
                      {emp.employeeType === '正職' ? `${emp.compDayBalance || 0}h` : '-'}
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-center">
                      <span className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${emp.role === 'admin' ? 'bg-[#fff3cd] text-[#856404] border border-[#ffc107]' : 'bg-[#e2e3e5] text-[#383d41] border border-[#d6d8db]'}`}>{emp.role === 'admin' ? '管理員' : '職員'}</span>
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-center">
                      <div className="flex gap-1 justify-center">
                        <Button onClick={() => handleEdit(emp)} variant="secondary" size="sm" className="text-[10px] h-6 px-2">編輯</Button>
                        <Button onClick={() => handleDelete(emp.id)} variant="destructive" size="sm" className="text-[10px] h-6 px-2">刪除</Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2 text-[10px] text-[#666]"></div>
      </div>
    </SystemLayout>
  );
}
