/**
 * 衝突解決和版本控制系統
 * 用於處理多裝置同時修改同一資源的情況
 */

export interface VersionedEntity {
  id: string;
  version: number;
  timestamp: number;
  data: any;
  deviceId: string;
  userId: string;
}

export interface ConflictResolution {
  winner: VersionedEntity;
  loser: VersionedEntity;
  strategy: 'last-write-wins' | 'version-based' | 'custom';
  reason: string;
}

/**
 * 衝突解決策略
 */
export class ConflictResolver {
  /**
   * 最後寫入獲勝策略 - 基於時間戳
   */
  static lastWriteWins(local: VersionedEntity, remote: VersionedEntity): ConflictResolution {
    const winner = local.timestamp > remote.timestamp ? local : remote;
    const loser = local.timestamp > remote.timestamp ? remote : local;

    return {
      winner,
      loser,
      strategy: 'last-write-wins',
      reason: `時間戳較新的版本獲勝 (${winner.timestamp} > ${loser.timestamp})`,
    };
  }

  /**
   * 版本號優先策略
   */
  static versionBased(local: VersionedEntity, remote: VersionedEntity): ConflictResolution {
    // 版本號更高的優先
    if (local.version !== remote.version) {
      const winner = local.version > remote.version ? local : remote;
      const loser = local.version > remote.version ? remote : local;

      return {
        winner,
        loser,
        strategy: 'version-based',
        reason: `版本號較高的版本獲勝 (v${winner.version} > v${loser.version})`,
      };
    }

    // 版本號相同則使用時間戳
    return this.lastWriteWins(local, remote);
  }

  /**
   * 三向合併策略 - 合併不衝突的欄位
   */
  static threeWayMerge(
    base: any,
    local: VersionedEntity,
    remote: VersionedEntity
  ): { merged: any; conflicts: string[] } {
    const conflicts: string[] = [];
    const merged = { ...base };

    // 檢查每個欄位是否有衝突
    const allKeys = new Set([
      ...Object.keys(local.data),
      ...Object.keys(remote.data),
      ...Object.keys(base),
    ]);

    allKeys.forEach(key => {
      const baseValue = base[key];
      const localValue = local.data[key];
      const remoteValue = remote.data[key];

      // 本地和遠端都修改了同一欄位
      if (localValue !== baseValue && remoteValue !== baseValue && localValue !== remoteValue) {
        conflicts.push(key);
        // 衝突時使用版本號較高的值
        merged[key] = local.version > remote.version ? localValue : remoteValue;
      } else if (localValue !== baseValue) {
        // 只有本地修改
        merged[key] = localValue;
      } else if (remoteValue !== baseValue) {
        // 只有遠端修改
        merged[key] = remoteValue;
      }
    });

    return { merged, conflicts };
  }

  /**
   * 操作轉換 (OT) - 簡化版本
   * 用於排班、假別等操作序列的合併
   */
  static operationalTransform(
    localOps: any[],
    remoteOps: any[]
  ): { transformedLocal: any[]; transformedRemote: any[] } {
    // 簡化實現：按時間戳排序操作
    const allOps = [
      ...localOps.map(op => ({ ...op, source: 'local' })),
      ...remoteOps.map(op => ({ ...op, source: 'remote' })),
    ].sort((a, b) => a.timestamp - b.timestamp);

    const transformedLocal: any[] = [];
    const transformedRemote: any[] = [];

    allOps.forEach(op => {
      if (op.source === 'local') {
        transformedLocal.push(op);
      } else {
        transformedRemote.push(op);
      }
    });

    return { transformedLocal, transformedRemote };
  }

  /**
   * 檢測衝突
   */
  static detectConflict(local: VersionedEntity, remote: VersionedEntity): boolean {
    // 不同的版本號且都修改了相同的資源
    if (local.version !== remote.version) {
      return true;
    }

    // 相同版本號但時間戳不同
    if (local.timestamp !== remote.timestamp) {
      return true;
    }

    // 相同版本號和時間戳但資料不同
    return JSON.stringify(local.data) !== JSON.stringify(remote.data);
  }

  /**
   * 生成衝突報告
   */
  static generateConflictReport(
    local: VersionedEntity,
    remote: VersionedEntity,
    resolution: ConflictResolution
  ): string {
    return `
衝突檢測報告
============
資源 ID: ${local.id}
本地版本: v${local.version} (時間戳: ${new Date(local.timestamp).toISOString()})
遠端版本: v${remote.version} (時間戳: ${new Date(remote.timestamp).toISOString()})

解決策略: ${resolution.strategy}
原因: ${resolution.reason}

獲勝版本: v${resolution.winner.version} (來自: ${resolution.winner.deviceId})
本地資料: ${JSON.stringify(local.data, null, 2)}
遠端資料: ${JSON.stringify(remote.data, null, 2)}
合併結果: ${JSON.stringify(resolution.winner.data, null, 2)}
    `.trim();
  }
}

/**
 * 版本控制管理器
 */
export class VersionControl {
  private versions: Map<string, VersionedEntity[]> = new Map();
  private currentVersions: Map<string, VersionedEntity> = new Map();

  /**
   * 記錄版本
   */
  recordVersion(entity: VersionedEntity): void {
    const key = entity.id;

    if (!this.versions.has(key)) {
      this.versions.set(key, []);
    }

    this.versions.get(key)!.push(entity);
    this.currentVersions.set(key, entity);
  }

  /**
   * 獲取當前版本
   */
  getCurrentVersion(id: string): VersionedEntity | undefined {
    return this.currentVersions.get(id);
  }

  /**
   * 獲取版本歷史
   */
  getVersionHistory(id: string): VersionedEntity[] {
    return this.versions.get(id) || [];
  }

  /**
   * 回滾到指定版本
   */
  rollback(id: string, version: number): VersionedEntity | undefined {
    const history = this.getVersionHistory(id);
    const target = history.find(v => v.version === version);

    if (target) {
      this.currentVersions.set(id, target);
    }

    return target;
  }

  /**
   * 獲取版本差異
   */
  getDiff(id: string, version1: number, version2: number): any {
    const history = this.getVersionHistory(id);
    const v1 = history.find(v => v.version === version1);
    const v2 = history.find(v => v.version === version2);

    if (!v1 || !v2) {
      return null;
    }

    const diff: any = {
      from: v1.version,
      to: v2.version,
      changes: {},
    };

    const allKeys = new Set([...Object.keys(v1.data), ...Object.keys(v2.data)]);

    allKeys.forEach(key => {
      if (v1.data[key] !== v2.data[key]) {
        diff.changes[key] = {
          before: v1.data[key],
          after: v2.data[key],
        };
      }
    });

    return diff;
  }

  /**
   * 清理舊版本
   */
  cleanup(id: string, keepVersions: number = 10): void {
    const history = this.getVersionHistory(id);

    if (history.length > keepVersions) {
      const toRemove = history.length - keepVersions;
      const remaining = history.slice(toRemove);
      this.versions.set(id, remaining);
    }
  }
}

export const versionControl = new VersionControl();
