/**
 * Student Performance Memory tab logic
 */

import { callChat } from './api.js';
import {
  addRecord, getFilteredRecords, deleteRecord,
  getRecordStudentNames, getRecordsByStudent, addStudent, getStudents
} from './storage.js';
import { showToast } from './toast.js';
import { generateId, today, escapeHtml, copyToClipboard, debounce } from '../utils/helpers.js';
import { REVIEW_SYSTEM_PROMPT, buildReviewUserPrompt } from '../utils/prompts.js';

let lastReviewText = '';
let currentReviewStudent = '';

function updateStudentDatalist() {
  const students = getStudents();
  const datalist = document.getElementById('recordStudentNameList');
  datalist.innerHTML = students.map(s => `<option value="${escapeHtml(s.name)}">`).join('');
}

function updateReviewStudentSelect() {
  const select = document.getElementById('reviewStudentSelect');
  const names = getRecordStudentNames();
  select.innerHTML = '<option value="">请选择学生</option>' +
    names.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');

  // Show/hide review card based on whether we have records
  const reviewCard = document.getElementById('reviewGenCard');
  reviewCard.style.display = names.length > 0 ? 'block' : 'none';
}

const NATURE_ICONS = {
  '积极': '✅',
  '需改进': '⚠️',
  '中性': 'ℹ️'
};

const NATURE_TAGS = {
  '积极': 'tag-positive',
  '需改进': 'tag-improve',
  '中性': 'tag-neutral'
};

function renderRecordsList() {
  const container = document.getElementById('recordsList');
  const search = document.getElementById('reviewSearch').value.trim();
  const dateFrom = document.getElementById('filterDateFrom').value;
  const dateTo = document.getElementById('filterDateTo').value;
  const nature = document.getElementById('filterNature').value;

  const records = getFilteredRecords({ search, dateFrom, dateTo, nature });

  if (records.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📝</div>
        <p>${search || dateFrom || dateTo || nature ? '没有找到匹配的记录' : '暂无表现记录，请先在"记录表现"中添加'}</p>
      </div>
    `;
    return;
  }

  container.innerHTML = records.map(r => `
    <div class="record-card" data-id="${r.id}">
      <span class="record-icon">${NATURE_ICONS[r.nature] || 'ℹ️'}</span>
      <div class="record-body">
        <div class="record-meta">
          <strong>${escapeHtml(r.studentName)}</strong>
          ${r.studentId ? `<span>(${escapeHtml(r.studentId)}号)</span>` : ''}
          <span>${r.date || ''}</span>
          <span class="tag ${NATURE_TAGS[r.nature] || 'tag-neutral'}">${escapeHtml(r.context || '')}</span>
        </div>
        <div class="record-desc">${escapeHtml(r.description)}</div>
      </div>
      <div class="record-actions">
        <button class="btn btn-sm btn-danger delete-record-btn" data-id="${r.id}">删除</button>
      </div>
    </div>
  `).join('');

  // Bind delete buttons
  container.querySelectorAll('.delete-record-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      deleteRecord(btn.dataset.id);
      renderRecordsList();
      updateReviewStudentSelect();
      showToast('记录已删除', 'success');
    });
  });
}

export function initPerformance() {
  // Set default date to today
  document.getElementById('recordDate').value = today();

  updateStudentDatalist();
  updateReviewStudentSelect();
  renderRecordsList();

  // ========== Record Form ==========
  const recordForm = document.getElementById('recordForm');
  recordForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const studentName = document.getElementById('recordStudentName').value.trim();
    const studentId = document.getElementById('recordStudentId').value.trim();
    const date = document.getElementById('recordDate').value;
    const description = document.getElementById('recordDescription').value.trim();
    const nature = document.querySelector('input[name="recordNature"]:checked')?.value || '中性';
    const context = document.getElementById('recordContext').value;

    if (!studentName) {
      showToast('请输入学生姓名', 'warning');
      return;
    }
    if (!description) {
      showToast('请输入事件描述', 'warning');
      return;
    }

    const record = {
      id: generateId(),
      studentId,
      studentName,
      date: date || today(),
      description,
      nature,
      context,
      createdAt: Date.now()
    };

    addRecord(record);
    addStudent({ id: studentId || '', name: studentName });

    // Reset form
    document.getElementById('recordDescription').value = '';
    document.getElementById('recordDate').value = today();
    document.querySelector('input[name="recordNature"][value="积极"]').checked = true;

    updateStudentDatalist();
    updateReviewStudentSelect();
    renderRecordsList();
    showToast('记录保存成功', 'success');
  });

  // ========== Search & Filter ==========
  const debouncedRender = debounce(renderRecordsList, 300);
  document.getElementById('reviewSearch').addEventListener('input', debouncedRender);
  document.getElementById('filterDateFrom').addEventListener('change', renderRecordsList);
  document.getElementById('filterDateTo').addEventListener('change', renderRecordsList);
  document.getElementById('filterNature').addEventListener('change', renderRecordsList);

  // ========== Generate Review ==========
  document.getElementById('generateReviewBtn').addEventListener('click', async () => {
    const studentName = document.getElementById('reviewStudentSelect').value;
    const semester = document.getElementById('reviewSemester').value.trim();

    if (!studentName) {
      showToast('请选择学生', 'warning');
      return;
    }

    const records = getRecordsByStudent(studentName);
    if (records.length === 0) {
      showToast('该学生没有表现记录', 'warning');
      return;
    }

    currentReviewStudent = studentName;
    await generateReview(studentName, semester, records);
  });

  // Copy review
  document.getElementById('reviewCopyBtn').addEventListener('click', async () => {
    if (!lastReviewText) return;
    const ok = await copyToClipboard(lastReviewText);
    showToast(ok ? '已复制到剪贴板' : '复制失败', ok ? 'success' : 'error');
  });

  // Regenerate review
  document.getElementById('reviewRegenerateBtn').addEventListener('click', async () => {
    if (!currentReviewStudent) return;
    const semester = document.getElementById('reviewSemester').value.trim();
    const records = getRecordsByStudent(currentReviewStudent);
    await generateReview(currentReviewStudent, semester, records);
  });
}

async function generateReview(studentName, semester, records) {
  const btn = document.getElementById('generateReviewBtn');
  const loading = document.getElementById('reviewLoading');
  const resultBox = document.getElementById('reviewResult');
  const resultContent = document.getElementById('reviewResultContent');

  btn.disabled = true;
  btn.textContent = '生成中...';
  loading.classList.add('visible');
  resultBox.classList.remove('visible');

  try {
    const messages = [
      { role: 'system', content: REVIEW_SYSTEM_PROMPT },
      { role: 'user', content: buildReviewUserPrompt(studentName, semester, records) }
    ];

    const review = await callChat(messages, { maxTokens: 2000 });
    lastReviewText = review;

    resultContent.innerHTML = escapeHtml(review).replace(/\n/g, '<br>');
    resultBox.classList.add('visible');
    showToast('评语生成成功', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '✨ 生成期末评语';
    loading.classList.remove('visible');
  }
}
