// ── File Upload Handler (CSV + PDF) ─────────────────────────
// Parses CSV or PDF files and extracts numeric data into the
// data input textarea so the user can calculate immediately.

function setupFileUpload() {
  const input = document.getElementById('file-upload-input');
  if (!input) return;
  input.addEventListener('change', handleFileUpload);
}

async function handleFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const ext  = file.name.split('.').pop().toLowerCase();
  const label = document.getElementById('upload-label');
  label.textContent = `⏳ Reading ${file.name}...`;

  try {
    if (ext === 'csv') {
      await handleCSV(file);
    } else if (ext === 'pdf') {
      await handlePDF(file);
    } else if (ext === 'txt') {
      await handleTXT(file);
    } else {
      showUploadError('Unsupported file. Please upload CSV, TXT or PDF.');
      return;
    }
    label.textContent = `✅ ${file.name} loaded!`;
  } catch (err) {
    showUploadError('Could not read file: ' + err.message);
    label.textContent = '❌ Error reading file';
  }

  // Reset input so same file can be re-uploaded
  e.target.value = '';
}

// ── CSV handler ───────────────────────────────────────────────
async function handleCSV(file) {
  const text = await file.text();
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  const numbers = [];

  // Try to detect which column has numeric data
  lines.forEach((line, i) => {
    const cells = line.split(/[,;\t]/);
    cells.forEach(cell => {
      const clean = cell.trim().replace(/[^0-9.\-]/g, '');
      const num   = parseFloat(clean);
      if (!isNaN(num) && clean !== '') numbers.push(num);
    });
  });

  if (numbers.length === 0) {
    showUploadError('No numeric data found in CSV file.');
    return;
  }

  setDataAndShowPreview(numbers, `CSV: ${file.name} (${numbers.length} values)`);
}

// ── TXT handler ───────────────────────────────────────────────
async function handleTXT(file) {
  const text    = await file.text();
  const numbers = [];
  const matches = text.match(/-?\d+(\.\d+)?/g) || [];
  matches.forEach(m => {
    const n = parseFloat(m);
    if (!isNaN(n)) numbers.push(n);
  });

  if (numbers.length === 0) {
    showUploadError('No numeric data found in TXT file.');
    return;
  }

  setDataAndShowPreview(numbers, `TXT: ${file.name} (${numbers.length} values)`);
}

// ── PDF handler ───────────────────────────────────────────────
async function handlePDF(file) {
  // Dynamically load PDF.js
  if (!window.pdfjsLib) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  const arrayBuffer = await file.arrayBuffer();
  const pdf         = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let   allText     = '';

  for (let p = 1; p <= Math.min(pdf.numPages, 10); p++) {
    const page    = await pdf.getPage(p);
    const content = await page.getTextContent();
    allText += content.items.map(i => i.str).join(' ') + ' ';
  }

  const matches = allText.match(/-?\d+(\.\d+)?/g) || [];
  const numbers = [];
  matches.forEach(m => {
    const n = parseFloat(m);
    if (!isNaN(n) && Math.abs(n) < 1e9) numbers.push(n);
  });

  if (numbers.length === 0) {
    showUploadError('No numeric data found in PDF. Make sure the PDF contains readable text (not a scanned image).');
    return;
  }

  // Show column selector if many numbers found
  if (numbers.length > 50) {
    showColumnSelector(numbers, file.name);
  } else {
    setDataAndShowPreview(numbers, `PDF: ${file.name} (${numbers.length} values)`);
  }
}

// ── Column selector (for large datasets) ─────────────────────
function showColumnSelector(numbers, filename) {
  const preview = document.getElementById('upload-preview');
  preview.style.display = 'block';
  preview.innerHTML = `
    <div style="font-size:12px;color:var(--text2);margin-bottom:8px">
      Found <strong>${numbers.length}</strong> numbers in ${filename}.
      Select how many to use:
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${[10,20,50,100,'All'].map(n => `
        <button onclick="useNumbers(${n==='All'?numbers.length:n})" 
          style="padding:4px 12px;border:1px solid var(--border);border-radius:16px;background:#fafaf8;cursor:pointer;font-size:12px">
          First ${n}
        </button>`).join('')}
    </div>
    <div style="font-size:11px;color:var(--text2);margin-top:6px">
      Preview: ${numbers.slice(0,10).join(', ')}${numbers.length>10?'...':''}
    </div>`;

  window._uploadedNumbers = numbers;
}

window.useNumbers = function(n) {
  const numbers = (window._uploadedNumbers || []).slice(0, n);
  setDataAndShowPreview(numbers, `${numbers.length} values selected`);
};

// ── Set data into textarea + show preview ─────────────────────
function setDataAndShowPreview(numbers, info) {
  const textarea = document.getElementById('data-input');
  if (!textarea) return;

  textarea.value = numbers.join(', ');

  const preview = document.getElementById('upload-preview');
  if (preview) {
    preview.style.display = 'block';
    preview.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
        <span style="font-size:12px;color:var(--text2)">
          ✅ <strong>${numbers.length}</strong> values loaded from ${info}
        </span>
        <button onclick="calculate()" 
          style="padding:6px 16px;background:var(--primary);color:#fff;border:none;border-radius:16px;cursor:pointer;font-size:12px;font-weight:600">
          Calculate Now ▶
        </button>
      </div>
      <div style="font-size:11px;color:var(--text2);margin-top:4px">
        Preview: ${numbers.slice(0,15).join(', ')}${numbers.length>15?'...':''}
      </div>`;
  }
}

function showUploadError(msg) {
  const preview = document.getElementById('upload-preview');
  if (preview) {
    preview.style.display = 'block';
    preview.innerHTML = `<span style="color:#E24B4A;font-size:12px">❌ ${msg}</span>`;
  }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s    = document.createElement('script');
    s.src      = src;
    s.onload   = resolve;
    s.onerror  = reject;
    document.head.appendChild(s);
  });
}

// Init when DOM ready
document.addEventListener('DOMContentLoaded', setupFileUpload);
