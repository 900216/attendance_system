import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Trash2, Edit2, Plus } from 'lucide-react';

export default function StoreManagement() {
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    zoneId: '',
    address: '',
    phone: '',
  });

  // 查詢分店列表
  const { data: stores = [], isLoading, refetch } = trpc.stores.list.useQuery();

  // 創建分店
  const createMutation = trpc.stores.create.useMutation({
    onSuccess: () => {
      toast.success('分店創建成功');
      setFormData({ id: '', name: '', zoneId: '', address: '', phone: '' });
      setEditingId(null);
      setIsOpen(false);
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || '創建失敗');
    },
  });

  // 編輯分店
  const updateMutation = trpc.stores.update.useMutation({
    onSuccess: () => {
      toast.success('分店更新成功');
      setFormData({ id: '', name: '', zoneId: '', address: '', phone: '' });
      setEditingId(null);
      setIsOpen(false);
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || '更新失敗');
    },
  });

  // 刪除分店
  const deleteMutation = trpc.stores.delete.useMutation({
    onSuccess: () => {
      toast.success('分店刪除成功');
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.message || '刪除失敗');
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.id || !formData.name || !formData.zoneId) {
      toast.error('請填寫分店 ID、名稱和區域');
      return;
    }

    if (editingId) {
      // 編輯模式
      await updateMutation.mutateAsync({
        id: editingId,
        name: formData.name,
        zoneId: formData.zoneId,
        address: formData.address,
        phone: formData.phone,
      });
    } else {
      // 創建模式
      await createMutation.mutateAsync(formData);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('確認刪除此分店？')) {
      await deleteMutation.mutateAsync({ id });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">分店管理</h1>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus size={16} />
              新增分店
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? '編輯分店' : '新增分店'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">分店 ID</label>
                <Input
                  value={formData.id}
                  onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                  placeholder="例如：store001"
                  disabled={!!editingId}
                />
              </div>
              <div>
                <label className="text-sm font-medium">分店名稱</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="分店名稱"
                />
              </div>
              <div>
                <label className="text-sm font-medium">區域</label>
                <Input
                  value={formData.zoneId}
                  onChange={(e) => setFormData({ ...formData, zoneId: e.target.value })}
                  placeholder="區域 ID"
                />
              </div>
              <div>
                <label className="text-sm font-medium">地址</label>
                <Input
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="地址"
                />
              </div>
              <div>
                <label className="text-sm font-medium">電話</label>
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="電話號碼"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                  取消
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {createMutation.isPending || updateMutation.isPending ? '提交中...' : '提交'}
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
            <CardTitle>分店列表</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-4">分店 ID</th>
                    <th className="text-left py-2 px-4">分店名稱</th>
                    <th className="text-left py-2 px-4">區域</th>
                    <th className="text-left py-2 px-4">地址</th>
                    <th className="text-left py-2 px-4">電話</th>
                    <th className="text-left py-2 px-4">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {stores.map((store: any) => (
                    <tr key={store.id} className="border-b hover:bg-muted/50">
                      <td className="py-2 px-4">{store.id}</td>
                      <td className="py-2 px-4">{store.name}</td>
                      <td className="py-2 px-4">{store.zoneId}</td>
                      <td className="py-2 px-4">{store.address || '-'}</td>
                      <td className="py-2 px-4">{store.phone || '-'}</td>
                      <td className="py-2 px-4">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingId(store.id);
                              setFormData({
                                id: store.id,
                                name: store.name,
                                zoneId: store.zoneId,
                                address: store.address || '',
                                phone: store.phone || '',
                              });
                              setIsOpen(true);
                            }}
                          >
                            <Edit2 size={14} />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete(store.id)}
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
              {stores.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  暫無分店
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
