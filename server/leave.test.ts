import { describe, it, expect, beforeAll, afterAll } from "vitest";
import * as db from "./db";

describe("Leave Records API", () => {
  const testEmployeeId = "TEST_EMP_LEAVE_001";
  const testRecordId = `leave_${Date.now()}`;

  beforeAll(async () => {
    console.log("Setting up leave tests...");
  });

  afterAll(async () => {
    console.log("Cleaning up leave tests...");
  });

  describe("getLeaveRecordsList", () => {
    it("should return an array of leave records", async () => {
      const records = await db.getLeaveRecordsList();
      expect(Array.isArray(records)).toBe(true);
    });
  });

  describe("createLeaveRecordEntry", () => {
    it("should create a new leave record for 特代休", async () => {
      const newRecord = {
        storeId: "TEST_STORE",
        id: testRecordId,
        employeeId: testEmployeeId,
        leaveType: "特代休",
        status: "待核准",
        startDate: new Date("2026-05-05"),
        endDate: new Date("2026-05-05"),
        hours: 8,
        reason: "代休使用",
      };

      const result = await db.createLeaveRecordEntry(newRecord);
      expect(result).toBeDefined();
      expect(result?.id).toBe(testRecordId);
      expect(result?.leaveType).toBe("特代休");
    });

    it("should create a new leave record for 病假", async () => {
      const newRecord = {
        storeId: "TEST_STORE",
        id: `leave_${Date.now()}_sick`,
        employeeId: "TEST_EMP_SICK",
        leaveType: "病假",
        status: "待核准",
        startDate: new Date("2026-05-06"),
        hours: 4,
        reason: "身體不適",
      };

      const result = await db.createLeaveRecordEntry(newRecord);
      expect(result).toBeDefined();
      expect(result?.leaveType).toBe("病假");
    });

    it("should create a new leave record for 事假", async () => {
      const newRecord = {
        storeId: "TEST_STORE",
        id: `leave_${Date.now()}_personal`,
        employeeId: "TEST_EMP_PERSONAL",
        leaveType: "事假",
        status: "待核准",
        startDate: new Date("2026-05-07"),
        endDate: new Date("2026-05-08"),
        hours: 16,
        reason: "個人事務",
      };

      const result = await db.createLeaveRecordEntry(newRecord);
      expect(result).toBeDefined();
      expect(result?.leaveType).toBe("事假");
    });

    it("should create a new leave record for 公出", async () => {
      const newRecord = {
        storeId: "TEST_STORE",
        id: `leave_${Date.now()}_business`,
        employeeId: "TEST_EMP_BUSINESS",
        leaveType: "公出",
        status: "待核准",
        startDate: new Date("2026-05-09"),
        hours: 8,
        reason: "公司會議",
      };

      const result = await db.createLeaveRecordEntry(newRecord);
      expect(result).toBeDefined();
      expect(result?.leaveType).toBe("公出");
    });

    it("should create a new leave record for 喪假", async () => {
      const newRecord = {
        storeId: "TEST_STORE",
        id: `leave_${Date.now()}_funeral`,
        employeeId: "TEST_EMP_FUNERAL",
        leaveType: "喪假",
        status: "待核准",
        startDate: new Date("2026-05-10"),
        endDate: new Date("2026-05-12"),
        hours: 24,
        reason: "親屬喪事",
      };

      const result = await db.createLeaveRecordEntry(newRecord);
      expect(result).toBeDefined();
      expect(result?.leaveType).toBe("喪假");
    });

    it("should create a new leave record for 生理假", async () => {
      const newRecord = {
        storeId: "TEST_STORE",
        id: `leave_${Date.now()}_menstrual`,
        employeeId: "TEST_EMP_MENSTRUAL",
        leaveType: "生理假",
        status: "待核准",
        startDate: new Date("2026-05-13"),
        hours: 8,
        reason: "生理假",
      };

      const result = await db.createLeaveRecordEntry(newRecord);
      expect(result).toBeDefined();
      expect(result?.leaveType).toBe("生理假");
    });
  });

  describe("updateLeaveRecord", () => {
    it("should update leave record status from pending to approved", async () => {
      const updateData = {
        status: "已核准",
      };

      const result = await db.updateLeaveRecord(testRecordId, updateData);
      expect(result).toBeDefined();
    });

    it("should update leave record status to rejected", async () => {
      const recordId = `leave_${Date.now()}_reject`;
      
      // 先創建一筆記錄
      await db.createLeaveRecordEntry({
        storeId: "TEST_STORE",
        id: recordId,
        employeeId: "TEST_EMP_REJECT",
        leaveType: "事假",
        status: "待核准",
        startDate: new Date("2026-05-14"),
        hours: 8,
      });

      // 再更新為已駁回
      const result = await db.updateLeaveRecord(recordId, {
        status: "已駁回",
      });

      expect(result).toBeDefined();
    });
  });

  describe("deleteLeaveRecord", () => {
    it("should delete a leave record", async () => {
      const recordId = `leave_${Date.now()}_delete`;
      
      // 先創建一筆記錄
      await db.createLeaveRecordEntry({
        storeId: "TEST_STORE",
        id: recordId,
        employeeId: "TEST_EMP_DELETE",
        leaveType: "病假",
        status: "待核准",
        startDate: new Date("2026-05-15"),
        hours: 4,
      });

      // 再刪除
      const result = await db.deleteLeaveRecord(recordId);
      expect(result).toBe(true);
    });
  });

  describe("Leave Record Status Transitions", () => {
    it("should support status transitions: pending -> approved", async () => {
      const recordId = `leave_${Date.now()}_transition`;
      
      // 創建待核准記錄
      const created = await db.createLeaveRecordEntry({
        storeId: "TEST_STORE",
        id: recordId,
        employeeId: "TEST_EMP_TRANSITION",
        leaveType: "特代休",
        status: "待核准",
        startDate: new Date("2026-05-16"),
        hours: 8,
      });

      expect(created?.status).toBe("待核准");

      // 轉換為已核准
      const updated = await db.updateLeaveRecord(recordId, {
        status: "已核准",
      });

      expect(updated).toBeDefined();
    });

    it("should support status transitions: pending -> rejected", async () => {
      const recordId = `leave_${Date.now()}_reject_transition`;
      
      // 创建待核准記錄
      await db.createLeaveRecordEntry({
        storeId: "TEST_STORE",
        id: recordId,
        employeeId: "TEST_EMP_REJECT",
        leaveType: "事假",
        status: "待核准",
        startDate: new Date("2026-05-17"),
        hours: 8,
      });

      // 轉換為已駁回
      const updated = await db.updateLeaveRecord(recordId, {
        status: "已駁回",
      });

      expect(updated).toBeDefined();
    });
  });

  describe("Leave Record Fields", () => {
    it("should support all required leave fields", async () => {
      const recordId = `leave_${Date.now()}_fields`;
      
      const record = {
        storeId: "TEST_STORE",
        id: recordId,
        employeeId: "TEST_EMP_FLD",
        leaveType: "病假" as const,
        status: "待核准" as const,
        startDate: new Date("2026-05-18"),
        endDate: new Date("2026-05-18"),
        hours: 8,
        reason: "身體不適，需要休息",
      };

      const result = await db.createLeaveRecordEntry(record);
      expect(result?.id).toBe(recordId);
      expect(result?.employeeId).toBe("TEST_EMP_FLD");
      expect(result?.leaveType).toBe("病假");
      expect(result?.hours).toBe(8);
      expect(result?.reason).toBe("身體不適，需要休息");
    });
  });
});
