import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { zhTW } from 'date-fns/locale';
import { toast } from 'sonner';

export interface VersionRecord {
  id: string;
  version: number;
  timestamp: number;
  data: any;
  deviceId: string;
  userId: string;
}

export interface VersionHistoryProps {
  resourceId: string;
  history: VersionRecord[];
  onRollback?: (version: number) => void;
  isLoading?: boolean;
}

/**
 * 版本歷史 UI 組件
 * 顯示資源的版本歷史和回滾功能
 */
export function VersionHistory({
  resourceId,
  history,
  onRollback,
  isLoading = false,
}: VersionHistoryProps) {
  const [selectedVersion, setSelectedVersion] = useState<VersionRecord | null>(null);
  const [isRollingBack, setIsRollingBack] = useState(false);

  const handleRollback = async (version: number) => {
    setIsRollingBack(true);
    try {
      const response = await fetch('/api/sync/rollback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'current-user',
          resourceId,
          targetVersion: version,
        }),
        credentials: 'include',
      });

      if (!response.ok) {
        const error = await response.json();
        toast.error(`回滾失敗: ${error.error}`);
        return;
      }

      const data = await response.json();
      toast.success(`已成功回滾到版本 ${version}`);
      
      if (onRollback) {
        onRollback(version);
      }
    } catch (error) {
      console.error('[VersionHistory] Rollback error:', error);
      toast.error('回滾失敗，請重試');
    } finally {
      setIsRollingBack(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          版本歷史
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>版本歷史 - {resourceId}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              加載中...
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              暫無版本歷史
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((record, index) => (
                <Card
                  key={record.version}
                  className={`cursor-pointer transition-all ${
                    selectedVersion?.version === record.version
                      ? 'ring-2 ring-primary'
                      : 'hover:shadow-md'
                  }`}
                  onClick={() => setSelectedVersion(record)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">
                        版本 {record.version}
                        {index === 0 && (
                          <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                            當前版本
                          </span>
                        )}
                      </CardTitle>
                      <div className="text-xs text-muted-foreground">
                        {format(new Date(record.timestamp), 'PPpp', { locale: zhTW })}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      用戶: {record.userId} | 設備: {record.deviceId}
                    </div>
                  </CardHeader>

                  {selectedVersion?.version === record.version && (
                    <CardContent className="space-y-3">
                      <div>
                        <h4 className="text-sm font-semibold mb-2">數據內容</h4>
                        <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-48">
                          {JSON.stringify(record.data, null, 2)}
                        </pre>
                      </div>

                      {index > 0 && (
                        <Button
                          onClick={() => handleRollback(record.version)}
                          variant="destructive"
                          size="sm"
                          className="w-full"
                          disabled={isRollingBack}
                        >
                          {isRollingBack ? '回滾中...' : '回滾到此版本'}
                        </Button>
                      )}
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default VersionHistory;
