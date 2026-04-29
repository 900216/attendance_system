import { describe, it, expect, beforeEach } from 'vitest';
import { ConflictResolver, VersionControl, VersionedEntity } from './server/_core/conflictResolver';

/**
 * 端到端業務整合測試
 * 模擬真實的跨裝置協作場景
 */
describe('End-to-End Business Sync Integration', () => {
  let versionControl: VersionControl;

  beforeEach(() => {
    versionControl = new VersionControl();
  });

  describe('Cross-Device Schedule Collaboration', () => {
    it('should handle simultaneous schedule edits by two admins', () => {
      // 場景：兩個管理員同時編輯同一員工的班表
      const scheduleId = 'schedule-emp1-2026-05-01';

      // 管理員 1 編輯班表（設備 1）
      const admin1Update: VersionedEntity = {
        id: scheduleId,
        version: 1,
        timestamp: 1000,
        data: {
          employeeId: 'emp1',
          date: '2026-05-01',
          startTime: '08:00',
          endTime: '17:00',
          hours: 9,
          shiftType: '正常班',
        },
        deviceId: 'device1',
        userId: 'admin1',
      };

      // 管理員 2 同時編輯班表（設備 2）
      const admin2Update: VersionedEntity = {
        id: scheduleId,
        version: 1,
        timestamp: 1100,
        data: {
          employeeId: 'emp1',
          date: '2026-05-01',
          startTime: '09:00',
          endTime: '18:00',
          hours: 9,
          shiftType: '正常班',
        },
        deviceId: 'device2',
        userId: 'admin2',
      };

      // 記錄版本
      versionControl.recordVersion(admin1Update);
      versionControl.recordVersion(admin2Update);

      // 檢測衝突
      const hasConflict = ConflictResolver.detectConflict(admin1Update, admin2Update);
      expect(hasConflict).toBe(true);

      // 解決衝突 - 應該選擇時間戳更新的版本
      const resolution = ConflictResolver.versionBased(admin1Update, admin2Update);
      expect(resolution.winner.timestamp).toBe(1100);
      expect(resolution.winner.data.startTime).toBe('09:00');

      // 驗證版本歷史
      const history = versionControl.getVersionHistory(scheduleId);
      expect(history.length).toBe(2);
    });

    it('should handle non-conflicting schedule updates', () => {
      // 場景：兩個管理員編輯不同員工的班表
      const scheduleId1 = 'schedule-emp1-2026-05-01';
      const scheduleId2 = 'schedule-emp2-2026-05-01';

      const update1: VersionedEntity = {
        id: scheduleId1,
        version: 1,
        timestamp: 1000,
        data: { employeeId: 'emp1', startTime: '08:00', endTime: '17:00' },
        deviceId: 'device1',
        userId: 'admin1',
      };

      const update2: VersionedEntity = {
        id: scheduleId2,
        version: 1,
        timestamp: 1100,
        data: { employeeId: 'emp2', startTime: '09:00', endTime: '18:00' },
        deviceId: 'device2',
        userId: 'admin1',
      };

      versionControl.recordVersion(update1);
      versionControl.recordVersion(update2);

      const history1 = versionControl.getVersionHistory(scheduleId1);
      const history2 = versionControl.getVersionHistory(scheduleId2);

      expect(history1.length).toBe(1);
      expect(history2.length).toBe(1);
      expect(history1[0].data.employeeId).toBe('emp1');
      expect(history2[0].data.employeeId).toBe('emp2');
    });
  });

  describe('Cross-Device Leave Approval Workflow', () => {
    it('should handle leave approval conflicts', () => {
      // 場景：兩個管理員同時核准/駁回同一假單
      const leaveId = 'leave-1';

      // 管理員 1 核准假單（設備 1）
      const approval: VersionedEntity = {
        id: leaveId,
        version: 2,
        timestamp: 2000,
        data: {
          id: leaveId,
          status: '已核准',
          employeeId: 'emp1',
          leaveType: '特代休',
          hours: 8,
        },
        deviceId: 'device1',
        userId: 'admin1',
      };

      // 管理員 2 駁回假單（設備 2）
      const rejection: VersionedEntity = {
        id: leaveId,
        version: 2,
        timestamp: 1900,
        data: {
          id: leaveId,
          status: '已駁回',
          employeeId: 'emp1',
          leaveType: '特代休',
          hours: 8,
        },
        deviceId: 'device2',
        userId: 'admin2',
      };

      // 檢測衝突
      const hasConflict = ConflictResolver.detectConflict(approval, rejection);
      expect(hasConflict).toBe(true);

      // 解決衝突 - 應該選擇時間戳更新的版本（核准）
      const resolution = ConflictResolver.versionBased(approval, rejection);
      expect(resolution.winner.data.status).toBe('已核准');

      // 記錄版本
      versionControl.recordVersion(resolution.winner);
      const history = versionControl.getVersionHistory(leaveId);
      expect(history[0].data.status).toBe('已核准');
    });

    it('should handle sequential leave approvals', () => {
      // 場景：多個假單依次被核准
      const leaveIds = ['leave-1', 'leave-2', 'leave-3'];

      leaveIds.forEach((id, index) => {
        const entity: VersionedEntity = {
          id,
          version: 1,
          timestamp: 1000 + index * 100,
          data: {
            id,
            status: '已核准',
            employeeId: `emp${index + 1}`,
            leaveType: '病假',
          },
          deviceId: 'device1',
          userId: 'admin1',
        };
        versionControl.recordVersion(entity);
      });

      // 驗證所有假單都被記錄
      leaveIds.forEach(id => {
        const history = versionControl.getVersionHistory(id);
        expect(history.length).toBe(1);
        expect(history[0].data.status).toBe('已核准');
      });
    });
  });

  describe('Cross-Device Insurance Record Updates', () => {
    it('should handle insurance status transitions', () => {
      // 場景：加保記錄的狀態轉換
      const insuranceId = 'insurance-1';

      // 初始狀態：待人資確認
      const initial: VersionedEntity = {
        id: insuranceId,
        version: 1,
        timestamp: 1000,
        data: {
          id: insuranceId,
          employeeId: 'emp1',
          type: '加保',
          status: '待人資確認',
          effectiveDate: '2026-05-01',
        },
        deviceId: 'device1',
        userId: 'admin1',
      };

      // 更新狀態：人資已審核
      const updated: VersionedEntity = {
        id: insuranceId,
        version: 2,
        timestamp: 2000,
        data: {
          ...initial.data,
          status: '人資已審核',
        },
        deviceId: 'device1',
        userId: 'admin1',
      };

      versionControl.recordVersion(initial);
      versionControl.recordVersion(updated);

      // 驗證版本轉換
      const history = versionControl.getVersionHistory(insuranceId);
      expect(history.length).toBe(2);
      expect(history[0].data.status).toBe('待人資確認');
      expect(history[1].data.status).toBe('人資已審核');

      // 驗證差異
      const diff = versionControl.getDiff(insuranceId, 1, 2);
      expect(diff.changes.status.before).toBe('待人資確認');
      expect(diff.changes.status.after).toBe('人資已審核');
    });

    it('should handle concurrent insurance updates', () => {
      // 場景：多個員工的加保記錄同時更新
      const updates: VersionedEntity[] = [];

      for (let i = 1; i <= 3; i++) {
        updates.push({
          id: `insurance-emp${i}`,
          version: 1,
          timestamp: 1000 + i * 100,
          data: {
            employeeId: `emp${i}`,
            type: '加保',
            status: '人資已審核',
          },
          deviceId: 'device1',
          userId: 'admin1',
        });
      }

      updates.forEach(update => versionControl.recordVersion(update));

      // 驗證所有記錄都被保存
      updates.forEach((update, index) => {
        const history = versionControl.getVersionHistory(update.id);
        expect(history.length).toBe(1);
        expect(history[0].data.employeeId).toBe(`emp${index + 1}`);
      });
    });
  });

  describe('Multi-Device Sync State Consistency', () => {
    it('should maintain consistency across multiple updates', () => {
      // 場景：模擬多裝置的連續更新
      const resourceId = 'schedule-emp1-2026-05-01';

      // 設備 1 的更新序列
      const device1Updates: VersionedEntity[] = [
        {
          id: resourceId,
          version: 1,
          timestamp: 1000,
          data: { startTime: '08:00', endTime: '17:00' },
          deviceId: 'device1',
          userId: 'admin1',
        },
        {
          id: resourceId,
          version: 2,
          timestamp: 3000,
          data: { startTime: '08:00', endTime: '18:00' },
          deviceId: 'device1',
          userId: 'admin1',
        },
      ];

      // 設備 2 的更新序列
      const device2Updates: VersionedEntity[] = [
        {
          id: resourceId,
          version: 2,
          timestamp: 2000,
          data: { startTime: '09:00', endTime: '18:00' },
          deviceId: 'device2',
          userId: 'admin2',
        },
      ];

      // 記錄所有更新
      [...device1Updates, ...device2Updates].forEach(update => {
        versionControl.recordVersion(update);
      });

      // 驗證最終狀態
      const current = versionControl.getCurrentVersion(resourceId);
      expect(current?.version).toBe(2);
      expect(current?.timestamp).toBeGreaterThanOrEqual(2000); // 應該是最新的時間戳

      // 驗證歷史記錄
      const history = versionControl.getVersionHistory(resourceId);
      expect(history.length).toBe(3);
    });

    it('should support rollback to previous version', () => {
      // 場景：需要回滾到之前的版本
      const resourceId = 'leave-1';

      const v1: VersionedEntity = {
        id: resourceId,
        version: 1,
        timestamp: 1000,
        data: { status: '待審核', hours: 8 },
        deviceId: 'device1',
        userId: 'admin1',
      };

      const v2: VersionedEntity = {
        id: resourceId,
        version: 2,
        timestamp: 2000,
        data: { status: '已核准', hours: 8 },
        deviceId: 'device1',
        userId: 'admin1',
      };

      const v3: VersionedEntity = {
        id: resourceId,
        version: 3,
        timestamp: 3000,
        data: { status: '已駁回', hours: 8 },
        deviceId: 'device2',
        userId: 'admin2',
      };

      versionControl.recordVersion(v1);
      versionControl.recordVersion(v2);
      versionControl.recordVersion(v3);

      // 驗證當前版本
      let current = versionControl.getCurrentVersion(resourceId);
      expect(current?.data.status).toBe('已駁回');

      // 回滾到版本 2
      versionControl.rollback(resourceId, 2);
      current = versionControl.getCurrentVersion(resourceId);
      expect(current?.data.status).toBe('已核准');

      // 回滾到版本 1
      versionControl.rollback(resourceId, 1);
      current = versionControl.getCurrentVersion(resourceId);
      expect(current?.data.status).toBe('待審核');
    });
  });
});
