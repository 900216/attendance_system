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
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(); d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState('所有狀態');

  const [addForm, setAddForm] = useState({
    storeId: '', storeName: '', lastName: '', firstName: '', birthDate: '', idNumber: '',
    education: '高中', educationOrg: '', position: '時薪制人員', isNightShift: false,
    joinDate: new Date().toISOString().split('T')[0],
    laborInsurance: 11100, healthInsurance: 23800, retirementInsurance: 11100,
    noHealthInsurance: false,
    doc_idCopy: false, doc_ptNoIns: false, doc_ptNoInsDoc: false, doc_covid: false,
    doc_bank: false, doc_health: false, doc_work: false, doc_insTransfer: false,
  });

  const [removeForm, setRemoveForm] = useState({
    employeeId: '', employeeName: '', reason: '離職', lastDate: new Date().toISOString().split('T')[0]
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
    if (r.date < startDate || r.date > endDate) return false;
    return true;
  });

  const handleAddInsurance = () => {
    if (!addForm.lastName || !addForm.firstName) { toast.error('請填寫姓名'); return; }
    if (!addForm.idNumber) { toast.error('請填寫身分證字號'); return; }
    const newRecord: InsuranceRecord = {
      id: Date.now().toString(),
      employeeId: addForm.storeId || String(Math.floor(10000000 + Math.random() * 90000000)),
      employeeName: addForm.lastName + addForm.firstName,
      type: '加保', date: new Date().toISOString().split('T')[0], status: '待人資確認',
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
      joinDate: new Date().toISOString().split('T')[0],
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
      date: new Date().toISOString().split('T')[0], status: '待人資確認',
      zone: zone === '全部' ? '北區' : zone, area: area === '全部' ? '大安區' : area,
      store: store === '全部' ? '總部' : store, position: '',
    };
    saveRecords([...records, newRecord]);
    toast.success('退保資料已提交');
    setViewMode('query');
    setRemoveForm({ employeeId: '', employeeName: '', reason: '離職', lastDate: new Date().toISOString().split('T')[0] });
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
            <button onClick={() => setViewMode('query')} className={`px-3 py-1 text-[11px] rounded-sm border ${viewMode === 'query' ? 'bg-white text-[#4a6fa5] font-bold' : 'bg-transparent text-white border-white/50 hover:bg-white/20'}`}>加退保查詢</button>
            <button onClick={() => setViewMode('addInsurance')} className={`px-3 py-1 text-[11px] rounded-sm border ${viewMode === 'addInsurance' ? 'bg-white text-[#4a6fa5] font-bold' : 'bg-transparent text-white border-white/50 hover:bg-white/20'}`}>加保作業</button>
            <button onClick={() => setViewMode('removeInsurance')} className={`px-3 py-1 text-[11px] rounded-sm border ${viewMode === 'removeInsurance' ? 'bg-white text-[#4a6fa5] font-bold' : 'bg-transparent text-white border-white/50 hover:bg-white/20'}`}>退保作業</button>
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
                  <select value={zone} onChange={(e) => setZone(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333] flex-1">
                    <option>全部</option><option>北一區營業部副總經理</option><option>北區</option><option>中區</option><option>南區</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[#333] font-medium w-20 shrink-0">業　種：</label>
                  <select value={area} onChange={(e) => setArea(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333] flex-1">
                    <option>全部</option><option>大安區</option><option>信義區</option><option>中山區</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[#333] font-medium w-20 shrink-0">門　市：</label>
                  <select value={store} onChange={(e) => setStore(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333] flex-1">
                    <option>全部</option><option>台北旗艦店</option><option>新北門市</option><option>台中門市</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[#333] font-medium w-20 shrink-0">狀　態：</label>
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333] flex-1">
                    <option>所有狀態</option><option>待人資確認</option><option>人資已審核</option><option>已刪除</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-2 mb-3">
                <label className="text-xs text-[#333] font-medium w-20 shrink-0">到/離職日區間：</label>
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 text-[#333]" />
                <span className="text-xs text-[#333]">~</span>
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="text-xs border border-[#999] rounded-sm px-2 py-1 text-[#333]" />
                <button onClick={loadRecords} className="px-3 py-1 text-xs bg-[#4a6fa5] text-white rounded-sm hover:bg-[#3a5f95] ml-2">查詢</button>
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
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">作業</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">姓名</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">到/離職日</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">狀態</th>
                    <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-center">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.length === 0 ? (
                    <tr><td colSpan={8} className="border border-[#ccc] px-4 py-6 text-center text-[#999]">暫無查詢結果</td></tr>
                  ) : (
                    filteredRecords.map((r, idx) => (
                      <tr key={r.id} className={`hover:bg-[#e8f0ff] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}>
                        <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.zone}</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.area || '-'}</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.store}</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.type === '加保' ? '人員加保(加)' : '人員退保(退)'}</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.employeeName}</td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">{r.date}</td>
                        <td className="border border-[#ccc] px-3 py-1.5">
                          <span className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${getStatusColor(r.status)}`}>{r.status}</span>
                        </td>
                        <td className="border border-[#ccc] px-3 py-1.5 text-center">
                          {r.status === '待人資確認' && (
                            <div className="flex gap-1 justify-center">
                              <button className="text-[10px] bg-[#4a6fa5] text-white px-2 py-0.5 rounded-sm hover:bg-[#3a5f95]">編輯</button>
                              <button onClick={() => handleDeleteRecord(r.id)} className="text-[10px] bg-[#dc3545] text-white px-2 py-0.5 rounded-sm hover:bg-[#c82333]">刪除</button>
                            </div>
                          )}
                          {r.status === '人資已審核' && <span className="text-[10px] text-[#999]">唯讀</span>}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2 text-[10px] text-[#666]">
              查詢結果：共 {filteredRecords.length} 筆記錄
            </div>
          </>
        )}

        {/* ===== 加保模式 ===== */}
        {viewMode === 'addInsurance' && (
          <div className="bg-white border border-[#999] border-t-0 p-4">
            {/* 繳交文件 */}
            <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d8d8d8] px-3 py-2 mb-3 border border-[#ccc]">
              <h3 className="text-xs font-bold text-[#333]">人員加保 - 繳交文件</h3>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 mb-4 text-[11px]">
              <div className="flex items-center gap-2">
                <span className="text-[#333] w-48">*任職同意書（正反面）</span>
                <label className="flex items-center gap-1"><input type="checkbox" checked={addForm.doc_idCopy} onChange={(e) => setAddForm({...addForm, doc_idCopy: e.target.checked})} className="accent-[#4a6fa5]" /><span>繳交</span></label>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#333]">PT不加健保申請書+員工投保單位聲明</span>
                <label className="flex items-center gap-1"><input type="checkbox" checked={addForm.doc_ptNoIns} onChange={(e) => setAddForm({...addForm, doc_ptNoIns: e.target.checked})} className="accent-[#4a6fa5]" /><span>繳交（可傳真/電傳）</span></label>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#333] w-48">*證照影本正本（身分證正反面影印本）</span>
                <label className="flex items-center gap-1"><input type="checkbox" checked={addForm.doc_health} onChange={(e) => setAddForm({...addForm, doc_health: e.target.checked})} className="accent-[#4a6fa5]" /><span>繳交</span></label>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#333]">PT不加健保申請書+低收入戶證明</span>
                <label className="flex items-center gap-1"><input type="checkbox" checked={addForm.doc_ptNoInsDoc} onChange={(e) => setAddForm({...addForm, doc_ptNoInsDoc: e.target.checked})} className="accent-[#4a6fa5]" /><span>繳交（可傳真/電傳）</span></label>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#333] w-48">*收到「COVID-19新冠肺炎」健康聲明</span>
                <label className="flex items-center gap-1"><input type="checkbox" checked={addForm.doc_covid} onChange={(e) => setAddForm({...addForm, doc_covid: e.target.checked})} className="accent-[#4a6fa5]" /><span>繳交</span></label>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#333]">繳交（保險證明正本+轉出單）</span>
                <label className="flex items-center gap-1"><input type="checkbox" checked={addForm.doc_insTransfer} onChange={(e) => setAddForm({...addForm, doc_insTransfer: e.target.checked})} className="accent-[#4a6fa5]" /><span>繳交</span></label>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#333] w-48">*分配配偶、直系內含扶養親屬（適用正職人員）</span>
                <label className="flex items-center gap-1"><input type="checkbox" checked={addForm.doc_bank} onChange={(e) => setAddForm({...addForm, doc_bank: e.target.checked})} className="accent-[#4a6fa5]" /><span>繳交</span></label>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#333]">*外勞：初聘為外籍勞動力之工作證（適用外籍人員）</span>
                <label className="flex items-center gap-1"><input type="checkbox" checked={addForm.doc_work} onChange={(e) => setAddForm({...addForm, doc_work: e.target.checked})} className="accent-[#4a6fa5]" /><span>繳交</span></label>
              </div>
            </div>

            {/* 個人資料 */}
            <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d8d8d8] px-3 py-2 mb-3 border border-[#ccc]">
              <h3 className="text-xs font-bold text-[#333]">個人資料</h3>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 mb-4 text-[11px]">
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">店號：</label>
                <input type="text" value={addForm.storeId} onChange={(e) => setAddForm({...addForm, storeId: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1" placeholder="如：161963" />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">店名：</label>
                <input type="text" value={addForm.storeName} onChange={(e) => setAddForm({...addForm, storeName: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1" />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">姓：</label>
                <input type="text" value={addForm.lastName} onChange={(e) => setAddForm({...addForm, lastName: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1" />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">名：</label>
                <input type="text" value={addForm.firstName} onChange={(e) => setAddForm({...addForm, firstName: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1" />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">西元生日：</label>
                <input type="date" value={addForm.birthDate} onChange={(e) => setAddForm({...addForm, birthDate: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1" />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">*身分證字號：</label>
                <input type="text" value={addForm.idNumber} onChange={(e) => setAddForm({...addForm, idNumber: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1" placeholder="A123456789" />
                <span className="text-[9px] text-[#999]">配偶為台灣人請打勾 □ 是</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">教育程度：</label>
                <select value={addForm.education} onChange={(e) => setAddForm({...addForm, education: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1">
                  <option>國中</option><option>高中</option><option>專科</option><option>大學</option><option>碩士</option><option>博士</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">教育機構：</label>
                <input type="text" value={addForm.educationOrg} onChange={(e) => setAddForm({...addForm, educationOrg: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1" placeholder="如：育達商職" />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">職位名稱：</label>
                <select value={addForm.position} onChange={(e) => setAddForm({...addForm, position: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1">
                  <option>時薪制人員</option><option>店職員</option><option>副店長</option><option>店經理</option><option>大夜主管</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">新增駕駛名冊：</label>
                <select className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1">
                  <option>請選擇</option><option>機車</option><option>汽車</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">是否為大夜人員：</label>
                <label className="flex items-center gap-1"><input type="radio" name="nightShift" checked={addForm.isNightShift} onChange={() => setAddForm({...addForm, isNightShift: true})} /> 是</label>
                <label className="flex items-center gap-1 ml-2"><input type="radio" name="nightShift" checked={!addForm.isNightShift} onChange={() => setAddForm({...addForm, isNightShift: false})} /> 否</label>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">到職日：</label>
                <input type="date" value={addForm.joinDate} onChange={(e) => setAddForm({...addForm, joinDate: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1" />
              </div>
            </div>

            {/* 投保金額 */}
            <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d8d8d8] px-3 py-2 mb-3 border border-[#ccc]">
              <h3 className="text-xs font-bold text-[#333]">投保金額</h3>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-3 text-[11px]">
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">勞保月投保額：</label>
                <input type="number" value={addForm.laborInsurance} onChange={(e) => setAddForm({...addForm, laborInsurance: Number(e.target.value)})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] w-28" />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">健保月投保額：</label>
                <input type="number" value={addForm.healthInsurance} onChange={(e) => setAddForm({...addForm, healthInsurance: Number(e.target.value)})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] w-28" />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">勞退提繳金額：</label>
                <input type="number" value={addForm.retirementInsurance} onChange={(e) => setAddForm({...addForm, retirementInsurance: Number(e.target.value)})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] w-28" />
              </div>
            </div>
            <div className="flex items-center gap-4 mb-4 text-[11px]">
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={addForm.noHealthInsurance} onChange={(e) => setAddForm({...addForm, noHealthInsurance: e.target.checked})} className="accent-[#4a6fa5]" />
                <span className="text-[#333]">符合健保不投保規定</span>
              </label>
              {addForm.noHealthInsurance && (
                <span className="text-[10px] text-[#cc0000]">※ 需附「不加入健保申請書」及相關證明文件</span>
              )}
            </div>

            <div className="flex gap-2 justify-center border-t border-[#ccc] pt-3">
              <button onClick={handleAddInsurance} className="px-6 py-2 text-xs bg-[#4a6fa5] text-white rounded-sm hover:bg-[#3a5f95] font-medium">確定</button>
              <button onClick={() => { setViewMode('query'); resetAddForm(); }} className="px-6 py-2 text-xs bg-[#999] text-white rounded-sm hover:bg-[#888]">取消</button>
            </div>
          </div>
        )}

        {/* ===== 退保模式 ===== */}
        {viewMode === 'removeInsurance' && (
          <div className="bg-white border border-[#999] border-t-0 p-4">
            <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d8d8d8] px-3 py-2 mb-3 border border-[#ccc]">
              <h3 className="text-xs font-bold text-[#333]">人員退保</h3>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 mb-4 text-[11px]">
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">員工編號：</label>
                <input type="text" value={removeForm.employeeId} onChange={(e) => setRemoveForm({...removeForm, employeeId: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1" />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">員工姓名：</label>
                <input type="text" value={removeForm.employeeName} onChange={(e) => setRemoveForm({...removeForm, employeeName: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1" />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">退保原因：</label>
                <select value={removeForm.reason} onChange={(e) => setRemoveForm({...removeForm, reason: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1">
                  <option>離職</option><option>資遣</option><option>退休</option><option>其他</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#333] font-medium w-24 shrink-0">離職日期：</label>
                <input type="date" value={removeForm.lastDate} onChange={(e) => setRemoveForm({...removeForm, lastDate: e.target.value})} className="border border-[#999] rounded-sm px-2 py-1 text-[#333] flex-1" />
              </div>
            </div>
            <div className="flex gap-2 justify-center border-t border-[#ccc] pt-3">
              <button onClick={handleRemoveInsurance} className="px-6 py-2 text-xs bg-[#dc3545] text-white rounded-sm hover:bg-[#c82333] font-medium">確定退保</button>
              <button onClick={() => setViewMode('query')} className="px-6 py-2 text-xs bg-[#999] text-white rounded-sm hover:bg-[#888]">取消</button>
            </div>
          </div>
        )}
      </div>
    </SystemLayout>
  );
}
