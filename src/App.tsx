import { useState } from 'react'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'

function App() {
  const [downloading, setDownloading] = useState(false)
  const [downloaded, setDownloaded] = useState(false)

  const downloadRelease = async () => {
    setDownloading(true)
    try {
      const zip = new JSZip()
      
      // manifest.json
      zip.file('manifest.json', JSON.stringify({
        manifest_version: 3,
        name: "Google Photos to Immich Saver",
        version: "1.0.0",
        description: "Сохраняет фото из Google Photos в Immich",
        permissions: ["activeTab", "storage", "contextMenus", "notifications"],
        host_permissions: ["<all_urls>"],
        background: { service_worker: "background.js" },
        content_scripts: [{
          matches: ["https://photos.google.com/*"],
          js: ["content.js"]
        }],
        action: {
          default_popup: "popup.html",
          default_icon: {
            "16": "icons/icon16.png",
            "48": "icons/icon48.png",
            "128": "icons/icon128.png"
          }
        },
        icons: {
          "16": "icons/icon16.png",
          "48": "icons/icon48.png",
          "128": "icons/icon128.png"
        }
      }, null, 2))

      // background.js
      zip.file('background.js', `chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "saveSingle",
    title: "Сохранить фото в Immich",
    contexts: ["image"]
  });
  chrome.contextMenus.create({
    id: "saveMultiple",
    title: "Сохранить все фото на странице в Immich",
    contexts: ["page"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  chrome.storage.local.get(['immichUrl', 'immichKey'], (data) => {
    if (!data.immichUrl || !data.immichKey) {
      chrome.tabs.sendMessage(tab.id, { action: 'showSettingsRequired' });
      return;
    }
    if (info.menuItemId === "saveSingle") {
      chrome.tabs.sendMessage(tab.id, {
        action: 'saveSingle',
        imageUrl: info.srcUrl,
        settings: data
      });
    } else if (info.menuItemId === "saveMultiple") {
      chrome.tabs.sendMessage(tab.id, {
        action: 'saveMultiple',
        settings: data
      });
    }
  });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'testConnection') {
    fetch(\`\${request.serverUrl}/api/server-info/ping\`, {
      method: 'GET',
      headers: { 'x-api-key': request.apiKey }
    })
      .then(res => sendResponse({
        success: res.ok,
        error: res.ok ? '' : \`Ошибка \${res.status}\`
      }))
      .catch(err => sendResponse({
        success: false,
        error: err.message
      }));
    return true;
  }

  if (request.action === 'updateProgress') {
    chrome.runtime.sendMessage({
      action: 'updateProgress',
      progress: request.progress
    }).catch(() => {});
  }
});`)

      // content.js
      zip.file('content.js', `chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'showSettingsRequired') {
    showNotification('⚠️ Сначала настройте URL сервера и API ключ в расширении!', 'warning');
  } else if (request.action === 'saveSingle') {
    processImages([request.imageUrl], request.settings);
  } else if (request.action === 'saveMultiple') {
    const images = Array.from(document.querySelectorAll('img'))
      .map(img => ({
        src: img.src,
        alt: img.alt || '',
        title: img.title || ''
      }))
      .filter(img => isValidUrl(img.src));

    const uniqueImages = [...new Map(images.map(img => [img.src, img])).values()];

    if (uniqueImages.length === 0) {
      showNotification('Фото не найдены на этой странице', 'error');
      return;
    }

    const count = prompt(
      \`Найдено \${uniqueImages.length} фото. Сколько сохранить?\`,
      uniqueImages.length
    );

    if (count !== null) {
      const numToSave = parseInt(count) || uniqueImages.length;
      processImages(uniqueImages.slice(0, numToSave), request.settings);
    }
  }
});

function isValidUrl(url) {
  if (!url || !url.startsWith('http')) return false;
  if (url.includes('thumbnail') || url.includes('icon') || url.includes('sprite')) return false;
  return (
    url.includes('.jpg') ||
    url.includes('.jpeg') ||
    url.includes('.png') ||
    url.includes('.webp') ||
    url.includes('.heic') ||
    url.includes('googleusercontent') ||
    url.includes('lh3.googleusercontent')
  );
}

async function processImages(images, settings) {
  let success = 0;
  let fail = 0;
  const total = images.length;

  showNotification(\`🔄 Начинаем загрузку \${total} фото...\`, 'info');

  for (let i = 0; i < total; i++) {
    const imgData = typeof images[i] === 'string' ? { src: images[i] } : images[i];

    chrome.runtime.sendMessage({
      action: 'updateProgress',
      progress: {
        current: i + 1,
        total: total,
        percentage: Math.round(((i + 1) / total) * 100)
      }
    });

    try {
      const res = await fetch(imgData.src);
      if (!res.ok) throw new Error(\`HTTP \${res.status}\`);

      const blob = await res.blob();
      let fileName = \`photo_\${Date.now()}_\${i + 1}\`;
      let mimeType = blob.type || 'image/jpeg';

      if (mimeType.includes('png')) fileName += '.png';
      else if (mimeType.includes('webp')) fileName += '.webp';
      else if (mimeType.includes('heic')) fileName += '.heic';
      else fileName += '.jpg';

      const formData = new FormData();
      formData.append('assetData', blob, fileName);

      if (imgData.description || imgData.alt) {
        formData.append('description', imgData.description || imgData.alt || '');
      }

      const uploadRes = await fetch(\`\${settings.immichUrl}/api/assets\`, {
        method: 'POST',
        headers: { 'x-api-key': settings.immichKey },
        body: formData
      });

      if (uploadRes.ok) {
        success++;
      } else {
        fail++;
      }
    } catch (e) {
      fail++;
    }
  }

  if (success > 0 && fail === 0) {
    showNotification(\`✅ Готово! Успешно загружено: \${success} фото\`, 'success');
  } else if (success > 0 && fail > 0) {
    showNotification(\`⚠️ Загружено: \${success}, Ошибок: \${fail}\`, 'warning');
  } else {
    showNotification(\`❌ Не удалось загрузить фото. Ошибок: \${fail}\`, 'error');
  }

  chrome.runtime.sendMessage({
    action: 'updateProgress',
    progress: { completed: true }
  });
}

function showNotification(message, type) {
  const existing = document.getElementById('immich-saver-notification');
  if (existing) existing.remove();

  const notification = document.createElement('div');
  notification.id = 'immich-saver-notification';

  const colors = {
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6'
  };

  notification.style.cssText = \`
    position: fixed;
    top: 20px;
    right: 20px;
    background: \${colors[type] || colors.info};
    color: white;
    padding: 16px 24px;
    border-radius: 8px;
    font-size: 14px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    z-index: 999999;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    max-width: 400px;
  \`;

  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => notification.remove(), 4000);
}`)

      // popup.html
      zip.file('popup.html', `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { width: 340px; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; }
    h3 { color: #1e293b; margin-bottom: 16px; font-size: 16px; }
    label { display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px; }
    input { width: 100%; padding: 10px 12px; margin-bottom: 16px; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 14px; }
    input:focus { outline: none; border-color: #3b82f6; }
    .button-row { display: flex; gap: 8px; }
    button { flex: 1; padding: 10px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; color: white; }
    #saveBtn { background: #3b82f6; }
    #testBtn { background: #10b981; }
    #status { margin-top: 12px; font-size: 13px; padding: 8px; border-radius: 6px; display: none; }
    #status.visible { display: block; }
    #progress { margin-top: 16px; display: none; }
    #progress.visible { display: block; }
    .bar { height: 8px; background: #e5e7eb; border-radius: 4px; overflow: hidden; }
    .fill { height: 100%; background: #3b82f6; width: 0%; transition: width 0.3s; }
    .version { text-align: center; font-size: 11px; color: #94a3b8; margin-top: 12px; }
  </style>
</head>
<body>
  <h3>⚙️ Настройки Immich</h3>
  <label>URL сервера</label>
  <input type="text" id="url" placeholder="https://immich.example.com">
  <label>API Key</label>
  <input type="password" id="key" placeholder="Ваш API ключ">
  <div class="button-row">
    <button id="saveBtn">💾 Сохранить</button>
    <button id="testBtn">🔍 Проверить</button>
  </div>
  <div id="status"></div>
  <div id="progress">
    <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
      <span id="progText">Загрузка...</span>
      <span id="progPercent">0%</span>
    </div>
    <div class="bar"><div class="fill" id="progFill"></div></div>
  </div>
  <p class="version">v1.0.0</p>
  <script src="popup.js"></script>
</body>
</html>`)

      // popup.js
      zip.file('popup.js', `document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.local.get(['immichUrl', 'immichKey'], data => {
    if (data.immichUrl) document.getElementById('url').value = data.immichUrl;
    if (data.immichKey) document.getElementById('key').value = data.immichKey;
  });

  document.getElementById('saveBtn').addEventListener('click', () => {
    const url = document.getElementById('url').value.replace(/\\/$/, '');
    const key = document.getElementById('key').value;
    if (!url || !key) return showStatus('⚠️ Заполните оба поля!', 'error');
    chrome.storage.local.set({ immichUrl: url, immichKey: key }, () => {
      showStatus('✅ Сохранено!', 'success');
    });
  });

  document.getElementById('testBtn').addEventListener('click', () => {
    const url = document.getElementById('url').value.replace(/\\/$/, '');
    const key = document.getElementById('key').value;
    if (!url || !key) return showStatus('⚠️ Заполните оба поля!', 'error');
    showStatus('⏳ Проверка...', 'info');
    chrome.runtime.sendMessage({ action: 'testConnection', serverUrl: url, apiKey: key }, res => {
      showStatus(res.success ? '✅ Подключено!' : '❌ ' + res.error, res.success ? 'success' : 'error');
    });
  });

  chrome.runtime.onMessage.addListener(req => {
    if (req.action === 'updateProgress') {
      const p = req.progress;
      const progressEl = document.getElementById('progress');
      progressEl.classList.add('visible');
      if (p.completed) {
        document.getElementById('progText').textContent = 'Готово!';
        setTimeout(() => progressEl.classList.remove('visible'), 3000);
      } else {
        document.getElementById('progText').textContent = \`Загрузка \${p.current} из \${p.total}\`;
        document.getElementById('progPercent').textContent = p.percentage + '%';
        document.getElementById('progFill').style.width = p.percentage + '%';
      }
    }
  });

  function showStatus(msg, type) {
    const el = document.getElementById('status');
    el.textContent = msg;
    el.className = 'visible';
    el.style.background = type === 'success' ? '#ecfdf5' : type === 'error' ? '#fef2f2' : '#eff6ff';
    el.style.color = type === 'success' ? '#065f46' : type === 'error' ? '#991b1b' : '#1e40af';
    setTimeout(() => { el.className = ''; el.textContent = ''; }, 3000);
  }
});`)

      // README.md
      zip.file('README.md', `# Google Photos to Immich Saver

Chrome расширение для сохранения фотографий из Google Photos на ваш self-hosted сервер Immich.

## Возможности

- ✅ Сохранение одного фото (правый клик → "Сохранить в Immich")
- ✅ Массовое сохранение нескольких фото
- ✅ Прогресс-бар загрузки
- ✅ Сохранение метаданных
- ✅ Уведомления об успехе/ошибке
- ✅ Тест подключения к серверу

## Установка

1. Распакуйте архив
2. Откройте \`chrome://extensions/\`
3. Включите "Режим разработчика"
4. Нажмите "Загрузить распакованное расширение"
5. Выберите папку с расширением

## Настройка

1. Нажмите на иконку расширения
2. Введите URL вашего сервера Immich
3. Вставьте API ключ (Immich → Настройки → API Keys)
4. Нажмите "Проверить"
5. Нажмите "Сохранить"

## Использование

- **Одно фото**: правый клик на фото → "Сохранить фото в Immich"
- **Несколько фото**: правый клик на странице → "Сохранить все фото"

## Лицензия

MIT`)

      // LICENSE
      zip.file('LICENSE', `MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`)

      // Генерация иконок через Canvas API
      const icons = zip.folder('icons')!

      const generateIconPNG = (size: number): Promise<Blob> => {
        return new Promise((resolve) => {
          const canvas = document.createElement('canvas')
          canvas.width = size
          canvas.height = size
          const ctx = canvas.getContext('2d')!
          const s = size / 128

          // Фон — скруглённый прямоугольник (синий градиент)
          const gradient = ctx.createLinearGradient(0, 0, 0, size)
          gradient.addColorStop(0, '#3b82f6')
          gradient.addColorStop(1, '#1d4ed8')
          ctx.fillStyle = gradient
          roundRect(ctx, 0, 0, size, size, 20 * s)
          ctx.fill()

          // Камера — корпус
          ctx.fillStyle = 'rgba(255,255,255,0.95)'
          roundRect(ctx, 24 * s, 40 * s, 80 * s, 56 * s, 8 * s)
          ctx.fill()

          // Камера — верх (вспышка)
          roundRect(ctx, 44 * s, 32 * s, 24 * s, 12 * s, 4 * s)
          ctx.fill()

          // Объектив — внешнее кольцо
          ctx.fillStyle = 'rgba(59,130,246,0.8)'
          ctx.beginPath()
          ctx.arc(64 * s, 68 * s, 18 * s, 0, Math.PI * 2)
          ctx.fill()

          // Объектив — среднее кольцо
          ctx.fillStyle = 'rgba(255,255,255,0.6)'
          ctx.beginPath()
          ctx.arc(64 * s, 68 * s, 12 * s, 0, Math.PI * 2)
          ctx.fill()

          // Объектив — центр
          ctx.fillStyle = '#3b82f6'
          ctx.beginPath()
          ctx.arc(64 * s, 68 * s, 6 * s, 0, Math.PI * 2)
          ctx.fill()

          // Стрелка загрузки (зелёная)
          ctx.fillStyle = '#10b981'
          ctx.beginPath()
          ctx.moveTo(90 * s, 90 * s)
          ctx.lineTo(90 * s, 105 * s)
          ctx.lineTo(82 * s, 105 * s)
          ctx.lineTo(96 * s, 118 * s)
          ctx.lineTo(110 * s, 105 * s)
          ctx.lineTo(102 * s, 105 * s)
          ctx.lineTo(102 * s, 90 * s)
          ctx.closePath()
          ctx.fill()

          // Индикатор фото (зелёный квадрат)
          ctx.fillStyle = 'rgba(16,185,129,0.8)'
          roundRect(ctx, 30 * s, 46 * s, 12 * s, 10 * s, 2 * s)
          ctx.fill()

          canvas.toBlob((blob) => {
            resolve(blob!)
          }, 'image/png')
        })
      }

      function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
        ctx.beginPath()
        ctx.moveTo(x + r, y)
        ctx.lineTo(x + w - r, y)
        ctx.quadraticCurveTo(x + w, y, x + w, y + r)
        ctx.lineTo(x + w, y + h - r)
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
        ctx.lineTo(x + r, y + h)
        ctx.quadraticCurveTo(x, y + h, x, y + h - r)
        ctx.lineTo(x, y + r)
        ctx.quadraticCurveTo(x, y, x + r, y)
        ctx.closePath()
      }

      const [icon16, icon48, icon128] = await Promise.all([
        generateIconPNG(16),
        generateIconPNG(48),
        generateIconPNG(128),
      ])

      icons.file('icon16.png', icon16)
      icons.file('icon48.png', icon48)
      icons.file('icon128.png', icon128)

      // Создаём ZIP
      const content = await zip.generateAsync({ type: 'blob' })
      saveAs(content, 'immich-google-photos-saver-v1.0.0.zip')
      
      setDownloaded(true)
      setTimeout(() => setDownloaded(false), 3000)
    } catch (error) {
      console.error('Ошибка создания архива:', error)
      alert('Ошибка создания архива: ' + (error instanceof Error ? error.message : 'Неизвестная ошибка'))
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center text-white text-xl">
              📸
            </div>
            <div>
              <h1 className="text-white font-bold text-lg">Google Photos to Immich</h1>
              <p className="text-blue-300 text-xs">Chrome Extension</p>
            </div>
          </div>
          <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-medium">
            v1.0.0
          </span>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-300 text-sm mb-6">
          <span>🚀</span>
          <span>Релиз 1.0.0 готов!</span>
        </div>
        <h2 className="text-5xl md:text-6xl font-bold text-white mb-6">
          Сохраняйте фото из Google Photos
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-green-400">
            прямо в Immich
          </span>
        </h2>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto mb-10">
          Chrome расширение для массовой миграции фотографий с сохранением метаданных,
          прогресс-баром и удобными уведомлениями.
        </p>

        {/* Download Button */}
        <button
          onClick={downloadRelease}
          disabled={downloading}
          className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all transform hover:scale-105 ${
            downloading
              ? 'bg-slate-600 cursor-not-allowed'
              : downloaded
              ? 'bg-green-500 hover:bg-green-600'
              : 'bg-blue-500 hover:bg-blue-600'
          } text-white shadow-lg shadow-blue-500/30`}
        >
          {downloading ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
              </svg>
              Создание архива...
            </span>
          ) : downloaded ? (
            <span className="flex items-center gap-2">
              ✅ Скачано!
            </span>
          ) : (
            <span className="flex items-center gap-2">
              📦 Скачать релиз 1.0.0 (ZIP)
            </span>
          )}
        </button>

        <p className="text-slate-500 text-sm mt-4">
          Готовый ZIP-архив с расширением • ~15 KB
        </p>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: '🖱️', title: 'Контекстное меню', desc: 'Правый клик на фото → мгновенное сохранение' },
            { icon: '📦', title: 'Массовая загрузка', desc: 'Сохранение нескольких фото с выбором количества' },
            { icon: '📊', title: 'Прогресс-бар', desc: 'Визуальный индикатор загрузки в реальном времени' },
            { icon: '🏷️', title: 'Метаданные', desc: 'Сохранение описания и даты создания' },
            { icon: '🔔', title: 'Уведомления', desc: 'Цветные уведомления об успехе и ошибках' },
            { icon: '🔒', title: 'Безопасность', desc: 'API ключ хранится только локально' },
          ].map((feature, i) => (
            <div key={i} className="p-6 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors">
              <div className="text-3xl mb-3">{feature.icon}</div>
              <h3 className="text-white font-semibold mb-2">{feature.title}</h3>
              <p className="text-slate-400 text-sm">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Installation */}
      <section className="max-w-4xl mx-auto px-6 pb-20">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-8">
          <h3 className="text-white text-2xl font-bold mb-6">📦 Установка</h3>
          <ol className="space-y-4 text-slate-300">
            <li className="flex items-start gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center font-bold">1</span>
              <div>
                <div className="font-medium text-white">Скачайте архив</div>
                <div className="text-sm">Нажмите кнопку выше для скачивания ZIP</div>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center font-bold">2</span>
              <div>
                <div className="font-medium text-white">Распакуйте архив</div>
                <div className="text-sm">Извлеките содержимое в любую папку</div>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center font-bold">3</span>
              <div>
                <div className="font-medium text-white">Откройте Chrome Extensions</div>
                <div className="text-sm">Перейдите на <code className="text-blue-300">chrome://extensions/</code></div>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center font-bold">4</span>
              <div>
                <div className="font-medium text-white">Включите режим разработчика</div>
                <div className="text-sm">Переключатель справа вверху</div>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center font-bold">5</span>
              <div>
                <div className="font-medium text-white">Загрузите расширение</div>
                <div className="text-sm">Нажмите "Загрузить распакованное расширение" и выберите папку</div>
              </div>
            </li>
          </ol>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 text-center text-slate-500 text-sm">
        <p>Google Photos to Immich Saver v1.0.0 • MIT License • 2026</p>
      </footer>
    </div>
  )
}

export default App
