# 家校沟通助手 - Vercel 部署指南

## 快速部署步骤

### 1. 准备代码

```bash
# 进入项目目录
cd home-school-assistant

# 初始化 Git 仓库
git init

# 添加所有文件
git add .

# 提交
git commit -m "init: 家校沟通助手"
```

### 2. 创建 GitHub 仓库并推送

1. 访问 https://github.com/new 创建新仓库
2. 仓库名建议：`home-school-assistant`
3. 不要勾选 "Add a README"
4. 创建后按页面提示推送：

```bash
git remote add origin https://github.com/你的用户名/home-school-assistant.git
git branch -M main
git push -u origin main
```

### 3. 部署到 Vercel

1. 访问 https://vercel.com
2. 用 GitHub 账号登录
3. 点击 "Add New Project"
4. 选择 `home-school-assistant` 仓库
5. 框架预设选择 **Other**
6. 点击 **Deploy**

等待约 30 秒，部署完成后会获得一个类似 `https://home-school-assistant-xxx.vercel.app` 的链接。

### 4. 配置自定义域名（可选）

1. 在 Vercel 项目页面点击 "Settings" → "Domains"
2. 添加你的域名（如 `assistant.yourdomain.com`）
3. 按提示配置 DNS 解析

## 用户使用说明

部署后，每个访问者需要：

1. 点击 **⚙️ 设置** 标签
2. 填入自己的 API Key（不会上传到服务器，仅保存在浏览器本地）
3. 点击 **保存配置** → **测试连接**
4. 即可使用所有功能

## 预配置推荐（可选）

如果你想让访问者开箱即用，可以修改默认配置：

编辑 `js/modules/settings.js`：

```javascript
// 修改默认配置
baseUrlInput.value = settings.baseUrl || 'https://dashscope.aliyuncs.com/compatible-mode/v1';
apiKeyInput.value = settings.apiKey || '';  // 不要填真实Key！
modelInput.value = settings.modelName || 'qwen-plus';
```

**⚠️ 安全警告**：不要把真实 API Key 写进代码！

## 费用说明

- **Vercel**：免费额度足够个人/小团队使用
- **AI API**：由用户自行承担，与部署无关

## 常见问题

**Q: 为什么 API Key 要用户自己填？**  
A: 纯前端应用无法隐藏 API Key。如果写在代码里，任何人都能查看源代码获取你的 Key。

**Q: 能否后端代理隐藏 Key？**  
A: 可以，但需要额外搭建 Node.js/Python 后端，增加复杂度和成本。

**Q: 数据会丢失吗？**  
A: 所有数据保存在用户浏览器本地（localStorage）。建议用户定期导出备份。

## 技术栈

- 前端：原生 HTML + CSS + JavaScript (ES Modules)
- 部署：Vercel Static
- AI：OpenAI-compatible API（通义千问/DeepSeek/OpenAI 等）
