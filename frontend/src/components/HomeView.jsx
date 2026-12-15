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
    <main className="flex-1 px-page-margin pb-section flex flex-col justify-center gap-section">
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

      <section className="flex flex-col items-center text-center gap-gutter-lg pt-gutter-md">
        <div className="w-16 h-16 rounded-2xl bg-light-primary-container text-fresh-green inline-flex items-center justify-center shadow-sm">
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
            receipt_long
          </span>
        </div>

        <div className="flex flex-col gap-gutter-sm max-w-md">
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
            Split any bill in seconds
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
            Snap the receipt, share one link, and let everyone tap what they ate. Tax and service charge split fairly.
          </p>
        </div>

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

      {/* Action Zone */}
      <section className="w-full max-w-md mx-auto flex flex-col items-center gap-gutter-sm">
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
          className="w-full min-h-[48px] px-gutter-lg py-gutter-md rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm hover:bg-light-primary-container/30 active:scale-[0.98] transition-[transform,background-color] duration-tap-feedback ease-tap-feedback"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            photo_library
          </span>
          <span>Upload from gallery</span>
        </button>

        <div className="flex items-center gap-gutter-md pt-gutter-xs">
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
