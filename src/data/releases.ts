export interface AppRelease {
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export const APP_RELEASES: AppRelease[] = [
  {
    version: '1.2.0',
    date: '02 ian. 2027',
    title: 'Ce s-a adăugat nou',
    highlights: [
      'Deviz PDF în stil „Caiet de Matematică” (foaie cu pătrățele, margine roșie și cerneală albastră).',
      'Afișare și scroll îmbunătățite pe telefon (header, total și meniu fixate corect).',
      'Tab-ul activ din meniu evidențiat cu contur încercuit cu pixul.',
      'Câmp de Cantitate în Catalog, preluat automat la adăugarea în ofertă.',
      'Pornire curată fără date demo la prima deschidere.',
    ],
  },
  {
    version: '1.1.0',
    date: '02 ian. 2027',
    title: 'Pregătită pentru testare & Actualizări live',
    highlights: [
      'Buton și fereastră dedicată „Noutăți” pentru actualizările aplicației.',
      'Tab-ul activ din bara de navigare este încercuit cu pixul pentru vizibilitate clară.',
      'Câmp de Cantitate în Catalog, cu previzualizare de total și preluare automată în ofertă.',
      'Aplicația pornește complet curată, fără ofertă, catalog sau firmă demo.',
    ],
  },
  {
    version: '1.0.0',
    date: '01 ian. 2027',
    title: 'Lansare DevizRapid — Caiet de Matematică',
    highlights: [
      'Design „Caiet de Matematică” cu foaie cu pătrățele și fonturi offline (Caveat și Patrick Hand).',
      'Calculator rapid de oferte și devize cu adaos ascuns pe materiale și rezumat live.',
      'Export PDF offline cu diacritice românești și partajare rapidă pe WhatsApp.',
    ],
  },
];

export const LATEST_RELEASE_VERSION = APP_RELEASES[0].version;
