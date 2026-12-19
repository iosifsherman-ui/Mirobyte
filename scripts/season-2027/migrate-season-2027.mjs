#!/usr/bin/env node
// =========================================================================
// FILE: scripts/season-2027/migrate-season-2027.mjs
// BANK OF MIROBYTE v6.0.0 — Инструмент подготовки и миграции «Сезон 2027»
//
// ВАЖНО: Этот скрипт НЕ запускает автоматический сброс в продакшене!
// Все операции выполняются явно по флагу --mode:
//   --mode=backup         — создать резервную копию + SHA-256 контрольную сумму
//   --mode=verify-backup  — проверить целостность резервной копии и SHA-256
//   --mode=dry-run        — тестовый прогон миграции на локальной копии JSON
//   --mode=rollback       — откат файла БД к проверенной резервной копии
// =========================================================================

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function parseArgs(argv) {
  const args = {};
  for (const token of argv.slice(2)) {
    if (!token.startsWith('--')) continue;
    const eq = token.indexOf('=');
    if (eq === -1) args[token.slice(2)] = true;
    else args[token.slice(2, eq)] = token.slice(eq + 1);
  }
  return args;
}

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function readJsonChecked(filePath) {
  const raw = fs.readFileSync(filePath);
  const hash = sha256Buffer(raw);
  const data = JSON.parse(raw.toString('utf8'));
  return { data, raw, hash };
}

function writeJsonAtomic(filePath, data) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.tmp.${process.pid}`;
  const serialized = JSON.stringify(data, null, 2) + '\n';
  fs.writeFileSync(tmp, serialized, 'utf8');
  fs.renameSync(tmp, filePath);
  return sha256Buffer(Buffer.from(serialized, 'utf8'));
}

function estimateUserNetWorth(u) {
  if (!u || typeof u !== 'object') return 0;
  let total = Math.max(0, Math.round(Number(u.balance || 0)));
  if (u.treasuryDeposits && typeof u.treasuryDeposits === 'object') {
    for (const d of Object.values(u.treasuryDeposits)) {
      total += Math.max(0, Math.round(Number(d?.principal || 0)));
    }
  }
  if (Array.isArray(u.inventory)) {
    for (const it of u.inventory) {
      total += Math.max(0, Math.round(Number(it?.price || 0)));
    }
  }
  if (u.realEstate && typeof u.realEstate === 'object') {
    for (const rd of Object.values(u.realEstate)) {
      total += Math.max(0, Math.round(Number(rd?.count || 0))) * 1000000;
    }
  }
  return total;
}

function cmdBackup(args) {
  if (!args.input || !args.out) {
    throw new Error('Требуются параметры --input=<source.json> и --out=<backup.json>');
  }
  const { data } = readJsonChecked(args.input);
  if (!data || typeof data !== 'object' || !data.bankData || !data.bankData.users) {
    throw new Error('Некорректная структура БД: отсутствует bankData.users');
  }
  const hash = writeJsonAtomic(args.out, data);
  const shaPath = `${args.out}.sha256`;
  fs.writeFileSync(shaPath, `${hash}  ${path.basename(args.out)}\n`, 'utf8');

  const users = Object.values(data.bankData.users || {});
  const totalBalance = users.reduce((s, u) => s + Math.max(0, Number(u?.balance || 0)), 0);
  const summary = {
    mode: 'backup',
    backupFile: args.out,
    sha256File: shaPath,
    sha256: hash,
    userCount: users.length,
    totalBalance,
    createdAt: new Date().toISOString()
  };
  console.log(JSON.stringify(summary, null, 2));
}

function cmdVerifyBackup(args) {
  if (!args.backup) {
    throw new Error('Требуется параметр --backup=<backup.json>');
  }
  const { data, hash } = readJsonChecked(args.backup);
  const shaPath = `${args.backup}.sha256`;
  let checksumVerified = false;
  if (fs.existsSync(shaPath)) {
    const expected = fs.readFileSync(shaPath, 'utf8').trim().split(/\s+/)[0];
    if (expected !== hash) {
      throw new Error(`Контрольная сумма SHA-256 не совпадает! Ожидалось: ${expected}, получено: ${hash}`);
    }
    checksumVerified = true;
  }
  if (!data?.bankData?.users || typeof data.bankData.users !== 'object') {
    throw new Error('Проверка провалена: отсутствует узел bankData.users');
  }
  const userKeys = Object.keys(data.bankData.users);
  const summary = {
    mode: 'verify-backup',
    backupFile: args.backup,
    sha256: hash,
    checksumVerified,
    userCount: userKeys.length,
    hasSettings: Boolean(data.bankData.settings),
    status: 'OK'
  };
  console.log(JSON.stringify(summary, null, 2));
}

function cmdDryRun(args) {
  if (!args.input || !args.out) {
    throw new Error('Требуются параметры --input=<source.json> и --out=<preview.json>');
  }
  const startBalance = Math.max(0, Math.round(Number(args['start-balance'] ?? 5000)));
  const { data } = readJsonChecked(args.input);
  if (!data?.bankData?.users || typeof data.bankData.users !== 'object') {
    throw new Error('Некорректная структура БД: отсутствует bankData.users');
  }

  // Глубокое клонирование — исходный файл не затрагивается
  const next = JSON.parse(JSON.stringify(data));
  const usersMap = next.bankData.users;
  const nowIso = new Date().toISOString();

  // 1. Формируем рейтинг Сезона 2026 (если архив ещё не создан)
  const ranked = Object.entries(usersMap)
    .map(([uKey, u]) => ({
      uKey,
      username: u?.username || uKey,
      finalBalance: Math.max(0, Math.round(Number(u?.balance || 0))),
      finalNetWorth: estimateUserNetWorth(u),
      businessesCount: Object.keys(u?.businesses || {}).length,
      realEstateCount: Object.values(u?.realEstate || {}).reduce((s, r) => s + Number(r?.count || 0), 0),
      honorsCount: Array.isArray(u?.honorsUnlocked) ? u.honorsUnlocked.length : Object.keys(u?.honorsUnlocked || {}).length
    }))
    .sort((a, b) => b.finalNetWorth - a.finalNetWorth);

  const rankByKey = new Map();
  ranked.forEach((row, idx) => rankByKey.set(row.uKey, { ...row, rank: idx + 1 }));

  if (!next.bankData.seasonArchive) next.bankData.seasonArchive = {};
  if (!next.bankData.seasonArchive['2026']) {
    next.bankData.seasonArchive['2026'] = {
      season: '2026',
      archivedAt: nowIso,
      totalUsers: ranked.length,
      topLeaderboard: ranked.slice(0, 50).map((r, i) => ({
        rank: i + 1,
        username: r.username,
        finalBalance: r.finalBalance,
        finalNetWorth: r.finalNetWorth,
        businessesCount: r.businessesCount,
        realEstateCount: r.realEstateCount,
        honorsCount: r.honorsCount
      }))
    };
  }

  let rewardsGrantedNow = 0;
  let rewardsAlreadyGranted = 0;
  let preservedCollectibles = 0;
  let removedCosmosItems = 0;

  // 2. Переносим каждого игрока: сохраняем аккаунт, коллекции и кастомизацию, сбрасываем только экономику
  for (const [uKey, u] of Object.entries(usersMap)) {
    if (!u || typeof u !== 'object') continue;
    const rankRow = rankByKey.get(uKey);

    if (!u.seasonArchive || typeof u.seasonArchive !== 'object') u.seasonArchive = {};
    if (!u.seasonArchive['2026']) {
      u.seasonArchive['2026'] = {
        rank: rankRow?.rank || null,
        finalBalance: rankRow?.finalBalance || 0,
        finalNetWorth: rankRow?.finalNetWorth || 0,
        archivedAt: nowIso
      };
    }

    if (!u.seasonRewardsGranted || typeof u.seasonRewardsGranted !== 'object') u.seasonRewardsGranted = {};
    if (!u.seasonRewardsGranted['2026']) {
      u.seasonRewardsGranted['2026'] = true;
      rewardsGrantedNow += 1;

      if (!Array.isArray(u.ownedTitles)) u.ownedTitles = [];
      if (!u.ownedTitles.includes('season_2026_veteran')) u.ownedTitles.push('season_2026_veteran');
      if (rankRow && rankRow.rank <= 10 && !u.ownedTitles.includes('season_2026_legend')) {
        u.ownedTitles.push('season_2026_legend');
      }
      if (!u.honorsUnlocked || typeof u.honorsUnlocked !== 'object' || Array.isArray(u.honorsUnlocked)) {
        const prevArr = Array.isArray(u.honorsUnlocked) ? u.honorsUnlocked : [];
        u.honorsUnlocked = {};
        prevArr.forEach(id => { if (id) u.honorsUnlocked[id] = true; });
      }
      u.honorsUnlocked['season_2026_hall_of_fame'] = true;
    } else {
      rewardsAlreadyGranted += 1;
    }

    // Сброс ТОЛЬКО экономических полей
    u.balance = startBalance;
    u.businesses = {};
    u.realEstate = {};
    u.cosmicBases = {};
    u.cosmicRentLastCollected = {};
    u.treasuryDeposits = {};
    u.portfolio = {};
    u.limitOrders = {};
    u.spaceExpedition = null;
    u.polygonDailyEarned = 0;
    u.polygonDailyDate = null;
    u.taxCycleStartMs = Date.now();
    u.lastTaxBillMs = Date.now();

    // В инвентаре сохраняем 100% коллекций (картины, драгоценности, марки, авто), убираем только космо-локации
    if (Array.isArray(u.inventory)) {
      const kept = [];
      for (const item of u.inventory) {
        if (item && item.category === 'cosmos') {
          removedCosmosItems += 1;
        } else if (item) {
          kept.push(item);
          preservedCollectibles += 1;
        }
      }
      u.inventory = kept;
    }
  }

  // 3. Очистка временных рыночных узлов (настройки, дизайны, профили и архив сохраняются)
  next.bankData.loans = {};
  next.bankData.marketListings = {};
  next.bankData.auctions = {};
  if (next.bankData.treasury && typeof next.bankData.treasury === 'object') {
    next.bankData.treasury.balance = 0;
  }

  const outHash = writeJsonAtomic(args.out, next);
  const summary = {
    mode: 'dry-run',
    inputFile: args.input,
    outputFile: args.out,
    outputSha256: outHash,
    startBalance,
    totalUsersProcessed: ranked.length,
    rewardsGrantedNow,
    rewardsAlreadyGranted,
    preservedCollectibles,
    removedCosmosItems,
    seasonArchiveCount: next.bankData.seasonArchive['2026'].topLeaderboard.length,
    status: 'OK'
  };
  console.log(JSON.stringify(summary, null, 2));
}

function cmdRollback(args) {
  if (!args.backup || !args.target) {
    throw new Error('Требуются параметры --backup=<backup.json> и --target=<target.json>');
  }
  const { data, hash } = readJsonChecked(args.backup);
  const shaPath = `${args.backup}.sha256`;
  if (fs.existsSync(shaPath)) {
    const expected = fs.readFileSync(shaPath, 'utf8').trim().split(/\s+/)[0];
    if (expected !== hash) {
      throw new Error(`Откат отменён: SHA-256 резервной копии не совпадает!`);
    }
  }
  const restoredHash = writeJsonAtomic(args.target, data);
  const summary = {
    mode: 'rollback',
    backupFile: args.backup,
    restoredTarget: args.target,
    sha256: restoredHash,
    userCount: Object.keys(data?.bankData?.users || {}).length,
    status: 'RESTORED'
  };
  console.log(JSON.stringify(summary, null, 2));
}

try {
  const args = parseArgs(process.argv);
  const mode = args.mode;
  if (mode === 'backup') cmdBackup(args);
  else if (mode === 'verify-backup') cmdVerifyBackup(args);
  else if (mode === 'dry-run') cmdDryRun(args);
  else if (mode === 'rollback') cmdRollback(args);
  else {
    console.error('Использование: node scripts/season-2027/migrate-season-2027.mjs --mode=<backup|verify-backup|dry-run|rollback> [...]');
    process.exit(1);
  }
} catch (err) {
  console.error('[Season 2027 Toolkit Error]', err.message);
  process.exit(1);
}
