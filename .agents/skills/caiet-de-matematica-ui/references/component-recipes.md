# Rețete de componente — „Caiet de Matematică”

Snippet-uri Tailwind v4 / JSX preluate din implementarea **DevizRapid**. Folosește-le ca bază pentru ecrane, formulare și modale noi.

## 1. App Shell (`Layout`)

```tsx
<div className="min-h-screen bg-[#EDF3FC]">
  <div className="math-paper relative mx-auto flex min-h-screen w-full max-w-md flex-col border-x border-[#B8CAE6]/60 shadow-xs">
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b-2 border-[#B8CAE6] bg-white/95 px-4 py-3 backdrop-blur">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#3B5598] bg-[#F6F9FE] text-[#00246D]">
          {/* Iconiță */}
        </div>
        <div className="min-w-0">
          <p className="font-headline truncate text-[24px] leading-none text-[#00246D]">
            Titlu Aplicație
          </p>
          <p className="font-label truncate text-[14px] leading-tight text-[#4A5D8A]">
            Subtitlu / Firmă
          </p>
        </div>
      </div>

      <span className="font-label shrink-0 whitespace-nowrap rounded-full border-2 border-[#B8CAE6] bg-[#F6F9FE] px-3 py-0.5 text-[14px] text-[#4A5D8A]">
        Badge discret
      </span>
    </header>

    <main className="flex-1 px-4 py-4 pb-28">{children}</main>

    <nav
      aria-label="Navigare principală"
      className="fixed bottom-0 left-1/2 z-30 grid w-full max-w-md -translate-x-1/2 grid-cols-4 border-t-2 border-[#B8CAE6] bg-white pb-[env(safe-area-inset-bottom)]"
    >
      {/* Exemplu tab activ / inactiv */}
      <button
        type="button"
        aria-current={isActive ? 'page' : undefined}
        className={`relative -mt-[2px] flex min-h-[60px] flex-col items-center justify-center gap-0.5 border-t-2 px-1 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#3B5598] ${
          isActive
            ? 'border-[#00246D] text-[#00246D]'
            : 'border-transparent text-[#4A5D8A] hover:text-[#00246D]'
        }`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
        <span className="font-label max-w-full truncate text-[12px] leading-tight">
          Tab
        </span>
      </button>
    </nav>
  </div>
</div>
```

## 2. Card de document / ofertă

```tsx
<li className="flex flex-col gap-3 rounded-xl border-2 border-[#3B5598] bg-white/90 p-4">
  {/* Antet cu linie punctată */}
  <div className="flex items-start justify-between gap-2 border-b border-dashed border-[#B8CAE6] pb-3">
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-label font-num inline-flex items-center gap-1 text-[14px] text-[#00246D]">
          OF-2027-001
        </span>
        <span className="font-label rounded-full border border-[#B8CAE6] bg-[#E4EBFA] px-2.5 py-0.5 text-[12px] text-[#1B3B8B]">
          Trimisă
        </span>
      </div>
      <h2 className="font-headline mt-1 text-[28px] leading-[32px] text-[#00246D]">
        Nume Client
      </h2>
    </div>

    <div className="shrink-0 text-right">
      <p className="font-label text-[12px] text-[#4A5D8A]">Total client</p>
      <p className="font-headline font-num whitespace-nowrap text-[24px] leading-[28px] text-[#00246D]">
        989,00 RON
      </p>
    </div>
  </div>

  {/* Sumar 3 coloane */}
  <div className="grid grid-cols-3 border-y border-dashed border-[#B8CAE6] py-2 text-center">
    <div>
      <p className="font-label text-[12px] text-[#4A5D8A]">Materiale</p>
      <p className="font-body font-num text-[17px] text-[#00246D]">369,00 RON</p>
    </div>
    <div className="border-x border-dashed border-[#B8CAE6]">
      <p className="font-label text-[12px] text-[#4A5D8A]">Manoperă</p>
      <p className="font-body font-num text-[17px] text-[#00246D]">620,00 RON</p>
    </div>
    <div>
      <p className="font-label text-[12px] text-[#4A5D8A]">Profit adaos</p>
      <p className="font-body font-num text-[17px] text-[#1E6B43]">+61,50 RON</p>
    </div>
  </div>

  {/* Selector status 4 coloane */}
  <div className="grid grid-cols-4 gap-1">
    <button
      type="button"
      aria-pressed={isCurrent}
      className={`font-label min-h-8 rounded-lg px-1 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-[#3B5598] ${
        isCurrent
          ? 'border-2 border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
          : 'border border-[#B8CAE6] bg-white text-[#4A5D8A] hover:border-[#00246D]'
      }`}
    >
      Status
    </button>
  </div>
</li>
```

## 3. Zonă de căutare + tab-uri filtru tip underline

```tsx
<search className="flex flex-col gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white/90 p-4">
  <div className="relative">
    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4A5D8A]" />
    <input
      type="search"
      placeholder="Caută..."
      className="font-body min-h-11 w-full rounded-xl border-2 border-[#B8CAE6] bg-white pr-10 pl-10 text-[16px] text-[#00246D] placeholder:text-[#4A5D8A]/70 focus-visible:border-[#00246D] focus-visible:outline-none"
    />
  </div>

  <div className="flex items-center gap-4 overflow-x-auto border-b border-[#B8CAE6]">
    <button
      type="button"
      aria-pressed={isActive}
      className={`font-label whitespace-nowrap border-b-2 pb-2 text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-[#3B5598] ${
        isActive
          ? 'border-[#00246D] text-[#00246D]'
          : 'border-transparent text-[#4A5D8A] hover:text-[#00246D]'
      }`}
    >
      Toate <span className="font-num">12</span>
    </button>
  </div>
</search>
```

## 4. Input-uri, erori și grid de radio-uri

```tsx
{/* Input text / numeric */}
<div className="space-y-1.5">
  <label htmlFor="field-id" className="block text-sm font-normal text-[#00246D]">
    Denumire <span className="text-[#BA1A1A]" aria-hidden="true">*</span>
  </label>
  <input
    id="field-id"
    type="text"
    className={`min-h-12 w-full rounded-xl border-2 px-3.5 text-base text-[#0F214D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none ${
      hasError ? 'border-[#BA1A1A] bg-[#BA1A1A]/5' : 'border-[#B8CAE6] bg-white'
    }`}
  />
  {hasError && <p className="text-sm font-normal text-[#BA1A1A]">{errorText}</p>}
</div>

{/* Opțiune radio (Categorie / Unitate) */}
<label
  className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#00246D] ${
    isSelected
      ? 'border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
      : 'border-[#B8CAE6] bg-white text-[#4A5D8A] hover:bg-[#F6F9FE]'
  }`}
>
  <input type="radio" className="visually-hidden" checked={isSelected} onChange={onChange} />
  <span>Opțiune</span>
</label>
```

## 5. Bandă internă / privată & notă de protecție

```tsx
{/* Bandă calcul intern (adaos / previzualizare) */}
<div className="rounded-xl border-2 border-dashed border-[#B8CAE6] bg-[#F6F9FE]/90 p-3">
  <p className="text-xs text-[#4A5D8A]">Calcul intern — nu apare în PDF</p>
  <p className="font-num text-sm text-[#1E6B43]">+61,50 RON</p>
</div>

{/* Notă de protecție / confidențialitate */}
<div className="flex items-start gap-2 rounded-xl border-2 border-dashed border-[#1E6B43] bg-[#F6F9FE] px-3 py-2.5 text-xs text-[#1E6B43]">
  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6B43]" aria-hidden="true" />
  <p>Mesaj informativ de protecție sau confirmare.</p>
</div>
```

## 6. Bară sticky de total deasupra navigației

```tsx
<div className="fixed bottom-[62px] left-1/2 z-20 w-full max-w-md -translate-x-1/2 px-4 pb-2">
  <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#3B5598] bg-white p-2.5">
    <div className="min-w-0">
      <p className="font-label truncate text-[12px] text-[#4A5D8A]">Total client</p>
      <p className="font-headline font-num truncate text-[24px] leading-tight text-[#00246D]">
        989,00 RON
      </p>
      <p className="font-label font-num text-[12px] leading-none text-[#1E6B43]">
        +61,50 RON adaos
      </p>
    </div>
    <div className="flex shrink-0 items-center gap-1.5">
      {/* Acțiune secundară + primară */}
    </div>
  </div>
</div>
```

## 7. Modal nativ `<dialog>`

```tsx
<dialog
  ref={dialogRef}
  aria-labelledby={titleId}
  className="math-paper m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-xl border-2 border-[#00246D] bg-[#FDFEFF] p-0 text-[#0F214D] shadow-none"
>
  <div className="flex items-center justify-between border-b-2 border-dashed border-[#B8CAE6] bg-white/85 px-5 py-3.5">
    <h1 id={titleId} className="font-display text-[28px] leading-none font-bold text-[#00246D]">
      Titlu modal
    </h1>
    <button
      type="button"
      aria-label="Închide"
      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-transparent text-[#4A5D8A] transition-colors hover:border-[#B8CAE6] hover:bg-[#E4EBFA] hover:text-[#00246D]"
    >
      <X className="h-5 w-5" aria-hidden="true" />
    </button>
  </div>

  <div className="space-y-4 p-5">{/* Conținut */}</div>

  <div className="flex flex-col-reverse gap-2 border-t-2 border-dashed border-[#B8CAE6] px-5 py-3.5 sm:flex-row sm:justify-end">
    {/* Butoane */}
  </div>
</dialog>
```

## 8. Butoane standard

```tsx
{/* Primar */}
<button className="font-label inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-5 text-sm text-white transition-colors hover:bg-[#1B3B8B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]">
  Acțiune principală
</button>

{/* Secundar outline */}
<button className="font-label inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-[#3B5598] bg-white px-5 text-sm text-[#00246D] transition-colors hover:bg-[#E4EBFA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]">
  Acțiune secundară
</button>

{/* Icon button neutru */}
<button className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#B8CAE6] bg-white text-[#00246D] transition-colors hover:border-[#00246D]">
  <Copy className="h-4 w-4" aria-hidden="true" />
</button>

{/* Distructiv (icon / confirmare) */}
<button className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#B8CAE6] bg-white text-[#BA1A1A] transition-colors hover:border-[#BA1A1A] hover:bg-[#FFDAD6]/40">
  <Trash2 className="h-4 w-4" aria-hidden="true" />
</button>

<button className="font-label min-h-11 rounded-xl border-2 border-[#BA1A1A] bg-[#BA1A1A] px-4 text-sm text-white hover:bg-[#93000A]">
  Șterge definitiv
</button>
```
