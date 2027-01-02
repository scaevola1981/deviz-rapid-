export interface AppRelease {
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export const APP_RELEASES: AppRelease[] = [
  {
    version: '1.1.0',
    date: '02 ian. 2027',
    title: 'Pregătită pentru testare & Actualizări live',
    highlights: [
      'Buton și fereastră dedicată „Actualizări & Noutăți” cu verificare live a versiunii noi.',
      'Tab-ul activ din bara de navigare este acum încercuit cu pixul pentru vizibilitate clară.',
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
