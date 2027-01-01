import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, ImagePlus, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { convertImageFileToDataUrl } from '../utils/image';
import { parseDecimalInput } from '../utils/labels';

const QUICK_VAT_RATES = [19, 9, 21] as const;

interface FieldErrors {
  name?: string;
  phone?: string;
  email?: string;
  vatRate?: string;
  defaultValidityDays?: string;
}

function getCompanyInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function CompanyScreen() {
  const company = useAppStore((state) => state.company);
  const updateCompany = useAppStore((state) => state.updateCompany);

  const headingId = useId();
  const logoInputId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const vatRateRef = useRef<HTMLInputElement>(null);
  const validityRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(company.name);
  const [phone, setPhone] = useState(company.phone);
  const [email, setEmail] = useState(company.email ?? '');
  const [cui, setCui] = useState(company.cui ?? '');
  const [isVatPayer, setIsVatPayer] = useState(company.isVatPayer);
  const [vatRateInput, setVatRateInput] = useState(String(company.vatRate));
  const [defaultValidityInput, setDefaultValidityInput] = useState(
    String(company.defaultValidityDays),
  );
  const [defaultTerms, setDefaultTerms] = useState(company.defaultTerms);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(
    company.logoDataUrl,
  );

  const [errors, setErrors] = useState<FieldErrors>({});
  const [logoError, setLogoError] = useState<string | null>(null);
  const [isProcessingLogo, setIsProcessingLogo] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const clearSavedMessage = () => {
    if (savedMessage) setSavedMessage(null);
  };

  const validateFields = (): FieldErrors => {
    const nextErrors: FieldErrors = {};
    if (!name.trim()) nextErrors.name = 'Introdu denumirea firmei sau a PFA-ului.';
    if (!phone.trim()) nextErrors.phone = 'Introdu un număr de telefon pentru contact.';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Adresa de email nu pare validă.';
    }
    if (isVatPayer) {
      const parsedVat = parseDecimalInput(vatRateInput);
      if (!Number.isFinite(parsedVat) || parsedVat <= 0 || parsedVat > 100) {
        nextErrors.vatRate = 'Introdu o cotă TVA validă între 1 și 100%.';
      }
    }
    const parsedValidity = Number.parseInt(defaultValidityInput.trim(), 10);
    if (!Number.isFinite(parsedValidity) || parsedValidity < 1 || parsedValidity > 365) {
      nextErrors.defaultValidityDays = 'Introdu un termen între 1 și 365 de zile.';
    }
    return nextErrors;
  };

  const validateSingleField = (field: keyof FieldErrors) => {
    const allErrors = validateFields();
    setErrors((prev) => ({ ...prev, [field]: allErrors[field] }));
  };

  const handleLogoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setLogoError(null);
    clearSavedMessage();
    setIsProcessingLogo(true);
    try {
      const dataUrl = await convertImageFileToDataUrl(file);
      setLogoDataUrl(dataUrl);
    } catch (err) {
      setLogoError(
        err instanceof Error
          ? err.message
          : 'Nu am putut procesa imaginea selectată.',
      );
    } finally {
      setIsProcessingLogo(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateFields();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setSavedMessage(null);
      if (validationErrors.name) nameRef.current?.focus();
      else if (validationErrors.phone) phoneRef.current?.focus();
      else if (validationErrors.email) emailRef.current?.focus();
      else if (validationErrors.vatRate) vatRateRef.current?.focus();
      else if (validationErrors.defaultValidityDays) validityRef.current?.focus();
      return;
    }

    const parsedVat = parseDecimalInput(vatRateInput);
    const parsedValidity = Number.parseInt(defaultValidityInput.trim(), 10);

    updateCompany({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      cui: cui.trim() || undefined,
      isVatPayer,
      vatRate: isVatPayer ? parsedVat : company.vatRate || 19,
      defaultValidityDays: parsedValidity,
      defaultTerms: defaultTerms.trim(),
      logoDataUrl,
    });
    setSavedMessage('Datele firmei au fost salvate local.');
  };

  return (
    <section aria-labelledby={headingId}>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="paper-sheet space-y-6 rounded-lg px-5 py-6 sm:px-8 sm:py-8"
      >
        <div className="border-b border-[#E2E8F0] pb-4">
          <h1 id={headingId} className="text-lg font-semibold tracking-tight text-[#0F172A]">
            Profil firmă
          </h1>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Datele care apar automat pe antetul ofertelor și în PDF.
          </p>
        </div>

        {/* Logo */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC]">
            {logoDataUrl ? (
              <img
                src={logoDataUrl}
                alt={`Logo ${name || 'firmă'}`}
                className="h-full w-full object-contain p-1"
              />
            ) : (
              <span className="text-sm font-semibold text-[#94A3B8]">
                {getCompanyInitials(name)}
              </span>
            )}
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                id={logoInputId}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoChange}
                className="visually-hidden"
              />
              <label
                htmlFor={logoInputId}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <ImagePlus className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                {isProcessingLogo ? 'Se procesează...' : logoDataUrl ? 'Schimbă logo' : 'Încarcă logo'}
              </label>
              {logoDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setLogoDataUrl(undefined);
                    setLogoError(null);
                    clearSavedMessage();
                  }}
                  className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Șterge
                </button>
              )}
            </div>
            <p className="text-[11px] text-[#64748B]">PNG, JPG sau WebP (max. 5 MB).</p>
            {logoError && (
              <p role="alert" className="flex items-center gap-1 text-xs text-rose-600">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {logoError}
              </p>
            )}
          </div>
        </div>

        {/* Date generale */}
        <div className="space-y-4 border-t border-[#E2E8F0] pt-5">
          <div>
            <label htmlFor="company-name" className="block text-[11px] font-medium text-[#64748B]">
              Denumire firmă / PFA <span className="text-rose-600">*</span>
            </label>
            <input
              ref={nameRef}
              id="company-name"
              type="text"
              required
              autoComplete="organization"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearSavedMessage();
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              onBlur={() => validateSingleField('name')}
              className={`mt-1 min-h-10 w-full border-b bg-transparent px-0.5 text-base font-medium text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                errors.name ? 'border-rose-500' : 'border-[#E2E8F0]'
              }`}
            />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="company-phone" className="block text-[11px] font-medium text-[#64748B]">
                Telefon <span className="text-rose-600">*</span>
              </label>
              <input
                ref={phoneRef}
                id="company-phone"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearSavedMessage();
                  if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                onBlur={() => validateSingleField('phone')}
                className={`font-num mt-1 min-h-10 w-full border-b bg-transparent px-0.5 text-base text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                  errors.phone ? 'border-rose-500' : 'border-[#E2E8F0]'
                }`}
              />
              {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="company-cui" className="block text-[11px] font-medium text-[#64748B]">
                CUI / CIF (opțional)
              </label>
              <input
                id="company-cui"
                type="text"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={cui}
                onChange={(e) => {
                  setCui(e.target.value);
                  clearSavedMessage();
                }}
                className="font-num mt-1 min-h-10 w-full border-b border-[#E2E8F0] bg-transparent px-0.5 text-base text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="company-email" className="block text-[11px] font-medium text-[#64748B]">
              Email (opțional)
            </label>
            <input
              ref={emailRef}
              id="company-email"
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearSavedMessage();
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              onBlur={() => validateSingleField('email')}
              className={`mt-1 min-h-10 w-full border-b bg-transparent px-0.5 text-base text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                errors.email ? 'border-rose-500' : 'border-[#E2E8F0]'
              }`}
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
          </div>
        </div>

        {/* Regim TVA */}
        <div className="space-y-3 border-t border-[#E2E8F0] pt-5">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="company-vat-payer" className="cursor-pointer">
              <span className="block text-sm font-medium text-[#0F172A]">
                Firmă plătitoare de TVA
              </span>
              <span className="block text-xs text-[#64748B]">
                {isVatPayer
                  ? 'TVA se adaugă automat în totalul devizelor.'
                  : 'Ofertele sunt emise fără TVA.'}
              </span>
            </label>
            <input
              id="company-vat-payer"
              type="checkbox"
              checked={isVatPayer}
              onChange={(e) => {
                setIsVatPayer(e.target.checked);
                clearSavedMessage();
                if (!e.target.checked) setErrors((prev) => ({ ...prev, vatRate: undefined }));
              }}
              className="h-5 w-10 shrink-0"
              {...({ switch: '' } as Record<string, string>)}
            />
          </div>

          {isVatPayer && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label htmlFor="company-vat-rate" className="text-xs font-medium text-[#64748B]">
                Cotă TVA (%)
              </label>
              <input
                ref={vatRateRef}
                id="company-vat-rate"
                type="text"
                inputMode="decimal"
                value={vatRateInput}
                onChange={(e) => {
                  setVatRateInput(e.target.value);
                  clearSavedMessage();
                  if (errors.vatRate) setErrors((prev) => ({ ...prev, vatRate: undefined }));
                }}
                onBlur={() => validateSingleField('vatRate')}
                className="font-num min-h-9 w-20 border-b border-[#CBD5E1] bg-transparent px-1 text-center text-sm font-semibold text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none"
              />
              <div className="flex items-center gap-2 text-xs">
                {QUICK_VAT_RATES.map((rate) => {
                  const selected = parseDecimalInput(vatRateInput) === rate;
                  return (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => {
                        setVatRateInput(String(rate));
                        setErrors((prev) => ({ ...prev, vatRate: undefined }));
                        clearSavedMessage();
                      }}
                      className={`font-num px-1.5 py-0.5 ${
                        selected
                          ? 'font-semibold text-[#2563EB] underline underline-offset-4'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {rate}%
                    </button>
                  );
                })}
              </div>
              {errors.vatRate && <p className="w-full text-xs text-rose-600">{errors.vatRate}</p>}
            </div>
          )}
        </div>

        {/* Setări implicite */}
        <div className="space-y-4 border-t border-[#E2E8F0] pt-5">
          <div>
            <label htmlFor="company-validity" className="block text-[11px] font-medium text-[#64748B]">
              Valabilitate implicită (zile)
            </label>
            <input
              ref={validityRef}
              id="company-validity"
              type="text"
              inputMode="numeric"
              value={defaultValidityInput}
              onChange={(e) => {
                setDefaultValidityInput(e.target.value);
                clearSavedMessage();
              }}
              onBlur={() => validateSingleField('defaultValidityDays')}
              className="font-num mt-1 min-h-10 w-24 border-b border-[#E2E8F0] bg-transparent px-0.5 text-base text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
            />
            {errors.defaultValidityDays && (
              <p className="mt-1 text-xs text-rose-600">{errors.defaultValidityDays}</p>
            )}
          </div>

          <div>
            <label htmlFor="company-terms" className="block text-[11px] font-medium text-[#64748B]">
              Condiții implicite de plată
            </label>
            <textarea
              id="company-terms"
              rows={2}
              value={defaultTerms}
              onChange={(e) => {
                setDefaultTerms(e.target.value);
                clearSavedMessage();
              }}
              className="mt-1 w-full resize-none border-b border-[#E2E8F0] bg-transparent py-1 text-sm text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5">
          <div aria-live="polite" className="text-xs font-medium text-[#059669]">
            {savedMessage && (
              <span role="status" className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {savedMessage}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="inline-flex min-h-10 items-center rounded-md bg-[#2563EB] px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            Salvează
          </button>
        </div>
      </form>
    </section>
  );
}
