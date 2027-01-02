export const TEST_AREAS = [
  { id: 'firma', label: 'Firmă' },
  { id: 'catalog', label: 'Catalog' },
  { id: 'oferta', label: '+ Ofertă' },
  { id: 'pdf', label: 'Export PDF' },
  { id: 'mobil', label: 'Afișare telefon' },
] as const;

export type TestAreaId = (typeof TEST_AREAS)[number]['id'];

export type FeedbackRating = 1 | 2 | 3 | 4 | 5;

export interface FeedbackDraft {
  testerName: string;
  testedAreas: TestAreaId[];
  rating: FeedbackRating | null;
  whatWorks: string;
  whatDoesntWork: string;
  featureIdeas: string;
}

export interface FeedbackSubmissionPayload extends FeedbackDraft {
  appVersion: string;
  currentTab: string;
  deviceInfo: string;
}

export interface SubmitFeedbackOptions {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  fetchImpl?: typeof fetch;
}

export type SubmitFeedbackResult =
  | { ok: true }
  | { ok: false; reason: 'not_configured' | 'network_error' | 'server_error'; message?: string };

const MAX_NAME_LENGTH = 80;
const MAX_TEXT_LENGTH = 1500;

export function getTestAreaLabel(id: TestAreaId): string {
  return TEST_AREAS.find((area) => area.id === id)?.label ?? id;
}

export function getDeviceInfo(): string {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'Necunoscut';
  }

  const ua = navigator.userAgent || '';
  let device = 'Desktop';
  if (/iPhone/i.test(ua)) device = 'iPhone';
  else if (/iPad/i.test(ua)) device = 'iPad';
  else if (/Android/i.test(ua)) device = 'Android';
  else if (/Mac/i.test(ua)) device = 'Mac';
  else if (/Windows/i.test(ua)) device = 'Windows';

  const width = Math.round(window.innerWidth || 0);
  const height = Math.round(window.innerHeight || 0);
  const viewport = width > 0 && height > 0 ? `${width}×${height}` : '';

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  return [device, viewport, isStandalone ? 'PWA' : 'Browser']
    .filter(Boolean)
    .join(' • ');
}

export function validateFeedbackDraft(draft: FeedbackDraft): {
  valid: boolean;
  error?: string;
  sanitized: FeedbackDraft;
} {
  const testerName = draft.testerName.trim();
  const whatWorks = draft.whatWorks.trim();
  const whatDoesntWork = draft.whatDoesntWork.trim();
  const featureIdeas = draft.featureIdeas.trim();

  if (testerName.length > MAX_NAME_LENGTH) {
    return {
      valid: false,
      error: `Numele poate avea maxim ${MAX_NAME_LENGTH} de caractere.`,
      sanitized: draft,
    };
  }

  if (
    whatWorks.length > MAX_TEXT_LENGTH ||
    whatDoesntWork.length > MAX_TEXT_LENGTH ||
    featureIdeas.length > MAX_TEXT_LENGTH
  ) {
    return {
      valid: false,
      error: `Fiecare câmp de text poate avea maxim ${MAX_TEXT_LENGTH} de caractere.`,
      sanitized: draft,
    };
  }

  const validAreaIds = new Set<string>(TEST_AREAS.map((area) => area.id));
  const testedAreas = Array.from(
    new Set(draft.testedAreas.filter((id) => validAreaIds.has(id))),
  );

  const hasContent =
    testedAreas.length > 0 ||
    draft.rating !== null ||
    whatWorks.length > 0 ||
    whatDoesntWork.length > 0 ||
    featureIdeas.length > 0;

  if (!hasContent) {
    return {
      valid: false,
      error: 'Bifează cel puțin o zonă testată, alege un rating sau scrie o observație.',
      sanitized: {
        testerName,
        testedAreas,
        rating: draft.rating,
        whatWorks,
        whatDoesntWork,
        featureIdeas,
      },
    };
  }

  return {
    valid: true,
    sanitized: {
      testerName,
      testedAreas,
      rating: draft.rating,
      whatWorks,
      whatDoesntWork,
      featureIdeas,
    },
  };
}

export function formatFeedbackTextReport(payload: FeedbackSubmissionPayload): string {
  const lines: string[] = [
    `📋 Feedback DevizRapid (v${payload.appVersion})`,
    `Dispozitiv: ${payload.deviceInfo}`,
    `Ecran: ${payload.currentTab}`,
  ];

  if (payload.testerName.trim()) {
    lines.push(`Tester: ${payload.testerName.trim()}`);
  }

  if (payload.rating !== null) {
    lines.push(`Rating: ${payload.rating}/5`);
  }

  if (payload.testedAreas.length > 0) {
    lines.push(
      `Zone testate: ${payload.testedAreas.map(getTestAreaLabel).join(', ')}`,
    );
  }

  if (payload.whatWorks.trim()) {
    lines.push(`✅ Ce merge bine: ${payload.whatWorks.trim()}`);
  }

  if (payload.whatDoesntWork.trim()) {
    lines.push(`⚠️ Ce nu merge: ${payload.whatDoesntWork.trim()}`);
  }

  if (payload.featureIdeas.trim()) {
    lines.push(`💡 Funcții dorite: ${payload.featureIdeas.trim()}`);
  }

  return lines.join('\n');
}

function getConfiguredCredentials(options?: SubmitFeedbackOptions): {
  supabaseUrl: string;
  supabaseAnonKey: string;
} {
  const rawUrl = options?.supabaseUrl ?? import.meta.env.VITE_SUPABASE_URL ?? '';
  const rawKey = options?.supabaseAnonKey ?? import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';

  return {
    supabaseUrl: String(rawUrl).trim().replace(/\/+$/, ''),
    supabaseAnonKey: String(rawKey).trim(),
  };
}

export function isFeedbackBackendConfigured(options?: SubmitFeedbackOptions): boolean {
  const { supabaseUrl, supabaseAnonKey } = getConfiguredCredentials(options);
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export async function submitTesterFeedback(
  payload: FeedbackSubmissionPayload,
  options?: SubmitFeedbackOptions,
): Promise<SubmitFeedbackResult> {
  const { supabaseUrl, supabaseAnonKey } = getConfiguredCredentials(options);

  if (!supabaseUrl || !supabaseAnonKey) {
    return { ok: false, reason: 'not_configured' };
  }

  const fetchImpl = options?.fetchImpl ?? fetch;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: supabaseAnonKey,
    Prefer: 'return=minimal',
  };

  if (supabaseAnonKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${supabaseAnonKey}`;
  }

  try {
    const response = await fetchImpl(`${supabaseUrl}/rest/v1/tester_feedback`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        tester_name: payload.testerName.trim() || null,
        tested_areas: payload.testedAreas,
        rating: payload.rating,
        what_works: payload.whatWorks.trim() || null,
        what_doesnt_work: payload.whatDoesntWork.trim() || null,
        feature_ideas: payload.featureIdeas.trim() || null,
        app_version: payload.appVersion,
        current_tab: payload.currentTab,
        device_info: payload.deviceInfo,
        status: 'nou',
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        reason: 'server_error',
        message: `Cod răspuns server: ${response.status}`,
      };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      reason: 'network_error',
      message: error instanceof Error ? error.message : 'Eroare de rețea.',
    };
  }
}
