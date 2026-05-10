/**
 * 加退保作業後查詢頁面 - 仿原始考勤管理系統風格
 * 功能：加退保查詢、加保表單、退保表單
 * 支持 ZONE/業種/門市/日期範圍/狀態篩選
 */
import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';

// 日期轉換工具函數
const toLocalDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface InsuranceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  type: '加保' | '退保';
  date: string;
  status: '待人資確認' | '人資已審核' | '已刪除';
  zone: string;
  area: string;
  store: string;
  position: string;
  birthDate?: string;
  idNumber?: string;
  education?: string;
  joinDate?: string;
  laborInsurance?: number;
  healthInsurance?: number;
  retirementInsurance?: number;
  isNightShift?: boolean;
  noHealthInsurance?: boolean;
}

type ViewMode = 'query' | 'addInsurance' | 'removeInsurance';

export default function InsuranceQuery() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [records, setRecords] = useState<InsuranceRecord[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('query');

  const [zone, setZone] = useState('全部');
  const [area, setArea] = useState('全部');
  const [store, setStore] = useState('全部');
  const [startDate, setStartDate] = useState<Date | undefined>(() => {
    const d = new Date(); d.setDate(1);
    return d;
  });
  const [endDate, setEndDate] = useState<Date | undefined>(new Date());
  const [statusFilter, setStatusFilter] = useState('所有狀態');

  const [addForm, setAddForm] = useState({
    storeId: '', storeName: '', lastName: '', firstName: '', birthDate: '', idNumber: '',
    education: '高中', educationOrg: '', position: '時薪制人員', isNightShift: false,
    joinDate: toLocalDateString(new Date()),
    laborInsurance: 11100, healthInsurance: 23800, retirementInsurance: 11100,
    noHealthInsurance: false,
    doc_idCopy: false, doc_ptNoIns: false, doc_ptNoInsDoc: false, doc_covid: false,
    doc_bank: false, doc_health: false, doc_work: false, doc_insTransfer: false,
  });

  const [removeForm, setRemoveForm] = useState({
    employeeId: '', employeeName: '', reason: '離職', lastDate: toLocalDateString(new Date())
  });

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) { setLocation('/login'); return; }
    setUser(currentUser);
    loadRecords();
  }, [setLocation]);

  const loadRecords = () => {
    const data = localStorage.getItem('insurance_records');
    if (data) setRecords(JSON.parse(data));
  };

  const saveRecords = (data: InsuranceRecord[]) => {
    localStorage.setItem('insurance_records', JSON.stringify(data));
    setRecords(data);
  };

  const filteredRecords = records.filter((r) => {
    if (zone !== '全部' && r.zone !== zone) return false;
    if (store !== '全部' && r.store !== store) return false;
    if (statusFilter !== '所有狀態' && r.status !== statusFilter) return false;
    const startStr = startDate ? toLocalDateString(startDate) : '';
    const endStr = endDate ? toLocalDateString(endDate) : '';
    if (startStr && endStr && (r.date < startStr || r.date > endStr)) return false;
    return true;
  });

  const handleAddInsurance = () => {
    if (!addForm.lastName || !addForm.firstName) { toast.error('請填寫姓名'); return; }
    if (!addForm.idNumber) { toast.error('請填寫身分證字號'); return; }
    const newRecord: InsuranceRecord = {
      id: Date.now().toString(),
      employeeId: addForm.storeId || String(Math.floor(10000000 + Math.random() * 90000000)),
      employeeName: addForm.lastName + addForm.firstName,
      type: '加保', date: toLocalDateString(new Date()), status: '待人資確認',
      zone: zone === '全部' ? '北區' : zone, area: area === '全部' ? '大安區' : area,
      store: addForm.storeName || '總部', position: addForm.position,
      birthDate: addForm.birthDate, idNumber: addForm.idNumber, education: addForm.education,
      joinDate: addForm.joinDate, laborInsurance: addForm.laborInsurance,
      healthInsurance: addForm.healthInsurance, retirementInsurance: addForm.retirementInsurance,
      isNightShift: addForm.isNightShift, noHealthInsurance: addForm.noHealthInsurance,
    };
    saveRecords([...records, newRecord]);
    toast.success('加保資料已提交');
    setViewMode('query');
    resetAddForm();
  };

  const resetAddForm = () => {
    setAddForm({
      storeId: '', storeName: '', lastName: '', firstName: '', birthDate: '', idNumber: '',
      education: '高中', educationOrg: '', position: '時薪制人員', isNightShift: false,
      joinDate: toLocalDateString(new Date()),
      laborInsurance: 11100, healthInsurance: 23800, retirementInsurance: 11100,
      noHealthInsurance: false,
      doc_idCopy: false, doc_ptNoIns: false, doc_ptNoInsDoc: false, doc_covid: false,
      doc_bank: false, doc_health: false, doc_work: false, doc_insTransfer: false,
    });
  };

  const handleRemoveInsurance = () => {
    if (!removeForm.employeeId) { toast.error('請填寫員工編號'); return; }
    const newRecord: InsuranceRecord = {
      id: Date.now().toString(), employeeId: removeForm.employeeId,
      employeeName: removeForm.employeeName || '未知', type: '退保',
      date: toLocalDateString(new Date()), status: '待人資確認',
      zone: zone === '全部' ? '北區' : zone, area: area === '全部' ? '大安區' : area,
      store: store === '全部' ? '總部' : store, position: '',
    };
    saveRecords([...records, newRecord]);
    toast.success('退保資料已提交');
    setViewMode('query');
    setRemoveForm({ employeeId: '', employeeName: '', reason: '離職', lastDate: toLocalDateString(new Date()) });
  };

  const handleDeleteRecord = (id: string) => {
    const updated = records.map((r) => r.id === id ? { ...r, status: '已刪除' as const } : r);
    saveRecords(updated);
    toast.success('記錄已刪除');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case '待人資確認': return 'bg-[#fff3cd] text-[#856404] border border-[#ffc107]';
      case '人資已審核': return 'bg-[#d4edda] text-[#155724] border border-[#28a745]';
      case '已刪除': return 'bg-[#f8d7da] text-[#721c24] border border-[#dc3545]';
      default: return 'bg-[#e2e3e5] text-[#383d41]';
    }
  };

  if (!user) return null;

  return (
    <SystemLayout activeMenu="attendance" activeSubMenu="/insurance-query">
      <div className="max-w-full mx-auto">
        {/* 標題區 */}
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm flex items-center justify-between">
          <span className="text-sm font-bold">
            {viewMode === 'query' ? '加、退保作業後查詢' : viewMode === 'addInsurance' ? '人員加保' : '人員退保'}
          </span>
          <div className="flex gap-2">
            <Button
              onClick={() => setViewMode('query')}
              variant={viewMode === 'query' ? 'default' : 'outline'}
              size="sm"
              className="text-[11px] h-7"
            >
              加退保查詢
            </Button>
            <Button
              onClick={() => setViewMode('addInsurance')}
              variant={viewMode === 'addInsurance' ? 'default' : 'outline'}
              size="sm"
              className="text-[11px] h-7"
            >
              加保作業
            </Button>
            <Button
              onClick={() => setViewMode('removeInsurance')}
              variant={viewMode === 'removeInsurance' ? 'default' : 'outline'}
              size="sm"
              className="text-[11px] h-7"
            >
              退保作業
            </Button>
          </div>
        </div>

        {/* ===== 查詢模式 ===== */}
        {viewMode === 'query' && (
          <>
            <div className="bg-white border border-[#999] border-t-0 p-3">
              <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d8d8d8] px-3 py-2 mb-3 border border-[#ccc]">
                <h3 className="text-xs font-bold text-[#333]">加退保查詢</h3>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[#333] font-medium w-20 shrink-0">ZONE：</label>
                  <Select value={zone} onValueChange={setZone}>
                    <SelectTrigger className="flex-1 h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="全部">全部</SelectItem>
                      <SelectItem value="北一區營業部副總經理">北一區營業部副總經理</SelectItem>
                      <SelectItem value="北區">北區</SelectItem>
                      <SelectItem value="中區">中區</SelectItem>
                      <SelectItem value="南區">南區</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[#333] font-medium w-20 shrink-0">業　種：</label>
                  <Select value={area} onValueChange={setArea}>
                    <SelectTrigger className="flex-1 h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="全部">全部</SelectItem>
                      <SelectItem value="大安區">大安區</SelectItem>
                      <SelectItem value="信義區">信義區</SelectItem>
                      <SelectItem value="中山區">中山區</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[#333] font-medium w-20 shrink-0">門　市：</label>
                  <Select value={store} onValueChange={setStore}>
                    <SelectTrigger className="flex-1 h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="全部">全部</SelectItem>
                      <SelectItem value="台北旗艦店">台北旗艦店</SelectItem>
                      <SelectItem value="新北門市">新北門市</SelectItem>
                      <SelectItem value="台中門市">台中門市</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[#333] font-medium w-20 shrink-0">狀　態：</label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="flex-1 h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="所有狀態">所有狀態</SelectItem>
                      <SelectItem value="待人資確認">待人資確認</SelectItem>
                      <SelectItem value="人資已審核">人資已審核</SelectItem>
                      <SelectItem value="已刪除">已刪除</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center gap-2 mb-3">
                <label className="text-xs text-[#333] font-medium w-20 shrink-0">到/離職日區間：</label>
                <DatePicker
                  value={startDate}
                  onChange={setStartDate}
                  placeholder="開始日期"
                />
                <span className="text-xs text-[#333]">~</span>
                <DatePicker
                  value={endDate}
                  onChange={setEndDate}
                  placeholder="結束日期"
                />
                <Button onClick={loadRecords} size="sm" className="text-xs h-7 ml-2">查詢</Button>
              </div>
            </div>

            {/* 查詢結果表格 */}
            <div className="bg-white border border-[#999] border-t-0 overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0]">
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">ZONE</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">業種</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">店號</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">員工編號</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">姓名</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">加/退保</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">日期</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">狀態</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-center">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((r) => (
                    <tr key={r.id} className="hover:bg-[#f9f9f9]">
                      <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.zone}</td>
                      <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.area}</td>
                      <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.store}</td>
                      <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.employeeId}</td>
                      <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.employeeName}</td>
                      <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.type}</td>
                      <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.date}</td>
                      <td className="border border-[#ccc] px-3 py-1.5 text-center">
                        <span className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${getStatusColor(r.status)}`}>{r.status}</span>
                      </td>
                      <td className="border border-[#ccc] px-3 py-1.5 text-center">
                        <Button
                          onClick={() => handleDeleteRecord(r.id)}
                          variant="destructive"
                          size="sm"
                          className="text-[10px] h-6 px-2"
                        >
                          刪除
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ===== 加保表單 ===== */}
        {viewMode === 'addInsurance' && (
          <div className="bg-white border border-[#999] border-t-0 p-4">
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-[10px] text-[#666] mb-1">門市 *</label>
                <Input
                  value={addForm.storeName}
                  onChange={(e) => setAddForm({...addForm, storeName: e.target.value})}
                  placeholder="請輸入門市名稱"
                  className="text-xs h-7"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">職位 *</label>
                <Select value={addForm.position} onValueChange={(val) => setAddForm({...addForm, position: val})}>
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="時薪制人員">時薪制人員</SelectItem>
                    <SelectItem value="正職員工">正職員工</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">姓氏 *</label>
                <Input
                  value={addForm.lastName}
                  onChange={(e) => setAddForm({...addForm, lastName: e.target.value})}
                  placeholder="請輸入姓氏"
                  className="text-xs h-7"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">名字 *</label>
                <Input
                  value={addForm.firstName}
                  onChange={(e) => setAddForm({...addForm, firstName: e.target.value})}
                  placeholder="請輸入名字"
                  className="text-xs h-7"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">身分證字號 *</label>
                <Input
                  value={addForm.idNumber}
                  onChange={(e) => setAddForm({...addForm, idNumber: e.target.value})}
                  placeholder="請輸入身分證字號"
                  className="text-xs h-7"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">出生日期</label>
                <DatePicker
                  value={addForm.birthDate ? new Date(addForm.birthDate) : undefined}
                  onChange={(date) => setAddForm({...addForm, birthDate: date ? toLocalDateString(date) : ''})}
                  placeholder="選擇出生日期"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">到職日期</label>
                <DatePicker
                  value={addForm.joinDate ? new Date(addForm.joinDate) : undefined}
                  onChange={(date) => setAddForm({...addForm, joinDate: date ? toLocalDateString(date) : ''})}
                  placeholder="選擇到職日期"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">學歷</label>
                <Select value={addForm.education} onValueChange={(val) => setAddForm({...addForm, education: val})}>
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="國中">國中</SelectItem>
                    <SelectItem value="高中">高中</SelectItem>
                    <SelectItem value="大專">大專</SelectItem>
                    <SelectItem value="大學">大學</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button onClick={handleAddInsurance} className="text-xs h-7">提交加保</Button>
              <Button onClick={() => setViewMode('query')} variant="outline" className="text-xs h-7">取消</Button>
            </div>
          </div>
        )}

        {/* ===== 退保表單 ===== */}
        {viewMode === 'removeInsurance' && (
          <div className="bg-white border border-[#999] border-t-0 p-4">
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-[10px] text-[#666] mb-1">員工編號 *</label>
                <Input
                  value={removeForm.employeeId}
                  onChange={(e) => setRemoveForm({...removeForm, employeeId: e.target.value})}
                  placeholder="請輸入員工編號"
                  className="text-xs h-7"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">員工姓名</label>
                <Input
                  value={removeForm.employeeName}
                  onChange={(e) => setRemoveForm({...removeForm, employeeName: e.target.value})}
                  placeholder="請輸入員工姓名"
                  className="text-xs h-7"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">退保原因</label>
                <Select value={removeForm.reason} onValueChange={(val) => setRemoveForm({...removeForm, reason: val})}>
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="離職">離職</SelectItem>
                    <SelectItem value="轉調">轉調</SelectItem>
                    <SelectItem value="其他">其他</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-[10px] text-[#666] mb-1">最後工作日期</label>
                <DatePicker
                  value={removeForm.lastDate ? new Date(removeForm.lastDate) : undefined}
                  onChange={(date) => setRemoveForm({...removeForm, lastDate: date ? toLocalDateString(date) : ''})}
                  placeholder="選擇最後工作日期"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button onClick={handleRemoveInsurance} className="text-xs h-7">提交退保</Button>
              <Button onClick={() => setViewMode('query')} variant="outline" className="text-xs h-7">取消</Button>
            </div>
          </div>
        )}
      </div>
    </SystemLayout>
  );
}
