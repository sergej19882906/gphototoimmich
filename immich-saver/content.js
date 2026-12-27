chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'showSettingsRequired') {
    showNotification('⚠️ Сначала настройте URL сервера и API ключ в расширении!', 'warning');
  } else if (request.action === 'showNotification') {
    showNotification(request.message, request.type);
  } else if (request.action === 'getMetadata') {
    // Извлекаем метаданные для одного фото
    const img = findImageByUrl(request.imageUrl);
    const metadata = img ? extractMetadata(img) : {};
    sendResponse(metadata);
    return true;
  } else if (request.action === 'saveMultiple') {
    // Ищем только реальные фотографии (большие изображения)
    const images = Array.from(document.querySelectorAll('img'))
      .filter(img => isRealPhoto(img))
      .map(img => ({
        src: img.src,
        metadata: extractMetadata(img)
      }));

    const uniqueImages = [...new Map(images.map(img => [img.src, img])).values()];

    if (uniqueImages.length === 0) {
      showNotification('Фото не найдены на этой странице', 'error');
      return;
    }

    const count = prompt(
      'Найдено ' + uniqueImages.length + ' фото. Сколько сохранить?',
      uniqueImages.length
    );

    if (count !== null) {
      const numToSave = parseInt(count) || uniqueImages.length;
      processImagesViaBackground(uniqueImages.slice(0, numToSave), request.settings);
    }
  }
});

function isValidUrl(url) {
  if (!url || !url.startsWith('http')) return false;
  // Исключаем иконки, спрайты, логотипы
  if (url.includes('icon') || url.includes('sprite') || url.includes('logo')) return false;
  if (url.includes('button') || url.includes('avatar') || url.includes('profile')) return false;
  
  // Google Photos использует lh3.googleusercontent.com для реальных фото
  if (url.includes('lh3.googleusercontent.com')) return true;
  
  // Проверяем расширения изображений
  return (
    url.includes('.jpg') ||
    url.includes('.jpeg') ||
    url.includes('.png') ||
    url.includes('.webp') ||
    url.includes('.heic')
  );
}

// Проверяем, является ли изображение реальным фото (не UI элемент)
function isRealPhoto(img) {
  // Проверяем размеры - реальные фото обычно больше 200px
  const rect = img.getBoundingClientRect();
  if (rect.width < 200 || rect.height < 200) return false;
  
  // Проверяем naturalWidth/naturalHeight (реальный размер изображения)
  if (img.naturalWidth < 200 || img.naturalHeight < 200) return false;
  
  // Проверяем URL
  if (!isValidUrl(img.src)) return false;
  
  return true;
}

// Поиск изображения по URL
function findImageByUrl(url) {
  return Array.from(document.querySelectorAll('img'))
    .find(img => img.src === url);
}

// Извлечение метаданных из DOM Google Photos
function extractMetadata(img) {
  const metadata = {};
  
  // Ищем родительский элемент с информацией о фото
  const parent = img.closest('[data-id]') || img.closest('a[href*="/photo/"]');
  
  if (parent) {
    // Пытаемся получить дату из aria-label или других атрибутов
    const ariaLabel = parent.getAttribute('aria-label') || '';
    
    // Парсим дату из aria-label (формат: "15 янв. 2024 г." или "Jan 15, 2024")
    const dateMatch = ariaLabel.match(/(\d{1,2})\s+(\w+)\s+(\d{4})/);
    if (dateMatch) {
      const months = {
        'янв': 0, 'фев': 1, 'мар': 2, 'апр': 3, 'мая': 4, 'июн': 5,
        'июл': 6, 'авг': 7, 'сен': 8, 'окт': 9, 'ноя': 10, 'дек': 11,
        'jan': 0, 'feb': 1, 'mar': 2, 'apr': 3, 'may': 4, 'jun': 5,
        'jul': 6, 'aug': 7, 'sep': 8, 'oct': 9, 'nov': 10, 'dec': 11
      };
      const day = parseInt(dateMatch[1]);
      const month = months[dateMatch[2].toLowerCase().substring(0, 3)];
      const year = parseInt(dateMatch[3]);
      
      if (month !== undefined) {
        const date = new Date(year, month, day);
        metadata.dateTaken = date.toISOString();
        metadata.dateModified = date.toISOString();
      }
    }
    
    // Пытаемся получить описание из alt атрибута
    if (img.alt && img.alt.trim()) {
      metadata.description = img.alt.trim();
    }
  }
  
  return metadata;
}

// Загрузка через background.js (обходим CORS)
async function processImagesViaBackground(images, settings) {
  let success = 0;
  let fail = 0;
  const total = images.length;

  showNotification('🔄 Начинаем загрузку ' + total + ' фото...', 'info');

  for (let i = 0; i < total; i++) {
    const imgData = images[i];
    
    chrome.runtime.sendMessage({
      action: 'updateProgress',
      progress: {
        current: i + 1,
        total: total,
        percentage: Math.round(((i + 1) / total) * 100)
      }
    });

    try {
      const result = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          action: 'uploadImage',
          imageUrl: imgData.src,
          immichUrl: settings.immichUrl,
          immichKey: settings.immichKey,
          metadata: imgData.metadata || {}
        }, response => {
          if (response && response.success) {
            resolve(response);
          } else {
            reject(new Error(response ? response.error : 'Unknown error'));
          }
        });
      });
      success++;
    } catch (e) {
      fail++;
      console.error('Ошибка загрузки:', e.message);
    }
  }

  if (success > 0 && fail === 0) {
    showNotification('✅ Готово! Успешно загружено: ' + success + ' фото', 'success');
  } else if (success > 0 && fail > 0) {
    showNotification('⚠️ Загружено: ' + success + ', Ошибок: ' + fail, 'warning');
  } else {
    showNotification('❌ Не удалось загрузить фото. Ошибок: ' + fail, 'error');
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

  notification.style.cssText = 'position:fixed;top:20px;right:20px;background:' + 
    (colors[type] || colors.info) + ';color:white;padding:16px 24px;border-radius:8px;' +
    'font-size:14px;font-family:-apple-system,BlinkMacSystemFont,sans-serif;z-index:999999;' +
    'box-shadow:0 4px 12px rgba(0,0,0,0.15);max-width:400px;';

  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => notification.remove(), 4000);
}
