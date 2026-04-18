import PDFDocument from 'pdfkit';

export interface Vulnerability {
  id: string;
  severity: string;
}

export interface ScanJob {
  job_id: string;
  scan_time: Date | null;
}

export const generateReport = async (
  job: ScanJob,
  vulnerabilities: Vulnerability[],
  format: 'pdf' | 'html'
): Promise<Buffer | string> => {
  if (format === 'html') {
    return generateHtmlReport(job, vulnerabilities);
  }
  
  return generatePdfReport(job, vulnerabilities);
};

const generateHtmlReport = (job: ScanJob, vulnerabilities: Vulnerability[]): string => {
  const severityCounts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  
  vulnerabilities.forEach((v) => {
    const sev = v.severity?.toLowerCase() || 'info';
    if (severityCounts[sev as keyof typeof severityCounts] !== undefined) {
      severityCounts[sev as keyof typeof severityCounts]++;
    } else {
      severityCounts.info++;
    }
  });

  const vulnRows = vulnerabilities
    .map(
      (v) => `
      <tr>
        <td>${v.id}</td>
        <td><span class="severity ${v.severity?.toLowerCase()}">${v.severity || 'Unknown'}</span></td>
      </tr>
    `
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Vulnerability Report - ${job.job_id}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; }
    h1 { color: #333; }
    .summary { background: #f5f5f5; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
    .summary-item { display: inline-block; margin-right: 30px; }
    .summary-value { font-size: 24px; font-weight: bold; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #333; color: white; }
    .severity { padding: 4px 8px; border-radius: 4px; font-weight: bold; }
    .severity.critical { background: #dc2626; color: white; }
    .severity.high { background: #ea580c; color: white; }
    .severity.medium { background: #ca8a04; color: white; }
    .severity.low { background: #16a34a; color: white; }
    .severity.info { background: #6b7280; color: white; }
  </style>
</head>
<body>
  <h1>🔒 Vulnerability Report</h1>
  <div class="summary">
    <div class="summary-item">
      <div>Job ID</div>
      <div class="summary-value">${job.job_id}</div>
    </div>
    <div class="summary-item">
      <div>Scan Date</div>
      <div class="summary-value">${job.scan_time?.toISOString() || 'N/A'}</div>
    </div>
    <div class="summary-item">
      <div>Total Findings</div>
      <div class="summary-value">${vulnerabilities.length}</div>
    </div>
  </div>
  <h2>Summary</h2>
  <table>
    <tr><th>Severity</th><th>Count</th></tr>
    <tr><td>🔴 Critical</td><td>${severityCounts.critical}</td></tr>
    <tr><td>🟠 High</td><td>${severityCounts.high}</td></tr>
    <tr><td>🟡 Medium</td><td>${severityCounts.medium}</td></tr>
    <tr><td>🟢 Low</td><td>${severityCounts.low}</td></tr>
    <tr><td>🔵 Info</td><td>${severityCounts.info}</td></tr>
  </table>
  <h2>Findings</h2>
  <table>
    <tr><th>ID</th><th>Severity</th></tr>
    ${vulnRows || '<tr><td colspan="2">No vulnerabilities found</td></tr>'}
  </table>
</body>
</html>
  `.trim();
};

const generatePdfReport = async (job: ScanJob, vulnerabilities: Vulnerability[]): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    
    const doc = new PDFDocument({ margin: 50 });
    
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).text('Vulnerability Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Job ID: ${job.job_id}`);
    doc.text(`Scan Date: ${job.scan_time?.toISOString() || 'N/A'}`);
    doc.moveDown();
    doc.fontSize(14).text('Summary', { underline: true });
    doc.moveDown();
    
    const severityCounts: Record<string, number> = {};
    vulnerabilities.forEach((v) => {
      const sev = v.severity || 'info';
      severityCounts[sev] = (severityCounts[sev] || 0) + 1;
    });
    
    for (const [severity, count] of Object.entries(severityCounts)) {
      doc.text(`${severity}: ${count}`);
    }
    
    doc.moveDown();
    doc.fontSize(14).text('Findings', { underline: true });
    doc.moveDown();
    
    if (vulnerabilities.length === 0) {
      doc.text('No vulnerabilities found.');
    } else {
      vulnerabilities.forEach((v, i) => {
        doc.text(`${i + 1}. [${v.severity}] ${v.id}`);
      });
    }
    
    doc.end();
  });
};