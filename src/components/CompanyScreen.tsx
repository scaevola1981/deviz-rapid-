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
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 id={headingId} className="text-xl font-bold tracking-tight text-slate-900">
              Profil Firmă
            </h1>
            <p className="text-sm text-slate-600">
              Datele de identificare, logo-ul și regimul TVA pentru devizele PDF.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate aria-labelledby={headingId} className="space-y-4">
        <fieldset className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <legend className="px-1 text-sm font-bold text-slate-900">
            Logo firmă
          </legend>

          <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50">
              {logoDataUrl ? (
                <img
                  src={logoDataUrl}
                  alt={`Logo ${name || 'firmă'}`}
                  className="h-full w-full object-contain p-1"
                />
              ) : (
                <span className="text-xl font-bold text-slate-400" aria-hidden="true">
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
                  className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-700"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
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
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Șterge logo
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-500">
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

        <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <legend className="px-1 text-sm font-bold text-slate-900">
            Date generale
          </legend>

          <div className="space-y-1.5">
            <label htmlFor="company-name" className="block text-sm font-semibold text-slate-800">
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
              className={`min-h-12 w-full rounded-xl border px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700 ${
                errors.name ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300 bg-white'
              }`}
            />
            {errors.name && (
              <p id="company-name-error" className="text-sm font-medium text-rose-700">
                {errors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="company-phone" className="block text-sm font-semibold text-slate-800">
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
                className={`min-h-12 w-full rounded-xl border px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700 ${
                  errors.phone ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300 bg-white'
                }`}
              />
              {errors.phone && (
                <p id="company-phone-error" className="text-sm font-medium text-rose-700">
                  {errors.phone}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="company-cui" className="block text-sm font-semibold text-slate-800">
                CUI / CIF <span className="font-normal text-slate-500">(opțional)</span>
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
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="company-email" className="block text-sm font-semibold text-slate-800">
              Email <span className="font-normal text-slate-500">(opțional)</span>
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
              className={`min-h-12 w-full rounded-xl border px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700 ${
                errors.email ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300 bg-white'
              }`}
            />
            {errors.email && (
              <p id="company-email-error" className="text-sm font-medium text-rose-700">
                {errors.email}
              </p>
            )}
          </div>
        </fieldset>

        <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <legend className="px-1 text-sm font-bold text-slate-900">
            Regim TVA
          </legend>

          <div className="flex min-h-14 items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <label htmlFor="company-vat-payer" className="flex-1 cursor-pointer">
              <span className="block text-sm font-semibold text-slate-900">
                Firmă plătitoare de TVA
              </span>
              <span className="block text-xs text-slate-600">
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
              className="h-6 w-11 shrink-0"
              {...({ switch: '' } as Record<string, string>)}
            />
          </div>

          {isVatPayer && (
            <div className="space-y-2">
              <label htmlFor="company-vat-rate" className="block text-sm font-semibold text-slate-800">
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
                  className={`min-h-12 w-28 rounded-xl border px-3.5 text-base font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700 ${
                    errors.vatRate ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300 bg-white'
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
                      className={`min-h-12 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                        selected
                          ? 'border-blue-700 bg-blue-700 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {rate}%
                    </button>
                  );
                })}
              </div>
              {errors.vatRate && (
                <p id="company-vat-rate-error" className="text-sm font-medium text-rose-700">
                  {errors.vatRate}
                </p>
              )}
            </div>
          )}
        </fieldset>

        <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <legend className="px-1 text-sm font-bold text-slate-900">
            Setări implicite pentru oferte
          </legend>

          <div className="space-y-1.5">
            <label htmlFor="company-validity" className="block text-sm font-semibold text-slate-800">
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
              className={`min-h-12 w-32 rounded-xl border px-3.5 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700 ${
                errors.defaultValidityDays
                  ? 'border-rose-500 bg-rose-50/40'
                  : 'border-slate-300 bg-white'
              }`}
            />
            {errors.defaultValidityDays && (
              <p id="company-validity-error" className="text-sm font-medium text-rose-700">
                {errors.defaultValidityDays}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="company-terms" className="block text-sm font-semibold text-slate-800">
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
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700"
            />
          </div>
        </fieldset>

        <div aria-live="polite">
          {savedMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{savedMessage}</span>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-base font-bold text-white shadow-sm transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <Save className="h-5 w-5" aria-hidden="true" />
          Salvează datele firmei
        </button>
      </form>
    </section>
  );
}
