import React from 'react';
import {
  isCampaignsListSuggestedProductReason,
  SUGGESTED_PRODUCT_REASON_ICON,
  type CampaignsListSuggestedProductReason,
} from './NotPromotedBonusCampaignOffer';

export function suggestedReasonOf(source: string | undefined | null) {
  return isCampaignsListSuggestedProductReason(source) ? source : null;
}

type SuggestedReasonItem = { productName: string; reason: CampaignsListSuggestedProductReason };

/** Шапка острова: иконка слева, заголовок и подпись одной колонкой. */
export function SuggestedReasonHeading({
  items,
  fallbackTitle,
}: {
  items: SuggestedReasonItem[];
  fallbackTitle: React.ReactNode;
}) {
  if (items.length === 0) {
    return (
      <h2 className="text-[22px] font-bold leading-7 tracking-[0.4px] text-gray-900">
        {fallbackTitle}
      </h2>
    );
  }

  const first = items[0]!;
  const { Icon, className } = SUGGESTED_PRODUCT_REASON_ICON[first.reason];

  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white">
        <Icon className={`h-5 w-5 ${className}`} />
      </span>
      <div className="min-w-0">
        <h2 className="mb-0 text-[22px] font-bold leading-7 tracking-[0.4px] text-gray-900">
          {first.reason} — запускаем «{first.productName}»
        </h2>
        <p className="mb-2 mt-0 text-[14px] font-normal leading-5 text-[#63616C]">
          Подобрали настройки для наиболее эффективного запуска кампании
        </p>
      </div>
    </div>
  );
}
