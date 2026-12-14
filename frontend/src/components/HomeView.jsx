import { useRef } from 'react';

export default function HomeView({ onFileSelected, onManual, onSample }) {
  const cameraRef = useRef(null);
  const galleryRef = useRef(null);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
    e.target.value = '';
  };

  return (
    <main className="flex-1 px-page-margin pb-section flex flex-col justify-between gap-gutter-xl">
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFile}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />

      <section className="pt-gutter-lg flex flex-col items-center text-center gap-gutter-lg">
        {/* Friendly Receipt Split Preview Card */}
        <div className="w-full bg-light-surface-container-lowest rounded-lg p-gutter-xl border border-light-outline-variant shadow-[0_2px_12px_-2px_rgba(15,23,42,0.06)] flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-10 h-10 rounded-full bg-light-primary-container text-fresh-green inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  restaurant
                </span>
              </span>
              <div className="text-left">
                <p className="font-title text-title-md text-light-on-surface">Table 7 Dinner</p>
                <p className="font-body text-label-sm text-light-on-surface-variant">4 friends splitting</p>
              </div>
            </div>
            <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
              RM 94.60
            </span>
          </div>

          <div className="h-px bg-light-outline-variant" />

          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex -space-x-2">
              {['A', 'W', 'D', 'P'].map((letter, idx) => (
                <span
                  key={letter}
                  className={`w-8 h-8 rounded-full border-2 border-light-surface-container-lowest font-label text-label-sm inline-flex items-center justify-center ${
                    idx % 2 === 0
                      ? 'bg-light-primary-container text-light-on-primary-container'
                      : 'bg-light-surface-container text-light-on-surface'
                  }`}
                >
                  {letter}
                </span>
              ))}
            </div>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm">
              <span
                className="material-symbols-outlined text-[15px] text-fresh-green"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                check_circle
              </span>
              <span>Matched</span>
            </span>
          </div>
        </div>

        {/* App Name & Tagline */}
        <div className="flex flex-col gap-gutter-sm px-gutter-sm">
          <h1 className="font-display text-display-lg-mobile text-light-on-surface text-balance">
            SplitSnap
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
            Snap the bill. Share the link. Everyone taps what they ate.
          </p>
        </div>

        {/* Three Reassurance Chips */}
        <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
          {['No sign-up', 'No install', 'Fair tax split'].map((chip) => (
            <span
              key={chip}
              className="px-gutter-md py-gutter-xs min-h-[36px] rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm inline-flex items-center gap-gutter-xs shadow-sm"
            >
              <span
                className="material-symbols-outlined text-[16px] text-fresh-green"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                check_circle
              </span>
              <span>{chip}</span>
            </span>
          ))}
        </div>
      </section>

      {/* Thumb-friendly Action Zone */}
      <section className="flex flex-col items-center gap-gutter-sm pt-gutter-md">
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          className="w-full min-h-[56px] px-gutter-xl py-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm shadow-sm hover:opacity-95 active:scale-[0.98] transition-[transform,opacity] duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fresh-green focus-visible:ring-offset-2"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            photo_camera
          </span>
          <span>Snap receipt</span>
        </button>

        <button
          type="button"
          onClick={() => galleryRef.current?.click()}
          className="w-full min-h-[48px] px-gutter-lg py-gutter-md rounded-full text-light-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm hover:bg-light-primary-container/50 active:scale-[0.98] transition-[transform,background-color] duration-tap-feedback ease-tap-feedback"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            photo_library
          </span>
          <span>Upload from gallery</span>
        </button>

        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={onManual}
            className="min-h-[44px] px-gutter-sm rounded-full text-light-on-surface-variant font-label text-label-md inline-flex items-center justify-center hover:text-light-on-surface transition-colors underline underline-offset-4"
          >
            Enter items manually
          </button>
          <span className="text-light-outline">·</span>
          <button
            type="button"
            onClick={onSample}
            className="min-h-[44px] px-gutter-sm rounded-full text-light-primary font-label text-label-md inline-flex items-center justify-center hover:opacity-80 transition-opacity underline underline-offset-4"
          >
            Try sample receipt
          </button>
        </div>
      </section>
    </main>
  );
}
