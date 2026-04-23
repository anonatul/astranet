import PDFDocument from 'pdfkit';

export interface VulnerabilityData {
  id: string;
  type: string;
  severity: string;
  description?: string | null;
  url?: string | null;
  param?: string | null;
  evidence?: string | null;
  cvss_score?: number | null;
}

export interface ScanJobData {
  job_id: string;
  target_url: string;
  status: string;
  depth: number;
  threads: number;
  scan_time: Date | null;
  created_at: Date;
}

const SEVERITY_CONFIG = {
  critical: { color: '#dc2626', bg: '#fef2f2', emoji: '🔴', cvss: '9.0-10.0' },
  high:     { color: '#ea580c', bg: '#fff7ed', emoji: '🟠', cvss: '7.0-8.9' },
  medium:   { color: '#ca8a04', bg: '#fefce8', emoji: '🟡', cvss: '4.0-6.9' },
  low:      { color: '#16a34a', bg: '#f0fdf4', emoji: '🟢', cvss: '0.1-3.9' },
  info:     { color: '#6b7280', bg: '#f9fafb', emoji: '🔵', cvss: '0.0' },
} as const;

export const generateReport = async (
  job: ScanJobData,
  vulnerabilities: VulnerabilityData[],
  format: 'pdf' | 'html'
): Promise<Buffer | string> => {
  if (format === 'html') {
    return generateHtmlReport(job, vulnerabilities);
  }
  return generatePdfReport(job, vulnerabilities);
};

const countSeverities = (vulnerabilities: VulnerabilityData[]) => {
  const counts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  vulnerabilities.forEach((v) => {
    const sev = (v.severity?.toLowerCase() || 'info') as keyof typeof counts;
    if (counts[sev] !== undefined) {
      counts[sev]++;
    } else {
      counts.info++;
    }
  });
  return counts;
};

const generateHtmlReport = (job: ScanJobData, vulnerabilities: VulnerabilityData[]): string => {
  const counts = countSeverities(vulnerabilities);

  const vulnRows = vulnerabilities
    .map(
      (v) => `
      <tr>
        <td><span class="severity ${v.severity?.toLowerCase()}">${v.severity?.toUpperCase() || 'UNKNOWN'}</span></td>
        <td><strong>${v.type || 'Unknown'}</strong></td>
        <td>${v.description || 'N/A'}</td>
        <td class="mono">${v.url || 'N/A'}</td>
        <td>${v.param || '—'}</td>
        <td>${v.cvss_score?.toFixed(1) || '—'}</td>
      </tr>
    `
    )
    .join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AstraNet Vulnerability Report — ${job.target_url}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; margin: 0; padding: 40px; background: #0f172a; color: #e2e8f0; }
    .container { max-width: 1100px; margin: 0 auto; }
    h1 { color: #38bdf8; font-size: 28px; margin-bottom: 8px; }
    h2 { color: #94a3b8; font-size: 20px; margin: 32px 0 16px; border-bottom: 1px solid #1e293b; padding-bottom: 8px; }
    .subtitle { color: #64748b; font-size: 14px; margin-bottom: 32px; }
    .header { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
    .header img { width: 40px; height: 40px; }
    .meta { background: #1e293b; padding: 20px; border-radius: 12px; margin-bottom: 24px; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
    .meta-item label { display: block; font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
    .meta-item .value { font-size: 16px; font-weight: 600; color: #f1f5f9; }
    .summary-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 24px; }
    .summary-card { background: #1e293b; padding: 16px; border-radius: 10px; text-align: center; border: 1px solid #334155; }
    .summary-card .count { font-size: 32px; font-weight: 700; }
    .summary-card .label { font-size: 12px; color: #94a3b8; text-transform: uppercase; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; background: #1e293b; border-radius: 12px; overflow: hidden; }
    th { background: #334155; color: #94a3b8; padding: 12px 16px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    td { padding: 12px 16px; border-bottom: 1px solid #334155; font-size: 14px; }
    tr:last-child td { border-bottom: none; }
    .mono { font-family: 'Fira Code', monospace; font-size: 12px; color: #94a3b8; }
    .severity { padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 11px; letter-spacing: 0.5px; }
    .severity.critical { background: #dc262630; color: #fca5a5; border: 1px solid #dc262660; }
    .severity.high { background: #ea580c30; color: #fdba74; border: 1px solid #ea580c60; }
    .severity.medium { background: #ca8a0430; color: #fde047; border: 1px solid #ca8a0460; }
    .severity.low { background: #16a34a30; color: #86efac; border: 1px solid #16a34a60; }
    .severity.info { background: #6b728030; color: #d1d5db; border: 1px solid #6b728060; }
    .footer { margin-top: 40px; text-align: center; color: #475569; font-size: 12px; }
    @media print { body { background: white; color: #1e293b; } .meta, .summary-card, table { background: #f8fafc; } }
  </style>
</head>
<body>
  <div class="container">
    <h1>🛡️ AstraNet Vulnerability Report</h1>
    <p class="subtitle">Automated security assessment powered by AstraNet Scanner</p>

    <div class="meta">
      <div class="meta-item">
        <label>Target URL</label>
        <div class="value mono">${job.target_url}</div>
      </div>
      <div class="meta-item">
        <label>Scan Date</label>
        <div class="value">${job.scan_time?.toISOString().split('T')[0] || 'N/A'}</div>
      </div>
      <div class="meta-item">
        <label>Crawl Depth</label>
        <div class="value">${job.depth}</div>
      </div>
      <div class="meta-item">
        <label>Total Findings</label>
        <div class="value">${vulnerabilities.length}</div>
      </div>
    </div>

    <h2>Severity Summary</h2>
    <div class="summary-grid">
      <div class="summary-card">
        <div class="count" style="color: ${SEVERITY_CONFIG.critical.color}">${counts.critical}</div>
        <div class="label">🔴 Critical</div>
      </div>
      <div class="summary-card">
        <div class="count" style="color: ${SEVERITY_CONFIG.high.color}">${counts.high}</div>
        <div class="label">🟠 High</div>
      </div>
      <div class="summary-card">
        <div class="count" style="color: ${SEVERITY_CONFIG.medium.color}">${counts.medium}</div>
        <div class="label">🟡 Medium</div>
      </div>
      <div class="summary-card">
        <div class="count" style="color: ${SEVERITY_CONFIG.low.color}">${counts.low}</div>
        <div class="label">🟢 Low</div>
      </div>
      <div class="summary-card">
        <div class="count" style="color: ${SEVERITY_CONFIG.info.color}">${counts.info}</div>
        <div class="label">🔵 Info</div>
      </div>
    </div>

    <h2>Detailed Findings</h2>
    <table>
      <thead>
        <tr>
          <th>Severity</th>
          <th>Type</th>
          <th>Description</th>
          <th>URL</th>
          <th>Parameter</th>
          <th>CVSS</th>
        </tr>
      </thead>
      <tbody>
        ${vulnRows || '<tr><td colspan="6" style="text-align:center; color: #64748b; padding: 32px;">✅ No vulnerabilities found — target appears secure.</td></tr>'}
      </tbody>
    </table>

    <div class="footer">
      <p>Generated by AstraNet Scanner • ${new Date().toISOString()}</p>
      <p>⚠️ This report is for authorized security testing only.</p>
    </div>
  </div>
</body>
</html>
  `.trim();
};

const generatePdfReport = async (job: ScanJobData, vulnerabilities: VulnerabilityData[]): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const doc = new PDFDocument({ margin: 50, size: 'A4', bufferPages: true });
    
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header Background
    doc.rect(0, 0, doc.page.width, 120).fill('#0F0F12');

    // Title
    doc.font('Helvetica-Bold').fontSize(28).fillColor('#FFFFFF').text('AstraNet Report', 50, 40);
    doc.font('Helvetica').fontSize(12).fillColor('#9E9EA8').text('Automated Vulnerability Assessment', 50, 75);

    doc.moveDown(4);

    // Target Info Card
    const targetY = doc.y;
    doc.rect(50, targetY, doc.page.width - 100, 80).fill('#FAFAF8').stroke('#E8E8E2');
    doc.lineWidth(1).stroke();
    
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#6B6B76').text('TARGET URL', 70, targetY + 20);
    doc.font('Helvetica').fontSize(14).fillColor('#0F0F12').text(job.target_url, 70, targetY + 35);
    
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#6B6B76').text('SCAN DATE', 350, targetY + 20);
    doc.font('Helvetica').fontSize(14).fillColor('#0F0F12').text(job.scan_time?.toISOString().split('T')[0] || 'N/A', 350, targetY + 35);

    doc.moveDown(3);

    // Summary Section
    const counts = countSeverities(vulnerabilities);
    doc.font('Helvetica-Bold').fontSize(18).fillColor('#0F0F12').text('Severity Summary', 50, doc.y);
    doc.moveDown(1);

    const startX = 50;
    let currentX = startX;
    const boxWidth = (doc.page.width - 100) / 5;

    const renderSeverityBox = (label: string, count: number, color: string, x: number, y: number) => {
      doc.rect(x, y, boxWidth - 10, 60).fill('#FAFAF8').stroke('#E8E8E2');
      doc.lineWidth(1).stroke();
      doc.font('Helvetica-Bold').fontSize(24).fillColor(color).text(count.toString(), x, y + 10, { width: boxWidth - 10, align: 'center' });
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#6B6B76').text(label.toUpperCase(), x, y + 40, { width: boxWidth - 10, align: 'center' });
    };

    const summaryY = doc.y;
    renderSeverityBox('Critical', counts.critical, '#EF4444', currentX, summaryY);
    currentX += boxWidth;
    renderSeverityBox('High', counts.high, '#F97316', currentX, summaryY);
    currentX += boxWidth;
    renderSeverityBox('Medium', counts.medium, '#EAB308', currentX, summaryY);
    currentX += boxWidth;
    renderSeverityBox('Low', counts.low, '#22C55E', currentX, summaryY);
    currentX += boxWidth;
    renderSeverityBox('Info', counts.info, '#6B6B76', currentX, summaryY);

    doc.y = summaryY + 90;
    doc.moveDown(2);

    // Findings Section
    doc.font('Helvetica-Bold').fontSize(18).fillColor('#0F0F12').text('Detailed Findings', 50, doc.y);
    doc.moveDown(1);
    
    if (vulnerabilities.length === 0) {
      doc.font('Helvetica-Bold').fontSize(14).fillColor('#22C55E').text('No vulnerabilities found. Target appears secure.', { align: 'center' });
    } else {
      vulnerabilities.forEach((v, i) => {
        // Prevent breaking across pages awkwardly
        if (doc.y > doc.page.height - 150) {
          doc.addPage();
        }

        const sevColors: Record<string, string> = {
          'critical': '#EF4444',
          'high': '#F97316',
          'medium': '#EAB308',
          'low': '#22C55E',
          'info': '#6B6B76'
        };
        const vColor = sevColors[v.severity?.toLowerCase() || 'info'];

        // Card header
        const cardY = doc.y;
        doc.rect(50, cardY, doc.page.width - 100, 25).fill(vColor);
        doc.font('Helvetica-Bold').fontSize(12).fillColor('#FFFFFF').text(`${(v.severity || 'INFO').toUpperCase()} — ${v.type || 'Unknown'}`, 60, cardY + 7);

        // Details
        let detailY = cardY + 35;
        if (v.cvss_score) {
          doc.font('Helvetica-Bold').fontSize(10).fillColor('#6B6B76').text('CVSS SCORE:', 60, detailY);
          doc.font('Helvetica').fillColor('#0F0F12').text(v.cvss_score.toFixed(1), 140, detailY);
          detailY += 15;
        }

        if (v.description) {
          doc.font('Helvetica-Bold').fontSize(10).fillColor('#6B6B76').text('DESCRIPTION:', 60, detailY);
          doc.font('Helvetica').fillColor('#0F0F12').text(v.description, 140, detailY, { width: 380 });
          detailY = doc.y + 10;
        }

        if (v.url) {
          doc.font('Helvetica-Bold').fontSize(10).fillColor('#6B6B76').text('AFFECTED URL:', 60, detailY);
          doc.font('Helvetica').fillColor('#6366F1').text(v.url, 140, detailY, { width: 380 });
          detailY = doc.y + 10;
        }

        if (v.param) {
          doc.font('Helvetica-Bold').fontSize(10).fillColor('#6B6B76').text('PARAMETER:', 60, detailY);
          doc.font('Courier-Bold').fillColor('#0F0F12').text(v.param, 140, detailY);
          detailY = doc.y + 10;
        }

        // Draw a light border around the card
        doc.rect(50, cardY, doc.page.width - 100, detailY - cardY + 10).stroke('#E8E8E2');
        doc.lineWidth(1).stroke();

        doc.y = detailY + 30; // Move down for the next vulnerability
      });
    }

    // Footer
    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      doc.font('Helvetica').fontSize(9).fillColor('#9E9EA8').text(
        `Generated by AstraNet Scanner • ${new Date().toISOString().split('T')[0]} • Page ${i + 1} of ${pages.count}`,
        50,
        doc.page.height - 40,
        { align: 'center', width: doc.page.width - 100 }
      );
    }

    doc.end();
  });
};