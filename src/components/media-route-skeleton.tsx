"use client";
import { useI18n } from "@/components/i18n-provider";
import { RadioPacisSpinner } from "@/components/radio-pacis-spinner";
export function MediaRouteSkeleton({ cards = 6 }: { cards?: number }) {
  const { dictionary: t } = useI18n();
  return <main className="route-skeleton" aria-busy="true" aria-label={t.common.loading}>
    <div className="skeleton-hero"><RadioPacisSpinner compact label={t.common.loading} /></div>
    <div className="container skeleton-grid">
      {Array.from({ length: cards }, (_, index) => <div className="skeleton-card" key={index}><span /><i /><i /><i /></div>)}
    </div>
  </main>;
}
