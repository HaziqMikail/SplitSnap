export default function Header({ showBack, onBack, onHome }) {
  return (
    <header className="px-page-margin pt-gutter-lg pb-gutter-md flex items-center justify-between">
      {showBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="w-9 h-9 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low inline-flex items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
        </button>
      ) : (
        <div className="w-9 h-9" />
      )}

      <button
        type="button"
        onClick={onHome}
        className="inline-flex items-center gap-gutter-sm focus:outline-none"
      >
        <span className="w-9 h-9 rounded-md bg-fresh-green text-light-on-primary inline-flex items-center justify-center shadow-sm">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            receipt_long
          </span>
        </span>
        <span className="font-headline text-headline-md text-light-on-surface tracking-tight">
          SplitSnap
        </span>
      </button>

      <div className="w-9 h-9" />
    </header>
  );
}
