/** Лимит символов для массового поиска (задача: ~5000). */
export const MASS_SEARCH_CHAR_LIMIT = 5000;

/** Канонический разделитель в поле и подсказках. */
export const MASS_SEARCH_JOIN = '; ';

/**
 * Разделители массового поиска: точка с запятой, переносы, табы,
 * unicode line/paragraph separators (вставки из Excel/доков).
 * Пробел и запятая не разделители (запятая может быть в названии).
 */
const LINE_BREAK_CHARS_RE = /[\r\n\t\u000b\u000c\u0085\u2028\u2029]/;
const MASS_SEARCH_SPLIT_RE = /[;\r\n\t\u000b\u000c\u0085\u2028\u2029]+/;

/** Есть ли в строке перенос/таб (включая unicode). */
export function hasLineBreakChars(text: string): boolean {
  return LINE_BREAK_CHARS_RE.test(text);
}

export function isMassSearchOverLimit(raw: string): boolean {
  return raw.length > MASS_SEARCH_CHAR_LIMIT;
}

/**
 * Обрезает запрос до лимита символов.
 * По возможности режет по последней `;`, чтобы не оставлять обрезанный ID.
 */
export function clampMassSearchInput(
  raw: string,
  limit: number = MASS_SEARCH_CHAR_LIMIT,
): { value: string; truncated: boolean } {
  if (raw.length <= limit) return { value: raw, truncated: false };
  const sliced = raw.slice(0, limit);
  const lastSep = sliced.lastIndexOf(';');
  const value =
    lastSep > Math.floor(limit * 0.5)
      ? sliced.slice(0, lastSep).replace(/[;\s]+$/g, '')
      : sliced;
  return { value, truncated: true };
}

/**
 * Строка выглядит как список ID: есть `;` перенос или таб, нет букв и `/`,
 * каждый элемент — только цифры.
 */
export function looksLikeIdList(raw: string): boolean {
  if (!/[;\n\r\t]/.test(raw)) return false;
  if (/[^\d\s;]/.test(raw)) return false;
  const tokens = raw
    .split(MASS_SEARCH_SPLIT_RE)
    .map((t) => t.trim())
    .filter(Boolean);
  return tokens.length >= 1 && tokens.every((t) => /^\d+$/.test(t));
}

/**
 * Любой перенос строки (и таб) → `; ` прямо в значении поля.
 * Уже стоящие `;` не дублируем: `a;\nb` → `a; b`, не `a; ; b`.
 */
export function normalizePastedIdList(text: string): string {
  if (!hasLineBreakChars(text)) return text;
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split(MASS_SEARCH_SPLIT_RE)
    .map((t) => t.trim())
    .filter(Boolean)
    .join(MASS_SEARCH_JOIN);
}

/** Убирает мусор из Excel: ведущий `'`, кавычки по краям. */
function cleanMassSearchToken(part: string): string {
  let token = part.trim();
  if (!token) return '';
  // Excel часто даёт '12345678 как текст
  token = token.replace(/^'+/, '');
  // "123" или «123»
  if (
    (token.startsWith('"') && token.endsWith('"')) ||
    (token.startsWith('«') && token.endsWith('»'))
  ) {
    token = token.slice(1, -1).trim();
  }
  token = token.replace(/^#+/, '').trim();
  return token;
}

/** Парсит строку массового поиска в уникальный список токенов. */
export function parseMassSearchTokens(raw: string): string[] {
  if (!raw.trim()) return [];
  const seen = new Set<string>();
  const tokens: string[] = [];
  for (const part of raw.split(MASS_SEARCH_SPLIT_RE)) {
    const token = cleanMassSearchToken(part);
    if (!token) continue;
    const key = token.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tokens.push(token);
  }
  return tokens;
}

/**
 * Умный поиск без тогла: когда считать запрос массовым списком.
 *
 * — есть `;` → всегда массовый (по вхождению);
 * — вставка с переносами строк → тоже массовый (переносы уже стали `; `).
 */
export function looksLikeMassSearchQuery(
  raw: string,
  options?: { fromLineBreaks?: boolean },
): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;

  const tokens = parseMassSearchTokens(trimmed);
  if (tokens.length === 0) return false;

  if (options?.fromLineBreaks) return true;

  // Любая точка с запятой → массовый список
  return trimmed.includes(';');
}

/** Нормализация для сравнения: кавычки, тире, пробелы. */
function normalizeMassMatchText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u00ab\u00bb\u201c\u201d\u201e\u201f"']/g, '')
    .replace(/[\u2014\u2013\u2212]/g, '-')
    .replace(/\s+/g, ' ');
}

export type MassTokenMatchOptions = {
  /**
   * Искать по названию (по вхождению).
   * Включать только если список пришёл с переносами строк между кампаниями.
   * Через `;` без переносов — только ID/артикулы.
   */
  allowNames?: boolean;
};

/**
 * Совпадение токена в массовом поиске — по вхождению (не обязательно полное).
 * ID/артикулы (числа) — всегда; названия — только при allowNames.
 */
export function tokenMatchesValue(
  token: string,
  value: string | number | null | undefined,
  options?: MassTokenMatchOptions,
): boolean {
  if (value == null) return false;
  const a = normalizeMassMatchText(String(token));
  const b = normalizeMassMatchText(String(value));
  if (!a || !b) return false;
  if (!(a === b || b.includes(a) || a.includes(b))) return false;
  if (/^\d+$/.test(a)) return true;
  return Boolean(options?.allowNames);
}

/** Есть ли среди кандидатов совпадение с любым токеном. */
export function matchesAnyMassSearchToken(
  candidates: Array<string | number | null | undefined>,
  tokens: string[],
  options?: MassTokenMatchOptions,
): boolean {
  if (tokens.length === 0) return true;
  return tokens.some((token) =>
    candidates.some((candidate) => tokenMatchesValue(token, candidate, options)),
  );
}
