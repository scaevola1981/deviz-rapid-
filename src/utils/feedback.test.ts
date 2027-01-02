import { describe, expect, it, vi } from 'vitest';
import {
  formatFeedbackTextReport,
  submitTesterFeedback,
  validateFeedbackDraft,
  type FeedbackSubmissionPayload,
} from './feedback';

describe('validateFeedbackDraft', () => {
  it('respinge un formular complet gol', () => {
    const result = validateFeedbackDraft({
      testerName: '   ',
      testedAreas: [],
      rating: null,
      whatWorks: '',
      whatDoesntWork: '  ',
      featureIdeas: '',
    });

    expect(result.valid).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('acceptă doar zone bifate sau doar text și curăță spațiile', () => {
    const onlyArea = validateFeedbackDraft({
      testerName: ' Andrei ',
      testedAreas: ['pdf', 'pdf'],
      rating: null,
      whatWorks: '',
      whatDoesntWork: '',
      featureIdeas: '',
    });

    expect(onlyArea.valid).toBe(true);
    expect(onlyArea.sanitized.testerName).toBe('Andrei');
    expect(onlyArea.sanitized.testedAreas).toEqual(['pdf']);

    const onlyText = validateFeedbackDraft({
      testerName: '',
      testedAreas: [],
      rating: null,
      whatWorks: '',
      whatDoesntWork: '',
      featureIdeas: '  Discount procentual pe ofertă  ',
    });

    expect(onlyText.valid).toBe(true);
    expect(onlyText.sanitized.featureIdeas).toBe('Discount procentual pe ofertă');
  });

  it('respinge texte care depășesc limita de 1500 de caractere', () => {
    const result = validateFeedbackDraft({
      testerName: '',
      testedAreas: [],
      rating: 5,
      whatWorks: 'a'.repeat(1501),
      whatDoesntWork: '',
      featureIdeas: '',
    });

    expect(result.valid).toBe(false);
    expect(result.error).toContain('1500');
  });
});

describe('formatFeedbackTextReport', () => {
  it('include numele, zonele, ce merge, ce nu merge, ideile și versiunea', () => {
    const payload: FeedbackSubmissionPayload = {
      testerName: 'Mihai',
      testedAreas: ['firma', 'pdf'],
      rating: 4,
      whatWorks: 'PDF-ul arată foarte clar',
      whatDoesntWork: 'Aș mări butonul de ștergere',
      featureIdeas: 'Export Excel',
      appVersion: '1.2.0',
      currentTab: 'oferte',
      deviceInfo: 'iPhone • 390×844 • PWA',
    };

    const report = formatFeedbackTextReport(payload);
    expect(report).toContain('v1.2.0');
    expect(report).toContain('Mihai');
    expect(report).toContain('Firmă, Export PDF');
    expect(report).toContain('4/5');
    expect(report).toContain('PDF-ul arată foarte clar');
    expect(report).toContain('Aș mări butonul de ștergere');
    expect(report).toContain('Export Excel');
  });
});

describe('submitTesterFeedback', () => {
  const samplePayload: FeedbackSubmissionPayload = {
    testerName: 'Andrei',
    testedAreas: ['catalog', 'oferta'],
    rating: 5,
    whatWorks: 'Foarte rapid',
    whatDoesntWork: '',
    featureIdeas: 'Semnătură client',
    appVersion: '1.2.0',
    currentTab: 'oferta-noua',
    deviceInfo: 'Android • 412×915 • Browser',
  };

  it('returnează not_configured când lipsesc URL-ul sau cheia Supabase', async () => {
    const result = await submitTesterFeedback(samplePayload, {
      supabaseUrl: '',
      supabaseAnonKey: '',
    });

    expect(result).toEqual({ ok: false, reason: 'not_configured' });
  });

  it('trimite POST securizat INSERT-only cu cheie legacy JWT (cu Bearer)', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 201 });

    const result = await submitTesterFeedback(samplePayload, {
      supabaseUrl: 'https://example.supabase.co/',
      supabaseAnonKey: 'eyJhbGciOiJIUzI1NiJ9.test',
      fetchImpl: mockFetch,
    });

    expect(result).toEqual({ ok: true });
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe('https://example.supabase.co/rest/v1/tester_feedback');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      'Content-Type': 'application/json',
      apikey: 'eyJhbGciOiJIUzI1NiJ9.test',
      Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.test',
      Prefer: 'return=minimal',
    });

    const parsedBody = JSON.parse(init.body);
    expect(parsedBody).toEqual({
      tester_name: 'Andrei',
      tested_areas: ['catalog', 'oferta'],
      rating: 5,
      what_works: 'Foarte rapid',
      what_doesnt_work: null,
      feature_ideas: 'Semnătură client',
      app_version: '1.2.0',
      current_tab: 'oferta-noua',
      device_info: 'Android • 412×915 • Browser',
      status: 'nou',
    });
  });

  it('trimite POST cu cheie sb_publishable fără header Authorization Bearer', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true, status: 201 });

    const result = await submitTesterFeedback(samplePayload, {
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'sb_publishable_test_key',
      fetchImpl: mockFetch,
    });

    expect(result).toEqual({ ok: true });
    const [, init] = mockFetch.mock.calls[0];
    expect(init.headers).toEqual({
      'Content-Type': 'application/json',
      apikey: 'sb_publishable_test_key',
      Prefer: 'return=minimal',
    });
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('returnează server_error pentru răspunsuri HTTP non-2xx', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: false, status: 403 });

    const result = await submitTesterFeedback(samplePayload, {
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'public-anon-key',
      fetchImpl: mockFetch,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('server_error');
    }
  });
});
