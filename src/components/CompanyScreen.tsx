import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  ImagePlus,
  Save,
  Trash2,
  AlertCircle,
} from 'lucide-react';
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

    if (!name.trim()) {
      nextErrors.name = 'Introdu denumirea firmei sau a PFA-ului.';
    }

    if (!phone.trim()) {
      nextErrors.phone = 'Introdu un număr de telefon pentru contact.';
    }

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
    setErrors((prev) => ({
      ...prev,
      [field]: allErrors[field],
    }));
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

  const handleRemoveLogo = () => {
    setLogoDataUrl(undefined);
    setLogoError(null);
    clearSavedMessage();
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

    setSavedMessage('Datele firmei au fost salvate local și vor apărea în noile oferte.');
  };

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby={headingId}
        className="rounded-lg border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <div className="flex items-center gap-3 border-b border-[#E2E8F0] p-4 sm:p-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 id={headingId} className="text-lg font-bold tracking-tight text-[#0F172A]">
              Profil Firmă
            </h1>
            <p className="text-xs text-[#64748B]">
              Datele de identificare, logo-ul și regimul TVA pentru devizele PDF.
            </p>
          </div>
        </div>

        <fieldset className="border-b border-[#E2E8F0] p-4 sm:p-6">
          <legend className="sr-only">Logo firmă</legend>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#64748B] uppercase">
            Logo firmă
          </p>

          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC]">
              {logoDataUrl ? (
                <img
                  src={logoDataUrl}
                  alt={`Logo ${name || 'firmă'}`}
                  className="h-full w-full object-contain p-1"
                />
              ) : (
                <span className="text-lg font-bold text-[#94A3B8]" aria-hidden="true">
                  {getCompanyInitials(name)}
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                <input
                  id={logoInputId}
                  name="companyLogo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoChange}
                  className="visually-hidden"
                />
                <label
                  htmlFor={logoInputId}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#2563EB]"
                >
                  <ImagePlus className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                  {isProcessingLogo
                    ? 'Se procesează...'
                    : logoDataUrl
                      ? 'Schimbă logo'
                      : 'Încarcă logo'}
                </label>

                {logoDataUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-rose-200 bg-white px-3.5 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Șterge logo
                  </button>
                )}
              </div>

              <p className="text-xs text-[#64748B]">
                PNG, JPG sau WebP (max. 5 MB). Se redimensionează automat pentru stocare rapidă offline.
              </p>

              {logoError && (
                <p role="alert" className="flex items-start gap-1.5 text-sm font-medium text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{logoError}</span>
                </p>
              )}
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4 border-b border-[#E2E8F0] p-4 sm:p-6">
          <legend className="sr-only">Date generale</legend>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#64748B] uppercase">
            Date generale
          </p>

          <div className="space-y-1.5">
            <label htmlFor="company-name" className="block text-xs font-medium text-[#64748B]">
              Denumire firmă / PFA <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              ref={nameRef}
              id="company-name"
              name="name"
              type="text"
              required
              autoComplete="organization"
              enterKeyHint="next"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearSavedMessage();
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              onBlur={() => validateSingleField('name')}
              aria-invalid={errors.name ? 'true' : undefined}
              aria-describedby={errors.name ? 'company-name-error' : undefined}
              placeholder="Ex: ElectroTerm Instal SRL"
              className={`min-h-11 w-full rounded-[6px] border px-3 text-base text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                errors.name ? 'border-rose-500 bg-rose-50/40' : 'border-[#CBD5E1] bg-white'
              }`}
            />
            {errors.name && (
              <p id="company-name-error" className="text-xs font-medium text-rose-700">
                {errors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="company-phone" className="block text-xs font-medium text-[#64748B]">
                Telefon <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <input
                ref={phoneRef}
                id="company-phone"
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                inputMode="tel"
                enterKeyHint="next"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearSavedMessage();
                  if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                onBlur={() => validateSingleField('phone')}
                aria-invalid={errors.phone ? 'true' : undefined}
                aria-describedby={errors.phone ? 'company-phone-error' : undefined}
                placeholder="Ex: 0740 123 456"
                className={`font-num min-h-11 w-full rounded-[6px] border px-3 text-base text-[#0F172A] placeholder:font-sans placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                  errors.phone ? 'border-rose-500 bg-rose-50/40' : 'border-[#CBD5E1] bg-white'
                }`}
              />
              {errors.phone && (
                <p id="company-phone-error" className="text-xs font-medium text-rose-700">
                  {errors.phone}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="company-cui" className="block text-xs font-medium text-[#64748B]">
                CUI / CIF <span className="font-normal">(opțional)</span>
              </label>
              <input
                id="company-cui"
                name="cui"
                type="text"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                enterKeyHint="next"
                value={cui}
                onChange={(e) => {
                  setCui(e.target.value);
                  clearSavedMessage();
                }}
                placeholder="Ex: RO41234567"
                className="font-num min-h-11 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-base text-[#0F172A] placeholder:font-sans placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="company-email" className="block text-xs font-medium text-[#64748B]">
              Email <span className="font-normal">(opțional)</span>
            </label>
            <input
              ref={emailRef}
              id="company-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearSavedMessage();
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              onBlur={() => validateSingleField('email')}
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={errors.email ? 'company-email-error' : undefined}
              placeholder="Ex: contact@firma.ro"
              className={`min-h-11 w-full rounded-[6px] border px-3 text-base text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                errors.email ? 'border-rose-500 bg-rose-50/40' : 'border-[#CBD5E1] bg-white'
              }`}
            />
            {errors.email && (
              <p id="company-email-error" className="text-xs font-medium text-rose-700">
                {errors.email}
              </p>
            )}
          </div>
        </fieldset>

        <fieldset className="space-y-4 border-b border-[#E2E8F0] p-4 sm:p-6">
          <legend className="sr-only">Regim TVA</legend>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#64748B] uppercase">
            Regim TVA
          </p>

          <div className="flex min-h-12 items-center justify-between gap-4 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
            <label htmlFor="company-vat-payer" className="flex-1 cursor-pointer">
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
              name="isVatPayer"
              type="checkbox"
              checked={isVatPayer}
              onChange={(e) => {
                setIsVatPayer(e.target.checked);
                clearSavedMessage();
                if (!e.target.checked) {
                  setErrors((prev) => ({ ...prev, vatRate: undefined }));
                }
              }}
              className="h-5 w-10 shrink-0"
              {...({ switch: '' } as Record<string, string>)}
            />
          </div>

          {isVatPayer && (
            <div className="space-y-2">
              <label htmlFor="company-vat-rate" className="block text-xs font-medium text-[#64748B]">
                Cotă TVA (%)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={vatRateRef}
                  id="company-vat-rate"
                  name="vatRate"
                  type="text"
                  inputMode="decimal"
                  value={vatRateInput}
                  onChange={(e) => {
                    setVatRateInput(e.target.value);
                    clearSavedMessage();
                    if (errors.vatRate) setErrors((prev) => ({ ...prev, vatRate: undefined }));
                  }}
                  onBlur={() => validateSingleField('vatRate')}
                  aria-invalid={errors.vatRate ? 'true' : undefined}
                  aria-describedby={errors.vatRate ? 'company-vat-rate-error' : undefined}
                  className={`font-num min-h-11 w-28 rounded-[6px] border px-3 text-base font-medium text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                    errors.vatRate ? 'border-rose-500 bg-rose-50/40' : 'border-[#CBD5E1] bg-white'
                  }`}
                />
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
                      aria-pressed={selected}
                      className={`font-num min-h-11 rounded-md border px-4 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                        selected
                          ? 'border-[#0F172A] bg-white font-bold text-[#0F172A]'
                          : 'border-[#CBD5E1] bg-white font-medium text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {rate}%
                    </button>
                  );
                })}
              </div>
              {errors.vatRate && (
                <p id="company-vat-rate-error" className="text-xs font-medium text-rose-700">
                  {errors.vatRate}
                </p>
              )}
            </div>
          )}
        </fieldset>

        <fieldset className="space-y-4 border-b border-[#E2E8F0] p-4 sm:p-6">
          <legend className="sr-only">Setări implicite pentru oferte</legend>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#64748B] uppercase">
            Setări implicite pentru oferte
          </p>

          <div className="space-y-1.5">
            <label htmlFor="company-validity" className="block text-xs font-medium text-[#64748B]">
              Valabilitate implicită (zile)
            </label>
            <input
              ref={validityRef}
              id="company-validity"
              name="defaultValidityDays"
              type="text"
              inputMode="numeric"
              enterKeyHint="next"
              value={defaultValidityInput}
              onChange={(e) => {
                setDefaultValidityInput(e.target.value);
                clearSavedMessage();
                if (errors.defaultValidityDays) {
                  setErrors((prev) => ({ ...prev, defaultValidityDays: undefined }));
                }
              }}
              onBlur={() => validateSingleField('defaultValidityDays')}
              aria-invalid={errors.defaultValidityDays ? 'true' : undefined}
              aria-describedby={
                errors.defaultValidityDays ? 'company-validity-error' : undefined
              }
              className={`font-num min-h-11 w-32 rounded-[6px] border px-3 text-base text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                errors.defaultValidityDays
                  ? 'border-rose-500 bg-rose-50/40'
                  : 'border-[#CBD5E1] bg-white'
              }`}
            />
            {errors.defaultValidityDays && (
              <p id="company-validity-error" className="text-xs font-medium text-rose-700">
                {errors.defaultValidityDays}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="company-terms" className="block text-xs font-medium text-[#64748B]">
              Condiții implicite de plată
            </label>
            <textarea
              id="company-terms"
              name="defaultTerms"
              rows={3}
              value={defaultTerms}
              onChange={(e) => {
                setDefaultTerms(e.target.value);
                clearSavedMessage();
              }}
              placeholder="Ex: 50% avans materiale, 50% la finalizarea lucrării."
              className="w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-2.5 text-base text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
            />
          </div>
        </fieldset>

        <div className="space-y-3 p-4 sm:p-6">
          <div aria-live="polite">
            {savedMessage && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-medium text-[#0F172A]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                <span>{savedMessage}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#2563EB] px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Salvează datele firmei
          </button>
        </div>
      </form>
    </section>
  );
}
