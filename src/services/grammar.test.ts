import { describe, expect, it, vi } from 'vitest';
import { buildCorrection, checkGrammar, type LtMatch } from './grammar';

const m = (offset: number, length: number, value: string, rule = 'X', category = 'GRAMMAR'): LtMatch => ({
  offset,
  length,
  replacements: [{ value }, { value: 'other' }],
  rule: { id: rule, category: { id: category } },
});

describe('buildCorrection', () => {
  it('returns null when there are no issues', () => {
    expect(buildCorrection('I have an apple', [])).toBeNull();
  });

  it('applies the top suggestion for each issue', () => {
    const text = 'I has a apple';
    const r = buildCorrection(text, [m(6, 1, 'an'), m(2, 3, 'have')]);
    expect(r?.corrected).toBe('I have an apple');
    expect(r?.segments).toEqual([
      { text: 'I ', changed: false },
      { text: 'have', changed: true },
      { text: ' ', changed: false },
      { text: 'an', changed: true },
      { text: ' apple', changed: false },
    ]);
  });

  it('skips overlapping issues', () => {
    const r = buildCorrection('abc def', [m(0, 3, 'xyz'), m(1, 4, 'nope')]);
    expect(r?.corrected).toBe('xyz def');
  });

  it('ignores typography-only rules and matches without suggestions', () => {
    const text = "I don't know";
    expect(
      buildCorrection(text, [
        m(5, 1, '’', 'EN_QUOTES', 'TYPOGRAPHY'),
        { offset: 0, length: 1, replacements: [] },
      ]),
    ).toBeNull();
  });
});

const json = (data: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } }));

describe('checkGrammar', () => {
  it('posts to LanguageTool and builds a correction', async () => {
    const fetchFn = vi.fn(() => json({ matches: [m(2, 3, 'have')] }));
    const r = await checkGrammar('I has a cat', fetchFn);
    expect(r?.corrected).toBe('I have a cat');
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('languagetool.org');
    expect(String(init.body)).toContain('language=en-US');
  });

  it('returns null on server errors', async () => {
    expect(await checkGrammar('I has a cat', () => json({}, 500))).toBeNull();
  });

  it('returns null when the network fails', async () => {
    expect(await checkGrammar('I has a cat', () => Promise.reject(new TypeError('fail')))).toBeNull();
  });
});
