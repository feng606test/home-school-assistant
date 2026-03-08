/**
 * Duty Schedule Generator tab logic
 * Supports: gender constraints, multi-student positions, Excel import with gender detection
 */

import { showToast } from './toast.js';
import { getWeekDateRange, escapeHtml, copyToClipboard, today } from '../utils/helpers.js';

export function initDuty() {
  document.getElementById('dutyStartDate').value = today();
  initPositionList();
  initExcelImport();
  initDutyForm();
}

// ========== Student Roster Parsing (with gender) ==========

/**
 * Parse student roster text. Supports:
 *   "1 王小明 男"  "1,李小红,女"  "1 张强"
 */
function parseStudentRoster(text) {
  const lines = text.trim().split('\n').filter(l => l.trim());
  const students = [];
  for (const line of lines) {
    const trimmed = line.trim();
    // Try: 学号 + 分隔 + 姓名 + 可选分隔 + 可选性别
    const match = trimmed.match(/^(\d+)\s*[,，\s]\s*(.+?)(?:\s*[,，\s]\s*(男|女))?\s*$/);
    if (match) {
      students.push({
        id: match[1],
        name: match[2].trim(),
        gender: match[3] || ''
      });
    }
  }
  return students;
}

// ========== Excel Import (auto-detect gender) ==========

function initExcelImport() {
  const importBtn = document.getElementById('importExcelBtn');
  const fileInput = document.getElementById('excelFileInput');

  importBtn.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        const students = parseExcelStudents(rows);
        if (students.length === 0) {
          showToast('未从文件中识别到学生数据，请检查格式', 'error');
          return;
        }

        const textarea = document.getElementById('dutyStudentList');
        textarea.value = students.map(s => `${s.id} ${s.name} ${s.gender}`).join('\n');
        showToast(`成功导入 ${students.length} 名学生（男 ${students.filter(s => s.gender === '男').length} / 女 ${students.filter(s => s.gender === '女').length}）`, 'success');
      } catch (err) {
        showToast('Excel 解析失败：' + err.message, 'error');
      }
    };
    reader.readAsArrayBuffer(file);
    fileInput.value = '';
  });
}

/**
 * Parse Excel rows into students with gender detection.
 * Strategy:
 *  1. Find header row to identify which column holds 姓名, 学号, 性别
 *  2. Read each data row using detected column mapping
 *  3. Fallback: col0=序号, col1=姓名, col2=学号, col3=性别
 */
function parseExcelStudents(rows) {
  const students = [];

  // Step 1: detect column mapping from header row
  let colId = 0, colName = 1, colStudentId = -1, colGender = -1;
  let headerRowIdx = -1;

  for (let i = 0; i < Math.min(rows.length, 5); i++) {
    const row = rows[i];
    if (!row) continue;
    const cells = row.map(c => String(c ?? '').trim());
    // Look for a row that contains "姓名" or "序号"
    const nameIdx = cells.findIndex(c => c.includes('姓名'));
    const idIdx = cells.findIndex(c => c === '序号');
    if (nameIdx !== -1 || idIdx !== -1) {
      headerRowIdx = i;
      if (idIdx !== -1) colId = idIdx;
      if (nameIdx !== -1) colName = nameIdx;
      // Find 学号 column
      const studentIdIdx = cells.findIndex(c => c === '学号');
      if (studentIdIdx !== -1) colStudentId = studentIdIdx;
      // Find 性别 column
      const genderIdx = cells.findIndex(c => c.includes('性别'));
      if (genderIdx !== -1) {
        colGender = genderIdx;
      } else {
        // Also check if any cell contains just "男" or "女" as part of header
        for (let j = 0; j < cells.length; j++) {
          if (j !== colName && (cells[j] === '男' || cells[j] === '女')) {
            colGender = j;
            break;
          }
        }
      }
      break;
    }
  }

  // If no 性别 column found from header, check if last column of data rows contains 男/女
  if (colGender === -1 && rows.length > 2) {
    const sampleRow = rows[headerRowIdx + 1] || rows[2];
    if (sampleRow) {
      const lastCol = sampleRow.length - 1;
      const lastVal = String(sampleRow[lastCol] ?? '').trim();
      if (lastVal === '男' || lastVal === '女') {
        colGender = lastCol;
      }
    }
  }

  // Step 2: parse data rows
  const startRow = headerRowIdx >= 0 ? headerRowIdx + 1 : 1;
  for (let i = startRow; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 2) continue;

    const rawId = row[colId];
    const rawName = String(row[colName] ?? '').trim();
    if (!rawName) continue;

    const id = parseInt(parseFloat(rawId));
    if (isNaN(id) || id <= 0) continue;

    // Use 学号 column if available, otherwise use 序号
    let studentId = String(id);
    if (colStudentId !== -1 && row[colStudentId] != null) {
      const sid = parseInt(parseFloat(row[colStudentId]));
      if (!isNaN(sid) && sid > 0) studentId = String(sid);
    }

    // Read gender
    let gender = '';
    if (colGender !== -1 && row[colGender] != null) {
      const g = String(row[colGender]).trim();
      if (g === '男' || g === '女') gender = g;
    }

    students.push({ id: studentId, name: rawName, gender });
  }

  return students;
}

// ========== Dynamic Position List ==========

function createPositionItemHTML(name = '', count = 1, gender = '') {
  return `
    <input type="text" class="form-input position-name" value="${escapeHtml(name)}" placeholder="岗位名称">
    <input type="number" class="form-input position-count" value="${count}" min="1" max="10" title="人数">
    <select class="form-select position-gender" title="性别要求">
      <option value="" ${gender === '' ? 'selected' : ''}>不限</option>
      <option value="男" ${gender === '男' ? 'selected' : ''}>男生</option>
      <option value="女" ${gender === '女' ? 'selected' : ''}>女生</option>
    </select>
    <button type="button" class="btn-remove" title="删除">&times;</button>
  `;
}

function initPositionList() {
  const addBtn = document.getElementById('addPositionBtn');

  addBtn.addEventListener('click', () => {
    const list = document.getElementById('positionList');
    const item = document.createElement('div');
    item.className = 'position-item';
    item.innerHTML = createPositionItemHTML();
    list.appendChild(item);
    item.querySelector('.position-name').focus();
  });

  document.getElementById('positionList').addEventListener('click', (e) => {
    if (e.target.classList.contains('btn-remove')) {
      const items = document.querySelectorAll('#positionList .position-item');
      if (items.length <= 1) {
        showToast('至少需要保留一个岗位', 'warning');
        return;
      }
      e.target.closest('.position-item').remove();
    }
  });
}

// ========== Get Positions from DOM ==========

function getPositions() {
  const items = document.querySelectorAll('#positionList .position-item');
  const positions = [];
  items.forEach(item => {
    const name = item.querySelector('.position-name').value.trim();
    const count = parseInt(item.querySelector('.position-count').value) || 1;
    const gender = item.querySelector('.position-gender').value;
    if (name) {
      positions.push({ name, count, gender });
    }
  });
  return positions;
}

// ========== Parse Special Requirements ==========

function parseSpecialRequirements(text) {
  if (!text.trim()) return [];
  const rules = [];
  const lines = text.trim().split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/(.+?)\s*(?:不安排|不做|不要|不分配|不负责)\s*(.+)/);
    if (match) {
      rules.push({ studentName: match[1].trim(), excludePosition: match[2].trim() });
    }
  }
  return rules;
}

// ========== Fair Rotation Algorithm (with gender + multi-student) ==========

function generateSchedule(students, positions, weekCount, startDate, rules) {
  // Build exclusion map
  const excludeMap = {};
  for (const rule of rules) {
    if (!excludeMap[rule.studentName]) excludeMap[rule.studentName] = new Set();
    excludeMap[rule.studentName].add(rule.excludePosition);
  }

  // Split students by gender
  const maleStudents = students.filter(s => s.gender === '男');
  const femaleStudents = students.filter(s => s.gender === '女');
  const allStudents = students;

  // Track global assignment counts per student to ensure fairness
  const assignmentCounts = {};
  students.forEach(s => { assignmentCounts[s.id] = 0; });

  const weeks = [];

  for (let w = 0; w < weekCount; w++) {
    const dateRange = getWeekDateRange(startDate, w);
    const weekAssignments = [];
    const assignedThisWeek = new Set();

    for (const pos of positions) {
      // Determine candidate pool based on gender requirement
      let pool;
      if (pos.gender === '男') pool = maleStudents;
      else if (pos.gender === '女') pool = femaleStudents;
      else pool = allStudents;

      // Sort candidates by: least assigned globally -> then by a rotating offset for fairness
      const candidates = pool
        .filter(s => {
          if (assignedThisWeek.has(s.id)) return false;
          if (excludeMap[s.name]?.has(pos.name)) return false;
          return true;
        })
        .sort((a, b) => {
          const diff = assignmentCounts[a.id] - assignmentCounts[b.id];
          if (diff !== 0) return diff;
          // Use week-based rotation to break ties
          const aIdx = pool.indexOf(a);
          const bIdx = pool.indexOf(b);
          const aRotated = (aIdx + w * 3) % pool.length;
          const bRotated = (bIdx + w * 3) % pool.length;
          return aRotated - bRotated;
        });

      // Pick top N students for this position
      const picked = candidates.slice(0, pos.count);

      // If not enough candidates (all assigned this week), relax the "already assigned" constraint
      if (picked.length < pos.count) {
        const relaxed = pool
          .filter(s => {
            if (excludeMap[s.name]?.has(pos.name)) return false;
            // Allow already-assigned students, but prefer unassigned
            return !picked.find(p => p.id === s.id);
          })
          .sort((a, b) => assignmentCounts[a.id] - assignmentCounts[b.id]);

        for (const s of relaxed) {
          if (picked.length >= pos.count) break;
          picked.push(s);
        }
      }

      for (const student of picked) {
        weekAssignments.push({
          position: pos.name,
          studentId: student.id,
          studentName: student.name,
          studentGender: student.gender
        });
        assignedThisWeek.add(student.id);
        assignmentCounts[student.id]++;
      }
    }

    weeks.push({
      weekNumber: w + 1,
      startDate: dateRange.start,
      endDate: dateRange.end,
      assignments: weekAssignments
    });
  }

  return weeks;
}

// ========== Render Schedule ==========

function renderSchedule(weeks, positions) {
  const container = document.getElementById('dutyResultContent');
  let html = '';

  for (const week of weeks) {
    html += `<div class="duty-week">
      <div class="duty-week-title">第${week.weekNumber}周（${week.startDate} ~ ${week.endDate}）</div>
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>值日岗位</th>
              <th>要求</th>
              <th>值日学生</th>
            </tr>
          </thead>
          <tbody>`;

    // Group assignments by position
    const grouped = {};
    for (const a of week.assignments) {
      if (!grouped[a.position]) grouped[a.position] = [];
      grouped[a.position].push(a);
    }

    for (const pos of positions) {
      const assigns = grouped[pos.name] || [];
      const genderLabel = pos.gender === '男' ? '男生' : pos.gender === '女' ? '女生' : '不限';
      const studentsStr = assigns.map(a => `${a.studentName}（${a.studentId}号）`).join('、');

      html += `<tr>
        <td>${escapeHtml(pos.name)}</td>
        <td><span class="tag ${pos.gender === '男' ? 'tag-neutral' : pos.gender === '女' ? 'tag-positive' : 'tag-improve'}">${genderLabel}×${pos.count}</span></td>
        <td>${escapeHtml(studentsStr)}</td>
      </tr>`;
    }

    html += `</tbody></table></div></div>`;
  }

  container.innerHTML = html;
}

// ========== Export as Text ==========

function scheduleToText(weeks, positions) {
  let text = '';
  for (const week of weeks) {
    text += `【第${week.weekNumber}周】${week.startDate} ~ ${week.endDate}\n`;

    const grouped = {};
    for (const a of week.assignments) {
      if (!grouped[a.position]) grouped[a.position] = [];
      grouped[a.position].push(a);
    }

    for (const pos of positions) {
      const assigns = grouped[pos.name] || [];
      const studentsStr = assigns.map(a => `${a.studentName}（${a.studentId}号）`).join('、');
      text += `  ${pos.name}：${studentsStr}\n`;
    }
    text += '\n';
  }
  return text.trim();
}

// ========== Form Handling ==========

let lastScheduleWeeks = null;
let lastPositions = null;

function initDutyForm() {
  const form = document.getElementById('dutyForm');
  const resultBox = document.getElementById('dutyResult');

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const studentListText = document.getElementById('dutyStudentList').value.trim();
    const positions = getPositions();
    const weekCount = parseInt(document.getElementById('dutyWeeks').value) || 4;
    const startDate = document.getElementById('dutyStartDate').value || today();
    const specialReqsText = document.getElementById('dutySpecialReqs').value;

    if (!studentListText) {
      showToast('请输入学生名单', 'warning');
      return;
    }

    const students = parseStudentRoster(studentListText);
    if (students.length === 0) {
      showToast('无法解析学生名单，请检查格式', 'error');
      return;
    }

    if (positions.length === 0) {
      showToast('请至少添加一个值日岗位', 'warning');
      return;
    }

    // Check gender data availability
    const totalNeeded = positions.reduce((sum, p) => sum + p.count, 0);
    const maleNeeded = positions.filter(p => p.gender === '男').reduce((sum, p) => sum + p.count, 0);
    const femaleNeeded = positions.filter(p => p.gender === '女').reduce((sum, p) => sum + p.count, 0);
    const maleCount = students.filter(s => s.gender === '男').length;
    const femaleCount = students.filter(s => s.gender === '女').length;

    if (maleNeeded > 0 && maleCount === 0) {
      showToast('名单中未识别到男生，请在名单中标注性别（如：1 张三 男）', 'warning');
      return;
    }
    if (femaleNeeded > 0 && femaleCount === 0) {
      showToast('名单中未识别到女生，请在名单中标注性别（如：1 李四 女）', 'warning');
      return;
    }

    const rules = parseSpecialRequirements(specialReqsText);
    const weeks = generateSchedule(students, positions, weekCount, startDate, rules);
    lastScheduleWeeks = weeks;
    lastPositions = positions;

    renderSchedule(weeks, positions);
    resultBox.classList.add('visible');
    showToast(`值日表生成成功（每周 ${totalNeeded} 人次）`, 'success');
  });

  document.getElementById('dutyCopyBtn').addEventListener('click', async () => {
    if (!lastScheduleWeeks || !lastPositions) return;
    const text = scheduleToText(lastScheduleWeeks, lastPositions);
    const ok = await copyToClipboard(text);
    showToast(ok ? '已复制到剪贴板' : '复制失败', ok ? 'success' : 'error');
  });

  document.getElementById('dutyRegenerateBtn').addEventListener('click', () => {
    form.dispatchEvent(new Event('submit'));
  });
}
