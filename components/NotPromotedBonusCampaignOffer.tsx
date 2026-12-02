import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Gift,
  HelpCircle,
  X,
  ChevronRight,
  ChevronDown,
  Calendar,
  TrendingUp,
  Zap,
  Search,
  ThumbsUp,
  Sparkles,
  Wallet,
} from './Icons';

/**
 * Левые края колонок «Тип кампании» и «Остаток бюджета» от левого края таблицы
 * (границы `th`, без учёта их `p-4`).
 */
export type CampaignsListBannerColumns = {
  typeLeft: number;
  budgetLeft: number;
  dailyLimitLeft: number;
  autobidderLeft: number;
};

export const DEFAULT_CAMPAIGNS_LIST_BANNER_COLUMNS: CampaignsListBannerColumns = {
  typeLeft: 630,
  budgetLeft: 790,
  dailyLimitLeft: 950,
  autobidderLeft: 1110,
};

type CampaignsListBannerCellKey = 'budget' | 'dailyLimit' | 'autobidder';

/** Ширина, которую занимает содержимое ячейки преднастройки в баннере. */
const CAMPAIGNS_LIST_BANNER_CELL_WIDTH = 140;

/**
 * Карточка стоит внутри sticky-обёртки с `px-4`, т.е. её левый край на 16px правее
 * таблицы, а контент ячеек таблицы — на 16px (`p-4`) правее границы колонки.
 * Сдвиги взаимно гасятся: `left` абсолютного блока от края карточки = `columnLeft`.
 */
const CAMPAIGNS_LIST_BANNER_INSET = 16;

/**
 * Фото в строке кампании: колонка товара (~110px) + `p-4` = 126px от таблицы.
 * Контент баннера начинается после sticky `px-4` + card `px-4` = 32px.
 * Отступ до фото = 126 − 32 = 94px, чтобы совпасть с обычными строками.
 */
const CAMPAIGNS_LIST_BANNER_PHOTO_INDENT = 94;

function CampaignsListBannerCard({
  columns = DEFAULT_CAMPAIGNS_LIST_BANNER_COLUMNS,
  product,
  productLeading,
  budget,
  dailyLimit,
  autobidder,
  fallbackSummary,
  actions,
  cardClassName = 'bg-[#F5F6F8]',
  accentColor,
}: {
  cardClassName?: string;
  /** Цветная полоса по левому краю карточки. */
  accentColor?: string;
  columns?: CampaignsListBannerColumns;
  product:
    React.ReactNode | ((opts: { overflowKeys: CampaignsListBannerCellKey[] }) => React.ReactNode);
  /** Шеврон и т.п. в зоне чекбокса/тогла, без сдвига фото. */
  productLeading?: React.ReactNode;
  budget?: React.ReactNode;
  dailyLimit?: React.ReactNode;
  autobidder?: React.ReactNode;
  /** Ячейки, не влезающие рядом с кнопками, товар показывает сам строкой под названием. */
  fallbackSummary?: boolean;
  actions: React.ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const [cellsRight, setCellsRight] = useState<number | null>(null);

  useLayoutEffect(() => {
    const card = cardRef.current;
    const actionsEl = actionsRef.current;
    if (!card || !actionsEl) return;
    const measure = () => {
      const right =
        card.clientWidth -
        CAMPAIGNS_LIST_BANNER_INSET -
        actionsEl.offsetWidth -
        CAMPAIGNS_LIST_BANNER_INSET;
      setCellsRight((prev) => (prev === right ? prev : right));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    observer.observe(actionsEl);
    return () => observer.disconnect();
  }, []);

  const cells = (
    [
      { key: 'budget', left: columns.budgetLeft, node: budget },
      { key: 'dailyLimit', left: columns.dailyLimitLeft, node: dailyLimit },
      { key: 'autobidder', left: columns.autobidderLeft, node: autobidder },
    ] as const
  ).filter((cell) => cell.node);
  const fits = (left: number) =>
    !fallbackSummary ||
    cellsRight === null ||
    left + CAMPAIGNS_LIST_BANNER_CELL_WIDTH <= cellsRight;
  const visibleCells = cells.filter((cell) => fits(cell.left));
  const overflowKeys = cells.filter((cell) => !fits(cell.left)).map((cell) => cell.key);
  const productNode = typeof product === 'function' ? product({ overflowKeys }) : product;

  const productWidth = columns.typeLeft - CAMPAIGNS_LIST_BANNER_INSET * 2;
  return (
    <div
      ref={cardRef}
      className={`relative flex min-h-[68px] items-center gap-4 overflow-hidden rounded-2xl px-4 py-3 ${cardClassName}`}
    >
      {accentColor ? (
        <span
          className="absolute bottom-0 left-0 top-0 w-1"
          style={{ background: accentColor }}
          aria-hidden
        />
      ) : null}
      <div
        className="relative flex min-w-0 items-center gap-3"
        style={{
          flex: `0 1 ${productWidth}px`,
          paddingLeft: CAMPAIGNS_LIST_BANNER_PHOTO_INDENT,
        }}
      >
        {productLeading ? (
          <div
            className="absolute top-1/2 flex -translate-y-1/2 items-center justify-center"
            style={{ left: 0, width: CAMPAIGNS_LIST_BANNER_PHOTO_INDENT }}
          >
            {productLeading}
          </div>
        ) : null}
        {productNode}
      </div>
      <div
        className="absolute top-1/2 hidden -translate-y-1/2 md:block"
        style={{ left: columns.typeLeft }}
      >
        <CampaignsListTypeCell />
      </div>
      {visibleCells.map((cell) => (
        <div
          key={cell.key}
          className="absolute top-1/2 hidden -translate-y-1/2 md:block"
          style={{ left: cell.left }}
        >
          {cell.node}
        </div>
      ))}
      <div ref={actionsRef} className="ml-auto flex shrink-0 items-center gap-2">
        {actions}
      </div>
    </div>
  );
}

function CampaignsListBannerActions({
  onOpenCampaign,
  onDismiss,
}: {
  onOpenCampaign: () => void;
  onDismiss?: () => void;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onOpenCampaign}
        className="inline-flex items-center rounded-xl bg-[#2E3038] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#23252c]"
      >
        К кампании
      </button>
      {onDismiss ? (
        <button
          type="button"
          aria-label="Скрыть баннер"
          onClick={onDismiss}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gray-200 text-gray-500 transition-colors hover:bg-gray-300 hover:text-gray-700"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </>
  );
}

export function CampaignsListTypeCell({
  type = 'CPC',
  bidMode = 'Ручная',
  icons,
}: {
  type?: string;
  bidMode?: string | null;
  icons?: React.ReactNode[];
}) {
  const resolvedIcons =
    icons ??
    (type === 'CPM'
      ? bidMode === 'Единая'
        ? [
            <ThumbsUp key="t" className="h-4 w-4 text-gray-400" />,
            <Search key="s" className="h-4 w-4 text-gray-400" />,
          ]
        : [<ThumbsUp key="t" className="h-4 w-4 text-gray-400" />]
      : [<ThumbsUp key="t" className="h-4 w-4 text-gray-400" />]);

  return (
    <div className="flex flex-col items-start">
      <div className="text-sm font-semibold leading-5 text-gray-900">{type}</div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        {bidMode ? (
          <span className="rounded-md bg-gray-200 px-1.5 py-0.5 text-xs font-medium text-gray-700">
            {bidMode}
          </span>
        ) : null}
        {resolvedIcons.map((icon, i) => (
          <span key={i} className="inline-flex rounded-md bg-gray-100 p-1">
            {icon}
          </span>
        ))}
      </div>
    </div>
  );
}

export type NotPromotedBonusCampaignProduct = {
  id: string;
  name: string;
  image: string;
  articleWb: string;
  articleSeller: string;
  bonusB?: number;
  chargeRub?: number;
  bonusEditable?: boolean;
};

const DEFAULT_BONUS_B = 5000;
const DEFAULT_ELS_CHARGE_RUB = 50;

export function notPromotedV3BonusOffer(listRowIndex: number): {
  bonusB: number;
  chargeRub: number;
  bonusEditable: boolean;
} {
  if (listRowIndex === 2) {
    return { bonusB: 5000, chargeRub: 0, bonusEditable: true };
  }
  if (listRowIndex >= 0 && listRowIndex < 3) {
    return {
      bonusB: 3000,
      chargeRub: DEFAULT_ELS_CHARGE_RUB,
      bonusEditable: false,
    };
  }
  return {
    bonusB: DEFAULT_BONUS_B,
    chargeRub: DEFAULT_ELS_CHARGE_RUB,
    bonusEditable: false,
  };
}

function formatGroupedAmount(value: number): string {
  return value.toLocaleString('ru-RU').replace(/\u00A0/g, ' ');
}

function isClutchBonusProduct(item: NotPromotedBonusCampaignProduct): boolean {
  return item.bonusEditable === true || item.id === 'pr19' || item.articleWb === '4004003';
}

function campaignPlural(count: number): string {
  const n = Math.abs(count) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return 'кампаний';
  if (n1 === 1) return 'кампанию';
  if (n1 >= 2 && n1 <= 4) return 'кампании';
  return 'кампаний';
}

const CornerDownRight = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden
  >
    <polyline points="15 10 20 15 15 20" />
    <path d="M4 4v7a4 4 0 0 0 4 4h12" />
  </svg>
);

const CopyIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden
  >
    <rect x="9" y="9" width="13" height="13" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const BarChartIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden
  >
    <path d="M4 20V10" />
    <path d="M10 20V4" />
    <path d="M16 20v-7" />
    <path d="M22 20V8" />
  </svg>
);

function BonusCampaignProductBidRow({
  item,
  bid,
  onBidChange,
}: {
  item: NotPromotedBonusCampaignProduct;
  bid: string;
  onBidChange: (next: string) => void;
}) {
  const sellerCode = item.articleSeller || item.articleWb;
  return (
    <div className="flex items-center justify-between gap-4 border-y border-gray-100 py-4 -mt-px first:mt-0">
      <div className="flex min-w-0 items-center gap-3">
        <img
          src={item.image}
          alt=""
          className="h-12 w-12 shrink-0 rounded-lg bg-gray-50 object-cover"
        />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-gray-950">{item.name}</div>
          <div className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
            <span className="truncate">TOPTOP • {sellerCode}</span>
            <button
              type="button"
              aria-label="Скопировать артикул"
              className="shrink-0 text-gray-400 hover:text-gray-700"
              onClick={() => {
                void navigator.clipboard?.writeText(sellerCode);
              }}
            >
              <CopyIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className="inline-flex items-center justify-end gap-2">
          <input
            value={`${bid} ₽`}
            onChange={(event) => {
              onBidChange(event.target.value.replace(/[^\d]/g, ''));
            }}
            className="w-[72px] rounded-lg border border-gray-200 px-2 py-1.5 text-center text-sm text-gray-900 outline-none focus:border-purple-400"
          />
          <BarChartIcon className="h-4 w-4 text-gray-400" />
        </div>
      </div>
    </div>
  );
}

export function NotPromotedBonusCampaignBanner({
  onOpenCampaign,
  onDismiss,
}: {
  onOpenCampaign: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F5F6F8] px-4 py-3">
      <div className="flex min-w-0 items-start gap-3">
        <CornerDownRight className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-gray-950">Кампания от 26.12.2024</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded-md bg-[#F3E8FF] px-2 py-0.5 text-xs font-medium text-[#7C3AED]">
              Бонусная кампания
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#9A41FE]">
              <Gift className="h-4 w-4 shrink-0" />5 000 B
            </span>
            <span className="text-sm text-gray-400">До 22 марта</span>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenCampaign}
          className="inline-flex items-center rounded-xl bg-[#2E3038] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#23252c]"
        >
          К кампании
        </button>
        <button
          type="button"
          aria-label="Скрыть баннер"
          onClick={onDismiss}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gray-200 text-gray-500 transition-colors hover:bg-gray-300 hover:text-gray-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export type CampaignsListBonusBannerItem = {
  id: string;
  image: string;
  title: string;
  bonusLabel?: string;
  expiryLabel?: string;
  stackCount?: number;
};

function CampaignsListBannerExpandToggle({
  expanded,
  canExpand,
  onToggle,
}: {
  expanded: boolean;
  canExpand: boolean;
  onToggle: () => void;
}) {
  if (!canExpand) {
    return <ChevronRight className="h-5 w-5 shrink-0 text-gray-500" />;
  }
  return (
    <button
      type="button"
      aria-expanded={expanded}
      aria-label={expanded ? 'Свернуть список кампаний' : 'Развернуть список кампаний'}
      onClick={onToggle}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-white/80 hover:text-gray-800"
    >
      {expanded ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
    </button>
  );
}

function CampaignsListBonusBannerRow({
  item,
  showExpandToggle,
  expanded,
  canExpand,
  onToggleExpand,
  onOpenCampaign,
  onDismiss,
  columns,
}: {
  item: CampaignsListBonusBannerItem;
  showExpandToggle?: boolean;
  expanded?: boolean;
  canExpand?: boolean;
  onToggleExpand?: () => void;
  onOpenCampaign: () => void;
  onDismiss?: () => void;
  columns?: CampaignsListBannerColumns;
}) {
  const stackCount = item.stackCount ?? 5;
  const bonusLabel = item.bonusLabel ?? '5 000 B';
  const expiryLabel = item.expiryLabel ?? 'До 22 марта';

  return (
    <CampaignsListBannerCard
      columns={columns}
      productLeading={
        showExpandToggle ? (
          <CampaignsListBannerExpandToggle
            expanded={Boolean(expanded)}
            canExpand={Boolean(canExpand)}
            onToggle={() => onToggleExpand?.()}
          />
        ) : undefined
      }
      budget={
        <>
          <div className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-semibold text-[#9A41FE]">
            <Gift className="h-4 w-4 shrink-0" />
            {bonusLabel}
          </div>
          <div className="mt-1 whitespace-nowrap text-xs text-gray-400">{expiryLabel}</div>
        </>
      }
      actions={<CampaignsListBannerActions onOpenCampaign={onOpenCampaign} onDismiss={onDismiss} />}
      product={
        <>
          <div className="relative shrink-0">
            <img
              src={item.image}
              alt=""
              className="h-[38px] w-[30px] rounded-md border border-gray-100 bg-gray-50 object-cover"
            />
            {stackCount > 1 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gray-200 px-0.5 text-[9px] font-semibold leading-none text-gray-700 ring-2 ring-[#F5F6F8]">
                +{stackCount}
              </span>
            ) : null}
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={onOpenCampaign}
              className="block max-w-full truncate text-left text-sm font-semibold text-gray-950 transition-colors hover:text-blue-700"
              title={item.title}
            >
              {item.title}
            </button>
            <div className="mt-1.5">
              <span className="inline-flex rounded-md bg-[#F3E8FF] px-2 py-0.5 text-xs font-medium text-[#7C3AED]">
                Бонусная кампания
              </span>
            </div>
          </div>
        </>
      }
    />
  );
}

/**
 * Баннер бонусной кампании в списке.
 * Тип и бонус стоят под колонками «Тип кампании» / «Остаток бюджета» таблицы.
 * Шеврон раскрывает ещё до 3 отдельных предсобранных бонусных кампаний.
 */
export function CampaignsListBonusBanner({
  image,
  title,
  onOpenCampaign,
  onDismiss,
  extras = [],
  onOpenExtraCampaign,
  columns,
}: {
  image: string;
  title: string;
  onOpenCampaign: () => void;
  onDismiss: () => void;
  /** До 3 дополнительных предсобранных бонусных кампаний */
  extras?: CampaignsListBonusBannerItem[];
  onOpenExtraCampaign?: (item: CampaignsListBonusBannerItem) => void;
  columns?: CampaignsListBannerColumns;
}) {
  const [expanded, setExpanded] = useState(false);
  const [dismissedExtraIds, setDismissedExtraIds] = useState<Set<string>>(() => new Set());
  const visibleExtras = extras.filter((item) => !dismissedExtraIds.has(item.id)).slice(0, 3);
  const canExpand = visibleExtras.length > 0;
  const primary: CampaignsListBonusBannerItem = {
    id: 'primary',
    image,
    title,
    stackCount: 5,
  };

  const dismissExtra = (id: string) => {
    setDismissedExtraIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      const remaining = extras.filter((item) => !next.has(item.id)).length;
      if (remaining === 0) setExpanded(false);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <CampaignsListBonusBannerRow
        item={primary}
        showExpandToggle
        expanded={expanded}
        canExpand={canExpand}
        onToggleExpand={() => setExpanded((v) => !v)}
        onOpenCampaign={onOpenCampaign}
        onDismiss={onDismiss}
        columns={columns}
      />
      {expanded && canExpand
        ? visibleExtras.map((item) => (
            <CampaignsListBonusBannerRow
              key={item.id}
              item={item}
              columns={columns}
              onOpenCampaign={() => {
                if (onOpenExtraCampaign) onOpenExtraCampaign(item);
                else onOpenCampaign();
              }}
              onDismiss={() => dismissExtra(item.id)}
            />
          ))
        : null}
    </div>
  );
}

/** Причины рекомендации обычной (не бонусной) кампании в списке. */
export const CAMPAIGNS_LIST_SUGGESTED_PRODUCT_REASONS = [
  'Спрос в категории растёт',
  'Сезонный товар',
  'Повышенный интерес у товара',
] as const;

export type CampaignsListSuggestedProductReason =
  (typeof CAMPAIGNS_LIST_SUGGESTED_PRODUCT_REASONS)[number];

/** Прогноз кликов в день для баннера и для блока прогноза в пикере ставок. */
export const SUGGESTED_PRODUCT_CLICKS_PER_DAY: Record<CampaignsListSuggestedProductReason, number> =
  {
    'Спрос в категории растёт': 200,
    'Сезонный товар': 240,
    'Повышенный интерес у товара': 130,
  };

export const SUGGESTED_PRODUCT_REASON_ICON: Record<
  CampaignsListSuggestedProductReason,
  { Icon: React.FC<{ className?: string }>; className: string }
> = {
  'Спрос в категории растёт': {
    Icon: TrendingUp,
    className: 'text-emerald-600',
  },
  'Сезонный товар': { Icon: Calendar, className: 'text-amber-600' },
  'Повышенный интерес у товара': { Icon: Zap, className: 'text-[#7C3AED]' },
};

const SUGGESTED_PRODUCT_REASON_TOOLTIP: Record<
  CampaignsListSuggestedProductReason,
  { title: string; body: string }
> = {
  'Спрос в категории растёт': {
    title: 'Почему советуем запустить',
    body: 'В вашей категории выросло число поисковых запросов. Мы уже собрали CPC-кампанию со ставками и бюджетом — запуск сейчас поможет занять позиции, пока спрос растёт.',
  },
  'Сезонный товар': {
    title: 'Почему советуем запустить',
    body: 'По прошлым сезонам спрос на такие товары скоро вырастет. Мы подготовили кампанию заранее: к пику сезона вы уже будете в выдаче, а ставки сейчас обычно ниже.',
  },
  'Повышенный интерес у товара': {
    title: 'Почему советуем запустить',
    body: 'У карточки растут просмотры и интерес. Мы собрали кампанию, чтобы превратить этот интерес в клики и заказы — настройки уже заполнены, осталось запустить.',
  },
};

type SuggestedReasonEvidence = {
  metric: string;
  metricLabel: string;
  sentence: string;
  short: string;
  noticed: string;
  tooltipTitle: string;
  tooltipBody: string;
  from: string;
  to: string;
  unit: string;
  benefit: string;
  spark: number[];
  progress: number;
  progressLabel: string;
  tone: { text: string; soft: string; fill: string; hex: string };
};

/** Демо-данные, объясняющие, почему кампания предсобрана. */
const SUGGESTED_REASON_EVIDENCE: Record<
  CampaignsListSuggestedProductReason,
  SuggestedReasonEvidence
> = {
  'Спрос в категории растёт': {
    metric: '+38%',
    metricLabel: 'запросов в категории за 2 недели',
    sentence: 'спрос в категории вырос на 38% за 2 недели',
    short: 'спрос вырос на 38%',
    noticed: 'растущий спрос в категории',
    tooltipTitle: 'Спрос в категории растёт',
    tooltipBody:
      'Покупатели стали чаще искать и смотреть товары вашей категории — запросы выросли на 38% за 2 недели. Подготовили кампанию, чтобы вы могли запустить рекламу, пока интерес высокий.',
    from: '1 240',
    to: '1 710',
    unit: 'запросов в день',
    benefit: 'Успейте занять позиции, пока ставки не выросли',
    spark: [3, 3.5, 4, 4.2, 5.4, 6.5, 8.6],
    progress: 72,
    progressLabel: 'Рост спроса продолжается',
    tone: {
      text: 'text-emerald-700',
      soft: 'bg-emerald-50',
      fill: 'bg-emerald-500',
      hex: '#10B981',
    },
  },
  'Сезонный товар': {
    metric: '3 недели',
    metricLabel: 'до пика сезона',
    sentence: 'через 3 недели начнётся пик сезона',
    short: 'через 3 недели пик сезона',
    noticed: 'приближение сезона',
    tooltipTitle: 'Скоро пик сезона',
    tooltipBody:
      'До пика сезона около 3 недель. Подготовили кампанию заранее, чтобы успеть набрать позиции, пока ставки не выросли.',
    from: '860',
    to: '1 420',
    unit: 'запросов в день к пику',
    benefit: 'Запуск заранее помогает набрать позиции к пику',
    spark: [2, 2.4, 3, 3.6, 5, 7, 9],
    progress: 60,
    progressLabel: 'До пика сезона 3 недели',
    tone: {
      text: 'text-amber-700',
      soft: 'bg-amber-50',
      fill: 'bg-amber-500',
      hex: '#F59E0B',
    },
  },
  'Повышенный интерес у товара': {
    metric: '+52%',
    metricLabel: 'просмотров карточки за неделю',
    sentence: 'просмотры карточки выросли на 52% за неделю',
    short: 'просмотры выросли на 52%',
    noticed: 'растущий интерес к товару',
    tooltipTitle: 'К товару растёт интерес',
    tooltipBody:
      'Просмотры карточки выросли на 52% за неделю. Подготовили кампанию, чтобы помочь превратить интерес в заказы.',
    from: '430',
    to: '650',
    unit: 'просмотров в день',
    benefit: 'Реклама поможет превратить интерес в заказы',
    spark: [3, 3.2, 3.1, 4, 4.8, 6, 7.5],
    progress: 80,
    progressLabel: 'Интерес выше обычного',
    tone: {
      text: 'text-[#7C3AED]',
      soft: 'bg-[#F5F0FF]',
      fill: 'bg-[#9A41FE]',
      hex: '#9A41FE',
    },
  },
};

export function isCampaignsListSuggestedProductReason(
  value: string | null | undefined,
): value is CampaignsListSuggestedProductReason {
  return (
    typeof value === 'string' &&
    (CAMPAIGNS_LIST_SUGGESTED_PRODUCT_REASONS as readonly string[]).includes(value)
  );
}

/** Что заранее подставлено в предсобранную кампанию. Деньги не списываются до запуска. */
export const SUGGESTED_CAMPAIGN_PRESET = {
  budget: 3000,
  dailyLimit: 1000 as number | null,
  autobidder: false,
};

const formatRub = (value: number) => `${value.toLocaleString('ru-RU')} ₽`;

function BudgetHint({
  children,
  content,
}: {
  children: React.ReactNode;
  content: React.ReactNode;
}) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [coords, setCoords] = useState<{ left: number; top: number } | null>(null);
  const open = () => {
    const rect = anchorRef.current?.getBoundingClientRect();
    if (rect) setCoords({ left: rect.left, top: rect.bottom + 8 });
  };
  return (
    <>
      <span
        ref={anchorRef}
        className="inline-flex cursor-help"
        onMouseEnter={open}
        onMouseLeave={() => setCoords(null)}
        onFocus={open}
        onBlur={() => setCoords(null)}
        tabIndex={0}
      >
        {children}
      </span>
      {coords && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="tooltip"
              className="pointer-events-none fixed z-[9999] w-[260px] rounded-xl bg-gray-900 px-3 py-2.5 text-[12px] leading-snug text-white shadow-xl"
              style={{ left: coords.left, top: coords.top }}
            >
              {content}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function SuggestedBudgetCell({ amount }: { amount: number }) {
  const sum = formatRub(amount);
  return (
    <div className="flex flex-col items-start">
      <div className="inline-flex items-center gap-1.5 text-sm leading-5 text-gray-900">
        <Wallet className="h-4 w-4 shrink-0 text-gray-400" />
        {sum}
      </div>
      <BudgetHint
        content={
          <>
            <div className="font-semibold">Это рекомендуемый бюджет</div>
            <div className="mt-1 text-white/80">
              {sum} ещё не списаны с вашего счёта — пополним кампанию только после нажатия «Запустить».
              Сумму можно изменить в кампании.
            </div>
          </>
        }
      >
        <span className="mt-0.5 text-xs leading-4 text-gray-500">Рекомендуемый</span>
      </BudgetHint>
    </div>
  );
}

function SuggestedPresetCell({
  value,
  caption,
  muted,
}: {
  value: string;
  caption: string;
  muted?: boolean;
}) {
  return (
    <div className="flex flex-col items-start">
      <div className={`text-sm leading-5 ${muted ? 'text-gray-500' : 'text-gray-900'}`}>
        {value}
      </div>
      <div className="mt-0.5 text-xs leading-4 text-gray-500">{caption}</div>
    </div>
  );
}

function SuggestedCampaignActions({
  onLaunch,
  onOpenSettings,
  onDismiss,
}: {
  onLaunch: () => void;
  onOpenSettings: () => void;
  onDismiss?: () => void;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onLaunch}
        className="inline-flex items-center rounded-xl bg-[#F3E8FF] px-4 py-2.5 text-sm font-medium text-[#7C3AED] transition-colors hover:bg-[#E9D5FF]"
      >
        Запустить
      </button>
      <button
        type="button"
        onClick={onOpenSettings}
        className="inline-flex items-center rounded-xl bg-[#2E3038] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#23252c]"
      >
        К кампании
      </button>
      {onDismiss ? (
        <button
          type="button"
          aria-label="Скрыть баннер"
          onClick={onDismiss}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gray-200 text-gray-500 transition-colors hover:bg-gray-300 hover:text-gray-700"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </>
  );
}

function SuggestedReasonTagWithTooltip({
  reason,
}: {
  reason: CampaignsListSuggestedProductReason;
}) {
  const { Icon, className } = SUGGESTED_PRODUCT_REASON_ICON[reason];
  const tip = SUGGESTED_PRODUCT_REASON_TOOLTIP[reason];
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ left: number; top: number } | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const updatePosition = () => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setCoords({ left: rect.left, top: rect.bottom + 8 });
  };

  const openTooltip = () => {
    clearCloseTimer();
    updatePosition();
    setOpen(true);
  };

  const scheduleClose = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => setOpen(false), 100);
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => updatePosition();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open]);

  useEffect(() => () => clearCloseTimer(), []);

  return (
    <>
      <span
        ref={anchorRef}
        className="inline-flex max-w-full cursor-help items-center gap-1 rounded-md bg-white px-2 py-0.5 text-xs font-medium text-gray-900"
        onMouseEnter={openTooltip}
        onMouseLeave={scheduleClose}
        onFocus={openTooltip}
        onBlur={scheduleClose}
        tabIndex={0}
      >
        <Icon className={`h-3.5 w-3.5 shrink-0 ${className}`} />
        <span className="truncate">{reason}</span>
      </span>
      {open && coords && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="tooltip"
              className="fixed z-[9999] w-[280px] rounded-lg bg-gray-900 px-3 py-2.5 text-left shadow-lg"
              style={{ left: coords.left, top: coords.top }}
              onMouseEnter={clearCloseTimer}
              onMouseLeave={scheduleClose}
            >
              <div className="text-[12px] font-semibold leading-4 text-white">{tip.title}</div>
              <div className="mt-1 text-[11px] font-normal leading-snug text-white/80">
                {tip.body}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

/**
 * Баннер обычной рекомендованной кампании в списке: одна предсобранная кампания.
 */
export function CampaignsListSuggestedProductBanner({
  image,
  title,
  reason,
  onOpenCampaign,
  onDismiss,
  onLaunchCampaign,
  columns,
}: {
  image: string;
  title: string;
  reason: CampaignsListSuggestedProductReason;
  onOpenCampaign: () => void;
  onDismiss: () => void;
  onLaunchCampaign?: () => void;
  onOpenDailyLimit?: () => void;
  onOpenAutobidder?: () => void;
  columns?: CampaignsListBannerColumns;
}) {
  const preset = SUGGESTED_CAMPAIGN_PRESET;
  const ev = SUGGESTED_REASON_EVIDENCE[reason];
  return (
    <>
      <CampaignsListBannerCard
        columns={columns}
        budget={<SuggestedBudgetCell amount={preset.budget} />}
        dailyLimit={null}
        autobidder={null}
        actions={
          <SuggestedCampaignActions
            onLaunch={() => {
              onLaunchCampaign?.();
              onDismiss();
            }}
            onOpenSettings={onOpenCampaign}
            onDismiss={onDismiss}
          />
        }
        product={
          <>
            <div className="relative shrink-0">
              <img
                src={image}
                alt=""
                className="h-[38px] w-[30px] rounded-md border border-gray-100 bg-gray-50 object-cover"
              />
            </div>
            <div className="min-w-0">
              <button
                type="button"
                onClick={onOpenCampaign}
                className="block min-w-0 max-w-full truncate text-left text-sm font-semibold text-gray-950 transition-colors hover:text-blue-700"
                title={title}
              >
                {title}
              </button>
              <div className="mt-1.5 flex min-w-0 flex-col items-start gap-1">
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#9A41FE] px-2 py-0.5 text-xs font-medium text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                  Собрали для вас
                </span>
                <span className="flex min-w-0 max-w-full items-center gap-1 text-xs text-gray-500">
                  <TrendingUp className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <BudgetHint
                    content={
                      <>
                        <div className="font-semibold">{ev.tooltipTitle}</div>
                        <div className="mt-1 text-white/80">{ev.tooltipBody}</div>
                      </>
                    }
                  >
                    <span className="min-w-0 truncate">Заметили {ev.noticed}</span>
                  </BudgetHint>
                </span>
              </div>
            </div>
          </>
        }
      />
    </>
  );
}

export function NotPromotedBonusCampaignModal({
  product,
  products,
  onClose,
  onLaunch,
  showCampaignTypeTabs = false,
  onContinueWithoutBonuses,
}: {
  product?: NotPromotedBonusCampaignProduct;
  products?: NotPromotedBonusCampaignProduct[];
  onClose: () => void;
  onLaunch?: () => void;
  showCampaignTypeTabs?: boolean;
  onContinueWithoutBonuses?: () => void;
}) {
  const items = products && products.length > 0 ? products : product ? [product] : [];
  const [bids, setBids] = useState<Record<string, string>>(() =>
    Object.fromEntries(items.map((item) => [item.id, '10'])),
  );
  const [bonusAmounts, setBonusAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(items.map((item) => [item.id, String(item.bonusB ?? DEFAULT_BONUS_B)])),
  );
  const [campaignType, setCampaignType] = useState<'CPC' | 'CPM'>('CPC');
  const [lockedBonusTipId, setLockedBonusTipId] = useState<string | null>(null);
  const isCpmBlocked = showCampaignTypeTabs && campaignType === 'CPM';

  useEffect(() => {
    if (!lockedBonusTipId) return;
    const onDoc = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-locked-bonus-tip]')) return;
      setLockedBonusTipId(null);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [lockedBonusTipId]);

  if (items.length === 0) return null;

  const isMassBonus = items.length > 1;
  const isClutchSpendLayout = items.length === 1 && isClutchBonusProduct(items[0]!);
  const clutchItem = items[0];
  const clutchBonusKey = clutchItem?.id ?? '';
  const totalChargeRub = items.reduce(
    (sum, item) => sum + (item.chargeRub ?? DEFAULT_ELS_CHARGE_RUB),
    0,
  );

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/40 p-4">
      <div className="flex w-full max-w-[640px] flex-col items-center">
        <div
          className="relative w-full rounded-3xl bg-white p-8 shadow-2xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bonus-cpc-modal-title"
        >
          <button
            type="button"
            aria-label="Закрыть"
            className="absolute right-5 top-5 text-gray-400 transition-colors hover:text-gray-700"
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </button>

          <h2
            id="bonus-cpc-modal-title"
            className="pr-8 text-[22px] font-bold leading-snug text-gray-950"
          >
            {isCpmBlocked ? 'Запустите кампанию' : 'Запустите бонусную кампанию CPC'}
          </h2>

          {showCampaignTypeTabs ? (
            <div
              className="mt-4 inline-flex rounded-[10px] bg-[rgba(74,74,89,0.08)] p-1 text-sm font-medium"
              role="tablist"
              aria-label="Тип кампании"
            >
              {(['CPC', 'CPM'] as const).map((type) => {
                const selected = campaignType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setCampaignType(type)}
                    className={`rounded-lg px-4 py-1.5 transition-all ${
                      selected
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-[#767386] hover:text-gray-900'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          ) : null}

          {isCpmBlocked ? (
            <>
              <p className="mt-6 text-sm leading-6 text-gray-700">
                Бонусы недоступны для CPM кампании
              </p>
              <div className="mt-8 flex items-center justify-end gap-3">
                <button
                  type="button"
                  className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-200"
                  onClick={onClose}
                >
                  Отмена
                </button>
                <button
                  type="button"
                  className="rounded-xl bg-[#9A41FE] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#8A35EE]"
                  onClick={() => {
                    onContinueWithoutBonuses?.();
                    onClose();
                  }}
                >
                  Продолжить без бонусов
                </button>
              </div>
            </>
          ) : isClutchSpendLayout && clutchItem ? (
            <>
              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#F5F6F8] px-4 py-4">
                <Gift className="h-6 w-6 shrink-0 text-[#9A41FE]" />
                <p className="mb-0 min-w-0 flex-1 text-sm font-semibold leading-5 text-gray-950">
                  Можно потратить до 5 000 промобонусов
                </p>
                <label className="relative w-[148px] shrink-0">
                  <span className="sr-only">Сумма промобонусов</span>
                  <input
                    value={formatGroupedAmount(Number(bonusAmounts[clutchBonusKey] || '0'))}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/[^\d]/g, '');
                      const next = Math.min(DEFAULT_BONUS_B, Number(digits || '0'));
                      setBonusAmounts((prev) => ({
                        ...prev,
                        [clutchBonusKey]: String(next),
                      }));
                    }}
                    className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-3 pr-[72px] text-sm font-semibold tabular-nums text-gray-950 outline-none focus:border-purple-400"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
                    бонусов
                  </span>
                </label>
              </div>

              <div className="mt-6">
                <div className="flex items-start justify-between gap-4 text-xs text-gray-500">
                  <span>Товары в кампании</span>
                  <span className="inline-flex items-center gap-1">
                    Ставка за 1 клик в поиске
                    <HelpCircle className="h-3.5 w-3.5 text-gray-400" />
                  </span>
                </div>

                <div className="mt-3">
                  <BonusCampaignProductBidRow
                    item={clutchItem}
                    bid={bids[clutchItem.id] ?? '10'}
                    onBidChange={(next) => {
                      setBids((prev) => ({ ...prev, [clutchItem.id]: next }));
                    }}
                  />
                </div>
              </div>

              <div className="mt-8 flex items-center justify-end gap-3">
                <button
                  type="button"
                  className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-200"
                  onClick={onClose}
                >
                  Отмена
                </button>
                <button
                  type="button"
                  className="rounded-xl bg-[#9A41FE] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#8A35EE]"
                  onClick={() => {
                    onLaunch?.();
                    onClose();
                  }}
                >
                  Запустить
                </button>
              </div>
            </>
          ) : isMassBonus ? (
            <>
              <div className="mt-5">
                <div className="grid grid-cols-[minmax(0,1fr)_9rem_6.5rem] items-start gap-4 text-xs text-gray-500">
                  <span>1 товар = 1 кампания</span>
                  <span className="whitespace-nowrap text-right">Пополним бонусами</span>
                  <span className="inline-flex items-center justify-end gap-1 text-right">
                    Ставка
                    <HelpCircle className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                  </span>
                </div>

                <div className="mt-3 overflow-visible">
                  {items.map((item) => {
                    const sellerCode = item.articleSeller || item.articleWb;
                    const bid = bids[item.id] ?? '10';
                    const bonusB = Number(bonusAmounts[item.id] ?? item.bonusB ?? DEFAULT_BONUS_B);
                    const canEditBonus =
                      item.bonusEditable === true ||
                      item.id === 'pr19' ||
                      item.articleWb === '4004003';
                    return (
                      <div
                        key={item.id}
                        className="grid grid-cols-[minmax(0,1fr)_9rem_6.5rem] items-center gap-4 border-y border-gray-100 py-4 -mt-px first:mt-0"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <img
                            src={item.image}
                            alt=""
                            className="h-12 w-12 shrink-0 rounded-lg bg-gray-50 object-cover"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-gray-950">
                              {item.name}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                              <span className="truncate">TOPTOP • {sellerCode}</span>
                              <button
                                type="button"
                                aria-label="Скопировать артикул"
                                className="shrink-0 text-gray-400 hover:text-gray-700"
                                onClick={() => {
                                  void navigator.clipboard?.writeText(sellerCode);
                                }}
                              >
                                <CopyIcon className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {canEditBonus ? (
                          <div className="text-right">
                            <input
                              value={`${formatGroupedAmount(Number(bonusAmounts[item.id] || '0'))} B`}
                              onChange={(event) => {
                                const next = event.target.value.replace(/[^\d]/g, '');
                                setBonusAmounts((prev) => ({
                                  ...prev,
                                  [item.id]: next,
                                }));
                              }}
                              className="w-[72px] rounded-lg border border-gray-200 px-2 py-1.5 text-center text-sm font-semibold text-gray-950 outline-none focus:border-purple-400"
                              aria-label="Сумма бонусов для пополнения"
                            />
                          </div>
                        ) : (
                          <div className="relative text-right" data-locked-bonus-tip>
                            <button
                              type="button"
                              className="text-sm font-semibold tabular-nums text-gray-950"
                              aria-expanded={lockedBonusTipId === item.id}
                              aria-describedby={
                                lockedBonusTipId === item.id
                                  ? `locked-bonus-tip-${item.id}`
                                  : undefined
                              }
                              onClick={() => {
                                setLockedBonusTipId((current) =>
                                  current === item.id ? null : item.id,
                                );
                              }}
                            >
                              {formatGroupedAmount(bonusB)} B
                            </button>
                            {lockedBonusTipId === item.id ? (
                              <div
                                id={`locked-bonus-tip-${item.id}`}
                                role="tooltip"
                                className="absolute right-0 bottom-full z-20 mb-2 w-[240px] rounded-lg bg-gray-900 px-3 py-2 text-left text-xs font-normal leading-snug text-white shadow-lg"
                              >
                                В этой кампании нельзя менять кол-во бонусов, на которые пополним
                                кампанию
                              </div>
                            ) : null}
                          </div>
                        )}

                        <div className="shrink-0 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <input
                              value={`${bid} ₽`}
                              onChange={(event) => {
                                const next = event.target.value.replace(/[^\d]/g, '');
                                setBids((prev) => ({
                                  ...prev,
                                  [item.id]: next,
                                }));
                              }}
                              className="w-[72px] rounded-lg border border-gray-200 px-2 py-1.5 text-center text-sm text-gray-900 outline-none focus:border-purple-400"
                            />
                            <BarChartIcon className="h-4 w-4 text-gray-400" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                <p className="mb-0 text-sm text-gray-500">
                  С единого счёта спишем {formatGroupedAmount(totalChargeRub)} ₽
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-200"
                    onClick={onClose}
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    className="rounded-xl bg-[#9A41FE] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#8A35EE]"
                    onClick={() => {
                      onLaunch?.();
                      onClose();
                    }}
                  >
                    Запустить {items.length} {campaignPlural(items.length)}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="mt-5 flex items-start gap-3 rounded-2xl bg-[#F5F6F8] px-4 py-4">
                <Gift className="mt-0.5 h-6 w-6 shrink-0 text-[#9A41FE]" />
                <div className="min-w-0">
                  <p className="mb-0 text-sm font-semibold leading-5 text-gray-950">
                    Пополним её бюджет промобонусами на{' '}
                    {formatGroupedAmount(items[0]?.bonusB ?? DEFAULT_BONUS_B)} ₽
                  </p>
                  <p className="mb-0 mt-1 text-sm leading-5 text-gray-500">
                    С единого счёта спишем только{' '}
                    {formatGroupedAmount(items[0]?.chargeRub ?? DEFAULT_ELS_CHARGE_RUB)} ₽
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-start justify-between gap-4 text-xs text-gray-500">
                  <span>Товары в кампании</span>
                  <span className="inline-flex items-center gap-1">
                    Ставка за 1 клик в поиске
                    <HelpCircle className="h-3.5 w-3.5 text-gray-400" />
                  </span>
                </div>

                <div className="mt-3">
                  {items.map((item) => (
                    <BonusCampaignProductBidRow
                      key={item.id}
                      item={item}
                      bid={bids[item.id] ?? '10'}
                      onBidChange={(next) => {
                        setBids((prev) => ({ ...prev, [item.id]: next }));
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-8 flex items-center justify-end gap-3">
                <button
                  type="button"
                  className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-200"
                  onClick={onClose}
                >
                  Отмена
                </button>
                <button
                  type="button"
                  className="rounded-xl bg-[#9A41FE] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#8A35EE]"
                  onClick={() => {
                    onLaunch?.();
                    onClose();
                  }}
                >
                  Запустить
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
