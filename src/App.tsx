import { useState } from 'react'

function App() {
  const [activeTab, setActiveTab] = useState<'overview' | 'install' | 'usage' | 'files'>('overview')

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
              <p className="text-blue-300 text-xs">Chrome Extension v2.0.0</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-medium">
              v2.0.0
            </span>
            <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs font-medium">
              Manifest V3
            </span>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 py-16 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-300 text-sm mb-6">
          <span>🚀</span>
          <span>Chrome Extension для миграции фото</span>
        </div>
        <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
          Сохраняйте фото из Google Photos
          <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-green-400">
            прямо в Immich
          </span>
        </h2>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto mb-8">
          Расширение для браузера Chrome, которое позволяет сохранять фотографии из Google Photos
          на ваш self-hosted сервер Immich с поддержкой метаданных и массовой загрузки.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <a href="#install" className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors">
            📦 Установить
          </a>
          <a href="#files" className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium transition-colors border border-white/10">
            📁 Исходный код
          </a>
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-6xl mx-auto px-6 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { icon: '🖱️', title: 'Контекстное меню', desc: 'Правый клик на фото → мгновенное сохранение' },
            { icon: '📦', title: 'Массовая загрузка', desc: 'Сохранение нескольких фото с выбором количества' },
            { icon: '📊', title: 'Прогресс-бар', desc: 'Визуальный индикатор загрузки в реальном времени' },
            { icon: '🏷️', title: 'Метаданные', desc: 'Сохранение описания и даты создания' },
            { icon: '🔔', title: 'Уведомления', desc: 'Цветные уведомления об успехе и ошибках' },
            { icon: '🔒', title: 'Безопасность', desc: 'API ключ хранится только локально в браузере' },
          ].map((feature, i) => (
            <div key={i} className="p-5 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors">
              <div className="text-2xl mb-3">{feature.icon}</div>
              <h3 className="text-white font-semibold mb-1">{feature.title}</h3>
              <p className="text-slate-400 text-sm">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Tabs Navigation */}
      <section className="max-w-6xl mx-auto px-6 pb-16" id="install">
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="flex border-b border-white/10">
            {[
              { id: 'overview', label: '📋 Обзор' },
              { id: 'install', label: '📦 Установка' },
              { id: 'usage', label: '🚀 Использование' },
              { id: 'files', label: '📁 Файлы' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'text-blue-400 border-b-2 border-blue-400 bg-blue-500/5'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {activeTab === 'overview' && <OverviewTab />}
            {activeTab === 'install' && <InstallTab />}
            {activeTab === 'usage' && <UsageTab />}
            {activeTab === 'files' && <FilesTab />}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 text-center text-slate-500 text-sm">
        <p>Google Photos to Immich Saver • MIT License • 2026</p>
      </footer>
    </div>
  )
}

function OverviewTab() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-white font-semibold text-lg mb-2">О расширении</h3>
        <p className="text-slate-300 leading-relaxed">
          Google Photos to Immich Saver — это расширение для Chrome, которое позволяет переносить фотографии
          из Google Photos на ваш self-hosted сервер Immich. Расширение использует Immich API v2 для загрузки
          изображений напрямую в основную библиотеку.
        </p>
      </div>

      <div>
        <h3 className="text-white font-semibold text-lg mb-2">Как это работает</h3>
        <ol className="space-y-3 text-slate-300">
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center text-xs font-bold">1</span>
            <span>Расширение добавляет пункты в контекстное меню на странице Google Photos</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center text-xs font-bold">2</span>
            <span>При клике правой кнопкой на фото, расширение загружает изображение через fetch()</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center text-xs font-bold">3</span>
            <span>Изображение отправляется на ваш сервер Immich через API endpoint /api/assets</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center text-xs font-bold">4</span>
            <span>Прогресс отображается в popup окне расширения и через уведомления на странице</span>
          </li>
        </ol>
      </div>

      <div>
        <h3 className="text-white font-semibold text-lg mb-2">Технические детали</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 bg-white/5 rounded-lg">
            <div className="text-slate-400 text-xs mb-1">Manifest</div>
            <div className="text-white font-mono text-sm">Version 3</div>
          </div>
          <div className="p-3 bg-white/5 rounded-lg">
            <div className="text-slate-400 text-xs mb-1">API</div>
            <div className="text-white font-mono text-sm">Immich API v2</div>
          </div>
          <div className="p-3 bg-white/5 rounded-lg">
            <div className="text-slate-400 text-xs mb-1">Форматы</div>
            <div className="text-white font-mono text-sm">JPG, PNG, WebP, HEIC</div>
          </div>
          <div className="p-3 bg-white/5 rounded-lg">
            <div className="text-slate-400 text-xs mb-1">Зависимости</div>
            <div className="text-white font-mono text-sm">Нет (Vanilla JS)</div>
          </div>
        </div>
      </div>
    </div>
  )
}

function InstallTab() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-white font-semibold text-lg mb-3">Установка расширения</h3>

        <div className="space-y-4">
          <div className="p-4 bg-white/5 rounded-lg border border-white/10">
            <h4 className="text-blue-400 font-medium mb-2">Шаг 1: Подготовка иконок</h4>
            <p className="text-slate-300 text-sm mb-2">
              Запустите скрипт генерации иконок в папке immich-saver:
            </p>
            <code className="block p-3 bg-black/30 rounded text-green-400 text-sm font-mono">
              cd immich-saver && node generate-icons.js
            </code>
          </div>

          <div className="p-4 bg-white/5 rounded-lg border border-white/10">
            <h4 className="text-blue-400 font-medium mb-2">Шаг 2: Загрузка в Chrome</h4>
            <ol className="text-slate-300 text-sm space-y-2">
              <li>1. Откройте <code className="text-blue-300">chrome://extensions/</code></li>
              <li>2. Включите <strong className="text-white">"Режим разработчика"</strong> (справа вверху)</li>
              <li>3. Нажмите <strong className="text-white">"Загрузить распакованное расширение"</strong></li>
              <li>4. Выберите папку <code className="text-blue-300">immich-saver</code></li>
            </ol>
          </div>

          <div className="p-4 bg-white/5 rounded-lg border border-white/10">
            <h4 className="text-blue-400 font-medium mb-2">Шаг 3: Настройка</h4>
            <ol className="text-slate-300 text-sm space-y-2">
              <li>1. Нажмите на иконку расширения в панели браузера</li>
              <li>2. Введите URL вашего сервера Immich</li>
              <li>3. Вставьте API ключ (Immich → Настройки → API Keys)</li>
              <li>4. Нажмите <strong className="text-white">"Проверить"</strong> для теста</li>
              <li>5. Нажмите <strong className="text-white">"Сохранить"</strong></li>
            </ol>
          </div>
        </div>
      </div>

      <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
        <h4 className="text-yellow-400 font-medium mb-1">⚠️ Важно</h4>
        <p className="text-yellow-200/80 text-sm">
          Для работы расширения вам нужен self-hosted сервер Immich с доступным API.
          API ключ можно создать в настройках Immich: Настройки → API Keys → New API Key.
        </p>
      </div>
    </div>
  )
}

function UsageTab() {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-white font-semibold text-lg mb-3">Использование</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 bg-white/5 rounded-lg border border-white/10">
            <div className="text-2xl mb-3">🖱️</div>
            <h4 className="text-white font-medium mb-2">Одно фото</h4>
            <ol className="text-slate-300 text-sm space-y-1">
              <li>1. Откройте photos.google.com</li>
              <li>2. Правый клик на фото</li>
              <li>3. "Сохранить фото в Immich"</li>
            </ol>
          </div>

          <div className="p-5 bg-white/5 rounded-lg border border-white/10">
            <div className="text-2xl mb-3">📦</div>
            <h4 className="text-white font-medium mb-2">Несколько фото</h4>
            <ol className="text-slate-300 text-sm space-y-1">
              <li>1. Откройте photos.google.com</li>
              <li>2. Правый клик на странице</li>
              <li>3. "Сохранить все фото"</li>
              <li>4. Укажите количество</li>
            </ol>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-white font-semibold text-lg mb-3">Где найти API ключ</h3>
        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
          <ol className="text-slate-300 text-sm space-y-2">
            <li className="flex items-start gap-2">
              <span className="text-blue-400">→</span>
              <span>Откройте ваш сервер Immich в браузере</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-400">→</span>
              <span>Перейдите в <strong className="text-white">Настройки</strong> (шестерёнка)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-400">→</span>
              <span>Найдите раздел <strong className="text-white">API Keys</strong></span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-400">→</span>
              <span>Нажмите <strong className="text-white">New API Key</strong></span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-400">→</span>
              <span>Скопируйте сгенерированный ключ</span>
            </li>
          </ol>
        </div>
      </div>

      <div>
        <h3 className="text-white font-semibold text-lg mb-3">Подсказки</h3>
        <div className="space-y-2">
          {[
            'Для массовой миграции всей библиотеки лучше использовать Google Takeout + immich-go',
            'Расширение лучше подходит для сохранения отдельных фото или небольших групп',
            'При загрузке большого количества фото, сервер может быть нагружен — делайте паузы',
            'Фото сохраняются в основную библиотеку, не в отдельный альбом',
          ].map((tip, i) => (
            <div key={i} className="flex items-start gap-2 p-3 bg-white/5 rounded-lg">
              <span className="text-green-400">💡</span>
              <span className="text-slate-300 text-sm">{tip}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function FilesTab() {
  const files = [
    {
      name: 'manifest.json',
      desc: 'Конфигурация расширения (Manifest V3)',
      lang: 'json',
    },
    {
      name: 'background.js',
      desc: 'Service Worker — контекстное меню, тест подключения',
      lang: 'javascript',
    },
    {
      name: 'content.js',
      desc: 'Контент-скрипт для Google Photos — загрузка фото',
      lang: 'javascript',
    },
    {
      name: 'popup.html',
      desc: 'Интерфейс настроек расширения',
      lang: 'html',
    },
    {
      name: 'popup.js',
      desc: 'Логика popup — сохранение настроек, прогресс',
      lang: 'javascript',
    },
    {
      name: 'generate-icons.js',
      desc: 'Скрипт генерации PNG иконок',
      lang: 'javascript',
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-white font-semibold text-lg">Структура проекта</h3>
        <span className="text-slate-400 text-sm">immich-saver/</span>
      </div>

      <div className="space-y-2">
        {files.map((file, i) => (
          <div key={i} className="flex items-center gap-4 p-4 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition-colors">
            <div className="flex-shrink-0 w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center">
              <span className="text-blue-400 text-sm font-mono">
                {file.lang === 'json' ? '{}' : file.lang === 'html' ? '<>' : 'JS'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white font-mono text-sm">{file.name}</div>
              <div className="text-slate-400 text-xs mt-0.5">{file.desc}</div>
            </div>
            <span className="text-slate-500 text-xs px-2 py-1 bg-white/5 rounded">
              {file.lang}
            </span>
          </div>
        ))}
      </div>

      <div className="p-4 bg-white/5 rounded-lg border border-white/10">
        <h4 className="text-white font-medium mb-2">📁 Структура папок</h4>
        <pre className="text-slate-300 text-sm font-mono leading-relaxed">
{`immich-saver/
├── manifest.json       # Конфигурация (Manifest V3)
├── background.js       # Service Worker
├── content.js          # Контент-скрипт
├── popup.html          # Интерфейс настроек
├── popup.js            # Логика popup
├── generate-icons.js   # Генератор иконок
├── README.md           # Документация
├── CHANGELOG.md        # История изменений
├── LICENSE             # MIT лицензия
├── .gitignore          # Git ignore
└── icons/
    ├── icon.svg        # SVG шаблон
    ├── icon16.png      # 16x16
    ├── icon48.png      # 48x48
    └── icon128.png     # 128x128`}
        </pre>
      </div>
    </div>
  )
}

export default App
