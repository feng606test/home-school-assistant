/**
 * Settings page logic
 */

import { getSettings, saveSettings, exportAllData, importAllData, clearAllData } from './storage.js';
import { testConnection } from './api.js';
import { showToast } from './toast.js';
import { downloadFile, formatDate } from '../utils/helpers.js';
import { showConfirm } from './modal.js';

function updateApiStatus(connected) {
  const dot = document.getElementById('apiStatusDot');
  const text = document.getElementById('apiStatusText');
  if (connected) {
    dot.className = 'api-status-dot connected';
    text.textContent = '已连接';
  } else {
    dot.className = 'api-status-dot disconnected';
    text.textContent = '未连接';
  }
}

export function initSettings() {
  const settings = getSettings();

  // Populate form
  const baseUrlInput = document.getElementById('settingsBaseUrl');
  const apiKeyInput = document.getElementById('settingsApiKey');
  const modelInput = document.getElementById('settingsModel');
  const classNameInput = document.getElementById('settingsClassName');

  // Default values for first-time users
  baseUrlInput.value = settings.baseUrl || 'https://dashscope.aliyuncs.com/compatible-mode/v1';
  apiKeyInput.value = settings.apiKey || '';
  modelInput.value = settings.modelName || 'qwen-plus';
  classNameInput.value = settings.className || '';

  // Update API status indicator
  if (settings.apiKey) {
    const dot = document.getElementById('apiStatusDot');
    dot.className = 'api-status-dot';
    document.getElementById('apiStatusText').textContent = '已配置';
  }

  // Toggle API key visibility
  document.getElementById('toggleApiKey').addEventListener('click', () => {
    const type = apiKeyInput.type === 'password' ? 'text' : 'password';
    apiKeyInput.type = type;
  });

  // Save settings
  document.getElementById('saveSettingsBtn').addEventListener('click', () => {
    const newSettings = {
      baseUrl: baseUrlInput.value.trim(),
      apiKey: apiKeyInput.value.trim(),
      modelName: modelInput.value.trim(),
      className: classNameInput.value.trim()
    };
    saveSettings(newSettings);

    // Also update class info in communication form
    const commClassInput = document.getElementById('commClassInfo');
    if (commClassInput && !commClassInput.value && newSettings.className) {
      commClassInput.value = newSettings.className;
    }

    showToast('配置已保存', 'success');
  });

  // Test connection
  document.getElementById('testConnectionBtn').addEventListener('click', async () => {
    const btn = document.getElementById('testConnectionBtn');
    btn.disabled = true;
    btn.textContent = '测试中...';

    // Save first
    const newSettings = {
      baseUrl: baseUrlInput.value.trim(),
      apiKey: apiKeyInput.value.trim(),
      modelName: modelInput.value.trim(),
      className: classNameInput.value.trim()
    };
    saveSettings(newSettings);

    try {
      await testConnection();
      updateApiStatus(true);
      showToast('连接成功！', 'success');
    } catch (err) {
      updateApiStatus(false);
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '🔗 测试连接';
    }
  });

  // Export data
  document.getElementById('exportDataBtn').addEventListener('click', () => {
    const data = exportAllData();
    const json = JSON.stringify(data, null, 2);
    const filename = `家校助手_数据备份_${formatDate(new Date())}.json`;
    downloadFile(json, filename);
    showToast('数据已导出', 'success');
  });

  // Import data
  const importFileInput = document.getElementById('importFileInput');
  document.getElementById('importDataBtn').addEventListener('click', () => {
    importFileInput.click();
  });

  importFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const jsonData = JSON.parse(evt.target.result);
        const confirmed = await showConfirm(
          '导入数据',
          '导入将覆盖现有数据（API Key 不受影响），确定继续吗？'
        );
        if (confirmed) {
          importAllData(jsonData);
          showToast('数据导入成功，页面即将刷新', 'success');
          setTimeout(() => location.reload(), 1500);
        }
      } catch (err) {
        showToast('导入失败：' + err.message, 'error');
      }
    };
    reader.readAsText(file);
    // Reset file input so the same file can be imported again
    importFileInput.value = '';
  });

  // Clear data
  document.getElementById('clearDataBtn').addEventListener('click', async () => {
    const confirmed = await showConfirm(
      '清除所有数据',
      '此操作将删除所有学生记录、值日表和设置（不可恢复），确定吗？'
    );
    if (confirmed) {
      clearAllData();
      showToast('数据已清除，页面即将刷新', 'success');
      setTimeout(() => location.reload(), 1500);
    }
  });

  // Auto-fill class info in communication form
  if (settings.className) {
    const commClassInput = document.getElementById('commClassInfo');
    if (commClassInput && !commClassInput.value) {
      commClassInput.value = settings.className;
    }
  }
}
