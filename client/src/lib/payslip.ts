/**
 * 薪資單生成與PDF匯出工具
 * 根據薪資計算結果生成標準薪資單格式
 */

export interface PayslipData {
  // 基本資訊
  companyName: string;
  employeeId: string;
  employeeName: string;
  position: string;
  department: string;
  payslipNo: string;
  payslipDate: string;
  
  // 薪資期間
  period: string;
  periodStart: string;
  periodEnd: string;
  
  // 應稅所得
  specialBonus: number;      // 特別假工資
  hourlyWage: number;        // 時薪上薪資
  holidayAllowance: number;  // 假日港貼
  baseSalary: number;        // 基本薪資
  overtimePay: number;       // 加班費
  holidayPay: number;        // 國定假日加給
  
  // 代扣項目
  healthInsurance: number;   // 健保費
  laborInsurance: number;    // 勞保費
  employmentInsurance: number; // 就業保險
  welfareContribution: number; // 福利金
  retirementContribution: number; // 自提退休金
  
  // 加班/請假（時數）
  specialLeaveHours: number;      // 特別假工資時數
  overtimeHours: number;          // 出勤時數×1
  holidayHours: number;           // 假日時數
  dailyShiftHours: number;        // 日班時數
  
  // 免稅所得
  companyBenefits: number;   // 公司實物款項（應稅）
  
  // 其他資訊
  specialLeaveCarryover: number;  // 特別假結轉時數
  remainingSpecialLeave: number;  // 刻餘特別假
  remainingCompDay: number;       // 刻餘代休假
  compDayAccumulated: number;    // 本月已轉入特代休時數
  
  // 計算結果
  grossIncome: number;       // 應稅合計
  incomeTax: number;         // 所得稅
  totalDeductions: number;   // 扣除合計
  netSalary: number;         // 賃發金額
  
  // 工作統計
  workDays: number;
  totalHours: number;
  regularHours: number;
}

/**
 * 生成薪資單HTML
 */
export function generatePayslipHTML(data: PayslipData): string {
  const formatNumber = (n: number) => n.toLocaleString('zh-TW', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  
  return `
<!DOCTYPE html>
<html lang="zh-TW">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>薪資明細表</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Microsoft JhengHei', 'Noto Sans TC', sans-serif;
      font-size: 12px;
      line-height: 1.4;
      color: #333;
      background: #f5f5f5;
      padding: 20px;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
      background: white;
      padding: 30px;
      box-shadow: 0 0 10px rgba(0,0,0,0.1);
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 20px;
      border-bottom: 2px solid #333;
      padding-bottom: 15px;
    }
    .header-left h1 {
      font-size: 18px;
      font-weight: bold;
      margin-bottom: 5px;
    }
    .header-left p {
      font-size: 11px;
      color: #666;
      margin: 2px 0;
    }
    .header-right {
      text-align: right;
      font-size: 11px;
    }
    .header-right p {
      margin: 2px 0;
    }
    .employee-info {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr 1fr;
      gap: 15px;
      margin-bottom: 20px;
      padding: 10px;
      background: #f9f9f9;
      border: 1px solid #ddd;
    }
    .info-item {
      font-size: 11px;
    }
    .info-label {
      font-weight: bold;
      color: #666;
      display: inline-block;
      width: 60px;
    }
    .info-value {
      font-weight: bold;
      color: #333;
    }
    .section {
      margin-bottom: 20px;
    }
    .section-title {
      font-size: 12px;
      font-weight: bold;
      background: #4a6fa5;
      color: white;
      padding: 8px 10px;
      margin-bottom: 10px;
      border-radius: 3px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 15px;
      font-size: 11px;
    }
    th, td {
      border: 1px solid #999;
      padding: 6px 8px;
      text-align: left;
    }
    th {
      background: #e8e8e8;
      font-weight: bold;
      color: #333;
    }
    tr:nth-child(even) {
      background: #f9f9f9;
    }
    tr.total-row {
      background: #ffffcc;
      font-weight: bold;
    }
    .amount {
      text-align: right;
      font-family: 'Courier New', monospace;
    }
    .net-salary {
      font-size: 14px;
      font-weight: bold;
      text-align: right;
      margin: 15px 0;
      padding: 15px;
      background: #fff3cd;
      border: 2px solid #ffc107;
      border-radius: 3px;
    }
    .notes {
      font-size: 10px;
      color: #666;
      margin-top: 20px;
      padding: 10px;
      background: #f5f5f5;
      border-left: 3px solid #4a6fa5;
    }
    .notes p {
      margin: 5px 0;
    }
    .footer {
      margin-top: 30px;
      text-align: center;
      font-size: 10px;
      color: #999;
      border-top: 1px solid #ddd;
      padding-top: 10px;
    }
    @media print {
      body { background: white; padding: 0; }
      .container { box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- 標題 -->
    <div class="header">
      <div class="header-left">
        <h1>${data.companyName}</h1>
        <p>薪資明細表</p>
      </div>
      <div class="header-right">
        <p><strong>薪資單編號：</strong> ${data.payslipNo}</p>
        <p><strong>發行日期：</strong> ${data.payslipDate}</p>
      </div>
    </div>

    <!-- 員工基本資訊 -->
    <div class="employee-info">
      <div class="info-item">
        <span class="info-label">員工編號：</span>
        <span class="info-value">${data.employeeId}</span>
      </div>
      <div class="info-item">
        <span class="info-label">姓名：</span>
        <span class="info-value">${data.employeeName}</span>
      </div>
      <div class="info-item">
        <span class="info-label">職位：</span>
        <span class="info-value">${data.position}</span>
      </div>
      <div class="info-item">
        <span class="info-label">部門：</span>
        <span class="info-value">${data.department}</span>
      </div>
      <div class="info-item">
        <span class="info-label">薪資月份：</span>
        <span class="info-value">${data.period}</span>
      </div>
      <div class="info-item">
        <span class="info-label">發薪年月：</span>
        <span class="info-value">${data.periodStart}</span>
      </div>
      <div class="info-item">
        <span class="info-label">轉帳日期：</span>
        <span class="info-value">${data.periodEnd}</span>
      </div>
    </div>

    <!-- 應稅所得 -->
    <div class="section">
      <div class="section-title">應稅所得</div>
      <table>
        <tr>
          <th style="width: 40%">項目</th>
          <th style="width: 30%">金額</th>
          <th style="width: 30%">說明</th>
        </tr>
        <tr>
          <td>特別假工資</td>
          <td class="amount">$${formatNumber(data.specialBonus)}</td>
          <td>特別假 ${data.specialLeaveHours}h</td>
        </tr>
        <tr>
          <td>時薪上薪資</td>
          <td class="amount">$${formatNumber(data.hourlyWage)}</td>
          <td>時薪制工資</td>
        </tr>
        <tr>
          <td>假日港貼</td>
          <td class="amount">$${formatNumber(data.holidayAllowance)}</td>
          <td>假日出勤加給</td>
        </tr>
        <tr class="total-row">
          <td>小計</td>
          <td class="amount">$${formatNumber(data.baseSalary + data.overtimePay + data.holidayPay)}</td>
          <td></td>
        </tr>
      </table>
    </div>

    <!-- 代扣項目 -->
    <div class="section">
      <div class="section-title">代扣項目</div>
      <table>
        <tr>
          <th style="width: 40%">項目</th>
          <th style="width: 30%">金額</th>
          <th style="width: 30%">說明</th>
        </tr>
        <tr>
          <td>健保費</td>
          <td class="amount">$${formatNumber(data.healthInsurance)}</td>
          <td>全民健保自付額</td>
        </tr>
        <tr>
          <td>勞保費</td>
          <td class="amount">$${formatNumber(data.laborInsurance)}</td>
          <td>勞工保險自付額</td>
        </tr>
        <tr>
          <td>就業保險</td>
          <td class="amount">$${formatNumber(data.employmentInsurance)}</td>
          <td>就業保險自付額</td>
        </tr>
        <tr>
          <td>福利金</td>
          <td class="amount">$${formatNumber(data.welfareContribution)}</td>
          <td>員工福利基金</td>
        </tr>
        <tr>
          <td>自提退休金</td>
          <td class="amount">$${formatNumber(data.retirementContribution)}</td>
          <td>勞退自提提撥</td>
        </tr>
        <tr class="total-row">
          <td>合計</td>
          <td class="amount">$${formatNumber(data.totalDeductions)}</td>
          <td></td>
        </tr>
      </table>
    </div>

    <!-- 加班/請假（時數） -->
    <div class="section">
      <div class="section-title">加班/請假（時數）</div>
      <table>
        <tr>
          <th style="width: 40%">項目</th>
          <th style="width: 30%">時數</th>
          <th style="width: 30%">說明</th>
        </tr>
        <tr>
          <td>特別假工資時數</td>
          <td class="amount">${data.specialLeaveHours.toFixed(1)}</td>
          <td>特別假時數</td>
        </tr>
        <tr>
          <td>出勤時數×1</td>
          <td class="amount">${data.overtimeHours.toFixed(1)}</td>
          <td>一般加班時數</td>
        </tr>
        <tr>
          <td>假日時數</td>
          <td class="amount">${data.holidayHours.toFixed(1)}</td>
          <td>假日出勤時數</td>
        </tr>
        <tr>
          <td>日班時數</td>
          <td class="amount">${data.dailyShiftHours.toFixed(1)}</td>
          <td>日班工作時數</td>
        </tr>
      </table>
    </div>

    <!-- 免稅所得 -->
    <div class="section">
      <div class="section-title">免稅所得</div>
      <table>
        <tr>
          <th style="width: 40%">項目</th>
          <th style="width: 30%">金額</th>
          <th style="width: 30%">說明</th>
        </tr>
        <tr>
          <td>公司實物款項（應稅）</td>
          <td class="amount">$${formatNumber(data.companyBenefits)}</td>
          <td>公司提供之福利</td>
        </tr>
      </table>
    </div>

    <!-- 委發項目 -->
    <div class="section">
      <div class="section-title">委發項目</div>
      <table>
        <tr>
          <th style="width: 40%">項目</th>
          <th style="width: 30%">金額</th>
          <th style="width: 30%">說明</th>
        </tr>
        <tr>
          <td>應稅合計</td>
          <td class="amount">$${formatNumber(data.grossIncome)}</td>
          <td>應稅所得總額</td>
        </tr>
        <tr>
          <td>所得稅</td>
          <td class="amount">$${formatNumber(data.incomeTax)}</td>
          <td>應繳所得稅</td>
        </tr>
      </table>
    </div>

    <!-- 代休累積 -->
    <div class="section">
      <div class="section-title">代休/特別假累積</div>
      <table>
        <tr>
          <th style="width: 40%">項目</th>
          <th style="width: 30%">時數</th>
          <th style="width: 30%">說明</th>
        </tr>
        <tr>
          <td>特別假結轉時數</td>
          <td class="amount">${data.specialLeaveCarryover.toFixed(1)}</td>
          <td>上月結轉時數</td>
        </tr>
        <tr>
          <td>刻餘特別假</td>
          <td class="amount">${data.remainingSpecialLeave.toFixed(1)}</td>
          <td>本月可用特別假</td>
        </tr>
        <tr>
          <td>刻餘代休假</td>
          <td class="amount">${data.remainingCompDay.toFixed(1)}</td>
          <td>本月可用代休假</td>
        </tr>
        <tr>
          <td>本月已轉入特代休時數</td>
          <td class="amount">${data.compDayAccumulated.toFixed(1)}</td>
          <td>本月已轉入代休時數</td>
        </tr>
      </table>
    </div>

    <!-- 實發薪資 -->
    <div class="net-salary">
      賃發金額：NT$ ${formatNumber(data.netSalary)}
    </div>

    <!-- 備註 -->
    <div class="notes">
      <p><strong>※ 重要說明：</strong></p>
      <p>1. 本薪資單依據排班系統工時記錄及勞動基準法相關規定計算。</p>
      <p>2. 加班費計算依據：平日加班前2小時×1.34，後續時數×1.67；休息日加班前2小時×1.34，後續時數×1.67。</p>
      <p>3. 國定假日出勤依勞基法§39加倍發給工資。</p>
      <p>4. 代休假累積：超時8小時自動轉為代休假。</p>
      <p>5. 特代休轉入：正職超時或國定假日/休上班自動轉為特代休，已核准後自動移除加班費。</p>
      <p>6. 如有疑問請洽人事部門。本文件為公司內部文件，禁止外洩。</p>
    </div>

    <!-- 頁腳 -->
    <div class="footer">
      <p>個人資料勿對外洩漏　印表日期：${new Date().toLocaleDateString('zh-TW')}</p>
      <p>© 2026 ${data.companyName} 人事管理系統</p>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * 生成PDF（使用瀏覽器列印功能）
 */
export function generatePayslipPDF(data: PayslipData, filename: string = '薪資明細表.html') {
  const html = generatePayslipHTML(data);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * 開啟薪資單預覽視窗
 */
export function openPayslipPreview(data: PayslipData) {
  const html = generatePayslipHTML(data);
  const w = window.open('', '_blank');
  if (!w) {
    console.error('無法開啟預覽視窗');
    return;
  }
  w.document.write(html);
  w.document.close();
}
