// Supabase Edge Function: notify-feedback-whatsapp
// Primește webhook-ul INSERT din tabelul public.tester_feedback
// și trimite instant notificarea pe WhatsApp prin CallMeBot.
//
// Secrete necesare în Supabase Edge Function Secrets:
//   FEEDBACK_WEBHOOK_SECRET  -> un șir lung aleatoriu (același pus în headerul x-webhook-secret din Database Webhook)
//   CALLMEBOT_PHONE          -> numărul tău cu prefix internațional, ex: +407xxxxxxxx
//   CALLMEBOT_APIKEY         -> cheia primită de la CallMeBot pe WhatsApp

interface TesterFeedbackRecord {
  id?: string;
  tester_name?: string | null;
  tested_areas?: string[] | null;
  rating?: number | null;
  what_works?: string | null;
  what_doesnt_work?: string | null;
  feature_ideas?: string | null;
  app_version?: string | null;
  current_tab?: string | null;
  device_info?: string | null;
}

const AREA_LABELS: Record<string, string> = {
  firma: 'Firmă',
  catalog: 'Catalog',
  oferta: '+ Ofertă',
  pdf: 'Export PDF',
  mobil: 'Afișare telefon',
};

function timingSafeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < bufA.length; i += 1) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
}

function formatWhatsAppMessage(record: TesterFeedbackRecord): string {
  const lines: string[] = [
    `*Feedback nou DevizRapid* (v${record.app_version ?? '?'})`,
  ];

  if (record.tester_name) {
    lines.push(`- Tester: ${record.tester_name}`);
  }
  if (typeof record.rating === 'number') {
    lines.push(`- Rating: ${record.rating}/5`);
  }
  if (Array.isArray(record.tested_areas) && record.tested_areas.length > 0) {
    const labels = record.tested_areas.map((id) => AREA_LABELS[id] ?? id);
    lines.push(`- Testat: ${labels.join(', ')}`);
  }
  if (record.what_works) {
    lines.push(`- Merge bine: ${record.what_works}`);
  }
  if (record.what_doesnt_work) {
    lines.push(`- Problema: ${record.what_doesnt_work}`);
  }
  if (record.feature_ideas) {
    lines.push(`- Idee noua: ${record.feature_ideas}`);
  }
  if (record.device_info || record.current_tab) {
    lines.push(
      `- Dispozitiv: ${record.device_info ?? 'Necunoscut'} | Ecran: ${record.current_tab ?? '-'}`,
    );
  }

  return lines.join('\n');
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const webhookSecret = (Deno.env.get('FEEDBACK_WEBHOOK_SECRET') ?? '').trim();
  const providedSecret = (req.headers.get('x-webhook-secret') ?? '').trim();

  if (!webhookSecret || !timingSafeEqual(providedSecret, webhookSecret)) {
    return new Response('Unauthorized', { status: 401 });
  }

  const phone = (Deno.env.get('CALLMEBOT_PHONE') ?? '').trim();
  const apiKey = (Deno.env.get('CALLMEBOT_APIKEY') ?? '').trim();

  if (!phone || !apiKey) {
    return new Response('Missing CallMeBot configuration', { status: 500 });
  }

  let body: { record?: TesterFeedbackRecord };
  try {
    body = await req.json();
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  if (!body?.record || typeof body.record !== 'object') {
    return new Response('Missing record payload', { status: 400 });
  }

  const text = formatWhatsAppMessage(body.record);
  const url =
    `https://api.callmebot.com/whatsapp.php` +
    `?phone=${encodeURIComponent(phone)}` +
    `&text=${encodeURIComponent(text)}` +
    `&apikey=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, { method: 'GET' });
  const rawReply = await res.text();
  const sanitizedReply = rawReply
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);
  console.log('CallMeBot status:', res.status, 'reply:', sanitizedReply);

  if (!res.ok) {
    return new Response(`CallMeBot error: ${res.status}`, { status: 502 });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
