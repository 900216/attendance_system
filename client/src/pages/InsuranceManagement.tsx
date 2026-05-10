import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import { useSyncClient } from '@/lib/syncClient';
import { useSyncReceiver } from '@/lib/useSyncReceiver';
import { useEditLock } from '@/lib/useEditLock';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { Checkbox } from '@/components/ui/checkbox';

// 日期轉換工具函數
const toLocalDateString = (date: Date | string) => {
  if (typeof date === 'string') return date;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface InsuranceRecord {
  id: string;
  employeeId: string;
  type: '加保' | '退保';
  status: '待人資確認' | '人資已審核' | '已刪除' | null;
  effectiveDate: Date | string;
  insuranceAmount?: string | number | null;
  position?: string | null;
  documents?: any;
  personalInfo?: any;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export default function InsuranceManagement() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [records, setRecords] = useState<InsuranceRecord[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [deviceId] = useState<string>(() => `device-${Math.random().toString(36).substr(2, 9)}`);
  const syncClient = useSyncClient(String(user?.id || ''), deviceId);
  const insuranceKey = 'insurance-management';
  const { lockState, acquireLock, releaseLock } = useEditLock(insuranceKey, String(user?.id || ''), deviceId);

  // 進入編輯模式時獲取鎖定
  useEffect(() => {
    if (showForm && !lockState.isLocked) {
      acquireLock();
    }
  }, [showForm, acquireLock, lockState.isLocked]);

  // 離開編輯模式時釋放鎖定
  useEffect(() => {
    return () => {
      if (showForm) {
        releaseLock();
      }
    };
  }, [showForm, releaseLock]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'全部' | '待人資確認' | '人資已審核' | '已刪除'>('全部');
  const [filterType, setFilterType] = useState<'全部' | '加保' | '退保'>('全部');
  
  const [formData, setFormData] = useState({
    employeeId: '',
    type: '加保' as '加保' | '退保',
    effectiveDate: '',
    insuranceAmount: 0,
    position: '',
    birthDate: '',
    idNumber: '',
    joinDate: '',
    documents: {
      idCopy: false,
      healthCert: false,
      bankInfo: false,
      workCert: false,
    },
    personalInfo: {
      education: '',
      address: '',
      phone: '',
    },
  });

  // 查詢加退保記錄
  const { data: insuranceList, refetch: refetchInsurance } = trpc.insurance.list.useQuery();
  const createMutation = trpc.insurance.create.useMutation();
  const updateMutation = trpc.insurance.update.useMutation();
  const deleteMutation = trpc.insurance.delete.useMutation();
  const utils = trpc.useUtils();

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation('/login');
      return;
    }
    
    if (user?.role !== 'admin') {
      setLocation('/dashboard');
      return;
    }

    // 更新記錄列表
    if (insuranceList) {
      const formatted = insuranceList.map((r: any) => ({
        ...r,
        effectiveDate: typeof r.effectiveDate === 'string' ? r.effectiveDate : new Date(r.effectiveDate).toISOString().split('T')[0],
        insuranceAmount: typeof r.insuranceAmount === 'string' ? parseFloat(r.insuranceAmount) : r.insuranceAmount,
      }));
      setRecords(formatted);
    }
  }, [isAuthenticated, user, setLocation, insuranceList]);

  const handleAddRecord = async () => {
    if (!formData.employeeId || !formData.effectiveDate) {
      toast.error('請填寫必填項目');
      return;
    }

    const emp = employees.find(e => e.id === formData.employeeId);
    if (!emp) {
      toast.error('員工不存在');
      return;
    }

    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          id: editingId,
          type: formData.type,
          effectiveDate: formData.effectiveDate,
          insuranceAmount: formData.insuranceAmount,
          position: formData.position || emp.position,
          documents: formData.documents,
          personalInfo: formData.personalInfo,
        });
        toast.success('更新成功');
      } else {
        await createMutation.mutateAsync({
          employeeId: formData.employeeId,
          type: formData.type,
          effectiveDate: formData.effectiveDate,
          insuranceAmount: formData.insuranceAmount,
          position: formData.position || emp.position,
          documents: formData.documents,
          personalInfo: formData.personalInfo,
        });
        toast.success('新增成功');
      }

      // 重新查詢記錄
      await refetchInsurance();

      setShowForm(false);
      setEditingId(null);
      resetForm();
    } catch (error) {
      toast.error('操作失敗');
      console.error(error);
    }
  };

  const resetForm = () => {
    setFormData({
      employeeId: '',
      type: '加保',
      effectiveDate: '',
      insuranceAmount: 0,
      position: '',
      birthDate: '',
      idNumber: '',
      joinDate: '',
      documents: {
        idCopy: false,
        healthCert: false,
        bankInfo: false,
        workCert: false,
      },
      personalInfo: {
        education: '',
        address: '',
        phone: '',
      },
    });
  };

  const handleEditRecord = (record: InsuranceRecord) => {
    const effectiveDateStr = typeof record.effectiveDate === 'string' 
      ? record.effectiveDate 
      : new Date(record.effectiveDate).toISOString().split('T')[0];
    const insuranceAmountNum = typeof record.insuranceAmount === 'string'
      ? parseFloat(record.insuranceAmount)
      : (record.insuranceAmount || 0);
    
    setFormData({
      employeeId: record.employeeId,
      type: record.type,
      effectiveDate: effectiveDateStr,
      insuranceAmount: insuranceAmountNum,
      position: record.position || '',
      birthDate: record.personalInfo?.birthDate || '',
      idNumber: record.personalInfo?.idNumber || '',
      joinDate: record.personalInfo?.joinDate || '',
      documents: record.documents || {
        idCopy: false,
        healthCert: false,
        bankInfo: false,
        workCert: false,
      },
      personalInfo: record.personalInfo || {
        education: '',
        address: '',
        phone: '',
      },
    });
    setEditingId(record.id);
    setShowForm(true);
  };

  const handleDeleteRecord = async (id: string) => {
    if (confirm('確定要刪除此記錄嗎？')) {
      try {
        await deleteMutation.mutateAsync({ id });
        toast.success('已刪除');
        
        // 重新查詢記錄
        await refetchInsurance();
      } catch (error) {
        toast.error('刪除失敗');
        console.error(error);
      }
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await updateMutation.mutateAsync({
        id,
        status: '人資已審核',
      });
      toast.success('已審核');
      
      // 重新查詢記錄
      await refetchInsurance();
    } catch (error) {
      toast.error('審核失敗');
      console.error(error);
    }
  };

  const filteredRecords = records.filter(r => {
    if (filterStatus !== '全部' && r.status !== filterStatus) return false;
    if (filterType !== '全部' && r.type !== filterType) return false;
    return true;
  });

  if (!user || user.role !== 'admin') return null;

  return (
    <SystemLayout activeMenu="employees" activeSubMenu="/insurance-management">
      <div className="max-w-7xl mx-auto p-4">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">加退保管理</h1>
          
          {/* 篩選條件 */}
          <div className="bg-white rounded-lg shadow p-4 mb-4">
            <div className="flex gap-4 flex-wrap">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">狀態</label>
                <Select value={filterStatus} onValueChange={(val) => setFilterStatus(val as any)}>
                  <SelectTrigger className="text-sm h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="全部">全部</SelectItem>
                    <SelectItem value="待人資確認">待人資確認</SelectItem>
                    <SelectItem value="人資已審核">人資已審核</SelectItem>
                    <SelectItem value="已刪除">已刪除</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">類型</label>
                <Select value={filterType} onValueChange={(val) => setFilterType(val as any)}>
                  <SelectTrigger className="text-sm h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="全部">全部</SelectItem>
                    <SelectItem value="加保">加保</SelectItem>
                    <SelectItem value="退保">退保</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button
                  onClick={() => {
                    setShowForm(true);
                    setEditingId(null);
                    resetForm();
                  }}
                  size="sm"
                  className="text-sm h-9"
                >
                  + 新增記錄
                </Button>
              </div>
            </div>
          </div>

          {/* 表單 */}
          {showForm && (
            <div className="bg-white rounded-lg shadow p-4 mb-4">
              <h2 className="text-lg font-bold mb-4">{editingId ? '編輯' : '新增'}加退保記錄</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">員工 *</label>
                  <Select value={formData.employeeId} onValueChange={(val) => setFormData({...formData, employeeId: val})}>
                    <SelectTrigger className="text-sm h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {employees.map(e => (
                        <SelectItem key={e.id} value={e.id}>{e.id} - {e.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">類型 *</label>
                  <Select value={formData.type} onValueChange={(val) => setFormData({...formData, type: val as any})}>
                    <SelectTrigger className="text-sm h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="加保">加保</SelectItem>
                      <SelectItem value="退保">退保</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">生效日期 *</label>
                  <DatePicker
                    value={formData.effectiveDate ? new Date(formData.effectiveDate) : undefined}
                    onChange={(date) => setFormData({...formData, effectiveDate: date ? toLocalDateString(date) : ''})}
                    placeholder="選擇生效日期"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">投保金額</label>
                  <Input 
                    type="number"
                    value={formData.insuranceAmount || ''}
                    onChange={e => setFormData({...formData, insuranceAmount: parseFloat(e.target.value) || 0})}
                    className="text-sm h-9"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">職位</label>
                  <Input 
                    type="text"
                    value={formData.position}
                    onChange={e => setFormData({...formData, position: e.target.value})}
                    className="text-sm h-9"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">出生日期</label>
                  <DatePicker
                    value={formData.birthDate ? new Date(formData.birthDate) : undefined}
                    onChange={(date) => setFormData({...formData, birthDate: date ? toLocalDateString(date) : ''})}
                    placeholder="選擇出生日期"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">身分證字號</label>
                  <Input 
                    type="text"
                    value={formData.idNumber}
                    onChange={e => setFormData({...formData, idNumber: e.target.value})}
                    className="text-sm h-9"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">到職日期</label>
                  <DatePicker
                    value={formData.joinDate ? new Date(formData.joinDate) : undefined}
                    onChange={(date) => setFormData({...formData, joinDate: date ? toLocalDateString(date) : ''})}
                    placeholder="選擇到職日期"
                  />
                </div>

                {/* 個人資料 */}
                <div className="col-span-2 border-t pt-4 mt-2">
                  <h3 className="font-medium text-gray-700 mb-3">個人資料</h3>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">學歷</label>
                  <Input 
                    type="text"
                    value={formData.personalInfo.education}
                    onChange={e => setFormData({
                      ...formData,
                      personalInfo: {...formData.personalInfo, education: e.target.value}
                    })}
                    className="text-sm h-9"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">地址</label>
                  <Input 
                    type="text"
                    value={formData.personalInfo.address}
                    onChange={e => setFormData({
                      ...formData,
                      personalInfo: {...formData.personalInfo, address: e.target.value}
                    })}
                    className="text-sm h-9"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">電話</label>
                  <Input 
                    type="text"
                    value={formData.personalInfo.phone}
                    onChange={e => setFormData({
                      ...formData,
                      personalInfo: {...formData.personalInfo, phone: e.target.value}
                    })}
                    className="text-sm h-9"
                  />
                </div>

                {/* 繳交文件 */}
                <div className="col-span-2 border-t pt-4 mt-2">
                  <h3 className="font-medium text-gray-700 mb-3">繳交文件</h3>
                </div>
                <div className="col-span-2 grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={formData.documents.idCopy}
                      onCheckedChange={(checked) => setFormData({
                        ...formData,
                        documents: {...formData.documents, idCopy: checked as boolean}
                      })}
                    />
                    <span className="text-sm">身分證影本</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={formData.documents.healthCert}
                      onCheckedChange={(checked) => setFormData({
                        ...formData,
                        documents: {...formData.documents, healthCert: checked as boolean}
                      })}
                    />
                    <span className="text-sm">健保卡影本</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={formData.documents.bankInfo}
                      onCheckedChange={(checked) => setFormData({
                        ...formData,
                        documents: {...formData.documents, bankInfo: checked as boolean}
                      })}
                    />
                    <span className="text-sm">銀行帳戶資料</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={formData.documents.workCert}
                      onCheckedChange={(checked) => setFormData({
                        ...formData,
                        documents: {...formData.documents, workCert: checked as boolean}
                      })}
                    />
                    <span className="text-sm">工作證明</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button
                  onClick={handleAddRecord}
                  disabled={createMutation.isPending || updateMutation.isPending}
                  size="sm"
                  className="text-sm h-9"
                >
                  {createMutation.isPending || updateMutation.isPending ? '処理中...' : '保存'}
                </Button>
                <Button
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    resetForm();
                  }}
                  variant="outline"
                  size="sm"
                  className="text-sm h-9"
                >
                  取消
                </Button>
              </div>
            </div>
          )}

          {/* 記錄列表 */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 border-b">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">員工編號</th>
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
                    <td colSpan={6} className="px-4 py-4 text-center text-gray-500">
                      無記錄
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map(record => (
                    <tr key={record.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2">{record.employeeId}</td>
                      <td className="px-4 py-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          record.type === '加保' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {record.type}
                        </span>
                      </td>
                      <td className="px-4 py-2">{typeof record.effectiveDate === 'string' ? record.effectiveDate : new Date(record.effectiveDate).toISOString().split('T')[0]}</td>
                      <td className="px-4 py-2">${record.insuranceAmount?.toLocaleString() || '-'}</td>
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
