import React, { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';

function tipWidthPx(widthClass: string): number {
  const remMatch = widthClass.match(/w-\[(\d+(?:\.\d+)?)rem\]/);
  return remMatch ? Number(remMatch[1]) * 16 : 256;
}

function positionFor(anchorEl: HTMLElement, widthClass: string) {
  const rect = anchorEl.getBoundingClientRect();
  const tipWidth = tipWidthPx(widthClass);
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - tipWidth - 8));
  return { top: rect.bottom + 6, left };
}

/** Тултип поверх overflow сайдбара — fixed + portal в body */
export function FinanceFloatingTip({
  open,
  anchorEl,
  widthClass = 'w-[16rem]',
  onMouseEnter,
  onMouseLeave,
  children,
}: {
  open: boolean;
  anchorEl: HTMLElement | null;
  widthClass?: string;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  children: React.ReactNode;
}) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(() =>
    open && anchorEl ? positionFor(anchorEl, widthClass) : null,
  );

  useLayoutEffect(() => {
    if (!open || !anchorEl) {
      setPos(null);
      return;
    }
    const update = () => setPos(positionFor(anchorEl, widthClass));
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, anchorEl, widthClass]);

  if (!open || !anchorEl) return null;
  const style = pos ?? positionFor(anchorEl, widthClass);

  return createPortal(
    <div
      role="tooltip"
      className={`fixed z-[400] ${widthClass} rounded-xl bg-gray-900 px-3 py-2.5 text-left text-xs font-normal leading-snug text-white shadow-lg`}
      style={{ top: style.top, left: style.left }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <span
        className="absolute bottom-full left-3 border-x-[7px] border-b-[8px] border-x-transparent border-b-gray-900"
        aria-hidden
      />
      {children}
    </div>,
    document.body,
  );
}
