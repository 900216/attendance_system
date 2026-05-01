import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Trash2, Edit2, Plus } from 'lucide-react';

export default function LocalAccountManagement() {
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    accountNumber: '',
    password: '',
    role: 'user' as const,
    storeId: '',
  });

  // 查詢本地帳號列表
  const { data: accounts = [], isLoading, refetch } = trpc.localAuth.listAccounts.useQuery();

  // 創建本地帳號
  const createMutation = trpc.localAuth.createAccount.useMutation({
    onSuccess: () => {
      toast.success('帳號創建成功');
      setFormData({ accountNumber: '', password: '', role: 'user', storeId: '' });
      setEditingId(null);
      setIsOpen(false);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || '創建失敗');
    },
  });

  // 編輯本地帳號
  const updateMutation = trpc.localAuth.updateAccount.useMutation({
    onSuccess: () => {
      toast.success('帳號更新成功');
      setFormData({ accountNumber: '', password: '', role: 'user', storeId: '' });
      setEditingId(null);
      setIsOpen(false);
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || '更新失敗');
    },
  });

  // 刪除本地帳號
  const deleteMutation = trpc.localAuth.deleteAccount.useMutation({
    onSuccess: () => {
      toast.success('帳號刪除成功');
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || '刪除失敗');
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.accountNumber) {
      toast.error('請填寫帳號');
      return;
    }
    if (editingId) {
      // 編輯模式
      if (!formData.password) {
        toast.error('請填寫新密碼');
        return;
      }
      await updateMutation.mutateAsync({
        id: editingId,
        accountNumber: formData.accountNumber,
        password: formData.password,
        role: formData.role,
        storeId: formData.storeId,
      });
    } else {
      // 創建模式
      if (!formData.password) {
        toast.error('請填寫密碼');
        return;
      }
      await createMutation.mutateAsync(formData);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('確認刪除此帳號？')) {
      await deleteMutation.mutateAsync({ id });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">本地帳號管理</h1>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus size={16} />
              新增帳號
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? '編輯帳號' : '新增帳號'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">帳號</label>
                <Input
                  value={formData.accountNumber}
                  onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                  placeholder="員工編號"
                />
              </div>
              <div>
                <label className="text-sm font-medium">密碼</label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="輸入密碼"
                />
              </div>
              <div>
                <label className="text-sm font-medium">角色</label>
                <Select value={formData.role} onValueChange={(value: any) => setFormData({ ...formData, role: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">員工</SelectItem>
                    <SelectItem value="admin">管理員</SelectItem>
                    <SelectItem value="store_manager">分店經理</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">分店</label>
                <Input
                  value={formData.storeId}
                  onChange={(e) => setFormData({ ...formData, storeId: e.target.value })}
                  placeholder="分店 ID"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                  取消
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? '提交中...' : '提交'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-8">載入中...</div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>帳號列表</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-4">帳號</th>
                    <th className="text-left py-2 px-4">角色</th>
                    <th className="text-left py-2 px-4">分店</th>
                    <th className="text-left py-2 px-4">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account: any) => (
                    <tr key={account.id} className="border-b hover:bg-muted/50">
                      <td className="py-2 px-4">{account.accountNumber}</td>
                      <td className="py-2 px-4">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                          {account.role === 'admin' ? '管理員' : account.role === 'store_manager' ? '分店經理' : '員工'}
                        </span>
                      </td>
                      <td className="py-2 px-4">{account.storeId || '-'}</td>
                      <td className="py-2 px-4">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingId(account.id);
                              setFormData({
                                accountNumber: account.accountNumber,
                                password: '',
                                role: account.role,
                                storeId: account.storeId || '',
                              });
                              setIsOpen(true);
                            }}
                          >
                            <Edit2 size={14} />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete(account.id)}
                            disabled={deleteMutation.isPending}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {accounts.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  暫無帳號
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
