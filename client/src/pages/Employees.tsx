/*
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
    hourlyRate: 183, monthlySalary: 28590, joinDate: new Date().toISOString().split('T')[0],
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
        joinDate: formData.joinDate || new Date().toISOString().split('T')[0],
        birthDate: formData.birthDate || '', idNumber: formData.idNumber || '',
        status: formData.status || 'active', compDayBalance: 0,
        password: formData.password || '',
        role: formData.role || 'staff',
      };
      saveEmployees([...employees, newEmp]);
      toast.success('員工已添加');
    }
    resetForm();
    setShowForm(false);
  };

  const resetForm = () => {
    setFormData({
      name: '', position: '店職員', employeeType: '正職', department: '門市', storeId: '',
      hourlyRate: 183, monthlySalary: 28590, joinDate: new Date().toISOString().split('T')[0],
      birthDate: '', idNumber: '', status: 'active', compDayBalance: 0, password: '', role: 'staff',
    });
    setEditingId(null);
  };

  const handleEdit = (emp: Employee) => {
    setFormData({...emp, storeId: emp.storeId || ''});
    setEditingId(emp.id);
    const allStores = getStores();
    if (emp.storeId) {
      const store = allStores.find(s => s.id === emp.storeId);
      if (store) {
        setSelectedZone(store.zoneId);
        const fs = getStoresByZone(store.zoneId);
        setFilteredStores(fs);
      }
    } else {
      // 如果員工沒有 storeId，使用預設的分區
      const z = getZones();
      if (z.length > 0) {
        setSelectedZone(z[0].id);
        const fs = getStoresByZone(z[0].id);
        setFilteredStores(fs);
        setFormData(prev => ({...prev, storeId: fs.length > 0 ? fs[0].id : ''}));
      }
    }
    setShowForm(true);
  };
  const handleDelete = (id: string) => { if (confirm('確定要刪除此員工嗎？')) { saveEmployees(employees.filter((e) => e.id !== id)); toast.success('員工已刪除'); } };

  const filteredEmployees = employees.filter((e) => filterType === '全部' || e.employeeType === filterType);

  if (!user) return null;

  return (
    <SystemLayout activeMenu="employees" activeSubMenu="/employees">
      <div className="max-w-full mx-auto">
        {/* 標題區 */}
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm flex items-center justify-between">
          <span className="text-sm font-bold">員工基本資料維護</span>
          <div className="flex gap-2">
            <button onClick={() => { setShowForm(!showForm); resetForm(); }} className="px-3 py-1 text-xs bg-white text-[#4a6fa5] rounded-sm hover:bg-[#e8f0ff] font-medium">+ 新增員工</button>
          </div>
        </div>

        {/* 篩選列 */}
        <div className="bg-[#f0f0f0] border border-[#999] border-t-0 px-3 py-2 flex items-center gap-4">
          <label className="text-xs text-[#333] font-medium">人員類型：</label>
          {(['全部', '正職', '時薪制'] as const).map((t) => (
            <label key={t} className="flex items-center gap-1 text-xs text-[#333]">
              <input type="radio" name="filterType" checked={filterType === t} onChange={() => setFilterType(t)} className="accent-[#4a6fa5]" />
              {t}</label>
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
                <input type="text" placeholder="8位數字" value={formData.id || ''} onChange={(e) => setFormData({...formData, id: e.target.value})} disabled={!!editingId} maxLength={8}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333] disabled:bg-[#e8e8e8]" />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">姓名 *</label>
                <input type="text" value={formData.name || ''} onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">人員類型 *</label>
                <select value={formData.employeeType || '正職'} onChange={(e) => setFormData({...formData, employeeType: e.target.value as '正職' | '時薪制'})}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
                  <option value="正職">正職人員</option><option value="時薪制">時薪制人員</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">職位</label>
                <select value={formData.position || '店職員'} onChange={(e) => setFormData({...formData, position: e.target.value})}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
                  <option>店經理</option><option>副店長</option><option>店職員</option><option>大夜主管</option><option>時薪制人員</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">分區</label>
                <select value={selectedZone} onChange={(e) => {
                  setSelectedZone(e.target.value);
                  const fs = getStoresByZone(e.target.value);
                  setFilteredStores(fs);
                  setFormData({...formData, storeId: fs.length > 0 ? fs[0].id : ''});
                }}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
                  {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">門市</label>
                <select value={formData.storeId || ''} onChange={(e) => setFormData({...formData, storeId: e.target.value})}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
                  <option value="">-- 請選擇 --</option>
                  {filteredStores.map(s => <option key={s.id} value={s.id}>{s.code} {s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">部門</label>
                <select value={formData.department || '門市'} onChange={(e) => setFormData({...formData, department: e.target.value})}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
                  <option>門市</option><option>總部</option><option>物流</option><option>行政</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">西元生日</label>
                <input type="date" value={formData.birthDate || ''} onChange={(e) => setFormData({...formData, birthDate: e.target.value})}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">身分證字號</label>
                <input type="text" value={formData.idNumber || ''} onChange={(e) => setFormData({...formData, idNumber: e.target.value})} placeholder="A123456789"
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">到職日期</label>
                <input type="date" value={formData.joinDate || ''} onChange={(e) => setFormData({...formData, joinDate: e.target.value})}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" />
              </div>
              {formData.employeeType === '時薪制' ? (
                <div>
                  <label className="block text-[10px] text-[#666] mb-1">時薪（元/小時）</label>
                  <input type="number" value={formData.hourlyRate || 183} onChange={(e) => setFormData({...formData, hourlyRate: Number(e.target.value)})}
                    className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" />
                </div>
              ) : (
                <div>
                  <label className="block text-[10px] text-[#666] mb-1">月薪（元）</label>
                  <input type="number" value={formData.monthlySalary || 28590} onChange={(e) => setFormData({...formData, monthlySalary: Number(e.target.value)})}
                    className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" />
                </div>
              )}
              <div>
                <label className="block text-[10px] text-[#666] mb-1">狀態</label>
                <select value={formData.status || 'active'} onChange={(e) => setFormData({...formData, status: e.target.value as 'active' | 'inactive'})}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
                  <option value="active">在職</option><option value="inactive">離職</option>
                </select>
              </div>
              {formData.employeeType === '正職' && (
                <div>
                  <label className="block text-[10px] text-[#666] mb-1">代休餘額（小時）</label>
                  <input type="number" value={formData.compDayBalance || 0} onChange={(e) => setFormData({...formData, compDayBalance: Number(e.target.value)})}
                    className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" />
                </div>
              )}
              <div>
                <label className="block text-[10px] text-[#666] mb-1">帳號密碼</label>
                <input type="password" value={formData.password || ''} onChange={(e) => setFormData({...formData, password: e.target.value})} placeholder="請輸入密碼"
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]" />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">角色</label>
                <select value={formData.role || 'staff'} onChange={(e) => setFormData({...formData, role: e.target.value as 'admin' | 'staff'})}
                  className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
                  <option value="staff">一般職員（查詢班表、薪資、特代休紀錄）</option>
                  <option value="admin">管理員（所有功能）</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={handleSave} className="px-4 py-1 text-xs bg-[#4a6fa5] text-white rounded-sm hover:bg-[#3a5f95] font-medium">{editingId ? '更新' : '保存'}</button>
              <button onClick={() => { setShowForm(false); resetForm(); }} className="px-4 py-1 text-xs bg-[#999] text-white rounded-sm hover:bg-[#888]">取消</button>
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
                        <button onClick={() => handleEdit(emp)} className="text-[10px] bg-[#4a6fa5] text-white px-2 py-0.5 rounded-sm hover:bg-[#3a5f95]">編輯</button>
                        <button onClick={() => handleDelete(emp.id)} className="text-[10px] bg-[#dc3545] text-white px-2 py-0.5 rounded-sm hover:bg-[#c82333]">刪除</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2 text-[10px] text-[#666]">
          共 {filteredEmployees.length} 位員工
        </div>
      </div>
    </SystemLayout>
  );
}
