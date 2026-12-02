import React, { useLayoutEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BID_CHASING_POSITION_OPTIONS,
  type BidChasingRange,
} from '../utils/cpcBidChasingPositionTiers';
import { HelpCircle, X } from './Icons';

function formatRecommendedBidRub(value: number): string {
  return value.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatApproxDailyBudgetRub(bidRub: number, clicksPerDay: number): string {
  const total = bidRub * clicksPerDay;
  return total.toLocaleString('ru-RU', { maximumFractionDigits: 0 });
}

function formatApproxClicksPerDay(clicks: number): string {
  return clicks.toLocaleString('ru-RU');
}

function formatForecastInt(value: number): string {
  return Math.round(value).toLocaleString('ru-RU');
}

function formatForecastBidRub(value: number): string {
  const decimals = Number.isInteger(value) || Math.abs(value * 100 - Math.round(value * 100)) < 1e-6
    ? (Number.isInteger(value) ? 0 : 2)
    : 2;
  return value.toLocaleString('ru-RU', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: 2,
  });
}

function buildPositionPickerForecast(bidRub: number, clicksPerDay: number) {
  const spendPerDay = bidRub * clicksPerDay;
  const clicksWeekLow = Math.round(clicksPerDay * 6);
  const clicksWeekHigh = Math.round(clicksPerDay * 8);
  const spendWeekLow = Math.round(spendPerDay * 6);
  const spendWeekHigh = Math.round(spendPerDay * 8);
  const ordersPerDay = Math.max(1, Math.round(clicksPerDay * 0.06));
  const ordersWeekLow = Math.round(ordersPerDay * 6);
  const ordersWeekHigh = Math.round(ordersPerDay * 8);
  return {
    bidRub,
    clicksPerDay,
    clicksWeekLow,
    clicksWeekHigh,
    spendPerDay,
    spendWeekLow,
    spendWeekHigh,
    ordersPerDay,
    ordersWeekLow,
    ordersWeekHigh,
  };
}

export function BidHistogramButton({
  onClick,
  isActive = false,
}: {
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  isActive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 ${
        isActive ? 'bg-gray-100' : ''
      }`}
      aria-label="Выбор позиций в поиске"
      aria-expanded={isActive}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
        <rect x="1" y="8" width="3" height="7" rx="0.5" fill="currentColor" opacity="0.35" />
        <rect x="6.5" y="5" width="3" height="10" rx="0.5" fill="currentColor" opacity="0.6" />
        <rect x="12" y="2" width="3" height="13" rx="0.5" fill="currentColor" />
      </svg>
    </button>
  );
}

export function SearchBidPositionPicker({
  anchorRef,
  popoverRef,
  selectedPosition,
  onSelectPosition,
  onClose,
  forecastBidRub,
  forecastClicksPerDay,
}: {
  anchorRef: React.RefObject<HTMLElement | null>;
  popoverRef: React.RefObject<HTMLDivElement | null>;
  selectedPosition: BidChasingRange;
  onSelectPosition: (position: BidChasingRange) => void;
  onClose: () => void;
  /** Ставка для блока прогноза сверху; по умолчанию — ставка выбранной позиции */
  forecastBidRub?: number;
  /** Явный прогноз кликов/день (например из баннера рекомендации) */
  forecastClicksPerDay?: number;
}) {
  const pick = (position: BidChasingRange) => {
    onSelectPosition(position);
    onClose();
  };

  const selectedTier =
    BID_CHASING_POSITION_OPTIONS.find((tier) => tier.id === selectedPosition) ??
    BID_CHASING_POSITION_OPTIONS[0]!;

  const forecast = useMemo(() => {
    const bid = forecastBidRub ?? selectedTier.demoBidRub;
    const clicksPerDay =
      forecastClicksPerDay != null && forecastClicksPerDay > 0
        ? Math.round(forecastClicksPerDay)
        : Math.max(
            80,
            // Демо-масштаб как на макете «~350 кликов при ~20 ₽»
            Math.round((selectedTier.demoClicksPerDay * 20) / Math.max(bid, 1) / 6),
          );
    return buildPositionPickerForecast(bid, clicksPerDay);
  }, [forecastBidRub, forecastClicksPerDay, selectedTier]);

  const [panelStyle, setPanelStyle] = useState<React.CSSProperties>({
    position: 'fixed',
    visibility: 'hidden',
  });

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;

    const updatePosition = () => {
      const rect = anchor.getBoundingClientRect();
      const width = Math.min(448, window.innerWidth - 16);
      const gap = 8;
      const viewportPad = 8;

      const spaceBelow = window.innerHeight - rect.bottom - gap - viewportPad;
      const spaceAbove = rect.top - gap - viewportPad;
      const placeBelow = spaceBelow >= spaceAbove;

      // Не перекрываем иконку: панель только строго под или над якорем + max-height со скроллом
      const maxHeight = Math.max(240, placeBelow ? spaceBelow : spaceAbove);
      const panel = popoverRef.current;
      const naturalHeight = panel?.scrollHeight ?? 420;
      const height = Math.min(naturalHeight, maxHeight);

      let top = placeBelow ? rect.bottom + gap : rect.top - gap - height;
      top = Math.max(viewportPad, Math.min(top, window.innerHeight - height - viewportPad));

      // Если после клампа всё ещё пересекаемся с якорем по вертикали — уводим влево от иконки
      const overlapsAnchorVertically =
        top < rect.bottom && top + height > rect.top;
      let left = rect.right - width;
      if (overlapsAnchorVertically) {
        left = rect.left - width - gap;
        if (left < viewportPad) {
          left = Math.min(rect.right + gap, window.innerWidth - width - viewportPad);
        }
      }
      left = Math.max(viewportPad, Math.min(left, window.innerWidth - width - viewportPad));

      setPanelStyle({
        position: 'fixed',
        top,
        left,
        width,
        maxHeight,
        overflowY: 'auto',
        zIndex: 200,
        visibility: 'visible',
      });
    };

    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [anchorRef, popoverRef]);

  return createPortal(
    <div
      ref={popoverRef}
      style={panelStyle}
      className="rounded-2xl border border-gray-100 bg-white p-4 shadow-xl"
      role="dialog"
      aria-label="Выбор позиций в поиске"
    >
      <div className="rounded-2xl bg-[#F5F6F8] p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold leading-snug text-gray-950">
                Прогноз по ставке {formatForecastBidRub(forecast.bidRub)} ₽
              </h3>
              <span className="group/forecast-tip relative inline-flex">
                <HelpCircle className="h-4 w-4 shrink-0 text-gray-400" aria-hidden />
                <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 hidden w-56 -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2 text-left text-xs font-normal leading-snug text-white shadow-lg group-hover/forecast-tip:block">
                  Ориентир по кликам, расходу и заказам при текущей ставке. Не гарантия результата.
                </span>
              </span>
            </div>
            <p className="mt-1 text-xs leading-4 text-gray-500">
              Не учитываем остаток бюджета и лимит
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white hover:text-gray-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-white px-3 py-2.5">
            <p className="mb-1 text-xs text-gray-500">Клики</p>
            <p className="mb-0 text-sm font-semibold tabular-nums text-gray-950">
              ~ {formatForecastInt(forecast.clicksPerDay)} в день
            </p>
            <p className="mb-0 mt-0.5 text-xs tabular-nums text-gray-500">
              {formatForecastInt(forecast.clicksWeekLow)} –{' '}
              {formatForecastInt(forecast.clicksWeekHigh)} в неделю
            </p>
          </div>
          <div className="rounded-xl bg-white px-3 py-2.5">
            <p className="mb-1 text-xs text-gray-500">Расход</p>
            <p className="mb-0 text-sm font-semibold tabular-nums text-gray-950">
              ~ {formatForecastInt(forecast.spendPerDay)} ₽ в день
            </p>
            <p className="mb-0 mt-0.5 text-xs tabular-nums text-gray-500">
              {formatForecastInt(forecast.spendWeekLow)} –{' '}
              {formatForecastInt(forecast.spendWeekHigh)} ₽ в неделю
            </p>
          </div>
          <div className="col-span-2 rounded-xl bg-white px-3 py-2.5">
            <p className="mb-1 text-xs text-gray-500">Заказы</p>
            <p className="mb-0 text-sm font-semibold tabular-nums text-gray-950">
              ~ {formatForecastInt(forecast.ordersPerDay)} в день
            </p>
            <p className="mb-0 mt-0.5 text-xs tabular-nums text-gray-500">
              {formatForecastInt(forecast.ordersWeekLow)}–
              {formatForecastInt(forecast.ordersWeekHigh)} в неделю
            </p>
            <p className="mb-0 mt-2 text-[11px] leading-4 text-gray-500">
              Учитываем конверсию в заказ за последние 7 дней
            </p>
          </div>
        </div>
      </div>

      <h3 className="mt-4 text-base font-bold leading-snug text-gray-900">
        Выберите позиции, которые хотите занимать в поиске
      </h3>
      <p className="mt-2 text-xs leading-relaxed text-gray-500">
        Чтобы удерживать их, установите рекомендованную ставку. Не во всех кластерах можем поставить
        вашу карточку именно в эти позиции — но в большинстве.
      </p>
      <div className="mt-4 flex flex-col gap-2">
        {BID_CHASING_POSITION_OPTIONS.map((tier) => {
          const selected = selectedPosition === tier.id;
          const bidLabel = formatRecommendedBidRub(tier.demoBidRub);
          return (
            <div
              key={tier.id}
              className={`flex items-stretch gap-2 rounded-xl border border-gray-100 border-l-4 ${tier.accentClass} ${
                selected ? tier.selectedBgClass : 'bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => pick(tier.id)}
                className="min-w-0 flex-1 rounded-l-lg px-3 py-3 text-left transition-colors hover:bg-gray-50/80"
              >
                <span className="block text-sm font-semibold text-gray-900">{tier.label}</span>
                <span className="mt-1 block text-xs text-gray-500">
                  Рекомендуемая ставка: {bidLabel} ₽
                </span>
                <span className="mt-0.5 block text-xs text-gray-500">
                  Клики: ~ {formatApproxClicksPerDay(tier.demoClicksPerDay)} в день
                </span>
                <span className="mt-0.5 block text-xs text-gray-500">
                  Примерный дневной бюджет: ~{' '}
                  {formatApproxDailyBudgetRub(tier.demoBidRub, tier.demoClicksPerDay)} ₽
                </span>
              </button>
              <div className="flex shrink-0 items-center pr-2">
                <button
                  type="button"
                  onClick={() => pick(tier.id)}
                  className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium tabular-nums text-gray-900 transition-colors hover:bg-gray-200"
                >
                  {bidLabel} ₽
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>,
    document.body,
  );
}
