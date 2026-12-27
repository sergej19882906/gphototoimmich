chrome.runtime.onInstalled.addListener(() => {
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
      // Запрашиваем метаданные из content script
      chrome.tabs.sendMessage(tab.id, { 
        action: 'getMetadata',
        imageUrl: info.srcUrl
      }, response => {
        const metadata = response || {};
        uploadImage(info.srcUrl, data.immichUrl, data.immichKey, tab.id, metadata);
      });
    } else if (info.menuItemId === "saveMultiple") {
      chrome.tabs.sendMessage(tab.id, {
        action: 'saveMultiple',
        settings: data
      });
    }
  });
});

// Загрузка изображения через background (нет CORS ограничений)
async function uploadImage(imageUrl, immichUrl, immichKey, tabId, metadata = {}) {
  try {
    // Загружаем изображение
    const response = await fetch(imageUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    
    const blob = await response.blob();
    const now = new Date().toISOString();
    
    // Определяем дату создания из метаданных или используем текущую
    const fileCreatedAt = metadata.dateTaken || now;
    const fileModifiedAt = metadata.dateModified || now;
    
    // Определяем имя файла из метаданных или генерируем
    const fileName = metadata.filename || `photo_${Date.now()}.jpg`;
    
    // Создаём FormData с метаданными
    const formData = new FormData();
    formData.append('assetData', blob, fileName);
    formData.append('fileCreatedAt', fileCreatedAt);
    formData.append('fileModifiedAt', fileModifiedAt);
    formData.append('filename', fileName);
    
    // Добавляем описание если есть
    if (metadata.description) {
      formData.append('description', metadata.description);
    }
    
    // Добавляем геолокацию если есть
    if (metadata.latitude && metadata.longitude) {
      formData.append('latitude', metadata.latitude);
      formData.append('longitude', metadata.longitude);
    }
    
    // Загружаем в Immich
    const uploadRes = await fetch(`${immichUrl}/api/assets`, {
      method: 'POST',
      headers: { 'x-api-key': immichKey },
      body: formData
    });
    
    if (uploadRes.ok) {
      chrome.tabs.sendMessage(tabId, { 
        action: 'showNotification', 
        message: '✅ Фото успешно сохранено в Immich!', 
        type: 'success' 
      });
    } else {
      const errorText = await uploadRes.text();
      throw new Error(`Upload failed: ${uploadRes.status} - ${errorText}`);
    }
  } catch (error) {
    chrome.tabs.sendMessage(tabId, { 
      action: 'showNotification', 
      message: `❌ Ошибка: ${error.message}`, 
      type: 'error' 
    });
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'testConnection') {
    fetch(`${request.serverUrl}/api/server/ping`, {
      method: 'GET',
      headers: { 'x-api-key': request.apiKey }
    })
      .then(res => sendResponse({
        success: res.ok,
        error: res.ok ? '' : `Ошибка ${res.status}`
      }))
      .catch(err => sendResponse({
        success: false,
        error: err.message
      }));
    return true;
  }

  if (request.action === 'uploadImage') {
    uploadImage(request.imageUrl, request.immichUrl, request.immichKey, sender.tab.id, request.metadata || {})
      .then(() => sendResponse({ success: true }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (request.action === 'updateProgress') {
    chrome.runtime.sendMessage({
      action: 'updateProgress',
      progress: request.progress
    }).catch(() => {});
  }
});
