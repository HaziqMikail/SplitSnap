import { useState } from 'react';
import { computeSplitSummary, fmtMoney } from '../lib/splitMath';

export default function ResultsView({ split, activeParticipantId, onReset }) {
  const [expanded, setExpanded] = useState({ [activeParticipantId]: true });
  const [copied, setCopied] = useState(false);

  const summary = computeSplitSummary(split);
  const me = summary.people.find((p) => p.id === activeParticipantId) || summary.people[0];
  const myInitial = (me?.name?.trim().charAt(0) || 'Y').toUpperCase();
  const billTotalSen = summary.people.reduce((acc, p) => acc + p.total_sen, 0);

  const toggleExpand = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copySummary = async () => {
    const lines = ['SplitSnap Bill Summary'];
    summary.people.forEach((p) => {
      lines.push(`- ${p.name}: ${fmtMoney(p.total_sen, split.currency)}`);
    });
    if (summary.unclaimed_count > 0) {
      lines.push(`(Unclaimed: ${fmtMoney(summary.unclaimed_sen, split.currency)})`);
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
    } catch (_) {}
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <main className="flex-1 px-page-margin pb-section flex flex-col gap-gutter-lg">
      {/* Highlighted "You owe" Card */}
      <article className="w-full bg-light-primary-container/50 rounded-lg p-gutter-xl border-2 border-fresh-green shadow-[0_2px_12px_-2px_rgba(22,163,74,0.12)] flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-primary-container">Your share</span>
          <h1 className="font-headline text-headline-md text-light-on-primary-container tabular-nums">
            You owe {fmtMoney(me ? me.total_sen : 0, split.currency)}
          </h1>
        </div>
        <span className="w-12 h-12 rounded-full bg-light-primary text-light-on-primary font-title text-title-lg inline-flex items-center justify-center shrink-0">
          {myInitial}
        </span>
      </article>

      {/* Orange Alert for Unclaimed Dishes */}
      {summary.unclaimed_count > 0 && (
        <div
          role="alert"
          className="w-full rounded-lg bg-light-warning-container border border-warm-orange/40 p-gutter-lg flex items-center gap-gutter-md text-light-on-warning-container"
        >
          <span
            className="material-symbols-outlined text-[22px] text-warm-orange shrink-0"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            warning
          </span>
          <span className="font-label text-label-md flex-1 tabular-nums">
            {summary.unclaimed_count} {summary.unclaimed_count === 1 ? 'item' : 'items'} nobody picked:{' '}
            {fmtMoney(summary.unclaimed_sen, split.currency)}
          </span>
        </div>
      )}

      {/* Summary Card for Each Person */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-baseline justify-between">
          <h2 className="font-title text-title-md text-light-on-surface">Everyone&apos;s total</h2>
          <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
            Split total: {fmtMoney(billTotalSen, split.currency)}
          </span>
        </div>

        <div className="flex flex-col gap-gutter-md">
          {summary.people.map((p) => {
            const isYou = p.id === activeParticipantId;
            const isOpen = !!expanded[p.id];
            const init = (p.name.trim().charAt(0) || '?').toUpperCase();

            return (
              <article
                key={p.id}
                className="w-full bg-light-surface-container-lowest rounded-lg border border-light-outline-variant shadow-[0_2px_12px_-2px_rgba(15,23,42,0.06)] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleExpand(p.id)}
                  className="w-full min-h-[64px] p-gutter-lg flex items-center justify-between gap-gutter-md text-left hover:bg-light-surface-container-low/50 transition-colors"
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <span
                      className={`w-10 h-10 rounded-full font-label text-label-lg inline-flex items-center justify-center shrink-0 ${
                        isYou
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface'
                      }`}
                    >
                      {init}
                    </span>
                    <span className="font-title text-title-md text-light-on-surface truncate">
                      {p.name}
                      {isYou ? ' (You)' : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-sm shrink-0">
                    <span className="font-title text-title-md text-light-on-surface tabular-nums">
                      {fmtMoney(p.total_sen, split.currency)}
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant" aria-hidden="true">
                      {isOpen ? 'expand_less' : 'expand_more'}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-gutter-lg pb-gutter-lg pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs bg-light-surface-container-low/40">
                    <div className="flex items-center justify-between text-body-md text-light-on-surface-variant">
                      <span>Items</span>
                      <span className="tabular-nums">{fmtMoney(p.item_sen, split.currency)}</span>
                    </div>
                    <div className="flex items-center justify-between text-body-md text-light-on-surface-variant">
                      <span>Service charge</span>
                      <span className="tabular-nums">{fmtMoney(p.service_sen, split.currency)}</span>
                    </div>
                    <div className="flex items-center justify-between text-body-md text-light-on-surface-variant">
                      <span>Tax (SST)</span>
                      <span className="tabular-nums">{fmtMoney(p.tax_sen, split.currency)}</span>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Action Buttons */}
      <section className="flex flex-col gap-gutter-sm pt-gutter-sm">
        <button
          type="button"
          onClick={copySummary}
          className="w-full min-h-[56px] px-gutter-xl py-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm shadow-sm hover:opacity-95 active:scale-[0.98] transition-[transform,opacity] duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fresh-green focus-visible:ring-offset-2"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {copied ? 'check' : 'content_copy'}
          </span>
          <span>{copied ? 'Copied for WhatsApp' : 'Copy summary for WhatsApp'}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="w-full min-h-[48px] px-gutter-xl py-gutter-md rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm hover:bg-light-surface-container-low active:scale-[0.98] transition-[transform,background-color] duration-tap-feedback ease-tap-feedback"
        >
          <span>Start new split</span>
        </button>
      </section>
    </main>
  );
}
