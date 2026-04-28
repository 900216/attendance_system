import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';

interface InsuranceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  type: '加保' | '退保';
  status: '待人資確認' | '人資已審核' | '已刪除';
  effectiveDate: string;
  insuranceAmount: number;
  position: string;
  createdAt: string;
}

export default function InsuranceManagement() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [records, setRecords] = useState<InsuranceRecord[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'全部' | '待人資確認' | '人資已審核' | '已刪除'>('全部');
  const [filterType, setFilterType] = useState<'全部' | '加保' | '退保'>('全部');
  
  const [formData, setFormData] = useState({
    employeeId: '',
    type: '加保' as '加保' | '退保',
    effectiveDate: '',
    insuranceAmount: 0,
    position: '',
  });

  useEffect(() => {
    const currentUser = JSON.parse(localStorage.getItem('user') || 'null');
    if (!currentUser) { setLocation('/login'); return; }
    if (currentUser.role !== 'admin') { setLocation('/dashboard'); return; }
    
    setUser(currentUser);
    const emps = JSON.parse(localStorage.getItem('employees') || '[]');
    setEmployees(emps);
    const recs = JSON.parse(localStorage.getItem('insurance_records') || '[]');
    setRecords(recs);
  }, [setLocation]);

  const handleAddRecord = () => {
    if (!formData.employeeId || !formData.effectiveDate) {
      toast.error('請填寫必填項目');
      return;
    }

    const emp = employees.find(e => e.id === formData.employeeId);
    if (!emp) {
      toast.error('員工不存在');
      return;
    }

    const newRecord: InsuranceRecord = {
      id: editingId || `ins_${Date.now()}`,
      employeeId: formData.employeeId,
      employeeName: emp.name,
      type: formData.type,
      status: '待人資確認',
      effectiveDate: formData.effectiveDate,
      insuranceAmount: formData.insuranceAmount,
      position: formData.position || emp.position,
      createdAt: new Date().toISOString(),
    };

    let updated = records;
    if (editingId) {
      updated = records.map(r => r.id === editingId ? newRecord : r);
    } else {
      updated = [...records, newRecord];
    }

    setRecords(updated);
    localStorage.setItem('insurance_records', JSON.stringify(updated));
    toast.success(editingId ? '更新成功' : '新增成功');
    setShowForm(false);
    setEditingId(null);
    setFormData({
      employeeId: '',
      type: '加保',
      effectiveDate: '',
      insuranceAmount: 0,
      position: '',
    });
  };

  const handleEditRecord = (record: InsuranceRecord) => {
    setFormData({
      employeeId: record.employeeId,
      type: record.type,
      effectiveDate: record.effectiveDate,
      insuranceAmount: record.insuranceAmount,
      position: record.position,
    });
    setEditingId(record.id);
    setShowForm(true);
  };

  const handleDeleteRecord = (id: string) => {
    if (confirm('確定要刪除此記錄嗎？')) {
      const updated = records.map(r => r.id === id ? { ...r, status: '已刪除' as const } : r);
      setRecords(updated);
      localStorage.setItem('insurance_records', JSON.stringify(updated));
      toast.success('已刪除');
    }
  };

  const handleApprove = (id: string) => {
    const updated = records.map(r => r.id === id ? { ...r, status: '人資已審核' as const } : r);
    setRecords(updated);
    localStorage.setItem('insurance_records', JSON.stringify(updated));
    toast.success('已審核');
  };

  const filteredRecords = records.filter(r => {
    if (filterStatus !== '全部' && r.status !== filterStatus) return false;
    if (filterType !== '全部' && r.type !== filterType) return false;
    return r.status !== '已刪除';
  });

  if (!user || user.role !== 'admin') return null;

  return (
    <SystemLayout activeMenu="insurance" activeSubMenu="/insurance">
      <div className="max-w-6xl mx-auto p-4">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">加退保管理</h1>
          
          {/* 篩選條件 */}
          <div className="bg-white rounded-lg shadow p-4 mb-4">
            <div className="flex gap-4 flex-wrap">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">狀態</label>
                <select 
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="全部">全部</option>
                  <option value="待人資確認">待人資確認</option>
                  <option value="人資已審核">人資已審核</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">類型</label>
                <select 
                  value={filterType}
                  onChange={e => setFilterType(e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="全部">全部</option>
                  <option value="加保">加保</option>
                  <option value="退保">退保</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => {
                    setShowForm(true);
                    setEditingId(null);
                    setFormData({
                      employeeId: '',
                      type: '加保',
                      effectiveDate: '',
                      insuranceAmount: 0,
                      position: '',
                    });
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700"
                >
                  + 新增記錄
                </button>
              </div>
            </div>
          </div>

          {/* 表單 */}
          {showForm && (
            <div className="bg-white rounded-lg shadow p-4 mb-4">
              <h2 className="text-lg font-bold mb-4">{editingId ? '編輯' : '新增'}加退保記錄</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">員工</label>
                  <select 
                    value={formData.employeeId}
                    onChange={e => setFormData({...formData, employeeId: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="">請選擇</option>
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>{e.id} - {e.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">類型</label>
                  <select 
                    value={formData.type}
                    onChange={e => setFormData({...formData, type: e.target.value as any})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="加保">加保</option>
                    <option value="退保">退保</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">生效日期</label>
                  <input 
                    type="date"
                    value={formData.effectiveDate}
                    onChange={e => setFormData({...formData, effectiveDate: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">投保金額</label>
                  <input 
                    type="number"
                    value={formData.insuranceAmount}
                    onChange={e => setFormData({...formData, insuranceAmount: parseFloat(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">職位</label>
                  <input 
                    type="text"
                    value={formData.position}
                    onChange={e => setFormData({...formData, position: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  onClick={handleAddRecord}
                  className="px-4 py-2 bg-green-600 text-white rounded-md text-sm hover:bg-green-700"
                >
                  保存
                </button>
                <button
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md text-sm hover:bg-gray-400"
                >
                  取消
                </button>
              </div>
            </div>
          )}

          {/* 記錄列表 */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 border-b">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">員工編號</th>
                  <th className="px-4 py-2 text-left font-medium">姓名</th>
                  <th className="px-4 py-2 text-left font-medium">類型</th>
                  <th className="px-4 py-2 text-left font-medium">生效日期</th>
                  <th className="px-4 py-2 text-left font-medium">投保金額</th>
                  <th className="px-4 py-2 text-left font-medium">狀態</th>
                  <th className="px-4 py-2 text-left font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-4 text-center text-gray-500">
                      無記錄
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map(record => (
                    <tr key={record.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2">{record.employeeId}</td>
                      <td className="px-4 py-2">{record.employeeName}</td>
                      <td className="px-4 py-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          record.type === '加保' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {record.type}
                        </span>
                      </td>
                      <td className="px-4 py-2">{record.effectiveDate}</td>
                      <td className="px-4 py-2">${record.insuranceAmount.toLocaleString()}</td>
                      <td className="px-4 py-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          record.status === '待人資確認' ? 'bg-yellow-100 text-yellow-800' :
                          record.status === '人資已審核' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {record.status}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditRecord(record)}
                            className="text-blue-600 hover:text-blue-800 text-xs"
                          >
                            編輯
                          </button>
                          {record.status === '待人資確認' && (
                            <button
                              onClick={() => handleApprove(record.id)}
                              className="text-green-600 hover:text-green-800 text-xs"
                            >
                              審核
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteRecord(record.id)}
                            className="text-red-600 hover:text-red-800 text-xs"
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
        </div>
      </div>
    </SystemLayout>
  );
}
