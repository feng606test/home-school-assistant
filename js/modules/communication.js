/**
 * Home-School Communication tab logic
 */

import { callChat } from './api.js';
import { addStudent, getStudents } from './storage.js';
import { showToast } from './toast.js';
import { copyToClipboard, escapeHtml } from '../utils/helpers.js';
import { COMMUNICATION_SYSTEM_PROMPT, buildCommunicationUserPrompt } from '../utils/prompts.js';

let lastReplyText = '';

function updateStudentNameList() {
  const datalist = document.getElementById('studentNameList');
  const students = getStudents();
  datalist.innerHTML = students.map(s => `<option value="${escapeHtml(s.name)}">`).join('');
}

export function initCommunication() {
  const form = document.getElementById('commForm');
  const submitBtn = document.getElementById('commSubmitBtn');
  const loading = document.getElementById('commLoading');
  const resultBox = document.getElementById('commResult');
  const resultContent = document.getElementById('commResultContent');

  updateStudentNameList();

  async function generate() {
    const parentMessage = document.getElementById('parentMessage').value.trim();
    const studentName = document.getElementById('commStudentName').value.trim();
    const studentId = document.getElementById('commStudentId').value.trim();
    const classInfo = document.getElementById('commClassInfo').value.trim();
    const issueType = document.querySelector('input[name="issueType"]:checked')?.value || '';

    // Validation
    if (!parentMessage) {
      showToast('请输入家长消息内容', 'warning');
      document.getElementById('parentMessage').focus();
      return;
    }
    if (!studentName) {
      showToast('请输入学生姓名', 'warning');
      document.getElementById('commStudentName').focus();
      return;
    }

    // Show loading
    submitBtn.disabled = true;
    submitBtn.textContent = '生成中...';
    loading.classList.add('visible');
    resultBox.classList.remove('visible');

    try {
      const messages = [
        { role: 'system', content: COMMUNICATION_SYSTEM_PROMPT },
        { role: 'user', content: buildCommunicationUserPrompt(parentMessage, studentName, classInfo, issueType) }
      ];

      const reply = await callChat(messages);
      lastReplyText = reply;

      resultContent.innerHTML = escapeHtml(reply).replace(/\n/g, '<br>');
      resultBox.classList.add('visible');

      // Auto-save student
      if (studentName) {
        addStudent({ id: studentId || '', name: studentName });
        updateStudentNameList();
      }

      showToast('回复生成成功', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '✨ 生成回复';
      loading.classList.remove('visible');
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    generate();
  });

  // Copy button
  document.getElementById('commCopyBtn').addEventListener('click', async () => {
    if (!lastReplyText) return;
    const ok = await copyToClipboard(lastReplyText);
    showToast(ok ? '已复制到剪贴板' : '复制失败，请手动选择复制', ok ? 'success' : 'error');
  });

  // Regenerate button
  document.getElementById('commRegenerateBtn').addEventListener('click', () => {
    generate();
  });
}
