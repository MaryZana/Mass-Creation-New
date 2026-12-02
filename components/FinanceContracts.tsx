import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from './Icons';
import { useFinanceLocale } from './FinanceLocaleContext';
import { formatFinanceMoney, formatFinanceNumber, tFinance } from './financeI18n';

export type ContractKind = 'КН' | 'ДС' | 'ТП';
export type ContractChannel = 'promotion' | 'media';
/** Тип медиаконтракта: оплата по показам / по дням / пуши */
export type MediaBilling = 'impressions' | 'days' | 'pushes';

export type FinanceContract = {
  id: number;
  kind: ContractKind;
  channel: ContractChannel;
  mediaBilling?: MediaBilling;
  signedAt: string;
  startsAt: string;
  counterparty: string;
  expiresAt: string;
  balanceRub: number;
};

export type ContractStatus = 'active' | 'low' | 'expired';

/** Минимальный остаток, с которым можно запустить кампанию */
export const CONTRACT_MIN_LAUNCH_RUB = 1_000;
/** Красная подпись «ещё N дн.» — только за неделю до конца */
/** Сколько контрактов в группе видно до «Показать все» */
const CONTRACTS_PREVIEW_COUNT = 5;
/** С какого количества контрактов показываем поиск */
const CONTRACTS_SEARCH_FROM = 8;

export const CONTRACT_KINDS: ContractKind[] = ['КН', 'ДС', 'ТП'];

export const MEDIA_BILLINGS: MediaBilling[] = ['impressions', 'days', 'pushes'];

export const CONTRACT_CHANNEL_LABEL: Record<ContractChannel, string> = {
  get promotion() {
    return tFinance('promotion');
  },
  get media() {
    return tFinance('media');
  },
};

export const MEDIA_BILLING_LABEL: Record<MediaBilling, string> = {
  get impressions() {
    return tFinance('byImpressions');
  },
  get days() {
    return tFinance('byDays');
  },
  get pushes() {
    return tFinance('pushes');
  },
};

const fmtRuDate = (date: Date) =>
  `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}.${date.getFullYear()}`;

const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

/** Дополнительные контракты, чтобы проверить длинный список */
const GENERATED_CONTRACTS: FinanceContract[] = Array.from({ length: 26 }, (_, i) => {
  const signed = addDays(new Date(2025, 0, 10), i * 23);
  // ~половина медиа — список заметно меняется при фильтре канала
  const channel: ContractChannel = i % 2 === 1 ? 'media' : 'promotion';
  const expires = addDays(signed, channel === 'media' ? 420 : 380);
  const expired = expires.getTime() < Date.now();
  return {
    id: 1_400_000 + i * 1_373,
    kind: CONTRACT_KINDS[i % 3],
    channel,
    ...(channel === 'media' ? { mediaBilling: MEDIA_BILLINGS[i % 3] } : {}),
    signedAt: fmtRuDate(signed),
    startsAt: fmtRuDate(addDays(signed, 14)),
    counterparty: channel === 'media' ? 'Медиа Партнёр' : 'Рога и копыта',
    expiresAt: fmtRuDate(expires),
    balanceRub: expired
      ? 120 + ((i * 337) % 2_400)
      : i % 5 === 0
        ? 380 + i * 23
        : 3_000 + ((i * 7_919) % 118_000),
  };
});

export const DEMO_CONTRACTS: FinanceContract[] = [
  { id: 1_245_708, kind: 'КН', channel: 'promotion', signedAt: '09.04.2026', startsAt: '30.04.2026', counterparty: 'Рога и копыта', expiresAt: '15.05.2027', balanceRub: 184_500 },
  { id: 1_302_115, kind: 'ТП', channel: 'promotion', signedAt: '12.08.2026', startsAt: '01.09.2026', counterparty: 'Рога и копыта', expiresAt: '31.08.2027', balanceRub: 96_200 },
  { id: 1_198_442, kind: 'ДС', channel: 'promotion', signedAt: '03.02.2026', startsAt: '15.02.2026', counterparty: 'Рога и копыта', expiresAt: '30.11.2026', balanceRub: 42_700 },
  { id: 1_261_930, kind: 'ТП', channel: 'promotion', signedAt: '20.05.2026', startsAt: '01.06.2026', counterparty: 'Рога и копыта', expiresAt: '01.06.2027', balanceRub: 31_000 },
  { id: 1_104_528, kind: 'КН', channel: 'promotion', signedAt: '15.10.2025', startsAt: '01.11.2025', counterparty: 'Рога и копыта', expiresAt: '05.12.2026', balanceRub: 12_350 },
  { id: 1_310_077, kind: 'ДС', channel: 'promotion', signedAt: '01.09.2026', startsAt: '10.09.2026', counterparty: 'Рога и копыта', expiresAt: '10.09.2027', balanceRub: 7_800 },
  { id: 1_012_334, kind: 'ТП', channel: 'promotion', signedAt: '11.03.2025', startsAt: '01.04.2025', counterparty: 'Рога и копыта', expiresAt: '31.03.2026', balanceRub: 25_400 },
  { id: 1_056_780, kind: 'КН', channel: 'promotion', signedAt: '18.06.2025', startsAt: '01.07.2025', counterparty: 'Рога и копыта', expiresAt: '18.06.2026', balanceRub: 640 },
  { id: 1_132_905, kind: 'ДС', channel: 'promotion', signedAt: '27.11.2025', startsAt: '01.12.2025', counterparty: 'Рога и копыта', expiresAt: '27.11.2026', balanceRub: 870 },
  { id: 1_160_214, kind: 'ТП', channel: 'promotion', signedAt: '05.01.2026', startsAt: '15.01.2026', counterparty: 'Рога и копыта', expiresAt: '31.12.2026', balanceRub: 310 },
  { id: 1_284_401, kind: 'КН', channel: 'promotion', signedAt: '02.07.2026', startsAt: '15.07.2026', counterparty: 'Рога и копыта', expiresAt: '02.07.2027', balanceRub: 950 },
  { id: 1_290_553, kind: 'ТП', channel: 'media', mediaBilling: 'impressions', signedAt: '14.07.2026', startsAt: '01.08.2026', counterparty: 'Медиа Партнёр', expiresAt: '31.12.2026', balanceRub: 150_000 },
  { id: 1_318_820, kind: 'КН', channel: 'media', mediaBilling: 'days', signedAt: '25.09.2026', startsAt: '01.10.2026', counterparty: 'Медиа Партнёр', expiresAt: '25.03.2027', balanceRub: 60_000 },
  { id: 1_201_117, kind: 'ДС', channel: 'media', mediaBilling: 'pushes', signedAt: '10.02.2026', startsAt: '01.03.2026', counterparty: 'Медиа Партнёр', expiresAt: '10.08.2026', balanceRub: 18_900 },
  { id: 1_140_023, kind: 'ТП', channel: 'media', mediaBilling: 'impressions', signedAt: '01.12.2025', startsAt: '15.12.2025', counterparty: 'Медиа Партнёр', expiresAt: '01.06.2026', balanceRub: 420 },
  ...GENERATED_CONTRACTS,
];

const fmtRub = (n: number) => formatFinanceNumber(n);

const parseRuDate = (value: string) => {
  const [d, m, y] = value.split('.').map(Number);
  return new Date(y, m - 1, d);
};

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

export const contractDaysLeft = (contract: FinanceContract) =>
  Math.round((parseRuDate(contract.expiresAt).getTime() - startOfToday().getTime()) / 86_400_000);

export function contractStatus(contract: FinanceContract): ContractStatus {
  if (contractDaysLeft(contract) < 0) return 'expired';
  if (contract.balanceRub < CONTRACT_MIN_LAUNCH_RUB) return 'low';
  return 'active';
}

/** Название, как в документах WB */
export const contractFullName = (c: FinanceContract) =>
  `${c.kind} от ${c.signedAt}(${c.startsAt}) / ${c.counterparty} / iD ${c.id} до ${c.expiresAt}`;

/** Короткое название — используется как источник списания в истории */
export const contractShortName = (c: FinanceContract) => `${c.kind} от ${c.signedAt}`;

export const CONTRACT_BY_SOURCE: Record<string, FinanceContract> = Object.fromEntries(
  DEMO_CONTRACTS.map((c) => [contractShortName(c), c]),
);

/** Не истёкшие: и с нормальным, и с малым остатком */
export const ACTIVE_CONTRACTS = DEMO_CONTRACTS.filter((c) => contractStatus(c) !== 'expired');

const shortDate = (value: string) => value.replace(/\.(\d{2})(\d{2})$/, '.$2');

const CONTRACT_KIND_TONE: Record<ContractKind, string> = {
  ТП: 'bg-[#F3E8FF] text-[#9A41FE]',
  КН: 'bg-[#E8F8EE] text-[#1B9E4B]',
  ДС: 'bg-[#E8F1FF] text-[#007AFF]',
};

export function ContractKindTile({
  contract,
  size = 'md',
}: {
  contract: Pick<FinanceContract, 'kind' | 'channel'>;
  size?: 'sm' | 'md';
}) {
  const tone = CONTRACT_KIND_TONE[contract.kind];
  const dims = size === 'sm' ? 'h-6 w-6 rounded-full text-[9px]' : 'h-9 w-9 rounded-xl text-[11px]';
  return (
    <span className={`inline-flex shrink-0 items-center justify-center font-bold ${dims} ${tone}`} aria-hidden>
      {contract.kind}
    </span>
  );
}

const ContractRow: React.FC<{ contract: FinanceContract }> = ({ contract }) => {
  const status = contractStatus(contract);
  const activeLike = status !== 'expired';

  const reason =
    status === 'low'
      ? `Меньше ${fmtRub(CONTRACT_MIN_LAUNCH_RUB)} ₽ — не хватит на запуск`
      : null;

  const fullName = contractFullName(contract);
  return (
    <div className="flex items-center gap-3 py-2.5" title={fullName}>
      <span className={activeLike ? '' : 'opacity-50'}>
        <ContractKindTile contract={contract} />
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`mb-0 line-clamp-2 text-sm leading-snug ${
            activeLike ? 'text-gray-900' : 'text-gray-500'
          }`}
        >
          {fullName}
        </p>
        {reason ? (
          <p className="mb-0 mt-0.5 truncate text-xs leading-tight text-gray-500">{reason}</p>
        ) : null}
      </div>
      <div className="shrink-0 text-right">
        <p
          className={`mb-0 text-sm font-semibold leading-tight tabular-nums ${
            activeLike ? 'text-gray-900' : 'text-gray-400'
          }`}
        >
          {formatFinanceMoney(contract.balanceRub)}
        </p>
        <p className="mb-0 mt-0.5 text-xs leading-tight text-gray-500">
          {status === 'expired'
            ? `Истёк ${shortDate(contract.expiresAt)}`
            : `до ${shortDate(contract.expiresAt)}`}
        </p>
      </div>
    </div>
  );
};

/** Первые N строк и кнопка «Показать все» (если не scrollable — весь список в скролле) */
function ContractsList({
  contracts,
  expanded,
  onToggle,
  scrollable = false,
}: {
  contracts: FinanceContract[];
  expanded: boolean;
  onToggle: () => void;
  scrollable?: boolean;
}) {
  const { t } = useFinanceLocale();
  const visible = scrollable || expanded ? contracts : contracts.slice(0, CONTRACTS_PREVIEW_COUNT);
  const hidden = contracts.length - visible.length;
  return (
    <>
      <div className="divide-y divide-gray-100">
        {visible.map((c) => (
          <ContractRow key={c.id} contract={c} />
        ))}
      </div>
      {!scrollable && contracts.length > CONTRACTS_PREVIEW_COUNT ? (
        <button
          type="button"
          onClick={onToggle}
          className="mt-1 flex h-9 w-full items-center justify-center gap-1 rounded-xl bg-[#F6F6F8] text-xs font-medium text-gray-700 transition-colors hover:bg-[#EEEEF1]"
        >
          {expanded ? t('collapse') : `${t('showAll')} · +${hidden}`}
          <ChevronDown className={`h-3.5 w-3.5 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
      ) : null}
    </>
  );
}

type StatusTab = 'active' | 'expired';

const sumRub = (list: FinanceContract[]) => list.reduce((acc, c) => acc + c.balanceRub, 0);

/** Раньше заключённые — выше */
const listSort = (a: FinanceContract, b: FinanceContract) =>
  parseRuDate(a.signedAt).getTime() - parseRuDate(b.signedAt).getTime();

/**
 * Контракты спецконтрактника: сумма сверху, ниже тогл активные / истёкшие.
 */
export function FinanceContractsPanel({
  showTitle,
  presentation = 'menu',
  sheetContainer = null,
}: {
  showTitle?: boolean;
  presentation?: 'menu' | 'sheet';
  sheetContainer?: HTMLElement | null;
}) {
  const { t, locale, formatMoney } = useFinanceLocale();
  void locale;
  void presentation;
  void sheetContainer;
  const [statusTab, setStatusTab] = useState<StatusTab>('active');
  const [query, setQuery] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const [fadeTop, setFadeTop] = useState(false);
  const [fadeBottom, setFadeBottom] = useState(false);
  const statusTabs: { id: StatusTab; label: string }[] = [
    { id: 'active', label: t('active') },
    { id: 'expired', label: t('expired') },
  ];

  const sortedContracts = useMemo(() => [...DEMO_CONTRACTS].sort(listSort), []);

  const activeContracts = useMemo(
    () => sortedContracts.filter((c) => contractStatus(c) !== 'expired'),
    [sortedContracts],
  );
  const expiredContracts = useMemo(
    () => sortedContracts.filter((c) => contractStatus(c) === 'expired'),
    [sortedContracts],
  );

  const byGroup = statusTab === 'active' ? activeContracts : expiredContracts;
  const headerRub = sumRub(byGroup);
  const q = query.trim().toLowerCase();
  const searching = q.length > 0;
  const list = searching
    ? byGroup.filter(
        (c) => contractFullName(c).toLowerCase().includes(q) || String(c.id).includes(q),
      )
    : byGroup;
  const showSearch = byGroup.length >= CONTRACTS_SEARCH_FROM || searching;

  const syncListFades = () => {
    const el = listRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    setFadeTop(scrollTop > 2);
    setFadeBottom(scrollTop + clientHeight < scrollHeight - 2);
  };

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    syncListFades();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncListFades) : null;
    ro?.observe(el);
    el.addEventListener('scroll', syncListFades, { passive: true });
    return () => {
      ro?.disconnect();
      el.removeEventListener('scroll', syncListFades);
    };
  }, [list, byGroup.length]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = 0;
    syncListFades();
  }, [statusTab, query]);

  const listKey = `${statusTab}:${q}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-white pb-2 text-sm">
      <div className={`relative z-20 shrink-0 space-y-3 px-4 ${showTitle ? 'pt-1' : 'pt-3'}`}>
        <div className="min-w-0">
          <span className={`block text-sm font-medium text-gray-600 ${showTitle ? 'relative z-20' : ''}`}>
            {statusTab === 'active' ? t('contractsSumActive') : t('contractsSumExpired')}
          </span>
          <p className="mb-0 mt-1.5 text-[26px] font-bold leading-none tabular-nums tracking-tight text-gray-900">
            {formatMoney(headerRub)}
          </p>
        </div>
        <div
          className="inline-flex h-7 items-center gap-0.5 rounded-lg bg-[#F2F2F7] p-0.5"
          role="tablist"
          aria-label={t('active')}
        >
          {statusTabs.map((tab) => {
            const active = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusTab(tab.id)}
                className={`h-6 rounded-md px-2.5 text-[11px] font-medium leading-none transition-colors ${
                  active
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative mt-1 min-h-0 flex-1">
        <div
          ref={listRef}
          className="h-full overflow-y-auto overscroll-contain px-4"
          onScroll={syncListFades}
        >
          {showSearch ? (
            <div className="sticky top-0 z-[3] bg-white pb-1 pt-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                  aria-hidden
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('search')}
                  aria-label={t('search')}
                  className="h-9 w-full rounded-xl border border-transparent bg-[#F6F6F8] py-2 pl-9 pr-8 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-black [&::-webkit-search-cancel-button]:hidden"
                />
                {searching ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={t('close')}
                    className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-gray-400 text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {list.length > 0 ? (
            <div key={listKey} className={showSearch ? 'mt-1' : 'mt-3'}>
              <ContractsList
                contracts={list}
                expanded
                scrollable
                onToggle={() => undefined}
              />
            </div>
          ) : (
            <p className="mb-0 mt-3 text-xs text-gray-400">
              {searching
                ? t('nothingFound')
                : statusTab === 'active'
                  ? t('noActiveContracts')
                  : t('noExpiredContracts')}
            </p>
          )}
        </div>
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 top-0 z-[2] h-6 bg-gradient-to-b from-white to-transparent transition-opacity ${
            fadeTop ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-8 bg-gradient-to-t from-white to-transparent transition-opacity ${
            fadeBottom ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    </div>
  );
}

export function contractsTotals() {
  const active = ACTIVE_CONTRACTS;
  const expired = DEMO_CONTRACTS.filter((c) => contractStatus(c) === 'expired');
  return {
    totalRub: sumRub(active),
    promotionRub: sumRub(active.filter((c) => c.channel === 'promotion')),
    mediaRub: sumRub(active.filter((c) => c.channel === 'media')),
    activeCount: active.length,
    expiredRub: sumRub(expired),
    expiredCount: expired.length,
  };
}
