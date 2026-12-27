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
  
  // Ищем в более широком контексте - до 10 уровней вверх
  let current = img;
  let levels = 0;
  
  while (current && levels < 10) {
    // Проверяем aria-label текущего элемента
    const ariaLabel = current.getAttribute('aria-label') || '';
    
    // Ищем дату в разных форматах
    // Формат 1: "15 янв. 2024 г."
    // Формат 2: "15 января 2024 г."
    // Формат 3: "January 15, 2024"
    // Формат 4: "15.01.2024"
    // Формат 5: "2024-01-15"
    
    const datePatterns = [
      /(\d{1,2})\s+(\w+\.?)\s+(\d{4})/,  // 15 янв. 2024 или 15 января 2024
      /(\w+)\s+(\d{1,2}),?\s+(\d{4})/,   // January 15, 2024
      /(\d{1,2})\.(\d{1,2})\.(\d{4})/,   // 15.01.2024
      /(\d{4})-(\d{2})-(\d{2})/          // 2024-01-15
    ];
    
    for (const pattern of datePatterns) {
      const match = ariaLabel.match(pattern);
      if (match) {
        const date = parseDate(match, pattern);
        if (date) {
          metadata.dateTaken = date.toISOString();
          metadata.dateModified = date.toISOString();
          break;
        }
      }
    }
    
    // Ищем описание в title или data-атрибутах
    const title = current.getAttribute('title') || '';
    const dataDescription = current.getAttribute('data-description') || '';
    
    if (title && title.trim() && !title.includes('http')) {
      metadata.description = title.trim();
    } else if (dataDescription && dataDescription.trim()) {
      metadata.description = dataDescription.trim();
    }
    
    // Проверяем data-атрибуты для даты
    const dataDate = current.getAttribute('data-date') || 
                     current.getAttribute('data-timestamp') ||
                     current.getAttribute('data-created');
    
    if (dataDate && !metadata.dateTaken) {
      const timestamp = parseInt(dataDate);
      if (!isNaN(timestamp)) {
        const date = new Date(timestamp * 1000); // если в секундах
        metadata.dateTaken = date.toISOString();
        metadata.dateModified = date.toISOString();
      }
    }
    
    // Если нашли дату, прекращаем поиск
    if (metadata.dateTaken) break;
    
    current = current.parentElement;
    levels++;
  }
  
  // Дополнительно проверяем alt атрибут самого изображения
  if (img.alt && img.alt.trim() && !metadata.description) {
    // Проверяем, что alt не просто описание файла
    if (!img.alt.includes('http') && !img.alt.includes('googleusercontent')) {
      metadata.description = img.alt.trim();
    }
  }
  
  console.log('Extracted metadata:', metadata, 'from image:', img.src);
  
  return metadata;
}

// Парсинг даты из разных форматов
function parseDate(match, pattern) {
  const months = {
    'янв': 0, 'фев': 1, 'мар': 2, 'апр': 3, 'мая': 4, 'июн': 5,
    'июл': 6, 'авг': 7, 'сен': 8, 'окт': 9, 'ноя': 10, 'дек': 11,
    'января': 0, 'февраля': 1, 'марта': 2, 'апреля': 3, 'мая': 4, 'июня': 5,
    'июля': 6, 'августа': 7, 'сентября': 8, 'октября': 9, 'ноября': 10, 'декабря': 11,
    'jan': 0, 'feb': 1, 'mar': 2, 'apr': 3, 'may': 4, 'jun': 5,
    'jul': 6, 'aug': 7, 'sep': 8, 'oct': 9, 'nov': 10, 'dec': 11,
    'january': 0, 'february': 1, 'march': 2, 'april': 3, 'may': 4, 'june': 5,
    'july': 6, 'august': 7, 'september': 8, 'october': 9, 'november': 10, 'december': 11
  };
  
  try {
    // Формат: 15 янв. 2024 или 15 января 2024
    if (pattern.toString().includes('\\w+\\.?')) {
      const day = parseInt(match[1]);
      const monthStr = match[2].toLowerCase().replace('.', '');
      const year = parseInt(match[3]);
      const month = months[monthStr];
      
      if (month !== undefined && day > 0 && day <= 31 && year > 1900) {
        return new Date(year, month, day);
      }
    }
    
    // Формат: January 15, 2024
    if (pattern.toString().includes('\\w+\\s+\\d{1,2}')) {
      const monthStr = match[1].toLowerCase();
      const day = parseInt(match[2]);
      const year = parseInt(match[3]);
      const month = months[monthStr];
      
      if (month !== undefined && day > 0 && day <= 31 && year > 1900) {
        return new Date(year, month, day);
      }
    }
    
    // Формат: 15.01.2024
    if (pattern.toString().includes('\\d{1,2}\\.\\d{1,2}')) {
      const day = parseInt(match[1]);
      const month = parseInt(match[2]) - 1; // месяцы 0-11
      const year = parseInt(match[3]);
      
      if (month >= 0 && month <= 11 && day > 0 && day <= 31 && year > 1900) {
        return new Date(year, month, day);
      }
    }
    
    // Формат: 2024-01-15
    if (pattern.toString().includes('\\d{4}-\\d{2}-\\d{2}')) {
      const year = parseInt(match[1]);
      const month = parseInt(match[2]) - 1;
      const day = parseInt(match[3]);
      
      if (month >= 0 && month <= 11 && day > 0 && day <= 31 && year > 1900) {
        return new Date(year, month, day);
      }
    }
  } catch (e) {
    console.error('Date parsing error:', e);
  }
  
  return null;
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
