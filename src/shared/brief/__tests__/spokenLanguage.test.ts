import { describe, it, expect } from 'vitest';
import { dominantSpokenLanguage, spokenLanguageSignal } from '../spokenLanguage';

// Synthetic sentences only: never real meeting content in fixtures.
const EN = [
  'We should have the budget for this ready by Friday, and the team will review it.',
  'That is what they said about the launch, but it was not the final plan.',
  'Can you share the deck with the others because we would like to check the numbers?',
  'There are two options and we have to pick one of them this week.',
];
const CS = [
  'Myslím, že to je dobrý nápad, ale musíme to ještě probrat s týmem.',
  'Tak jsme se domluvili, že rozpočet bude hotový do pátku.',
  'Není to úplně jasné, takže máme ještě něco doplnit.',
  'Prostě to vlastně bylo tak, jak jsem říkal minule, protože jsou tam dvě varianty.',
];

const repeat = (lines: string[], n: number) => Array.from({ length: n }, () => lines).flat();

describe('dominantSpokenLanguage', () => {
  it('recognises an English meeting recorded on a Czech preset', () => {
    expect(dominantSpokenLanguage(repeat(EN, 3), 'cs')).toBe('en');
  });

  it('keeps a Czech meeting Czech', () => {
    expect(dominantSpokenLanguage(repeat(CS, 3), 'cs')).toBe('cs');
  });

  it('follows the majority of words in a mixed meeting', () => {
    expect(dominantSpokenLanguage([...repeat(EN, 3), ...repeat(CS, 1)], 'cs')).toBe('en');
    expect(dominantSpokenLanguage([...repeat(EN, 1), ...repeat(CS, 3)], 'cs')).toBe('cs');
  });

  it('returns null when there is too little text to judge', () => {
    expect(dominantSpokenLanguage(['Okay.', 'Yes, thanks.'], 'cs')).toBeNull();
    expect(dominantSpokenLanguage([], 'cs')).toBeNull();
  });

  it('returns null for a language it has no word list for, and for an English base', () => {
    expect(dominantSpokenLanguage(repeat(EN, 3), 'pl')).toBeNull();
    expect(dominantSpokenLanguage(repeat(EN, 3), 'en')).toBeNull();
  });
});

describe('spokenLanguageSignal', () => {
  it('lets the text override the echoed tally on a fixed preset (cs-mix)', () => {
    expect(spokenLanguageSignal('cs-mix', 'cs', repeat(EN, 3))).toBe('en');
    expect(spokenLanguageSignal('cs', 'cs', repeat(EN, 3))).toBe('en');
  });

  it("keeps whisper's own detection when the preset is auto", () => {
    expect(spokenLanguageSignal('auto', 'cs', repeat(EN, 3))).toBe('cs');
  });

  it('falls back to the detected language when the text is inconclusive or no preset is recorded', () => {
    expect(spokenLanguageSignal('cs-mix', 'cs', ['Okay.'])).toBe('cs');
    expect(spokenLanguageSignal(null, 'de', repeat(EN, 3))).toBe('de');
  });
});
