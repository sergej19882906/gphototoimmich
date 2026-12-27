document.addEventListener('DOMContentLoaded', () => {
  // Загрузка сохраненных настроек
  chrome.storage.local.get(['immichUrl', 'immichKey'], data => {
    if (data.immichUrl) document.getElementById('url').value = data.immichUrl;
    if (data.immichKey) document.getElementById('key').value = data.immichKey;
  });

  // Кнопка сохранения настроек
  document.getElementById('saveBtn').addEventListener('click', () => {
    const url = document.getElementById('url').value.replace(/\/$/, '');
    const key = document.getElementById('key').value;

    if (!url || !key) {
      showStatus('⚠️ Заполните оба поля!', 'error');
      return;
    }

    chrome.storage.local.set({ immichUrl: url, immichKey: key }, () => {
      showStatus('✅ Настройки сохранены!', 'success');
    });
  });

  // Кнопка тестирования подключения
  document.getElementById('testBtn').addEventListener('click', () => {
    const url = document.getElementById('url').value.replace(/\/$/, '');
    const key = document.getElementById('key').value;

    if (!url || !key) {
      showStatus('⚠️ Заполните оба поля!', 'error');
      return;
    }

    showStatus('⏳ Проверяем подключение...', 'info');

    chrome.runtime.sendMessage(
      { action: 'testConnection', serverUrl: url, apiKey: key },
      res => {
        if (res.success) {
          showStatus('✅ Подключено к серверу Immich!', 'success');
        } else {
          showStatus(`❌ Ошибка: ${res.error}`, 'error');
        }
      }
    );
  });

  // Слушаем обновления прогресса
  chrome.runtime.onMessage.addListener(req => {
    if (req.action === 'updateProgress') {
      const p = req.progress;
      const progressEl = document.getElementById('progress');
      progressEl.classList.add('visible');

      if (p.completed) {
        document.getElementById('progText').textContent = '✅ Готово!';
        document.getElementById('progPercent').textContent = '100%';
        document.getElementById('progFill').style.width = '100%';

        setTimeout(() => {
          progressEl.classList.remove('visible');
        }, 3000);
      } else {
        document.getElementById('progText').textContent =
          `Загрузка ${p.current} из ${p.total}`;
        document.getElementById('progPercent').textContent =
          p.percentage + '%';
        document.getElementById('progFill').style.width =
          p.percentage + '%';
      }
    }
  });

  // Функция отображения статуса
  function showStatus(msg, type) {
    const el = document.getElementById('status');
    el.textContent = msg;
    el.className = `visible ${type}`;

    setTimeout(() => {
      el.className = '';
      el.textContent = '';
    }, 4000);
  }
});
