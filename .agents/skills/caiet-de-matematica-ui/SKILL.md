---
name: caiet-de-matematica-ui
description: >-
  Use this skill when designing, styling, refactoring, or adding screens,
  modals, forms, cards, navigation, or UI components in the „Caiet de
  Matematică” (Romanian math notebook) aesthetic with Tailwind CSS v4, Caveat
  and Patrick Hand fonts, 5mm cyan grid paper, red margin rule, and
  ballpoint-pen blue ink.
---

# Stilizare UI „Caiet de Matematică”

Ghidul sistemului de design **„Caiet de Matematică”** folosit în **DevizRapid**. Aplică-l ori de câte ori creezi sau restilizezi ecrane, componente, formulare sau modale pentru a păstra aspectul coerent de foaie de caiet de matematică scrisă cu pix albastru.

## Principii vizuale

- **Foaie centrată de caiet:** pe desktop, pagina are fundal exterior `#EDF3FC`, iar aplicația rulează într-o foaie `.math-paper` centrată (`max-w-md`), delimitată cu `border-x border-[#B8CAE6]/60` și maxim `shadow-xs`.
- **Contururi ferme, fără umbre grele:** cardurile și controalele folosesc borduri clare `border-2` și colțuri `rounded-xl` (sau `rounded-lg` pe controale compacte), cu `shadow-none` pe modale și carduri.
- **Delimitări punctate interne:** secțiunile din interiorul cardurilor, anteturile și subsolurile modalelor se separă cu `border-dashed border-[#B8CAE6]`.
- **Cerneală de pix albastră + accente semantice stricte:** textul și acțiunile principale folosesc familia albastră (`#00246D` / `#1B3B8B` / `#3B5598` / `#4A5D8A`). Verdele (`#1E6B43`) este rezervat pentru profit și note de protecție; roșul (`#BA1A1A`) este rezervat pentru câmpuri obligatorii (`*`), erori și acțiuni distructive (ștergere).

## Paletă de culori

| Rol | Token / Clasă | Utilizare |
| --- | --- | --- |
| Exterior pagină | `#EDF3FC` | Fundal în afara foii `.math-paper` |
| Fundal foaie caiet | `#FDFEFF` | Baza `.math-paper`, `theme-color` HTML, fundal manifest PWA |
| Grilă pătrățele (20×20px) | `#D4E4F4` | Liniatura de 1px orizontală și verticală din `.math-paper` |
| Linie roșie margine | `#E68A8A` | Linie verticală la `18px` stânga (`1.5px` grosime) |
| Suprafață card peste grilă | `bg-white/90` / `bg-white/95` | Carduri, panouri de filtrare, header sticky (lasă ușor grila vizibilă) |
| Suprafață discretă / bandă internă | `#F6F9FE` | Badge-uri, zone private/interne, caseta iconiței din header |
| Tint stare activă | `#E4EBFA` | Radio-uri, filtre, status selectat, hover subtil pe butoane icon |
| Cerneală primară | `#00246D` | Titluri, acțiune principală, borduri active, accent switch |
| Hover / container primar | `#1B3B8B` | Hover pe butoanele primare `#00246D`, text badge status |
| Text principal suprafață | `#0F214D` | Text implicit `body`, conținut formulare, modale |
| Text secundar / etichete | `#4A5D8A` | Descrieri, metadate, iconițe și tab-uri inactive |
| Bordură accentuată / secundară | `#3B5598` | Carduri principale, butoane secundare outline, sticky bar |
| Bordură subtilă / input-uri | `#B8CAE6` | Delimitări punctate, input-uri, header/footer, butoane inactive |
| Verde profit / protecție | `#1E6B43` | Profit din adaos, confirmări, notă „Adaos protejat” |
| Roșu eroare / obligatoriu / ștergere | `#BA1A1A` | Asterisc `*`, erori validare, ștergere (hover `#93000A`, fundal soft `#BA1A1A/5` sau `#FFDAD6/40`) |

## Tipografie și fonturi offline

Pachete npm instalate pentru funcționare 100% offline (precached de PWA):

- `@fontsource/caveat` — importă `600.css` și `700.css` pentru `--font-display` / `--font-headline` (titluri de ecrane, titluri de modale, nume client, totaluri mari).
- `@fontsource/patrick-hand` — importă `400.css` pentru `--font-title` / `--font-body` / `--font-label` (text curent, etichete, input-uri, butoane).

Importuri în `src/main.tsx`:

```ts
import '@fontsource/caveat/600.css';
import '@fontsource/caveat/700.css';
import '@fontsource/patrick-hand/400.css';
```

> **Regulă numerică obligatorie:** aplică clasa `.font-num` (`font-variant-numeric: tabular-nums`) pe toate sumele, prețurile, cantitățile, codurile de ofertă (`OF-2027-001`), numerele de telefon și contoarele.

## Primitive CSS (`src/index.css`)

```css
@import "tailwindcss";

@theme {
  --font-display: "Caveat", cursive, sans-serif;
  --font-headline: "Caveat", cursive, sans-serif;
  --font-title: "Patrick Hand", cursive, sans-serif;
  --font-body: "Patrick Hand", cursive, sans-serif;
  --font-label: "Patrick Hand", cursive, sans-serif;
}

html,
body {
  background-color: #edf3fc;
  color: #0f214d;
  font-family: var(--font-body);
}

.math-paper {
  background-color: #fdfeff;
  background-image:
    linear-gradient(
      to right,
      transparent 18px,
      #e68a8a 18px,
      #e68a8a 19.5px,
      transparent 19.5px
    ),
    linear-gradient(to right, #d4e4f4 1px, transparent 1px),
    linear-gradient(to bottom, #d4e4f4 1px, transparent 1px);
  background-size:
    100% 100%,
    20px 20px,
    20px 20px;
  background-position:
    0 0,
    0 0,
    0 0;
}

.font-display,
.font-headline {
  font-family: var(--font-display);
  font-weight: 700;
}

.font-title,
.font-body,
.font-label {
  font-family: var(--font-body);
}

.font-num {
  font-variant-numeric: tabular-nums;
}

dialog:modal {
  overscroll-behavior: contain;
}

dialog::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background: rgb(15 33 77 / 0.35);
  backdrop-filter: blur(2px);
}

.visually-hidden {
  position: absolute;
  clip-path: inset(50%);
  overflow: hidden;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  white-space: nowrap;
}

input[type="checkbox"][switch] {
  accent-color: #00246d;
  cursor: pointer;
}

input[type="checkbox"][switch]:focus-visible {
  outline: 2px solid #3b5598;
  outline-offset: 3px;
}
```

## Structura Layout-ului și reguli mobile

- **Header sticky:** `bg-white/95 border-b-2 border-[#B8CAE6] backdrop-blur`, titlu în `font-headline` (`#00246D`) și badge discret `rounded-full border-2 border-[#B8CAE6] bg-[#F6F9FE] text-[#4A5D8A]`.
- **Zonă principală `<main>`:** `flex-1 px-4 py-4 pb-28` pentru a lăsa spațiu peste navigația fixă de jos (și extra padding la baza formularelor cu bară sticky de total).
- **Bară sticky de total:** ancorată la `fixed bottom-[62px] left-1/2 z-20 w-full max-w-md -translate-x-1/2 px-4 pb-2`.
- **Navigație de jos fixă:** 4 coloane, `border-t-2 border-[#B8CAE6] bg-white pb-[env(safe-area-inset-bottom)]`. Tab-ul activ este marcat doar prin `border-t-2 border-[#00246D] text-[#00246D]` (`-mt-[2px]`), fără pastile pline; inactivele sunt `border-transparent text-[#4A5D8A]`.
- **Meta / PWA:** `<meta name="theme-color" content="#FDFEFF" />` și `manifest.theme_color: '#00246D'`, `manifest.background_color: '#FDFEFF'`.

## Șabloane de componente

Pentru snippet-uri Tailwind v4 / JSX gata de folosit (shell, carduri de ofertă, căutare și filtre underline, input-uri/radio-uri, benzi private punctate, bară sticky, `<dialog>` nativ și butoane), citește [component-recipes.md](./references/component-recipes.md).

## Reguli de interdicție

- Nu introduce culori din afara paletei (fără portocaliu, slate generic, gradienturi grele sau `shadow-lg` / `shadow-xl` pe carduri și modale).
- Nu folosi pastile pline în bara de navigare de jos.
- Nu modifica logica aplicației, numele funcțiilor, ID-urile de câmp sau accesibilitatea (`aria-*`, `focus-visible`, `<dialog>`, `<search>`, `<input type="checkbox" switch>`) atunci când aplici doar stilizare.

## Checklist de verificare

1. Fonturile `caveat-*.woff2` și `patrick-hand-*.woff2` sunt prezente în `dist/assets/` după `npm run build`.
2. `index.html` și `vite.config.ts` au culorile temei `#FDFEFF` / `#00246D` (și `mobile-web-app-capable="yes"`).
3. `npm test && npm run build` trece fără erori TypeScript sau avertismente de stilizare.
4. Pe mobil, ultimul câmp al formularelor nu este acoperit de sticky footer sau de navigația de jos.
