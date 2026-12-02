import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PROMOTION_ACCOUNT_BALANCE_BY_PROFILE } from '../components/AppHeader';
import { FileDownload, QrCode, X } from '../components/Icons';
import { useProfile } from '../components/ProfileContext';
import { RitmNotification } from '../components/RitmNotification';
import { financeHomePath, financeTopUpPath } from '../utils/financeRoutes';
import { openFinanceTopUp, subscribeFinanceTopUpOpen } from '../utils/financeTopUpSheet';

export { openFinanceTopUp } from '../utils/financeTopUpSheet';

const MIN_AMOUNT = 500;
const AMOUNT_STEP = 50;
const PERSONAL_PAYMENT_ID = '250010406';

const RECIPIENT_DETAILS = [
  { label: 'Банковский код', value: 'CRTUGE22' },
  { label: 'Получатель', value: 'შპს ტრანსკომ გრუპ' },
  { label: 'Расчётный счёт', value: 'GE82CR0000009563993602' },
] as const;

type PaymentMethod = 'sbp' | 'card' | 'qr' | 'requisites';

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

/** НДС 18% внутри суммы (как в назначении платежа GE). */
function vatIncludedRub(amountRub: number): number {
  return Math.round(((amountRub * 18) / 118) * 100) / 100;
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

function vatLabelRub(amountRub: number): string {
  return vatIncludedRub(amountRub).toLocaleString('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function amountVatPurposeTail(amountRub: number): string {
  return `${amountRub} GEL, в т.ч. НДС 18% ${vatLabelRub(amountRub)} GEL`;
}

function buildPaymentPurpose(amountRub: number): string {
  return (
    `${PERSONAL_PAYMENT_ID} Оказание услуги по размещению ИМ по договору Оферты` +
    ` сумма ${amountVatPurposeTail(amountRub)}`
  );
}

function PurposeAmountVatBold({ purpose, amountRub }: { purpose: string; amountRub: number }) {
  const needle = amountVatPurposeTail(amountRub);
  const idx = purpose.indexOf(needle);
  if (idx < 0) return <>{purpose}</>;
  return (
    <>
      {purpose.slice(0, idx)}
      <strong className="font-semibold text-gray-900">{needle}</strong>
      {purpose.slice(idx + needle.length)}
    </>
  );
}

function highlightPurposeHtml(purpose: string, amountRub: number): string {
  const needle = amountVatPurposeTail(amountRub);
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
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-[#F3F5F8] hover:text-gray-900"
      aria-label={`Скопировать: ${label}`}
      title="Скопировать"
      >
        <CopyIcon className="h-4 w-4" />
    </button>
  );
}

async function downloadRequisitesPdf(amountRub: number, paymentPurpose: string) {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText =
    'position:fixed;left:-10000px;top:0;width:720px;padding:0;margin:0;background:#fff;z-index:-1;';

  const detailRows = RECIPIENT_DETAILS.map(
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
          <div style="font-size:14px;line-height:1.45;">${highlightPurposeHtml(paymentPurpose, amountRub)}</div>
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
  const paymentPurpose = useMemo(() => buildPaymentPurpose(amountRub), [amountRub]);
  const qrSeed = `${paymentPurpose}|${amountRub}`;
  const sheet = layout === 'sheet';
  const payQrLabel = 'QR для оплаты';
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
      <div className={sheet ? 'flex items-center gap-3' : 'flex flex-col gap-3'}>
        {sheet ? (
          <>
            {showPdf ? (
              <button
                type="button"
                onClick={() => {
                  if (pdfBusy) return;
                  setPdfBusy(true);
                  void downloadRequisitesPdf(amountRub, paymentPurpose)
                    .catch(() => setErrorNotice('Не удалось скачать PDF'))
                    .finally(() => setPdfBusy(false));
                }}
                disabled={pdfBusy || disabled}
                className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#E8E9ED] px-5 text-sm font-semibold text-gray-900 transition-colors hover:bg-[#DEDFE4] disabled:opacity-50 ${
                  pdfBusy ? 'disabled:cursor-wait' : 'disabled:cursor-not-allowed disabled:hover:bg-[#E8E9ED]'
                }`}
              >
                <FileDownload className="h-4 w-4" />
                {pdfBusy ? 'Готовим файл…' : 'Реквизиты в PDF'}
              </button>
            ) : null}
            {showQr ? (
              <button
                type="button"
                onClick={() => setQrEnlarged(true)}
                disabled={disabled}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1C1C1E] px-5 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[#1C1C1E]"
              >
                <QrCode className="h-4 w-4" aria-hidden />
                {payQrLabel}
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
                  void downloadRequisitesPdf(amountRub, paymentPurpose)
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

function RequisitesPaymentBlock({
  amount,
  amountRub,
  amountError,
  onAmountChange,
  hideAmount = false,
  bare = false,
  hideActions = false,
}: {
  amount: string;
  amountRub: number;
  amountError: string | null;
  onAmountChange: (value: string) => void;
  /** Сумма уже введена выше на странице */
  hideAmount?: boolean;
  /** Без внешней обёртки — карточка рисуется сама */
  bare?: boolean;
  /** PDF/QR вынесены наружу (sticky footer) — в карточке остаётся только PDF */
  hideActions?: boolean;
}) {
  const [copyNotice, setCopyNotice] = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const paymentPurpose = useMemo(() => buildPaymentPurpose(amountRub), [amountRub]);
  const notifyCopied = () => setCopyNotice('Скопировано');
  const amountCopyValue = Number.isNaN(amountRub) ? amount : String(amountRub);
  const invalidAmount = !!amountError;

  const card = (
    <div className="w-full overflow-hidden rounded-2xl bg-[#F2F2F7]">
      <div className="px-4 pb-2 pt-4 sm:px-5">
        <p className="mb-3 text-base font-semibold text-gray-900">Реквизиты получателя</p>

        {hideAmount ? null : (
          <div className="mb-3">
            <label htmlFor="top-up-amount" className="block text-sm text-gray-500">
              Пополнить на сумму
            </label>
            <div className="mt-2 flex items-center gap-2">
              <div className="relative w-48">
                <input
                  id="top-up-amount"
                  type="text"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => onAmountChange(e.target.value.replace(/[^\d\s]/g, ''))}
                  className="h-12 w-full rounded-xl border border-transparent bg-white px-4 pr-9 text-lg font-semibold tabular-nums text-gray-900 outline-none transition-colors hover:bg-[#F7F8FA] focus:border-[#9A41FE] focus:ring-1 focus:ring-[#9A41FE]"
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
                  ₽
                </span>
              </div>
              <PlainCopyIconButton label="Сумма" value={amountCopyValue} onCopied={notifyCopied} />
            </div>
            {amountError ? <p className="mb-0 mt-1.5 text-xs text-red-500">{amountError}</p> : null}
          </div>
        )}

        <div className="border-t border-[#E4E5EA] py-3">
          <p className="mb-2 text-sm text-gray-500">Назначение платежа</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <p className="mb-0 text-sm leading-snug text-gray-500">
              <span className="font-semibold text-[#E4572E]">{PERSONAL_PAYMENT_ID}</span>
              {' — ваш личный идентификатор. Назначение копируйте полностью.'}
            </p>
            <p className="mb-0 select-text text-sm leading-snug text-gray-900">
              <PurposeAmountVatBold purpose={paymentPurpose} amountRub={amountRub} />
            </p>
          </div>
        </div>

        <dl className="m-0">
          {RECIPIENT_DETAILS.map((row) => (
            <div
              key={row.label}
              className="flex items-start justify-between gap-4 border-t border-[#E4E5EA] py-3"
            >
              <dt className="w-[42%] shrink-0 text-sm text-gray-500">{row.label}</dt>
              <dd className="m-0 min-w-0 flex-1 select-text text-right text-sm text-gray-900">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="px-4 pb-4 pt-1 sm:px-5">
        <button
          type="button"
          disabled={pdfBusy || invalidAmount}
          onClick={() => {
            if (pdfBusy || invalidAmount) return;
            setPdfBusy(true);
            void downloadRequisitesPdf(amountRub, paymentPurpose)
              .catch(() => setErrorNotice('Не удалось скачать PDF'))
              .finally(() => setPdfBusy(false));
          }}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1C1C1E] px-5 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FileDownload className="h-4 w-4" />
          {pdfBusy ? 'Готовим файл…' : 'Скачать в PDF'}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {copyNotice ? (
        <RitmNotification
          message={copyNotice}
          durationMs={2000}
          onClose={() => setCopyNotice(null)}
        />
      ) : null}
      {errorNotice ? (
        <RitmNotification
          message={errorNotice}
          durationMs={2000}
          onClose={() => setErrorNotice(null)}
        />
      ) : null}
      {bare ? card : <div className="mt-6 w-full max-w-[560px]">{card}</div>}
      {hideActions ? null : (
        <div className="mt-3">
          <RequisitesActionButtons amountRub={amountRub} layout="stack" actions="qr" />
        </div>
      )}
    </>
  );
}


const METHOD_META: Record<PaymentMethod, { title: string; eta: string }> = {
  sbp: { title: 'СБП', eta: 'до 15 минут' },
  card: { title: 'Банковская карта', eta: 'Visa, MasterCard и МИР · до 1 часа' },
  requisites: { title: 'По реквизитам', eta: 'до 5 рабочих дней' },
};

const METHODS: PaymentMethod[] = ['sbp', 'card', 'requisites'];

function SbpIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M3 6.5 7 4v16l-4-2.5z" fill="#5B57A2" />
      <path d="M7 4l5 3v4.5L7 8.5z" fill="#D90751" />
      <path d="M7 15.5l5-3V17l-5 3z" fill="#FAB718" />
      <path d="M12 7l5-3v6.5l-5 3z" fill="#ED6F26" />
      <path d="M12 13.5l5-3V20l-5-3z" fill="#63B22F" />
      <path d="M17 4l4 2.5v11L17 20z" fill="#1487C9" />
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

function BankIcon({ className }: { className?: string }) {
    return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden>
      <path d="M3 9.5 12 4l9 5.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3.5 20h17" strokeLinecap="round" />
    </svg>
  );
}

function MethodIcon({ method, className }: { method: PaymentMethod; className?: string }) {
  if (method === 'sbp') return <SbpIcon className={className} />;
  if (method === 'card') return <CardIcon className={className} />;
  return <BankIcon className={className} />;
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
        className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-medium text-gray-500 transition-colors hover:bg-[#F2F2F7] hover:text-gray-700"
        aria-label="Данные защищены"
        aria-expanded={open}
      >
        <ShieldIcon className="h-5 w-5 shrink-0" />
        <span>Данные защищены</span>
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
    method === 'sbp' ? 'Оплатить через СБП' : method === 'card' ? 'Оплатить картой' : 'Получить реквизиты';
  return (
    <button
      type="button"
      disabled={disabled}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#9A41FE] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#8a38e8] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {label}
      {!disabled && method !== 'requisites' ? (
        <span className="tabular-nums opacity-80">· {formatMoney(amountRub)} ₽</span>
      ) : null}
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
  const { amount, amountRub, amountError, setAmount, hideCta } = props;
  return (extra?: { bare?: boolean; hideAmount?: boolean; hideActions?: boolean }) => (
    <RequisitesPaymentBlock
      amount={amount}
      amountRub={amountRub}
      amountError={amountError}
      onAmountChange={setAmount}
      bare={extra?.bare}
      hideAmount={extra?.hideAmount}
      hideActions={extra?.hideActions ?? hideCta}
    />
  );
}

/** RITM RtFormFieldText · primary fill + суффикс ₽, лейбл снаружи */
function AmountInput({
  amount,
  setAmount,
  amountError,
  label,
}: Pick<TopUpProps, 'amount' | 'setAmount' | 'amountError'> & { label?: string }) {
  return (
    <div className="w-1/2 max-w-full">
      {label ? (
        <label
          htmlFor="top-up-amount"
          className="mb-2 block text-base font-semibold leading-5 text-gray-900"
        >
          {label}
        </label>
      ) : null}
      <div
        className={`flex h-12 cursor-text items-center rounded-[10px] px-3 transition-colors ${
          amountError
            ? 'border border-red-300 bg-[#F2F2F7] focus-within:border-red-400 focus-within:bg-white'
            : 'border border-transparent bg-[#F2F2F7] hover:bg-[#EBEBF0] focus-within:border-black focus-within:bg-white'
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
            className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold tabular-nums leading-5 text-gray-900 outline-none placeholder:text-gray-400"
            aria-label={label || 'Сумма'}
          />
          <span className="shrink-0 text-[14px] font-medium text-[#A0A0AB]">₽</span>
        </span>
            </div>
      <p className={`mb-0 mt-1.5 text-[12px] ${amountError ? 'text-red-500' : 'text-gray-400'}`}>
        {amountError ?? `От ${formatMoney(MIN_AMOUNT)} ₽, кратно ${AMOUNT_STEP}`}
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
        className={`flex w-full flex-col gap-6 ${embedded ? '' : 'mx-auto mt-6 max-w-[560px]'}`}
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
              label="Сумма"
            />
        </div>
      </div>

        <div className="border-t border-gray-100" />

        <div>
          <p className="mb-3 text-base font-semibold text-gray-900">Способ оплаты</p>
          <div className="grid grid-cols-3 gap-2">
            {METHODS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setMethod(id)}
                className={`flex min-w-0 flex-col items-start gap-3 rounded-2xl px-3 py-3 text-left transition-colors ${
                  method === id
                    ? 'border border-transparent bg-[#F2F2F7]'
                    : 'border border-gray-200 bg-white hover:bg-[#F6F6F8]'
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F2F2F7] text-gray-700">
                  <MethodIcon method={id} className="h-5 w-5" />
                </span>
                <span className="min-w-0 w-full">
                  <span className="block text-[15px] font-medium leading-snug text-gray-900">
                    {METHOD_META[id].title}
                  </span>
                  <span className="mt-1 block text-xs leading-snug text-gray-500">
                    {METHOD_META[id].eta}
                  </span>
                </span>
              </button>
            ))}
          </div>
          {!hideCta && method !== 'requisites' ? (
            <PayButton
              method={method}
              amountRub={amountRub}
              disabled={!valid}
              className="mt-4 h-12 w-full rounded-2xl"
            />
        ) : null}
        </div>
        {method === 'requisites' ? (
          <>
            <div className="border-t border-gray-100" />
            {requisites({ bare: true, hideAmount: true, hideActions: hideCta })}
          </>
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

  const amountError = useMemo(() => {
    if (!amount.trim() || Number.isNaN(amountRub)) return 'Укажите сумму';
    if (amountRub < MIN_AMOUNT) return `Минимальный платёж — ${formatMoney(MIN_AMOUNT)} ₽`;
    if (amountRub % AMOUNT_STEP !== 0) return `Сумма должна быть кратна ${AMOUNT_STEP}`;
    return null;
  }, [amount, amountRub]);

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
  const [amount, setAmount] = useState(String(5_000));

  const onBack = () => navigate(financeHomePath(pathname));

  const amountRub = parseAmountRub(amount);
  const amountError = useMemo(() => {
    if (!amount.trim() || Number.isNaN(amountRub)) return 'Укажите сумму';
    if (amountRub < MIN_AMOUNT) return `Минимальный платёж — ${formatMoney(MIN_AMOUNT)} ₽`;
    if (amountRub % AMOUNT_STEP !== 0) return `Сумма должна быть кратна ${AMOUNT_STEP}`;
    return null;
  }, [amount, amountRub]);
  const canPay = !amountError && method !== 'requisites';
  const showRequisitesActions = method === 'requisites';
  return (
    <main className="mx-auto w-full max-w-[1920px] px-6 py-3">
      <div className="mx-auto flex w-full max-w-[720px] flex-col rounded-2xl bg-white shadow-sm">
        <div className="shrink-0 px-6 pb-2 pt-6 sm:px-7">
          <h1 className="mb-0 text-[22px] font-bold tracking-tight text-gray-900">
            Пополнение счёта
          </h1>
        </div>
        <div className="min-w-0 px-6 pb-5 pt-5 sm:px-7">
          <TopUpFlow
            embedded
            hideCta
            onBack={onBack}
            method={method}
            setMethod={setMethod}
            amount={amount}
            setAmount={setAmount}
          />
        </div>
        {canPay || showRequisitesActions ? (
          <div className="sticky bottom-0 z-10 shrink-0 rounded-b-2xl border-t border-gray-100 bg-white px-6 pb-4 pt-3 sm:px-7">
            <div className="flex items-center justify-between gap-3">
              {canPay ? (
                <PayButton
                  method={method}
                  amountRub={amountRub}
                  disabled={!!amountError}
                  className="h-12 min-w-[220px] rounded-2xl"
                />
              ) : (
                <RequisitesActionButtons
                  amountRub={amountRub}
                  layout="sheet"
                  actions="qr"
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
