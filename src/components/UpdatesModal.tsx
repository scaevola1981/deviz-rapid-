import { useEffect, useId, useRef } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { APP_RELEASES } from '../data/releases';
import { applyPwaUpdate, usePwaUpdates } from '../utils/pwaUpdates';

interface UpdatesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UpdatesModal({ isOpen, onClose }: UpdatesModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { needRefresh } = usePwaUpdates();
  const latestRelease = APP_RELEASES[0];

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
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b-2 border-dashed border-[#B8CAE6] bg-white/85 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B5598] bg-[#F6F9FE] text-[#00246D]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <h1
              id={titleId}
              className="font-display text-[28px] leading-none font-bold text-[#00246D]"
            >
              Noutăți
            </h1>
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

        <div className="space-y-3 overflow-y-auto p-5">
          {needRefresh && (
            <button
              type="button"
              onClick={() => void applyPwaUpdate()}
              className="font-label inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-4 text-sm text-white transition-colors hover:bg-[#1B3B8B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Actualizează acum
            </button>
          )}

          <div className="rounded-xl border-2 border-[#B8CAE6] bg-white/95 p-4">
            <ul className="list-disc space-y-2 pl-4 text-[15px] leading-snug text-[#0F214D]">
              {latestRelease.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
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
