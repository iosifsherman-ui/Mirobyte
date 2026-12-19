# BANK OF MIROBYTE — Регламент подготовки и перехода на «Сезон 2027»

> **Внимание:** v6.0.0 **не запускает** автоматический сброс экономики. Все шаги ниже выполняются вручную владельцем проекта в запланированное окно технического обслуживания.

## 1. Что сохраняется на 100%
- Учётные записи (`username`, `passwordHash`, `passwordSalt`, `role`, `registeredAt`, `avatar`).
- Вся кастомизация профиля: `avatarFrame`, `ownedFrames`, `ownedTitles`, `ownedCardDesigns`, `ownedProfileHeaders`, `ownedDecorations`, `cardTheme`, `cardBgImage`, `customStatus`, `profileSettings`, `devicePrefs`.
- Коллекции в инвентаре: картины (`art`), драгоценности (`jewelry`), марки, автопарк (`garage`).
- Достижения (`honorsUnlocked`), `prestige` и новый памятный архив `seasonArchive/2026`.
- Настройки сайта, кастомные фоны шапок и дизайны карт (`bankData/settings`).

## 2. Что сбрасывается к старту Сезона 2027
- Денежный баланс (`balance` → стартовый капитал, по умолчанию `5 000 ฿`).
- Промыслы (`businesses`), недвижимость (`realEstate`), космические локации и базы (`inventory` с `category === 'cosmos'`, `cosmicBases`).
- Казначейские вклады (`treasuryDeposits`), биржевой портфель и ордера (`portfolio`, `limitOrders`), активные экспедиции (`spaceExpedition`), суточные счётчики Полигона и налоговые циклы.
- Временные узлы: активные займы (`loans`), P2P-объявления (`marketListings`) и аукционы (`auctions`).

## 3. Архив «Зал Славы • Сезон 2026» и идемпотентность наград
- В `bankData/seasonArchive/2026` сохраняется Топ-50 игроков Сезона 2026.
- В каждом профиле сохраняется `user.seasonArchive['2026']` (место, итоговый баланс и капитал), что автоматически отображает памятный бейдж **«🏛️ Зал Славы • 2026»** в публичном профиле.
- Повторный запуск скрипта **не выдаёт дубликаты наград**, так как проверяется флаг `user.seasonRewardsGranted['2026'] === true`.

## 4. Пошаговая инструкция запуска (CLI)

### Шаг 1. Экспорт и резервная копия (Backup + SHA-256)
Экспортируйте JSON базы данных из Firebase Console (`Realtime Database → Export JSON`) в файл `prod-export.json`, затем создайте заверенную резервную копию:
```bash
node scripts/season-2027/migrate-season-2027.mjs \
  --mode=backup \
  --input=./prod-export.json \
  --out=./backups/season-2026-backup.json
```

### Шаг 2. Проверка резервной копии
```bash
node scripts/season-2027/migrate-season-2027.mjs \
  --mode=verify-backup \
  --backup=./backups/season-2026-backup.json
```

### Шаг 3. Тестовый прогон (Dry-Run) на копии
Исходный файл не изменяется; результат пишется в отдельный файл для проверки:
```bash
node scripts/season-2027/migrate-season-2027.mjs \
  --mode=dry-run \
  --input=./backups/season-2026-backup.json \
  --out=./backups/season-2027-preview.json \
  --start-balance=5000
```

### Шаг 4. Применение (только после ручной проверки `season-2027-preview.json`)
Импортируйте проверенный `season-2027-preview.json` в Firebase Realtime Database в режиме технического обслуживания.

### Шаг 5. Процедура отката (Rollback)
Если требуется восстановить состояние из резервной копии (с предварительной проверкой SHA-256):
```bash
node scripts/season-2027/migrate-season-2027.mjs \
  --mode=rollback \
  --backup=./backups/season-2026-backup.json \
  --target=./backups/restored-db.json
```
Затем импортируйте `restored-db.json` обратно в Firebase Console.
