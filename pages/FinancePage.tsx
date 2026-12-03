import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUp,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Coins,
  CreditCard,
  Download,
  FileIcon,
  Gift,
  HelpCircle,
  InfoCircleFill,
  Landmark,
  Menu,
  Monitor,
  Plus,
  Search,
  Smartphone,
  User,
  Wallet,
  X,
} from '../components/Icons';
import { UnifiedAccountInstructionModal } from '../components/UnifiedAccountInstructionModal';
import { FinanceBalanceModalVariant } from '../components/FinanceBalanceModalVariants';
import {
  FinanceBalanceChargeRow,
  formatPostponedPaymentsLabel,
} from '../components/FinanceBalanceStory';
import {
  BalanceDarkLabel,
  FinanceMoneyIconRows,
  financeUnifiedHasOwnHeader,
  readFinanceUnifiedVariant,
} from '../components/FinanceBalanceLabel';
import { FinanceFloatingTip } from '../components/FinanceFloatingTip';
import { useDismissibleHoverTooltip, useFeatureVideoGuide } from '../components/FeatureVideoGuide';
import { PROMOTION_ACCOUNT_BALANCE_BY_PROFILE } from '../components/AppHeader';
import { isSpecialContractorProfile, useProfile } from '../components/ProfileContext';
import {
  FinanceLocaleSwitcher,
  useFinanceLocale,
} from '../components/FinanceLocaleContext';
import {
  formatFinanceDay as formatFinanceDayLocale,
  formatFinanceDayHeading as formatFinanceDayHeadingLocale,
  formatFinanceInputDate as formatFinanceInputDateLocale,
  formatFinanceMoney,
  formatFinanceNumber,
  formatFinanceTableDate,
  getFinanceCurrencySymbol,
  localizeCampaignType,
  localizeDemoCampaignName,
  financeWeekdayLabels,
  getFinanceLocaleId,
  parseStoredFinanceDate,
  tFinance,
} from '../components/financeI18n';
import {
  ACTIVE_CONTRACTS,
  CONTRACT_BY_SOURCE,
  ContractKindTile,
  FinanceContractsPanel,
  contractFullName,
  contractShortName,
  contractsTotals,
  type MediaBilling,
} from '../components/FinanceContracts';
import { usePromoBonusDemo } from '../components/PromoBonusDemoContext';
import {
  FINANCE_BALANCE_CURRENT_CASES,
  FINANCE_BALANCE_CURRENT_DAYS,
  FINANCE_BALANCE_DEMO_CASES,
  FINANCE_BALANCE_SIM_SCENARIOS,
  FINANCE_BALANCE_SIM_WEEKS,
  FINANCE_BALANCE_WEEK_DAYS,
  FINANCE_BALANCE_SIM_EVENT,
  buildFinanceBalanceSimView,
  financeBalanceDuePostponedCharges,
  financeBalancePayoutDates,
  financeBalanceWeekChargeDate,
  financeBalanceWeekDate,
  financeBalanceWeekRangeLabel,
  readFinanceBalanceCurrentCase,
  readFinanceBalanceCurrentDay,
  readFinanceBalanceSimDay,
  readFinanceBalanceSimScenario,
  readFinanceBalanceSimAdjust,
  readFinanceBalanceSimPostpone,
  writeFinanceBalanceSimAdjust,
  writeFinanceBalanceSimPostpone,
  FINANCE_BALANCE_SIM_STEP_RUB,
  type FinanceBalanceSimAdjust,
  readFinanceBalanceSimWeek,
  writeFinanceBalanceSimDay,
  writeFinanceBalanceSimScenario,
  writeFinanceBalanceSimWeek,
  readFinanceBalanceDemoCase,
  writeFinanceBalanceCurrentCase,
  writeFinanceBalanceCurrentDay,
  writeFinanceBalanceAmountRub,
  writeFinanceBalanceDemoCase,
  type FinanceBalanceCurrentCaseId,
  type FinanceBalanceCurrentDayId,
  type FinanceBalanceDemoCaseId,
  type FinanceBalanceSchemeLayoutId,
  type FinanceBalanceSimScenarioId,
  type FinanceBalanceSimWeekId,
} from '../utils/financeBalanceDemo';
import {
  openFinanceTopUp,
} from '../utils/financeTopUpSheet';

const UNIFIED_ACCOUNT_VIDEO_SRC = '/videos/help-instruction-demo.mp4';

const FINANCE_TITLE_GUIDE = {
  title: 'Как работает счёт и баланс продвижения',
  duration: '4:12',
  src: UNIFIED_ACCOUNT_VIDEO_SRC,
} as const;

/** RITM RtChipsAction · Grayscale / MD — Figma Финансы 22:14820 */
const RITM_CHIPS_ACTION_CLASS =
  'inline-flex h-9 w-max items-center justify-between gap-1.5 whitespace-nowrap rounded-[10px] border-0 bg-[#F0F0F2] px-2.5 text-sm font-medium tracking-[0.3px] text-gray-900 transition-colors hover:bg-[#E8E8EC]';
const RITM_CHIPS_ACTION_SM_CLASS =
  'inline-flex h-7 w-max items-center justify-between gap-1 whitespace-nowrap rounded-lg border-0 bg-[#F0F0F2] px-2.5 text-xs font-medium text-gray-900';
const RITM_CHIPS_ACTION_OPEN_CLASS = 'bg-[#E8E8EC]';
const RITM_CHIPS_ACTION_SM_OPEN_CLASS = 'bg-[#EFEFF2]';
const RITM_CHIPS_CHEVRON_CLASS = 'h-4 w-4 shrink-0 text-gray-900 transition-transform duration-200';
const RITM_CHIPS_CHEVRON_SM_CLASS = 'h-3.5 w-3.5 shrink-0 text-gray-900 transition-transform duration-200';
function ritmChipsActionClass(size: 'md' | 'sm' = 'md') {
  return size === 'sm' ? RITM_CHIPS_ACTION_SM_CLASS : RITM_CHIPS_ACTION_CLASS;
}
function ritmChipsActionOpenClass(size: 'md' | 'sm' = 'md') {
  return size === 'sm' ? RITM_CHIPS_ACTION_SM_OPEN_CLASS : RITM_CHIPS_ACTION_OPEN_CLASS;
}
function ritmChipsChevronClass(size: 'md' | 'sm' = 'md') {
  return size === 'sm' ? RITM_CHIPS_CHEVRON_SM_CLASS : RITM_CHIPS_CHEVRON_CLASS;
}
/** RITM Form-Field / Normal / MD — Figma Финансы 22:14820 */
const RITM_SEARCH_FIELD_CLASS =
  'h-9 w-full rounded-[10px] border border-transparent bg-[#F6F6F8] py-1 pl-10 pr-3 text-sm font-medium tracking-[0.3px] text-gray-900 outline-none transition-colors placeholder:text-gray-900/40 hover:bg-[#EEEEF1] focus:border-transparent focus:bg-[#EEEEF1] focus:ring-0';
/** RITM RtButton · cloudy / base / sm */
const RITM_BUTTON_CLOUDY_CLASS =
  'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-[#F6F6F8] px-3 text-sm font-medium text-gray-900 transition-colors hover:bg-[#EEEEF1]';
const RITM_DROPDOWN_MENU_CLASS =
  'fixed z-[200] w-max overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-xl';

function RitmIconSearch({ className = '' }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M14.3333 14.3333L11.3333 11.3333M12.6667 7.33333C12.6667 10.2789 10.2789 12.6667 7.33333 12.6667C4.38781 12.6667 2 10.2789 2 7.33333C2 4.38781 4.38781 2 7.33333 2C10.2789 2 12.6667 4.38781 12.6667 7.33333Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RitmIconCalendar({ className = '' }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M11.3333 1.33333V4M4.66667 1.33333V4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M2 6.66667H14M2.15615 10.9879L1.86595 6.05461C1.7966 4.87565 1.76193 4.28616 1.96993 3.83276C2.15274 3.43426 2.46144 3.10687 2.84852 2.90097C3.28893 2.66667 3.87943 2.66667 5.06043 2.66667H10.9396C12.1206 2.66667 12.7111 2.66667 13.1515 2.90097C13.5386 3.10687 13.8473 3.43426 14.0301 3.83276C14.2381 4.28616 14.2034 4.87565 14.134 6.05461L13.8438 10.9879C13.7815 12.0481 13.7503 12.5782 13.524 12.9805C13.3248 13.3347 13.0225 13.6197 12.6573 13.7978C12.2424 14 11.7114 14 10.6494 14H5.35063C4.2886 14 3.75759 14 3.34271 13.7978C2.97749 13.6197 2.67516 13.3347 2.47597 12.9805C2.2497 12.5782 2.21851 12.0481 2.15615 10.9879Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** RITM TypographyIcon-funnel — empty period state */
function RitmIconFunnel({ className = '' }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M2.66669 3.33333H13.3334L9.00002 8.33333V12.6667L7.00002 13.6667V8.33333L2.66669 3.33333Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FinancePeriodEmptyState({ onReset }: { onReset: () => void }) {
  const { t } = useFinanceLocale();
  return (
    <div className="flex min-h-[280px] w-full flex-col items-center justify-center px-3 py-12">
      <div className="flex flex-col items-center gap-3 pb-3">
        <div
          className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#F0F0F2] text-[#63616C]"
          aria-hidden
        >
          <RitmIconFunnel className="h-4 w-4" />
        </div>
        <div className="flex flex-col items-center text-center">
          <p className="mb-0 text-sm font-medium tracking-[0.3px] text-gray-900">{t('emptyPeriodTitle')}</p>
          <p className="mb-0 text-sm font-medium tracking-[0.3px] text-black/65">{t('emptyPeriodHint')}</p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-7 items-center justify-center rounded-[6px] bg-[#F0F0F2] px-2.5 py-1 text-sm font-medium tracking-[0.3px] text-gray-900 transition-colors hover:bg-[#E8E8EC]"
        >
          {t('resetPeriod')}
        </button>
      </div>
    </div>
  );
}

function RitmIconChevronDown({ className = '' }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M3.33333 6L7.88686 10.5535C7.92646 10.5931 7.94627 10.613 7.9691 10.6204C7.98918 10.6269 8.01082 10.6269 8.0309 10.6204C8.05373 10.613 8.07354 10.5931 8.11314 10.5535L12.6667 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

type FinanceDropdownOption = {
  value: string;
  label: string;
  dividerBefore?: boolean;
  infoTooltip?: string;
};

/** RITM select · single: круг 20px, выбранный — фиолетовый + белая точка */
function RitmRadioMark({ selected }: { selected: boolean }) {
  return (
    <span
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
        selected
          ? 'border-[#9C45FD] bg-[#9C45FD]'
          : 'border-[#F0F0F2] bg-transparent group-hover:border-[#9C45FD]'
      }`}
      aria-hidden
    >
      {selected ? <span className="block h-2.5 w-2.5 rounded-full bg-white" /> : null}
    </span>
  );
}

/** RITM RtCheckbox · квадрат ~20px + галочка (мультиселект) */
function RitmCheckboxMark({
  selected,
  indeterminate = false,
}: {
  selected: boolean;
  indeterminate?: boolean;
}) {
  const on = selected || indeterminate;
  return (
    <span
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-2 transition-colors ${
        on
          ? 'border-[#9C45FD] bg-[#9C45FD] text-white'
          : 'border-[#F0F0F2] bg-transparent group-hover:border-[#9C45FD]'
      }`}
      aria-hidden
    >
      {indeterminate ? (
        <span className="block h-0.5 w-2.5 rounded-full bg-white" />
      ) : selected ? (
        <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden>
          <path
            d="M2.5 6.2 4.8 8.5 9.5 3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
    </span>
  );
}

const RITM_SELECT_OPTION_CLASS =
  'group flex min-h-9 w-full items-center gap-3 rounded-[10px] px-2 py-1.5 text-left text-sm font-medium tracking-[0.3px] text-gray-900 transition-colors hover:bg-[#F6F6F8]';
const RITM_SELECT_MENU_PANEL_CLASS =
  '!flex !max-h-[min(320px,calc(100vh-24px))] !flex-col !overflow-hidden !rounded-[16px] !border-[#F0F0F2] !p-0 !shadow-[0_8px_24px_rgba(0,0,0,0.12)]';
const RITM_SELECT_MENU_MIN_WIDTH = 281;
const RITM_SELECT_CLEAR_BTN_CLASS =
  'inline-flex shrink-0 items-center justify-center rounded-full bg-white text-black transition-opacity hover:bg-white/90';

function FinanceDropdown({
  value,
  onChange,
  options,
  className = '',
  menuClassName = '',
  chip = false,
  size = 'md',
  presentation = 'menu',
  sheetContainer = null,
  clearValue,
  removable = true,
  'aria-label': ariaLabel,
}: {
  value: string;
  onChange?: (value: string) => void;
  options: FinanceDropdownOption[];
  className?: string;
  menuClassName?: string;
  chip?: boolean;
  size?: 'md' | 'sm';
  presentation?: 'menu' | 'sheet';
  sheetContainer?: HTMLElement | null;
  /** Если задано и value !== clearValue — чип со сбросом (чёрный крестик) */
  clearValue?: string;
  /** false — как isRemovable={false}: всегда chevron, без крестика */
  removable?: boolean;
  'aria-label'?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const selected = options.find((opt) => opt.value === value) ?? options[0];
  const useSheet = presentation === 'sheet';
  const isFiltered = removable && clearValue != null && value !== clearValue;

  useLayoutEffect(() => {
    if (useSheet || !open || !rootRef.current) {
      setMenuPos(null);
      return;
    }
    const update = () => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      setMenuPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, useSheet]);

  useEffect(() => {
    if (!open || useSheet) return;
    const onDoc = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, useSheet]);

  const pick = (next: string) => {
    onChange?.(next);
    setOpen(false);
  };

  const triggerClass = isFiltered
    ? `inline-flex w-max items-center justify-between gap-1 whitespace-nowrap border-0 bg-black text-white transition-colors hover:bg-[#1A1A1A] ${
        size === 'sm'
          ? 'h-7 rounded-[10px] py-0 pl-2.5 pr-1 text-xs font-medium'
          : 'h-9 rounded-[10px] py-0 pl-3 pr-1.5 text-sm font-medium'
      }`
    : `${
        chip
          ? size === 'sm'
            ? 'inline-flex h-7 w-max items-center justify-between gap-1 whitespace-nowrap rounded-full bg-[#F6F6F8] px-2.5 text-xs font-medium text-gray-800'
            : 'inline-flex h-9 w-max items-center justify-between gap-1.5 whitespace-nowrap rounded-full bg-white px-3 text-sm font-medium text-gray-800 transition-colors hover:bg-[#F7F7F8]'
          : ritmChipsActionClass(size)
      } ${open ? ritmChipsActionOpenClass(size) : ''}`;

  return (
    <div className={`relative ${className}`} ref={rootRef}>
      <div className={triggerClass}>
        <button
          type="button"
          aria-label={ariaLabel}
          aria-haspopup={useSheet ? 'dialog' : 'listbox'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex min-w-0 items-center gap-1 text-left ${
            isFiltered ? 'pr-1' : 'w-full justify-between'
          }`}
        >
          <span className="truncate">{selected?.label}</span>
          {!isFiltered ? (
            <RitmIconChevronDown
              className={`${ritmChipsChevronClass(size)} ${open ? 'rotate-180' : ''}`}
            />
          ) : null}
        </button>
        {isFiltered ? (
          <button
            type="button"
            aria-label="Сбросить"
            onClick={() => {
              onChange?.(clearValue);
              setOpen(false);
            }}
            className={`${RITM_SELECT_CLEAR_BTN_CLASS} ${size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'}`}
          >
            <X className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'} aria-hidden />
          </button>
        ) : null}
      </div>

      {useSheet ? (
        <MobileSheet
          open={open}
          onClose={() => setOpen(false)}
          title={ariaLabel ?? 'Выбор'}
          container={sheetContainer}
        >
          <div className="overflow-hidden rounded-2xl bg-white" role="listbox" aria-label={ariaLabel}>
            {options.map((opt, index) => {
              const isSelected = opt.value === value;
              return (
                <React.Fragment key={opt.value}>
                  {opt.dividerBefore ? (
                    <div className="border-t border-gray-100" role="separator" />
                  ) : null}
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => pick(opt.value)}
                    className={`group flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] font-medium tracking-[0.3px] text-gray-900 transition-colors active:bg-[#F2F2F7] ${
                      index > 0 && !opt.dividerBefore ? 'border-t border-gray-100' : ''
                    }`}
                  >
                    <RitmRadioMark selected={isSelected} />
                    <span className="min-w-0 flex-1">{opt.label}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </MobileSheet>
      ) : open && menuPos
        ? createPortal(
            <div
              ref={menuRef}
              style={{
                top: menuPos.top,
                left: menuPos.left,
                minWidth: Math.max(menuPos.width, RITM_SELECT_MENU_MIN_WIDTH),
              }}
              className={`${RITM_DROPDOWN_MENU_CLASS} ${RITM_SELECT_MENU_PANEL_CLASS} ${menuClassName}`}
              role="listbox"
              aria-label={ariaLabel}
            >
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
                {options.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <React.Fragment key={opt.value}>
                      {opt.dividerBefore ? (
                        <div className="my-1 border-t border-[#F0F0F2]" role="separator" />
                      ) : null}
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => pick(opt.value)}
                        className={RITM_SELECT_OPTION_CLASS}
                      >
                        <RitmRadioMark selected={isSelected} />
                        <span className="min-w-0 flex-1 whitespace-nowrap">{opt.label}</span>
                        {opt.infoTooltip ? (
                          <span className="tooltip shrink-0">
                            <span
                              className="inline-flex text-gray-400"
                              aria-label={opt.infoTooltip}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <InfoCircleFill className="h-4 w-4" aria-hidden />
                            </span>
                            <span className="tooltip-text !bottom-auto !left-auto !right-0 !top-full !mt-1.5 !w-[14rem] !max-w-[14rem] !translate-x-0 !whitespace-normal !py-2 !px-2.5 !text-left text-xs !font-normal !leading-snug">
                              {opt.infoTooltip}
                            </span>
                          </span>
                        ) : null}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

export type FinanceMultiQuickGroup = {
  label: string;
  items: { id: string; label: string; values: string[] }[];
};

/** Мультивыбор: пустой values = «все»; выбранные — чип «A + B» с крестиком */
function FinanceMultiDropdown({
  values,
  onChange,
  options,
  placeholder,
  className = '',
  size = 'md',
  presentation = 'menu',
  sheetContainer = null,
  searchable,
  quickGroups,
  'aria-label': ariaLabel,
}: {
  values: string[];
  onChange: (next: string[]) => void;
  options: FinanceDropdownOption[];
  placeholder: string;
  className?: string;
  size?: 'md' | 'sm';
  presentation?: 'menu' | 'sheet';
  sheetContainer?: HTMLElement | null;
  /** Поиск в списке; по умолчанию включается от 8 опций */
  searchable?: boolean;
  /** Быстрый выбор группы опций чипом (например, все контракты типа КН) */
  quickGroups?: FinanceMultiQuickGroup[];
  'aria-label'?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const useSheet = presentation === 'sheet';
  const showSearch = searchable ?? options.length >= 8;
  const isFiltered = values.length > 0;
  const selectedLabels = options.filter((opt) => values.includes(opt.value)).map((opt) => opt.label);
  const q = query.trim().toLowerCase();
  const visibleOptions =
    showSearch && q
      ? options.filter(
          (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q),
        )
      : options;

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open || !showSearch || useSheet) return;
    const id = window.setTimeout(() => searchRef.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [open, showSearch, useSheet]);

  useLayoutEffect(() => {
    if (useSheet || !open || !rootRef.current) {
      setMenuPos(null);
      return;
    }
    const update = () => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      setMenuPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, useSheet]);

  useEffect(() => {
    if (!open || useSheet) return;
    const onDoc = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, useSheet]);

  const toggle = (value: string) => {
    onChange(
      values.includes(value) ? values.filter((item) => item !== value) : [...values, value],
    );
  };

  const clear = () => {
    onChange([]);
    setOpen(false);
  };

  const triggerClass = isFiltered
    ? `inline-flex w-max items-center justify-between gap-1 whitespace-nowrap border-0 bg-black text-white transition-colors hover:bg-[#1A1A1A] ${
        size === 'sm'
          ? 'h-7 rounded-[10px] py-0 pl-2.5 pr-1 text-xs font-medium'
          : 'h-9 rounded-[10px] py-0 pl-3 pr-1.5 text-sm font-medium tracking-[0.3px]'
      }`
    : `${ritmChipsActionClass(size)} ${open ? ritmChipsActionOpenClass(size) : ''}`;

  const optionsList = (sheet: boolean) =>
    visibleOptions.length === 0 ? (
      <p className={`mb-0 text-sm text-gray-400 ${sheet ? 'px-4 py-6 text-center' : 'px-3 py-4 text-center'}`}>
        Ничего не нашли
      </p>
    ) : (
      visibleOptions.map((opt, index) => {
        const isSelected = values.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            role="option"
            aria-selected={isSelected}
            aria-checked={isSelected}
            onClick={() => toggle(opt.value)}
            className={
              sheet
                ? `group flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] font-medium tracking-[0.3px] text-gray-900 transition-colors active:bg-[#F2F2F7] ${
                    index > 0 ? 'border-t border-gray-100' : ''
                  }`
                : RITM_SELECT_OPTION_CLASS
            }
          >
            <RitmCheckboxMark selected={isSelected} />
            <span className="min-w-0 flex-1 whitespace-normal leading-snug">{opt.label}</span>
          </button>
        );
      })
    );

  const searchField = showSearch ? (
    <div className={`shrink-0 ${useSheet ? 'mb-3' : 'border-b border-gray-100 p-2'}`}>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          aria-hidden
        />
        <input
          ref={useSheet ? undefined : searchRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          placeholder="Поиск"
          aria-label="Поиск"
          className={`h-9 w-full border border-transparent bg-[#F6F6F8] py-1.5 pl-9 pr-8 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-black focus:bg-white [&::-webkit-search-cancel-button]:hidden ${
            useSheet ? 'rounded-xl' : 'rounded-lg'
          }`}
        />
        {query ? (
          <button
            type="button"
            aria-label="Очистить поиск"
            onClick={() => setQuery('')}
            className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-gray-400 text-white"
          >
            <X className="h-3 w-3" />
          </button>
        ) : null}
      </div>
    </div>
  ) : null;

  const visibleGroups = (quickGroups ?? [])
    .map((group) => ({ ...group, items: group.items.filter((item) => item.values.length > 0) }))
    .filter((group) => group.items.length > 0);

  const quickGroupsBlock =
    visibleGroups.length > 0 ? (
      <div className={`shrink-0 space-y-2 ${useSheet ? 'mb-3' : 'border-b border-gray-100 px-3 py-2.5'}`}>
        {visibleGroups.map((group, index) => (
          <div key={group.label || `group-${index}`}>
            {group.label ? (
              <p className="mb-1 text-xs font-medium text-gray-500">{group.label}</p>
            ) : null}
            <div
              className="inline-flex h-8 w-full items-center gap-0.5 rounded-lg bg-[#F2F2F7] p-0.5"
              role="tablist"
              aria-label={group.label || ariaLabel}
            >
              {(() => {
                const siblingValues = group.items.flatMap((g) => g.values);
                const siblingSet = new Set(siblingValues);
                const selectedItem = group.items.find(
                  (item) =>
                    item.values.length > 0 && item.values.every((v) => values.includes(v)),
                );
                const allActive = !selectedItem;
                const pickAll = () => {
                  onChange(values.filter((v) => !siblingSet.has(v)));
                };
                const pickItem = (item: (typeof group.items)[number]) => {
                  const withoutSiblings = values.filter((v) => !siblingSet.has(v));
                  onChange([...withoutSiblings, ...item.values]);
                };
                return (
                  <>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={allActive}
                      onClick={(e) => {
                        e.stopPropagation();
                        pickAll();
                      }}
                      className={`h-7 min-w-0 flex-1 truncate rounded-md px-2 text-xs font-medium transition-colors ${
                        allActive
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      Все
                    </button>
                    {group.items.map((item) => {
                      const active = selectedItem?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={(e) => {
                            e.stopPropagation();
                            pickItem(item);
                          }}
                          className={`h-7 min-w-0 flex-1 truncate rounded-md px-2 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-white text-gray-900 shadow-sm'
                              : 'text-gray-500 hover:text-gray-800'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </>
                );
              })()}
            </div>
          </div>
        ))}
      </div>
    ) : null;

  return (
    <div className={`relative ${className}`} ref={rootRef}>
      <div className={triggerClass}>
        <button
          type="button"
          aria-label={ariaLabel}
          aria-haspopup={useSheet ? 'dialog' : 'listbox'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex min-w-0 items-center gap-1 text-left ${
            isFiltered ? 'pr-1' : 'w-full justify-between'
          }`}
        >
          <span className="truncate">
            {isFiltered ? formatMultiChipLabel(selectedLabels, { onDark: true }) : placeholder}
          </span>
          {!isFiltered ? (
            <RitmIconChevronDown
              className={`${ritmChipsChevronClass(size)} ${open ? 'rotate-180' : ''}`}
            />
          ) : null}
        </button>
        {isFiltered ? (
          <button
            type="button"
            aria-label="Сбросить"
            onClick={clear}
            className={`${RITM_SELECT_CLEAR_BTN_CLASS} ${size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'}`}
          >
            <X className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'} aria-hidden />
          </button>
        ) : null}
      </div>

      {useSheet ? (
        <MobileSheet
          open={open}
          onClose={() => setOpen(false)}
          title={ariaLabel ?? placeholder}
          container={sheetContainer}
        >
          {searchField}
          {quickGroupsBlock}
          <div className="overflow-hidden rounded-2xl bg-white" role="listbox" aria-label={ariaLabel}>
            {optionsList(true)}
          </div>
        </MobileSheet>
      ) : open && menuPos
        ? createPortal(
            <div
              ref={menuRef}
              style={{
                top: menuPos.top,
                left: menuPos.left,
                minWidth: Math.max(menuPos.width, RITM_SELECT_MENU_MIN_WIDTH),
                maxWidth: 'min(420px, calc(100vw - 24px))',
              }}
              className={`${RITM_DROPDOWN_MENU_CLASS} ${RITM_SELECT_MENU_PANEL_CLASS} ${
                visibleGroups.length > 0 ? '!max-h-[min(460px,calc(100vh-24px))]' : ''
              }`}
              role="listbox"
              aria-label={ariaLabel}
              aria-multiselectable="true"
            >
              {searchField}
              {quickGroupsBlock}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
                {optionsList(false)}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function TopupStatusFilter({
  value,
  onChange,
  size = 'md',
  presentation = 'menu',
  sheetContainer = null,
  clearValue = 'all',
}: {
  value: 'all' | TopupStatus;
  onChange: (value: 'all' | TopupStatus) => void;
  size?: 'md' | 'sm';
  presentation?: 'menu' | 'sheet';
  sheetContainer?: HTMLElement | null;
  clearValue?: 'all' | TopupStatus;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const selectedLabel =
    value === 'all'
      ? 'Все статусы'
      : (TOPUP_STATUS_FILTER_OPTIONS.find((opt) => opt.value === value)?.label ?? 'Все статусы');
  const useSheet = presentation === 'sheet';
  const isFiltered = value !== clearValue;

  useLayoutEffect(() => {
    if (useSheet || !open || !rootRef.current) {
      setMenuPos(null);
      return;
    }
    const update = () => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      setMenuPos({ top: rect.bottom + 4, left: rect.left });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, useSheet]);

  useEffect(() => {
    if (!open || useSheet) return;
    const onDoc = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, useSheet]);

  const pick = (next: 'all' | TopupStatus) => {
    onChange(next);
    setOpen(false);
  };

  const triggerClass = isFiltered
    ? `inline-flex w-max items-center justify-between gap-1 whitespace-nowrap border-0 bg-black text-white transition-colors hover:bg-[#1A1A1A] ${
        size === 'sm'
          ? 'h-7 rounded-[10px] py-0 pl-2.5 pr-1 text-xs font-medium'
          : 'h-9 rounded-[10px] py-0 pl-3 pr-1.5 text-sm font-medium'
      }`
    : `${ritmChipsActionClass(size)} ${open ? ritmChipsActionOpenClass(size) : ''}`;

  return (
    <div className="relative w-max" ref={rootRef}>
      <div className={triggerClass}>
        <button
          type="button"
          aria-label="Статус пополнения"
          aria-haspopup={useSheet ? 'dialog' : 'listbox'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex min-w-0 items-center gap-1 text-left ${
            isFiltered ? 'pr-1' : 'w-full justify-between'
          }`}
        >
          <span className="truncate">{selectedLabel}</span>
          {!isFiltered ? (
            <ChevronDown
              className={`${ritmChipsChevronClass(size)} ${open ? 'rotate-180' : ''}`}
              aria-hidden
            />
          ) : null}
        </button>
        {isFiltered ? (
          <button
            type="button"
            aria-label="Сбросить"
            onClick={() => {
              onChange(clearValue);
              setOpen(false);
            }}
            className={`${RITM_SELECT_CLEAR_BTN_CLASS} ${size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'}`}
          >
            <X className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'} aria-hidden />
          </button>
        ) : null}
      </div>
      {useSheet ? (
        <MobileSheet
          open={open}
          onClose={() => setOpen(false)}
          title="Статус пополнения"
          container={sheetContainer}
        >
          <div className="overflow-hidden rounded-2xl bg-white" role="listbox" aria-label="Статус пополнения">
            {TOPUP_STATUS_FILTER_OPTIONS.map((opt, index) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => pick(opt.value)}
                  className={`group flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] font-medium tracking-[0.3px] text-gray-900 transition-colors active:bg-[#F2F2F7] ${
                    index > 0 ? 'border-t border-gray-100' : ''
                  }`}
                >
                  <RitmRadioMark selected={isSelected} />
                  <span className="min-w-0 flex-1">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </MobileSheet>
      ) : open && menuPos
        ? createPortal(
            <div
              ref={menuRef}
              style={{ top: menuPos.top, left: menuPos.left, minWidth: RITM_SELECT_MENU_MIN_WIDTH }}
              className={`${RITM_DROPDOWN_MENU_CLASS} ${RITM_SELECT_MENU_PANEL_CLASS}`}
              role="listbox"
              aria-label="Статус пополнения"
            >
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
                {TOPUP_STATUS_FILTER_OPTIONS.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => pick(opt.value)}
                      className={RITM_SELECT_OPTION_CLASS}
                    >
                      <RitmRadioMark selected={isSelected} />
                      <span className="min-w-0 flex-1 whitespace-nowrap">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function FinanceTitleHelp({
  presentation = 'tooltip',
  sheetContainer = null,
}: {
  presentation?: 'tooltip' | 'sheet';
  sheetContainer?: HTMLElement | null;
}) {
  const { openGuide, modal: videoModal, isOpen: guideOpen } = useFeatureVideoGuide();
  const tip = useDismissibleHoverTooltip(guideOpen);
  const [sheetOpen, setSheetOpen] = useState(false);
  const firstGuide = FINANCE_TITLE_GUIDE;
  const useSheet = presentation === 'sheet';

  const openVideo = () => {
    if (useSheet) setSheetOpen(false);
    else tip.dismiss();
    openGuide({
      title: firstGuide.title,
      videoSrc: firstGuide.src,
      description: `Видеоинструкция · ${firstGuide.duration}`,
    });
  };

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={useSheet ? undefined : tip.onMouseEnter}
      onMouseLeave={useSheet ? undefined : tip.onMouseLeave}
    >
      {videoModal}
      <button
        type="button"
        onClick={useSheet ? () => setSheetOpen(true) : undefined}
        className="inline-flex cursor-help items-center justify-center text-[#9191A0] transition-colors hover:text-gray-600"
        aria-label="Информация и видеоинструкция по финансам"
        aria-expanded={useSheet ? sheetOpen : tip.show}
        aria-haspopup={useSheet ? 'dialog' : undefined}
      >
        <HelpCircle className="h-4 w-4" />
      </button>
      {useSheet ? (
        <MobileSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="История операций"
          container={sheetContainer}
        >
          <div className="rounded-2xl bg-white px-4 py-4">
            <p className="mb-0 text-[15px] leading-snug text-gray-900">
              Здесь счёт и баланс продвижения, промобонусы, история операций и возвраты. Видео поможет
              разобраться, как всё устроено.
            </p>
            <button
              type="button"
              onClick={openVideo}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F2F2F7] px-3 py-3 text-[15px] font-semibold text-gray-900 transition-colors active:bg-[#E8E8ED]"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-900 text-white">
                <svg viewBox="0 0 24 24" className="ml-px h-2.5 w-2.5" fill="currentColor" aria-hidden>
                  <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l10.5-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14Z" />
                </svg>
              </span>
              Как работает
            </button>
          </div>
        </MobileSheet>
      ) : tip.show ? (
        <div className="absolute left-0 top-full z-40 pt-1.5">
          <div className="w-[17rem] rounded-xl bg-gray-900 px-3 py-2.5 text-left text-xs font-normal leading-snug text-white shadow-lg">
            <p>
              Здесь счёт и баланс продвижения, промобонусы, история операций и возвраты. Видео поможет
              разобраться, как всё устроено.
            </p>
            <button
              type="button"
              onClick={openVideo}
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15"
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gray-400 text-black">
                <svg viewBox="0 0 24 24" className="ml-px h-2 w-2" fill="currentColor" aria-hidden>
                  <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l10.5-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14Z" />
                </svg>
              </span>
              Как работает
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FinanceMobileHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white">
      <div className="flex h-14 items-center justify-between gap-3 px-3">
        <button
          type="button"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F2F2F7] text-gray-900 transition-colors active:bg-[#E8E8ED]"
          aria-label="Открыть меню"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>

        <button
          type="button"
          className="inline-flex min-w-0 items-center gap-1.5 rounded-xl px-1.5 py-1.5 transition-colors active:bg-gray-50"
          aria-label="Раздел: продвижение"
          aria-haspopup="menu"
        >
          <span className="text-[17px] font-bold leading-none tracking-tight text-[#9A41FE]">wb</span>
          <span className="truncate text-[17px] font-bold leading-none tracking-tight text-gray-900">
            продвижение
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-gray-900" aria-hidden />
        </button>

        <button
          type="button"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F2F2F7] text-gray-900 transition-colors active:bg-[#E8E8ED]"
          aria-label="Профиль"
        >
          <User className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </header>
  );
}

function FinanceHistoryMoreMenu() {
  return (
    <button
      type="button"
      className="ml-auto inline-flex h-7 shrink-0 items-center justify-center gap-0 rounded-md px-1.5 py-1 text-sm font-medium tracking-[0.3px] text-gray-900 transition-colors hover:bg-black/[0.04]"
      aria-label="Скачать Excel"
    >
      <span className="px-1">Excel</span>
      <Download className="h-4 w-4 shrink-0" aria-hidden />
    </button>
  );
}

const fmtRub = (n: number) => formatFinanceNumber(n);

const BALANCE_DEMO_CASES = FINANCE_BALANCE_DEMO_CASES;
type BalanceDemoCaseId = FinanceBalanceDemoCaseId;

function balanceSchemeRow(balanceRub: number): BufferAccrualRow {
  const tuesdayRub = Math.round(balanceRub * 0.75);
  const thursdayRub = balanceRub - tuesdayRub;
  return {
    id: 'current-balance',
    periodLabel: '',
    periodStart: '',
    periodEnd: '',
    weekTotalRub: balanceRub,
    tuesdayRub,
    thursdayRub,
    weeksAvgLabel: `(${formatFinanceMoney(balanceRub)} + ${formatFinanceMoney(balanceRub)} + ${formatFinanceMoney(balanceRub)}) ÷ 3`,
    weekProfitRub: [balanceRub, balanceRub, balanceRub],
    inCampaignsRub: 0,
    spentOnPromoRub: 0,
    bufferLeftRub: balanceRub,
    grossWeekAccrualRub: balanceRub,
    netWeekAccrualRub: balanceRub,
  };
}

/** Резерв в кампаниях сначала «съедает» вторник, остаток — четверг */
function accrualAfterCampaignReserve(
  tuesdayRub: number,
  thursdayRub: number,
  inCampaignsRub: number,
): { tuesdayRub: number; thursdayRub: number; netRub: number } {
  const tuesdayNet = Math.max(0, tuesdayRub - inCampaignsRub);
  const reserveLeft = Math.max(0, inCampaignsRub - tuesdayRub);
  const thursdayNet = Math.max(0, thursdayRub - reserveLeft);
  return { tuesdayRub: tuesdayNet, thursdayRub: thursdayNet, netRub: tuesdayNet + thursdayNet };
}

/** Кейсы «Текущей» модалки: начисление 75% / 25%, резерв в кампаниях вычитается из начисленного */
function balanceCurrentCaseRow(
  balanceRub: number,
  caseId: FinanceBalanceCurrentCaseId,
  day: FinanceBalanceCurrentDayId,
): BufferAccrualRow {
  if (caseId === 'base') return balanceSchemeRow(balanceRub);

  const weekProfitRub: [number, number, number] =
    caseId === 'zero_week'
      ? [1_800, 1_200, 0]
      : caseId === 'tuesday_below_reserve'
        ? [12_000, 9_000, 9_000]
        : [1_200, 900, 900];
  const grossRub = weekProfitRub.includes(0)
    ? 0
    : Math.round((weekProfitRub[0] + weekProfitRub[1] + weekProfitRub[2]) / 3);
  const tuesdayScheduledRub = Math.round(grossRub * 0.75);
  const thursdayScheduledRub = grossRub - tuesdayScheduledRub;
  const inCampaignsRub =
    caseId === 'tuesday_below_reserve' ? 8_500 : caseId === 'reserve_covers' ? 1_500 : 0;
  const payout = accrualAfterCampaignReserve(
    tuesdayScheduledRub,
    thursdayScheduledRub,
    inCampaignsRub,
  );

  return {
    id: `current-${caseId}`,
    periodLabel: '',
    periodStart: '',
    periodEnd: '',
    weekTotalRub: grossRub,
    tuesdayRub: payout.tuesdayRub,
    thursdayRub: payout.thursdayRub,
    weeksAvgLabel: '',
    weekProfitRub,
    inCampaignsRub,
    spentOnPromoRub: 0,
    // «Доступно сейчас» = баланс на карточке, не сумма начисления за день
    bufferLeftRub: balanceRub,
    grossWeekAccrualRub: grossRub,
    netWeekAccrualRub: payout.netRub,
    todayDay: day,
    showWeeks: caseId === 'zero_week',
  };
}

type FinanceChannel = 'promotion' | 'media' | 'wibes';

const FINANCE_CHANNEL_OPTIONS = (): { id: FinanceChannel; label: string }[] => [
  { id: 'promotion', label: tFinance('promotion') },
  { id: 'media', label: tFinance('media') },
];

const FINANCE_CHANNEL_LABEL: Record<FinanceChannel, string> = {
  get promotion() { return tFinance('promotion'); },
  get media() { return tFinance('media'); },
  get wibes() { return tFinance('influence'); },
};

function formatMultiChipLabel(
  labels: string[],
  opts: { onDark?: boolean } = {},
): React.ReactNode {
  if (labels.length === 0) return null;
  const plusClass = opts.onDark ? 'font-medium text-white/55' : 'font-medium text-gray-400';
  return labels.map((label, index) => (
    <React.Fragment key={`${label}-${index}`}>
      {index > 0 ? <span className={plusClass}> + </span> : null}
      <span>{label}</span>
    </React.Fragment>
  ));
}

type ExpenseRow = {
  id?: string;
  campaignId: number;
  campaignName: string;
  campaignType: string;
  channel: FinanceChannel;
  debitDate: string;
  /** Время списания HH:MM — как в RITM-строке Figma */
  debitTime?: string;
  source: string;
  amountRub: number;
  documentNo: number | null;
  isCorrection?: boolean;
};

function formatExpenseChargeMoney(amount: number): string {
  return `−${formatFinanceMoney(Math.abs(amount))}`;
}

function copyPlainText(text: string) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.left = '-9999px';
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  document.body.removeChild(area);
  void navigator.clipboard?.writeText(text);
}

function ExpenseCampaignMeta({
  campaignId,
  channel,
  debitTime,
}: {
  campaignId: number;
  channel: FinanceChannel;
  debitTime?: string;
}) {
  return (
    <p className="mb-0 mt-0.5 flex flex-wrap items-center gap-x-[2px] text-[11.2px] leading-4 tracking-[0.2px] text-[#63616C]">
      <button
        type="button"
        onClick={() => copyPlainText(String(campaignId))}
        className="inline-flex items-center gap-[3px] tabular-nums text-[#63616C] transition-colors hover:text-gray-800"
        aria-label={`Скопировать ID кампании ${campaignId}`}
        title="Скопировать ID"
      >
        {campaignId}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-2.5 w-2.5 shrink-0"
          aria-hidden
        >
          <rect x="9" y="9" width="13" height="13" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      </button>
      <span aria-hidden>·</span>
      <span>{FINANCE_CHANNEL_LABEL[channel]}</span>
      {debitTime ? (
        <>
          <span aria-hidden>·</span>
          <span>{debitTime}</span>
        </>
      ) : null}
    </p>
  );
}

const EXPENSE_PAGE_SIZE = 10;

const FINANCE_TABLE_HEAD_ROW_CLASS = 'text-sm font-medium text-black';
/**
 * Липкая шапка: sticky только на th.
 * Отступ сверху — в padding самих th, иначе при «прилипании» шапка прыгает вверх.
 */
const FINANCE_TABLE_STICKY_HEAD_CLASS =
  '[&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:bg-white [&_th]:!pt-4 [&_th]:!pb-2.5 [&_th]:shadow-[inset_0_-1px_0_0_#E5E7EB]';
/** Белый блок таблицы: занимает оставшуюся высоту секции, скролл внутри; без pt — иначе sticky прыгает */
const FINANCE_TABLE_SCROLL_CLASS =
  'mt-3 min-h-0 flex-1 overflow-auto rounded-xl bg-white px-3 pb-4';

const FINANCE_TABLE_BODY_CLASS = [
  '[&>tr:not([data-month-heading])>td]:transition-colors',
  '[&>tr:not([data-month-heading]):hover>td]:bg-[#F3F5F8]',
  '[&>tr:not([data-month-heading]):hover>td:first-child]:rounded-l-xl',
  '[&>tr:not([data-month-heading]):hover>td:last-child]:rounded-r-xl',
].join(' ');

function CopyDocumentNo({ value }: { value: number | null }) {
  const [copied, setCopied] = useState(false);
  if (value == null) return <>В обработке</>;

  const copy = () => {
    const text = String(value);
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    document.body.removeChild(area);
    void navigator.clipboard?.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex min-h-7 items-center justify-center gap-0 rounded-[20px] px-1.5 py-1 text-sm font-medium tracking-[0.3px] text-gray-900 transition-colors hover:bg-black/[0.04]"
      aria-label={copied ? 'Скопировано' : `Скопировать номер документа ${value}`}
      title={copied ? 'Скопировано' : 'Скопировать'}
    >
      <span className="px-1 tabular-nums">{value}</span>
      {copied ? (
        <Check className="h-4 w-4 shrink-0" aria-hidden />
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4 shrink-0"
          aria-hidden
        >
          <rect x="9" y="9" width="13" height="13" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      )}
    </button>
  );
}

const EXPENSE_CAMPAIGNS: Pick<
  ExpenseRow,
  'campaignId' | 'campaignName' | 'campaignType' | 'channel'
>[] = [
  {
    campaignId: 29_310_872,
    campaignName: 'Куртка демисезонная — поиск',
    campaignType: 'CPM ручная ставка',
    channel: 'promotion',
  },
  {
    campaignId: 28_441_102,
    campaignName: 'Платье летнее — поиск',
    campaignType: 'CPC',
    channel: 'promotion',
  },
  {
    campaignId: 27_902_551,
    campaignName: 'Кроссовки Run Pro — рекомендации',
    campaignType: 'CPC',
    channel: 'promotion',
  },
  {
    campaignId: 26_118_774,
    campaignName: 'Рюкзак городской — поиск',
    campaignType: 'CPM ручная ставка',
    channel: 'promotion',
  },
  {
    campaignId: 25_667_330,
    campaignName: 'Наушники Wave — автобиддер',
    campaignType: 'CPM единая ставка',
    channel: 'promotion',
  },
  {
    campaignId: 24_880_019,
    campaignName: 'Крем для лица — рекомендации',
    campaignType: 'CPC',
    channel: 'promotion',
  },
  {
    campaignId: 23_551_408,
    campaignName: 'Чайник электрический — поиск',
    campaignType: 'CPC',
    channel: 'promotion',
  },
  {
    campaignId: 22_104_776,
    campaignName: 'Постельное бельё сатин — рекомендации',
    campaignType: 'CPM ручная ставка',
    channel: 'promotion',
  },
  {
    campaignId: 21_440_118,
    campaignName: 'РК главная · баннер · осень',
    campaignType: 'Медиа',
    channel: 'media',
  },
  {
    campaignId: 21_102_664,
    campaignName: 'ПВЗ · экран · верхняя одежда',
    campaignType: 'Медиа',
    channel: 'media',
  },
  {
    campaignId: 21_088_441,
    campaignName: 'Баннер · полка бренда',
    campaignType: 'Медиа',
    channel: 'media',
  },
  {
    campaignId: 21_055_902,
    campaignName: 'Видео · out-stream · новинки',
    campaignType: 'Медиа',
    channel: 'media',
  },
];

/** Figma: Счёт → Промобонусы → Баланс */
const EXPENSE_SOURCES = ['Счёт', 'Промо бонусы', 'Баланс'] as const;
/** Wibes: без дубля «Промо-бонусы» — тот же ключ, что в EXPENSE_SOURCES */
const WIBES_EXPENSE_SOURCES = ['Счёт', 'Промо бонусы', 'Баланс', 'Бонусы'] as const;

const EXPENSE_SOURCE_ICON = {
  Счёт: { Icon: Wallet, circle: 'bg-[#F0F0F2] text-black' },
  Баланс: { Icon: Coins, circle: 'bg-[#63616C] text-white' },
  'Промо бонусы': { Icon: Gift, circle: 'bg-[#F5E5FF] text-[#651CAD]' },
  'Промо-бонусы': { Icon: Gift, circle: 'bg-[#F5E5FF] text-[#651CAD]' },
  Бонусы: { Icon: Gift, circle: 'bg-[#F5E5FF] text-[#651CAD]' },
} as const;

/** Якорь демо-истории: «сегодня» в прототипе — 3 декабря 2026, дальше назад по году. */
const DEMO_HISTORY_TODAY = new Date(2026, 11, 3);

function formatDemoHistoryDate(date: Date, withFullYear = false): string {
  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: withFullYear ? 'numeric' : '2-digit',
  });
}

function demoHistoryDate(daysBack: number, withFullYear = false): string {
  const date = new Date(DEMO_HISTORY_TODAY);
  date.setDate(DEMO_HISTORY_TODAY.getDate() - daysBack);
  return formatDemoHistoryDate(date, withFullYear);
}

function localizeExpenseSource(source: string): string {
  if (source === 'Счёт') return tFinance('account');
  if (source === 'Баланс') return tFinance('balance');
  if (source === 'Промо бонусы' || source === 'Промо-бонусы') return tFinance('promoBonuses');
  if (source === 'Бонусы') return tFinance('bonuses');
  return source;
}

function expenseSourceOptionLabel(source: string) {
  const contract = CONTRACT_BY_SOURCE[source];
  return contract ? contractFullName(contract) : localizeExpenseSource(source);
}

function ExpenseSourceLabel({ source }: { source: string }) {
  const { locale } = useFinanceLocale();
  void locale;
  const item = EXPENSE_SOURCE_ICON[source as keyof typeof EXPENSE_SOURCE_ICON];
  const contract = CONTRACT_BY_SOURCE[source];
  const label = expenseSourceOptionLabel(source);
  return (
    <span className="inline-flex max-w-[22rem] items-center gap-1.5" title={label}>
      {contract ? (
        <span className="shrink-0">
          <ContractKindTile contract={contract} size="sm" />
        </span>
      ) : item ? (
        <span
          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${item.circle}`}
        >
          <item.Icon className="h-3.5 w-3.5" aria-hidden />
        </span>
      ) : null}
      <span
        className={
          contract
            ? 'line-clamp-2 text-left text-sm leading-snug tracking-[0.3px] text-gray-900'
            : 'text-sm tracking-[0.3px] text-gray-900'
        }
      >
        {label}
      </span>
    </span>
  );
}

function buildDemoExpenses(): ExpenseRow[] {
  const dayCount = 370;
  const generated: ExpenseRow[] = [];
  let index = 0;

  for (let day = 0; day < dayCount; day += 1) {
    const debitDate = demoHistoryDate(day);
    // Ближе к «сегодня» плотнее, дальше по году — реже, но каждый день есть
    const perDay = day < 45 ? 5 + (day % 3 === 0 ? 2 : day % 2) : 2 + (day % 3);
    for (let slot = 0; slot < perDay; slot += 1) {
      const campaign = EXPENSE_CAMPAIGNS[(day * 5 + slot * 2) % EXPENSE_CAMPAIGNS.length];
      const hour = 10 + ((index + slot) % 8);
      const minute = String((index * 7 + slot * 13) % 60).padStart(2, '0');
      generated.push({
        id: `ex${index}`,
        ...campaign,
        debitDate,
        debitTime: `${hour}:${minute}`,
        source: EXPENSE_SOURCES[(index + slot) % EXPENSE_SOURCES.length],
        amountRub: index === 0 ? 1 : 80 + ((index * 137 + slot * 41) % 9_200),
        documentNo: slot === 4 && day % 4 === 1 ? null : 5_820_000 + index,
        ...(slot === 3 && day % 6 === 2 ? { isCorrection: true } : {}),
      });
      index += 1;
    }
  }

  return generated;
}

const DEMO_EXPENSES: ExpenseRow[] = buildDemoExpenses();

const PROMO_BONUS_SOURCE = 'Промо бонусы';

/** Списания спецконтрактника: с конкретного контракта своего канала или с промобонусов */
const SPECIAL_CONTRACTOR_EXPENSES: ExpenseRow[] = (() => {
  const byChannel = {
    promotion: ACTIVE_CONTRACTS.filter((c) => c.channel === 'promotion').map(contractShortName),
    media: ACTIVE_CONTRACTS.filter((c) => c.channel === 'media').map(contractShortName),
  };
  return DEMO_EXPENSES.filter((row) => row.channel !== 'wibes').map((row, index) => {
    const pool = byChannel[row.channel === 'media' ? 'media' : 'promotion'];
    const source =
      row.channel === 'promotion' && index % 5 === 2 ? PROMO_BONUS_SOURCE : pool[index % pool.length];
    return { ...row, source };
  });
})();

const SPECIAL_CONTRACTOR_EXPENSE_SOURCES: string[] = [
  PROMO_BONUS_SOURCE,
  ...ACTIVE_CONTRACTS.map(contractShortName),
];

const SPECIAL_CONTRACTOR_CHANNEL_OPTIONS = (): { id: FinanceChannel; label: string }[] => [
  { id: 'promotion', label: tFinance('promotion') },
  { id: 'media', label: tFinance('media') },
];

type CampaignTopupRow = {
  id: string;
  campaignId: number;
  campaignName: string;
  campaignType: string;
  channel: FinanceChannel;
  date: string;
  source: (typeof EXPENSE_SOURCES)[number];
  amountRub: number;
};

function buildDemoCampaignTopups(): CampaignTopupRow[] {
  return Array.from({ length: 120 }, (_, index) => {
    const campaign = EXPENSE_CAMPAIGNS[index % EXPENSE_CAMPAIGNS.length];
    return {
      id: `ct${index}`,
      campaignId: campaign.campaignId,
      campaignName: campaign.campaignName,
      campaignType: campaign.campaignType,
      channel: campaign.channel,
      date: demoHistoryDate(index * 3),
      source: EXPENSE_SOURCES[index % EXPENSE_SOURCES.length],
      amountRub: 1_000 * (1 + (index % 12)),
    };
  });
}

const DEMO_CAMPAIGN_TOPUPS: CampaignTopupRow[] = buildDemoCampaignTopups();

type PendingRefundStatus = 'sent' | 'not_sent';
type PendingRefundFunds = 'balance' | 'bonuses';

type PendingRefundRow = {
  campaignId: number;
  campaignName: string;
  campaignType: string;
  channel: FinanceChannel;
  finishedAt: string;
  amountRub: number;
  status: PendingRefundStatus;
  funds: PendingRefundFunds;
};

const PENDING_REFUND_FUNDS_LABEL: Record<PendingRefundFunds, string> = {
  get balance() {
    return tFinance('refundToBalance');
  },
  get bonuses() {
    return tFinance('refundToBonuses');
  },
};

const DEMO_PENDING_REFUNDS: PendingRefundRow[] = [
  {
    campaignId: 28_441_102,
    campaignName: 'Шапка зимняя — CPC поиск',
    campaignType: 'CPC',
    channel: 'promotion',
    finishedAt: demoHistoryDate(5),
    amountRub: 4_850,
    status: 'not_sent',
    funds: 'balance',
  },
  {
    campaignId: 27_902_551,
    campaignName: 'Майка белая автобиддер',
    campaignType: 'CPM ручная ставка',
    channel: 'promotion',
    finishedAt: demoHistoryDate(18),
    amountRub: 12_340,
    status: 'sent',
    funds: 'bonuses',
  },
  {
    campaignId: 26_118_774,
    campaignName: 'Платье летнее — рекомендации',
    campaignType: 'CPC',
    channel: 'promotion',
    finishedAt: demoHistoryDate(45),
    amountRub: 2_190,
    status: 'not_sent',
    funds: 'balance',
  },
  {
    campaignId: 25_667_330,
    campaignName: 'Кроссовки Run Pro',
    campaignType: 'CPC',
    channel: 'promotion',
    finishedAt: demoHistoryDate(90),
    amountRub: 7_600,
    status: 'sent',
    funds: 'bonuses',
  },
  {
    campaignId: 21_440_118,
    campaignName: 'РК главная · баннер · осень',
    campaignType: 'Медиа',
    channel: 'media',
    finishedAt: demoHistoryDate(150),
    amountRub: 9_400,
    status: 'not_sent',
    funds: 'balance',
  },
];

type TopupStatus = 'created' | 'success' | 'processing' | 'failed';

/** Пункты меню фильтра статусов (пополнение кабинета) — без «Все» и «Созданные» */
const TOPUP_STATUS_FILTER_OPTIONS: { value: TopupStatus; label: string }[] = [
  { value: 'success', label: 'Успешные' },
  { value: 'processing', label: 'В обработке' },
  { value: 'failed', label: 'Отклонённые' },
];

const TOPUP_STATUS_LABEL: Record<TopupStatus, string> = {
  created: 'Создан',
  success: 'Успешно',
  processing: 'В обработке',
  failed: 'Отклонено',
};

const TOPUP_PAYER_INN = '7621512371';

/** Фильтр источников пополнения: Карта / Реквизиты / Промобонусы */
const TOPUP_METHODS = ['Карта', 'Реквизиты', 'Промобонусы'] as const;
type TopupMethod = (typeof TOPUP_METHODS)[number];

const TOPUP_METHOD_ICON = {
  Реквизиты: { Icon: FileIcon, circle: 'bg-[#F0F0F2] text-black' },
  Карта: { Icon: CreditCard, circle: 'bg-[#F0F0F2] text-black' },
  Промобонусы: { Icon: Gift, circle: 'bg-[#F5E5FF] text-[#651CAD]' },
} as const;

function TopupMethodLabel({
  method,
  time,
}: {
  method: string;
  time?: string;
}) {
  const item = TOPUP_METHOD_ICON[method as keyof typeof TOPUP_METHOD_ICON];
  return (
    <span className="inline-flex items-center gap-1.5">
      {item ? (
        <span
          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${item.circle}`}
        >
          <item.Icon className="h-3.5 w-3.5" aria-hidden />
        </span>
      ) : null}
      <span className="flex flex-col items-start justify-center">
        <span className="text-sm tracking-[0.3px] text-gray-900">{method}</span>
        {time ? (
          <span className="text-[11.2px] leading-4 tracking-[0.2px] text-[#63616C]">{time}</span>
        ) : null}
      </span>
    </span>
  );
}

type TopupRow = {
  id: string;
  date: string;
  time?: string;
  amountRub: number;
  inn: string;
  method: TopupMethod;
  status: TopupStatus;
};

const TOPUP_FIRST_PAGE: Omit<TopupRow, 'id'>[] = [
  {
    date: demoHistoryDate(0),
    time: '14:50',
    amountRub: 21_112,
    inn: TOPUP_PAYER_INN,
    method: 'Реквизиты',
    status: 'processing',
  },
  {
    date: demoHistoryDate(0),
    time: '14:50',
    amountRub: 26_145,
    inn: TOPUP_PAYER_INN,
    method: 'Реквизиты',
    status: 'success',
  },
  {
    date: demoHistoryDate(0),
    time: '13:20',
    amountRub: 12_500,
    inn: TOPUP_PAYER_INN,
    method: 'Карта',
    status: 'success',
  },
  {
    date: demoHistoryDate(0),
    time: '11:05',
    amountRub: 6_000,
    inn: TOPUP_PAYER_INN,
    method: 'Промобонусы',
    status: 'success',
  },
  {
    date: demoHistoryDate(1),
    time: '16:40',
    amountRub: 50_000,
    inn: TOPUP_PAYER_INN,
    method: 'Карта',
    status: 'success',
  },
  {
    date: demoHistoryDate(1),
    time: '14:50',
    amountRub: 250_000,
    inn: TOPUP_PAYER_INN,
    method: 'Реквизиты',
    status: 'success',
  },
  {
    date: demoHistoryDate(1),
    time: '10:15',
    amountRub: 100_000_000,
    inn: TOPUP_PAYER_INN,
    method: 'Карта',
    status: 'failed',
  },
  {
    date: demoHistoryDate(2),
    time: '18:20',
    amountRub: 8_400,
    inn: TOPUP_PAYER_INN,
    method: 'Промобонусы',
    status: 'success',
  },
  {
    date: demoHistoryDate(2),
    time: '14:50',
    amountRub: 15_871,
    inn: TOPUP_PAYER_INN,
    method: 'Карта',
    status: 'failed',
  },
  {
    date: demoHistoryDate(2),
    time: '09:30',
    amountRub: 75_000,
    inn: TOPUP_PAYER_INN,
    method: 'Реквизиты',
    status: 'success',
  },
];

function buildDemoTopups(): TopupRow[] {
  const first = TOPUP_FIRST_PAGE.map((row, index) => ({ ...row, id: `tu-${index + 1}` }));
  /** Почти все успешные; редко — обработка / создан / отклонено */
  const statuses: TopupStatus[] = [
    'success',
    'success',
    'success',
    'success',
    'success',
    'success',
    'success',
    'processing',
    'success',
    'success',
    'success',
    'created',
    'success',
    'success',
    'failed',
  ];
  const methods: TopupMethod[] = ['Реквизиты', 'Карта', 'Промобонусы', 'Реквизиты'];
  const amounts = [500, 26_981, 15_871, 36_980, 250_000, 12_500, 75_000, 8_400];
  const rest = Array.from({ length: 360 }, (_, index) => {
    const hour = 10 + (index % 8);
    const minute = String((index * 7) % 60).padStart(2, '0');
    return {
      id: `tu-${index + 11}`,
      date: demoHistoryDate(3 + Math.floor(index / 1)),
      time: `${hour}:${minute}`,
      amountRub: amounts[index % amounts.length],
      inn: TOPUP_PAYER_INN,
      method: methods[index % methods.length],
      status: statuses[index % statuses.length],
    };
  });
  return [...first, ...rest];
}

const DEMO_TOPUPS: TopupRow[] = buildDemoTopups();

function TopupStatusBadge({ status }: { status: TopupStatus }) {
  if (status === 'success') return null;
  if (status === 'processing' || status === 'created') {
    return (
      <span className="inline-flex min-h-5 items-center gap-0.5 rounded-full bg-[#F0F0F2] px-0.5 py-0.5 text-[11px] font-medium leading-[14px] text-black">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="px-1">{TOPUP_STATUS_LABEL.processing}</span>
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="inline-flex min-h-5 items-center gap-0.5 rounded-full bg-[#FEE7E1] px-0.5 py-0.5 text-[11px] font-medium leading-[14px] text-[#991B1B]">
        <span
          className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#991B1B] text-white"
          aria-hidden
        >
          <X className="h-2.5 w-2.5" />
        </span>
        <span className="px-1">{TOPUP_STATUS_LABEL.failed}</span>
      </span>
    );
  }
  return null;
}

function formatTopupAmount(amount: number, status: TopupStatus) {
  const money = formatFinanceMoney(Math.abs(amount));
  if (status === 'failed') return money;
  return `+${money}`;
}

function RefundStatusBadge({ status }: { status: PendingRefundStatus }) {
  if (status === 'sent') {
    return (
      <span className="inline-flex items-center rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
        Отправили
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
      Не отправили
    </span>
  );
}

type BufferAccrualRow = {
  id: string;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  weekTotalRub: number;
  tuesdayRub: number;
  thursdayRub: number;
  weeksAvgLabel: string;
  /** Прибыль по неделям для формулы средней */
  weekProfitRub?: [number, number, number];
  inCampaignsRub: number;
  spentOnPromoRub: number;
  bufferLeftRub: number;
  /** Расчётная сумма к начислению (средняя за 3 недели), до вычета резерва */
  grossWeekAccrualRub?: number;
  /** Сколько реально доначислим на этой неделе после резерва в кампаниях */
  netWeekAccrualRub?: number;
  sellerExplain?: string;
  /** Для «Текущей»: какой сегодня день недели начислений */
  todayDay?: FinanceBalanceCurrentDayId;
  /** Для «Текущей»: показать прибыль по неделям вместо вторника/четверга */
  showWeeks?: boolean;
};

type BufferAccrualDayRow = {
  id: string;
  date: string;
  amountRub: number;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
};

type BufferSpendRow = {
  id: string;
  date: string;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  amountRub: number;
  /** 0% — обычное списание; >0 — отложенное */
  commissionPercent: number;
};

const DEMO_BUFFER_ACCRUALS: BufferAccrualDayRow[] = [
  {
    id: 'a1',
    date: demoHistoryDate(1),
    amountRub: 3_000,
    periodLabel: '1–7 декабря',
    periodStart: demoHistoryDate(2),
    periodEnd: demoHistoryDate(0),
  },
  {
    id: 'a2',
    date: demoHistoryDate(3),
    amountRub: 9_000,
    periodLabel: '1–7 декабря',
    periodStart: demoHistoryDate(2),
    periodEnd: demoHistoryDate(0),
  },
  {
    id: 'a3',
    date: demoHistoryDate(8),
    amountRub: 2_600,
    periodLabel: '24–30 ноября',
    periodStart: demoHistoryDate(9),
    periodEnd: demoHistoryDate(3),
  },
  {
    id: 'a4',
    date: demoHistoryDate(10),
    amountRub: 7_800,
    periodLabel: '24–30 ноября',
    periodStart: demoHistoryDate(9),
    periodEnd: demoHistoryDate(3),
  },
  {
    id: 'a5',
    date: demoHistoryDate(17),
    amountRub: 2_200,
    periodLabel: '17–23 ноября',
    periodStart: demoHistoryDate(16),
    periodEnd: demoHistoryDate(10),
  },
  {
    id: 'a6',
    date: demoHistoryDate(19),
    amountRub: 6_600,
    periodLabel: '17–23 ноября',
    periodStart: demoHistoryDate(16),
    periodEnd: demoHistoryDate(10),
  },
  {
    id: 'a7',
    date: demoHistoryDate(45),
    amountRub: 2_400,
    periodLabel: '20–26 октября',
    periodStart: demoHistoryDate(44),
    periodEnd: demoHistoryDate(38),
  },
  {
    id: 'a8',
    date: demoHistoryDate(90),
    amountRub: 7_200,
    periodLabel: '4–10 сентября',
    periodStart: demoHistoryDate(90),
    periodEnd: demoHistoryDate(84),
  },
];

type ExpiredBonusRow = {
  id: string;
  endsAt: string;
  amountB: number;
  campaignId: number;
  campaignName: string;
  channel: FinanceChannel;
  expiredTime?: string;
};

/** Figma 70:17993 — истёкшие промобонусы; свежие в декабре, дальше — назад по году */
const DEMO_EXPIRED_BONUSES: ExpiredBonusRow[] = [
  {
    id: 'eb1',
    endsAt: demoHistoryDate(1),
    amountB: 82_450,
    campaignId: 5_821_048,
    campaignName: 'Куртки мужские | CPC',
    channel: 'media',
    expiredTime: '14:50',
  },
  {
    id: 'eb2',
    endsAt: demoHistoryDate(1),
    amountB: 61_700,
    campaignId: 5_821_049,
    campaignName: 'Зимние ботинки | Распродажа',
    channel: 'promotion',
    expiredTime: '13:20',
  },
  {
    id: 'eb3',
    endsAt: demoHistoryDate(1),
    amountB: 49_350,
    campaignId: 5_821_050,
    campaignName: 'Тёплые свитеры | Ноябрь',
    channel: 'promotion',
    expiredTime: '12:05',
  },
  {
    id: 'eb4',
    endsAt: demoHistoryDate(1),
    amountB: 96_800,
    campaignId: 5_821_051,
    campaignName: 'Пуховики женские | Акция',
    channel: 'media',
    expiredTime: '11:40',
  },
  {
    id: 'eb5',
    endsAt: demoHistoryDate(1),
    amountB: 32_750,
    campaignId: 5_821_052,
    campaignName: 'Шапки и шарфы | CPC',
    channel: 'promotion',
    expiredTime: '10:15',
  },
  {
    id: 'eb6',
    endsAt: demoHistoryDate(1),
    amountB: 52_450,
    campaignId: 5_821_053,
    campaignName: 'Термобельё | Сезонный спрос',
    channel: 'media',
    expiredTime: '09:30',
  },
  {
    id: 'eb7',
    endsAt: demoHistoryDate(2),
    amountB: 148_750,
    campaignId: 5_820_910,
    campaignName: 'Осенние пальто | Скидки',
    channel: 'promotion',
    expiredTime: '18:40',
  },
  {
    id: 'eb8',
    endsAt: demoHistoryDate(2),
    amountB: 106_300,
    campaignId: 5_820_911,
    campaignName: 'Кроссовки | Продвижение',
    channel: 'promotion',
    expiredTime: '16:25',
  },
  {
    id: 'eb9',
    endsAt: demoHistoryDate(2),
    amountB: 137_450,
    campaignId: 5_820_912,
    campaignName: 'Джинсы | Осенняя коллекция',
    channel: 'promotion',
    expiredTime: '14:10',
  },
  {
    id: 'eb10',
    endsAt: demoHistoryDate(40),
    amountB: 44_200,
    campaignId: 5_820_100,
    campaignName: 'Платья | Октябрь',
    channel: 'promotion',
    expiredTime: '12:00',
  },
  {
    id: 'eb11',
    endsAt: demoHistoryDate(90),
    amountB: 28_900,
    campaignId: 5_819_880,
    campaignName: 'Сумки | Сентябрь',
    channel: 'media',
    expiredTime: '15:30',
  },
  {
    id: 'eb12',
    endsAt: demoHistoryDate(180),
    amountB: 19_500,
    campaignId: 5_819_200,
    campaignName: 'Футболки | Июнь',
    channel: 'promotion',
    expiredTime: '11:10',
  },
  {
    id: 'eb13',
    endsAt: demoHistoryDate(300),
    amountB: 12_800,
    campaignId: 5_818_010,
    campaignName: 'Весна | CPC',
    channel: 'media',
    expiredTime: '09:45',
  },
];

const DEMO_BUFFER_SPENDS: BufferSpendRow[] = [
  {
    id: 'sw1',
    date: demoHistoryDate(0),
    periodLabel: '1–7 декабря',
    periodStart: demoHistoryDate(2),
    periodEnd: demoHistoryDate(0),
    amountRub: 7_300,
    commissionPercent: 0,
  },
  {
    id: 'sw2',
    date: demoHistoryDate(7),
    periodLabel: '24–30 ноября',
    periodStart: demoHistoryDate(9),
    periodEnd: demoHistoryDate(3),
    amountRub: 4_120,
    commissionPercent: 2,
  },
  {
    id: 'sw3',
    date: demoHistoryDate(30),
    periodLabel: '3–9 ноября',
    periodStart: demoHistoryDate(30),
    periodEnd: demoHistoryDate(24),
    amountRub: 2_850,
    commissionPercent: 0,
  },
  {
    id: 'sw4',
    date: demoHistoryDate(90),
    periodLabel: '4–10 сентября',
    periodStart: demoHistoryDate(90),
    periodEnd: demoHistoryDate(84),
    amountRub: 5_640,
    commissionPercent: 4,
  },
];

/** Остаток свободных средств на РК по месяцу. Ключ: `${year}-${monthIndex}` */
const DEMO_BUFFER_FREE_ON_CAMPAIGNS: Record<string, number> = {
  '2026-8': 644_778,
  '2026-7': 512_300,
};

function BufferMonthStatsBlock({
  monthKey,
  title,
  total,
  variant,
  showFreeOnCampaigns = true,
}: {
  monthKey: string;
  title: string;
  total: number;
  variant: 'accrued' | 'spent';
  /** Месячный остаток на РК — один раз на месяц при дневной группировке */
  showFreeOnCampaigns?: boolean;
}) {
  const freeOnCampaignsRub = showFreeOnCampaigns ? DEMO_BUFFER_FREE_ON_CAMPAIGNS[monthKey] : undefined;
  const lines: Array<[string, number]> =
    variant === 'accrued'
      ? [
          ['Сумма начислений', total],
          ...(freeOnCampaignsRub != null
            ? [['Остаток свободных средств на РК', freeOnCampaignsRub] as [string, number]]
            : []),
        ]
      : [['Сумма списаний', total]];

  return (
    <div>
      <p className="text-base font-semibold text-gray-500">{title}</p>
      <div className="mt-3 space-y-1 text-sm text-gray-800">
        {lines.map(([label, amount]) => (
          <p key={label}>
            {label} - <span className="tabular-nums">{formatFinanceMoney(amount)}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

type BonusAccrualRow = {
  id: string;
  date: string;
  source: string;
  amountB: number;
  kind: 'expiring' | 'permanent';
  expiresAt?: string;
};

const DEMO_BONUS_ACCRUALS: BonusAccrualRow[] = [
  {
    id: 'ba1',
    date: demoHistoryDate(2, true),
    source: 'Задание: запуск CPC-кампании',
    amountB: 3_000,
    kind: 'expiring',
    expiresAt: demoHistoryDate(-28, true),
  },
  {
    id: 'ba2',
    date: demoHistoryDate(10, true),
    source: 'Реферальная программа',
    amountB: 1_000,
    kind: 'expiring',
    expiresAt: demoHistoryDate(-20, true),
  },
  {
    id: 'ba3',
    date: demoHistoryDate(30, true),
    source: 'Персональная акция',
    amountB: 5_500,
    kind: 'permanent',
  },
  {
    id: 'ba4',
    date: demoHistoryDate(90, true),
    source: 'Регистрация нового продавца',
    amountB: 10_000,
    kind: 'expiring',
    expiresAt: demoHistoryDate(60, true),
  },
  {
    id: 'ba5',
    date: demoHistoryDate(180, true),
    source: 'Удержание в продвижении 3 месяца',
    amountB: 4_000,
    kind: 'permanent',
  },
  {
    id: 'ba6',
    date: demoHistoryDate(270, true),
    source: 'Задание: статистика за квартал',
    amountB: 2_500,
    kind: 'expiring',
    expiresAt: demoHistoryDate(240, true),
  },
  {
    id: 'ba7',
    date: demoHistoryDate(330, true),
    source: 'Сезонная акция',
    amountB: 7_000,
    kind: 'permanent',
  },
];

function CoinStackIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <ellipse cx="12" cy="7" rx="7" ry="3" fill="#C4B5FD" />
      <path d="M5 7v3c0 1.7 3.1 3 7 3s7-1.3 7-3V7" fill="#A78BFA" />
      <path d="M5 10v3c0 1.7 3.1 3 7 3s7-1.3 7-3v-3" fill="#8B5CF6" />
      <path d="M5 13v3c0 1.7 3.1 3 7 3s7-1.3 7-3v-3" fill="#7C3AED" />
    </svg>
  );
}

/** Демо-сценарий баланса: неделя, день, потрачено и резерв */
function FinanceBalanceSimControls({
  simWeekId,
  onSimWeekChange,
  simDay,
  onSimDayChange,
  simAdjust,
  onSimAdjustChange,
}: {
  simWeekId: FinanceBalanceSimWeekId;
  onSimWeekChange: (id: FinanceBalanceSimWeekId) => void;
  simDay: number;
  onSimDayChange: (index: number) => void;
  simAdjust: FinanceBalanceSimAdjust;
  onSimAdjustChange: (value: FinanceBalanceSimAdjust) => void;
}) {
  const simView = buildFinanceBalanceSimView(simWeekId, simDay, simAdjust);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1">
        <span className="px-1 text-xs text-gray-500">Неделя</span>
        {FINANCE_BALANCE_SIM_WEEKS.map((item) => (
          <button
            key={item.id}
            type="button"
            title={item.explain}
            onClick={() => {
              onSimWeekChange(item.id);
              onSimDayChange(0);
            }}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              simWeekId === item.id
                ? 'bg-black text-white'
                : 'bg-[rgba(74,74,89,0.08)] text-black hover:bg-[rgba(74,74,89,0.12)]'
            }`}
          >
            {item.short}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <span className="px-1 text-xs text-gray-500">День</span>
        {FINANCE_BALANCE_WEEK_DAYS().map((label, index) => (
          <button
            key={label}
            type="button"
            title={financeBalanceWeekDate(index, undefined, simView.weekOffset)}
            onClick={() => onSimDayChange(index)}
            className={`flex min-w-[2rem] flex-col items-center rounded-lg px-2 py-1 text-xs font-medium leading-tight transition-colors ${
              simDay === index
                ? 'bg-black text-white'
                : 'bg-[rgba(74,74,89,0.08)] text-black hover:bg-[rgba(74,74,89,0.12)]'
            }`}
          >
            {label}
            <span className={`text-[10px] font-normal tabular-nums ${simDay === index ? 'text-white/60' : 'text-gray-500'}`}>
              {financeBalanceWeekDate(index, undefined, simView.weekOffset).split(' ')[0]}
            </span>
          </button>
        ))}
      </div>
      {(
        [
          { key: 'spent' as const, label: 'Потрачено', value: simView.spentThisWeekRub },
          { key: 'reserve' as const, label: 'Резерв в кампаниях', value: simView.reservePendingRub },
        ]
      ).map((item) => {
        const step = Math.min(FINANCE_BALANCE_SIM_STEP_RUB, simView.availableNowRub);
        const actions = simAdjust[simView.weekId] ?? [];
        const add = () =>
          onSimAdjustChange({
            ...simAdjust,
            [simView.weekId]: [...actions, { day: simDay, kind: item.key, rub: step }],
          });
        const reset = () =>
          onSimAdjustChange({
            ...simAdjust,
            [simView.weekId]: actions.filter((action) => action.kind !== item.key && action.kind !== 'release'),
          });
        const completeCampaigns = () => {
          if (simView.reservePendingRub <= 0) return;
          onSimAdjustChange({
            ...simAdjust,
            [simView.weekId]: [
              ...actions,
              { day: simDay, kind: 'release', rub: simView.reservePendingRub },
            ],
          });
        };
        return (
          <div key={item.key} className="flex flex-wrap items-center gap-1">
            <span className="px-1 text-xs text-gray-500">{item.label}</span>
            <span className="min-w-[4.5rem] px-1 text-xs font-semibold tabular-nums text-gray-900">
              {formatFinanceMoney(item.value)}
            </span>
            {item.key === 'reserve' ? (
              <>
                <button
                  type="button"
                  disabled={step <= 0}
                  title={step <= 0 ? 'На балансе больше нет денег' : 'Перевести с баланса в кампании'}
                  onClick={add}
                  className="rounded-lg bg-[rgba(74,74,89,0.08)] px-2.5 py-1.5 text-xs font-medium tabular-nums text-black transition-colors hover:bg-[rgba(74,74,89,0.12)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  +{formatFinanceMoney(FINANCE_BALANCE_SIM_STEP_RUB)}
                </button>
                {item.value > 0 ? (
                  <button
                    type="button"
                    title="Завершить кампании — резерв вернётся на баланс"
                    onClick={completeCampaigns}
                    className="rounded-lg bg-[rgba(74,74,89,0.08)] px-2.5 py-1.5 text-xs font-medium text-black transition-colors hover:bg-[rgba(74,74,89,0.12)]"
                  >
                    Завершить кампании
                  </button>
                ) : null}
                {item.value > 0 ? (
                  <button
                    type="button"
                    onClick={reset}
                    className="rounded-lg px-2 py-1.5 text-xs font-medium text-gray-500 transition-colors hover:bg-[rgba(74,74,89,0.08)]"
                  >
                    Сбросить
                  </button>
                ) : null}
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={step <= 0}
                  title={step <= 0 ? 'На балансе больше нет денег' : undefined}
                  onClick={add}
                  className="rounded-lg bg-[rgba(74,74,89,0.08)] px-2.5 py-1.5 text-xs font-medium tabular-nums text-black transition-colors hover:bg-[rgba(74,74,89,0.12)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  +{formatFinanceMoney(FINANCE_BALANCE_SIM_STEP_RUB)}
                </button>
                {item.value > 0 ? (
                  <button
                    type="button"
                    onClick={reset}
                    className="rounded-lg px-2 py-1.5 text-xs font-medium text-gray-500 transition-colors hover:bg-[rgba(74,74,89,0.08)]"
                  >
                    Сбросить
                  </button>
                ) : null}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

function BufferSchemeModal({
  row,
  onClose,
  kind = 'buffer',
  layout = 'current',
  currentCaseId = 'base',
  onCurrentCaseChange,
  currentDay = 'tuesday',
  onCurrentDayChange,
  simWeekId = 'week1',
  onSimWeekChange,
  simDay = 3,
  onSimDayChange,
  simAdjust = {},
  onSimAdjustChange,
  simScenarioId = 'base',
  onSimScenarioChange,
}: {
  row: BufferAccrualRow;
  onClose: () => void;
  kind?: 'buffer' | 'balance';
  layout?: FinanceBalanceSchemeLayoutId;
  currentCaseId?: FinanceBalanceCurrentCaseId;
  onCurrentCaseChange?: (id: FinanceBalanceCurrentCaseId) => void;
  currentDay?: FinanceBalanceCurrentDayId;
  onCurrentDayChange?: (id: FinanceBalanceCurrentDayId) => void;
  simWeekId?: FinanceBalanceSimWeekId;
  onSimWeekChange?: (id: FinanceBalanceSimWeekId) => void;
  simDay?: number;
  onSimDayChange?: (index: number) => void;
  simAdjust?: FinanceBalanceSimAdjust;
  onSimAdjustChange?: (value: FinanceBalanceSimAdjust) => void;
  simScenarioId?: FinanceBalanceSimScenarioId;
  onSimScenarioChange?: (id: FinanceBalanceSimScenarioId) => void;
}) {
  const simView = buildFinanceBalanceSimView(simWeekId, simDay, simAdjust);
  const [formulaOpen, setFormulaOpen] = useState(false);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const formulaRows =
    kind === 'balance'
      ? [
          {
            value: `${formatFinanceMoney(row.tuesdayRub)}`,
            label: 'Баланс, начисленный во вторник (75%)',
          },
          {
            value: `+ ${formatFinanceMoney(row.thursdayRub)}`,
            label: 'Баланс, начисленный в четверг (25%)',
          },
          {
            value: `- ${formatFinanceMoney(row.inCampaignsRub)}`,
            label: 'Зарезервировано на кампании',
          },
          {
            value: `= ${formatFinanceMoney(row.bufferLeftRub)}`,
            label: 'Осталось на балансе',
            tone: 'good' as const,
          },
        ]
      : [
          {
            value: `${formatFinanceMoney(row.tuesdayRub)}`,
            label: 'Баланс во вторник (75%)',
          },
          {
            value: `+ ${formatFinanceMoney(row.thursdayRub)}`,
            label: 'Баланс в четверг (25%)',
          },
          {
            value: `− ${formatFinanceMoney(row.inCampaignsRub)}`,
            label: 'В бюджетах кампаний',
          },
          {
            value: `= ${formatFinanceMoney(row.bufferLeftRub)}`,
            label: 'Осталось на балансе',
            tone: 'good' as const,
          },
        ];

  const grossWeek = row.grossWeekAccrualRub ?? row.weekTotalRub;
  const netWeek = row.netWeekAccrualRub ?? Math.max(0, grossWeek - row.inCampaignsRub);
  const showStatusLayout = kind === 'balance' && layout === 'status';
  const payoutDates = financeBalancePayoutDates();

  return createPortal(
    <div className="fixed inset-0 z-[120] bg-black/50" onClick={onClose} role="presentation">
      <div className="flex h-full w-full justify-end" onClick={onClose}>
        <div
          className="flex h-full max-h-full min-w-0 items-stretch gap-2"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex shrink-0 flex-col justify-start pt-5 pl-3">
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-500 shadow-md hover:bg-gray-50 hover:text-gray-700"
              aria-label="Закрыть"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            className="flex h-full w-[720px] max-w-[calc(100vw-3rem)] shrink-0 flex-col overflow-hidden rounded-l-[28px] bg-white shadow-2xl animate-in slide-in-from-right duration-300"
            role="dialog"
            aria-modal="true"
            aria-labelledby="buffer-scheme-title"
          >
            <div className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-8 sm:p-10">
              {showStatusLayout ? (
                <FinanceBalanceModalVariant
                  variant="feed"
                  titleId="buffer-scheme-title"
                  view={simView}
                  weekdayIndex={simDay}
                />
              ) : kind === 'balance' ? (
                <>
                  <h2 id="buffer-scheme-title" className="text-2xl font-bold tracking-tight text-gray-900">
                    Баланс
                  </h2>
                  <div className="mt-6">
                    <span className="block text-sm font-medium text-gray-500">Доступно сейчас</span>
                    <span className="mt-2 block text-[32px] font-bold leading-none tabular-nums tracking-tight text-gray-900">
                      {formatFinanceMoney(row.bufferLeftRub)}
                    </span>
                  </div>
                  <div className="mt-5 border-t border-gray-100">
                    <button
                      type="button"
                      aria-expanded={formulaOpen}
                      onClick={() => setFormulaOpen((open) => !open)}
                      className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-4 rounded-lg border-b border-gray-100 px-2 py-3.5 text-left transition-colors hover:bg-[#F3F5F8]"
                    >
                      <span className="text-sm text-gray-500">
                        {row.todayDay
                          ? row.inCampaignsRub > 0
                            ? 'Придёт на этой неделе'
                            : 'Начисление на этой неделе'
                          : `Начислим ${payoutDates.tuesday}`}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold tabular-nums text-gray-900">
                        {formatFinanceMoney(row.todayDay ? netWeek : row.tuesdayRub)}
                        <ChevronDown
                          className={`h-4 w-4 text-gray-400 transition-transform ${formulaOpen ? 'rotate-180' : ''}`}
                          aria-hidden
                        />
                      </span>
                    </button>
                  </div>

                  <div>
                    {formulaOpen ? (
                      <div className="text-sm">
                        <div className="flex items-baseline justify-between gap-4 border-b border-gray-100 py-3">
                          <span className="text-gray-900">Всего к начислению на этой неделе</span>
                          <span className="shrink-0 font-semibold tabular-nums text-gray-900">
                            {formatFinanceMoney(row.weekTotalRub)}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-4 border-b border-gray-100 py-3">
                          <span className="text-gray-900">Баланс на кампаниях сейчас</span>
                          <span
                            className={`shrink-0 font-semibold tabular-nums ${
                              row.inCampaignsRub > 0 ? 'text-gray-900' : 'text-gray-400'
                            }`}
                          >
                            {row.inCampaignsRub > 0 ? '− ' : ''}
                            {formatFinanceMoney(row.inCampaignsRub)}
                          </span>
                        </div>
                        {row.inCampaignsRub > 0 ? (
                          <div className="flex items-baseline justify-between gap-4 border-b border-gray-100 py-3">
                            <span className="text-gray-900">Придёт на этой неделе</span>
                            <span className="shrink-0 font-semibold tabular-nums text-gray-900">
                              {formatFinanceMoney(netWeek)}
                            </span>
                          </div>
                        ) : null}
                        {row.showWeeks && row.weekProfitRub ? (
                          row.weekProfitRub.map((amount, index) => (
                            <div
                              key={`current-week-${index}`}
                              className="flex items-baseline justify-between gap-4 border-b border-gray-100 py-3 pl-4"
                            >
                              <span className="text-gray-500">Неделя {index + 1}</span>
                              <span
                                className={`shrink-0 tabular-nums ${amount === 0 ? 'font-semibold text-red-600' : 'text-gray-900'}`}
                              >
                                {formatFinanceMoney(amount)}
                              </span>
                            </div>
                          ))
                        ) : (
                          <>
                            <div className="flex items-baseline justify-between gap-4 border-b border-gray-100 py-3 pl-4">
                              <span className="text-gray-500">
                                {payoutDates.tuesday}
                                {row.todayDay ? (
                                  <span className="ml-2 text-xs text-gray-400">начислили</span>
                                ) : null}
                              </span>
                              <span
                                className={`shrink-0 tabular-nums ${
                                  row.tuesdayRub > 0 ? 'text-gray-900' : 'text-gray-400'
                                }`}
                              >
                                {formatFinanceMoney(row.tuesdayRub)}
                              </span>
                            </div>
                            <div className="flex items-baseline justify-between gap-4 border-b border-gray-100 py-3 pl-4">
                              <span className="text-gray-500">
                                {payoutDates.thursday}
                                {row.todayDay ? (
                                  <span className="ml-2 text-xs text-gray-400">
                                    {row.todayDay === 'thursday' ? 'начислили' : 'начислим'}
                                  </span>
                                ) : null}
                              </span>
                              <span
                                className={`shrink-0 tabular-nums ${
                                  row.todayDay === 'tuesday' || row.thursdayRub === 0
                                    ? 'text-gray-400'
                                    : 'text-gray-900'
                                }`}
                              >
                                {formatFinanceMoney(row.thursdayRub)}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-xs font-medium text-gray-500">{row.periodLabel}</p>
                  <p id="buffer-scheme-title" className="mt-1 text-xl font-bold leading-snug text-gray-900">
                    К начислению баланса на этой неделе:
                  </p>
                  <p className="mt-4 text-[32px] font-bold leading-none tabular-nums text-gray-900">
                    {formatFinanceMoney(row.weekTotalRub)}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-gray-500">
                    Баланс равен средней сумме в графе «Итого к оплате» в{' '}
                    <button type="button" className="font-medium text-[#007AFF] hover:underline">
                      финансовых отчётах
                    </button>{' '}
                    за последние 3 недели: {row.weeksAvgLabel}
                  </p>

                  <div className="mt-6 rounded-2xl bg-[#F7F7F9] p-5">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3E8FF]">
                        <CoinStackIcon className="h-6 w-6" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-lg font-bold text-gray-900">Остаток баланса</p>
                        <p className="mt-1 text-sm leading-relaxed text-gray-500">
                          Начисляем баланс 2 раза в неделю: 75% — во вторник, и 25% — в четверг
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-gray-200/80">
                      {formulaRows.map((item) => (
                        <div
                          key={item.label}
                          className="-mx-2 flex items-baseline justify-between gap-4 rounded-lg border-b border-gray-200/80 px-2 py-3 transition-colors last:border-b-0 hover:bg-[#E6E9EE]"
                        >
                          <p className="min-w-0 text-sm leading-snug text-gray-500">{item.label}</p>
                          <p
                            className={`shrink-0 text-sm font-bold tabular-nums ${
                              item.tone === 'good' ? 'text-emerald-600' : 'text-gray-900'
                            }`}
                          >
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {kind === 'balance' ? (
        <div
          className="fixed bottom-4 left-4 z-[130] flex max-w-[min(440px,calc(100vw-2rem))] flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-black/5"
          onClick={(event) => event.stopPropagation()}
          role="group"
          aria-label="Демо: вариант модалки баланса"
        >
          {showStatusLayout && onSimWeekChange && onSimDayChange && onSimAdjustChange ? (
            <FinanceBalanceSimControls
              simWeekId={simWeekId}
              onSimWeekChange={onSimWeekChange}
              simDay={simDay}
              onSimDayChange={onSimDayChange}
              simAdjust={simAdjust}
              onSimAdjustChange={onSimAdjustChange}
            />
          ) : null}
          {layout === 'current' && onCurrentCaseChange ? (
            <div className="flex flex-wrap gap-1 border-t border-gray-100 pt-2">
              {FINANCE_BALANCE_CURRENT_CASES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onCurrentCaseChange(item.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    currentCaseId === item.id
                      ? 'bg-black text-white'
                      : 'bg-[rgba(74,74,89,0.08)] text-black hover:bg-[rgba(74,74,89,0.12)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
          {layout === 'current' && currentCaseId !== 'base' && onCurrentDayChange ? (
            <div className="flex items-center gap-1 border-t border-gray-100 pt-2">
              <span className="px-1 text-xs text-gray-500">Сегодня</span>
              {FINANCE_BALANCE_CURRENT_DAYS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onCurrentDayChange(item.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    currentDay === item.id
                      ? 'bg-black text-white'
                      : 'bg-[rgba(74,74,89,0.08)] text-black hover:bg-[rgba(74,74,89,0.12)]'
                  }`}
                >
                  {payoutDates[item.id]}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>,
    document.body,
  );
}

function ArrowUpRightIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <line x1="7" y1="17" x2="17" y2="7" />
      <polyline points="7 7 17 7 17 17" />
    </svg>
  );
}

function FinanceBalancesCard({
  spend,
  simDemoOpen,
  mobile,
  sheetContainer,
}: {
  spend: BalanceSpend;
  simDemoOpen: boolean;
  mobile: boolean;
  sheetContainer: HTMLElement | null;
}) {
  const { t, locale, formatMoney } = useFinanceLocale();
  void locale;
  const navigate = useNavigate();
  const { profileId } = useProfile();
  const { promoBonusTotal } = usePromoBonusDemo();
  const accountRub = PROMOTION_ACCOUNT_BALANCE_BY_PROFILE[profileId];
  const [balanceCaseId] = useState<BalanceDemoCaseId>(readFinanceBalanceDemoCase);
  const [instructionOpen, setInstructionOpen] = useState(false);
  const [balanceSchemeOpen, setBalanceSchemeOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const schemeLayout: FinanceBalanceSchemeLayoutId = 'status';
  const [currentCase, setCurrentCase] = useState<FinanceBalanceCurrentCaseId>(
    readFinanceBalanceCurrentCase,
  );
  const [currentDay, setCurrentDay] = useState<FinanceBalanceCurrentDayId>(
    readFinanceBalanceCurrentDay,
  );
  const [simWeekId, setSimWeekId] = useState<FinanceBalanceSimWeekId>(readFinanceBalanceSimWeek);
  const [simDay, setSimDay] = useState<number>(readFinanceBalanceSimDay);
  const [simAdjust, setSimAdjust] = useState<FinanceBalanceSimAdjust>(readFinanceBalanceSimAdjust);
  const [simScenarioId, setSimScenarioId] = useState<FinanceBalanceSimScenarioId>(
    readFinanceBalanceSimScenario,
  );
  const simView = buildFinanceBalanceSimView(simWeekId, simDay, simAdjust);
  const changeSimWeek = (next: FinanceBalanceSimWeekId) => {
    const weekIds = FINANCE_BALANCE_SIM_WEEKS.map((week) => week.id);
    const from = weekIds.indexOf(simWeekId);
    const to = weekIds.indexOf(next);
    /** Новая неделя начинается без трат и резерва; более поздние недели тоже сбрасываем */
    const keepUntil = to > from ? to : to + 1;
    const nextAdjust: FinanceBalanceSimAdjust = {};
    weekIds.slice(0, keepUntil).forEach((id) => {
      if (simAdjust[id]) nextAdjust[id] = simAdjust[id];
    });
    setSimAdjust(nextAdjust);
    writeFinanceBalanceSimAdjust(nextAdjust);
    setSimWeekId(next);
    writeFinanceBalanceSimWeek(next);
  };
  const changeSimDay = (next: number) => {
    setSimDay(next);
    writeFinanceBalanceSimDay(next);
  };
  const changeSimAdjust = (next: FinanceBalanceSimAdjust) => {
    setSimAdjust(next);
    writeFinanceBalanceSimAdjust(next);
  };
  const caseBalanceRub = BALANCE_DEMO_CASES.find((item) => item.id === balanceCaseId)?.amount ?? 0;
  /** В раскладке «Статус» карточка следует симуляции недель */
  const balanceRub = schemeLayout === 'status' ? simView.availableNowRub : caseBalanceRub;
  const labelTip = useDismissibleHoverTooltip(instructionOpen);
  const [helpSheetOpen, setHelpSheetOpen] = useState(false);
  const balanceSchemeData = balanceCurrentCaseRow(caseBalanceRub, currentCase, currentDay);
  const openInstruction = () => {
    labelTip.dismiss();
    setHelpSheetOpen(false);
    setInstructionOpen(true);
  };
  const unifiedVariant = readFinanceUnifiedVariant();
  const ownHeader = financeUnifiedHasOwnHeader(unifiedVariant);
  const [unifiedInfoEl, setUnifiedInfoEl] = useState<HTMLButtonElement | null>(null);
  const unifiedLabel = (
    <div
      className="relative inline-flex w-fit cursor-help items-center gap-1.5"
      onMouseEnter={mobile ? undefined : labelTip.onMouseEnter}
      onMouseLeave={mobile ? undefined : labelTip.onMouseLeave}
    >
      <span className="text-[14px] font-normal leading-5 text-[#63616C]">{t('unifiedAccount')}</span>
      <button
        ref={setUnifiedInfoEl}
        type="button"
        onClick={
          mobile
            ? (event) => {
                event.stopPropagation();
                setHelpSheetOpen(true);
              }
            : undefined
        }
        className="inline-flex items-center justify-center text-[#9191A0] transition-colors hover:text-gray-600"
        aria-label={t('whatIsPromoAccount')}
        aria-expanded={mobile ? helpSheetOpen : labelTip.show}
        aria-haspopup={mobile ? 'dialog' : undefined}
      >
        <InfoCircleFill className="h-3.5 w-3.5" />
      </button>
      {mobile ? (
        <MobileSheet
          open={helpSheetOpen}
          onClose={() => setHelpSheetOpen(false)}
          title={t('unifiedAccount')}
          container={sheetContainer}
        >
          <div className="rounded-2xl bg-white px-4 py-4">
            <p className="mb-0 text-[15px] leading-snug text-gray-900">{t('unifiedHelp1')}</p>
            <p className="mb-0 mt-2 text-[15px] leading-snug text-gray-900">
              {t('unifiedHelp2')}
            </p>
            <button
              type="button"
              onClick={openInstruction}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F2F2F7] px-3 py-3 text-[15px] font-semibold text-gray-900 transition-colors active:bg-[#E8E8ED]"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-900 text-white">
                <svg viewBox="0 0 24 24" className="ml-px h-2.5 w-2.5" fill="currentColor" aria-hidden>
                  <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l10.5-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14Z" />
                </svg>
              </span>
              {t('videoGuide')}
            </button>
          </div>
        </MobileSheet>
      ) : (
        <FinanceFloatingTip
          open={labelTip.show}
          anchorEl={unifiedInfoEl}
          widthClass="w-[17rem]"
          onMouseEnter={labelTip.onMouseEnter}
          onMouseLeave={labelTip.onMouseLeave}
        >
          <p className="mb-0">{t('unifiedHelp1')}</p>
          <p className="mb-0 mt-1.5">{t('unifiedHelp2')}</p>
          <button
            type="button"
            onClick={openInstruction}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15"
          >
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gray-400 text-black">
              <svg viewBox="0 0 24 24" className="ml-px h-2 w-2" fill="currentColor" aria-hidden>
                <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l10.5-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14Z" />
              </svg>
            </span>
            {t('videoGuide')}
          </button>
        </FinanceFloatingTip>
      )}
    </div>
  );

  useEffect(() => {
    if (schemeLayout !== 'status') return;
    writeFinanceBalanceAmountRub(simView.availableNowRub);
  }, [schemeLayout, simView.availableNowRub]);

  useEffect(() => {
    setAccountOpen(false);
  }, [mobile]);

  const totalRub = accountRub + balanceRub;
  const modals = (
    <>
      {instructionOpen && (
        <UnifiedAccountInstructionModal
          videoSrc={UNIFIED_ACCOUNT_VIDEO_SRC}
          accountRub={accountRub}
          balanceRub={balanceRub}
          promoBonusAmount={promoBonusTotal}
          onClose={() => setInstructionOpen(false)}
        />
      )}
      {balanceSchemeOpen ? (
        <BufferSchemeModal
          kind="balance"
          layout={schemeLayout}
          currentCaseId={currentCase}
          onCurrentCaseChange={(next) => {
            setCurrentCase(next);
            writeFinanceBalanceCurrentCase(next);
          }}
          currentDay={currentDay}
          onCurrentDayChange={(next) => {
            setCurrentDay(next);
            writeFinanceBalanceCurrentDay(next);
          }}
          simWeekId={simWeekId}
          onSimWeekChange={changeSimWeek}
          simDay={simDay}
          onSimDayChange={changeSimDay}
          simAdjust={simAdjust}
          onSimAdjustChange={changeSimAdjust}
          simScenarioId={simScenarioId}
          onSimScenarioChange={(next) => {
            setSimScenarioId(next);
            writeFinanceBalanceSimScenario(next);
          }}
          row={balanceSchemeData}
          onClose={() => setBalanceSchemeOpen(false)}
        />
      ) : null}
    </>
  );

  const accountBody = (
    <div className="flex flex-col">
      {ownHeader ? null : (
        <div className="flex shrink-0 items-center justify-between gap-3 px-0.5">
          {unifiedLabel}
          <button
            type="button"
            onClick={() => openFinanceTopUp()}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#9A41FE] text-white transition-colors hover:bg-[#8a38e8]"
            aria-label={t('topUpAccount')}
          >
            <Plus className="h-5 w-5" aria-hidden />
          </button>
        </div>
      )}

      <div className={ownHeader ? 'flex flex-col' : 'mt-3 flex flex-col'}>
        <FinanceMoneyIconRows
          variant={unifiedVariant}
          label={ownHeader ? unifiedLabel : undefined}
          accountRub={accountRub}
          balanceRub={balanceRub}
          onOpen={() => setBalanceSchemeOpen(true)}
          onTopUp={() => openFinanceTopUp()}
          balanceInSlot
          balanceSlot={
            <div className="rounded-xl bg-white">
              <FinanceBalanceModalVariant
                variant="feed"
                titleId="finance-balance-inline-title"
                view={simView}
                weekdayIndex={simDay}
                embedded
                compact
                cardLabel={<BalanceDarkLabel />}
                afterExpected={
                  <div className="mt-2">
                    <FinanceBalanceChargeRow view={simView} weekdayIndex={simDay} spend={spend} />
                  </div>
                }
              />
            </div>
          }
        />
      </div>
    </div>
  );

  const accountCard = (
    <div className="relative z-20 shrink-0 rounded-2xl bg-white p-1">
      {accountBody}
    </div>
  );

  const openAccount = () => setAccountOpen(true);
  const goBonuses = () => navigate('/bonuses');

  const compactStrip = (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={openAccount}
        className="flex min-w-0 items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-left transition-colors hover:bg-[#F7F7F8]"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-medium text-gray-500">{t('unifiedAccount')}</span>
          <span className="mt-1 block text-[16px] font-bold leading-none tabular-nums text-gray-900">
            {formatFinanceMoney(totalRub)}
          </span>
          <span className="mt-1.5 space-y-0.5 text-[11px] leading-snug text-gray-500">
            <span className="block">{t('account')} {formatMoney(accountRub)}</span>
            <span className="block">{t('balance')} {formatMoney(balanceRub)}</span>
          </span>
        </span>
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-lg bg-[#F2F2F7] text-gray-900">
          <ChevronDown className="h-5 w-5" aria-hidden />
        </span>
      </button>
      <button
        type="button"
        onClick={goBonuses}
        className="flex min-w-0 items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-left transition-colors hover:bg-[#F7F7F8] active:bg-[#F2F2F7]"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-medium text-gray-500">{t('promoBonuses')}</span>
          <span className="mt-1 block text-[16px] font-bold leading-none tabular-nums tracking-tight text-gray-900">
            {fmtRub(promoBonusTotal)} B
          </span>
        </span>
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-lg bg-[#F2F2F7] text-gray-900">
          <ArrowUpRightIcon className="h-4 w-4" />
        </span>
      </button>
    </div>
  );

  const simPanel =
    simDemoOpen && !balanceSchemeOpen ? (
      <div
        className="fixed bottom-[4.75rem] right-5 z-[240] w-[min(380px,calc(100vw-2rem))] rounded-2xl bg-white p-2 shadow-xl ring-1 ring-black/5"
        role="group"
        aria-label="Демо: сценарий баланса"
      >
        <FinanceBalanceSimControls
          simWeekId={simWeekId}
          onSimWeekChange={changeSimWeek}
          simDay={simDay}
          onSimDayChange={changeSimDay}
          simAdjust={simAdjust}
          onSimAdjustChange={changeSimAdjust}
        />
      </div>
    ) : null;

  if (!mobile) {
    return (
      <>
        {modals}
        {accountCard}
        <div className="shrink-0">
          <FinancePromoBonusesCard />
        </div>
        {simPanel}
      </>
    );
  }

  return (
    <>
      {modals}
      {compactStrip}
      <MobileSheet
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        title={t('unifiedAccount')}
        container={sheetContainer}
      >
        {accountBody}
      </MobileSheet>
      {simPanel}
    </>
  );
}

function FinanceContractsCard({
  mobile,
  sheetContainer,
}: {
  mobile: boolean;
  sheetContainer: HTMLElement | null;
}) {
  const { t, formatContractCount, formatMoney } = useFinanceLocale();
  const navigate = useNavigate();
  const { promoBonusTotal } = usePromoBonusDemo();
  const [sheetOpen, setSheetOpen] = useState(false);
  const totals = contractsTotals();

  useEffect(() => {
    setSheetOpen(false);
  }, [mobile]);

  const panel = (
    <FinanceContractsPanel
      showTitle
      presentation={mobile ? 'sheet' : 'menu'}
      sheetContainer={sheetContainer}
    />
  );

  if (!mobile) {
    return (
      <>
        <div className="relative z-20 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white p-1 pt-3.5 text-sm">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{panel}</div>
        </div>
        <div className="shrink-0">
          <FinancePromoBonusesCard />
        </div>
      </>
    );
  }

  return (
    <>
      <div className="grid grid-cols-[1.45fr_1fr] gap-2">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="flex min-w-0 items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-left transition-colors hover:bg-[#F7F7F8]"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-medium text-gray-500">{t('contractsSum')}</span>
            <span className="mt-1 block text-[16px] font-bold leading-none tabular-nums text-gray-900">
              {formatMoney(totals.totalRub)}
            </span>
            <span className="mt-1.5 block text-[11px] leading-snug text-gray-500">
              {formatContractCount(totals.activeCount)}
            </span>
          </span>
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-lg bg-[#F2F2F7] text-gray-900">
            <ChevronDown className="h-5 w-5" aria-hidden />
          </span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/bonuses')}
          className="flex min-w-0 items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-left transition-colors hover:bg-[#F7F7F8] active:bg-[#F2F2F7]"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-medium text-gray-500">{t('promoBonuses')}</span>
            <span className="mt-1 block text-[16px] font-bold leading-none tabular-nums tracking-tight text-gray-900">
              {fmtRub(promoBonusTotal)} B
            </span>
          </span>
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-lg bg-[#F2F2F7] text-gray-900">
            <ArrowUpRightIcon className="h-4 w-4" />
          </span>
        </button>
      </div>
      <MobileSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={`${t('contracts')} · ${formatMoney(totals.totalRub)}`}
        container={sheetContainer}
      >
        {panel}
      </MobileSheet>
    </>
  );
}

function FinancePromoBonusesCard() {
  const navigate = useNavigate();
  const { t, locale, formatNumber } = useFinanceLocale();
  void locale;
  const { promoBonusTotal } = usePromoBonusDemo();
  const [tipOpen, setTipOpen] = useState(false);
  const tipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [tipAnchorEl, setTipAnchorEl] = useState<HTMLSpanElement | null>(null);
  const showTip = () => {
    if (tipTimer.current) clearTimeout(tipTimer.current);
    setTipOpen(true);
  };
  const hideTipSoon = () => {
    if (tipTimer.current) clearTimeout(tipTimer.current);
    tipTimer.current = setTimeout(() => setTipOpen(false), 120);
  };
  useEffect(
    () => () => {
      if (tipTimer.current) clearTimeout(tipTimer.current);
    },
    [],
  );
  return (
    <button
      type="button"
      onClick={() => navigate('/bonuses')}
      aria-label={t('goToPromoBonuses')}
      className="relative z-10 w-full rounded-2xl bg-white p-1 text-left transition-colors hover:bg-white"
    >
      <div className="rounded-xl bg-white px-3.5 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="relative z-20 flex min-w-0 items-center gap-1.5">
            <span className="text-sm font-medium text-gray-600">{t('promoBonuses')}</span>
            <span
              ref={setTipAnchorEl}
              role="button"
              tabIndex={0}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              onMouseEnter={showTip}
              onMouseLeave={hideTipSoon}
              className="inline-flex text-gray-400 transition-colors hover:text-gray-600"
              aria-label={t('promoBonuses')}
            >
              <InfoCircleFill className="h-4 w-4" aria-hidden />
            </span>
            <FinanceFloatingTip
              open={tipOpen}
              anchorEl={tipAnchorEl}
              widthClass="w-[17rem]"
              onMouseEnter={showTip}
              onMouseLeave={hideTipSoon}
            >
              <p className="mb-0">{t('promoBonusesHelp')}</p>
            </FinanceFloatingTip>
          </div>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-gray-700 ring-1 ring-black/[0.06]">
            <ArrowUpRightIcon className="h-4 w-4" />
          </span>
        </div>
        <p className="mb-0 mt-3 text-[28px] font-bold leading-none tabular-nums tracking-tight text-gray-900">
          {formatNumber(promoBonusTotal)} B
        </p>
      </div>
    </button>
  );
}

type SpendScheduleRow = {
  id: string;
  period: string;
  spentRub: number;
  commission: string;
  chargeRub: number;
  chargeDate: string;
};

function SpendScheduleModal({
  onClose,
  rows,
}: {
  onClose: () => void;
  rows: readonly SpendScheduleRow[];
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="relative w-full max-w-[640px] rounded-2xl bg-white px-6 py-5 shadow-2xl sm:px-8 sm:py-7"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="spend-schedule-title"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
          aria-label="Закрыть"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>

        <h2 id="spend-schedule-title" className="pr-10 text-2xl font-bold tracking-tight text-gray-900">
          {formatPostponedPaymentsLabel(rows.length)}
        </h2>
        <p className="mt-3 max-w-[34rem] text-sm leading-relaxed text-gray-500">
          Показываем только прошлые периоды — расходы за эту неделю появятся в воскресенье.{' '}
          <button type="button" className="font-medium text-[#007AFF] hover:underline">
            Скачать в Excel
          </button>
        </p>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="pb-3 pr-4 font-medium">Период</th>
                <th className="pb-3 pr-4 text-right font-medium">Потрачено</th>
                <th className="pb-3 pr-4 font-medium">Комиссия</th>
                <th className="pb-3 pr-4 text-right font-medium">Спишем</th>
                <th className="pb-3 font-medium">Дата списания</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-gray-100 last:border-0">
                  <td className="py-4 pr-4 text-gray-900">{row.period}</td>
                  <td className="py-4 pr-4 text-right tabular-nums text-gray-900">{formatFinanceMoney(row.spentRub)}</td>
                  <td className="py-4 pr-4 tabular-nums text-gray-900">{row.commission}</td>
                  <td className="py-4 pr-4 text-right tabular-nums text-gray-900">{formatFinanceMoney(row.chargeRub)}</td>
                  <td className="py-4 text-gray-900">{row.chargeDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>,
    document.body,
  );
}

type PostponeOptionId = 'w0' | 'w1' | 'w2' | 'w3' | 'w7';

type PostponeOption = {
  id: PostponeOptionId;
  weeksLater: number;
  feePercent: number;
  dateLabel: string;
  subLabel: string;
};

function buildPostponeOptions(weekOffset: number): PostponeOption[] {
  const defs: { id: PostponeOptionId; weeksLater: number; feePercent: number; subLabel: string }[] = [
    { id: 'w0', weeksLater: 0, feePercent: 0, subLabel: 'Воскресенье' },
    { id: 'w1', weeksLater: 1, feePercent: 1, subLabel: 'Через 1 неделю' },
    { id: 'w2', weeksLater: 2, feePercent: 1.5, subLabel: 'Через 2 недели' },
    { id: 'w3', weeksLater: 3, feePercent: 2, subLabel: 'Через 3 недели' },
    { id: 'w7', weeksLater: 7, feePercent: 4, subLabel: 'Через 7 недель' },
  ];
  return defs.map((item) => ({
    ...item,
    dateLabel: financeBalanceWeekDate(6, undefined, weekOffset + item.weeksLater),
  }));
}

function formatFeePercent(feePercent: number): string {
  return Number.isInteger(feePercent) ? String(feePercent) : feePercent.toLocaleString('ru-RU');
}

function PostponeChargeModal({
  spentRub,
  periodLabel,
  weekOffset,
  initialOptionId,
  onClose,
  onApply,
}: {
  spentRub: number;
  periodLabel: string;
  weekOffset: number;
  initialOptionId: PostponeOptionId;
  onClose: () => void;
  onApply: (option: PostponeOption) => void;
}) {
  const options = useMemo(() => buildPostponeOptions(weekOffset), [weekOffset]);
  const [selectedId, setSelectedId] = useState<PostponeOptionId>(initialOptionId);
  const [howOpen, setHowOpen] = useState(false);
  const selected = options.find((item) => item.id === selectedId) ?? options[0];
  const feeRub = Math.round((spentRub * selected.feePercent) / 100);
  const totalRub = spentRub + feeRub;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="relative w-full max-w-[720px] rounded-2xl bg-white px-5 py-5 shadow-2xl sm:px-7 sm:py-7"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="postpone-charge-title"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
          aria-label="Закрыть"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>

        <h2
          id="postpone-charge-title"
          className="max-w-[34rem] pr-10 text-[22px] font-bold leading-snug tracking-tight text-gray-900 sm:text-2xl"
        >
          Когда списать баланс, израсходованный на этой неделе
        </h2>

        <div className="mt-5 -mx-1 overflow-x-auto px-1 pb-1 pt-3">
          <div className="flex min-w-max gap-2.5">
            {options.map((option) => {
              const active = option.id === selected.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSelectedId(option.id)}
                  className={`relative flex w-[124px] shrink-0 flex-col items-start rounded-2xl border px-3.5 py-3.5 text-left transition-colors ${
                    active
                      ? 'border-[#9A41FE] bg-[#F7F2FF]'
                      : 'border-transparent bg-[#F3F5F8] hover:bg-[#EBEDF1]'
                  }`}
                >
                  {active ? (
                    <span className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#9A41FE] px-2.5 py-1 text-[11px] font-medium leading-none text-white">
                      Выбрано
                    </span>
                  ) : null}
                  <span className="text-sm font-semibold text-gray-900">{option.dateLabel}</span>
                  <span className="mt-1 text-xs text-gray-500">{option.subLabel}</span>
                  <span
                    className={`mt-3 text-sm font-medium ${
                      option.feePercent === 0 ? 'text-[#16A34A]' : 'text-gray-900'
                    }`}
                  >
                    {option.feePercent === 0
                      ? 'Без комиссии'
                      : `${formatFeePercent(option.feePercent)}%`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <button
            type="button"
            onClick={() => setHowOpen((open) => !open)}
            className="flex w-full items-center justify-between gap-3 rounded-xl bg-[#F3F5F8] px-4 py-3 text-left text-sm text-gray-700 transition-colors hover:bg-[#EBEDF1]"
            aria-expanded={howOpen}
          >
            <span>
              Дату списания можно изменить в любой момент.{' '}
              <span className="font-medium text-gray-900">Как это работает?</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${howOpen ? 'rotate-180' : ''}`}
              aria-hidden
            />
          </button>
          {howOpen ? (
            <p className="mt-2 px-1 text-sm leading-relaxed text-gray-500">
              Расход за неделю списывается в выбранную дату. Чем позже дата, тем выше комиссия. Без
              комиссии — в ближайшее воскресенье. После применения дату можно сменить снова.
            </p>
          ) : null}
        </div>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <button
            type="button"
            onClick={() => onApply(selected)}
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-[#9A41FE] px-8 text-sm font-semibold text-white transition-colors hover:bg-[#8a38e8]"
          >
            Применить
          </button>
          <div className="min-w-0 text-sm sm:text-right">
            <p className="mb-0 text-gray-500">
              Расход за {periodLabel}:{' '}
              <span className="tabular-nums">{formatFinanceMoney(spentRub)}</span>
            </p>
            <p className="mb-0 mt-1 text-gray-500">
              {selected.feePercent === 0
                ? `${tFinance('commission')}: ${formatFinanceMoney(0)}`
                : `${tFinance('commission')} ${formatFeePercent(selected.feePercent)}%: ${formatFinanceMoney(feeRub)}`}
            </p>
            <p className="mb-0 mt-1.5 font-bold text-gray-900">
              Спишем {selected.dateLabel}:{' '}
              <span className="border-b border-dotted border-gray-400 tabular-nums">
                ~ {formatFinanceMoney(totalRub)}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function useBalanceSpend() {
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [postponeOpen, setPostponeOpen] = useState(false);
  const [simWeekId, setSimWeekId] = useState(readFinanceBalanceSimWeek);
  const [simDay, setSimDay] = useState(readFinanceBalanceSimDay);
  const [simAdjust, setSimAdjust] = useState(readFinanceBalanceSimAdjust);
  const [postponeMap, setPostponeMap] = useState(readFinanceBalanceSimPostpone);

  useEffect(() => {
    const refresh = () => {
      setSimWeekId(readFinanceBalanceSimWeek());
      setSimDay(readFinanceBalanceSimDay());
      setSimAdjust(readFinanceBalanceSimAdjust());
      setPostponeMap(readFinanceBalanceSimPostpone());
    };
    window.addEventListener(FINANCE_BALANCE_SIM_EVENT, refresh);
    return () => window.removeEventListener(FINANCE_BALANCE_SIM_EVENT, refresh);
  }, []);

  const simView = buildFinanceBalanceSimView(simWeekId, simDay, simAdjust);
  const weekRange = financeBalanceWeekRangeLabel(undefined, simView.weekOffset);
  const periodLabel = `Расход на ${shortDayMonth(weekRange)}`;
  const spentRub = simView.spentThisWeekRub;
  const postponeOptions = useMemo(
    () => buildPostponeOptions(simView.weekOffset),
    [simView.weekOffset],
  );
  const savedPostpone = postponeMap[simWeekId];
  const postponed = Boolean(savedPostpone && savedPostpone.weeksLater > 0);
  const postponeOptionId = (savedPostpone?.optionId as PostponeOptionId | undefined) ?? 'w0';
  const activePostpone =
    postponeOptions.find((item) => item.id === postponeOptionId) ?? postponeOptions[0];
  const chargeDate = postponed
    ? activePostpone.dateLabel
    : financeBalanceWeekChargeDate(undefined, simView.weekOffset);
  const feePercent = postponed ? activePostpone.feePercent : 0;
  const feeRub = Math.round((spentRub * feePercent) / 100);
  const chargeRub = spentRub + feeRub;
  const dueFromEarlier = financeBalanceDuePostponedCharges(simWeekId, simAdjust, postponeMap);
  const dueFromEarlierRub = dueFromEarlier.reduce((sum, item) => sum + item.chargeRub, 0);
  const weekChargeDate = financeBalanceWeekChargeDate(undefined, simView.weekOffset);
  /** К оплате в воскресенье этой недели: свой расход (если не перенесён) + долги с прошлых недель */
  const weekChargeRub = (postponed ? 0 : chargeRub) + dueFromEarlierRub;

  const postponedScheduleRows: SpendScheduleRow[] = FINANCE_BALANCE_SIM_WEEKS.flatMap((week) => {
    const entry = postponeMap[week.id];
    if (!entry || entry.weeksLater <= 0) return [];
    const spent =
      week.id === simWeekId
        ? spentRub
        : buildFinanceBalanceSimView(week.id, 6, simAdjust).spentThisWeekRub;
    if (spent <= 0) return [];
    const fee = Math.round((spent * entry.feePercent) / 100);
    return [
      {
        id: `postpone-${week.id}`,
        period: financeBalanceWeekRangeLabel(undefined, week.weekOffset),
        spentRub: spent,
        commission: entry.feePercent > 0 ? `${entry.feePercent}%` : '—',
        chargeRub: spent + fee,
        chargeDate: financeBalanceWeekDate(6, undefined, week.weekOffset + entry.weeksLater),
      },
    ];
  });
  /** Только реально отложенные пользователем — без демо-строк графика */
  const scheduleRows: SpendScheduleRow[] = postponedScheduleRows;
  const postponedCount = postponedScheduleRows.length;

  const modals = (
    <>
      {scheduleOpen ? (
        <SpendScheduleModal onClose={() => setScheduleOpen(false)} rows={scheduleRows} />
      ) : null}
      {postponeOpen ? (
        <PostponeChargeModal
          spentRub={spentRub}
          periodLabel={weekRange}
          weekOffset={simView.weekOffset}
          initialOptionId={postponeOptionId}
          onClose={() => setPostponeOpen(false)}
          onApply={(option) => {
            const next = { ...readFinanceBalanceSimPostpone() };
            if (option.weeksLater > 0) {
              next[simWeekId] = {
                optionId: option.id,
                weeksLater: option.weeksLater,
                feePercent: option.feePercent,
              };
            } else {
              delete next[simWeekId];
            }
            writeFinanceBalanceSimPostpone(next);
            setPostponeOpen(false);
          }}
        />
      ) : null}
    </>
  );

  return {
    modals,
    periodLabel,
    spentRub,
    feePercent,
    feeRub,
    chargeRub,
    chargeDate,
    postponed,
    postponedCount,
    weekChargeRub,
    weekChargeDate,
    dueFromEarlier,
    openPostpone: () => setPostponeOpen(true),
    openSchedule: () => setScheduleOpen(true),
  };
}

type BalanceSpend = ReturnType<typeof useBalanceSpend>;

/** «8 ноября» → «8 нояб»; для zh/др. локалей не режем строку по-русски */
const shortDayMonth = (label: string) => {
  if (getFinanceLocaleId() !== 'ru') return label;
  const [day, month, ...rest] = label.split(' ');
  if (!month) return label;
  return [day, month.length > 4 ? month.slice(0, 4) : month, ...rest].join(' ');
};

type FinancePeriod = { kind: 'all' } | { kind: 'range'; from: Date; to: Date };

function startOfWeek(date: Date): Date {
  const day = startOfDay(date);
  const offset = (day.getDay() + 6) % 7;
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() - offset);
}

function startOfQuarter(date: Date): Date {
  const month = Math.floor(date.getMonth() / 3) * 3;
  return new Date(date.getFullYear(), month, 1);
}

function startOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 0, 1);
}

/** RITM Range picker presets — Figma Финансы 135:41450 */
type FinancePeriodPreset =
  | 'custom'
  | 'yesterday'
  | 'today'
  | 'week'
  | 'month'
  | 'quarter'
  | 'year'
  | 'all';

const FINANCE_RANGE_PRESETS = (): { id: FinancePeriodPreset; label: string }[] => [
  { id: 'custom', label: 'Произвольные даты' },
  { id: 'yesterday', label: tFinance('yesterday') },
  { id: 'today', label: 'Сегодня' },
  { id: 'week', label: tFinance('week') },
  { id: 'month', label: 'Текущий месяц' },
  { id: 'quarter', label: tFinance('quarter') },
  { id: 'year', label: tFinance('year') },
  { id: 'all', label: 'Всё время' },
];

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function financePresetRange(
  preset: Exclude<FinancePeriodPreset, 'all' | 'custom'>,
  today: Date,
): { from: Date; to: Date } {
  const to = startOfDay(today);
  if (preset === 'yesterday') {
    const y = new Date(to.getFullYear(), to.getMonth(), to.getDate() - 1);
    return { from: y, to: y };
  }
  if (preset === 'today') return { from: to, to };
  if (preset === 'week') return { from: startOfWeek(to), to };
  if (preset === 'month') return { from: startOfMonth(to), to };
  if (preset === 'quarter') return { from: startOfQuarter(to), to };
  return { from: startOfYear(to), to };
}

function activeFinancePreset(period: FinancePeriod, today: Date): FinancePeriodPreset {
  if (period.kind === 'all') return 'all';
  const from = startOfDay(period.from).getTime();
  const to = startOfDay(period.to).getTime();
  const match = (id: Exclude<FinancePeriodPreset, 'all' | 'custom'>) => {
    const range = financePresetRange(id, today);
    return from === range.from.getTime() && to === range.to.getTime();
  };
  if (match('yesterday')) return 'yesterday';
  if (match('today')) return 'today';
  if (match('week')) return 'week';
  if (match('month')) return 'month';
  if (match('quarter')) return 'quarter';
  if (match('year')) return 'year';
  return 'custom';
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseFinanceDate(value: string): Date | null {
  return parseStoredFinanceDate(value);
}

function dateInPeriod(value: string, period: FinancePeriod): boolean {
  if (period.kind === 'all') return true;
  const date = parseFinanceDate(value);
  if (!date) return false;
  return date >= startOfDay(period.from) && date <= startOfDay(period.to);
}

function spansOverlapPeriod(start: string, end: string, period: FinancePeriod): boolean {
  if (period.kind === 'all') return true;
  const from = parseFinanceDate(start);
  const to = parseFinanceDate(end);
  if (!from || !to) return false;
  return to >= startOfDay(period.from) && from <= startOfDay(period.to);
}

function formatFinanceDay(date: Date): string {
  return formatFinanceDayLocale(date);
}

/** Чип и заголовок периода: 01.11.2026-03.11.2026 */
function formatFinancePeriodRangeNumeric(period: Extract<FinancePeriod, { kind: 'range' }>): string {
  const from = startOfDay(period.from);
  const to = startOfDay(period.to);
  const fromLabel = formatFinanceInputDate(from);
  if (from.getTime() === to.getTime()) return fromLabel;
  return `${fromLabel}-${formatFinanceInputDate(to)}`;
}

function formatFinancePeriodLabel(period: FinancePeriod): string {
  if (period.kind === 'all') return tFinance('selectPeriod');
  return formatFinancePeriodRangeNumeric(period);
}

function formatFinanceInputDate(date: Date): string {
  return formatFinanceInputDateLocale(date);
}

const FINANCE_WEEKDAYS = () => financeWeekdayLabels();

function buildFinanceMonthCells(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - lead);
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return startOfDay(day);
  });
}

function FinancePeriodPicker({
  value,
  onChange,
  size = 'md',
  presentation = 'menu',
  appearance = 'chip',
  sheetContainer = null,
}: {
  value: FinancePeriod;
  onChange: (next: FinancePeriod) => void;
  size?: 'md' | 'sm';
  presentation?: 'menu' | 'sheet';
  /** field — RITM Form-Field + calendar trailing (Figma 22:14820) */
  appearance?: 'chip' | 'field';
  sheetContainer?: HTMLElement | null;
}) {
  const { t, bcp47, locale } = useFinanceLocale();
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const today = startOfDay(new Date());
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [viewMonth, setViewMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [draftFrom, setDraftFrom] = useState<Date | null>(null);
  const [draftTo, setDraftTo] = useState<Date | null>(null);
  const [draftPreset, setDraftPreset] = useState<FinancePeriodPreset>('custom');
  const [pickingEnd, setPickingEnd] = useState(false);
  const [startInput, setStartInput] = useState('');
  const [endInput, setEndInput] = useState('');
  const useSheet = presentation === 'sheet';

  const syncDraft = (from: Date | null, to: Date | null) => {
    setDraftFrom(from);
    setDraftTo(to);
    setStartInput(from ? formatFinanceInputDate(from) : '');
    setEndInput(to ? formatFinanceInputDate(to) : '');
  };

  const openPicker = () => {
    const preset = activeFinancePreset(value, today);
    setDraftPreset(preset);
    if (value.kind === 'range') {
      syncDraft(startOfDay(value.from), startOfDay(value.to));
      setViewMonth(new Date(value.from.getFullYear(), value.from.getMonth(), 1));
    } else {
      syncDraft(null, null);
      setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    }
    setPickingEnd(false);
    setOpen((current) => !current);
  };

  useLayoutEffect(() => {
    if (useSheet || !open || !rootRef.current) {
      setMenuPos(null);
      return;
    }
    const update = () => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(977, window.innerWidth - 32);
      const left = Math.min(Math.max(16, rect.left), window.innerWidth - width - 16);
      setMenuPos({ top: rect.bottom + 6, left });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, useSheet]);

  useEffect(() => {
    if (!open || useSheet) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (dialogRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('click', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, useSheet]);

  const pickDay = (day: Date) => {
    if (day > today) return;
    setDraftPreset('custom');
    if (!pickingEnd || !draftFrom) {
      syncDraft(day, day);
      setPickingEnd(true);
      return;
    }
    const [from, to] = day >= draftFrom ? [draftFrom, day] : [day, draftFrom];
    syncDraft(from, to);
    setPickingEnd(false);
  };

  const commitInputs = () => {
    const start = parseFinanceDate(startInput);
    const end = parseFinanceDate(endInput);
    if (!start || !end) {
      syncDraft(draftFrom, draftTo);
      return;
    }
    const [from, to] = start <= end ? [start, end] : [end, start];
    const clampedTo = to > today ? today : to;
    const clampedFrom = from > clampedTo ? clampedTo : from;
    setDraftPreset('custom');
    syncDraft(clampedFrom, clampedTo);
    setPickingEnd(false);
    setViewMonth(new Date(clampedFrom.getFullYear(), clampedFrom.getMonth(), 1));
  };

  const selectPreset = (preset: FinancePeriodPreset) => {
    setDraftPreset(preset);
    setPickingEnd(false);
    if (preset === 'custom') return;
    if (preset === 'all') {
      syncDraft(null, null);
      return;
    }
    const { from, to } = financePresetRange(preset, today);
    syncDraft(from, to);
    setViewMonth(new Date(from.getFullYear(), from.getMonth(), 1));
  };

  const applyRange = () => {
    if (draftPreset === 'all') {
      onChange({ kind: 'all' });
      setOpen(false);
      return;
    }
    if (!draftFrom || !draftTo) return;
    const [from, to] = draftFrom <= draftTo ? [draftFrom, draftTo] : [draftTo, draftFrom];
    onChange({ kind: 'range', from, to });
    setOpen(false);
  };

  const cancelPicker = () => setOpen(false);

  const shiftViewMonth = (delta: number) => {
    setViewMonth((month) => new Date(month.getFullYear(), month.getMonth() + delta, 1));
  };

  void locale;
  const rightMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1);
  const nextMonthDisabled =
    rightMonth.getFullYear() > today.getFullYear() ||
    (rightMonth.getFullYear() === today.getFullYear() && rightMonth.getMonth() >= today.getMonth());
  const rangeFrom = draftFrom && draftTo && draftFrom > draftTo ? draftTo : draftFrom;
  const rangeTo = draftFrom && draftTo && draftFrom > draftTo ? draftFrom : draftTo;
  const canApply = draftPreset === 'all' || Boolean(draftFrom && draftTo);

  const renderMonthGrid = (monthDate: Date) => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const cells = buildFinanceMonthCells(year, month);
    const monthTitle = monthDate.toLocaleDateString(bcp47, { month: 'long', year: 'numeric' });
    return (
      <div className="flex w-full min-w-0 flex-col">
        <div className="mb-2 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => shiftViewMonth(-1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-gray-500 transition-colors hover:bg-[#F0F0F2] hover:text-gray-900"
            aria-label={t('previousMonth')}
          >
            <ChevronDown className="h-4 w-4 rotate-90" aria-hidden />
          </button>
          <p className="mb-0 text-sm font-medium capitalize tracking-[0.3px] text-gray-900">{monthTitle}</p>
          <button
            type="button"
            disabled={nextMonthDisabled}
            onClick={() => shiftViewMonth(1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-gray-500 transition-colors hover:bg-[#F0F0F2] hover:text-gray-900 disabled:cursor-default disabled:text-gray-300 disabled:hover:bg-transparent"
            aria-label={t('nextMonth')}
          >
            <ChevronDown className="h-4 w-4 -rotate-90" aria-hidden />
          </button>
        </div>
        <div className="mb-1 grid grid-cols-7 border-b border-[#F0F0F2] pb-1">
          {FINANCE_WEEKDAYS().map((label, index) => (
            <div
              key={`${label}-${index}`}
              className="py-1 text-center text-[12px] font-medium text-gray-400"
            >
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((day, index) => {
            const outside = day.getMonth() !== month;
            const disabled = day > today;
            const isStart = Boolean(rangeFrom && day.getTime() === rangeFrom.getTime());
            const isEnd = Boolean(rangeTo && day.getTime() === rangeTo.getTime());
            const inRange = Boolean(rangeFrom && rangeTo && day >= rangeFrom && day <= rangeTo);
            const alone = isStart && isEnd;
            const col = index % 7;
            const roundLeft = inRange && (isStart || col === 0);
            const roundRight = inRange && (isEnd || col === 6);
            const endpoint = isStart || isEnd;
            return (
              <button
                key={`${day.toISOString()}-${month}`}
                type="button"
                disabled={disabled}
                onClick={() => pickDay(day)}
                className={`relative flex h-9 items-center justify-center text-sm tabular-nums tracking-[0.2px] ${
                  disabled
                    ? 'cursor-default text-gray-300'
                    : outside
                      ? 'text-gray-400'
                      : 'text-gray-900'
                }`}
              >
                {inRange && !endpoint ? (
                  <span
                    aria-hidden
                    className={`absolute inset-y-1 bg-[#F0F0F2] ${
                      roundLeft ? 'left-1 rounded-l-[8px]' : 'left-0'
                    } ${roundRight ? 'right-1 rounded-r-[8px]' : 'right-0'}`}
                  />
                ) : null}
                {alone ? (
                  <span aria-hidden className="absolute inset-1 rounded-[8px] bg-[#F0F0F2]" />
                ) : null}
                <span
                  className={`relative z-[1] inline-flex h-8 w-8 items-center justify-center rounded-[8px] ${
                    endpoint ? 'bg-[#9C45FD] font-medium text-white' : ''
                  }`}
                >
                  {day.getDate()}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const dateField = (args: {
    label: string;
    value: string;
    onChange: (next: string) => void;
    ariaLabel: string;
  }) => (
    <label className="flex w-full min-w-0 flex-col gap-1 px-4">
      <span className="text-xs font-medium tracking-[0.2px] text-gray-500">{args.label}</span>
      <input
        value={args.value}
        onChange={(event) => args.onChange(event.target.value)}
        onBlur={commitInputs}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commitInputs();
        }}
        inputMode="numeric"
        placeholder="дд.мм.гггг"
        aria-label={args.ariaLabel}
        className="h-[44px] w-full rounded-[10px] border border-transparent bg-[#F6F6F8] px-3 text-sm font-medium tabular-nums tracking-[0.3px] text-gray-900 outline-none transition-colors hover:bg-[#EEEEF1] focus:bg-[#EEEEF1]"
      />
    </label>
  );

  const presetsList = (
    <div className="flex w-[220px] shrink-0 flex-col gap-2 py-2" role="radiogroup" aria-label={t('selectPeriod')}>
      {FINANCE_RANGE_PRESETS().map((preset) => {
        const active = draftPreset === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => selectPreset(preset.id)}
            className="flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-left text-sm font-medium tracking-[0.3px] text-gray-900 transition-colors hover:bg-[#F6F6F8]"
          >
            <RitmRadioMark selected={active} />
            <span className="min-w-0 flex-1 truncate">{preset.label}</span>
          </button>
        );
      })}
    </div>
  );

  const footerActions = (
    <div className="flex items-center gap-2.5 p-2">
      <button
        type="button"
        onClick={applyRange}
        disabled={!canApply}
        className="inline-flex h-11 min-w-[133px] items-center justify-center rounded-[10px] bg-[#9C45FD] px-5 text-[16px] font-medium tracking-[0.4px] text-white transition-colors hover:bg-[#8A35E8] disabled:cursor-default disabled:bg-[#E8E8EC] disabled:text-gray-400"
      >
        Применить
      </button>
      <button
        type="button"
        onClick={cancelPicker}
        className="inline-flex h-11 min-w-[123px] items-center justify-center rounded-[10px] bg-[#F0F0F2] px-5 text-[16px] font-medium tracking-[0.4px] text-gray-900 transition-colors hover:bg-[#E8E8EC]"
      >
        Отменить
      </button>
    </div>
  );

  const pickerBodyDesktop = (
    <div className="flex w-full flex-col">
      <div className="flex gap-0 px-0 pt-2">
        {presetsList}
        <div className="flex min-w-0 flex-1 gap-0">
          <div className="flex min-w-0 flex-1 flex-col gap-3 border-l border-[#F0F0F2] pb-2 pt-0">
            {dateField({
              label: 'Начало',
              value: startInput,
              onChange: setStartInput,
              ariaLabel: 'Дата начала',
            })}
            <div className="px-2">{renderMonthGrid(viewMonth)}</div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3 border-l border-[#F0F0F2] pb-2 pt-0">
            {dateField({
              label: 'Конец',
              value: endInput,
              onChange: setEndInput,
              ariaLabel: 'Дата конца',
            })}
            <div className="px-2">{renderMonthGrid(rightMonth)}</div>
          </div>
        </div>
      </div>
      <div className="border-t border-[#F0F0F2]">{footerActions}</div>
    </div>
  );

  const pickerBodyMobile = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1" role="radiogroup" aria-label={t('selectPeriod')}>
        {FINANCE_RANGE_PRESETS().map((preset) => {
          const active = draftPreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => selectPreset(preset.id)}
              className="flex h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-left text-[15px] font-medium text-gray-900 active:bg-[#F2F2F7]"
            >
              <RitmRadioMark selected={active} />
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {dateField({
          label: 'Начало',
          value: startInput,
          onChange: setStartInput,
          ariaLabel: 'Дата начала',
        })}
        {dateField({
          label: 'Конец',
          value: endInput,
          onChange: setEndInput,
          ariaLabel: 'Дата конца',
        })}
      </div>
      {renderMonthGrid(viewMonth)}
      {footerActions}
    </div>
  );

  const pickerBody = useSheet ? pickerBodyMobile : pickerBodyDesktop;

  const isFiltered = value.kind !== 'all';
  const periodLabel = formatFinancePeriodLabel(value);

  return (
    <div className={`relative ${appearance === 'field' ? 'w-full min-w-[220px]' : 'w-max'}`} ref={rootRef}>
      {appearance === 'field' ? (
        <div
          className={`flex h-9 w-full items-center gap-1 overflow-hidden rounded-[10px] bg-[#F6F6F8] p-1 transition-colors ${
            open ? 'bg-[#EEEEF1]' : 'hover:bg-[#EEEEF1]'
          }`}
        >
          <button
            type="button"
            aria-label="Период"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={openPicker}
            className="flex min-w-0 flex-1 items-center px-3 py-1 text-left"
          >
            <span
              className={`truncate text-sm font-medium tracking-[0.3px] text-gray-900 ${
                isFiltered ? '' : 'opacity-40'
              }`}
            >
              {periodLabel}
            </span>
          </button>
          {isFiltered ? (
            <button
              type="button"
              aria-label="Сбросить период"
              data-testid="form-field-clear"
              onClick={(event) => {
                event.stopPropagation();
                onChange({ kind: 'all' });
                setOpen(false);
              }}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-gray-900 transition-colors hover:bg-[#E8E8EC]"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Открыть календарь"
            onClick={openPicker}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#F0F0F2] text-gray-900 transition-colors hover:bg-[#E8E8EC]"
          >
            <RitmIconCalendar className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div
          className={
            isFiltered
              ? `inline-flex w-max items-center justify-between gap-1 whitespace-nowrap border-0 bg-black text-white transition-colors hover:bg-[#1A1A1A] ${
                  size === 'sm'
                    ? 'h-7 rounded-[10px] py-0 pl-2.5 pr-1 text-xs font-medium'
                    : 'h-9 rounded-[10px] py-0 pl-3 pr-1.5 text-sm font-medium'
                }`
              : `${ritmChipsActionClass(size)} ${open ? ritmChipsActionOpenClass(size) : ''}`
          }
        >
          <button
            type="button"
            aria-label="Период"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={openPicker}
            className={`inline-flex min-w-0 items-center gap-1 text-left ${
              isFiltered ? 'pr-1' : 'w-full justify-between'
            }`}
          >
            <span className={`inline-flex min-w-0 items-center ${size === 'sm' ? 'gap-1' : 'gap-1.5'}`}>
              <Calendar
                className={`${size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} shrink-0 ${
                  isFiltered ? 'text-white/70' : 'text-gray-400'
                }`}
                aria-hidden
              />
              <span className="truncate">{periodLabel}</span>
            </span>
            {!isFiltered ? (
              <ChevronDown
                className={`${ritmChipsChevronClass(size)} ${open ? 'rotate-180' : ''}`}
                aria-hidden
              />
            ) : null}
          </button>
          {isFiltered ? (
            <button
              type="button"
              aria-label="Сбросить период"
              onClick={() => {
                onChange({ kind: 'all' });
                setOpen(false);
              }}
              className={`${RITM_SELECT_CLEAR_BTN_CLASS} ${size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'}`}
            >
              <X className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'} aria-hidden />
            </button>
          ) : null}
        </div>
      )}

      {useSheet ? (
        <MobileSheet
          open={open}
          onClose={cancelPicker}
          title="Период"
          container={sheetContainer}
        >
          <div className="rounded-2xl bg-white p-3">{pickerBody}</div>
        </MobileSheet>
      ) : open && menuPos
        ? createPortal(
            <div
              ref={dialogRef}
              role="dialog"
              aria-label="Выбрать период"
              style={{ top: menuPos.top, left: menuPos.left }}
              className="fixed z-[200] w-[min(977px,calc(100vw-2rem))] overflow-hidden rounded-[16px] border border-[#F0F0F2] bg-white shadow-[0_12px_40px_rgba(0,0,0,0.14)]"
            >
              {pickerBody}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function formatFinanceDayHeading(date: Date, showYear = false): string {
  return formatFinanceDayHeadingLocale(date, showYear);
}

function financeDayKey(value: string): string {
  const date = parseFinanceDate(value);
  if (!date) return 'unknown';
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function financeMonthKeyFromDayKey(dayKey: string): string {
  const parts = dayKey.split('-');
  if (parts.length < 2) return dayKey;
  return `${parts[0]}-${parts[1]}`;
}

function FinanceMonthGroups<T>({
  rows,
  sourceRows,
  period,
  colSpan,
  amountSuffix,
  getDate,
  getAmount,
  rowKey,
  renderRow,
  groupMonths,
  renderMonthHeader,
}: {
  rows: T[];
  sourceRows: T[];
  period: FinancePeriod;
  colSpan: number;
  amountSuffix: string;
  getDate: (row: T) => string;
  getAmount: (row: T) => number;
  rowKey: (row: T) => string;
  renderRow: (row: T) => React.ReactNode;
  /** @deprecated Дневные группы всегда — и при «все», и при выбранном периоде */
  groupMonths?: boolean;
  renderMonthHeader?: (args: { key: string; title: string; total: number }) => React.ReactNode;
}) {
  const { t, locale } = useFinanceLocale();
  void groupMonths;
  void period;

  const totals = new Map<string, number>();
  for (const row of sourceRows) {
    const key = financeDayKey(getDate(row));
    totals.set(key, (totals.get(key) ?? 0) + getAmount(row));
  }

  const titles = new Map<string, string>();
  let previousYear: number | null = null;
  for (const row of rows) {
    const key = financeDayKey(getDate(row));
    if (titles.has(key)) continue;
    const date = parseFinanceDate(getDate(row));
    if (!date) {
      titles.set(key, t('noDate'));
      continue;
    }
    const year = date.getFullYear();
    const showYear = previousYear != null && year !== previousYear;
    titles.set(key, formatFinanceDayHeading(date, showYear));
    previousYear = year;
  }
  void locale;

  let previousKey: string | null = null;
  return (
    <>
      {rows.map((row) => {
        const key = financeDayKey(getDate(row));
        const showDay = key !== previousKey;
        const separateFromPrevious = showDay && previousKey !== null;
        previousKey = key;
        const title = titles.get(key) ?? t('noDate');
        const total = totals.get(key) ?? 0;
        return (
          <React.Fragment key={rowKey(row)}>
            {showDay ? (
              <tr data-month-heading>
                <td colSpan={colSpan} className={separateFromPrevious ? 'px-4 pb-2 pt-6' : 'px-4 py-2'}>
                  {renderMonthHeader ? (
                    renderMonthHeader({ key, title, total })
                  ) : (
                    <div className="flex items-center gap-[5px] pt-3 text-sm font-semibold tracking-[0.3px] text-gray-900">
                      <span>{title}:</span>
                      <span className="whitespace-nowrap tabular-nums">
                        {formatFinanceNumber(total)} {amountSuffix}
                      </span>
                    </div>
                  )}
                </td>
              </tr>
            ) : null}
            {renderRow(row)}
          </React.Fragment>
        );
      })}
    </>
  );
}

type MobileOp = {
  key: string;
  date: string;
  amount: number;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  amountLabel: string;
  /** Серая подпись под суммой — откуда списание */
  amountCaption?: string;
  amountTone?: 'default' | 'positive' | 'muted';
  badge?: React.ReactNode;
  details: { label: string; value: React.ReactNode }[];
};

function MobileOpIcon({
  Icon,
  circle = 'bg-[#F2F2F7] text-gray-600',
}: {
  Icon: React.ComponentType<{ className?: string }>;
  circle?: string;
}) {
  return (
    <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${circle}`}>
      <Icon className="h-[18px] w-[18px]" aria-hidden />
    </span>
  );
}

const MOBILE_AMOUNT_TONE: Record<NonNullable<MobileOp['amountTone']>, string> = {
  default: 'text-gray-900',
  positive: 'text-[#12A150]',
  muted: 'text-gray-400',
};

/** Банковская лента: дни с итогом, белый список; тап — детали */
function FinanceMobileOpsList({
  ops,
  amountSuffix,
  onOpen,
  emptyHint,
  periodEmpty,
  onResetPeriod,
}: {
  ops: MobileOp[];
  amountSuffix: string;
  onOpen: (op: MobileOp) => void;
  emptyHint?: string;
  periodEmpty?: boolean;
  onResetPeriod?: () => void;
}) {
  const { t, locale } = useFinanceLocale();
  void locale;
  if (ops.length === 0) {
    if (periodEmpty && onResetPeriod) {
      return (
        <div className="rounded-2xl bg-white">
          <FinancePeriodEmptyState onReset={onResetPeriod} />
        </div>
      );
    }
    return (
      <div className="rounded-2xl bg-white px-4 py-10 text-center">
        <p className="mb-0 text-[15px] font-medium text-gray-900">{t('nothingFound')}</p>
        <p className="mb-0 mt-1 text-[13px] text-gray-500">
          {emptyHint ?? t('emptyOps')}
        </p>
      </div>
    );
  }

  const groups: { key: string; title: string; total: number; ops: MobileOp[] }[] = [];
  let previousYear: number | null = null;
  const currentYear = new Date().getFullYear();
  for (const op of ops) {
    const key = financeDayKey(op.date);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      const date = parseFinanceDate(op.date);
      let title = t('noDate');
      if (date) {
        const year = date.getFullYear();
        // Без года внутри текущего года. Год — на первом дне прошлого года
        // (в начале ленты или при переходе через границу лет).
        const showYear =
          (previousYear == null && year !== currentYear) ||
          (previousYear != null && year !== previousYear);
        title = formatFinanceDayHeading(date, showYear);
        previousYear = year;
      }
      group = { key, title, total: 0, ops: [] };
      groups.push(group);
    }
    group.total += op.amount;
    group.ops.push(op);
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <section key={group.key}>
          <div className="mb-1.5 flex items-baseline justify-between">
            <h3 className="mb-0 text-[15px] font-semibold text-gray-900">{group.title}</h3>
            <span className="text-[13px] tabular-nums text-gray-500">
              {formatFinanceMoney(group.total)}
            </span>
          </div>
          <div className="-mx-3 overflow-hidden">
            {group.ops.map((op, index) => (
              <button
                key={op.key}
                type="button"
                onClick={() => onOpen(op)}
                className={`flex w-full items-center gap-3 px-3 py-3 text-left transition-colors active:bg-[#F2F2F7] ${
                  index > 0 ? 'border-t border-gray-100' : ''
                }`}
              >
                {op.icon}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium leading-5 text-gray-900">{op.title}</span>
                  {op.subtitle ? (
                    <span className="mt-0.5 block truncate text-[13px] leading-[18px] text-gray-500">
                      {op.subtitle}
                    </span>
                  ) : null}
                </span>
                <span className="flex shrink-0 flex-col items-end gap-0.5">
                  <span
                    className={`text-[15px] font-semibold tabular-nums leading-5 ${
                      MOBILE_AMOUNT_TONE[op.amountTone ?? 'default']
                    }`}
                  >
                    {op.amountLabel}
                  </span>
                  {op.amountCaption ? (
                    <span className="max-w-[7.5rem] truncate text-[12px] leading-4 text-gray-500">
                      {op.amountCaption}
                    </span>
                  ) : null}
                  {op.badge}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Шторка снизу внутри экрана телефона */
function MobileSheet({
  open,
  onClose,
  title,
  container,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  container: HTMLElement | null;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  if (!open) return null;
  const sheet = (
    <div className={`${container ? 'absolute' : 'fixed'} inset-0 z-[150] flex flex-col justify-end`}>
      <button
        type="button"
        aria-label="Закрыть"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <div
        role="dialog"
        aria-label={title}
        className="relative flex max-h-[88%] flex-col rounded-t-[28px] bg-[#F6F6F8] shadow-[0_-8px_32px_rgba(0,0,0,0.18)]"
      >
        <div className="flex justify-center pt-2">
          <span className="h-1 w-9 rounded-full bg-gray-300" aria-hidden />
        </div>
        <div className="flex items-center justify-between px-4 pb-2 pt-2">
          <h2 className="mb-0 text-[17px] font-semibold text-gray-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#E9E9EE] text-gray-600"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>
        {footer ? <div className="border-t border-gray-200/70 bg-[#F6F6F8] px-4 pb-6 pt-3">{footer}</div> : null}
      </div>
    </div>
  );
  return createPortal(sheet, container ?? document.body);
}

const FINANCE_IPHONE_PREVIEW_KEY = 'finance_iphone_preview_v1';
/** iPhone 14 / 15 — CSS-пиксели */
const IPHONE_PREVIEW = { label: 'iPhone 14', width: 390, height: 844 } as const;

function readFinanceIphonePreview(): boolean {
  try {
    return sessionStorage.getItem(FINANCE_IPHONE_PREVIEW_KEY) === '1';
  } catch {
    return false;
  }
}

function writeFinanceIphonePreview(on: boolean) {
  try {
    sessionStorage.setItem(FINANCE_IPHONE_PREVIEW_KEY, on ? '1' : '0');
  } catch {
    /* ignore */
  }
}

const FinancePage: React.FC<{ hideDemoControls?: boolean }> = ({
  hideDemoControls = false,
}) => {
  const { t, locale } = useFinanceLocale();
  void locale;
  const [mainTab] = useState<'my_money' | 'bonuses'>('my_money');
  const [iphonePreview, setIphonePreview] = useState(() =>
    hideDemoControls ? false : readFinanceIphonePreview(),
  );
  const [simDemoOpen, setSimDemoOpen] = useState(false);
  const mobile = iphonePreview;
  const [phoneScreenEl, setPhoneScreenEl] = useState<HTMLDivElement | null>(null);
  const [phoneScrollEl, setPhoneScrollEl] = useState<HTMLDivElement | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [mobileOp, setMobileOp] = useState<MobileOp | null>(null);
  const balanceSpend = useBalanceSpend();
  const asideWidthClass = 'lg:w-[340px]';
  const [bufferSubTab, setBufferSubTab] = useState<'accrued' | 'spent'>('accrued');
  const [historySection, setHistorySection] = useState<'campaigns' | 'account' | 'balance' | 'bonuses'>(
    'campaigns',
  );
  const [campaignSubTab, setCampaignSubTab] = useState<'expenses' | 'campaign_topups' | 'pending_refunds'>(
    'expenses',
  );
  const [period, setPeriod] = useState<FinancePeriod>({ kind: 'all' });
  const [channels, setChannels] = useState<FinanceChannel[]>([]);
  const [mediaBillings, setMediaBillings] = useState<MediaBilling[]>([]);
  const [sources, setSources] = useState<string[]>([]);
  const { profileId } = useProfile();
  const specialContractor = isSpecialContractorProfile(profileId);
  const expenseSourceOptions = useMemo(() => {
    if (specialContractor) {
      if (channels.length === 0) return SPECIAL_CONTRACTOR_EXPENSE_SOURCES;
      return SPECIAL_CONTRACTOR_EXPENSE_SOURCES.filter((source) => {
        const contract = CONTRACT_BY_SOURCE[source];
        return contract ? channels.includes(contract.channel) : channels.includes('promotion');
      });
    }
    // Только Wibes: свои источники. Иначе базовые Счёт / Баланс / Промо бонусы —
    // без дубля «Промо-бонусы» и лишнего «Бонусы» из WIBES_EXPENSE_SOURCES.
    const onlyWibes = channels.length === 1 && channels[0] === 'wibes';
    if (onlyWibes) return [...WIBES_EXPENSE_SOURCES];
    return [...EXPENSE_SOURCES];
  }, [channels, specialContractor]);
  const channelOptions = specialContractor
    ? SPECIAL_CONTRACTOR_CHANNEL_OPTIONS()
    : FINANCE_CHANNEL_OPTIONS();
  const historySectionOptions = (labels: { campaigns: string; account: string; bonuses: string }) => [
    { value: 'campaigns', label: labels.campaigns },
    ...(specialContractor ? [] : [{ value: 'account', label: labels.account }]),
    { value: 'bonuses', label: specialContractor ? 'Истёкшие бонусы' : labels.bonuses },
  ];
  const onlyWibesChannel = channels.length === 1 && channels[0] === 'wibes';
  const [topupStatus, setTopupStatus] = useState<'all' | TopupStatus>('all');
  const [topupMethods, setTopupMethods] = useState<TopupMethod[]>([]);
  const [refundFundsFilter, setRefundFundsFilter] = useState<'all' | PendingRefundFunds>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleExpenseCount, setVisibleExpenseCount] = useState(EXPENSE_PAGE_SIZE);
  const expenseSentinelRef = useRef<HTMLDivElement>(null);
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const [tableScrollEl, setTableScrollEl] = useState<HTMLDivElement | null>(null);
  const tableScrollRefCb = (node: HTMLDivElement | null) => {
    tableScrollRef.current = node;
    setTableScrollEl(node);
  };
  const observerRoot = mobile ? phoneScrollEl : tableScrollEl;
  const [visibleTopupCount, setVisibleTopupCount] = useState(EXPENSE_PAGE_SIZE);
  const topupSentinelRef = useRef<HTMLDivElement>(null);
  const isPendingRefunds = historySection === 'campaigns' && campaignSubTab === 'pending_refunds';
  const isTopups = historySection === 'account';
  const isBufferHistory = historySection === 'balance';
  const isExpenses = historySection === 'campaigns' && campaignSubTab === 'expenses';
  const isCampaignTopups = historySection === 'campaigns' && campaignSubTab === 'campaign_topups';
  const isExpiredBonuses = historySection === 'bonuses';
  const isCampaigns = historySection === 'campaigns';
  const setFinancePeriod = (next: FinancePeriod) => {
    setPeriod(next);
    setVisibleExpenseCount(EXPENSE_PAGE_SIZE);
    setVisibleTopupCount(EXPENSE_PAGE_SIZE);
  };
  const resetFinancePeriod = () => setFinancePeriod({ kind: 'all' });

  useEffect(() => {
    setChannels([]);
    setSources([]);
    setMediaBillings([]);
    setVisibleExpenseCount(EXPENSE_PAGE_SIZE);
    setVisibleTopupCount(EXPENSE_PAGE_SIZE);
    if (specialContractor) {
      setHistorySection((section) => (section === 'account' || section === 'balance' ? 'campaigns' : section));
      setCampaignSubTab('expenses');
    }
  }, [specialContractor]);

  const filteredRows = (specialContractor ? SPECIAL_CONTRACTOR_EXPENSES : DEMO_EXPENSES).filter((row) => {
    if (channels.length > 0 && !channels.includes(row.channel)) return false;
    if (specialContractor && mediaBillings.length > 0 && row.channel === 'media') {
      const contract = CONTRACT_BY_SOURCE[row.source];
      if (!contract?.mediaBilling || !mediaBillings.includes(contract.mediaBilling)) return false;
    }
    if (sources.length > 0 && !sources.includes(row.source)) return false;
    if (!dateInPeriod(row.debitDate, period)) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      String(row.campaignId).includes(q) ||
      row.campaignName.toLowerCase().includes(q) ||
      row.campaignType.toLowerCase().includes(q) ||
      row.source.toLowerCase().includes(q) ||
      (row.documentNo == null ? 'в обработке'.includes(q) : String(row.documentNo).includes(q))
    );
  });

  const visibleExpenses = filteredRows.slice(0, visibleExpenseCount);
  const hasMoreExpenses = visibleExpenseCount < filteredRows.length;

  useEffect(() => {
    const node = expenseSentinelRef.current;
    if (!node || !hasMoreExpenses || isPendingRefunds || isTopups || isExpiredBonuses || isCampaignTopups) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setVisibleExpenseCount((count) => Math.min(count + EXPENSE_PAGE_SIZE, filteredRows.length));
      },
      { root: observerRoot, rootMargin: '280px 0px', threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [
    filteredRows.length,
    hasMoreExpenses,
    isPendingRefunds,
    isTopups,
    isExpiredBonuses,
    isCampaignTopups,
    visibleExpenseCount,
    observerRoot,
  ]);
  const periodTotal = filteredRows.reduce((sum, row) => sum + row.amountRub, 0);

  const filteredCampaignTopups = DEMO_CAMPAIGN_TOPUPS.filter((row) => {
    if (channels.length > 0 && !channels.includes(row.channel)) return false;
    if (sources.length > 0 && !sources.includes(row.source)) return false;
    if (!dateInPeriod(row.date, period)) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      String(row.campaignId).includes(q) ||
      row.campaignName.toLowerCase().includes(q) ||
      row.campaignType.toLowerCase().includes(q) ||
      row.source.toLowerCase().includes(q) ||
      FINANCE_CHANNEL_LABEL[row.channel].toLowerCase().includes(q)
    );
  });
  const campaignTopupTotal = filteredCampaignTopups.reduce((sum, row) => sum + row.amountRub, 0);
  const visibleCampaignTopups = filteredCampaignTopups.slice(0, visibleExpenseCount);
  const hasMoreCampaignTopups = visibleExpenseCount < filteredCampaignTopups.length;

  useEffect(() => {
    const node = expenseSentinelRef.current;
    if (!node || !hasMoreCampaignTopups || !isCampaignTopups) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setVisibleExpenseCount((count) =>
          Math.min(count + EXPENSE_PAGE_SIZE, filteredCampaignTopups.length),
        );
      },
      { root: observerRoot, rootMargin: '280px 0px', threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [
    filteredCampaignTopups.length,
    hasMoreCampaignTopups,
    isCampaignTopups,
    visibleExpenseCount,
    observerRoot,
  ]);

  const filteredTopups = DEMO_TOPUPS.filter((row) => {
    if (!dateInPeriod(row.date, period)) return false;
    if (topupStatus !== 'all' && row.status !== topupStatus) return false;
    if (topupMethods.length > 0 && !topupMethods.includes(row.method)) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const method = row.method.toLowerCase().includes(q);
    const status = TOPUP_STATUS_LABEL[row.status].toLowerCase().includes(q);
    const date = row.date.includes(q);
    const amount = String(row.amountRub).includes(q);
    const inn = row.inn.includes(q);
    return method || status || date || amount || inn;
  });
  const topupTotal = filteredTopups.reduce((sum, row) => sum + row.amountRub, 0);
  const visibleTopups = filteredTopups.slice(0, visibleTopupCount);
  const hasMoreTopups = visibleTopupCount < filteredTopups.length;

  useEffect(() => {
    const node = topupSentinelRef.current;
    if (!node || !hasMoreTopups || !isTopups) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setVisibleTopupCount((count) => Math.min(count + EXPENSE_PAGE_SIZE, filteredTopups.length));
      },
      { root: observerRoot, rootMargin: '280px 0px', threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [filteredTopups.length, hasMoreTopups, isTopups, visibleTopupCount, observerRoot]);

  const filteredPendingRefunds = DEMO_PENDING_REFUNDS.filter((row) => {
    if (channels.length > 0 && !channels.includes(row.channel)) return false;
    if (refundFundsFilter !== 'all' && row.funds !== refundFundsFilter) return false;
    if (!dateInPeriod(row.finishedAt, period)) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      String(row.campaignId).includes(q) ||
      row.campaignName.toLowerCase().includes(q) ||
      row.campaignType.toLowerCase().includes(q) ||
      PENDING_REFUND_FUNDS_LABEL[row.funds].toLowerCase().includes(q)
    );
  });
  const pendingRefundTotal = filteredPendingRefunds.reduce((sum, row) => sum + row.amountRub, 0);

  const filteredBufferAccruals = DEMO_BUFFER_ACCRUALS.filter((row) => {
    if (!dateInPeriod(row.date, period)) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      row.date.includes(q) ||
      row.periodLabel.toLowerCase().includes(q) ||
      row.periodStart.includes(q) ||
      row.periodEnd.includes(q) ||
      String(row.amountRub).includes(q)
    );
  });

  const filteredExpiredBonuses = DEMO_EXPIRED_BONUSES.filter((row) => {
    if (channels.length > 0 && !channels.includes(row.channel)) return false;
    if (!dateInPeriod(row.endsAt, period)) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      String(row.campaignId).includes(q.replace(/\s/g, '')) ||
      row.campaignName.toLowerCase().includes(q) ||
      FINANCE_CHANNEL_LABEL[row.channel].toLowerCase().includes(q)
    );
  });
  const expiredBonusTotal = filteredExpiredBonuses.reduce((sum, row) => sum + row.amountB, 0);

  const filteredBonuses = DEMO_BONUS_ACCRUALS.filter((row) => dateInPeriod(row.date, period));

  const filteredBufferSpends = DEMO_BUFFER_SPENDS.filter((row) => {
    if (!dateInPeriod(row.date, period)) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      row.date.includes(q) ||
      row.periodLabel.toLowerCase().includes(q) ||
      row.periodStart.includes(q) ||
      row.periodEnd.includes(q) ||
      String(row.amountRub).includes(q)
    );
  });

  const bufferSubTabClass = (active: boolean) =>
    `h-7 rounded-lg px-2.5 text-sm font-medium transition-colors ${
      active ? 'bg-[#F0F0F2] text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
    }`;

  const resetPaging = () => {
    setVisibleExpenseCount(EXPENSE_PAGE_SIZE);
    setVisibleTopupCount(EXPENSE_PAGE_SIZE);
  };

  const changeHistorySection = (value: 'campaigns' | 'account' | 'balance' | 'bonuses') => {
    setHistorySection(value);
    setSources([]);
    resetPaging();
    if (value === 'campaigns') setCampaignSubTab('expenses');
    if (value === 'balance') setBufferSubTab('accrued');
  };

  const changeChannels = (next: string[]) => {
    const typed = next as FinanceChannel[];
    setChannels(typed);
    if (!typed.includes('media')) {
      setMediaBillings([]);
    }
    setSources([]);
    resetPaging();
  };

  const expenseOp = (row: ExpenseRow): MobileOp => {
    const icon = EXPENSE_SOURCE_ICON[row.source as keyof typeof EXPENSE_SOURCE_ICON];
    const contract = CONTRACT_BY_SOURCE[row.source];
    return {
      key: row.id ?? `${row.campaignId}-${row.debitDate}-${row.source}-${row.amountRub}`,
      date: row.debitDate,
      amount: row.amountRub,
      icon: contract ? (
        <MobileOpIcon
          Icon={Briefcase}
          circle={contract.channel === 'media' ? 'bg-[#F3E8FF] text-[#9A41FE]' : 'bg-[#E8F1FF] text-[#007AFF]'}
        />
      ) : (
        <MobileOpIcon Icon={icon?.Icon ?? Wallet} circle={icon?.circle} />
      ),
      title: localizeDemoCampaignName(row.campaignName),
      subtitle: `ID ${row.campaignId} · ${FINANCE_CHANNEL_LABEL[row.channel]}`,
      amountLabel: `−${formatFinanceMoney(row.amountRub)}`,
      amountCaption: CONTRACT_BY_SOURCE[row.source]
        ? contractFullName(CONTRACT_BY_SOURCE[row.source])
        : row.source,
      badge: row.isCorrection ? (
        <span className="text-[11px] text-gray-400">Корректировка</span>
      ) : undefined,
      details: [
        { label: 'Кампания', value: row.campaignName },
        { label: 'ID кампании', value: <span className="tabular-nums">{row.campaignId}</span> },
        { label: 'Тип', value: row.campaignType },
        { label: 'Канал', value: FINANCE_CHANNEL_LABEL[row.channel] },
        { label: 'Дата списания', value: row.debitDate },
        { label: 'Источник', value: <ExpenseSourceLabel source={row.source} /> },
        { label: 'Номер документа', value: <CopyDocumentNo value={row.documentNo} /> },
      ],
    };
  };

  const mobileView: { ops: MobileOp[]; suffix: string; hasMore: boolean; sentinel: 'expense' | 'topup' | null } =
    (() => {
      if (isBufferHistory) {
        const rows = bufferSubTab === 'accrued' ? filteredBufferAccruals : filteredBufferSpends;
        return {
          suffix: getFinanceCurrencySymbol(),
          hasMore: false,
          sentinel: null,
          ops: rows.map((row) => {
            const spent = 'commissionPercent' in row;
            return {
              key: row.id,
              date: row.date,
              amount: row.amountRub,
              icon: <MobileOpIcon Icon={Coins} circle="bg-[#63616C] text-white" />,
              title: spent ? 'Списание с баланса' : 'Начисление на баланс',
              subtitle: `За ${row.periodLabel}`,
              amountLabel: `${spent ? '−' : '+'}${formatFinanceMoney(row.amountRub)}`,
              amountTone: spent ? 'default' : 'positive',
              details: [
                { label: spent ? 'Дата списания' : 'Дата начисления', value: row.date },
                { label: 'За период', value: row.periodLabel },
                ...(spent
                  ? [{ label: 'Комиссия', value: `${(row as { commissionPercent: number }).commissionPercent}%` }]
                  : []),
              ],
            } satisfies MobileOp;
          }),
        };
      }
      if (isTopups) {
        return {
          suffix: getFinanceCurrencySymbol(),
          hasMore: hasMoreTopups,
          sentinel: 'topup' as const,
          ops: visibleTopups.map((row) => {
            const icon = TOPUP_METHOD_ICON[row.method];
            const failed = row.status === 'failed';
            return {
              key: row.id,
              date: row.date,
              amount: failed ? 0 : row.amountRub,
              icon: <MobileOpIcon Icon={icon.Icon} circle={icon.circle} />,
              title: row.method,
              subtitle: row.time ? `${row.time} · ИНН ${row.inn}` : `ИНН ${row.inn}`,
              amountLabel: formatTopupAmount(row.amountRub, row.status),
              amountTone: failed || row.status === 'processing' || row.status === 'created' ? 'muted' : 'positive',
              badge: <TopupStatusBadge status={row.status} />,
              details: [
                { label: 'Источник', value: <TopupMethodLabel method={row.method} time={row.time} /> },
                { label: 'Статус', value: <TopupStatusBadge status={row.status} /> },
                { label: 'ИНН плательщика', value: <span className="tabular-nums">{row.inn}</span> },
              ],
            } satisfies MobileOp;
          }),
        };
      }
      if (isExpiredBonuses) {
        return {
          suffix: 'B',
          hasMore: false,
          sentinel: null,
          ops: filteredExpiredBonuses.map((row) => ({
            key: row.id,
            date: row.endsAt,
            amount: row.amountB,
            icon: <MobileOpIcon Icon={Gift} circle="bg-[#F3E8FF] text-[#9A41FE]" />,
            title: localizeDemoCampaignName(row.campaignName),
            subtitle: `ID ${row.campaignId} · ${FINANCE_CHANNEL_LABEL[row.channel]}${
              row.expiredTime ? ` · ${row.expiredTime}` : ''
            }`,
            amountLabel: `${fmtRub(row.amountB)} B`,
            details: [
              { label: 'Кампания', value: row.campaignName },
              { label: 'ID кампании', value: <span className="tabular-nums">{row.campaignId}</span> },
              { label: 'Канал', value: FINANCE_CHANNEL_LABEL[row.channel] },
              { label: 'Дата истечения', value: row.endsAt },
              ...(row.expiredTime ? [{ label: 'Время', value: row.expiredTime }] : []),
            ],
          })),
        };
      }
      if (isPendingRefunds) {
        return {
          suffix: getFinanceCurrencySymbol(),
          hasMore: false,
          sentinel: null,
          ops: filteredPendingRefunds.map((row) => ({
            key: String(row.campaignId),
            date: row.finishedAt,
            amount: row.amountRub,
            icon: <MobileOpIcon Icon={Coins} />,
            title: localizeDemoCampaignName(row.campaignName),
            subtitle: `${localizeCampaignType(row.campaignType)} · ${PENDING_REFUND_FUNDS_LABEL[row.funds]}`,
            amountLabel: `+${formatFinanceMoney(row.amountRub)}`,
            badge: <RefundStatusBadge status={row.status} />,
            details: [
              { label: 'Кампания', value: row.campaignName },
              { label: 'ID кампании', value: <span className="tabular-nums">{row.campaignId}</span> },
              { label: 'Тип', value: row.campaignType },
              { label: 'Куда вернём', value: PENDING_REFUND_FUNDS_LABEL[row.funds] },
              { label: 'Дата завершения', value: row.finishedAt },
              { label: 'Статус', value: <RefundStatusBadge status={row.status} /> },
              { label: 'Срок возврата', value: '≈ 5–7 дней' },
            ],
          })),
        };
      }
      if (isCampaignTopups) {
        return {
          suffix: getFinanceCurrencySymbol(),
          hasMore: hasMoreCampaignTopups,
          sentinel: 'expense' as const,
          ops: visibleCampaignTopups.map((row) => {
            const icon = EXPENSE_SOURCE_ICON[row.source as keyof typeof EXPENSE_SOURCE_ICON];
            return {
              key: row.id,
              date: row.date,
              amount: row.amountRub,
              icon: <MobileOpIcon Icon={icon?.Icon ?? Wallet} circle={icon?.circle} />,
              title: localizeDemoCampaignName(row.campaignName),
              subtitle: `ID ${row.campaignId} · ${FINANCE_CHANNEL_LABEL[row.channel]}`,
              amountLabel: `${formatFinanceMoney(row.amountRub)}`,
              amountCaption: row.source,
              details: [
                { label: 'Кампания', value: row.campaignName },
                { label: 'ID кампании', value: <span className="tabular-nums">{row.campaignId}</span> },
                { label: 'Канал', value: FINANCE_CHANNEL_LABEL[row.channel] },
                { label: 'Дата пополнения', value: row.date },
                { label: 'Источник', value: <ExpenseSourceLabel source={row.source} /> },
              ],
            } satisfies MobileOp;
          }),
        };
      }
      return {
        suffix: getFinanceCurrencySymbol(),
        hasMore: hasMoreExpenses,
        sentinel: 'expense' as const,
        ops: visibleExpenses.map(expenseOp),
      };
    })();

  const historyListEmpty = isBufferHistory
    ? (bufferSubTab === 'accrued' ? filteredBufferAccruals : filteredBufferSpends).length === 0
    : isPendingRefunds
      ? filteredPendingRefunds.length === 0
      : isTopups
        ? filteredTopups.length === 0
        : isExpiredBonuses
          ? filteredExpiredBonuses.length === 0
          : isCampaignTopups
            ? filteredCampaignTopups.length === 0
            : filteredRows.length === 0;
  const showPeriodEmpty = period.kind !== 'all' && historyListEmpty;

  const mobileToolbar = (
    <div className="mt-3 space-y-3">
      <div className="relative w-full">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          aria-hidden
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            resetPaging();
          }}
          placeholder={t('search')}
          aria-label={t('search')}
          className="h-9 w-full rounded-xl border border-transparent bg-[#F6F6F8] py-2 pl-9 pr-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-black"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="shrink-0">
          <FinancePeriodPicker
            value={period}
            onChange={setFinancePeriod}
            size="sm"
            presentation="sheet"
            sheetContainer={phoneScreenEl}
          />
        </div>
        <FinanceDropdown
          size="sm"
          presentation="sheet"
          sheetContainer={phoneScreenEl}
          aria-label={t('historyType')}
          value={
            historySection === 'account'
              ? 'account'
              : historySection === 'bonuses'
                ? 'bonuses'
                : 'campaigns'
          }
          onChange={(value) => {
            const next = value as 'campaigns' | 'account' | 'bonuses';
            changeHistorySection(next);
            if (next === 'campaigns') setCampaignSubTab('expenses');
          }}
          className="shrink-0"
          removable={false}
          options={historySectionOptions({
            campaigns: t('campaignCharges'),
            account: t('accountTopups'),
            bonuses: t('expiredBonuses'),
          })}
        />
        {isPendingRefunds ? (
          <FinanceDropdown
            size="sm"
            presentation="sheet"
            sheetContainer={phoneScreenEl}
            clearValue="all"
            aria-label="Тип возврата"
            value={refundFundsFilter}
            onChange={(value) => setRefundFundsFilter(value as 'all' | PendingRefundFunds)}
            className="shrink-0"
            options={[
              { value: 'all', label: 'Тип возврата' },
              { value: 'balance', label: PENDING_REFUND_FUNDS_LABEL.balance },
              { value: 'bonuses', label: PENDING_REFUND_FUNDS_LABEL.bonuses },
            ]}
          />
        ) : isTopups ? (
          <>
            <div className="shrink-0">
              <TopupStatusFilter
                size="sm"
                presentation="sheet"
                sheetContainer={phoneScreenEl}
                clearValue="all"
                value={topupStatus}
                onChange={(value) => {
                  setTopupStatus(value);
                  resetPaging();
                }}
              />
            </div>
            <FinanceMultiDropdown
              size="sm"
              presentation="sheet"
              sheetContainer={phoneScreenEl}
              aria-label={t('source')}
              placeholder={t('allSources')}
              values={topupMethods}
              onChange={(next) => {
                setTopupMethods(next as TopupMethod[]);
                resetPaging();
              }}
              className="shrink-0"
              options={TOPUP_METHODS.map((method) => ({ value: method, label: method }))}
            />
          </>
        ) : null}
        {isExpiredBonuses ? (
          <FinanceMultiDropdown
            size="sm"
            presentation="sheet"
            sheetContainer={phoneScreenEl}
            aria-label={t('channel')}
            placeholder={t('allChannels')}
            values={channels}
            onChange={changeChannels}
            className="shrink-0"
            options={channelOptions.map((item) => ({
              value: item.id,
              label: item.label,
            }))}
          />
        ) : isExpenses || isCampaignTopups ? (
          <>
            <FinanceMultiDropdown
              size="sm"
              presentation="sheet"
              sheetContainer={phoneScreenEl}
              aria-label={t('channel')}
              placeholder={t('allChannels')}
              values={channels}
              onChange={changeChannels}
              className="shrink-0"
              options={channelOptions.map((item) => ({
                value: item.id,
                label: item.label,
              }))}
            />
            <FinanceMultiDropdown
              size="sm"
              presentation="sheet"
              sheetContainer={phoneScreenEl}
              aria-label={isCampaignTopups ? t('source') : t('chargeSource')}
              placeholder={t('allSources')}
              values={sources}
              onChange={(next) => {
                setSources(next);
                resetPaging();
              }}
              className="shrink-0"
              options={(isCampaignTopups ? EXPENSE_SOURCES : expenseSourceOptions).map((source) => ({
                value: source,
                label: expenseSourceOptionLabel(source),
              }))}
            />
          </>
        ) : isBufferHistory ? (
          <div
            className="inline-flex h-8 w-fit shrink-0 items-center gap-0.5 rounded-lg bg-white p-0.5"
            role="tablist"
            aria-label={t('balance')}
          >
            <button
              type="button"
              role="tab"
              aria-selected={bufferSubTab === 'accrued'}
              className={bufferSubTabClass(bufferSubTab === 'accrued')}
              onClick={() => setBufferSubTab('accrued')}
            >
              {t('accruals')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bufferSubTab === 'spent'}
              className={bufferSubTabClass(bufferSubTab === 'spent')}
              onClick={() => setBufferSubTab('spent')}
            >
              {t('charges')}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );

  const mobileContent = (
    <div className="mt-3 pb-3">
      {period.kind === 'range' && !showPeriodEmpty ? (
        <p className="mb-3 px-1 text-[15px] text-gray-600">
          {isPendingRefunds ? (
            <>
              Сумма возвратных средств:{' '}
              <span className="font-semibold tabular-nums text-gray-900">
                {formatFinanceMoney(pendingRefundTotal)}
              </span>
            </>
          ) : isTopups ? (
            <>
              Пополнено за период:{' '}
              <span className="font-semibold tabular-nums text-gray-900">
                {formatFinanceMoney(topupTotal)}
              </span>
            </>
          ) : isCampaignTopups ? (
            <>
              Пополнено кампаний за период:{' '}
              <span className="font-semibold tabular-nums text-gray-900">
                {formatFinanceMoney(campaignTopupTotal)}
              </span>
            </>
          ) : isExpiredBonuses ? (
            <>
              {formatFinancePeriodRangeNumeric(period)}:{' '}
              <span className="font-semibold tabular-nums text-gray-900">
                {fmtRub(expiredBonusTotal)} B
              </span>
            </>
          ) : (
            <>
              {formatFinancePeriodRangeNumeric(period)}:{' '}
              <span className="font-semibold tabular-nums text-gray-900">
                {formatFinanceMoney(periodTotal)}
              </span>
            </>
          )}
        </p>
      ) : null}
      <FinanceMobileOpsList
        ops={mobileView.ops}
        amountSuffix={mobileView.suffix}
        onOpen={setMobileOp}
        periodEmpty={showPeriodEmpty}
        onResetPeriod={resetFinancePeriod}
        emptyHint={
          isExpenses ? 'Ищите по номеру документа, а не по номеру УПД' : undefined
        }
      />
      {mobileView.hasMore ? (
        <div
          ref={mobileView.sentinel === 'topup' ? topupSentinelRef : expenseSentinelRef}
          className="h-8"
          aria-hidden
        />
      ) : null}
    </div>
  );

  const mobileSheets = mobile ? (
    <>
      <MobileSheet
        open={mobileOp != null}
        onClose={() => setMobileOp(null)}
        title="Операция"
        container={phoneScreenEl}
      >
        {mobileOp ? (
          <>
            <div className="flex flex-col items-center pb-5 pt-2 text-center">
              <div className="scale-125">{mobileOp.icon}</div>
              <p className="mb-0 mt-4 line-clamp-2 text-[15px] font-medium text-gray-600">{mobileOp.title}</p>
              <p
                className={`mb-0 mt-1 text-[30px] font-bold tabular-nums leading-tight ${
                  MOBILE_AMOUNT_TONE[mobileOp.amountTone ?? 'default']
                }`}
              >
                {mobileOp.amountLabel}
              </p>
              {mobileOp.badge ? <div className="mt-2">{mobileOp.badge}</div> : null}
            </div>
            <div className="overflow-hidden rounded-2xl bg-white">
              {mobileOp.details.map((item, index) => (
                <div
                  key={item.label}
                  className={`flex items-start justify-between gap-4 px-4 py-3 text-[15px] ${
                    index > 0 ? 'border-t border-gray-100' : ''
                  }`}
                >
                  <span className="shrink-0 text-gray-500">{item.label}</span>
                  <span className="min-w-0 text-right text-gray-900">{item.value}</span>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </MobileSheet>
    </>
  ) : null;

  const toggleIphonePreview = () => {
    setIphonePreview((prev) => {
      const next = !prev;
      writeFinanceIphonePreview(next);
      return next;
    });
  };

  useEffect(() => {
    const scrollRoot = mobile ? phoneScrollEl : null;
    const readTop = () => (scrollRoot ? scrollRoot.scrollTop : window.scrollY || document.documentElement.scrollTop);
    const onScroll = () => setShowScrollTop(readTop() > 280);
    onScroll();
    if (scrollRoot) {
      scrollRoot.addEventListener('scroll', onScroll, { passive: true });
      return () => scrollRoot.removeEventListener('scroll', onScroll);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [mobile, phoneScrollEl]);

  const scrollToTop = () => {
    if (mobile && phoneScrollEl) {
      phoneScrollEl.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const page = (
    <>
      {mobile ? <FinanceMobileHeader /> : null}
      <main
        className={
          mobile
            ? 'mx-auto w-full bg-[#F6F6F8] px-3 py-4'
            : 'mx-auto flex h-[calc(100vh-3.5rem)] w-full max-w-[1920px] flex-col overflow-hidden px-6 py-3'
        }
      >
      <div
        className={
          mobile
            ? 'flex flex-col gap-4'
            : 'flex min-h-0 flex-1 flex-col gap-3 lg:flex-row lg:items-stretch lg:gap-3'
        }
      >
        <aside
          className={
            mobile
              ? 'flex w-full shrink-0 flex-col gap-3'
              : `flex h-full w-full shrink-0 flex-col gap-4 overflow-y-auto overflow-x-hidden ${asideWidthClass}`
          }
        >
          {balanceSpend.modals}
          {specialContractor ? (
            <FinanceContractsCard mobile={mobile} sheetContainer={phoneScreenEl} />
          ) : (
            <FinanceBalancesCard
              spend={balanceSpend}
              simDemoOpen={simDemoOpen}
              mobile={mobile}
              sheetContainer={phoneScreenEl}
            />
          )}
        </aside>

        <section
          className={
            mobile
              ? 'min-w-0 flex-1 overflow-hidden rounded-t-[20px] bg-white px-3 pt-4 pb-3'
              : 'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white p-1'
          }
        >
          <div className={mobile ? 'px-0 pt-0' : 'shrink-0 px-3 pt-4'}>
            <div className="flex min-w-0 items-center gap-2">
              <h1
                className={`mb-0 font-bold leading-7 tracking-[0.4px] text-gray-900 ${
                  mobile ? 'text-[22px]' : 'text-[22.4px]'
                }`}
              >
                {t('operationsHistory')}
              </h1>
              <FinanceTitleHelp
                presentation={mobile ? 'sheet' : 'tooltip'}
                sheetContainer={phoneScreenEl}
              />
              <FinanceHistoryMoreMenu />
            </div>
          </div>

          {mobile && mainTab === 'my_money' ? (
            <>
              {mobileToolbar}
              {mobileContent}
            </>
          ) : mainTab === 'my_money' ? (
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Figma 22:14820 «Все фильтры» — layout 1:1 */}
              <div className="mt-3 flex min-w-0 shrink-0 flex-wrap content-center items-center gap-2 border-b border-[#F0F0F2] p-3">
                <div className="relative flex w-full min-w-0 max-w-[568px] shrink-0 items-center gap-2 sm:w-[568px]">
                  <div className="relative min-w-0 flex-1">
                    <span className="pointer-events-none absolute left-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center text-gray-900">
                      <RitmIconSearch className="h-4 w-4" />
                    </span>
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setVisibleExpenseCount(EXPENSE_PAGE_SIZE);
                        setVisibleTopupCount(EXPENSE_PAGE_SIZE);
                      }}
                      placeholder={t('search')}
                      aria-label={t('search')}
                      className={RITM_SEARCH_FIELD_CLASS}
                    />
                  </div>
                  <div className="w-[250px] min-w-[220px] shrink-0">
                    <FinancePeriodPicker
                      value={period}
                      onChange={setFinancePeriod}
                      appearance="field"
                    />
                  </div>
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-2 sm:min-w-[700px]">
                  <FinanceDropdown
                    aria-label={t('historyType')}
                    value={historySection}
                    removable={false}
                    onChange={(value) => {
                      setHistorySection(value as 'campaigns' | 'account' | 'balance' | 'bonuses');
                      setSources([]);
                      setVisibleExpenseCount(EXPENSE_PAGE_SIZE);
                      setVisibleTopupCount(EXPENSE_PAGE_SIZE);
                      if (value === 'campaigns') setCampaignSubTab('expenses');
                      if (value === 'balance') setBufferSubTab('accrued');
                    }}
                    className="shrink-0"
                    options={historySectionOptions({
                      campaigns: t('campaignCharges'),
                      account: t('accountTopups'),
                      bonuses: t('expiredBonuses'),
                    })}
                  />
                  {isPendingRefunds ? (
                    <FinanceDropdown
                      aria-label={t('refundType')}
                      value={refundFundsFilter}
                      onChange={(value) => setRefundFundsFilter(value as 'all' | PendingRefundFunds)}
                      className="shrink-0"
                      options={[
                        { value: 'all', label: t('refundType') },
                        { value: 'balance', label: PENDING_REFUND_FUNDS_LABEL.balance },
                        { value: 'bonuses', label: PENDING_REFUND_FUNDS_LABEL.bonuses },
                      ]}
                    />
                  ) : isTopups ? (
                    <>
                      <div className="shrink-0">
                        <TopupStatusFilter
                          value={topupStatus}
                          onChange={(value) => {
                            setTopupStatus(value);
                            setVisibleTopupCount(EXPENSE_PAGE_SIZE);
                          }}
                        />
                      </div>
                      <FinanceMultiDropdown
                        aria-label={t('source')}
                        placeholder={t('allSources')}
                        values={topupMethods}
                        onChange={(next) => {
                          setTopupMethods(next as TopupMethod[]);
                          setVisibleTopupCount(EXPENSE_PAGE_SIZE);
                        }}
                        className="shrink-0"
                        options={TOPUP_METHODS.map((method) => ({ value: method, label: method }))}
                      />
                    </>
                  ) : null}
                  {isExpiredBonuses ? (
                    <FinanceMultiDropdown
                      aria-label={t('channel')}
                      placeholder={t('allChannels')}
                      values={channels}
                      onChange={changeChannels}
                      className="shrink-0"
                      options={channelOptions.map((item) => ({
                        value: item.id,
                        label: item.label,
                      }))}
                    />
                  ) : isExpenses || isCampaignTopups ? (
                    <>
                      <FinanceMultiDropdown
                        aria-label={t('channel')}
                        placeholder={t('allChannels')}
                        values={channels}
                        onChange={changeChannels}
                        className="shrink-0"
                        options={channelOptions.map((item) => ({
                          value: item.id,
                          label: item.label,
                        }))}
                      />
                      <FinanceMultiDropdown
                        aria-label={isCampaignTopups ? t('source') : t('chargeSource')}
                        placeholder={t('allSources')}
                        values={sources}
                        onChange={(next) => {
                          setSources(next);
                          setVisibleExpenseCount(EXPENSE_PAGE_SIZE);
                        }}
                        className="shrink-0"
                        options={(isCampaignTopups ? [...EXPENSE_SOURCES] : expenseSourceOptions).map(
                          (source) => ({
                            value: source,
                            label: expenseSourceOptionLabel(source),
                          }),
                        )}
                      />
                    </>
                  ) : isBufferHistory ? (
                    <div
                      className="inline-flex h-8 w-fit shrink-0 items-center gap-0.5 rounded-lg bg-white p-0.5"
                      role="tablist"
                      aria-label="Операции баланса"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={bufferSubTab === 'accrued'}
                        className={bufferSubTabClass(bufferSubTab === 'accrued')}
                        onClick={() => setBufferSubTab('accrued')}
                      >
                        {t('accruals')}
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={bufferSubTab === 'spent'}
                        className={bufferSubTabClass(bufferSubTab === 'spent')}
                        onClick={() => setBufferSubTab('spent')}
                      >
                        {t('charges')}
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              <div ref={tableScrollRefCb} className={FINANCE_TABLE_SCROLL_CLASS}>
              {showPeriodEmpty ? (
                <FinancePeriodEmptyState onReset={resetFinancePeriod} />
              ) : isBufferHistory ? (
                <>
              <div>
                {bufferSubTab === 'accrued' ? (
                  <table className="w-full min-w-[520px] border-separate border-spacing-0 text-left text-sm">
                    <thead className={FINANCE_TABLE_STICKY_HEAD_CLASS}>
                      <tr className={FINANCE_TABLE_HEAD_ROW_CLASS}>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('dateAccrual')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-right text-sm font-medium">{t('amount')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('forPeriod')}</th>
                      </tr>
                    </thead>
                    <tbody className={FINANCE_TABLE_BODY_CLASS}>
                      {(() => {
                        const freeShownForMonth = new Set<string>();
                        return (
                      <FinanceMonthGroups
                        rows={filteredBufferAccruals}
                        sourceRows={filteredBufferAccruals}
                        period={period}
                        colSpan={3}
                        amountSuffix={getFinanceCurrencySymbol()}
                        groupMonths
                        renderMonthHeader={({ key, title, total }) => {
                          const monthKey = financeMonthKeyFromDayKey(key);
                          const showFree = !freeShownForMonth.has(monthKey);
                          if (showFree) freeShownForMonth.add(monthKey);
                          return (
                          <BufferMonthStatsBlock
                            monthKey={monthKey}
                            title={title}
                            total={total}
                            variant="accrued"
                            showFreeOnCampaigns={showFree}
                          />
                          );
                        }}
                        getDate={(row) => row.date}
                        getAmount={(row) => row.amountRub}
                        rowKey={(row) => row.id}
                        renderRow={(row) => (
                        <tr>
                          <td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-900">
                            {formatFinanceTableDate(row.date)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-right font-semibold tabular-nums text-gray-900">
                            {formatFinanceMoney(row.amountRub)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-gray-500">
                            {row.periodLabel}
                          </td>
                        </tr>
                        )}
                      />
                        );
                      })()}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full min-w-[520px] border-separate border-spacing-0 text-left text-sm">
                    <thead className={FINANCE_TABLE_STICKY_HEAD_CLASS}>
                      <tr className={FINANCE_TABLE_HEAD_ROW_CLASS}>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('dateCharge')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-right text-sm font-medium">{t('amount')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('commission')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('forPeriod')}</th>
                      </tr>
                    </thead>
                    <tbody className={FINANCE_TABLE_BODY_CLASS}>
                      <FinanceMonthGroups
                        rows={filteredBufferSpends}
                        sourceRows={filteredBufferSpends}
                        period={period}
                        colSpan={4}
                        amountSuffix={getFinanceCurrencySymbol()}
                        groupMonths
                        renderMonthHeader={({ key, title, total }) => (
                          <BufferMonthStatsBlock
                            monthKey={financeMonthKeyFromDayKey(key)}
                            title={title}
                            total={total}
                            variant="spent"
                          />
                        )}
                        getDate={(row) => row.date}
                        getAmount={(row) => row.amountRub}
                        rowKey={(row) => row.id}
                        renderRow={(row) => (
                        <tr>
                          <td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-900">
                            {formatFinanceTableDate(row.date)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-right font-semibold tabular-nums text-gray-900">
                            {formatFinanceMoney(row.amountRub)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-900">
                            {row.commissionPercent}%
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-gray-500">
                            {row.periodLabel}
                          </td>
                        </tr>
                        )}
                      />
                    </tbody>
                  </table>
                )}
              </div>
                </>
              ) : (
                <>
              {period.kind === 'range' ? (
                <p className="pt-4 text-lg text-gray-600">
                  {isPendingRefunds ? (
                    <>
                      Сумма возвратных средств:{' '}
                      <span className="font-semibold tabular-nums text-gray-900">
                        {formatFinanceMoney(pendingRefundTotal)}
                      </span>
                    </>
                  ) : isTopups ? (
                    <>
                      Пополнено за период:{' '}
                      <span className="font-semibold tabular-nums text-gray-900">
                        {formatFinanceMoney(topupTotal)}
                      </span>
                    </>
                  ) : isCampaignTopups ? (
                    <>
                      Пополнено кампаний за период:{' '}
                      <span className="font-semibold tabular-nums text-gray-900">
                        {formatFinanceMoney(campaignTopupTotal)}
                      </span>
                    </>
                  ) : isExpiredBonuses ? (
                    <>
                      {formatFinancePeriodRangeNumeric(period)}:{' '}
                      <span className="font-semibold tabular-nums text-gray-900">
                        {fmtRub(expiredBonusTotal)} B
                      </span>
                    </>
                  ) : (
                    <>
                      {formatFinancePeriodRangeNumeric(period)}:{' '}
                      <span className="font-semibold tabular-nums text-gray-900">
                        {formatFinanceMoney(periodTotal)}
                      </span>
                    </>
                  )}
                </p>
              ) : null}

              <div>
                {isPendingRefunds ? (
                  <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left text-sm">
                    <thead className={FINANCE_TABLE_STICKY_HEAD_CLASS}>
                      <tr className={FINANCE_TABLE_HEAD_ROW_CLASS}>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('campaignId')}</th>
                        <th className="min-w-[200px] px-3 py-2 text-sm font-medium">{t('campaignNameType')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('finishDate')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-right text-sm font-medium">{`${t('amount')}, ${getFinanceCurrencySymbol()}`}</th>
                        <th className="min-w-[160px] px-3 py-2 text-sm font-medium">
                          <span className="block">{t('status')}</span>
                          <span className="mt-0.5 block text-[11px] font-normal leading-snug text-gray-400">
                            {t('refundEta')}
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className={FINANCE_TABLE_BODY_CLASS}>
                      <FinanceMonthGroups
                        rows={filteredPendingRefunds}
                        sourceRows={filteredPendingRefunds}
                        period={period}
                        colSpan={5}
                        amountSuffix={getFinanceCurrencySymbol()}
                        getDate={(row) => row.finishedAt}
                        getAmount={(row) => row.amountRub}
                        rowKey={(row) => String(row.campaignId)}
                        renderRow={(row) => (
                        <tr>
                          <td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-900">
                            {row.campaignId}
                          </td>
                          <td className="px-4 py-2">
                            <button
                              type="button"
                              className="text-left text-sm font-medium text-gray-900 hover:underline"
                            >
                              {localizeDemoCampaignName(row.campaignName)}
                            </button>
                            <p className="mb-0 mt-0.5 text-xs leading-snug text-gray-500">{localizeCampaignType(row.campaignType)}</p>
                            <span className="mt-1.5 inline-flex rounded-md bg-[#F3F5F8] px-2 py-0.5 text-xs font-medium text-gray-600">
                              {PENDING_REFUND_FUNDS_LABEL[row.funds]}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-900">
                            {row.finishedAt}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 text-right font-medium tabular-nums text-gray-900">
                            {formatFinanceMoney(row.amountRub)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2">
                            <RefundStatusBadge status={row.status} />
                          </td>
                        </tr>
                        )}
                      />
                    </tbody>
                  </table>
                ) : isTopups ? (
                  <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-sm">
                    <thead className={FINANCE_TABLE_STICKY_HEAD_CLASS}>
                      <tr className={FINANCE_TABLE_HEAD_ROW_CLASS}>
                        <th className="max-w-[200px] px-3 py-2 text-sm font-medium tracking-[0.3px]">{t('source')}</th>
                        <th className="max-w-[200px] px-3 py-2 text-right text-sm font-medium tracking-[0.3px]">{t('amount')}</th>
                        <th className="px-3 py-2 text-sm font-medium tracking-[0.3px]">{t('payerInn')}</th>
                      </tr>
                    </thead>
                    <tbody className={FINANCE_TABLE_BODY_CLASS}>
                      {visibleTopups.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-4 py-8 text-center text-sm text-gray-500">
                            {t('nothingFound')}
                          </td>
                        </tr>
                      ) : (
                        <FinanceMonthGroups
                          rows={visibleTopups}
                          sourceRows={filteredTopups}
                          period={period}
                          colSpan={3}
                          amountSuffix={getFinanceCurrencySymbol()}
                          getDate={(row) => row.date}
                          getAmount={(row) => (row.status === 'failed' ? 0 : row.amountRub)}
                          rowKey={(row) => row.id}
                          renderRow={(row) => {
                            const amountMuted =
                              row.status === 'processing' ||
                              row.status === 'created' ||
                              row.status === 'failed';
                            return (
                          <tr>
                            <td className="max-w-[200px] px-3 py-1.5 text-gray-900">
                              <TopupMethodLabel method={row.method} time={row.time} />
                            </td>
                            <td className="max-w-[200px] px-3 py-1.5 text-right">
                              <div className="inline-flex flex-col items-end gap-0.5 pt-0.5">
                                <span
                                  className={`text-sm tracking-[0.3px] tabular-nums ${
                                    amountMuted
                                      ? row.status === 'failed'
                                        ? 'text-[#63616C] line-through'
                                        : 'text-[#63616C]'
                                      : 'text-gray-900'
                                  }`}
                                >
                                  {formatTopupAmount(row.amountRub, row.status)}
                                </span>
                                <TopupStatusBadge status={row.status} />
                              </div>
                            </td>
                            <td className="px-3 py-1.5 text-sm tracking-[0.3px] tabular-nums text-gray-900">
                              {row.inn}
                            </td>
                          </tr>
                            );
                          }}
                        />
                      )}
                    </tbody>
                  </table>
                ) : isExpiredBonuses ? (
                  <table className="w-full min-w-[520px] border-separate border-spacing-0 text-left text-sm">
                    <thead className={FINANCE_TABLE_STICKY_HEAD_CLASS}>
                      <tr className={FINANCE_TABLE_HEAD_ROW_CLASS}>
                        <th className="min-w-[280px] px-3 py-2 text-sm font-medium tracking-[0.3px]">
                          {t('campaign')}
                        </th>
                        <th className="whitespace-nowrap px-3 py-2 text-right text-sm font-medium tracking-[0.3px]">
                          {t('amount')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className={FINANCE_TABLE_BODY_CLASS}>
                      {filteredExpiredBonuses.length === 0 ? (
                        <tr>
                          <td colSpan={2} className="px-4 py-8 text-center text-sm text-gray-500">
                            {t('nothingFound')}
                          </td>
                        </tr>
                      ) : (
                        <FinanceMonthGroups
                          rows={filteredExpiredBonuses}
                          sourceRows={filteredExpiredBonuses}
                          period={period}
                          colSpan={2}
                          amountSuffix="B"
                          groupMonths
                          getDate={(row) => row.endsAt}
                          getAmount={(row) => row.amountB}
                          rowKey={(row) => row.id}
                          renderRow={(row) => (
                            <tr>
                              <td className="max-w-[800px] px-3 py-1.5">
                                <button
                                  type="button"
                                  className="max-w-full truncate text-left text-sm tracking-[0.3px] text-[#3B82F6] hover:underline"
                                >
                                  {localizeDemoCampaignName(row.campaignName)}
                                </button>
                                <ExpenseCampaignMeta
                                  campaignId={row.campaignId}
                                  channel={row.channel}
                                  debitTime={row.expiredTime}
                                />
                              </td>
                              <td className="whitespace-nowrap px-3 py-1.5 text-right text-sm tracking-[0.3px] tabular-nums text-gray-900">
                                {fmtRub(row.amountB)} B
                              </td>
                            </tr>
                          )}
                        />
                      )}
                    </tbody>
                  </table>
                ) : isCampaignTopups ? (
                  <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left text-sm">
                    <thead className={FINANCE_TABLE_STICKY_HEAD_CLASS}>
                      <tr className={FINANCE_TABLE_HEAD_ROW_CLASS}>
                        <th className="min-w-[200px] px-3 py-2 text-sm font-medium">{t('campaign')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('topupDate')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('source')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-right text-sm font-medium">{t('amount')}</th>
                      </tr>
                    </thead>
                    <tbody className={FINANCE_TABLE_BODY_CLASS}>
                      {visibleCampaignTopups.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500">
                            {t('nothingFound')}
                          </td>
                        </tr>
                      ) : (
                        <FinanceMonthGroups
                          rows={visibleCampaignTopups}
                          sourceRows={filteredCampaignTopups}
                          period={period}
                          colSpan={4}
                          amountSuffix={getFinanceCurrencySymbol()}
                          getDate={(row) => row.date}
                          getAmount={(row) => row.amountRub}
                          rowKey={(row) => row.id}
                          renderRow={(row) => (
                            <tr>
                              <td className="px-4 py-2">
                                <button
                                  type="button"
                                  className="text-left text-sm font-medium text-gray-900 hover:underline"
                                >
                                  {localizeDemoCampaignName(row.campaignName)}
                                </button>
                                <p className="mb-0 mt-0.5 text-xs leading-snug text-gray-500">
                                  <span className="tabular-nums">{row.campaignId}</span>
                                  {' · '}
                                  {FINANCE_CHANNEL_LABEL[row.channel]}
                                </p>
                              </td>
                              <td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-900">
                                {row.date}
                              </td>
                              <td className="whitespace-nowrap px-4 py-2 text-gray-900">
                                <ExpenseSourceLabel source={row.source} />
                              </td>
                              <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums text-gray-900">
                                {formatFinanceMoney(row.amountRub)}
                              </td>
                            </tr>
                          )}
                        />
                      )}
                    </tbody>
                  </table>
                ) : onlyWibesChannel ? (
                  <table className="w-full min-w-[860px] border-separate border-spacing-0 text-left text-sm">
                    <thead className={FINANCE_TABLE_STICKY_HEAD_CLASS}>
                      <tr className={FINANCE_TABLE_HEAD_ROW_CLASS}>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium tracking-[0.3px]">{t('campaignId')}</th>
                        <th className="min-w-[220px] px-3 py-2 text-sm font-medium tracking-[0.3px]">{t('campaignNameType')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium tracking-[0.3px]">{t('source')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-right text-sm font-medium tracking-[0.3px]">{t('amount')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium tracking-[0.3px]">{t('documentNo')}</th>
                      </tr>
                    </thead>
                    <tbody className={FINANCE_TABLE_BODY_CLASS}>
                      {visibleExpenses.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-500">
                            <p className="font-medium text-gray-700">{t('nothingFound')}</p>
                            <p className="mt-1.5 text-gray-500">
                              Копируйте номер документа, а не номер УПД, чтобы найти документ
                            </p>
                          </td>
                        </tr>
                      ) : (
                        <FinanceMonthGroups
                          rows={visibleExpenses}
                          sourceRows={filteredRows}
                          period={period}
                          colSpan={5}
                          amountSuffix={getFinanceCurrencySymbol()}
                          getDate={(row) => row.debitDate}
                          getAmount={(row) => row.amountRub}
                          rowKey={(row) => row.id ?? `${row.campaignId}-${row.debitDate}-${row.source}-${row.amountRub}`}
                          renderRow={(row) => (
                        <tr>
                          <td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-900">
                            {row.campaignId}
                          </td>
                          <td className="px-3 py-1.5">
                            <button
                              type="button"
                              className="max-w-[280px] truncate text-left text-sm tracking-[0.3px] text-[#3B82F6] hover:underline"
                              title={localizeDemoCampaignName(row.campaignName)}
                            >
                              {localizeDemoCampaignName(row.campaignName)}
                            </button>
                            <p className="mb-0 mt-0.5 text-[11.2px] leading-4 tracking-[0.2px] text-[#63616C]">{localizeCampaignType(row.campaignType)}</p>
                          </td>
                          <td className="whitespace-nowrap px-3 py-1.5 text-gray-900">
                            <ExpenseSourceLabel source={row.source} />
                          </td>
                          <td className="whitespace-nowrap px-3 py-1.5 text-right text-gray-900">
                            <span className="tabular-nums tracking-[0.3px]">{formatExpenseChargeMoney(row.amountRub)}</span>
                            {row.isCorrection ? (
                              <span className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                                Корректировка
                                <span className="tooltip inline-flex">
                                  <InfoCircleFill className="h-3 w-3 text-gray-400" aria-label="Подсказка" />
                                  <span className="tooltip-text !bottom-auto !left-0 !top-full !mt-1.5 !w-max !max-w-[14rem] !translate-x-0 !whitespace-normal !px-2.5 !py-2 !text-left !font-normal !leading-snug">
                                    Сумма скорректирована после пересчёта
                                  </span>
                                </span>
                              </span>
                            ) : null}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-900">
                            <CopyDocumentNo value={row.documentNo} />
                          </td>
                        </tr>
                          )}
                        />
                      )}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left text-sm">
                    <thead className={FINANCE_TABLE_STICKY_HEAD_CLASS}>
                      <tr className={FINANCE_TABLE_HEAD_ROW_CLASS}>
                        <th className="min-w-[200px] px-3 py-2 text-sm font-medium tracking-[0.3px]">{t('campaign')}</th>
                        <th className="max-w-[160px] whitespace-nowrap px-3 py-2 text-sm font-medium tracking-[0.3px]">{t('source')}</th>
                        <th className="max-w-[200px] whitespace-nowrap px-3 py-2 text-right text-sm font-medium tracking-[0.3px]">{t('amount')}</th>
                        <th className="whitespace-nowrap px-3 py-2 text-sm font-medium tracking-[0.3px]">{t('documentNo')}</th>
                      </tr>
                    </thead>
                    <tbody className={FINANCE_TABLE_BODY_CLASS}>
                      {visibleExpenses.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500">
                            <p className="font-medium text-gray-700">{t('nothingFound')}</p>
                            <p className="mt-1.5 text-gray-500">
                              Копируйте номер документа, а не номер УПД, чтобы найти документ
                            </p>
                          </td>
                        </tr>
                      ) : (
                        <FinanceMonthGroups
                          rows={visibleExpenses}
                          sourceRows={filteredRows}
                          period={period}
                          colSpan={4}
                          amountSuffix={getFinanceCurrencySymbol()}
                          getDate={(row) => row.debitDate}
                          getAmount={(row) => row.amountRub}
                          rowKey={(row) => row.id ?? `${row.campaignId}-${row.documentNo}`}
                          renderRow={(row) => (
                        <tr>
                          <td className="px-3 py-1.5">
                            <button
                              type="button"
                              className="max-w-full truncate text-left text-sm tracking-[0.3px] text-[#3B82F6] hover:underline"
                            >
                              {localizeDemoCampaignName(row.campaignName)}
                            </button>
                            <ExpenseCampaignMeta
                              campaignId={row.campaignId}
                              channel={row.channel}
                              debitTime={row.debitTime}
                            />
                          </td>
                          <td className="max-w-[160px] whitespace-nowrap px-3 py-1.5 text-gray-900">
                            <ExpenseSourceLabel source={row.source} />
                          </td>
                          <td className="max-w-[200px] whitespace-nowrap px-3 py-1.5 text-right text-sm tracking-[0.3px] tabular-nums text-gray-900">
                            {formatExpenseChargeMoney(row.amountRub)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-1.5 tabular-nums text-gray-900">
                            <CopyDocumentNo value={row.documentNo} />
                          </td>
                        </tr>
                          )}
                        />
                      )}
                    </tbody>
                  </table>
                )}
              </div>
              {!isPendingRefunds && !isTopups && !isExpiredBonuses && (isCampaignTopups ? hasMoreCampaignTopups : hasMoreExpenses) ? (
                <div ref={expenseSentinelRef} className="h-px" aria-hidden />
              ) : null}
              {isTopups && hasMoreTopups ? (
                <div ref={topupSentinelRef} className="h-px" aria-hidden />
              ) : null}
                </>
              )}
              </div>
            </div>
          ) : (
            <>
              <div
                className={
                  mobile
                    ? 'mt-3 flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto px-3 pb-1'
                    : 'mt-3 flex min-w-0 flex-nowrap items-center gap-3 px-4 sm:px-7'
                }
              >
                <div className="shrink-0">
                  <FinancePeriodPicker value={period} onChange={setFinancePeriod} />
                </div>
              </div>

              <div
                ref={mobile ? undefined : tableScrollRefCb}
                className={
                  mobile
                    ? 'mt-3 rounded-xl bg-white px-3 py-3'
                    : FINANCE_TABLE_SCROLL_CLASS
                }
              >
                {period.kind !== 'all' && filteredBonuses.length === 0 ? (
                  <FinancePeriodEmptyState onReset={resetFinancePeriod} />
                ) : (
                  <div>
                    <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-sm">
                      <thead className={mobile ? undefined : FINANCE_TABLE_STICKY_HEAD_CLASS}>
                        <tr className={FINANCE_TABLE_HEAD_ROW_CLASS}>
                          <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('dateAccrual')}</th>
                          <th className="min-w-[220px] px-3 py-2 text-sm font-medium">{t('source')}</th>
                          <th className="whitespace-nowrap px-3 py-2 text-right text-sm font-medium">{t('amount')} B</th>
                          <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('type')}</th>
                          <th className="whitespace-nowrap px-3 py-2 text-sm font-medium">{t('burnsUntil')}</th>
                        </tr>
                      </thead>
                      <tbody className={FINANCE_TABLE_BODY_CLASS}>
                        <FinanceMonthGroups
                          rows={filteredBonuses}
                          sourceRows={filteredBonuses}
                          period={period}
                          colSpan={5}
                          amountSuffix="B"
                          getDate={(row) => row.date}
                          getAmount={(row) => row.amountB}
                          rowKey={(row) => row.id}
                          renderRow={(row) => (
                          <tr>
                            <td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-900">
                              {row.date}
                            </td>
                            <td className="px-4 py-2 text-gray-900">{row.source}</td>
                            <td className="whitespace-nowrap px-4 py-2 text-right font-semibold tabular-nums text-gray-900">
                              {fmtRub(row.amountB)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2 text-gray-900">
                              {row.kind === 'permanent' ? 'Несгораемые' : 'Сгораемые'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-500">
                              {row.expiresAt ?? '—'}
                            </td>
                          </tr>
                          )}
                        />
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>
      {mobileSheets}
    </main>
    </>
  );

  const previewControls = (
    <div className="fixed bottom-5 right-5 z-[300] flex items-center gap-2">
      {specialContractor ? null : (
        <button
          type="button"
          onClick={() => setSimDemoOpen((open) => !open)}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2.5 text-sm font-medium shadow-[0_8px_24px_rgba(0,0,0,0.12)] transition-colors ${
            simDemoOpen
              ? 'border-gray-900 bg-gray-900 text-white hover:bg-black'
              : 'border-gray-200 bg-white text-gray-900 hover:bg-gray-50'
          }`}
          aria-pressed={simDemoOpen}
          aria-expanded={simDemoOpen}
          aria-label={simDemoOpen ? 'Скрыть сценарий баланса' : 'Открыть сценарий баланса'}
        >
          {t('scenario')}
        </button>
      )}
      {hideDemoControls ? null : (
        <>
          <button
            type="button"
            onClick={toggleIphonePreview}
            className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-900 shadow-[0_8px_24px_rgba(0,0,0,0.12)] transition-colors hover:bg-gray-50"
            aria-pressed={iphonePreview}
            aria-label={iphonePreview ? t('desktop') : t('iphone')}
          >
            {iphonePreview ? (
              <Monitor className="h-4 w-4 text-gray-600" aria-hidden />
            ) : (
              <Smartphone className="h-4 w-4 text-gray-600" aria-hidden />
            )}
            {iphonePreview ? t('desktop') : t('iphone')}
          </button>
          <FinanceLocaleSwitcher presentation="pill" />
        </>
      )}
    </div>
  );

  return (
    <>
      {createPortal(previewControls, document.body)}

      {iphonePreview && !hideDemoControls ? (
        <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-start bg-[#E8E8EC] px-4 py-8">
          <p className="mb-3 text-sm font-medium tabular-nums text-gray-600">
            {IPHONE_PREVIEW.label} · {IPHONE_PREVIEW.width} × {IPHONE_PREVIEW.height}
          </p>
          <div
            className="relative shrink-0 bg-black shadow-[0_24px_80px_rgba(0,0,0,0.35)]"
            style={{
              width: IPHONE_PREVIEW.width + 24,
              height: IPHONE_PREVIEW.height + 24,
              borderRadius: 44,
              padding: 12,
            }}
          >
            <div
              className="pointer-events-none absolute left-1/2 top-3 z-20 h-[28px] w-[100px] -translate-x-1/2 rounded-full bg-black"
              aria-hidden
            />
            <div
              ref={setPhoneScreenEl}
              className="relative overflow-hidden bg-[#F6F6F8]"
              style={{
                width: IPHONE_PREVIEW.width,
                height: IPHONE_PREVIEW.height,
                borderRadius: 34,
              }}
            >
              <div
                ref={setPhoneScrollEl}
                className="h-full overflow-y-auto overflow-x-hidden overscroll-y-contain"
              >
                {page}
              </div>
              {showScrollTop ? (
                <button
                  type="button"
                  onClick={scrollToTop}
                  className="absolute bottom-8 right-3 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-900 shadow-[0_8px_24px_rgba(0,0,0,0.16)] ring-1 ring-black/5 transition-transform active:scale-95"
                  aria-label="Наверх"
                >
                  <ArrowUp className="h-5 w-5" aria-hidden />
                </button>
              ) : null}
              <div
                className="pointer-events-none absolute bottom-2 left-1/2 h-1 w-[108px] -translate-x-1/2 rounded-full bg-black/25"
                aria-hidden
              />
            </div>
          </div>
        </div>
      ) : (
        <>
          {page}
          {showScrollTop ? (
            <button
              type="button"
              onClick={scrollToTop}
              className="fixed bottom-24 right-5 z-[230] inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-gray-900 shadow-[0_8px_24px_rgba(0,0,0,0.16)] ring-1 ring-black/5 transition-transform hover:bg-[#F7F7F8] active:scale-95"
              aria-label="Наверх"
            >
              <ArrowUp className="h-5 w-5" aria-hidden />
            </button>
          ) : null}
        </>
      )}
    </>
  );
};

export default FinancePage;
