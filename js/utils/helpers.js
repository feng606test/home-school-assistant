/**
 * General utility helpers
 */

/** Generate a short unique ID */
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** Format Date to YYYY-MM-DD */
export function formatDate(date) {
  if (typeof date === 'string') date = new Date(date);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Get today's date string */
export function today() {
  return formatDate(new Date());
}

/** Escape HTML to prevent XSS */
export function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/** Simple markdown-like formatting for AI replies */
export function formatReply(text) {
  let html = escapeHtml(text);
  // Bold
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // Line breaks
  html = html.replace(/\n/g, '<br>');
  // Bullet lists (lines starting with - )
  html = html.replace(/^- (.+)/gm, '• $1');
  return html;
}

/** Copy text to clipboard */
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}

/** Trigger file download */
export function downloadFile(content, filename, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Debounce function */
export function debounce(fn, delay = 300) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * Parse student roster text into array of {id, name}
 * Supports formats:
 *   "1 王小明"  "1,王小明"  "1, 王小明"  "1，王小明"
 */
export function parseStudentRoster(text) {
  const lines = text.trim().split('\n').filter(l => l.trim());
  const students = [];
  for (const line of lines) {
    const trimmed = line.trim();
    // Try splitting by various delimiters
    const match = trimmed.match(/^(\d+)\s*[,，\s]\s*(.+)$/);
    if (match) {
      students.push({ id: match[1], name: match[2].trim() });
    }
  }
  return students;
}

/**
 * Calculate week date range (Mon-Fri) given a start date and week offset
 */
export function getWeekDateRange(startDateStr, weekOffset) {
  const start = new Date(startDateStr);
  // Adjust to Monday if needed
  const day = start.getDay();
  const mondayOffset = day === 0 ? 1 : (day === 1 ? 0 : -(day - 1));
  const monday = new Date(start);
  monday.setDate(monday.getDate() + mondayOffset + weekOffset * 7);
  const friday = new Date(monday);
  friday.setDate(friday.getDate() + 4);
  return {
    start: formatDate(monday),
    end: formatDate(friday)
  };
}
