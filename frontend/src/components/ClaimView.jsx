import { computeSplitSummary, fmtMoney } from '../lib/splitMath';

export default function ClaimView({
  split,
  activeParticipantId,
  onNameChange,
  onSwitchParticipant,
  onAddParticipant,
  onToggleClaim,
  onSeeResults,
}) {
  const activeParticipant =
    split.participants.find((p) => p.id === activeParticipantId) || split.participants[0];

  const summary = computeSplitSummary(split);
  const mySummary = summary.people.find((p) => p.id === activeParticipantId);

  return (
    <main className="flex-1 px-page-margin pb-36 flex flex-col gap-gutter-lg">
      {/* Join This Bill & Name Input */}
      <section className="bg-light-surface-container-lowest rounded-lg p-gutter-lg border border-light-outline-variant shadow-[0_2px_12px_-2px_rgba(15,23,42,0.06)] flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h1 className="font-headline text-headline-md text-light-on-surface">Join this bill</h1>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            {split.participants.length} {split.participants.length === 1 ? 'person' : 'people'}
          </span>
        </div>

        <label className="w-full flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">Your name</span>
          <input
            type="text"
            value={activeParticipant?.name ?? ''}
            placeholder="Enter your name"
            onChange={(e) => onNameChange(e.target.value)}
            className="min-h-[48px] w-full rounded-md bg-light-surface-container-low border border-light-outline px-gutter-lg py-gutter-md text-body-lg text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:border-fresh-green focus:ring-2 focus:ring-fresh-green/20 focus:outline-none"
          />
        </label>

        {/* Quick participant switcher for multi-person testing */}
        <div className="flex flex-wrap items-center gap-gutter-xs">
          {split.participants.map((p) => {
            const isCurrent = p.id === activeParticipantId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSwitchParticipant(p.id)}
                className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm transition-colors ${
                  isCurrent
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container text-light-on-surface hover:bg-light-outline-variant'
                }`}
              >
                {p.name.trim() || 'Guest'}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onAddParticipant}
            className="px-gutter-md py-gutter-xs rounded-full border border-dashed border-light-outline text-light-on-surface-variant font-label text-label-sm hover:text-light-on-surface"
          >
            + Friend
          </button>
        </div>
      </section>

      {/* Dish List */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-baseline justify-between">
          <h2 className="font-title text-title-md text-light-on-surface">Tap what you ate</h2>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Includes fair tax split
          </span>
        </div>

        <div className="flex flex-col gap-gutter-md">
          {split.items.map((dish) => {
            const selected = (dish.claimed_by || []).includes(activeParticipantId);
            const claimers = (dish.claimed_by || [])
              .map((pid) => split.participants.find((p) => p.id === pid))
              .filter(Boolean);
            const splitCount = claimers.length;
            const perPersonSen = splitCount > 0 ? Math.round(dish.price_sen / splitCount) : dish.price_sen;

            return (
              <div
                key={dish.id}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                onClick={() => onToggleClaim(dish.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggleClaim(dish.id);
                  }
                }}
                className={
                  selected
                    ? 'w-full min-h-[72px] bg-light-primary-container/40 rounded-lg p-gutter-lg border-2 border-fresh-green shadow-[0_2px_12px_-2px_rgba(22,163,74,0.12)] flex items-center justify-between gap-gutter-md cursor-pointer active:scale-[0.99] transition-[transform,background-color] duration-tap-feedback ease-tap-feedback'
                    : 'w-full min-h-[72px] bg-light-surface-container-lowest rounded-lg p-gutter-lg border border-light-outline-variant shadow-[0_2px_12px_-2px_rgba(15,23,42,0.06)] flex items-center justify-between gap-gutter-md cursor-pointer hover:bg-light-surface-container-low active:scale-[0.99] transition-[transform,background-color] duration-tap-feedback ease-tap-feedback'
                }
              >
                <div className="flex flex-col gap-gutter-xs min-w-0 flex-1">
                  <h3 className="font-title text-title-md text-light-on-surface truncate">
                    {dish.name || 'Unnamed item'}
                  </h3>
                  <p
                    className={
                      selected && splitCount > 1
                        ? 'font-label text-label-md text-light-primary tabular-nums'
                        : 'font-body text-body-md text-light-on-surface-variant tabular-nums'
                    }
                  >
                    {splitCount > 1
                      ? `Split ${splitCount} ways: ${fmtMoney(perPersonSen, split.currency)} each`
                      : fmtMoney(dish.price_sen, split.currency)}
                  </p>
                </div>

                <div className="flex items-center gap-gutter-xs shrink-0">
                  {claimers.length > 0 && (
                    <div className="flex -space-x-1.5 mr-gutter-xs">
                      {claimers.map((c) => {
                        const init = (c.name.trim().charAt(0) || '?').toUpperCase();
                        const isMe = c.id === activeParticipantId;
                        return (
                          <span
                            key={c.id}
                            className={`w-7 h-7 rounded-full border-2 border-light-surface-container-lowest font-label text-label-sm inline-flex items-center justify-center ${
                              isMe
                                ? 'bg-light-primary text-light-on-primary'
                                : 'bg-light-surface-container text-light-on-surface'
                            }`}
                          >
                            {init}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  <span
                    className={`material-symbols-outlined text-[26px] ${
                      selected ? 'text-fresh-green' : 'text-light-outline'
                    }`}
                    style={selected ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    {selected ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md md:max-w-xl lg:max-w-2xl bg-light-surface-container-lowest border-t border-light-outline-variant px-page-margin py-gutter-lg shadow-[0_-4px_16px_-4px_rgba(15,23,42,0.08)] flex flex-col gap-gutter-md z-20">
        <div className="flex items-baseline justify-between">
          <span className="font-body text-body-md text-light-on-surface-variant">Your total so far</span>
          <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
            {fmtMoney(mySummary ? mySummary.total_sen : 0, split.currency)}
          </span>
        </div>
        <button
          type="button"
          onClick={onSeeResults}
          className="w-full min-h-[52px] px-gutter-xl py-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm shadow-sm hover:opacity-95 active:scale-[0.98] transition-[transform,opacity] duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fresh-green focus-visible:ring-offset-2"
        >
          <span>See who owes what</span>
        </button>
      </div>
    </main>
  );
}
