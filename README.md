# 📸 Google Photos to Immich Saver

> Chrome-расширение для сохранения фотографий из Google Photos на ваш self-hosted сервер [Immich](https://immich.app/)

[![Version](https://img.shields.io/badge/version-1.0.0-blue?style=for-the-badge)]()
[![Chrome](https://img.shields.io/badge/Chrome-116+-green?style=for-the-badge&logo=googlechrome)]()
[![Manifest](https://img.shields.io/badge/Manifest-V3-purple?style=for-the-badge)]()
[![License](https://img.shields.io/badge/license-MIT-orange?style=for-the-badge)]()

---

## ✨ Возможности

| Функция | Описание |
|---------|----------|
| 🖱️ **Контекстное меню** | Правый клик на фото → мгновенное сохранение в Immich |
| 📦 **Массовая загрузка** | Сохранение нескольких фото сразу с выбором количества |
| 📊 **Прогресс-бар** | Визуальный индикатор загрузки в реальном времени |
| 🏷️ **Метаданные** | Сохранение описания и даты создания фото |
| 🔔 **Уведомления** | Цветные уведомления об успехе/ошибке прямо на странице |
| 🔍 **Тест подключения** | Проверка связи с сервером Immich перед сохранением |
| 🔒 **Безопасность** | API ключ хранится только локально в браузере |
| 📁 **В библиотеку** | Фото сохраняются напрямую в основную библиотеку |

---

## 🚀 Быстрый старт

### 1. Установка расширения

```bash
# Клонируйте репозиторий
git clone https://github.com/YOUR_USERNAME/gphototoimmich.git

# Или скачайте ZIP архив
# GitHub → Code → Download ZIP
```

### 2. Загрузка в Chrome

1. Откройте Chrome и перейдите по адресу:
   ```
   chrome://extensions/
   ```

2. В правом верхнем углу включите **«Режим разработчика»**

3. Нажмите кнопку **«Загрузить распакованное расширение»**

4. Выберите папку `immich-saver` из скачанного репозитория

5. Готово! Иконка расширения появится в панели браузера 🎉

### 3. Настройка

1. Кликните на иконку расширения в панели браузера
2. Заполните поля:
   - **URL сервера** — адрес вашего Immich (например: `https://immich.example.com`)
   - **API Key** — ключ из настроек Immich
3. Нажмите **«🔍 Проверить»** для теста подключения
4. Нажмите **«💾 Сохранить»**

> 💡 **Где взять API ключ?**
> Immich → Настройки (шестерёнка) → API Keys → New API Key → Скопировать

---

## 📖 Использование

### Сохранение одного фото

1. Откройте [photos.google.com](https://photos.google.com)
2. Нажмите **правой кнопкой мыши** на фото
3. Выберите **«Сохранить фото в Immich»**
4. Фото автоматически загрузится на ваш сервер ✅

### Массовое сохранение

1. Откройте [photos.google.com](https://photos.google.com)
2. Нажмите **правой кнопкой мыши** на пустом месте страницы
3. Выберите **«Сохранить все фото на странице в Immich»**
4. Укажите количество фото для сохранения
5. Следите за прогрессом в popup окне расширения

---

## 📁 Структура проекта

```
gphototoimmich/
├── immich-saver/              # 📦 Расширение Chrome
│   ├── manifest.json          # Конфигурация (Manifest V3)
│   ├── background.js          # Service Worker (контекстное меню, API)
│   ├── content.js             # Контент-скрипт для Google Photos
│   ├── popup.html             # Интерфейс настроек
│   ├── popup.js               # Логика popup
│   └── icons/
│       └── icon.svg           # Иконка расширения
├── src/                       # 🌐 Лендинг (React + Vite)
│   ├── App.tsx                # Главный компонент
│   ├── main.tsx               # Точка входа
│   └── index.css              # Стили (Tailwind)
├── index.html                 # HTML шаблон
├── vite.config.js             # Конфигурация Vite
├── package.json               # Зависимости
└── README.md                  # Этот файл
```

---

## 🛠 Технологии

- **Chrome Extension Manifest V3** — современный стандарт расширений
- **Vanilla JavaScript** — без зависимостей в расширении
- **React + TypeScript** — лендинг для GitHub Pages
- **Vite** — сборщик для фронтенда
- **Tailwind CSS** — стилизация лендинга
- **JSZip + FileSaver** — генерация ZIP-архива в браузере
- **Immich API v2** — загрузка фото на сервер

---

## 🔒 Безопасность

- ✅ API ключ хранится **только локально** в `chrome.storage.local`
- ✅ Никакие данные **не отправляются** на сторонние серверы
- ✅ Все запросы идут **напрямую** на ваш сервер Immich
- ✅ Расширение работает **только** на домене `photos.google.com`
- ✅ Исходный код полностью открыт для проверки

---

## 📋 Требования

- **Chrome 116+** (или любой Chromium-based браузер: Edge, Brave, Opera)
- **Self-hosted сервер Immich** с доступным API
- **API ключ** с правами на загрузку ассетов

---

## ❓ FAQ

<details>
<summary><b>Почему не загружаются некоторые фото?</b></summary>
<br>
Google Photos может ограничивать доступ к оригинальным файлам через CORS. Расширение пытается загрузить изображение в максимально доступном качестве, но некоторые форматы могут быть недоступны.
</details>

<details>
<summary><b>Как перенести всю библиотеку целиком?</b></summary>
<br>
Для массовой миграции всей библиотеки лучше использовать:
1. <a href="https://takeout.google.com/">Google Takeout</a> — экспорт всех данных
2. <a href="https://github.com/simulot/immich-go">immich-go</a> — CLI инструмент для импорта в Immich

Это сохранит все метаданные, альбомы и GPS-координаты.
</details>

<details>
<summary><b>Фото сохраняются в альбом?</b></summary>
<br>
Нет, фото сохраняются напрямую в основную библиотеку Immich. Вы можете создать альбом и добавить фото вручную через интерфейс Immich.
</details>

<details>
<summary><b>Расширение работает с другими сайтами?</b></summary>
<br>
Текущая версия ограничена доменом `photos.google.com`. Для работы с другими сайтами можно изменить `matches` в `manifest.json`.
</details>

<details>
<summary><b>Ошибка "Could not load icon"</b></summary>
<br>
Убедитесь, что загружаете папку `immich-saver` целиком (с подпапкой `icons/`). Иконка находится в `immich-saver/icons/icon.svg`.
</details>

---

## 🤝 Вклад

Pull requests приветствуются! Для крупных изменений сначала откройте issue.

1. Форкните репозиторий
2. Создайте ветку для фичи (`git checkout -b feature/AmazingFeature`)
3. Закоммитьте изменения (`git commit -m 'Add AmazingFeature'`)
4. Запушьте в ветку (`git push origin feature/AmazingFeature`)
5. Откройте Pull Request

---

## 📄 Лицензия

Этот проект распространяется под лицензией [MIT](LICENSE).

---

## 🔗 Полезные ссылки

- [Immich](https://immich.app/) — self-hosted решение для фото и видео
- [Immich API Docs](https://immich.app/docs/api/) — документация API
- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/) — разработка расширений
- [immich-go](https://github.com/simulot/immich-go) — CLI инструмент для миграции
- [Google Takeout](https://takeout.google.com/) — экспорт данных из Google

---

<div align="center">

**Сделано с ❤️ для сообщества Immich**

[⭐ Поставьте звезду, если проект полезен!](https://github.com/YOUR_USERNAME/gphototoimmich)

</div>
