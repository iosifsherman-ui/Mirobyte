// =========================================================================
// BANK OF MIROBYTE V7.0.0 — Фильтр имён питомцев (клиентская проверка)
// ВАЖНО: окончательная проверка всегда выполняется также на сервере
// (server/functions/pets.js).
// =========================================================================

export const PET_NAME_MIN_LEN = 2;
export const PET_NAME_MAX_LEN = 20;

// Таблица приведения латинских/визуально похожих символов и leetspeak к кириллице
const HOMOGLYPH_MAP = {
  'a': 'а', '@': 'а', '4': 'а',
  'b': 'в', '8': 'в',
  'c': 'с',
  'e': 'е', '3': 'е', 'ё': 'е',
  'g': 'г', '9': 'г',
  'h': 'х', 'x': 'х',
  'i': 'и', '1': 'и', '!': 'и', '|': 'и',
  'k': 'к',
  'm': 'м',
  'n': 'н',
  'o': 'о', '0': 'о',
  'p': 'р',
  's': 'с', '$': 'с', '5': 'с',
  't': 'т', '7': 'т',
  'u': 'у', 'y': 'у',
  'v': 'в',
  'w': 'ш',
  'z': 'з',
  '6': 'б'
};

// Компактный список запрещённых корней/слов (мат, оскорбления, насилие/дискриминация)
// в нормализованном нижнем регистре (без пробелов/знаков).
const BANNED_ROOTS = [
  'хуй', 'хуя', 'хуе', 'хуи', 'хую', 'хер',
  'пизд', 'пздц',
  'ебат', 'ебан', 'ебал', 'ебут', 'ебл', 'ёба', 'ебну', 'уеб', 'заеб', 'поеб', 'наеб', 'разъеб', 'выёб',
  'бляд', 'блят', 'бля',
  'сука', 'суки', 'сучк',
  'мудак', 'мудил', 'мудо',
  'пидор', 'пидар', 'педик', 'педер', 'гомик',
  'гандон', 'гондон', 'залуп', 'шлюх', 'шалав', 'проститут',
  'долбоеб', 'долбаеб', 'даун', 'дебил', 'идиот', 'кретин', 'урод', 'тварь', 'мраз', 'гнид',
  'сдохни', 'убей', 'нацист', 'гитлер', 'фашист', 'нигг', 'хач', 'чурк',
  'fuck', 'shit', 'bitch', 'asshole', 'cunt', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'dick', 'pussy', 'cock', 'nazi', 'hitler', 'rape', 'xuy', 'huy', 'hui', 'blat', 'blya', 'pizd', 'ebat', 'syka', 'suka'
];

export function normalizeForProfanityCheck(raw) {
  if (typeof raw !== 'string') return '';
  const lower = raw.toLowerCase().normalize('NFKC');
  let mapped = '';
  for (const ch of lower) {
    if (HOMOGLYPH_MAP[ch]) {
      mapped += HOMOGLYPH_MAP[ch];
    } else {
      mapped += ch;
    }
  }
  // Убираем разделители, пробелы, дефисы, точки, подчёркивания и нуль-ширинные символы
  const compact = mapped.replace(/[\s\-_.,:;!?'"`~^()*+=/\\|[\]{}<>\u200B-\u200D\uFEFF]+/g, '');
  // Схлопываем 3+ повторяющихся символа подряд (например "хуууй" -> "хуй")
  return compact.replace(/(.)\1{2,}/g, '$1$1');
}

export function normalizeEnglishCompact(raw) {
  if (typeof raw !== 'string') return '';
  const lower = raw.toLowerCase().normalize('NFKC');
  const leet = lower
    .replace(/@|4/g, 'a')
    .replace(/3/g, 'e')
    .replace(/1|!/g, 'i')
    .replace(/0/g, 'o')
    .replace(/\$|5/g, 's')
    .replace(/7/g, 't')
    .replace(/8/g, 'b');
  return leet
    .replace(/[\s\-_.,:;!?'"`~^()*+=/\\|[\]{}<>\u200B-\u200D\uFEFF]+/g, '')
    .replace(/(.)\1{2,}/g, '$1$1');
}

/**
 * Проверяет корректность имени питомца.
 * @param {string} rawName
 * @returns {{ ok: boolean, cleanName?: string, reason?: string, code?: string }}
 */
export function validatePetName(rawName) {
  if (typeof rawName !== 'string') {
    return { ok: false, code: 'INVALID_TYPE', reason: 'Имя должно быть строкой.' };
  }
  const cleanName = rawName.trim().replace(/\s+/g, ' ');
  if (cleanName.length < PET_NAME_MIN_LEN) {
    return { ok: false, code: 'TOO_SHORT', reason: `Минимум ${PET_NAME_MIN_LEN} символа.` };
  }
  if (cleanName.length > PET_NAME_MAX_LEN) {
    return { ok: false, code: 'TOO_LONG', reason: `Максимум ${PET_NAME_MAX_LEN} символов.` };
  }
  // Разрешаем кириллицу, латиницу, цифры, пробел, дефис и апостроф
  if (!/^[a-zA-Zа-яА-ЯёЁ0-9\s\-']+$/u.test(cleanName)) {
    return { ok: false, code: 'INVALID_CHARS', reason: 'Допустимы только буквы, цифры, пробел и дефис.' };
  }

  const normRu = normalizeForProfanityCheck(cleanName);
  const normRuSingle = normRu.replace(/(.)\1+/g, '$1');
  const normEn = normalizeEnglishCompact(cleanName);
  const normEnSingle = normEn.replace(/(.)\1+/g, '$1');

  for (const root of BANNED_ROOTS) {
    const isAscii = /^[a-z]+$/.test(root);
    if (isAscii) {
      if (normEn.includes(root) || normEnSingle.includes(root)) {
        return {
          ok: false,
          code: 'PROFANITY',
          reason: 'Имя содержит запрещённые или оскорбительные слова (п. 3.6 правил Банка).'
        };
      }
    } else {
      const rNorm = normalizeForProfanityCheck(root);
      if (normRu.includes(rNorm) || normRuSingle.includes(rNorm)) {
        return {
          ok: false,
          code: 'PROFANITY',
          reason: 'Имя содержит запрещённые или оскорбительные слова (п. 3.6 правил Банка).'
        };
      }
    }
  }

  return { ok: true, cleanName };
}
