import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageSquarePlus,
  Send,
  Star,
  X,
} from 'lucide-react';
import { LATEST_RELEASE_VERSION } from '../data/releases';
import { useAppStore, type AppTab } from '../store/useAppStore';
import {
  TEST_AREAS,
  formatFeedbackTextReport,
  getDeviceInfo,
  submitTesterFeedback,
  validateFeedbackDraft,
  type FeedbackRating,
  type FeedbackSubmissionPayload,
  type TestAreaId,
} from '../utils/feedback';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab: AppTab;
}

const RATING_VALUES: FeedbackRating[] = [1, 2, 3, 4, 5];

export function FeedbackModal({ isOpen, onClose, currentTab }: FeedbackModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const nameId = useId();
  const worksId = useId();
  const brokenId = useId();
  const ideasId = useId();

  const storedTestedAreas = useAppStore((state) => state.testedAreas);
  const recordFeedbackSubmission = useAppStore(
    (state) => state.recordFeedbackSubmission,
  );

  const [testerName, setTesterName] = useState('');
  const [testedAreas, setTestedAreas] = useState<TestAreaId[]>([]);
  const [rating, setRating] = useState<FeedbackRating | null>(null);
  const [whatWorks, setWhatWorks] = useState('');
  const [whatDoesntWork, setWhatDoesntWork] = useState('');
  const [featureIdeas, setFeatureIdeas] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'success' | 'fallback' | 'error';
    text: string;
    reportText?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const deviceInfo = useMemo(() => (isOpen ? getDeviceInfo() : ''), [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setTestedAreas(storedTestedAreas);
      setValidationError(null);
      setStatusMessage(null);
      setCopied(false);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose();
  };

  const toggleArea = (areaId: TestAreaId) => {
    setTestedAreas((prev) =>
      prev.includes(areaId) ? prev.filter((id) => id !== areaId) : [...prev, areaId],
    );
    if (validationError) setValidationError(null);
  };

  const handleCopyReport = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validation = validateFeedbackDraft({
      testerName,
      testedAreas,
      rating,
      whatWorks,
      whatDoesntWork,
      featureIdeas,
    });

    if (!validation.valid) {
      setValidationError(validation.error ?? 'Verifică datele introduse.');
      setStatusMessage(null);
      return;
    }

    setValidationError(null);
    setStatusMessage(null);
    setCopied(false);
    setIsSubmitting(true);

    const payload: FeedbackSubmissionPayload = {
      ...validation.sanitized,
      appVersion: LATEST_RELEASE_VERSION,
      currentTab,
      deviceInfo: deviceInfo || getDeviceInfo(),
    };

    try {
      const result = await submitTesterFeedback(payload);

      if (result.ok) {
        recordFeedbackSubmission(payload.testedAreas);
        setWhatWorks('');
        setWhatDoesntWork('');
        setFeatureIdeas('');
        setRating(null);
        setStatusMessage({
          kind: 'success',
          text: 'Mulțumim! Feedback-ul a fost salvat și trimis.',
        });
        return;
      }

      const reportText = formatFeedbackTextReport(payload);
      if (result.reason === 'not_configured') {
        recordFeedbackSubmission(payload.testedAreas);
        setStatusMessage({
          kind: 'fallback',
          text: 'Baza de date nu este conectată încă. Poți copia raportul de mai jos ca să îl trimiți direct.',
          reportText,
        });
        return;
      }

      setStatusMessage({
        kind: 'fallback',
        text: 'Nu am putut trimite acum (verifică conexiunea). Poți copia raportul ca să îl trimiți manual.',
        reportText,
      });
    } finally {
      setIsSubmitting(false);
    }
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
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#3B5598] bg-[#F6F9FE] text-[#00246D]">
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
            </div>
            <h1
              id={titleId}
              className="font-display text-[28px] leading-none font-bold text-[#00246D]"
            >
              Feedback Testare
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

        <form
          id="feedback-form"
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          className="max-h-[70dvh] space-y-4 overflow-y-auto p-5"
        >
          <div className="space-y-1.5">
            <label htmlFor={nameId} className="block text-sm text-[#00246D]">
              Nume (opțional)
            </label>
            <input
              id={nameId}
              type="text"
              maxLength={80}
              value={testerName}
              onChange={(e) => setTesterName(e.target.value)}
              placeholder="Ex: Andrei"
              className="min-h-11 w-full rounded-xl border-2 border-[#B8CAE6] bg-white px-3.5 text-base text-[#0F214D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none"
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm text-[#00246D]">
              Ce ai testat?{' '}
              <span className="font-num text-xs text-[#4A5D8A]">
                ({testedAreas.length}/{TEST_AREAS.length})
              </span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {TEST_AREAS.map((area) => {
                const isSelected = testedAreas.includes(area.id);
                return (
                  <button
                    key={area.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleArea(area.id)}
                    className={`inline-flex min-h-9 items-center gap-1 rounded-xl border-2 px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D] ${
                      isSelected
                        ? 'border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
                        : 'border-[#B8CAE6] bg-white text-[#4A5D8A] hover:bg-[#F6F9FE]'
                    }`}
                  >
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {area.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm text-[#00246D]">Cum a mers? (1–5)</legend>
            <div className="grid grid-cols-5 gap-2">
              {RATING_VALUES.map((value) => {
                const isSelected = rating === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setRating(isSelected ? null : value);
                      if (validationError) setValidationError(null);
                    }}
                    className={`font-num inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D] ${
                      isSelected
                        ? 'border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
                        : 'border-[#B8CAE6] bg-white text-[#4A5D8A] hover:bg-[#F6F9FE]'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${isSelected ? 'fill-[#00246D]' : ''}`}
                      aria-hidden="true"
                    />
                    {value}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <label htmlFor={worksId} className="block text-sm text-[#00246D]">
              Ce funcționează bine
            </label>
            <textarea
              id={worksId}
              rows={2}
              maxLength={1500}
              value={whatWorks}
              onChange={(e) => {
                setWhatWorks(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Ex: PDF-ul arată bine, ușor de adăugat materiale..."
              className="w-full rounded-xl border-2 border-[#B8CAE6] bg-white px-3.5 py-2 text-base text-[#0F214D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={brokenId} className="block text-sm text-[#00246D]">
              Ce NU merge / erori
            </label>
            <textarea
              id={brokenId}
              rows={2}
              maxLength={1500}
              value={whatDoesntWork}
              onChange={(e) => {
                setWhatDoesntWork(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Ex: Butonul X nu a răspuns pe iPhone..."
              className="w-full rounded-xl border-2 border-[#B8CAE6] bg-white px-3.5 py-2 text-base text-[#0F214D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={ideasId} className="block text-sm text-[#00246D]">
              Ce funcții noi ai dori
            </label>
            <textarea
              id={ideasId}
              rows={2}
              maxLength={1500}
              value={featureIdeas}
              onChange={(e) => {
                setFeatureIdeas(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Ex: Aș vrea să pot adăuga și discount pe ofertă..."
              className="w-full rounded-xl border-2 border-[#B8CAE6] bg-white px-3.5 py-2 text-base text-[#0F214D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none"
            />
          </div>

          <div className="rounded-xl border-2 border-dashed border-[#B8CAE6] bg-[#F6F9FE]/90 px-3 py-2 text-xs text-[#4A5D8A]">
            <p className="font-num">
              Context tehnic atașat: v{LATEST_RELEASE_VERSION} • {currentTab}
              {deviceInfo ? ` • ${deviceInfo}` : ''}
            </p>
            <p className="mt-0.5">
              Datele firmei și ale clienților din oferte nu sunt trimise niciodată.
            </p>
          </div>

          <div aria-live="polite" className="space-y-2">
            {validationError && (
              <p className="flex items-start gap-2 rounded-xl border-2 border-[#BA1A1A] bg-[#BA1A1A]/5 px-3 py-2 text-sm text-[#BA1A1A]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{validationError}</span>
              </p>
            )}

            {statusMessage && (
              <div
                className={`space-y-2 rounded-xl border-2 px-3 py-2.5 text-sm ${
                  statusMessage.kind === 'success'
                    ? 'border-[#1E6B43] bg-[#F6F9FE] text-[#1E6B43]'
                    : 'border-[#3B5598] bg-[#E4EBFA]/70 text-[#00246D]'
                }`}
              >
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{statusMessage.text}</span>
                </p>

                {statusMessage.reportText && (
                  <button
                    type="button"
                    onClick={() => void handleCopyReport(statusMessage.reportText!)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border-2 border-[#00246D] bg-white px-3 text-xs text-[#00246D] hover:bg-[#F6F9FE]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#1E6B43]" aria-hidden="true" />
                        Raport copiat!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copiază raportul
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </form>

        <div className="flex flex-col-reverse gap-2 border-t-2 border-dashed border-[#B8CAE6] bg-white/90 px-5 py-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="font-label inline-flex min-h-11 items-center justify-center rounded-xl border-2 border-[#3B5598] bg-white px-5 text-sm text-[#00246D] transition-colors hover:bg-[#E4EBFA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
          >
            {statusMessage?.kind === 'success' ? 'Închide' : 'Anulează'}
          </button>
          <button
            type="submit"
            form="feedback-form"
            disabled={isSubmitting}
            className="font-label inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-5 text-sm text-white transition-colors hover:bg-[#1B3B8B] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            Trimite feedback
          </button>
        </div>
      </div>
    </dialog>
  );
}
