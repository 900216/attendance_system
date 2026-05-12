import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import { format } from 'date-fns';
import { zhTW } from 'date-fns/locale';

export default function AnnouncementManagement() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    type: '一般公告' as const,
    priority: '中' as const,
    publishedAt: new Date().toISOString().split('T')[0],
    expiresAt: '',
    storeId: '',
  });

  const { data: announcements = [], refetch } = trpc.announcement.list.useQuery({
    storeId: undefined,
  });

  const createMutation = trpc.announcement.create.useMutation({
    onSuccess: () => {
      refetch();
      resetForm();
      setIsOpen(false);
    },
  });

  const updateMutation = trpc.announcement.update.useMutation({
    onSuccess: () => {
      refetch();
      resetForm();
      setIsOpen(false);
    },
  });

  const deleteMutation = trpc.announcement.delete.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      type: '一般公告',
      priority: '中',
      publishedAt: new Date().toISOString().split('T')[0],
      expiresAt: '',
      storeId: '',
    });
    setEditingId(null);
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.content) {
      alert('請填寫標題和內容');
      return;
    }

    if (editingId) {
      await updateMutation.mutateAsync({
        id: editingId,
        ...formData,
      });
    } else {
      await createMutation.mutateAsync({
        ...formData,
      });
    }
  };

  const handleEdit = (announcement: any) => {
    setEditingId(announcement.id);
    setFormData({
      title: announcement.title,
      content: announcement.content,
      type: announcement.type,
      priority: announcement.priority || '中',
      publishedAt: announcement.publishedAt,
      expiresAt: announcement.expiresAt || '',
      storeId: announcement.storeId || '',
    });
    setIsOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('確定要刪除此公告嗎？')) {
      deleteMutation.mutate({ id });
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="p-6">
        <p className="text-red-600">您沒有權限訪問此頁面</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">公告管理</h1>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => resetForm()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              新增公告
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingId ? '編輯公告' : '新增公告'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">標題</label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="公告標題"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">內容</label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="公告內容"
                  rows={5}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">類型</label>
                  <Select
                    value={formData.type}
                    onValueChange={(value: any) => setFormData({ ...formData, type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="緊急公告">緊急公告</SelectItem>
                      <SelectItem value="一般公告">一般公告</SelectItem>
                      <SelectItem value="維護通知">維護通知</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">分店</label>
                  <Input
                    value={formData.storeId}
                    onChange={(e) => setFormData({ ...formData, storeId: e.target.value })}
                    placeholder="留空表示全店通知"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">上架日期</label>
                  <Input
                    type="date"
                    value={formData.publishedAt}
                    onChange={(e) => setFormData({ ...formData, publishedAt: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">下架日期（可選）</label>
                  <Input
                    type="date"
                    value={formData.expiresAt}
                    onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsOpen(false);
                    resetForm();
                  }}
                >
                  取消
                </Button>
                <Button
                  onClick={handleSubmit}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {editingId ? '更新' : '新增'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {announcements.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-gray-500">暫無公告</p>
            </CardContent>
          </Card>
        ) : (
          announcements.map((announcement: any) => (
            <Card key={announcement.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <CardTitle>{announcement.title}</CardTitle>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        announcement.type === '緊急公告' ? 'bg-red-100 text-red-700' :
                        announcement.type === '維護通知' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {announcement.type}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      上架：{format(new Date(announcement.publishedAt), 'yyyy-MM-dd', { locale: zhTW })}
                      {announcement.expiresAt && ` | 下架：${format(new Date(announcement.expiresAt), 'yyyy-MM-dd', { locale: zhTW })}`}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      發布者：{announcement.createdBy} | 發布時間：{format(new Date(announcement.createdAt), 'yyyy-MM-dd HH:mm', { locale: zhTW })}
                      {announcement.updatedAt && announcement.updatedAt !== announcement.createdAt && ` | 編輯時間：${format(new Date(announcement.updatedAt), 'yyyy-MM-dd HH:mm', { locale: zhTW })}`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(announcement)}
                    >
                      編輯
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(announcement.id)}
                      disabled={deleteMutation.isPending}
                    >
                      刪除
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap">{announcement.content}</p>
                {announcement.storeId && (
                  <p className="text-xs text-gray-500 mt-2">分店：{announcement.storeId}</p>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
