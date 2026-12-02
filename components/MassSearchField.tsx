import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from './Icons';
import {
  clampMassSearchInput,
  hasLineBreakChars,
  looksLikeMassSearchQuery,
  MASS_SEARCH_JOIN,
  normalizePastedIdList,
  parseMassSearchTokens,
} from '../utils/massSearch';

/** RITM RtFormFieldText · Search (neutral / filling) */
const RITM_SEARCH_INPUT_CLASS =
  'h-7 min-w-[96px] flex-1 border-0 bg-transparent text-sm font-medium leading-5 text-gray-900 outline-none placeholder:text-gray-400 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden';

const SMART_SEARCH_PLACEHOLDER = 'Название кампании или список ID';

const LIMIT_TOAST =
  'Часть запроса не поместилась, можно вставить только до 5 000 символов';

const DISPLAY_MODE_STORAGE_KEY = 'mass-search-display-mode';

export type MassSearchDisplayMode = 'tags' | 'plain';

function readStoredDisplayMode(): MassSearchDisplayMode {
  if (typeof window === 'undefined') return 'tags';
  const saved = window.localStorage.getItem(DISPLAY_MODE_STORAGE_KEY);
  return saved === 'plain' ? 'plain' : 'tags';
}

export type MassModeChangeOptions = {
  /** В массовом режиме можно искать и по названию (по вхождению). */
  allowNames?: boolean;
};

export type MassSearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  /** Применяет фильтр. */
  onApply: (value: string) => void;
  massMode: boolean;
  onMassModeChange: (enabled: boolean, options?: MassModeChangeOptions) => void;
  placeholder?: string;
  /** Плейсхолдер в режиме массового поиска (legacy, для умного не используется) */
  massPlaceholder?: string;
  /** Плейсхолдер умного поиска */
  smartPlaceholder?: string;
  ariaLabel?: string;
  className?: string;
  /** Показ переключателя «Теги / Строка». По умолчанию включён. */
  showDisplayModeToggle?: boolean;
  /** Контролируемый режим отображения (если не задан — localStorage). */
  displayMode?: MassSearchDisplayMode;
  onDisplayModeChange?: (mode: MassSearchDisplayMode) => void;
};

function pluralRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

function joinSearchTokens(tokens: string[]): string {
  return tokens.join(MASS_SEARCH_JOIN);
}

/** Пустой результат поиска: иконка, заголовок и подсказка про «;». */
export function SearchResultsEmpty({
  massMode: _massMode = false,
  kind = 'ids',
}: {
  massMode?: boolean;
  kind?: 'ids' | 'articles';
}) {
  const example =
    kind === 'articles'
      ? '1304655; 1304665; 1304664'
      : '1304655; 1304665; 1304664';

  return (
    <div className="sticky left-0 z-[1] box-border w-[100cqw] max-w-[100cqw] px-4 py-12 text-center">
      <div className="mx-auto flex max-w-md flex-col items-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2F2F7]">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <p className="mt-4 text-base font-semibold text-gray-950">Ничего не найдено</p>
        <p className="mt-2 text-sm leading-5 text-gray-500">
          Используйте точку с запятой «;», чтобы искать несколько ID или артикулов
        </p>
        <p className="mt-1 text-sm leading-5 text-gray-500">
          Например: {example}
        </p>
      </div>
    </div>
  );
}

/** Счётчик найденного после сработавшего поиска. */
export function SearchFoundCount({
  count,
  kind,
}: {
  count: number;
  kind: 'campaigns' | 'products';
}) {
  const label =
    kind === 'campaigns'
      ? pluralRu(count, 'кампания', 'кампании', 'кампаний')
      : pluralRu(count, 'товар', 'товара', 'товаров');
  return (
    <p className="text-sm text-gray-500">
      Найдено {count} {label}
    </p>
  );
}

/**
 * Умный поиск.
 * Есть `;` или вставка с переносами → массовый (по вхождению).
 * Режим «Теги» — чипы с крестиком; «Строка» — сплошной текст с «;».
 * Свыше лимита — обрезка + нотификация справа сверху.
 */
export function MassSearchField({
  value,
  onChange,
  onApply,
  massMode,
  onMassModeChange,
  smartPlaceholder = SMART_SEARCH_PLACEHOLDER,
  ariaLabel,
  className = '',
  showDisplayModeToggle = true,
  displayMode: displayModeProp,
  onDisplayModeChange,
}: MassSearchFieldProps) {
  const tokens = parseMassSearchTokens(value);
  const [internalDisplayMode, setInternalDisplayMode] = useState<MassSearchDisplayMode>(
    readStoredDisplayMode,
  );
  const displayMode = displayModeProp ?? internalDisplayMode;
  const isMassList = massMode || tokens.length > 1 || value.includes(';');
  const showTags = displayMode === 'tags' && isMassList;
  const hasValue = value.trim().length > 0 || showTags;
  const allowNamesRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const tagsScrollRef = useRef<HTMLDivElement>(null);
  const tagsDragRef = useRef<{
    pointerId: number;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  } | null>(null);
  const [isTagsDragging, setIsTagsDragging] = useState(false);
  const [draft, setDraft] = useState('');
  const [toast, setToast] = useState<{
    message: string;
    tone: 'info' | 'error';
  } | null>(null);

  const setDisplayMode = (mode: MassSearchDisplayMode) => {
    if (displayModeProp === undefined) {
      setInternalDisplayMode(mode);
      try {
        window.localStorage.setItem(DISPLAY_MODE_STORAGE_KEY, mode);
      } catch {
        /* ignore */
      }
    }
    onDisplayModeChange?.(mode);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!showTags) setDraft('');
  }, [showTags]);

  useEffect(() => {
    if (!showTags) return;
    const el = tagsScrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (delta === 0) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      const next = Math.min(maxScroll, Math.max(0, el.scrollLeft + delta));
      if (next === el.scrollLeft) return;
      e.preventDefault();
      el.scrollLeft = next;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [showTags, tokens.length]);

  const apply = (next: string) => {
    onApply(next);
  };

  const setMassMode = (enabled: boolean, allowNames: boolean) => {
    allowNamesRef.current = enabled && allowNames;
    onMassModeChange(enabled, { allowNames: allowNamesRef.current });
  };

  const commitJoined = (
    next: string,
    options?: { fromLineBreaks?: boolean },
  ) => {
    const fromLineBreaks = Boolean(options?.fromLineBreaks || hasLineBreakChars(next));
    const normalized = normalizePastedIdList(next);

    if (!normalized.trim()) {
      allowNamesRef.current = false;
    }

    const useMass = looksLikeMassSearchQuery(normalized, { fromLineBreaks });
    allowNamesRef.current = useMass;
    const { value: clamped, truncated } = clampMassSearchInput(normalized);
    if (truncated) setToast({ message: LIMIT_TOAST, tone: 'error' });
    setMassMode(useMass, useMass);
    onChange(clamped);
    apply(clamped);
    return clamped;
  };

  const commitTokens = (
    nextTokens: string[],
    options?: { fromLineBreaks?: boolean },
  ) => {
    const joined = joinSearchTokens(nextTokens);
    commitJoined(joined, options);
    setDraft('');
  };

  const handleClear = () => {
    allowNamesRef.current = false;
    if (massMode) setMassMode(false, false);
    setDraft('');
    onChange('');
    apply('');
  };

  const removeToken = (index: number) => {
    const next = tokens.filter((_, i) => i !== index);
    if (next.length === 0) {
      handleClear();
      return;
    }
    commitTokens(next, { fromLineBreaks: true });
  };

  const addTokensFromRaw = (raw: string, options?: { fromLineBreaks?: boolean }) => {
    const incoming = parseMassSearchTokens(normalizePastedIdList(raw));
    if (incoming.length === 0) return false;
    const seen = new Set(tokens.map((t) => t.toLowerCase()));
    const merged = [...tokens];
    for (const token of incoming) {
      const key = token.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(token);
    }
    commitTokens(merged, options);
    return true;
  };

  const flushDraftAsToken = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    addTokensFromRaw(trimmed, { fromLineBreaks: true });
  };

  const handlePlainChange = (raw: string) => {
    if (raw.includes(';') || hasLineBreakChars(raw)) {
      commitJoined(raw, { fromLineBreaks: hasLineBreakChars(raw) });
      setDraft('');
      return;
    }
    commitJoined(raw);
  };

  const handleDraftChange = (raw: string) => {
    if (raw.includes(';') || hasLineBreakChars(raw)) {
      const parts = normalizePastedIdList(raw);
      const parsed = parseMassSearchTokens(parts);
      if (parsed.length === 0) {
        setDraft('');
        return;
      }
      // Последний кусок без завершающего `;` остаётся в draft, остальное — в теги
      const endsWithSep = /[;\r\n\t]\s*$/.test(raw);
      if (endsWithSep || parsed.length > 1) {
        const toAdd = endsWithSep ? parsed : parsed.slice(0, -1);
        const rest = endsWithSep ? '' : parsed[parsed.length - 1] ?? '';
        const seen = new Set(tokens.map((t) => t.toLowerCase()));
        const merged = [...tokens];
        for (const token of toAdd) {
          const key = token.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          merged.push(token);
        }
        commitTokens(merged, { fromLineBreaks: hasLineBreakChars(raw) });
        setDraft(rest);
        return;
      }
      setDraft(parsed[0] ?? '');
      return;
    }
    setDraft(raw);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const raw = e.clipboardData.getData('text') || e.clipboardData.getData('text/plain');
    if (!hasLineBreakChars(raw) && !raw.includes(';')) return;
    e.preventDefault();
    if (showTags) {
      addTokensFromRaw(raw, { fromLineBreaks: true });
      return;
    }
    const input = e.currentTarget;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? value.length;
    const inserted = normalizePastedIdList(raw);
    commitJoined(value.slice(0, start) + inserted + value.slice(end), {
      fromLineBreaks: true,
    });
  };

  const handleDraftKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ';') {
      e.preventDefault();
      flushDraftAsToken();
      return;
    }
    if (e.key === 'Backspace' && !draft && tokens.length > 0) {
      e.preventDefault();
      removeToken(tokens.length - 1);
    }
  };

  const handleTagsPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, input')) return;
    const el = tagsScrollRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    tagsDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
    el.setPointerCapture(e.pointerId);
  };

  const handleTagsPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = tagsDragRef.current;
    const el = tagsScrollRef.current;
    if (!drag || !el || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 4) {
      drag.moved = true;
      setIsTagsDragging(true);
    }
    if (drag.moved) {
      el.scrollLeft = drag.scrollLeft - dx;
    }
  };

  const endTagsDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = tagsDragRef.current;
    const el = tagsScrollRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    tagsDragRef.current = null;
    setIsTagsDragging(false);
    if (el?.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
    if (drag.moved) {
      // Не фокусируем инпут после drag-скролла
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    inputRef.current?.focus();
  };

  const handleDisplayModeChange = (mode: MassSearchDisplayMode) => {
    if (mode === displayMode) return;
    if (mode === 'plain' && draft.trim()) {
      flushDraftAsToken();
    } else if (mode === 'tags') {
      setDraft('');
    }
    setDisplayMode(mode);
  };

  return (
    <>
      <div className={`flex h-11 min-w-[200px] flex-1 items-stretch ${className}`}>
        <div
          className={`relative z-[1] box-border flex h-11 w-full min-w-0 flex-1 items-center overflow-hidden rounded-[10px] border border-gray-200 bg-white transition-colors hover:border-black focus-within:border-[#2563EB] focus-within:hover:border-[#2563EB] ${
            showTags ? 'pl-2 pr-10' : ''
          }`}
          onClick={() => {
            if (isTagsDragging) return;
            inputRef.current?.focus();
          }}
        >
          {showTags ? (
            <div
              ref={tagsScrollRef}
              onPointerDown={handleTagsPointerDown}
              onPointerMove={handleTagsPointerMove}
              onPointerUp={endTagsDrag}
              onPointerCancel={endTagsDrag}
              className={`flex h-full min-w-0 flex-1 items-center gap-1.5 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                isTagsDragging ? 'cursor-grabbing select-none' : 'cursor-grab'
              }`}
            >
              {tokens.map((token, index) => (
                <span
                  key={`${token}-${index}`}
                  className="inline-flex h-7 max-w-[180px] shrink-0 items-center gap-1 rounded-lg bg-[#F2F2F7] py-0 pl-2.5 pr-1 text-sm font-medium text-gray-900"
                >
                  <span className="min-w-0 truncate">{token}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeToken(index);
                    }}
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[#767386] hover:bg-[#E4E4EA] hover:text-gray-900"
                    aria-label={`Удалить ${token}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(e) => handleDraftChange(e.target.value)}
                onKeyDown={handleDraftKeyDown}
                onPaste={handlePaste}
                onBlur={flushDraftAsToken}
                placeholder={tokens.length === 0 ? smartPlaceholder : ''}
                aria-label={ariaLabel ?? smartPlaceholder}
                className={`${RITM_SEARCH_INPUT_CLASS} cursor-text`}
              />
            </div>
          ) : (
            <input
              ref={inputRef}
              type="search"
              value={value}
              onChange={(e) => handlePlainChange(e.target.value)}
              onPaste={handlePaste}
              placeholder={smartPlaceholder}
              aria-label={ariaLabel ?? smartPlaceholder}
              className={`h-11 w-full border-0 bg-transparent pl-3 text-sm font-medium leading-5 text-gray-900 outline-none placeholder:text-gray-400 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden ${
                hasValue ? 'pr-16' : 'pr-10'
              }`}
            />
          )}

          {hasValue || draft ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleClear();
              }}
              className={`absolute flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#767386] hover:bg-[#E8E8ED] hover:text-gray-900 ${
                showTags ? 'right-8 top-1/2 -translate-y-1/2' : 'right-9 top-1/2 -translate-y-1/2'
              }`}
              aria-label="Очистить"
              title="Очистить"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
          <Search
            className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#767386]"
            aria-hidden
          />
        </div>
      </div>

      {showDisplayModeToggle ? (
        <div
          className="fixed bottom-5 left-5 z-[90] inline-flex h-9 items-center rounded-xl border border-gray-200 bg-white/95 p-0.5 shadow-lg backdrop-blur-sm"
          role="group"
          aria-label="Вид массового поиска"
        >
          <button
            type="button"
            onClick={() => handleDisplayModeChange('tags')}
            aria-pressed={displayMode === 'tags'}
            className={`h-8 rounded-[10px] px-3 text-xs font-medium transition-colors ${
              displayMode === 'tags'
                ? 'bg-[#F2F2F7] text-gray-950'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Теги
          </button>
          <button
            type="button"
            onClick={() => handleDisplayModeChange('plain')}
            aria-pressed={displayMode === 'plain'}
            className={`h-8 rounded-[10px] px-3 text-xs font-medium transition-colors ${
              displayMode === 'plain'
                ? 'bg-[#F2F2F7] text-gray-950'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Строка
          </button>
        </div>
      ) : null}

      {toast ? (
        <div
          className={`fixed top-20 right-8 z-[100] flex max-w-sm items-start gap-3 rounded-xl border bg-white px-4 py-3 shadow-xl animate-in fade-in slide-in-from-right-4 duration-300 ${
            toast.tone === 'error' ? 'border-red-500' : 'border-[#9A41FE]'
          }`}
          role="alert"
        >
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${
              toast.tone === 'error' ? 'bg-red-500' : 'bg-[#9A41FE]'
            }`}
            aria-hidden
          >
            <X className="h-4 w-4" />
          </div>
          <p className="flex-1 pt-1 text-sm font-semibold leading-snug text-gray-900">
            {toast.message}
          </p>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="shrink-0 text-gray-900 hover:text-gray-600"
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      ) : null}
    </>
  );
}
