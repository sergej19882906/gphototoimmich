// Обработка сообщений от background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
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
      `Найдено ${uniqueImages.length} фото. Сколько сохранить?`,
      uniqueImages.length
    );

    if (count !== null) {
      const numToSave = parseInt(count) || uniqueImages.length;
      processImages(uniqueImages.slice(0, numToSave), request.settings);
    }
  }
});

// Проверка валидности URL изображения
function isValidUrl(url) {
  if (!url || !url.startsWith('http')) return false;
  if (url.includes('thumbnail') || url.includes('icon') || url.includes('sprite')) return false;
  // Принимаем изображения Google Photos и стандартные форматы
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

// Извлечение метаданных из Google Photos
function extractMetadata(imgElement) {
  const metadata = {};

  // Попытка получить описание из alt/title атрибутов
  if (imgElement.alt) metadata.description = imgElement.alt;
  if (imgElement.title) metadata.description = metadata.description || imgElement.title;

  // Попытка получить дату из атрибутов или соседних элементов
  const parent = imgElement.closest('[data-date]') || imgElement.closest('[aria-label*="20"]');
  if (parent) {
    const dateAttr = parent.getAttribute('data-date') || parent.getAttribute('aria-label');
    if (dateAttr) metadata.dateTaken = dateAttr;
  }

  return metadata;
}

// Основная функция загрузки изображений
async function processImages(images, settings) {
  let success = 0;
  let fail = 0;
  const total = images.length;

  showNotification(`🔄 Начинаем загрузку ${total} фото...`, 'info');

  for (let i = 0; i < total; i++) {
    const imgData = typeof images[i] === 'string' ? { src: images[i] } : images[i];

    // Обновляем прогресс
    chrome.runtime.sendMessage({
      action: 'updateProgress',
      progress: {
        current: i + 1,
        total: total,
        percentage: Math.round(((i + 1) / total) * 100)
      }
    });

    try {
      // Загружаем изображение
      const res = await fetch(imgData.src);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const blob = await res.blob();

      // Определяем тип файла
      let fileName = `photo_${Date.now()}_${i + 1}`;
      let mimeType = blob.type || 'image/jpeg';

      if (mimeType.includes('png')) fileName += '.png';
      else if (mimeType.includes('webp')) fileName += '.webp';
      else if (mimeType.includes('heic')) fileName += '.heic';
      else fileName += '.jpg';

      // Формируем данные для загрузки
      const formData = new FormData();
      formData.append('assetData', blob, fileName);

      // Добавляем метаданные если есть
      if (imgData.description || imgData.alt) {
        formData.append('description', imgData.description || imgData.alt || '');
      }

      // Загружаем в Immich
      const uploadRes = await fetch(`${settings.immichUrl}/api/assets`, {
        method: 'POST',
        headers: {
          'x-api-key': settings.immichKey
        },
        body: formData
      });

      if (uploadRes.ok) {
        success++;
      } else {
        const errorText = await uploadRes.text();
        console.error(`Ошибка загрузки ${fileName}:`, errorText);
        fail++;
      }
    } catch (e) {
      console.error(`Ошибка обработки ${imgData.src}:`, e.message);
      fail++;
    }
  }

  // Финальное уведомление
  if (success > 0 && fail === 0) {
    showNotification(`✅ Готово! Успешно загружено: ${success} фото`, 'success');
  } else if (success > 0 && fail > 0) {
    showNotification(`⚠️ Загружено: ${success}, Ошибок: ${fail}`, 'warning');
  } else {
    showNotification(`❌ Не удалось загрузить фото. Ошибок: ${fail}`, 'error');
  }

  // Сообщаем о завершении
  chrome.runtime.sendMessage({
    action: 'updateProgress',
    progress: { completed: true }
  });
}

// Отображение уведомлений на странице
function showNotification(message, type) {
  // Удаляем предыдущее уведомление если есть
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

  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${colors[type] || colors.info};
    color: white;
    padding: 16px 24px;
    border-radius: 8px;
    font-size: 14px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    z-index: 999999;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    animation: slideIn 0.3s ease;
    max-width: 400px;
    word-wrap: break-word;
  `;

  notification.textContent = message;

  // Добавляем анимацию
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
      from { transform: translateX(0); opacity: 1; }
      to { transform: translateX(100%); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
  document.body.appendChild(notification);

  // Автоматическое скрытие через 4 секунды
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease forwards';
    setTimeout(() => notification.remove(), 300);
  }, 4000);
}
