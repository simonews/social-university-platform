import { normalizeTagName } from './normalize-tag';

describe('normalizeTagName', () => {
  it.each([
    ['Analisi 2', 'analisi2'],
    ['ANALISI_2', 'analisi2'],
    ['Analisi-2!', 'analisi2'],
    ['Intelligenza Artificiale', 'intelligenzaartificiale'],
    ['  Padel  ', 'padel'],
    ['Caffè', 'caffe'],
    ['Crème Brûlée', 'cremebrulee'],
    ['Startup!!!', 'startup'],
  ])('normalizes %j -> %j', (input, expected) => {
    expect(normalizeTagName(input)).toBe(expected);
  });

  it('collapses the three "Analisi 2" spellings to the same value', () => {
    const canonical = normalizeTagName('Analisi 2');
    expect(normalizeTagName('ANALISI_2')).toBe(canonical);
    expect(normalizeTagName('Analisi-2!')).toBe(canonical);
  });

  it('returns an empty string for punctuation-only input (caller rejects it)', () => {
    expect(normalizeTagName('!!! --- ???')).toBe('');
  });

  it('is idempotent', () => {
    const once = normalizeTagName('Caffè Letterario');
    expect(normalizeTagName(once)).toBe(once);
  });
});
