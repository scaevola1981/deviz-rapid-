import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ImagePlus,
  Save,
  Trash2,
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
      {/* Profile Header Card */}
      <div className="flex items-start gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white/90 p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#3B5598] bg-[#F6F9FE] text-[#00246D]">
          <Building2 className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h1 id={headingId} className="font-display text-[30px] leading-none text-[#00246D]">
            Profil Firmă
          </h1>
          <p className="font-body mt-1 text-[15px] text-[#4A5D8A]">
            Datele de identificare, logo-ul și regimul TVA pentru devizele PDF.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby={headingId}
        className="flex flex-col gap-5 rounded-xl border-2 border-[#B8CAE6] bg-white/90 p-4"
      >
        {/* Logo Upload */}
        <fieldset className="flex flex-col gap-3 border-b border-dashed border-[#B8CAE6] pb-5">
          <legend className="sr-only">Logo firmă</legend>
          <p className="font-label text-[14px] tracking-wide text-[#4A5D8A] uppercase">
            Logo firmă
          </p>

          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#3B5598] bg-[#F6F9FE]">
            {logoDataUrl ? (
              <img
                src={logoDataUrl}
                alt={`Logo ${name || 'firmă'}`}
                className="h-full w-full object-contain p-1"
              />
            ) : (
              <span className="font-headline text-[28px] text-[#4A5D8A]" aria-hidden="true">
                {getCompanyInitials(name)}
              </span>
            )}
          </div>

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
              className="font-label inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#3B5598] bg-white px-3.5 text-[15px] text-[#00246D] hover:bg-[#F6F9FE]"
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
                className="font-label inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border-2 border-[#B8CAE6] bg-white px-3.5 text-[15px] text-[#BA1A1A] hover:border-[#BA1A1A]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Șterge logo
              </button>
            )}
          </div>

          <p className="font-label text-[13px] text-[#4A5D8A]">
            PNG, JPG sau WebP (max. 5 MB). Se redimensionează automat pentru stocare rapidă offline.
          </p>

          {logoError && (
            <p role="alert" className="font-body flex items-start gap-1.5 text-[14px] text-[#BA1A1A]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{logoError}</span>
            </p>
          )}
        </fieldset>

        {/* General Data */}
        <fieldset className="flex flex-col gap-3 border-b border-dashed border-[#B8CAE6] pb-5">
          <legend className="sr-only">Date generale</legend>
          <p className="font-label text-[14px] tracking-wide text-[#4A5D8A] uppercase">
            Date generale
          </p>

          <div className="space-y-1">
            <label htmlFor="company-name" className="font-label block text-[14px] text-[#0F214D]">
              Denumire firmă / PFA <span className="text-[#BA1A1A]" aria-hidden="true">*</span>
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
              className={`font-body min-h-11 w-full rounded-xl border-2 bg-white px-3 text-[17px] text-[#00246D] focus-visible:border-[#00246D] focus-visible:outline-none ${
                errors.name ? 'border-[#BA1A1A]' : 'border-[#B8CAE6]'
              }`}
            />
            {errors.name && (
              <p id="company-name-error" className="font-label text-[13px] text-[#BA1A1A]">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="company-phone" className="font-label block text-[14px] text-[#0F214D]">
              Telefon <span className="text-[#BA1A1A]" aria-hidden="true">*</span>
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
              className={`font-body font-num min-h-11 w-full rounded-xl border-2 bg-white px-3 text-[17px] text-[#00246D] focus-visible:border-[#00246D] focus-visible:outline-none ${
                errors.phone ? 'border-[#BA1A1A]' : 'border-[#B8CAE6]'
              }`}
            />
            {errors.phone && (
              <p id="company-phone-error" className="font-label text-[13px] text-[#BA1A1A]">
                {errors.phone}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="company-cui" className="font-label block text-[14px] text-[#0F214D]">
              CUI / CIF (opțional)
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
              className="font-body font-num min-h-11 w-full rounded-xl border-2 border-[#B8CAE6] bg-white px-3 text-[17px] text-[#00246D] focus-visible:border-[#00246D] focus-visible:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="company-email" className="font-label block text-[14px] text-[#0F214D]">
              Email (opțional)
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
              className={`font-body min-h-11 w-full rounded-xl border-2 bg-white px-3 text-[17px] text-[#00246D] focus-visible:border-[#00246D] focus-visible:outline-none ${
                errors.email ? 'border-[#BA1A1A]' : 'border-[#B8CAE6]'
              }`}
            />
            {errors.email && (
              <p id="company-email-error" className="font-label text-[13px] text-[#BA1A1A]">
                {errors.email}
              </p>
            )}
          </div>
        </fieldset>

        {/* VAT Regime */}
        <fieldset className="flex flex-col gap-3 border-b border-dashed border-[#B8CAE6] pb-5">
          <legend className="sr-only">Regim TVA</legend>
          <p className="font-label text-[14px] tracking-wide text-[#4A5D8A] uppercase">
            Regim TVA
          </p>

          <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white p-3 hover:border-[#00246D]">
            <label htmlFor="company-vat-payer" className="flex-1 cursor-pointer">
              <span className="font-title block text-[18px] text-[#00246D]">
                Firmă plătitoare de TVA
              </span>
              <span className="font-body block text-[14px] text-[#4A5D8A]">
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
            <div className="space-y-1.5">
              <label htmlFor="company-vat-rate" className="font-label block text-[14px] text-[#0F214D]">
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
                  className={`font-body font-num min-h-11 w-24 rounded-xl border-2 bg-white px-3 text-center text-[17px] text-[#00246D] focus-visible:border-[#00246D] focus-visible:outline-none ${
                    errors.vatRate ? 'border-[#BA1A1A]' : 'border-[#B8CAE6]'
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
                      className={`font-label font-num min-h-11 rounded-xl px-4 text-[15px] transition-colors ${
                        selected
                          ? 'border-2 border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
                          : 'border-2 border-[#B8CAE6] bg-white text-[#4A5D8A] hover:border-[#00246D]'
                      }`}
                    >
                      {rate}%
                    </button>
                  );
                })}
              </div>
              {errors.vatRate && (
                <p id="company-vat-rate-error" className="font-label text-[13px] text-[#BA1A1A]">
                  {errors.vatRate}
                </p>
              )}
            </div>
          )}
        </fieldset>

        {/* Setări implicite */}
        <fieldset className="flex flex-col gap-3">
          <legend className="sr-only">Setări implicite pentru oferte</legend>
          <p className="font-label text-[14px] tracking-wide text-[#4A5D8A] uppercase">
            Setări implicite oferte
          </p>

          <div className="space-y-1">
            <label htmlFor="company-validity" className="font-label block text-[14px] text-[#0F214D]">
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
              className={`font-body font-num min-h-11 w-28 rounded-xl border-2 bg-white px-3 text-[17px] text-[#00246D] focus-visible:border-[#00246D] focus-visible:outline-none ${
                errors.defaultValidityDays ? 'border-[#BA1A1A]' : 'border-[#B8CAE6]'
              }`}
            />
            {errors.defaultValidityDays && (
              <p id="company-validity-error" className="font-label text-[13px] text-[#BA1A1A]">
                {errors.defaultValidityDays}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="company-terms" className="font-label block text-[14px] text-[#0F214D]">
              Condiții implicite de plată
            </label>
            <textarea
              id="company-terms"
              name="defaultTerms"
              rows={2}
              value={defaultTerms}
              onChange={(e) => {
                setDefaultTerms(e.target.value);
                clearSavedMessage();
              }}
              placeholder="Ex: 50% avans materiale, 50% la finalizarea lucrării."
              className="font-body w-full rounded-xl border-2 border-[#B8CAE6] bg-white px-3 py-2 text-[16px] text-[#00246D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none"
            />
          </div>
        </fieldset>

        <div aria-live="polite">
          {savedMessage && (
            <div
              role="status"
              className="font-body flex items-center gap-2 rounded-xl border-2 border-[#1E6B43] bg-[#F6F9FE] px-3 py-2.5 text-[15px] text-[#1E6B43]"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{savedMessage}</span>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="font-label inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-5 text-[16px] text-white transition-colors hover:bg-[#1B3B8B]"
        >
          <Save className="h-5 w-5" aria-hidden="true" />
          Salvează datele firmei
        </button>
      </form>
    </section>
  );
}
