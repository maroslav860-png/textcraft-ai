const { app, BrowserWindow, Menu, ipcMain, safeStorage } = require('electron');
const path = require('path');
const fs = require('fs');

const isDev = !app.isPackaged;

function settingsPath() { return path.join(app.getPath('userData'), 'settings.json'); }
function readSettings() { try { return JSON.parse(fs.readFileSync(settingsPath(), 'utf8')); } catch { return {}; } }
function writeSettings(value) { fs.mkdirSync(path.dirname(settingsPath()), { recursive: true }); fs.writeFileSync(settingsPath(), JSON.stringify(value, null, 2)); }

ipcMain.handle('textcraft:get-api-key', () => {
  const settings = readSettings();
  if (!settings.apiKey) return '';
  try { return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(Buffer.from(settings.apiKey, 'base64')) : settings.apiKey; }
  catch { return ''; }
});

ipcMain.handle('textcraft:set-api-key', (_event, apiKey) => {
  const settings = readSettings();
  settings.apiKey = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(String(apiKey || '')).toString('base64') : String(apiKey || '');
  writeSettings(settings);
  return true;
});

ipcMain.handle('textcraft:generate', async (_event, payload) => {
  const apiKey = await Promise.resolve().then(() => {
    const settings = readSettings();
    if (!settings.apiKey) return '';
    try { return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(Buffer.from(settings.apiKey, 'base64')) : settings.apiKey; }
    catch { return ''; }
  });
  if (!apiKey) return { error: 'Добавьте API-ключ в настройках приложения, чтобы включить нейросеть.' };
  const system = payload.mode === 'tips'
    ? 'Ты профессиональный редактор. Дай прикладные подсказки к тексту пользователя: точные проблемы, примеры улучшенных фраз и приоритетный план. Не пиши общие советы.'
    : payload.mode === 'edit'
      ? 'Ты профессиональный редактор. Выполни редактуру переданного текста по просьбе пользователя. Сохрани факты, смысл и авторский голос, исправь реальные недостатки и верни только новую версию текста без предисловий.'
      : 'Ты профессиональный русскоязычный копирайтер. Напиши законченную, содержательную статью, которую можно публиковать после финальной проверки. Не описывай процесс написания. Не выдавай план или советы вместо статьи. Используй заголовок, лид, содержательные разделы, конкретные примеры и вывод. Не выдумывай факты, цифры и исследования; прогнозы помечай как прогнозы.';
  const user = payload.mode === 'edit'
    ? `Задача редактора: ${payload.prompt}\nТональность: ${payload.tone}\nАудитория: ${payload.audience}\n\nТекст для редактуры:\n${payload.text}\n\nВерни только отредактированный текст.`
    : `Тема и требования: ${payload.prompt}\nТональность: ${payload.tone}\nАудитория: ${payload.audience}\nКлючевые слова: ${(payload.keywords || []).join(', ') || 'не заданы'}\n\n${payload.mode === 'tips' ? `Исходный текст:\n${payload.text}\n` : ''}Верни только готовый материал без вступления от ассистента.`;
  try {
    const response = await fetch('https://tooken.club/v1/chat/completions', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: 'gpt-6-luna', messages: [{ role: 'system', content: system }, { role: 'user', content: user }], temperature: 0.7 })
    });
    const data = await response.json();
    if (!response.ok) return { error: data?.error?.message || `Ошибка AI API (${response.status}). Проверьте ключ и доступ к модели.` };
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return { error: 'Модель вернула пустой ответ. Попробуйте уточнить запрос.' };
    return { content };
  } catch (error) {
    return { error: `Не удалось связаться с AI API: ${error.message}` };
  }
});

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1050,
    minHeight: 700,
    backgroundColor: '#f7f8fb',
    title: 'TextCraft AI',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs')
    }
  });

  if (isDev) {
    window.loadURL('http://localhost:5173');
  } else {
    window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
