import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PROMOTION_ACCOUNT_BALANCE_BY_PROFILE } from '../components/AppHeader';
import { getFinanceLocaleId, subscribeFinanceLocale } from '../components/financeI18n';
import { AlertTriangle, FileDownload, QrCode, X } from '../components/Icons';
import { useProfile } from '../components/ProfileContext';
import { RitmNotification } from '../components/RitmNotification';
import { financeHomePath, financeTopUpPath } from '../utils/financeRoutes';
import { openFinanceTopUp, subscribeFinanceTopUpOpen } from '../utils/financeTopUpSheet';

export { openFinanceTopUp } from '../utils/financeTopUpSheet';

/** СБП и карта — от 500 ₽; реквизиты — от 100 ₽ */
const MIN_AMOUNT_SBP_CARD = 500;
const MIN_AMOUNT_REQUISITES = 100;
const AMOUNT_STEP = 50;

type RequisitesProfile = {
  /** Личный идентификатор в назначении платежа */
  paymentId: string;
  currency: string;
  vatPercent: number;
  /** Строки после «Сумма» */
  rows: readonly { label: string; value: string }[];
};

/** RU — как в Figma (405:48227) */
const RU_REQUISITES: RequisitesProfile = {
  paymentId: '1330339',
  currency: 'RUB',
  vatPercent: 22,
  rows: [
    { label: 'БИК', value: '044525450' },
    { label: 'ИНН', value: '9714053621' },
    { label: 'КПП', value: '507401001' },
    { label: 'Банк получателя', value: 'ООО «Вайлдберриз Банк»' },
    { label: 'Получатель', value: 'ООО «РВБ»' },
    { label: 'Расчётный счёт', value: '40702810600000000353' },
    { label: 'Корреспондентский счёт', value: '30101810245250000450' },
  ],
};

/** GE — прежние реквизиты для остальных кабинетов */
const GE_REQUISITES: RequisitesProfile = {
  paymentId: '250010406',
  currency: 'GEL',
  vatPercent: 18,
  rows: [
    { label: 'Банковский код', value: 'CRTUGE22' },
    { label: 'Получатель', value: 'შპს ტრანსკომ გრუპ' },
    { label: 'Расчётный счёт', value: 'GE82CR0000009563993602' },
  ],
};

function useRequisitesProfile(): RequisitesProfile {
  const localeId = useSyncExternalStore(subscribeFinanceLocale, getFinanceLocaleId, getFinanceLocaleId);
  return localeId === 'ru' ? RU_REQUISITES : GE_REQUISITES;
}

type PaymentMethod = 'sbp' | 'card' | 'qr' | 'requisites';

function minAmountForMethod(method: PaymentMethod): number {
  return method === 'requisites' ? MIN_AMOUNT_REQUISITES : MIN_AMOUNT_SBP_CARD;
}

function BackChevron({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
    </svg>
  );
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 12l1.8 1.8L15 10" />
    </svg>
  );
}

function formatMoney(n: number): string {
  return n.toLocaleString('ru-RU', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/** НДС внутри суммы (ставка из профиля реквизитов). */
function vatIncludedRub(amountRub: number, vatPercent: number): number {
  return Math.round(((amountRub * vatPercent) / (100 + vatPercent)) * 100) / 100;
}

function parseAmountRub(raw: string): number {
  const n = Number(String(raw).replace(/\s/g, ''));
  return Number.isFinite(n) ? n : 0;
}

/** Детерминированный «QR» для демо — меняется при смене суммы / назначения. */
function PaymentQrCode({ seed, size = 120 }: { seed: string; size?: number }) {
  const cells = 21;
  const bits = useMemo(() => {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const out: boolean[] = [];
    for (let i = 0; i < cells * cells; i += 1) {
      h ^= h << 13;
      h ^= h >>> 17;
      h ^= h << 5;
      const row = Math.floor(i / cells);
      const col = i % cells;
      const finder =
        (row < 7 && col < 7) ||
        (row < 7 && col >= cells - 7) ||
        (row >= cells - 7 && col < 7);
      if (finder) {
        const inFinderBorder =
          row === 0 ||
          col === 0 ||
          row === 6 ||
          col === 6 ||
          (row >= cells - 7 && (row === cells - 7 || row === cells - 1)) ||
          (col >= cells - 7 && row < 7 && (col === cells - 7 || col === cells - 1)) ||
          (row >= cells - 7 && col < 7 && (row === cells - 7 || row === cells - 1 || col === 0 || col === 6));
        const inFinderCore =
          (row >= 2 && row <= 4 && col >= 2 && col <= 4) ||
          (row >= 2 && row <= 4 && col >= cells - 5 && col <= cells - 3) ||
          (row >= cells - 5 && row <= cells - 3 && col >= 2 && col <= 4);
        out.push(inFinderBorder || inFinderCore);
      } else {
        out.push((h >>> 0) % 3 !== 0);
      }
    }
    return out;
  }, [seed]);

  const cell = size / cells;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="rounded-md bg-white"
      aria-hidden
    >
      <rect width={size} height={size} fill="#fff" />
      {bits.map((on, i) =>
        on ? (
          <rect
            key={i}
            x={(i % cells) * cell}
            y={Math.floor(i / cells) * cell}
            width={cell}
            height={cell}
            fill="#111"
          />
        ) : null,
      )}
    </svg>
  );
}


function CopyIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  );
}

function vatLabelRub(amountRub: number, profile: RequisitesProfile): string {
  return vatIncludedRub(amountRub, profile.vatPercent).toLocaleString('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function amountVatPurposeTail(amountRub: number, profile: RequisitesProfile): string {
  return `${amountRub} ${profile.currency}, в т.ч. НДС ${profile.vatPercent}% ${vatLabelRub(amountRub, profile)} ${profile.currency}`;
}

function buildPaymentPurpose(amountRub: number, profile: RequisitesProfile): string {
  return (
    `${profile.paymentId} Оказание услуги по размещению ИМ по договору Оферты` +
    ` сумма ${amountVatPurposeTail(amountRub, profile)}`
  );
}

function PurposeAmountVatBold({
  purpose,
  amountRub,
  profile,
}: {
  purpose: string;
  amountRub: number;
  profile: RequisitesProfile;
}) {
  const needle = amountVatPurposeTail(amountRub, profile);
  const idx = purpose.indexOf(needle);
  if (idx < 0) return <>{purpose}</>;
  return (
    <>
      {purpose.slice(0, idx)}
      <strong className="font-semibold text-black">{needle}</strong>
      {purpose.slice(idx + needle.length)}
    </>
  );
}

function highlightPurposeHtml(purpose: string, amountRub: number, profile: RequisitesProfile): string {
  const needle = amountVatPurposeTail(amountRub, profile);
  if (!purpose.includes(needle)) return purpose;
  return purpose.replace(needle, `<strong style="font-weight:700;">${needle}</strong>`);
}

async function copyToClipboard(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
}

function PlainCopyIconButton({
  label,
  value,
  onCopied,
}: {
  label: string;
  value: string;
  onCopied: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        void copyToClipboard(value).then(onCopied);
      }}
      className="inline-flex h-7 min-h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#63616c] transition-colors hover:bg-[#f0f0f2] hover:text-black"
      aria-label={`Скопировать: ${label}`}
      title="Скопировать"
    >
      <CopyIcon className="h-4 w-4" />
    </button>
  );
}

async function downloadRequisitesPdf(
  amountRub: number,
  paymentPurpose: string,
  profile: RequisitesProfile,
) {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText =
    'position:fixed;left:-10000px;top:0;width:720px;padding:0;margin:0;background:#fff;z-index:-1;';

  const detailRows = profile.rows.map(
    (row) => `
        <div style="display:grid;grid-template-columns:168px 1fr;gap:16px;padding:10px 12px;">
          <div style="color:#6b7280;font-size:14px;">${row.label}</div>
          <div style="font-size:14px;">${row.value}</div>
        </div>`,
  ).join('');

  host.innerHTML = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111827;background:#fff;padding:28px 32px 32px;">
        <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;">Реквизиты получателя</h1>
        <div style="margin:0 0 18px;padding:10px 12px;border-radius:12px;background:#FFF1B8;font-size:13px;line-height:1.4;">
          Документ для суммы ${formatMoney(amountRub)}&nbsp;₽
        </div>
        <div style="display:grid;grid-template-columns:168px 1fr;gap:16px;padding:10px 12px;">
          <div style="color:#6b7280;font-size:14px;">Сумма</div>
          <div style="font-size:14px;">${amountRub}</div>
        </div>
        <div style="display:grid;grid-template-columns:168px 1fr;gap:16px;padding:10px 12px;">
          <div style="color:#6b7280;font-size:14px;">Назначение платежа</div>
          <div style="font-size:14px;line-height:1.45;">${highlightPurposeHtml(paymentPurpose, amountRub, profile)}</div>
        </div>
        ${detailRows}
        <div style="margin-top:16px;padding:14px 16px;border-radius:12px;background:#FFF1B8;font-size:15px;line-height:1.4;">
          Скопируйте сумму без округлений, а назначение — слово в слово. Иначе оплата не пройдёт.
        </div>
      </div>
    `;
  document.body.appendChild(host);

  try {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);
    const canvas = await html2canvas(host.firstElementChild as HTMLElement, {
      backgroundColor: '#ffffff',
      scale: 2,
      useCORS: true,
    });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 12;
    const usableWidth = pageWidth - margin * 2;
    const imgHeight = (canvas.height * usableWidth) / canvas.width;
    let heightLeft = imgHeight;
    let position = margin;
    pdf.addImage(imgData, 'PNG', margin, position, usableWidth, imgHeight);
    heightLeft -= pageHeight - margin * 2;
    while (heightLeft > 0) {
      position = margin - (imgHeight - heightLeft);
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', margin, position, usableWidth, imgHeight);
      heightLeft -= pageHeight - margin * 2;
    }
    pdf.save(`rekvizity-popolnenie-${amountRub}.pdf`);
  } finally {
    document.body.removeChild(host);
  }
}

/** QR + PDF — для sticky footer шторки и inline в блоке реквизитов */
function RequisitesActionButtons({
  amountRub,
  layout = 'stack',
  disabled = false,
  actions = 'both',
}: {
  amountRub: number;
  /** sheet — PDF по контенту слева, QR-кнопка справа; stack — друг под другом */
  layout?: 'stack' | 'sheet';
  disabled?: boolean;
  /** both — PDF+QR; pdf / qr — только одна кнопка */
  actions?: 'both' | 'pdf' | 'qr';
}) {
  const showPdf = actions === 'both' || actions === 'pdf';
  const showQr = actions === 'both' || actions === 'qr';
  const [qrEnlarged, setQrEnlarged] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const profile = useRequisitesProfile();
  const paymentPurpose = useMemo(() => buildPaymentPurpose(amountRub, profile), [amountRub, profile]);
  const qrSeed = `${paymentPurpose}|${amountRub}`;
  const sheet = layout === 'sheet';
  const payQrLabel = 'QR для пополнения';
  const stackQrLabel = `Пополнить на ${formatMoney(amountRub)} ₽ в приложении`;

    return (
    <>
      {errorNotice ? (
        <RitmNotification
          message={errorNotice}
          durationMs={2000}
          onClose={() => setErrorNotice(null)}
        />
      ) : null}
      <div className={sheet ? 'flex items-center gap-2' : 'flex flex-col gap-3'}>
        {sheet ? (
          <>
            {showQr ? (
              <button
                type="button"
                onClick={() => setQrEnlarged(true)}
                disabled={disabled}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-0.5 rounded-[10px] bg-[#9c45fd] px-3 py-[7px] text-sm font-bold tracking-[0.3px] text-white transition-colors hover:bg-[#8a38e8] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#9c45fd]"
              >
                <QrCode className="h-5 w-5" aria-hidden />
                <span className="px-2">{payQrLabel}</span>
              </button>
            ) : null}
            {showPdf ? (
              <button
                type="button"
                onClick={() => {
                  if (pdfBusy) return;
                  setPdfBusy(true);
                  void downloadRequisitesPdf(amountRub, paymentPurpose, profile)
                    .catch(() => setErrorNotice('Не удалось скачать PDF'))
                    .finally(() => setPdfBusy(false));
                }}
                disabled={pdfBusy || disabled}
                className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-0.5 rounded-[10px] bg-[#f0f0f2] px-3 py-[7px] text-sm font-bold tracking-[0.3px] text-black transition-colors hover:bg-[#e6e6e9] disabled:opacity-50 ${
                  pdfBusy ? 'disabled:cursor-wait' : 'disabled:cursor-not-allowed disabled:hover:bg-[#f0f0f2]'
                }`}
              >
                <FileDownload className="h-5 w-5" />
                <span className="px-2">{pdfBusy ? 'Готовим файл…' : 'Реквизиты в PDF'}</span>
              </button>
            ) : null}
          </>
        ) : (
          <>
            {showPdf ? (
              <button
                type="button"
                onClick={() => {
                  if (pdfBusy) return;
                  setPdfBusy(true);
                  void downloadRequisitesPdf(amountRub, paymentPurpose, profile)
                    .catch(() => setErrorNotice('Не удалось скачать PDF'))
                    .finally(() => setPdfBusy(false));
                }}
                disabled={pdfBusy}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1C1C1E] px-5 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-wait disabled:opacity-70"
              >
                <FileDownload className="h-4 w-4" />
                {pdfBusy ? 'Готовим файл…' : 'Реквизиты в PDF'}
              </button>
            ) : null}
            {showQr ? (
              <button
                type="button"
                onClick={() => setQrEnlarged(true)}
                className="flex w-full items-center gap-3 rounded-2xl border border-[#E3E4E9] bg-white px-4 py-3 text-left transition-colors hover:bg-[#F7F8FA]"
              >
                <span className="rounded-lg bg-[#F3F5F8] p-1">
                  <PaymentQrCode seed={qrSeed} size={48} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium text-gray-900">{stackQrLabel}</span>
                  <span className="block text-xs text-gray-500">Нажмите, чтобы открыть QR крупнее</span>
                </span>
                <span className="text-xl text-gray-300" aria-hidden>
                  ›
                </span>
              </button>
            ) : null}
          </>
        )}
      </div>

      {qrEnlarged ? (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4"
          role="presentation"
          onClick={() => setQrEnlarged(false)}
        >
          <div
            role="dialog"
            aria-label="QR-код для оплаты"
            className="relative w-full max-w-[400px] overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrEnlarged(false)}
              aria-label="Закрыть"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#F2F2F7] text-gray-500 transition-colors hover:bg-[#E5E5EA] hover:text-gray-900"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="px-7 pb-6 pt-7">
              <p className="mb-0 pr-10 text-[13px] font-medium text-gray-500">
                Сумма
              </p>
              <p className="mb-0 mt-1 text-[32px] font-bold leading-10 tabular-nums tracking-tight text-gray-900">
                {formatMoney(amountRub)} ₽
              </p>

              <div className="mt-5 flex justify-center">
                <PaymentQrCode seed={qrSeed} size={216} />
              </div>

              <div className="mt-5 rounded-2xl bg-[#F2F2F7] px-4 py-3">
                <p className="mb-0 text-sm leading-snug text-gray-600">
                  Если нужно оплатить другую сумму — закройте окно и измените сумму
                  пополнения. QR-код обновится автоматически.
                </p>
              </div>

              <ol className="mb-0 mt-5 flex flex-col gap-3 pl-0">
                {[
                  'Откройте приложение своего банка',
                  'Выберите оплату по QR и наведите камеру',
                ].map((step, i) => (
                  <li key={step} className="flex items-center gap-3 text-sm text-gray-900">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2F2F7] text-xs font-semibold tabular-nums text-gray-700">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="px-7 pb-6 pt-1">
              <button
                type="button"
                onClick={() => setQrEnlarged(false)}
                className="h-12 w-full rounded-xl bg-[#1C1C1E] text-sm font-semibold text-white transition-colors hover:bg-black"
              >
                Готово
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Блок «Реквизиты» — Figma 405:48227 */
function RequisitesPaymentBlock({
  amountRub,
  hideActions = false,
}: {
  amountRub: number;
  /** QR/PDF вынесены в footer страницы */
  hideActions?: boolean;
}) {
  const [copyNotice, setCopyNotice] = useState<string | null>(null);
  const profile = useRequisitesProfile();
  const paymentPurpose = useMemo(() => buildPaymentPurpose(amountRub, profile), [amountRub, profile]);
  const notifyCopied = () => setCopyNotice('Скопировано');
  const amountCopyValue = String(amountRub);

  const rows: { label: string; value: string; copy: string }[] = [
    { label: 'Сумма', value: `${formatMoney(amountRub)} ₽`, copy: amountCopyValue },
    ...profile.rows.map((row) => ({ label: row.label, value: row.value, copy: row.value })),
  ];

  return (
    <>
      {copyNotice ? (
        <RitmNotification
          message={copyNotice}
          durationMs={2000}
          onClose={() => setCopyNotice(null)}
        />
      ) : null}
      <div className="flex w-full flex-col gap-3">
        <p className="mb-0 text-[16.8px] font-medium leading-6 tracking-[0.4px] text-black">Реквизиты</p>
        <div className="flex w-full flex-col gap-4">
          <div className="flex items-center gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="mb-0 text-sm leading-5 tracking-[0.3px] text-[#63616c]">Назначение платежа</p>
              <p className="mb-0 select-text text-[16.8px] leading-6 tracking-[0.4px] text-black">
                <PurposeAmountVatBold purpose={paymentPurpose} amountRub={amountRub} profile={profile} />
              </p>
            </div>
            <PlainCopyIconButton label="Назначение платежа" value={paymentPurpose} onCopied={notifyCopied} />
          </div>

          <div className="flex w-full items-start gap-3 rounded-2xl bg-[#ffe9d6] p-5 text-[#9a4a12]">
            <AlertTriangle className="mt-[3px] h-5 w-5 shrink-0" />
            <p className="mb-0 pt-0.5 text-[16.8px] leading-6 tracking-[0.4px]">
              Скопируйте сумму без округлений, а назначение — слово в слово. Иначе оплата не пройдёт.
            </p>
          </div>

          <dl className="m-0 flex w-full flex-col gap-0.5">
            {rows.map((row) => (
              <div key={row.label} className="flex w-full items-center gap-3 rounded-xl py-2">
                <dt className="min-w-0 flex-1 text-[16.8px] leading-6 tracking-[0.4px] text-[#63616c]">
                  {row.label}
                </dt>
                <dd className="m-0 min-w-0 flex-1 select-text break-words text-right text-[16.8px] leading-6 tracking-[0.4px] text-black">
                  {row.value}
                </dd>
                <PlainCopyIconButton label={row.label} value={row.copy} onCopied={notifyCopied} />
              </div>
            ))}
          </dl>
        </div>
      </div>
      {hideActions ? null : (
        <div className="mt-3">
          <RequisitesActionButtons amountRub={amountRub} layout="stack" actions="qr" />
        </div>
      )}
    </>
  );
}


const METHOD_META: Record<PaymentMethod, { title: string; details: string[] }> = {
  sbp: { title: 'СБП', details: ['До 15 минут'] },
  card: { title: 'Картой', details: ['Visa, MasterCard и МИР', 'До 15 минут'] },
  qr: { title: 'QR', details: ['До 15 минут'] },
  requisites: { title: 'По реквизитам', details: ['До 5 рабочих дней'] },
};

const METHODS: PaymentMethod[] = ['sbp', 'card', 'requisites'];

function SbpIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M3 6.5 7 4v16l-4-2.5z" fill="currentColor" />
      <path d="M7 4l5 3v4.5L7 8.5z" fill="currentColor" />
      <path d="M7 15.5l5-3V17l-5 3z" fill="currentColor" />
      <path d="M12 7l5-3v6.5l-5 3z" fill="currentColor" />
      <path d="M12 13.5l5-3V20l-5-3z" fill="currentColor" />
      <path d="M17 4l4 2.5v11L17 20z" fill="currentColor" />
    </svg>
  );
}

function CardIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="M3 10h18" strokeLinecap="round" />
      <path d="M7 15h3" strokeLinecap="round" />
    </svg>
  );
}

function DocIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden>
      <path d="M7 3.5h7l3 3V20.5a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
      <path d="M14 3.5V7h3.5M9 11h6M9 14.5h6M9 18h4" strokeLinecap="round" />
    </svg>
  );
}

function MethodIcon({ method, className }: { method: PaymentMethod; className?: string }) {
  if (method === 'sbp') return <SbpIcon className={className} />;
  if (method === 'card') return <CardIcon className={className} />;
  return <DocIcon className={className} />;
}

function SecurityHintIcon() {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex shrink-0"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="inline-flex min-h-6 items-center gap-0.5 rounded px-[5px] py-[3px] text-[11.2px] font-medium leading-[14px] tracking-[0.2px] text-[#63616c] transition-colors hover:bg-[#f0f0f2] hover:text-black"
        aria-label="Данные защищены"
        aria-expanded={open}
      >
        <ShieldIcon className="h-3.5 w-3.5 shrink-0" />
        <span className="px-[3px]">Данные защищены</span>
      </button>
      {open ? (
        <span className="absolute bottom-full right-0 z-50 pb-1.5">
          <span
            role="tooltip"
            className="block w-[17rem] rounded-xl bg-gray-900 px-3 py-2.5 text-left text-xs font-normal leading-snug text-white shadow-lg"
          >
            <span className="mb-2 block font-semibold text-white">
              Мы гарантируем безопасность и сохранность ваших данных
            </span>
            <button
              type="button"
              className="rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/25"
              onClick={(e) => e.stopPropagation()}
            >
              Гид по безопасности
            </button>
          </span>
        </span>
      ) : null}
    </span>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
    return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF0F4] px-3 py-2 text-sm font-medium text-gray-800 transition-colors hover:bg-[#E4E7EC]"
    >
      <BackChevron className="h-4 w-4" />
      Назад
    </button>
  );
}

const displayAmount = (raw: string) => (raw ? Number(raw).toLocaleString('ru-RU') : '');

function PayButton({
  method,
  amountRub,
  disabled,
  className = '',
}: {
  method: PaymentMethod;
  amountRub: number;
  disabled: boolean;
  className?: string;
}) {
  const label =
    method === 'requisites'
      ? 'Получить реквизиты'
      : disabled
        ? 'Перейти к оплате'
        : `Перейти к оплате ${formatMoney(amountRub)} ₽`;
  return (
    <button
      type="button"
      disabled={disabled}
      className={`inline-flex min-h-[44px] items-center justify-center gap-0.5 rounded-[10px] bg-[#9c45fd] px-3 py-[7px] text-sm font-bold tracking-[0.3px] text-white transition-colors hover:bg-[#8a38e8] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {method !== 'requisites' ? <MethodIcon method={method} className="h-5 w-5 shrink-0" /> : null}
      <span className="px-2">{label}</span>
    </button>
  );
}

type TopUpProps = {
  method: PaymentMethod;
  setMethod: (m: PaymentMethod) => void;
  amount: string;
  setAmount: (v: string) => void;
  amountRub: number;
  amountError: string | null;
  balanceRub: number;
  onBack: () => void;
  /** Контент внутри боковой шторки — без «Назад» и page-отступов */
  embedded?: boolean;
  /** CTA вынесен в footer шторки */
  hideCta?: boolean;
};

function VariantShell({
  embedded,
  onBack,
  maxWidthClass,
  children,
}: {
  embedded?: boolean;
  onBack: () => void;
  maxWidthClass: string;
  children: React.ReactNode;
}) {
  return (
    <div className={embedded ? 'w-full' : `mx-auto w-full ${maxWidthClass} px-6 py-8`}>
      {!embedded ? <BackButton onClick={onBack} /> : null}
      {children}
    </div>
  );
}

function requisitesRenderer(props: TopUpProps) {
  const { amountRub, hideCta } = props;
  return (extra?: { hideActions?: boolean }) => (
    <RequisitesPaymentBlock amountRub={amountRub} hideActions={extra?.hideActions ?? hideCta} />
  );
}

/** RITM RtFormFieldText · primary fill + суффикс ₽, лейбл снаружи */
function AmountInput({
  amount,
  setAmount,
  amountError,
  label,
  minAmount,
}: Pick<TopUpProps, 'amount' | 'setAmount' | 'amountError'> & {
  label?: string;
  minAmount: number;
}) {
  return (
    <div className="flex w-full flex-col gap-1">
      {label ? (
        <label
          htmlFor="top-up-amount"
          className="mb-0 block text-[16.8px] font-medium leading-6 tracking-[0.4px] text-black"
        >
          {label}
        </label>
      ) : null}
      <div
        className={`flex min-h-9 w-full max-w-[300px] cursor-text items-center rounded-[10px] px-4 py-1 transition-colors ${
          amountError
            ? 'border border-red-300 bg-[#f6f6f8] focus-within:border-red-400 focus-within:bg-white'
            : 'border border-transparent bg-[#f6f6f8] hover:bg-[#f0f0f2] focus-within:border-black focus-within:bg-white'
        }`}
        onClick={(e) => {
          const input = (e.currentTarget as HTMLElement).querySelector('input');
          input?.focus();
        }}
      >
        <span className="flex min-w-0 w-full items-center gap-1">
          <input
            id="top-up-amount"
            type="text"
            inputMode="numeric"
            value={displayAmount(amount)}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
            placeholder="0"
            className="min-w-0 flex-1 bg-transparent text-sm font-medium tabular-nums leading-4 tracking-[0.3px] text-black outline-none placeholder:text-[#9191a0]"
            aria-label={label || 'Сумма'}
          />
          <span className="shrink-0 text-sm font-medium leading-4 tracking-[0.3px] text-[#9191a0]">₽</span>
        </span>
      </div>
      <p
        className={`mb-0 text-[11.2px] leading-4 tracking-[0.2px] ${amountError ? 'text-red-500' : 'text-[#63616c]'}`}
      >
        {amountError ?? `От ${formatMoney(minAmount)} ₽, кратно ${AMOUNT_STEP}`}
      </p>
    </div>
  );
}

/** Сумма + способ — сплошная белая модалка без островов */
function KeypadVariant(props: TopUpProps) {
  const { method, setMethod, amount, setAmount, amountRub, amountError, onBack, embedded, hideCta } =
    props;
  const requisites = requisitesRenderer(props);
  const valid = !amountError;
  return (
    <VariantShell embedded={embedded} onBack={onBack} maxWidthClass="max-w-[980px]">
      <section
        className={`flex w-full flex-col gap-8 ${embedded ? '' : 'mx-auto mt-6 max-w-[560px]'}`}
      >
        <div>
          {embedded ? null : (
            <p className="mb-0 text-sm text-gray-500">Пополнение счёта WB Продвижение</p>
          )}
          <div className={embedded ? '' : 'mt-5'}>
            <AmountInput
              amount={amount}
              setAmount={setAmount}
              amountError={amountError}
              minAmount={minAmountForMethod(method)}
              label="Сумма"
            />
          </div>
        </div>

        <div>
          <p className="mb-3 text-[16.8px] font-medium leading-6 tracking-[0.4px] text-black">Способ оплаты</p>
          <div className="flex w-full flex-wrap items-center gap-3">
            {METHODS.map((id) => {
              const selected = method === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMethod(id)}
                  aria-pressed={selected}
                  className={`relative flex h-[120px] min-h-[120px] min-w-[200px] max-w-[300px] flex-[1_0_0] items-start rounded-2xl border border-[#f0f0f2] p-3 text-left outline-none transition-colors focus-visible:outline-none ${
                    selected ? 'bg-[#f6f6f8]' : 'bg-white hover:bg-[#f6f6f8]'
                  }`}
                >
                  <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        selected ? 'bg-black text-white' : 'bg-[#e6e6e6] text-black'
                      }`}
                    >
                      <MethodIcon method={id} className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex w-full flex-col break-words">
                      <span className="block text-[16.8px] font-normal leading-6 tracking-[0.4px] text-black">
                        {METHOD_META[id].title}
                      </span>
                      {METHOD_META[id].details.map((line) => (
                        <span
                          key={line}
                          className={`block text-sm leading-5 tracking-[0.3px] ${
                            selected ? 'text-[#757382]' : 'text-[#9191a0]'
                          }`}
                        >
                          {line}
                        </span>
                      ))}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {!hideCta && method !== 'requisites' ? (
            <PayButton
              method={method}
              amountRub={amountRub}
              disabled={!valid}
              className="mt-4 w-full"
            />
          ) : null}
        </div>
        {method === 'requisites' ? (
          <div className="mt-4">{requisites({ hideActions: hideCta })}</div>
        ) : null}
      </section>
    </VariantShell>
  );
}

function TopUpFlow({
  embedded = false,
  hideCta = false,
  onBack,
  method,
  setMethod,
  amount,
  setAmount,
}: {
  embedded?: boolean;
  hideCta?: boolean;
  onBack: () => void;
  method: PaymentMethod;
  setMethod: (m: PaymentMethod) => void;
  amount: string;
  setAmount: (v: string) => void;
}) {
  const { profileId } = useProfile();
  const amountRub = parseAmountRub(amount);

  const minAmount = minAmountForMethod(method);
  const amountError = useMemo(() => {
    if (!amount.trim() || Number.isNaN(amountRub)) return 'Укажите сумму';
    if (amountRub < minAmount) return `Минимальный платёж — ${formatMoney(minAmount)} ₽`;
    if (amountRub % AMOUNT_STEP !== 0) return `Сумма должна быть кратна ${AMOUNT_STEP}`;
    return null;
  }, [amount, amountRub, minAmount]);

  return (
    <KeypadVariant
      method={method}
      setMethod={setMethod}
      amount={amount}
      setAmount={setAmount}
      amountRub={amountRub}
      amountError={amountError}
      balanceRub={PROMOTION_ACCOUNT_BALANCE_BY_PROFILE[profileId] ?? 0}
      onBack={onBack}
      embedded={embedded}
      hideCta={hideCta}
    />
  );
}

/** Слушает openFinanceTopUp() и открывает страницу пополнения. */
export function FinanceTopUpSheetHost() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(
    () =>
      subscribeFinanceTopUpOpen(() => {
        navigate(financeTopUpPath(pathname));
      }),
    [navigate, pathname],
  );

  return null;
}

/** Страница пополнения: та же вёрстка, что была в шторке. */
const FinanceTopUpPage: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [method, setMethod] = useState<PaymentMethod>('sbp');
  const [amount, setAmount] = useState(String(MIN_AMOUNT_SBP_CARD));

  const onBack = () => navigate(financeHomePath(pathname));

  const selectMethod = (next: PaymentMethod) => {
    setMethod(next);
    setAmount(String(minAmountForMethod(next)));
  };

  const amountRub = parseAmountRub(amount);
  const minAmount = minAmountForMethod(method);
  const amountError = useMemo(() => {
    if (!amount.trim() || Number.isNaN(amountRub)) return 'Укажите сумму';
    if (amountRub < minAmount) return `Минимальный платёж — ${formatMoney(minAmount)} ₽`;
    if (amountRub % AMOUNT_STEP !== 0) return `Сумма должна быть кратна ${AMOUNT_STEP}`;
    return null;
  }, [amount, amountRub, minAmount]);
  const canPay = !amountError && method !== 'requisites';
  const showRequisitesActions = method === 'requisites';
  return (
    <main className="mx-auto w-full max-w-[1920px] px-6 py-3">
      <div className="mx-auto flex w-full max-w-[700px] flex-col rounded-2xl bg-white">
        <div className="shrink-0 px-4 pt-4">
          <h1 className="mb-0 text-[22.4px] font-medium leading-7 tracking-[0.4px] text-black">
            Пополнение счёта
          </h1>
        </div>
        <div className="min-w-0 px-4 pb-6 pt-6">
          <TopUpFlow
            embedded
            hideCta
            onBack={onBack}
            method={method}
            setMethod={selectMethod}
            amount={amount}
            setAmount={setAmount}
          />
        </div>
        {canPay || showRequisitesActions ? (
          <div className="sticky bottom-0 z-10 shrink-0 rounded-b-2xl bg-white px-4 py-2.5">
            <div className="flex items-center justify-between gap-3">
              {canPay ? (
                <PayButton
                  method={method}
                  amountRub={amountRub}
                  disabled={!!amountError}
                />
              ) : (
                <RequisitesActionButtons
                  amountRub={amountRub}
                  layout="sheet"
                  actions="both"
                  disabled={!!amountError}
                />
              )}
              <SecurityHintIcon />
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
};

export default FinanceTopUpPage;
