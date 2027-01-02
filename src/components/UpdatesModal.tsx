import { useEffect, useId, useRef } from 'react';
import { CheckCircle2, RefreshCw, Sparkles, X } from 'lucide-react';
import { APP_RELEASES } from '../data/releases';
import {
  applyPwaUpdate,
  checkForPwaUpdate,
  usePwaUpdates,
} from '../utils/pwaUpdates';

interface UpdatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  latestVersion: string;
  lastSeenVersion: string | null;
}

export function UpdatesModal({
  isOpen,
  onClose,
  latestVersion,
  lastSeenVersion,
}: UpdatesModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { needRefresh, isChecking, checkStatus } = usePwaUpdates();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="math-paper m-auto w-[calc(100%-1.5rem)] max-w-md rounded-xl border-2 border-[#00246D] bg-[#FDFEFF] p-0 text-[#0F214D] shadow-none"
    >
      <div className="flex max-h-[88dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-[#B8CAE6] bg-white/85 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B5598] bg-[#F6F9FE] text-[#00246D]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1
                id={titleId}
                className="font-display text-[28px] leading-none font-bold text-[#00246D]"
              >
                Actualizări & Noutăți
              </h1>
              <p className="font-label mt-0.5 text-xs text-[#4A5D8A]">
                Versiunea curentă: <span className="font-num">v{latestVersion}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Închide"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-transparent text-[#4A5D8A] transition-colors hover:border-[#B8CAE6] hover:bg-[#E4EBFA] hover:text-[#00246D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {needRefresh ? (
            <div className="space-y-2.5 rounded-xl border-2 border-[#00246D] bg-[#E4EBFA]/85 p-3.5">
              <div className="space-y-0.5">
                <p className="font-title text-[18px] leading-snug text-[#00246D]">
                  A apărut o versiune nouă!
                </p>
                <p className="font-body text-[14px] text-[#0F214D]">
                  Apasă mai jos pentru a reîncărca aplicația cu ultimele îmbunătățiri. Datele tale salvate rămân intacte.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void applyPwaUpdate()}
                className="font-label inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-4 text-sm text-white transition-colors hover:bg-[#1B3B8B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Actualizează acum (reîncarcă)
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-dashed border-[#B8CAE6] bg-[#F6F9FE]/90 px-3.5 py-2.5">
              <p
                aria-live="polite"
                className={`font-body flex min-w-0 items-center gap-1.5 text-[14px] leading-snug ${
                  checkStatus === 'up-to-date'
                    ? 'text-[#1E6B43]'
                    : 'text-[#4A5D8A]'
                }`}
              >
                {checkStatus === 'up-to-date' && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1E6B43]" aria-hidden="true" />
                )}
                <span>
                  {checkStatus === 'up-to-date'
                    ? 'Ești la zi cu ultima versiune!'
                    : checkStatus === 'unavailable'
                      ? 'Disponibil în versiunea online / instalată.'
                      : 'Verifică dacă a apărut o versiune nouă.'}
                </span>
              </p>

              <button
                type="button"
                disabled={isChecking}
                onClick={() => void checkForPwaUpdate()}
                className="font-label inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border-2 border-[#3B5598] bg-white px-3 text-[13px] text-[#00246D] transition-colors hover:bg-[#E4EBFA] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Verifică
              </button>
            </div>
          )}

          <div className="max-h-[46dvh] space-y-3 overflow-y-auto pr-0.5">
            {APP_RELEASES.map((release, index) => {
              const isLatest = index === 0;
              const isUnreadLatest =
                isLatest && lastSeenVersion !== latestVersion;

              return (
                <article
                  key={release.version}
                  className={`space-y-2 rounded-xl border-2 bg-white/95 p-3.5 ${
                    isUnreadLatest ? 'border-[#00246D]' : 'border-[#B8CAE6]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#B8CAE6] pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-label font-num rounded-full border border-[#3B5598] bg-[#E4EBFA] px-2.5 py-0.5 text-[12px] text-[#00246D]">
                        v{release.version}
                      </span>
                      {isLatest && (
                        <span className="font-label rounded-full border border-[#1E6B43] bg-[#F6F9FE] px-2 py-0.5 text-[11px] text-[#1E6B43]">
                          Nou
                        </span>
                      )}
                    </div>
                    <span className="font-num text-xs text-[#4A5D8A]">
                      {release.date}
                    </span>
                  </div>

                  <h2 className="font-title text-[18px] leading-snug text-[#00246D]">
                    {release.title}
                  </h2>

                  <ul className="list-disc space-y-1 pl-4 text-[14px] leading-snug text-[#0F214D]">
                    {release.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end border-t-2 border-dashed border-[#B8CAE6] bg-white/90 px-5 py-3">
          <button
            type="button"
            onClick={handleClose}
            className="font-label inline-flex min-h-11 items-center justify-center rounded-xl border-2 border-[#00246D] bg-[#00246D] px-6 text-sm text-white transition-colors hover:bg-[#1B3B8B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
          >
            Am înțeles
          </button>
        </div>
      </div>
    </dialog>
  );
}
