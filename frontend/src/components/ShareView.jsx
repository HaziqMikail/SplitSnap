import { useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';

export default function ShareView({ shareUrl, onPickDishes }) {
  const [copied, setCopied] = useState(false);

  const qrSvg = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(shareUrl);
    qr.make();
    return qr.createSvgTag({ cellSize: 5, margin: 0, scalable: true });
  }, [shareUrl]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch (_) {}
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SplitSnap Bill',
          text: 'Tap what you ate on this bill:',
          url: shareUrl,
        });
        return;
      } catch (_) {}
    }
    copyLink();
  };

  return (
    <main className="flex-1 px-page-margin pb-section flex flex-col justify-between gap-gutter-xl">
      <div className="flex flex-col gap-gutter-lg pt-gutter-sm">
        <div
          role="status"
          className="w-full rounded-lg bg-light-primary-container/70 border border-fresh-green/30 p-gutter-lg flex items-center gap-gutter-md text-light-on-primary-container"
        >
          <span
            className="material-symbols-outlined text-[24px] text-fresh-green shrink-0"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            check_circle
          </span>
          <span className="font-title text-title-md flex-1">Your split is ready</span>
        </div>

        <article className="w-full bg-light-surface-container-lowest rounded-lg p-gutter-lg border border-light-outline-variant shadow-[0_2px_12px_-2px_rgba(15,23,42,0.06)] flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-md text-light-on-surface">Send to your table</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Friends tap what they ate—no login needed.
            </p>
          </header>

          <div className="bg-light-surface-container-low rounded-md border border-light-outline-variant px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-light-on-surface truncate">{shareUrl}</span>
            <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant shrink-0" aria-hidden="true">
              link
            </span>
          </div>

          <footer className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              onClick={copyLink}
              className="min-h-[48px] px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs hover:bg-light-surface-container-low active:scale-[0.98] transition-[transform,background-color] duration-tap-feedback ease-tap-feedback"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span>{copied ? 'Copied' : 'Copy link'}</span>
            </button>

            <button
              type="button"
              onClick={nativeShare}
              className="min-h-[48px] px-gutter-md py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-xs shadow-sm hover:opacity-95 active:scale-[0.98] transition-[transform,opacity] duration-tap-feedback ease-tap-feedback"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                share
              </span>
              <span>Share</span>
            </button>
          </footer>
        </article>

        {/* QR Code Card */}
        <article className="w-full bg-light-surface-container-lowest rounded-lg p-gutter-xl border border-light-outline-variant shadow-[0_2px_12px_-2px_rgba(15,23,42,0.06)] flex flex-col items-center gap-gutter-md">
          <div
            className="p-gutter-md rounded-md bg-neutral-white border border-light-outline-variant w-[172px] h-[172px] flex items-center justify-center [&>svg]:w-[148px] [&>svg]:h-[148px]"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <p className="font-body text-body-md text-light-on-surface-variant text-center">
            Or let friends scan right at the table
          </p>
        </article>
      </div>

      <div className="pt-gutter-sm">
        <button
          type="button"
          onClick={onPickDishes}
          className="w-full min-h-[56px] px-gutter-xl py-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm shadow-sm hover:opacity-95 active:scale-[0.98] transition-[transform,opacity] duration-tap-feedback ease-tap-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fresh-green focus-visible:ring-offset-2"
        >
          <span>Pick my own dishes</span>
        </button>
      </div>
    </main>
  );
}
