BANK OF MIROBYTE — Инструкции и жёсткие правила для ИИ-агентов (GitHub Copilot)

Ты работаешь с живым веб-проектом BANK OF MIROBYTE (bank-of-mirobyte.ru, хостинг на GitHub Pages). В базе данных хранятся реальные игровые профили, балансы и история транзакций, поэтому любые правки должны быть точечными, обратно совместимыми и безопасными.

Всегда отвечай разработчику на русском языке, кратко объясняй логику и архитектуру внесённых изменений и не переписывай целиком большие файлы (index.html, js/core.js, js/ui.js), если задача решается локальной правкой.

1. Стек и архитектура (НЕ МЕНЯТЬ)

Чистый статический фронтенд без сборщика: никаких npm, package.json, Vite, Webpack, React, Vue или TypeScript. Сайт должен запускаться напрямую на GitHub Pages.

Подключённые CDN в index.html:

Tailwind CSS (cdn.tailwindcss.com) с кастомной палитрой bank.* и шрифтами Cinzel, Inter, JetBrains Mono;

FontAwesome 6.5.1, qrcodejs, jsQR;

Firebase SDK v8.10.1 (синтаксис firebase.database(), db.ref(...)). Запрещено переходить на модульный Firebase v9/v10+ и ломать совместимость с текущим firebase.database().

Единая точка входа: <script type="module" src="./js/core.js"></script> в конце index.html. Не ломай относительные пути ./js/....

Разделение ответственности 3 модулей:

js/math.js — строго чистая логика: константы, каталоги, формулы экономики/налогов/биржи/сапёра, форматирование ฿, cleanFirebaseObject, escapeHtml, криптография PBKDF2-SHA256. Нельзя добавлять сюда работу с DOM или вызовы Firebase.

js/ui.js — рендер DOM, модальные окна, графики, тосты. Связывается с ядром через bindCoreToUI(coreRef) — не создавай циклических импортов из core.js напрямую в ui.js.

js/core.js — Firebase RTDB, кэш MirobyteCache, состояние (state, appData, userPrefs), атомарные транзакции, бизнес-логика, слушатели и таймеры.

Новые крупные модули (например, система питомцев pants.js, мини-игры или WebGL2-шейдеры) выноси в отдельные ES-модули внутри js/ и подключай аккуратно, не раздувая core.js и ui.js без необходимости.

2. Критический мост Object.assign(window, ...)

Поскольку js/core.js загружается как ES-модуль (type="module"), функции внутри него не видны глобально. Более 140 обработчиков в index.html (onclick, onsubmit, oninput, onchange) работают только благодаря блоку Object.assign(window, { ... }) в конце js/core.js.

Никогда не удаляй и не переименовывай функции из Object.assign(window, { ... }), не проверив все вызовы в index.html и js/ui.js.

Каждую новую функцию, которую ты вешаешь на HTML-кнопку или форму, обязательно регистрируй в Object.assign(window, { ... }) в js/core.js.

Не переименовывай существующие DOM id в index.html (особенно модалки, поля автодополнения и вкладки), не обновив все document.getElementById(...) в js/ui.js и js/core.js.

3. Firebase Realtime Database — неприкосновенная схема данных

Проект подключён к боевой базе https://mirobyte-bank-default-rtdb.firebaseio.com.

Запрещено переименовывать, удалять или менять структуру существующих узлов в bankData/:

bankData/users/{login} (balance, businesses, realEstate, cosmicBases, inventory, passwordHash, passwordSalt, passwordVersion);

bankData/transactions, bankData/loans, bankData/mailBox, bankData/messages;

bankData/marketAssets, bankData/marketListings, bankData/p2pOffers, bankData/p2pAuctions, bankData/courtTransfers;

bankData/settings (activeEvent, appIcon, business/catalog, business/globalMultiplier, casino, economy, shopPrices);

bankData/bankReserve, bankData/customMoneySupply, bankData/bankEmblemImage, bankData/banknoteImages, bankData/cardDesigns, bankData/securityLogs.

Всегда прогоняй объекты через cleanFirebaseObject(obj) перед записью в Firebase — наличие undefined в любом поле роняет запись в RTDB.

Любое изменение баланса делай только через atomicBalanceChange(...) или runTransaction(...). Запрещено делать set(user.balance - price) без транзакции.

Любую денежную или активную операцию с кнопки оборачивай в withOperationLock(lockKey, btnEl, asyncFn), чтобы исключить двойное списание при двойном клике.

Время и таймеры: для налогов (72 ч), P2P-аукционов (24 ч), судебных передач, кулдаунов и автоочистки Телеграфа (7 дней) используй getServerTime() / serverTimestamp() (синхронизация через .info/serverTimeOffset), а не сырой Date.now().

4. Безопасность, права доступа и демо-режим

Авторизация и пароли: используется PBKDF2-SHA256 (PASSWORD_ITERATIONS = 120000, derivePasswordHash, createPasswordRecord, timingSafeEqualString, migrateUserCredentialsToSecureNode) и защита от перебора (AUTH_RATE_LIMIT). Запрещено упрощать хеширование, хранить пароли в открытом виде или ломать миграцию старых аккаунтов.

Владелец и админ-панель (/admin): владелец системы — OWNER_USERNAME = 'iosif'. Все админские действия обязаны проверять guardAdminAction(...), isCurrentUserOwner() / isCurrentUserAdmin().

Демо-режим (state.isDemoMode): строго Read-Only. Любая функция, изменяющая данные в Firebase, должна начинаться с проверки if (guardDemoReadOnly()) return;.

Защита от XSS: любой пользовательский ввод (ники, комментарии переводов, сообщения Телеграфа, названия лотов) перед вставкой в innerHTML обязан проходить через escapeHtml(...).

Секреты: никогда не хардкодь реальные ключи в GEMINI_API_KEY или другие переменные, попадающие в Git.

5. Кэш, маршрутизация и фоновые циклы

Кэш (MirobyteCache): IndexedDB MirobyteBankCacheDB и ключи localStorage (mirobyte_active_user, mirobyte_cached_profile, mirobyte_cached_emblem, mb_pref_*) обеспечивают мгновенный старт сайта до загрузки Firebase. Не ломай hydrateFromMirobyteCache() и имена ключей.

Hash-роутинг: маршруты /, /admin, /market, /earn, /club обрабатываются через navigateRoute() и hashchange. Не заменяй их на history.pushState без учёта ограничений GitHub Pages.

Фоновые интервалы в js/core.js: уже работают 3 цикла (1 сек — счётчики, суды, аукционы; 45 сек — тик биржи; 15 сек — налоги и износ авто). Не плоди лишние setInterval и для перерисовки интерфейса используй requestRender().

6. Дизайн, стиль и экономические константы

Визуальный стиль: «Императорский Кибер-Банк» — тёмно-изумрудная/болотная тема (bank-void: #020604, bank-surface: #0d281e, bank-border: #1a4735) с золотыми (bank-gold: #e6c875) и изумрудными (bank-emerald: #10b981) акцентами, шрифт заголовков .font-royal (Cinzel), моноширинные числа (JetBrains Mono). Запрещено менять палитру на светлую или стандартную синюю тему.

Интерфейс и валюта: все тексты интерфейса строго на русском языке, валюта — байти (฿) с форматированием через formatBaity(...) (฿, K₿, M₿, G₿, T₿, P₿).

Мобильная адаптивность: проверяй совместимость с phone-shell-mode и узкими экранами (сайт активно используется с телефона и в режиме DeX).

Экономические формулы и лимиты в js/math.js (ASSET_SELL_TAX_RATE, LUXURY_RESALE_TAX_RATE, P2P_BANK_FEE_RATE, TAX_DECLARATION_PERIOD_MS, POLYGON_DAILY_EARN_LIMIT, MAX_USER_BUSINESSES и др.) — не меняй без прямого запроса разработчика.
