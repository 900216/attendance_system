import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import * as db from "./db";

describe("Insurance Records API", () => {
  const testEmployeeId = "TEST_EMP_001";
  const testRecordId = `ins_${Date.now()}`;

  beforeAll(async () => {
    // 初始化測試環境
    console.log("Setting up insurance tests...");
  });

  afterAll(async () => {
    // 清理測試環境
    console.log("Cleaning up insurance tests...");
  });

  describe("getInsuranceRecordsList", () => {
    it("should return an array of insurance records", async () => {
      const records = await db.getInsuranceRecordsList();
      expect(Array.isArray(records)).toBe(true);
    });
  });

  describe("createInsuranceRecordEntry", () => {
    it("should create a new insurance record", async () => {
      const newRecord = {
        id: testRecordId,
        storeId: "TEST_STORE",
        employeeId: testEmployeeId,
        type: "加保" as const,
        status: "待人資確認" as const,
        effectiveDate: new Date("2026-05-01"),
        insuranceAmount: "25000",
        position: "店職員",
        documents: {
          idCopy: true,
          healthCert: true,
        },
        personalInfo: {
          education: "高中",
          address: "台北市",
          phone: "0912345678",
        },
      };

      const result = await db.createInsuranceRecordEntry(newRecord);
      expect(result).toBeDefined();
      expect(result?.id).toBe(testRecordId);
      expect(result?.employeeId).toBe(testEmployeeId);
      expect(result?.type).toBe("加保");
    });
  });

  describe("updateInsuranceRecord", () => {
    it("should update an existing insurance record", async () => {
      const updateData = {
        status: "人資已審核" as const,
      };

      const result = await db.updateInsuranceRecord(testRecordId, updateData);
      expect(result).toBeDefined();
    });
  });

  describe("deleteInsuranceRecord", () => {
    it("should soft-delete an insurance record by marking as deleted", async () => {
      const result = await db.deleteInsuranceRecord(testRecordId);
      expect(result).toBe(true);
    });
  });

  describe("Insurance Record Fields", () => {
    it("should support all required fields", async () => {
      const record = {
        storeId: "TEST_STORE",
        id: `ins_${Date.now()}_fields_test`,
        employeeId: "EMP_FIELDS_TEST",
        type: "退保" as const,
        status: "待人資確認" as const,
        effectiveDate: new Date("2026-06-01"),
        insuranceAmount: "30000",
        position: "副店長",
        documents: {
          idCopy: true,
          healthCert: false,
          bankInfo: true,
          workCert: false,
        },
        personalInfo: {
          birthDate: "1990-01-01",
          idNumber: "A123456789",
          joinDate: "2020-01-15",
          education: "大學",
          address: "台中市",
          phone: "0987654321",
        },
      };

      const result = await db.createInsuranceRecordEntry(record);
      expect(result?.documents).toBeDefined();
      expect(result?.personalInfo).toBeDefined();
    });
  });

  describe("Insurance Record Status Transitions", () => {
    it("should support status transitions from pending to approved", async () => {
      const recordId = `ins_${Date.now()}_status_test`;
      
      // 創建待確認記錄
      const created = await db.createInsuranceRecordEntry({
        storeId: "TEST_STORE",
        id: recordId,
        employeeId: "EMP_STATUS_TEST",
        type: "加保" as const,
        status: "待人資確認" as const,
        effectiveDate: new Date("2026-07-01"),
        insuranceAmount: "20000",
        position: "時薪制人員",
      });

      expect(created?.status).toBe("待人資確認");

      // 轉換為已審核
      const updated = await db.updateInsuranceRecord(recordId, {
        status: "人資已審核" as const,
      });

      expect(updated).toBeDefined();
    });

    it("should support soft-delete by marking as deleted", async () => {
      const recordId = `ins_${Date.now()}_delete_test`;
      
      // 創建記錄
      await db.createInsuranceRecordEntry({
        storeId: "TEST_STORE",
        id: recordId,
        employeeId: "EMP_DELETE_TEST",
        type: "加保" as const,
        status: "待人資確認" as const,
        effectiveDate: new Date("2026-08-01"),
        insuranceAmount: "22000",
        position: "店職員",
      });

      // 軟刪除
      const deleted = await db.deleteInsuranceRecord(recordId);
      expect(deleted).toBe(true);
    });
  });
});
