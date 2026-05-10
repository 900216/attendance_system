/**
 * 系統設置頁面 - 含 ZONE 及門市管理
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import {
  getZones, saveZones, getStores, saveStores,
  type Zone, type Store,
  LABOR_LAW_2026,
  getHolidaysForYear,
  type Holiday,
} from '@/lib/holidays';

type SettingsTab = 'zone' | 'store' | 'labor' | 'salary' | 'holiday' | 'data' | 'system';

export default function Settings() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<SettingsTab>('zone');
  const [zones, setZones] = useState<Zone[]>([]);
  const [stores, setStoresState] = useState<Store[]>([]);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [editingStore, setEditingStore] = useState<Store | null>(null);
  const [showAddZone, setShowAddZone] = useState(false);
  const [showAddStore, setShowAddStore] = useState(false);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneManager, setNewZoneManager] = useState('');
  const [newStore, setNewStore] = useState<Partial<Store>>({ code: '', name: '', zoneId: '', district: '', address: '', phone: '', manager: '' });
  const [minHourlyWage, setMinHourlyWage] = useState(LABOR_LAW_2026.minHourlyWage);
  const [minMonthlyWage, setMinMonthlyWage] = useState(LABOR_LAW_2026.minMonthlyWage);
  const [editingSalary, setEditingSalary] = useState(false);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) { setLocation('/login'); return; }
    setUser(currentUser);
    setZones(getZones());
    setStoresState(getStores());
    setHolidays(getHolidaysForYear(selectedYear));
    const saved = localStorage.getItem('salary_settings');
    if (saved) {
      const settings = JSON.parse(saved);
      setMinHourlyWage(settings.minHourlyWage || LABOR_LAW_2026.minHourlyWage);
      setMinMonthlyWage(settings.minMonthlyWage || LABOR_LAW_2026.minMonthlyWage);
    }
  }, [setLocation, selectedYear]);

  const handleSaveSalarySettings = () => {
    const settings = { minHourlyWage, minMonthlyWage };
    localStorage.setItem('salary_settings', JSON.stringify(settings));
    setEditingSalary(false);
    toast.success('薪資設定已保存');
  };

  // ZONE 管理
  const handleAddZone = () => {
    if (!newZoneName.trim()) { toast.error('請輸入 ZONE 名稱'); return; }
    const newZ: Zone = { id: `z${Date.now()}`, name: newZoneName.trim(), manager: newZoneManager.trim() || undefined };
    const updated = [...zones, newZ];
    setZones(updated);
    saveZones(updated);
    setNewZoneName('');
    setNewZoneManager('');
    setShowAddZone(false);
    toast.success('ZONE 已新增');
  };

  const handleDeleteZone = (id: string) => {
    const hasStores = stores.filter(s => s.zoneId === id).length;
    if (hasStores > 0) { toast.error('此 ZONE 下尚有門市，請先移除門市'); return; }
    if (!confirm('確定要刪除此 ZONE？')) return;
    const updated = zones.filter(z => z.id !== id);
    setZones(updated);
    saveZones(updated);
    toast.success('ZONE 已刪除');
  };

  const handleSaveZone = (zone: Zone) => {
    const updated = zones.map(z => z.id === zone.id ? zone : z);
    setZones(updated);
    saveZones(updated);
    setEditingZone(null);
    toast.success('ZONE 已更新');
  };

  // 門市管理
  const handleAddStore = () => {
    if (!newStore.code?.trim() || !newStore.name?.trim() || !newStore.zoneId) {
      toast.error('請填寫店號、店名及所屬 ZONE');
      return;
    }
    const s: Store = {
      id: `s${Date.now()}`,
      code: newStore.code!.trim(),
      name: newStore.name!.trim(),
      zoneId: newStore.zoneId!,
      district: newStore.district?.trim() || '',
      address: newStore.address?.trim() || '',
      phone: newStore.phone?.trim() || '',
      manager: newStore.manager?.trim() || '',
    };
    const updated = [...stores, s];
    setStoresState(updated);
    saveStores(updated);
    setNewStore({ code: '', name: '', zoneId: zones[0]?.id || '', district: '', address: '', phone: '', manager: '' });
    setShowAddStore(false);
    toast.success('門市已新增');
  };

  const handleDeleteStore = (id: string) => {
    if (!confirm('確定要刪除此門市？')) return;
    const updated = stores.filter(s => s.id !== id);
    setStoresState(updated);
    saveStores(updated);
    toast.success('門市已刪除');
  };

  const handleSaveStore = (store: Store) => {
    const updated = stores.map(s => s.id === store.id ? store : s);
    setStoresState(updated);
    saveStores(updated);
    setEditingStore(null);
    toast.success('門市已更新');
  };

  // 數據管理
  const handleExportData = () => {
    const data = {
      exportDate: new Date().toISOString(),
      employees: JSON.parse(localStorage.getItem('employees') || '[]'),
      schedules: JSON.parse(localStorage.getItem('schedules') || '[]'),
      attendance: JSON.parse(localStorage.getItem('attendance') || '[]'),
      zones: JSON.parse(localStorage.getItem('zones') || '[]'),
      stores: JSON.parse(localStorage.getItem('stores') || '[]'),
      leaves: JSON.parse(localStorage.getItem('leaves') || '[]'),
      insurance: JSON.parse(localStorage.getItem('insurance_records') || '[]'),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `考勤系統備份_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    toast.success('數據已導出');
  };

  const handleImportData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event: any) => {
        try {
          const data = JSON.parse(event.target.result);
          const keys = ['employees', 'schedules', 'attendance', 'zones', 'stores', 'leaves', 'insurance_records'];
          keys.forEach(k => { if (data[k]) localStorage.setItem(k, JSON.stringify(data[k])); });
          toast.success('數據已導入');
          window.location.reload();
        } catch { toast.error('導入失敗，請檢查文件格式'); }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleClearData = () => {
    if (confirm('確定要清除所有數據嗎？此操作無法撤銷。')) {
      ['employees', 'schedules', 'attendance', 'zones', 'stores', 'leaves', 'insurance_records', 'compDays'].forEach(k => localStorage.removeItem(k));
      toast.success('所有數據已清除');
      window.location.reload();
    }
  };

  if (!user) return null;

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'zone', label: 'ZONE 管理' },
    { id: 'store', label: '門市管理' },
    { id: 'labor', label: '勞基法參數' },
    { id: 'salary', label: '薪資設定' },
    { id: 'holiday', label: '國定假日' },
    { id: 'data', label: '數據管理' },
    { id: 'system', label: '系統資訊' },
  ];

  return (
    <SystemLayout activeMenu="system" activeSubMenu="/settings">
      <div className="max-w-5xl mx-auto">
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm">
          <span className="text-sm font-bold">系統設置</span>
        </div>

        {/* Tab 選擇 */}
        <div className="bg-[#e8e8e8] border border-[#999] border-t-0 px-2 py-1 flex gap-1">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 text-xs rounded-t-sm border border-b-0 ${activeTab === t.id ? 'bg-white text-[#4a6fa5] font-bold border-[#999]' : 'bg-[#d0d0d0] text-[#555] border-[#bbb] hover:bg-[#ddd]'}`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="bg-white border border-[#999] border-t-0 p-4 min-h-[400px]">
          {/* ZONE 管理 */}
          {activeTab === 'zone' && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-[#333]">ZONE（營業區域）管理</h3>
                <button onClick={() => setShowAddZone(true)} className="px-3 py-1 text-xs bg-[#4a6fa5] text-white rounded-sm hover:bg-[#3a5f95]">+ 新增 ZONE</button>
              </div>

              {showAddZone && (
                <div className="bg-[#f0f8ff] border border-[#99ccff] rounded-sm p-3 mb-3">
                  <h4 className="text-xs font-bold text-[#333] mb-2">新增 ZONE</h4>
                  <div className="grid grid-cols-2 gap-3 mb-2">
                    <div>
                      <label className="block text-[10px] text-[#666] mb-1">ZONE 名稱 *</label>
                      <input type="text" value={newZoneName} onChange={e => setNewZoneName(e.target.value)} placeholder="如：北一區營業部副總經理" className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 text-[#333]" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#666] mb-1">負責人</label>
                      <input type="text" value={newZoneManager} onChange={e => setNewZoneManager(e.target.value)} placeholder="選填" className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 text-[#333]" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleAddZone} className="px-3 py-1 text-xs bg-[#4a6fa5] text-white rounded-sm hover:bg-[#3a5f95]">確定</button>
                    <button onClick={() => setShowAddZone(false)} className="px-3 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]">取消</button>
                  </div>
                </div>
              )}

              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#f0f0f0] border-b border-[#ccc]">
                    <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd] w-12">#</th>
                    <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">ZONE 名稱</th>
                    <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">負責人</th>
                    <th className="px-3 py-2 text-center text-[#333] font-semibold border-r border-[#ddd]">門市數</th>
                    <th className="px-3 py-2 text-center text-[#333] font-semibold w-32">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {zones.map((z, idx) => {
                    const storeCount = stores.filter(s => s.zoneId === z.id).length;
                    const isEditing = editingZone?.id === z.id;
                    return (
                      <tr key={z.id} className={`border-b border-[#e0e0e0] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}>
                        <td className="px-3 py-2 text-[#666] border-r border-[#e0e0e0]">{idx + 1}</td>
                        <td className="px-3 py-2 border-r border-[#e0e0e0]">
                          {isEditing ? <input type="text" value={editingZone!.name} onChange={e => setEditingZone({ ...editingZone!, name: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-2 py-0.5" /> : <span className="text-[#333] font-medium">{z.name}</span>}
                        </td>
                        <td className="px-3 py-2 border-r border-[#e0e0e0]">
                          {isEditing ? <input type="text" value={editingZone!.manager || ''} onChange={e => setEditingZone({ ...editingZone!, manager: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-2 py-0.5" /> : <span className="text-[#666]">{z.manager || '-'}</span>}
                        </td>
                        <td className="px-3 py-2 text-center border-r border-[#e0e0e0] text-[#333]">{storeCount}</td>
                        <td className="px-3 py-2 text-center">
                          {isEditing ? (
                            <div className="flex gap-1 justify-center">
                              <button onClick={() => handleSaveZone(editingZone!)} className="px-2 py-0.5 text-[10px] bg-[#28a745] text-white rounded-sm">保存</button>
                              <button onClick={() => setEditingZone(null)} className="px-2 py-0.5 text-[10px] bg-[#6c757d] text-white rounded-sm">取消</button>
                            </div>
                          ) : (
                            <div className="flex gap-1 justify-center">
                              <button onClick={() => setEditingZone({ ...z })} className="px-2 py-0.5 text-[10px] bg-[#ffc107] text-[#333] rounded-sm">編輯</button>
                              <button onClick={() => handleDeleteZone(z.id)} className="px-2 py-0.5 text-[10px] bg-[#dc3545] text-white rounded-sm">刪除</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {zones.length === 0 && <tr><td colSpan={5} className="px-3 py-4 text-center text-[#999]">尚無 ZONE 資料</td></tr>}
                </tbody>
              </table>
            </div>
          )}

          {/* 門市管理 */}
          {activeTab === 'store' && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-[#333]">門市管理</h3>
                <button onClick={() => { setShowAddStore(true); setNewStore({ ...newStore, zoneId: zones[0]?.id || '' }); }} className="px-3 py-1 text-xs bg-[#4a6fa5] text-white rounded-sm hover:bg-[#3a5f95]">+ 新增門市</button>
              </div>

              {showAddStore && (
                <div className="bg-[#f0f8ff] border border-[#99ccff] rounded-sm p-3 mb-3">
                  <h4 className="text-xs font-bold text-[#333] mb-2">新增門市</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-2">
                    <div>
                      <label className="block text-[10px] text-[#666] mb-1">店號 *</label>
                      <input type="text" value={newStore.code || ''} onChange={e => setNewStore({ ...newStore, code: e.target.value })} placeholder="如：201520" className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 text-[#333]" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#666] mb-1">店名 *</label>
                      <input type="text" value={newStore.name || ''} onChange={e => setNewStore({ ...newStore, name: e.target.value })} placeholder="如：龜山門市" className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 text-[#333]" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#666] mb-1">所屬 ZONE *</label>
                      <select value={newStore.zoneId || ''} onChange={e => setNewStore({ ...newStore, zoneId: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 text-[#333]">
                        {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#666] mb-1">區域</label>
                      <input type="text" value={newStore.district || ''} onChange={e => setNewStore({ ...newStore, district: e.target.value })} placeholder="如：大安區" className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 text-[#333]" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[10px] text-[#666] mb-1">地址</label>
                      <input type="text" value={newStore.address || ''} onChange={e => setNewStore({ ...newStore, address: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 text-[#333]" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#666] mb-1">電話</label>
                      <input type="text" value={newStore.phone || ''} onChange={e => setNewStore({ ...newStore, phone: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 text-[#333]" />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#666] mb-1">店經理</label>
                      <input type="text" value={newStore.manager || ''} onChange={e => setNewStore({ ...newStore, manager: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 text-[#333]" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleAddStore} className="px-3 py-1 text-xs bg-[#4a6fa5] text-white rounded-sm hover:bg-[#3a5f95]">確定</button>
                    <button onClick={() => setShowAddStore(false)} className="px-3 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]">取消</button>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#f0f0f0] border-b border-[#ccc]">
                      <th className="px-2 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">店號</th>
                      <th className="px-2 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">店名</th>
                      <th className="px-2 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">ZONE</th>
                      <th className="px-2 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">區域</th>
                      <th className="px-2 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">電話</th>
                      <th className="px-2 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">店經理</th>
                      <th className="px-2 py-2 text-center text-[#333] font-semibold w-28">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stores.map((s, idx) => {
                      const isEditing = editingStore?.id === s.id;
                      const zoneName = zones.find(z => z.id === s.zoneId)?.name || '-';
                      return (
                        <tr key={s.id} className={`border-b border-[#e0e0e0] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}>
                          <td className="px-2 py-2 border-r border-[#e0e0e0]">
                            {isEditing ? <input type="text" value={editingStore!.code} onChange={e => setEditingStore({ ...editingStore!, code: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-1 py-0.5" /> : <span className="font-mono text-[#333]">{s.code}</span>}
                          </td>
                          <td className="px-2 py-2 border-r border-[#e0e0e0]">
                            {isEditing ? <input type="text" value={editingStore!.name} onChange={e => setEditingStore({ ...editingStore!, name: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-1 py-0.5" /> : <span className="text-[#333] font-medium">{s.name}</span>}
                          </td>
                          <td className="px-2 py-2 border-r border-[#e0e0e0]">
                            {isEditing ? (
                              <select value={editingStore!.zoneId} onChange={e => setEditingStore({ ...editingStore!, zoneId: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-1 py-0.5">
                                {zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                              </select>
                            ) : <span className="text-[#666]">{zoneName}</span>}
                          </td>
                          <td className="px-2 py-2 border-r border-[#e0e0e0]">
                            {isEditing ? <input type="text" value={editingStore!.district || ''} onChange={e => setEditingStore({ ...editingStore!, district: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-1 py-0.5" /> : <span className="text-[#666]">{s.district || '-'}</span>}
                          </td>
                          <td className="px-2 py-2 border-r border-[#e0e0e0]">
                            {isEditing ? <input type="text" value={editingStore!.phone || ''} onChange={e => setEditingStore({ ...editingStore!, phone: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-1 py-0.5" /> : <span className="text-[#666]">{s.phone || '-'}</span>}
                          </td>
                          <td className="px-2 py-2 border-r border-[#e0e0e0]">
                            {isEditing ? <input type="text" value={editingStore!.manager || ''} onChange={e => setEditingStore({ ...editingStore!, manager: e.target.value })} className="w-full text-xs border border-[#999] rounded-sm px-1 py-0.5" /> : <span className="text-[#666]">{s.manager || '-'}</span>}
                          </td>
                          <td className="px-2 py-2 text-center">
                            {isEditing ? (
                              <div className="flex gap-1 justify-center">
                                <button onClick={() => handleSaveStore(editingStore!)} className="px-2 py-0.5 text-[10px] bg-[#28a745] text-white rounded-sm">保存</button>
                                <button onClick={() => setEditingStore(null)} className="px-2 py-0.5 text-[10px] bg-[#6c757d] text-white rounded-sm">取消</button>
                              </div>
                            ) : (
                              <div className="flex gap-1 justify-center">
                                <button onClick={() => setEditingStore({ ...s })} className="px-2 py-0.5 text-[10px] bg-[#ffc107] text-[#333] rounded-sm">編輯</button>
                                <button onClick={() => handleDeleteStore(s.id)} className="px-2 py-0.5 text-[10px] bg-[#dc3545] text-white rounded-sm">刪除</button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {stores.length === 0 && <tr><td colSpan={7} className="px-3 py-4 text-center text-[#999]">尚無門市資料</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 國定假日 */}
          {activeTab === 'holiday' && (
            <div>
              <h3 className="text-xs font-bold text-[#333] mb-3">2026年度國定假日一覽表</h3>
              <div className="bg-[#e8f4fd] border border-[#b8daff] rounded-sm p-3 mb-4 text-[11px] text-[#004085]">
                依據行政院人事行政總處公告之國定假日。系統將自動計算補假日期。
              </div>
              <div className="mb-4">
                <label className="block text-xs font-bold text-[#333] mb-2">選擇年度</label>
                <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="px-3 py-2 text-xs border border-[#999] rounded-sm text-[#333]">
                  {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map(y => <option key={y} value={y}>{y}年</option>)}
                </select>
              </div>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#f0f0f0] border-b border-[#ccc]">
                    <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd] w-12">#</th>
                    <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">日期</th>
                    <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">假日名稱</th>
                    <th className="px-3 py-2 text-center text-[#333] font-semibold border-r border-[#ddd]">類型</th>
                    <th className="px-3 py-2 text-center text-[#333] font-semibold">星期</th>
                  </tr>
                </thead>
                <tbody>
                  {holidays.map((h, idx) => {
                    const date = new Date(h.date);
                    const dayOfWeek = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()];
                    const isNational = h.type === 'national';
                    return (
                      <tr key={h.date} className={`border-b border-[#e0e0e0] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}>
                        <td className="px-3 py-2 text-[#666] border-r border-[#e0e0e0]">{idx + 1}</td>
                        <td className="px-3 py-2 text-[#333] font-medium border-r border-[#e0e0e0]">{h.date}</td>
                        <td className="px-3 py-2 text-[#333] border-r border-[#e0e0e0]">{h.name}</td>
                        <td className={`px-3 py-2 text-center font-bold border-r border-[#e0e0e0] ${isNational ? 'text-[#d32f2f]' : 'text-[#f57c00]'}`}>
                          {isNational ? '國定假日' : '補班日'}
                        </td>
                        <td className="px-3 py-2 text-center text-[#666]">週{dayOfWeek}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="mt-4 text-[11px] text-[#666]">
                <p className="mb-2"><strong>說明：</strong></p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>國定假日遇週六提前至週五補假，遇週日順延至週一補假</li>
                  <li>農曆假期（春節、端午、中秋）依農曆日期計算</li>
                  <li>清明節與兒童節同日時合併計算</li>
                </ul>
              </div>
            </div>
          )}

          {/* 薪資設定 */}
          {activeTab === 'salary' && (
            <div>
              <h3 className="text-xs font-bold text-[#333] mb-3">薪資設定</h3>
              <div className="bg-[#e8f4fd] border border-[#b8daff] rounded-sm p-3 mb-4 text-[11px] text-[#004085]">
                設定基本時薪和基本月薪，系統將在薪資計算時使用這些數值。
              </div>
              {editingSalary ? (
                <div className="bg-[#f0f8ff] border border-[#99ccff] rounded-sm p-4 mb-4">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-bold text-[#333] mb-2">基本時薪 (NT$)</label>
                      <input type="number" value={minHourlyWage} onChange={e => setMinHourlyWage(Number(e.target.value))} className="w-full text-sm border border-[#999] rounded-sm px-3 py-2 text-[#333]" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#333] mb-2">基本月薪 (NT$)</label>
                      <input type="number" value={minMonthlyWage} onChange={e => setMinMonthlyWage(Number(e.target.value))} className="w-full text-sm border border-[#999] rounded-sm px-3 py-2 text-[#333]" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleSaveSalarySettings} className="px-4 py-2 text-xs bg-[#28a745] text-white rounded-sm hover:bg-[#218838] font-bold">保存</button>
                    <button onClick={() => setEditingSalary(false)} className="px-4 py-2 text-xs bg-[#6c757d] text-white rounded-sm hover:bg-[#5a6268]">取消</button>
                  </div>
                </div>
              ) : (
                <div>
                  <table className="w-full text-xs border-collapse mb-4">
                    <thead>
                      <tr className="bg-[#f0f0f0] border-b border-[#ccc]">
                        <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">項目</th>
                        <th className="px-3 py-2 text-center text-[#333] font-semibold">數值</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="bg-white border-b border-[#e0e0e0]">
                        <td className="px-3 py-2 text-[#333] font-medium border-r border-[#e0e0e0]">基本時薪</td>
                        <td className="px-3 py-2 text-center font-bold text-[#4a6fa5]">NT$ {minHourlyWage.toLocaleString()}</td>
                      </tr>
                      <tr className="bg-[#f8f8f8] border-b border-[#e0e0e0]">
                        <td className="px-3 py-2 text-[#333] font-medium border-r border-[#e0e0e0]">基本月薪</td>
                        <td className="px-3 py-2 text-center font-bold text-[#4a6fa5]">NT$ {minMonthlyWage.toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>
                  <button onClick={() => setEditingSalary(true)} className="px-4 py-2 text-xs bg-[#ffc107] text-[#333] rounded-sm hover:bg-[#ffb300] font-bold">編輯</button>
                </div>
              )}
            </div>
          )}

          {/* 勞基法參數 */}
          {activeTab === 'labor' && (
            <div>
              <h3 className="text-xs font-bold text-[#333] mb-3">勞動基準法相關參數（2026年度）</h3>
              <div className="bg-[#e8f4fd] border border-[#b8daff] rounded-sm p-3 mb-4 text-[11px] text-[#004085]">
                以下參數依據《勞動基準法》及相關法規設定，系統將自動依此計算加班費、休假及排班規則。
              </div>
              <table className="w-full text-xs border-collapse mb-4">
                <thead>
                  <tr className="bg-[#f0f0f0] border-b border-[#ccc]">
                    <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">項目</th>
                    <th className="px-3 py-2 text-center text-[#333] font-semibold border-r border-[#ddd]">數值</th>
                    <th className="px-3 py-2 text-left text-[#333] font-semibold">說明</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: '每日正常工時上限', value: `${LABOR_LAW_2026.regularHoursPerDay} 小時`, desc: '勞基法第30條' },
                    { label: '每週正常工時上限', value: `${LABOR_LAW_2026.regularHoursPerWeek} 小時`, desc: '勞基法第30條' },
                    { label: '平日加班前2小時倍率', value: `x ${LABOR_LAW_2026.overtimeLimit2}`, desc: '勞基法第24條第1項第1款' },
                    { label: '平日加班後2小時倍率', value: `x ${LABOR_LAW_2026.overtimeLimit4}`, desc: '勞基法第24條第1項第2款' },
                    { label: '休息日加班前2小時倍率', value: `x ${LABOR_LAW_2026.restDayOvertimeFirst2}`, desc: '勞基法第24條第2項' },
                    { label: '休息日加班2小時後倍率', value: `x ${LABOR_LAW_2026.restDayOvertimeAfter2}`, desc: '勞基法第24條第2項' },
                    { label: '國定假日加班前8小時', value: `x ${LABOR_LAW_2026.holidayOvertimeFirst8}（加倍）`, desc: '勞基法第39條' },
                    { label: '國定假日加班8小時後', value: `x ${LABOR_LAW_2026.holidayOvertimeAfter8}`, desc: '勞基法第39條+第24條' },
                    { label: '超時轉代休門檻', value: `${LABOR_LAW_2026.compDayThreshold} 小時`, desc: '超過8小時可選擇轉代休' },
                    { label: '每週例假日', value: `至少 ${LABOR_LAW_2026.weeklyRestDay} 日`, desc: '勞基法第36條' },
                    { label: '每週休息日', value: `至少 ${LABOR_LAW_2026.weeklyFlexRestDay} 日`, desc: '勞基法第36條' },
                    { label: '基本時薪', value: `NT$ ${LABOR_LAW_2026.minHourlyWage}`, desc: '2026年度（預估）' },
                    { label: '基本月薪', value: `NT$ ${LABOR_LAW_2026.minMonthlyWage.toLocaleString()}`, desc: '2026年度（預估）' },
                  ].map((row, idx) => (
                    <tr key={idx} className={`border-b border-[#e0e0e0] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}>
                      <td className="px-3 py-2 text-[#333] font-medium border-r border-[#e0e0e0]">{row.label}</td>
                      <td className="px-3 py-2 text-center font-bold text-[#4a6fa5] border-r border-[#e0e0e0]">{row.value}</td>
                      <td className="px-3 py-2 text-[#666]">{row.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="text-[10px] text-[#666]">
                <p>※ 以上倍率為加班費計算之工資倍數，非加成倍數。</p>
                <p>※ 基本工資數據為預估值，實際以勞動部公告為準。</p>
              </div>
            </div>
          )}

          {/* 數據管理 */}
          {activeTab === 'data' && (
            <div>
              <h3 className="text-xs font-bold text-[#333] mb-3">數據管理</h3>
              <div className="bg-[#e8f4fd] border border-[#b8daff] rounded-sm p-3 mb-3 text-[11px] text-[#004085]">
                本系統所有數據存儲在您的設備本地（LocalStorage），不會上傳到任何服務器。建議定期備份重要數據。
              </div>
              <div className="grid grid-cols-3 md:grid-cols-5 gap-3 mb-4">
                {[
                  { label: '員工資料', key: 'employees' },
                  { label: '排班記錄', key: 'schedules' },
                  { label: '出勤記錄', key: 'attendance' },
                  { label: 'ZONE', key: 'zones' },
                  { label: '門市', key: 'stores' },
                ].map(item => (
                  <div key={item.key} className="border border-[#ccc] rounded-sm p-3 bg-[#f8f8f8] text-center">
                    <p className="text-[10px] text-[#666]">{item.label}</p>
                    <p className="text-lg font-bold text-[#333]">{JSON.parse(localStorage.getItem(item.key) || '[]').length}</p>
                    <p className="text-[10px] text-[#999]">筆</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 flex-wrap mb-4">
                <button onClick={handleExportData} className="px-4 py-1.5 text-xs bg-[#4a6fa5] text-white border border-[#3a5f95] rounded-sm hover:bg-[#3a5f95] font-medium">導出全部數據</button>
                <button onClick={handleImportData} className="px-4 py-1.5 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333] font-medium">導入數據</button>
              </div>
              <div className="bg-[#fff5f5] border border-[#dc3545] rounded-sm p-3">
                <h4 className="text-xs font-bold text-[#721c24] mb-2">危險操作</h4>
                <p className="text-[11px] text-[#721c24] mb-2">此操作將永久刪除所有數據。此操作無法撤銷，請確保已備份。</p>
                <button onClick={handleClearData} className="px-4 py-1.5 text-xs bg-[#dc3545] text-white border border-[#c82333] rounded-sm hover:bg-[#c82333] font-medium">清除所有數據</button>
              </div>
            </div>
          )}

          {/* 系統資訊 */}
          {activeTab === 'system' && (
            <div>
              <h3 className="text-xs font-bold text-[#333] mb-3">系統資訊</h3>
              <table className="w-full text-xs border-collapse">
                <tbody>
                  {[
                    { label: '系統名稱', value: '考勤管理系統 (Rostering System)' },
                    { label: '版本', value: '2.0.0 單機離線版' },
                    { label: '數據存儲', value: '本地 LocalStorage' },
                    { label: '勞基法版本', value: '2026年度適用' },
                    { label: '國定假日資料', value: '依行政院人事行政總處公告（2024-2030年）' },
                    { label: '登入帳號', value: user.id },
                    { label: '登入姓名', value: user.name },
                  ].map((row, idx) => (
                    <tr key={idx} className={`border-b border-[#e0e0e0] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}>
                      <td className="px-3 py-2 text-[#333] font-medium w-40">{row.label}</td>
                      <td className="px-3 py-2 text-[#666]">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </SystemLayout>
  );
}
