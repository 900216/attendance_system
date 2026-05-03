import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Cloud, Download, RefreshCw, Trash2, CheckCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

interface BackupRecord {
  id: string;
  fileName: string;
  size: number;
  createdAt: string;
  status: "success" | "failed" | "pending";
  googleDriveUrl?: string;
}

export default function BackupManagement() {
  const { user } = useAuth();
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [backupStatus, setBackupStatus] = useState<string>("");

  const backupMutation = trpc.backup.create.useMutation();
  const listQuery = trpc.backup.list.useQuery();
  const deleteQuery = trpc.backup.delete.useMutation();

  useEffect(() => {
    if (listQuery.data) {
      setBackups(listQuery.data);
    }
  }, [listQuery.data]);

  const handleBackupNow = async () => {
    setIsLoading(true);
    setBackupStatus("正在創建備份...");

    try {
      const result = await backupMutation.mutateAsync({
        description: `手動備份 - ${new Date().toLocaleString()}`,
      });

      setBackupStatus("✅ 備份成功！");
      setBackups([result, ...backups]);

      // 3 秒後清除狀態信息
      setTimeout(() => setBackupStatus(""), 3000);
    } catch (error) {
      setBackupStatus("❌ 備份失敗，請稍後重試");
      console.error("備份失敗:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteBackup = async (backupId: string) => {
    if (!confirm("確定要刪除此備份嗎？")) return;

    try {
      await deleteQuery.mutateAsync({ id: backupId });
      setBackups(backups.filter((b) => b.id !== backupId));
      setBackupStatus("✅ 備份已刪除");
      setTimeout(() => setBackupStatus(""), 3000);
    } catch (error) {
      setBackupStatus("❌ 刪除失敗");
      console.error("刪除失敗:", error);
    }
  };

  const handleDownloadBackup = (backup: BackupRecord) => {
    if (backup.googleDriveUrl) {
      window.open(backup.googleDriveUrl, "_blank");
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleString("zh-TW");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* 標題 */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">備份管理</h1>
          <p className="text-slate-600">管理您的數據備份，自動保存到 Google 雲端硬碟</p>
        </div>

        {/* 狀態信息 */}
        {backupStatus && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-blue-700">
            {backupStatus}
          </div>
        )}

        {/* 備份操作卡片 */}
        <Card className="mb-8 shadow-lg border-0">
          <CardHeader className="bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-t-lg">
            <CardTitle className="flex items-center gap-2">
              <Cloud className="w-5 h-5" />
              立即備份
            </CardTitle>
            <CardDescription className="text-blue-100">
              創建數據備份並保存到 Google 雲端硬碟
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-700 font-semibold mb-2">自動備份狀態</p>
                <p className="text-slate-600 text-sm">
                  系統每小時自動備份一次。您也可以手動創建備份。
                </p>
              </div>
              <Button
                onClick={handleBackupNow}
                disabled={isLoading || backupMutation.isPending}
                className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-6 py-2 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    備份中...
                  </>
                ) : (
                  <>
                    <Cloud className="w-4 h-4 mr-2" />
                    立即備份
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 備份歷史記錄 */}
        <Card className="shadow-lg border-0">
          <CardHeader className="bg-slate-100 border-b">
            <CardTitle className="text-xl">備份歷史記錄</CardTitle>
            <CardDescription>
              顯示最近的 {backups.length} 個備份
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {backups.length === 0 ? (
              <div className="text-center py-12">
                <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 text-lg">暫無備份記錄</p>
                <p className="text-slate-400 text-sm mt-2">
                  點擊上方「立即備份」按鈕創建第一個備份
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">
                        文件名
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">
                        大小
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">
                        創建時間
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">
                        狀態
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-700">
                        操作
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {backups.map((backup) => (
                      <tr
                        key={backup.id}
                        className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                      >
                        <td className="py-3 px-4 text-slate-700 font-medium">
                          {backup.fileName}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {formatFileSize(backup.size)}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {formatDate(backup.createdAt)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                              backup.status === "success"
                                ? "bg-green-100 text-green-700"
                                : backup.status === "failed"
                                ? "bg-red-100 text-red-700"
                                : "bg-yellow-100 text-yellow-700"
                            }`}
                          >
                            {backup.status === "success" && (
                              <CheckCircle className="w-4 h-4" />
                            )}
                            {backup.status === "success"
                              ? "成功"
                              : backup.status === "failed"
                              ? "失敗"
                              : "進行中"}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex gap-2">
                            {backup.googleDriveUrl && (
                              <Button
                                onClick={() => handleDownloadBackup(backup)}
                                variant="outline"
                                size="sm"
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                              >
                                <Download className="w-4 h-4 mr-1" />
                                下載
                              </Button>
                            )}
                            <Button
                              onClick={() => handleDeleteBackup(backup.id)}
                              variant="outline"
                              size="sm"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              刪除
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 備份說明 */}
        <Card className="mt-8 shadow-lg border-0 bg-blue-50">
          <CardHeader className="border-b border-blue-200">
            <CardTitle className="text-lg text-blue-900">備份說明</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 text-slate-700">
            <ul className="space-y-2 text-sm">
              <li className="flex gap-2">
                <span className="text-blue-600 font-bold">•</span>
                <span>系統每小時自動創建一次備份</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-600 font-bold">•</span>
                <span>所有備份永久保存在 Google 雲端硬碟中</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-600 font-bold">•</span>
                <span>您可以隨時手動創建備份</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-600 font-bold">•</span>
                <span>備份包含所有數據表（排班、請假、保險、考勤等）</span>
              </li>
              <li className="flex gap-2">
                <span className="text-blue-600 font-bold">•</span>
                <span>可以隨時下載或刪除備份</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
