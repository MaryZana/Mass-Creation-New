import React, { useEffect, useMemo, useState } from 'react';
import { HelpCircle } from './Icons';

export type SearchForecastVariantId = 'baseline' | 'unlock' | 'compare' | 'efficiency' | 'lever';

export const SEARCH_FORECAST_VARIANTS: {
  id: SearchForecastVariantId;
  label: string;
  title: string;
}[] = [
  { id: 'baseline', label: '1', title: 'Прогноз как в макете' },
  { id: 'unlock', label: '2', title: 'Снять потолок лимита' },
  { id: 'compare', label: '3', title: 'Сейчас vs потенциал' },
  { id: 'efficiency', label: '4', title: 'Тот же CPC — больше объём' },
  { id: 'lever', label: '5', title: 'Рычаг лимита' },
];

const STORAGE_KEY = 'search-forecast-variant';

function formatNum(n: number) {
  return Math.round(n).toLocaleString('ru-RU');
}

function formatRange(from: number, to: number) {
  return `${formatNum(from)} – ${formatNum(to)}`;
}

function readStoredVariant(): SearchForecastVariantId {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (SEARCH_FORECAST_VARIANTS.some((v) => v.id === raw)) {
      return raw as SearchForecastVariantId;
    }
  } catch {
    /* ignore */
  }
  return 'baseline';
}

type ForecastModel = {
  productsCovered: number;
  productsTotal: number;
  currentDailyLimitRub: number;
  recommendedDailyLimitRub: number;
  /** При текущем лимите */
  currentClicksWeek: [number, number];
  currentSpendWeek: [number, number];
  /** При рекомендованном лимите / полном потенциале поиска */
  potentialClicksWeek: [number, number];
  potentialSpendWeek: [number, number];
  avgCpcRub: number;
  estimatedOrdersWeek: [number, number];
  conversionPct: number;
};

function buildDemoModel(currentDailyLimitRub: number): ForecastModel {
  const limit = Math.max(80, currentDailyLimitRub || 80);
  const recommended = Math.max(14_000, Math.round(limit * 2.3));
  const capRatio = Math.min(0.95, Math.max(0.08, limit / recommended));

  const potentialClicksWeek: [number, number] = [4100, 5800];
  const potentialSpendWeek: [number, number] = [82_000, 116_000];
  const currentClicksWeek: [number, number] = [
    Math.round(potentialClicksWeek[0] * capRatio),
    Math.round(potentialClicksWeek[1] * capRatio),
  ];
  const currentSpendWeek: [number, number] = [
    Math.round(potentialSpendWeek[0] * capRatio),
    Math.round(potentialSpendWeek[1] * capRatio),
  ];

  return {
    productsCovered: 3,
    productsTotal: 5,
    currentDailyLimitRub: limit,
    recommendedDailyLimitRub: recommended,
    currentClicksWeek,
    currentSpendWeek,
    potentialClicksWeek,
    potentialSpendWeek,
    avgCpcRub: 20,
    estimatedOrdersWeek: [
      Math.round(potentialClicksWeek[0] * 0.028),
      Math.round(potentialClicksWeek[1] * 0.028),
    ],
    conversionPct: 2.8,
  };
}

function MetricPair({
  label,
  value,
  caption,
}: {
  label: string;
  value: string;
  caption?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-[12px] leading-4 text-[#8B8B9A]">{label}</p>
      <p className="mb-0 text-[22px] font-semibold leading-7 tracking-tight tabular-nums text-gray-900">
        {value}
      </p>
      {caption ? (
        <p className="mb-0 mt-0.5 text-[12px] leading-4 text-[#8B8B9A]">{caption}</p>
      ) : null}
    </div>
  );
}

function HelpTip({ text }: { text: string }) {
  return (
    <span className="group/forecast-help relative inline-flex">
      <HelpCircle className="h-4 w-4 cursor-help text-gray-400" aria-hidden />
      <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 hidden w-64 -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2.5 text-left text-xs font-normal leading-snug text-white shadow-lg group-hover/forecast-help:block">
        {text}
      </span>
    </span>
  );
}

function Shell({
  title,
  help,
  children,
  footer,
  dashed = true,
}: {
  title: React.ReactNode;
  help?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  dashed?: boolean;
}) {
  return (
    <div
      className={`flex h-full min-h-[148px] flex-col rounded-2xl bg-white p-4 ${
        dashed
          ? 'border border-dashed border-[#C8C8D0]'
          : 'shadow-sm ring-1 ring-black/[0.03]'
      }`}
    >
      <div className="mb-3 flex items-start gap-1.5">
        <p className="mb-0 text-sm font-semibold leading-5 text-gray-900">{title}</p>
        {help ? <HelpTip text={help} /> : null}
      </div>
      <div className="flex-1">{children}</div>
      {footer ? <div className="mt-3 shrink-0">{footer}</div> : null}
    </div>
  );
}

export function SearchForecastVariantSwitcher({
  variant,
  onChange,
}: {
  variant: SearchForecastVariantId;
  onChange: (id: SearchForecastVariantId) => void;
}) {
  return (
    <div className="fixed bottom-5 left-5 z-[300] flex max-w-[min(100vw-2.5rem,28rem)] flex-col gap-2">
      <div className="rounded-2xl border border-gray-200 bg-white/95 px-3 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
          Прогноз · варианты
        </p>
        <div className="flex flex-wrap gap-1.5">
          {SEARCH_FORECAST_VARIANTS.map((item) => {
            const active = item.id === variant;
            return (
              <button
                key={item.id}
                type="button"
                title={item.title}
                onClick={() => onChange(item.id)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-gray-900 text-white'
                    : 'bg-[#F0F0F2] text-gray-700 hover:bg-gray-200'
                }`}
              >
                <span className="tabular-nums">{item.label}</span>
                <span className="hidden max-w-[9rem] truncate sm:inline">{item.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SearchForecastBlock({
  currentDailyLimitRub,
  onRaiseDailyLimit,
  onOpenDailyLimitSettings,
  variant: variantProp,
  onVariantChange,
  showSwitcher = true,
}: {
  currentDailyLimitRub: number;
  onRaiseDailyLimit: (nextRub: number) => void;
  onOpenDailyLimitSettings?: () => void;
  variant?: SearchForecastVariantId;
  onVariantChange?: (id: SearchForecastVariantId) => void;
  showSwitcher?: boolean;
}) {
  const [internalVariant, setInternalVariant] = useState<SearchForecastVariantId>(readStoredVariant);
  const variant = variantProp ?? internalVariant;

  const setVariant = (id: SearchForecastVariantId) => {
    setInternalVariant(id);
    onVariantChange?.(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  };

  const model = useMemo(
    () => buildDemoModel(currentDailyLimitRub),
    [currentDailyLimitRub],
  );

  const [leverLimit, setLeverLimit] = useState(model.recommendedDailyLimitRub);

  useEffect(() => {
    setLeverLimit(model.recommendedDailyLimitRub);
  }, [model.recommendedDailyLimitRub]);

  const leverRatio = Math.min(
    1,
    Math.max(0.08, leverLimit / Math.max(model.recommendedDailyLimitRub, 1)),
  );
  const leverClicks: [number, number] = [
    Math.round(model.potentialClicksWeek[0] * leverRatio),
    Math.round(model.potentialClicksWeek[1] * leverRatio),
  ];
  const leverSpend: [number, number] = [
    Math.round(model.potentialSpendWeek[0] * leverRatio),
    Math.round(model.potentialSpendWeek[1] * leverRatio),
  ];

  const titleBase = `Прогноз в поиске по ${model.productsCovered} из ${model.productsTotal} товаров`;
  const helpBase =
    'Оценка кликов и расхода, если поиск сможет открутиться без жёсткого потолка дневного лимита. Это ориентир, не гарантия.';

  let body: React.ReactNode = null;

  if (variant === 'baseline') {
    body = (
      <Shell title={titleBase} help={helpBase}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <MetricPair
            label="Клики в неделю"
            value={formatRange(model.potentialClicksWeek[0], model.potentialClicksWeek[1])}
            caption={`~ ${formatNum((model.potentialClicksWeek[0] + model.potentialClicksWeek[1]) / 14)} в день`}
          />
          <MetricPair
            label="Расход в неделю, ₽"
            value={formatRange(model.potentialSpendWeek[0], model.potentialSpendWeek[1])}
            caption={`~ ${formatNum((model.potentialSpendWeek[0] + model.potentialSpendWeek[1]) / 14)} в день`}
          />
        </div>
      </Shell>
    );
  }

  if (variant === 'unlock') {
    const unlockedPct = Math.round(
      (model.currentClicksWeek[1] / Math.max(model.potentialClicksWeek[1], 1)) * 100,
    );
    body = (
      <Shell
        title="Лимит режет поиск"
        help="Win-win: селлер видит, сколько спроса уже есть, но не доходит из‑за потолка. Мы честно показываем и клики, и расход."
        footer={
          <button
            type="button"
            onClick={() => onRaiseDailyLimit(model.recommendedDailyLimitRub)}
            className="inline-flex h-9 items-center justify-center rounded-xl bg-[#9A41FE] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#8635E8]"
          >
            Поднять лимит до {formatNum(model.recommendedDailyLimitRub)} ₽/день
          </button>
        }
      >
        <div className="space-y-3">
          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[12px]">
              <span className="text-[#8B8B9A]">Открыто потенциала поиска</span>
              <span className="font-semibold tabular-nums text-gray-900">{unlockedPct}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#F0F0F2]">
              <div
                className="h-full rounded-full bg-[#9A41FE] transition-[width]"
                style={{ width: `${unlockedPct}%` }}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <MetricPair
              label="Сейчас · клики/нед"
              value={formatRange(model.currentClicksWeek[0], model.currentClicksWeek[1])}
            />
            <MetricPair
              label="Можно · клики/нед"
              value={formatRange(model.potentialClicksWeek[0], model.potentialClicksWeek[1])}
            />
          </div>
          <p className="mb-0 text-[12px] leading-4 text-[#8B8B9A]">
            Расход вырастет до ~{formatRange(model.potentialSpendWeek[0], model.potentialSpendWeek[1])} ₽
            в неделю — зато спрос в поиске перестанет уходить конкурентам.
          </p>
        </div>
      </Shell>
    );
  }

  if (variant === 'compare') {
    body = (
      <Shell
        title="Сейчас и если снять потолок"
        help="Сравнение честное: больше лимит → больше кликов и больше расхода. Решение за селлером."
        footer={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onRaiseDailyLimit(model.recommendedDailyLimitRub)}
              className="inline-flex h-9 items-center justify-center rounded-xl bg-[#9A41FE] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#8635E8]"
            >
              Применить {formatNum(model.recommendedDailyLimitRub)} ₽/день
            </button>
            {onOpenDailyLimitSettings ? (
              <button
                type="button"
                onClick={onOpenDailyLimitSettings}
                className="inline-flex h-9 items-center justify-center rounded-xl bg-[#F0F0F2] px-3.5 text-sm font-semibold text-gray-900 transition-colors hover:bg-[#E6E6EA]"
              >
                Настроить самому
              </button>
            ) : null}
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-[#F6F6F8] p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#8B8B9A]">
              Сейчас · {formatNum(model.currentDailyLimitRub)} ₽/день
            </p>
            <p className="mb-0 text-lg font-semibold tabular-nums text-gray-900">
              {formatRange(model.currentClicksWeek[0], model.currentClicksWeek[1])} кликов
            </p>
            <p className="mb-0 mt-1 text-[12px] tabular-nums text-[#8B8B9A]">
              ~{formatRange(model.currentSpendWeek[0], model.currentSpendWeek[1])} ₽/нед
            </p>
          </div>
          <div className="rounded-xl bg-[#F3E8FF] p-3 ring-1 ring-[#9A41FE]/25">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#722ED1]">
              Потенциал · {formatNum(model.recommendedDailyLimitRub)} ₽/день
            </p>
            <p className="mb-0 text-lg font-semibold tabular-nums text-gray-900">
              {formatRange(model.potentialClicksWeek[0], model.potentialClicksWeek[1])} кликов
            </p>
            <p className="mb-0 mt-1 text-[12px] tabular-nums text-[#8B8B9A]">
              ~{formatRange(model.potentialSpendWeek[0], model.potentialSpendWeek[1])} ₽/нед
            </p>
          </div>
        </div>
      </Shell>
    );
  }

  if (variant === 'efficiency') {
    body = (
      <Shell
        title="Больше объём при том же CPC"
        help="Win-win: не «тратьте больше вслепую», а «тот же CPC ≈20 ₽ — просто лимит не даёт набрать объём». Селлер масштабирует то, что уже работает."
        dashed={false}
        footer={
          <button
            type="button"
            onClick={() => onRaiseDailyLimit(model.recommendedDailyLimitRub)}
            className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-[#9A41FE]/40 bg-white px-3.5 text-sm font-semibold text-[#722ED1] transition-colors hover:bg-[#F8F1FF] sm:w-auto"
          >
            Открыть объём · лимит {formatNum(model.recommendedDailyLimitRub)} ₽
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MetricPair label="CPC" value={`~ ${formatNum(model.avgCpcRub)} ₽`} caption="как сейчас" />
          <MetricPair
            label="Клики / нед"
            value={formatRange(model.potentialClicksWeek[0], model.potentialClicksWeek[1])}
          />
          <MetricPair
            label="Заказы / нед"
            value={formatRange(model.estimatedOrdersWeek[0], model.estimatedOrdersWeek[1])}
            caption={`CR ${model.conversionPct}%`}
          />
          <MetricPair
            label="Расход / нед"
            value={formatRange(model.potentialSpendWeek[0], model.potentialSpendWeek[1])}
          />
        </div>
        <p className="mb-0 mt-3 text-[12px] leading-4 text-[#8B8B9A]">
          Сейчас лимит {formatNum(model.currentDailyLimitRub)} ₽/день отсекает часть показов в поиске.
          Поднятие лимита увеличивает объём, а не цену клика.
        </p>
      </Shell>
    );
  }

  if (variant === 'lever') {
    body = (
      <Shell
        title="Подберите свой потолок"
        help="Селлер сам крутит лимит и сразу видит клики/расход. Win-win: контроль у него, рост расхода — осознанный."
        footer={
          <button
            type="button"
            onClick={() => onRaiseDailyLimit(leverLimit)}
            className="inline-flex h-9 items-center justify-center rounded-xl bg-gray-900 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-black"
          >
            Установить {formatNum(leverLimit)} ₽/день
          </button>
        }
      >
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 flex items-center justify-between text-[12px] text-[#8B8B9A]">
              <span>Дневной лимит</span>
              <span className="font-semibold tabular-nums text-gray-900">
                {formatNum(leverLimit)} ₽
              </span>
            </span>
            <input
              type="range"
              min={Math.max(500, model.currentDailyLimitRub)}
              max={Math.max(model.recommendedDailyLimitRub * 1.4, 20_000)}
              step={100}
              value={leverLimit}
              onChange={(e) => setLeverLimit(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#F0F0F2] accent-[#9A41FE]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <MetricPair
              label="Клики в неделю"
              value={formatRange(leverClicks[0], leverClicks[1])}
            />
            <MetricPair
              label="Расход в неделю"
              value={`${formatRange(leverSpend[0], leverSpend[1])} ₽`}
            />
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <>
      {body}
      {showSwitcher ? (
        <SearchForecastVariantSwitcher variant={variant} onChange={setVariant} />
      ) : null}
    </>
  );
}
