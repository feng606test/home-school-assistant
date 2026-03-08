/**
 * AI API call layer - OpenAI-compatible Chat Completions
 */

import { getSettings } from './storage.js';

/**
 * Call AI Chat Completions API
 * @param {Array<{role: string, content: string}>} messages
 * @param {Object} options
 * @returns {Promise<string>} - Generated text
 */
export async function callChat(messages, options = {}) {
  const settings = getSettings();

  if (!settings.apiKey) {
    throw new Error('请先在设置页面配置 API Key');
  }

  if (!settings.baseUrl) {
    throw new Error('请先在设置页面配置 API Base URL');
  }

  const { temperature = 0.7, maxTokens = 1500 } = options;

  // Normalize base URL - remove trailing slash
  let baseUrl = settings.baseUrl.replace(/\/+$/, '');

  const url = `${baseUrl}/chat/completions`;

  const body = {
    model: settings.modelName || 'gpt-3.5-turbo',
    messages,
    temperature,
    max_tokens: maxTokens
  };

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify(body)
    });
  } catch (err) {
    throw new Error('网络连接失败，请检查网络和 API 地址是否正确');
  }

  if (!response.ok) {
    let errorMsg = `API 请求失败 (${response.status})`;
    try {
      const errData = await response.json();
      if (errData.error?.message) {
        errorMsg = errData.error.message;
      }
    } catch { /* ignore parse errors */ }

    if (response.status === 401) {
      throw new Error('API Key 无效，请检查配置');
    } else if (response.status === 429) {
      throw new Error('请求过于频繁，请稍后再试');
    } else if (response.status === 404) {
      throw new Error('API 地址或模型名称不正确，请检查配置');
    }
    throw new Error(errorMsg);
  }

  const data = await response.json();

  if (!data.choices || !data.choices[0]?.message?.content) {
    throw new Error('API 返回数据格式异常');
  }

  return data.choices[0].message.content.trim();
}

/**
 * Test API connection with a simple message
 * @returns {Promise<boolean>}
 */
export async function testConnection() {
  const result = await callChat([
    { role: 'user', content: '你好，请回复"连接成功"' }
  ], { maxTokens: 20 });
  return !!result;
}
