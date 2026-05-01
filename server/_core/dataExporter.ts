import { Workbook } from 'exceljs';
import PDFDocument from 'pdfkit';
import { Readable } from 'stream';

export class DataExporter {
  static async exportToExcel(data: any[], columns: string[], filename: string): Promise<Buffer> {
    const workbook = new Workbook();
    const worksheet = workbook.addWorksheet('Data');

    // 添加標題行
    worksheet.addRow(columns);

    // 添加數據行
    data.forEach(row => {
      const values = columns.map(col => row[col] || '');
      worksheet.addRow(values);
    });

    // 設置列寬
    columns.forEach((_, index) => {
      worksheet.columns[index].width = 15;
    });

    // 生成 Buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return buffer as unknown as Buffer;
  }

  static async exportToPDF(data: any[], columns: string[], title: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument();
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // 添加標題
      doc.fontSize(16).text(title, { align: 'center' });
      doc.moveDown();

      // 添加表格
      const tableTop = doc.y;
      const colWidth = (doc.page.width - 100) / columns.length;

      // 表頭
      columns.forEach((col, i) => {
        doc.fontSize(10).text(col, 50 + i * colWidth, tableTop, { width: colWidth });
      });

      // 表格行
      let y = tableTop + 20;
      data.forEach(row => {
        columns.forEach((col, i) => {
          doc.fontSize(9).text(String(row[col] || ''), 50 + i * colWidth, y, { width: colWidth });
        });
        y += 20;
        if (y > doc.page.height - 50) {
          doc.addPage();
          y = 50;
        }
      });

      doc.end();
    });
  }
}

export default DataExporter;
