// Создание контекстного меню при установке расширения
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

// Обработка кликов по контекстному меню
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

// Обработка сообщений от content script и popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Тест подключения к серверу Immich
  if (request.action === 'testConnection') {
    fetch(`${request.serverUrl}/api/server-info/ping`, {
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
    return true; // Keep the message channel open for async response
  }

  // Пересылка прогресса загрузки в popup
  if (request.action === 'updateProgress') {
    chrome.runtime.sendMessage({
      action: 'updateProgress',
      progress: request.progress
    }).catch(() => {});
  }
});
