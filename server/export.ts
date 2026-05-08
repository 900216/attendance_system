import { Workbook } from 'exceljs';
import { PDFDocument, rgb, degrees } from 'pdf-lib';
import { format } from 'date-fns';
import { zhTW } from 'date-fns/locale';

/**
 * 導出數據到 Excel 格式
 */
export async function exportToExcel(
  data: Array<Record<string, any>>,
  sheetName: string,
  fileName: string,
  columns?: Array<{ header: string; key: string; width?: number }>
): Promise<Buffer> {
  const workbook = new Workbook();
  const worksheet = workbook.addWorksheet(sheetName);

  // 設置列
  if (columns) {
    worksheet.columns = columns;
  } else if (data.length > 0) {
    const keys = Object.keys(data[0]);
    worksheet.columns = keys.map(key => ({
      header: key,
      key: key,
      width: 15,
    }));
  }

  // 添加數據
  data.forEach(row => {
    worksheet.addRow(row);
  });

  // 設置標題行樣式
  worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0070C0' },
  };

  // 自動調整列寬
  worksheet.columns.forEach(column => {
    if (column.width === undefined) {
      let maxLength = 0;
      column.eachCell?.({ includeEmpty: true }, cell => {
        const cellLength = cell.value?.toString().length || 0;
        if (cellLength > maxLength) {
          maxLength = cellLength;
        }
      });
      column.width = Math.min(maxLength + 2, 50);
    }
  });

  // 生成 Buffer
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer as unknown as ArrayBuffer);
}

/**
 * 導出排班表到 Excel
 */
export async function exportScheduleToExcel(
  schedules: Array<{
    employeeId: string;
    employeeName: string;
    date: Date;
    startTime: string;
    endTime: string;
    storeId: string;
    storeName: string;
  }>,
  fileName: string = 'schedule.xlsx'
): Promise<Buffer> {
  const formattedData = schedules.map(schedule => ({
    '員工編號': schedule.employeeId,
    '員工名稱': schedule.employeeName,
    '日期': format(new Date(schedule.date), 'yyyy-MM-dd', { locale: zhTW }),
    '開始時間': schedule.startTime,
    '結束時間': schedule.endTime,
    '分店': schedule.storeName,
  }));

  const columns = [
    { header: '員工編號', key: '員工編號', width: 12 },
    { header: '員工名稱', key: '員工名稱', width: 12 },
    { header: '日期', key: '日期', width: 12 },
    { header: '開始時間', key: '開始時間', width: 12 },
    { header: '結束時間', key: '結束時間', width: 12 },
    { header: '分店', key: '分店', width: 15 },
  ];

  return exportToExcel(formattedData, '排班表', fileName, columns);
}

/**
 * 導出考勤記錄到 Excel
 */
export async function exportAttendanceToExcel(
  records: Array<{
    employeeId: string;
    employeeName: string;
    date: Date;
    checkInTime?: string;
    checkOutTime?: string;
    status: string;
    storeId: string;
    storeName: string;
  }>,
  fileName: string = 'attendance.xlsx'
): Promise<Buffer> {
  const formattedData = records.map(record => ({
    '員工編號': record.employeeId,
    '員工名稱': record.employeeName,
    '日期': format(new Date(record.date), 'yyyy-MM-dd', { locale: zhTW }),
    '簽到時間': record.checkInTime || '-',
    '簽退時間': record.checkOutTime || '-',
    '狀態': record.status,
    '分店': record.storeName,
  }));

  const columns = [
    { header: '員工編號', key: '員工編號', width: 12 },
    { header: '員工名稱', key: '員工名稱', width: 12 },
    { header: '日期', key: '日期', width: 12 },
    { header: '簽到時間', key: '簽到時間', width: 12 },
    { header: '簽退時間', key: '簽退時間', width: 12 },
    { header: '狀態', key: '狀態', width: 10 },
    { header: '分店', key: '分店', width: 15 },
  ];

  return exportToExcel(formattedData, '考勤記錄', fileName, columns);
}

/**
 * 導出請假記錄到 Excel
 */
export async function exportLeaveToExcel(
  records: Array<{
    employeeId: string;
    employeeName: string;
    leaveType: string;
    startDate: Date;
    endDate: Date;
    reason: string;
    status: string;
    storeId: string;
    storeName: string;
  }>,
  fileName: string = 'leave.xlsx'
): Promise<Buffer> {
  const formattedData = records.map(record => ({
    '員工編號': record.employeeId,
    '員工名稱': record.employeeName,
    '請假類型': record.leaveType,
    '開始日期': format(new Date(record.startDate), 'yyyy-MM-dd', { locale: zhTW }),
    '結束日期': format(new Date(record.endDate), 'yyyy-MM-dd', { locale: zhTW }),
    '原因': record.reason,
    '狀態': record.status,
    '分店': record.storeName,
  }));

  const columns = [
    { header: '員工編號', key: '員工編號', width: 12 },
    { header: '員工名稱', key: '員工名稱', width: 12 },
    { header: '請假類型', key: '請假類型', width: 12 },
    { header: '開始日期', key: '開始日期', width: 12 },
    { header: '結束日期', key: '結束日期', width: 12 },
    { header: '原因', key: '原因', width: 20 },
    { header: '狀態', key: '狀態', width: 10 },
    { header: '分店', key: '分店', width: 15 },
  ];

  return exportToExcel(formattedData, '請假記錄', fileName, columns);
}

/**
 * 導出數據到 PDF 格式
 */
export async function exportToPDF(
  title: string,
  data: Array<Record<string, any>>,
  columns: string[],
  fileName: string = 'export.pdf'
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]); // A4 size
  const { width, height } = page.getSize();

  const fontSize = 10;
  const margin = 40;
  const lineHeight = 15;
  let yPosition = height - margin;

  // 添加標題
  page.drawText(title, {
    x: margin,
    y: yPosition,
    size: 16,
    color: rgb(0, 112, 192),
  });
  yPosition -= lineHeight * 2;

  // 添加日期
  const currentDate = format(new Date(), 'yyyy-MM-dd HH:mm:ss', { locale: zhTW });
  page.drawText(`導出日期: ${currentDate}`, {
    x: margin,
    y: yPosition,
    size: 9,
    color: rgb(128, 128, 128),
  });
  yPosition -= lineHeight * 2;

  // 添加表格標題
  const columnWidth = (width - margin * 2) / columns.length;
  columns.forEach((col, idx) => {
    page.drawText(col, {
      x: margin + idx * columnWidth,
      y: yPosition,
      size: fontSize,
      color: rgb(255, 255, 255),
    });
  });

  // 添加表格背景
  page.drawRectangle({
    x: margin,
    y: yPosition - lineHeight,
    width: width - margin * 2,
    height: lineHeight,
    color: rgb(0, 112, 192),
  });
  yPosition -= lineHeight * 2;

  // 添加數據行
  data.forEach(row => {
    if (yPosition < margin + lineHeight * 5) {
      // 新增頁面
      const newPage = pdfDoc.addPage([595, 842]);
      yPosition = height - margin;
    }

    columns.forEach((col, idx) => {
      const value = row[col]?.toString() || '-';
      page.drawText(value.substring(0, 20), {
        x: margin + idx * columnWidth,
        y: yPosition,
        size: fontSize - 1,
        color: rgb(0, 0, 0),
      });
    });

    yPosition -= lineHeight;
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(new Uint8Array(pdfBytes));
}

/**
 * 生成導出文件名
 */
export function generateFileName(
  prefix: string,
  format: 'xlsx' | 'pdf' = 'xlsx'
): string {
  const timestamp = new Date().getTime();
  return `${prefix}_${timestamp}.${format}`;
}
