// ── Download Report as PDF ───────────────────────────────────
// Uses jsPDF + autotable (loaded in calculator.html)

let lastResult   = null;
let lastTab      = 'frequency';
let lastDataInfo = '';

// Called from app.js after each successful calculation
function storeResult(tab, result, dataInfo) {
  lastTab      = tab;
  lastResult   = result;
  lastDataInfo = dataInfo || '';
  const btn = document.getElementById('dl-btn');
  if (btn) btn.disabled = false;
}

function downloadReport() {
  if (!lastResult) { alert('Please calculate something first!'); return; }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const NAVY  = [10,  22,  40];
  const GOLD  = [201, 168, 76];
  const WHITE = [255, 255, 255];
  const GRAY  = [100, 100, 100];

  let y = 0;

  // ── Header band ───────────────────────────────────────────
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, 210, 38, 'F');

  doc.setFontSize(16);
  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.text('StatIQ — Statistics Calculator', 105, 13, { align: 'center' });

  doc.setFontSize(9);
  doc.setTextColor(...WHITE);
  doc.setFont('helvetica', 'normal');
  doc.text('National Engineering College · Dept. of AI & Data Science', 105, 20, { align: 'center' });
  doc.text('Fundamentals of Data Science and Analytics · Course Code: 23AD46C', 105, 26, { align: 'center' });
  doc.text('Course Coordinator: Dr. J. Naskath · Associate Professor / AI&DS', 105, 32, { align: 'center' });

  y = 44;

  // ── Report title ──────────────────────────────────────────
  const tabNames = {
    frequency: 'Frequency Distribution',
    averages:  'Averages & Central Tendency',
    variability: 'Variability & IQR',
    outliers:  'Outlier Analysis',
    normal:    'Normal Distribution',
    zscores:   'Z-Scores',
    correlation: 'Correlation Analysis',
    regression: 'Linear Regression',
    multiregression: 'Multiple Regression',
  };

  doc.setFillColor(...GOLD);
  doc.rect(14, y - 4, 182, 10, 'F');
  doc.setTextColor(...NAVY);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Report: ${tabNames[lastTab] || lastTab}`, 16, y + 2);
  y += 12;

  // Date + data info
  doc.setFontSize(8);
  doc.setTextColor(...GRAY);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, y);
  if (lastDataInfo) doc.text(`Data: ${lastDataInfo.substring(0, 80)}`, 14, y + 5);
  y += 12;

  // ── Results table ─────────────────────────────────────────
  const r = lastResult;

  if (lastTab === 'frequency' && r.bins) {
    addTable(doc, y,
      ['Interval', 'Frequency', 'Relative %', 'Cumulative', 'Cumulative %'],
      r.bins.map(b => [b.interval, b.frequency, `${b.relativeFreq}%`, b.cumulativeFreq, `${b.cumulativePct}%`])
    );
    y += r.bins.length * 7 + 20;
    addMetrics(doc, y, [
      ['n (count)', r.n], ['Min', fmt(r.min)], ['Max', fmt(r.max)], ['Bin width', fmt(r.binWidth)]
    ]);

  } else if (lastTab === 'averages') {
    addMetrics(doc, y, [
      ['Mean (x̄)',  fmt(r.mean)],
      ['Median',    fmt(r.median)],
      ['Mode',      (r.mode||[]).join(', ')],
      ['n',         r.n],
      ['Min',       fmt(r.min)],
      ['Max',       fmt(r.max)],
      ['Skewness',  fmt(r.skewness, 4)],
      ['Kurtosis',  fmt(r.kurtosis, 4)],
      ['Shape',     r.shape],
    ]);

  } else if (lastTab === 'variability') {
    addMetrics(doc, y, [
      ['Range',        fmt(r.range)],
      ['Variance s²',  fmt(r.variance)],
      ['Std Dev s',    fmt(r.stdDev)],
      ['CV',           `${fmt(r.cv)}%`],
      ['Q1',           fmt(r.q1)],
      ['Q3',           fmt(r.q3)],
      ['IQR',          fmt(r.iqr)],
      ['Lower fence',  fmt(r.lowerFence)],
      ['Upper fence',  fmt(r.upperFence)],
    ]);

  } else if (lastTab === 'outliers') {
    addMetrics(doc, y, [
      ['Outliers found', r.count],
      ['Lower fence',    fmt(r.lowerFence)],
      ['Upper fence',    fmt(r.upperFence)],
      ['Mean',           fmt(r.mean)],
      ['Std Dev',        fmt(r.stdDev)],
    ]);
    y += 60;
    if (r.details) {
      addTable(doc, y,
        ['#', 'Value', 'Z-score', 'IQR test', 'Status'],
        r.details.map(d => [d.index, fmt(d.value), fmt(d.zScore,3), d.iqrOutlier?'Outside':'Within', d.isOutlier?'OUTLIER':'Normal'])
      );
    }

  } else if (lastTab === 'normal') {
    addMetrics(doc, y, [
      ['Z-score',     fmt(r.z, 4)],
      ['P(X ≤ val)',  `${fmt(r.pBelow*100)}%`],
      ['P(X > val)',  `${fmt(r.pAbove*100)}%`],
      ['Percentile',  `${fmt(r.percentile, 1)}th`],
    ]);

  } else if (lastTab === 'zscores') {
    addMetrics(doc, y, [
      ['Mean',    fmt(r.mean)],
      ['Std Dev', fmt(r.stdDev)],
    ]);
    y += 40;
    if (r.zScores) {
      addTable(doc, y,
        ['#', 'Value', 'Z-score', 'Percentile', 'Status'],
        r.zScores.map(z => [z.index, fmt(z.value), fmt(z.zScore,3), `${fmt(z.percentile,1)}th`,
          Math.abs(z.zScore)>3?'Extreme':Math.abs(z.zScore)>2?'Unusual':'Normal'])
      );
    }

  } else if (lastTab === 'correlation') {
    addMetrics(doc, y, [
      ['Pearson r',    fmt(r.pearsonR, 4)],
      ['Spearman ρ',   fmt(r.spearmanR, 4)],
      ['R²',           `${fmt(r.r2*100)}%`],
      ['t-statistic',  fmt(r.tStatistic, 3)],
      ['Interpretation', r.interpretation],
    ]);

  } else if (lastTab === 'regression') {
    addMetrics(doc, y, [
      ['Slope (b)',    fmt(r.slope, 4)],
      ['Intercept',   fmt(r.intercept, 4)],
      ['R²',          `${fmt(r.r2*100)}%`],
      ['Pearson r',   fmt(r.r, 4)],
      ['SEE',         fmt(r.see, 4)],
      ['Equation',    r.equation],
    ]);
    y += 80;
    if (r.pairs) {
      addTable(doc, y,
        ['#', 'X', 'Y actual', 'Ŷ predicted', 'Residual'],
        r.pairs.map((p,i) => [i+1, fmt(p.x), fmt(p.y), fmt(p.predicted,4), fmt(p.residual,4)])
      );
    }

  } else if (lastTab === 'multiregression') {
    addMetrics(doc, y, [
      ['R²',          `${fmt(r.r2*100)}%`],
      ['Adjusted R²', `${fmt(r.adjR2*100)}%`],
      ['SEE',         fmt(r.see, 4)],
      ['Equation',    r.equation],
    ]);
    y += 60;
    if (r.coefficients) {
      addTable(doc, y,
        ['Predictor', 'Coefficient'],
        r.coefficients.map(c => [c.label, fmt(c.value, 4)])
      );
    }
  }

  // ── Footer ────────────────────────────────────────────────
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFillColor(...NAVY);
    doc.rect(0, 285, 210, 12, 'F');
    doc.setFontSize(7);
    doc.setTextColor(...GOLD);
    doc.text('StatIQ · National Engineering College · Developed by Harshitha A, Kayal Vili R K, Divya Darshini S, Khiruthika Sundari S', 105, 292, { align: 'center' });
    doc.setTextColor(150, 150, 150);
    doc.text(`Page ${i} of ${pageCount}`, 196, 292, { align: 'right' });
  }

  doc.save(`StatIQ_${tabNames[lastTab]||lastTab}_Report.pdf`);
}

function addMetrics(doc, y, pairs) {
  const cols = [];
  const rows = [];
  for (let i = 0; i < pairs.length; i += 2) {
    const left  = pairs[i];
    const right = pairs[i + 1] || ['', ''];
    cols.push([left[0], String(left[1]), right[0], String(right[1])]);
  }
  doc.autoTable({
    startY: y,
    head: [['Metric', 'Value', 'Metric', 'Value']],
    body: cols,
    margin: { left: 14, right: 14 },
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [10, 22, 40], textColor: [201, 168, 76], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 244, 240] },
    columnStyles: { 0: { fontStyle: 'bold', textColor: [80,80,80] }, 2: { fontStyle: 'bold', textColor: [80,80,80] } },
  });
}

function addTable(doc, y, headers, rows) {
  doc.autoTable({
    startY: y,
    head: [headers],
    body: rows,
    margin: { left: 14, right: 14 },
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [10, 22, 40], textColor: [201, 168, 76], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 244, 240] },
  });
}

function fmt(v, d = 2) {
  if (v === undefined || v === null) return '—';
  const n = parseFloat(v);
  if (isNaN(n)) return String(v);
  return n.toFixed(d);
}
