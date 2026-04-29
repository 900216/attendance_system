import { describe, it, expect, beforeEach } from 'vitest';
import { ConflictResolver, VersionControl, VersionedEntity } from './server/_core/conflictResolver';

describe('Business Sync Integration', () => {
  describe('Conflict Resolution', () => {
    it('should resolve schedule conflicts using last-write-wins', () => {
      const local: VersionedEntity = {
        id: 'schedule-1',
        version: 1,
        timestamp: 1000,
        data: { employeeId: 'emp1', date: '2026-05-01', hours: 8 },
        deviceId: 'device1',
        userId: 'user1',
      };

      const remote: VersionedEntity = {
        id: 'schedule-1',
        version: 1,
        timestamp: 2000,
        data: { employeeId: 'emp1', date: '2026-05-01', hours: 10 },
        deviceId: 'device2',
        userId: 'user1',
      };

      const resolution = ConflictResolver.lastWriteWins(local, remote);

      expect(resolution.winner.timestamp).toBe(2000);
      expect(resolution.winner.data.hours).toBe(10);
      expect(resolution.strategy).toBe('last-write-wins');
    });

    it('should resolve leave conflicts using version-based strategy', () => {
      const local: VersionedEntity = {
        id: 'leave-1',
        version: 2,
        timestamp: 1000,
        data: { status: '已核准', hours: 8 },
        deviceId: 'device1',
        userId: 'user1',
      };

      const remote: VersionedEntity = {
        id: 'leave-1',
        version: 1,
        timestamp: 2000,
        data: { status: '待審核', hours: 8 },
        deviceId: 'device2',
        userId: 'user1',
      };

      const resolution = ConflictResolver.versionBased(local, remote);

      expect(resolution.winner.version).toBe(2);
      expect(resolution.winner.data.status).toBe('已核准');
      expect(resolution.strategy).toBe('version-based');
    });

    it('should detect conflicts correctly', () => {
      const local: VersionedEntity = {
        id: 'insurance-1',
        version: 1,
        timestamp: 1000,
        data: { status: '待人資確認' },
        deviceId: 'device1',
        userId: 'user1',
      };

      const remote: VersionedEntity = {
        id: 'insurance-1',
        version: 1,
        timestamp: 2000,
        data: { status: '人資已審核' },
        deviceId: 'device2',
        userId: 'user1',
      };

      const hasConflict = ConflictResolver.detectConflict(local, remote);
      expect(hasConflict).toBe(true);
    });

    it('should perform three-way merge for non-conflicting changes', () => {
      const base = {
        employeeId: 'emp1',
        date: '2026-05-01',
        startTime: '09:00',
        endTime: '18:00',
        notes: '',
      };

      const local: VersionedEntity = {
        id: 'schedule-1',
        version: 2,
        timestamp: 1000,
        data: {
          ...base,
          startTime: '08:00', // 修改開始時間
        },
        deviceId: 'device1',
        userId: 'user1',
      };

      const remote: VersionedEntity = {
        id: 'schedule-1',
        version: 2,
        timestamp: 2000,
        data: {
          ...base,
          notes: '需要支援', // 修改備註
        },
        deviceId: 'device2',
        userId: 'user1',
      };

      const { merged, conflicts } = ConflictResolver.threeWayMerge(base, local, remote);

      expect(conflicts.length).toBe(0);
      expect(merged.startTime).toBe('08:00');
      expect(merged.notes).toBe('需要支援');
    });

    it('should detect conflicts in three-way merge', () => {
      const base = {
        employeeId: 'emp1',
        hours: 8,
      };

      const local: VersionedEntity = {
        id: 'schedule-1',
        version: 2,
        timestamp: 1000,
        data: {
          ...base,
          hours: 10, // 修改工時
        },
        deviceId: 'device1',
        userId: 'user1',
      };

      const remote: VersionedEntity = {
        id: 'schedule-1',
        version: 2,
        timestamp: 2000,
        data: {
          ...base,
          hours: 9, // 不同的修改
        },
        deviceId: 'device2',
        userId: 'user1',
      };

      const { merged, conflicts } = ConflictResolver.threeWayMerge(base, local, remote);

      expect(conflicts).toContain('hours');
      // 版本號相同時使用時間戳，remote 更新，所以使用 remote 的值
      expect(merged.hours).toBe(9);
    });
  });

  describe('Version Control', () => {
    let versionControl: VersionControl;

    beforeEach(() => {
      versionControl = new VersionControl();
    });

    it('should record and retrieve versions', () => {
      const entity: VersionedEntity = {
        id: 'emp-1',
        version: 1,
        timestamp: Date.now(),
        data: { name: '張三', position: '店長' },
        deviceId: 'device1',
        userId: 'user1',
      };

      versionControl.recordVersion(entity);

      const current = versionControl.getCurrentVersion('emp-1');
      expect(current).toEqual(entity);
    });

    it('should maintain version history', () => {
      const v1: VersionedEntity = {
        id: 'emp-1',
        version: 1,
        timestamp: 1000,
        data: { name: '張三' },
        deviceId: 'device1',
        userId: 'user1',
      };

      const v2: VersionedEntity = {
        id: 'emp-1',
        version: 2,
        timestamp: 2000,
        data: { name: '李四' },
        deviceId: 'device1',
        userId: 'user1',
      };

      versionControl.recordVersion(v1);
      versionControl.recordVersion(v2);

      const history = versionControl.getVersionHistory('emp-1');
      expect(history.length).toBe(2);
      expect(history[0].version).toBe(1);
      expect(history[1].version).toBe(2);
    });

    it('should rollback to previous version', () => {
      const v1: VersionedEntity = {
        id: 'emp-1',
        version: 1,
        timestamp: 1000,
        data: { name: '張三' },
        deviceId: 'device1',
        userId: 'user1',
      };

      const v2: VersionedEntity = {
        id: 'emp-1',
        version: 2,
        timestamp: 2000,
        data: { name: '李四' },
        deviceId: 'device1',
        userId: 'user1',
      };

      versionControl.recordVersion(v1);
      versionControl.recordVersion(v2);

      const rolledBack = versionControl.rollback('emp-1', 1);
      expect(rolledBack?.version).toBe(1);
      expect(rolledBack?.data.name).toBe('張三');

      const current = versionControl.getCurrentVersion('emp-1');
      expect(current?.version).toBe(1);
    });

    it('should calculate version diff', () => {
      const v1: VersionedEntity = {
        id: 'emp-1',
        version: 1,
        timestamp: 1000,
        data: { name: '張三', position: '店長', salary: 30000 },
        deviceId: 'device1',
        userId: 'user1',
      };

      const v2: VersionedEntity = {
        id: 'emp-1',
        version: 2,
        timestamp: 2000,
        data: { name: '張三', position: '副店長', salary: 35000 },
        deviceId: 'device1',
        userId: 'user1',
      };

      versionControl.recordVersion(v1);
      versionControl.recordVersion(v2);

      const diff = versionControl.getDiff('emp-1', 1, 2);

      expect(diff.changes.position.before).toBe('店長');
      expect(diff.changes.position.after).toBe('副店長');
      expect(diff.changes.salary.before).toBe(30000);
      expect(diff.changes.salary.after).toBe(35000);
      expect(diff.changes.name).toBeUndefined();
    });

    it('should cleanup old versions', () => {
      // 添加 15 個版本
      for (let i = 1; i <= 15; i++) {
        const entity: VersionedEntity = {
          id: 'emp-1',
          version: i,
          timestamp: i * 1000,
          data: { name: `版本${i}` },
          deviceId: 'device1',
          userId: 'user1',
        };
        versionControl.recordVersion(entity);
      }

      let history = versionControl.getVersionHistory('emp-1');
      expect(history.length).toBe(15);

      // 清理，只保留 10 個版本
      versionControl.cleanup('emp-1', 10);

      history = versionControl.getVersionHistory('emp-1');
      expect(history.length).toBe(10);
      expect(history[0].version).toBe(6); // 保留最新的 10 個
      expect(history[9].version).toBe(15);
    });
  });

  describe('Cross-Device Sync Scenarios', () => {
    it('should handle simultaneous schedule updates', () => {
      // 設備 1 和設備 2 同時修改同一班表
      const device1Update: VersionedEntity = {
        id: 'schedule-emp1-2026-05-01',
        version: 1,
        timestamp: Date.now(),
        data: {
          employeeId: 'emp1',
          date: '2026-05-01',
          startTime: '08:00',
          endTime: '17:00',
          hours: 9,
        },
        deviceId: 'device1',
        userId: 'admin1',
      };

      const device2Update: VersionedEntity = {
        id: 'schedule-emp1-2026-05-01',
        version: 1,
        timestamp: Date.now() + 100,
        data: {
          employeeId: 'emp1',
          date: '2026-05-01',
          startTime: '09:00',
          endTime: '18:00',
          hours: 9,
        },
        deviceId: 'device2',
        userId: 'admin1',
      };

      const resolution = ConflictResolver.versionBased(device1Update, device2Update);

      // 應該選擇時間戳更新的版本
      expect(resolution.winner.timestamp).toBeGreaterThan(device1Update.timestamp);
      expect(resolution.winner.data.startTime).toBe('09:00');
    });

    it('should handle leave approval conflicts', () => {
      const device1Approval: VersionedEntity = {
        id: 'leave-1',
        version: 2,
        timestamp: Date.now(),
        data: {
          id: 'leave-1',
          status: '已核准',
          employeeId: 'emp1',
          leaveType: '特代休',
        },
        deviceId: 'device1',
        userId: 'admin1',
      };

      const device2Rejection: VersionedEntity = {
        id: 'leave-1',
        version: 2,
        timestamp: Date.now() - 100,
        data: {
          id: 'leave-1',
          status: '已駁回',
          employeeId: 'emp1',
          leaveType: '特代休',
        },
        deviceId: 'device2',
        userId: 'admin1',
      };

      const resolution = ConflictResolver.lastWriteWins(device1Approval, device2Rejection);

      // 應該選擇時間戳更新的版本（核准）
      expect(resolution.winner.data.status).toBe('已核准');
    });

    it('should handle insurance record updates', () => {
      const base = {
        id: 'insurance-1',
        employeeId: 'emp1',
        type: '加保',
        status: '待人資確認',
        effectiveDate: '2026-05-01',
      };

      const device1Update: VersionedEntity = {
        id: 'insurance-1',
        version: 2,
        timestamp: 1000,
        data: {
          ...base,
          effectiveDate: '2026-05-15', // 修改生效日期
        },
        deviceId: 'device1',
        userId: 'admin1',
      };

      const device2Update: VersionedEntity = {
        id: 'insurance-1',
        version: 2,
        timestamp: 2000,
        data: {
          ...base,
          status: '人資已審核', // 修改狀態
        },
        deviceId: 'device2',
        userId: 'admin1',
      };

      const { merged, conflicts } = ConflictResolver.threeWayMerge(base, device1Update, device2Update);

      expect(conflicts.length).toBe(0);
      expect(merged.effectiveDate).toBe('2026-05-15');
      expect(merged.status).toBe('人資已審核');
    });
  });
});
