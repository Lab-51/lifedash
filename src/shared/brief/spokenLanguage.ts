// === FILE PURPOSE ===
// Decide which language a meeting was actually SPOKEN in, for the brief and the
// action items. Pure, no I/O, shared so it can be unit-tested without Electron.
//
// Why this exists: when the transcription language is a fixed preset ('cs',
// 'cs-mix', 'sk', ...), whisper is told to decode in that language, and
// whisper_full_lang_id then reports the FORCED language for every window. The
// per-window tally (transcriptionCoverage.languages) therefore says 100% 'cs'
// even for an all-English call — measured 2026-12-12 on the user's data: an
// English meeting on 'cs-mix' had 0.7 Czech letters per 100 words yet tallied
// cs:158 of 158 windows, so its brief came out in Czech. Whisper still WRITES
// English speech as English text, so the text is the honest signal.
//
// === LIMITATIONS ===
// - Only decides between English and the preset's own language. A meeting on a
//   'cs' preset that was spoken in German is out of scope (and returns whichever
//   of the two it leans to, or null).
// - Function-word counting: short or near-empty transcripts return null and the
//   caller keeps its previous behaviour.
// - With 'auto' the whisper tally is real detection, so it is not overridden.

import { resolveLanguagePreset } from '../types/transcription';

/** Frequent words that are distinctive for one language against English (and the
 *  reverse). Words shared between a pair are left out on purpose: Czech 'to',
 *  'do', 'on', 'a', 'i' are also English words, so counting them would blur it. */
const FUNCTION_WORDS: Record<string, ReadonlySet<string>> = {
  en: new Set(
    'the and is are was were that this these those we you they it of for with not but have has had what which will would can could should be been there their our your just about because'.split(
      ' ',
    ),
  ),
  cs: new Set(
    'je že se na jsem jsme jste jako ale tak co není taky bude byl byla bylo by tam tady už jak pro nebo když ještě tedy prostě vlastně takže mám máme můžeme protože jsou budeme něco nějak teď'.split(
      ' ',
    ),
  ),
  sk: new Set(
    'je že sa na som sme ste ako ale tak čo nie aj bude bol bola bolo by tam tu už pre alebo keď ešte teda proste vlastne takže mám máme môžeme pretože sú budeme niečo nejako teraz'.split(
      ' ',
    ),
  ),
  fr: new Set(
    'le la les est et que qui des une nous vous pas pour dans avec sur ce cette mais donc alors il elle sont était être avoir fait aussi très'.split(
      ' ',
    ),
  ),
};

/** Fewer distinctive hits than this across the whole meeting = not enough to judge. */
const MIN_HITS = 20;

function tokens(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}']+/gu) ?? [];
}

/**
 * The language most of the meeting was spoken in, judged from its transcript
 * text: each segment votes for English or `base` by distinctive function words,
 * weighted by its word count, so a mixed meeting follows its majority. Returns
 * null when it cannot tell (unsupported language or too little text).
 */
export function dominantSpokenLanguage(texts: string[], base: string): string | null {
  const baseWords = FUNCTION_WORDS[base];
  const enWords = FUNCTION_WORDS.en;
  if (!baseWords || base === 'en') return null;

  let enWeight = 0;
  let baseWeight = 0;
  let hits = 0;
  for (const text of texts) {
    const words = tokens(text);
    let en = 0;
    let other = 0;
    for (const w of words) {
      if (enWords.has(w)) en++;
      else if (baseWords.has(w)) other++;
    }
    hits += en + other;
    if (en > other) enWeight += words.length;
    else if (other > en) baseWeight += words.length;
  }
  if (hits < MIN_HITS || enWeight === baseWeight) return null;
  return enWeight > baseWeight ? 'en' : base;
}

/**
 * The language signal the brief and action items should follow. With a FIXED
 * transcription preset the text decides (whisper's tally only echoes the preset);
 * with 'auto' or when the text is inconclusive, whisper's detected language stands.
 */
export function spokenLanguageSignal(
  transcriptionLanguage: string | null,
  detectedLanguage: string | null,
  texts: string[],
): string | null {
  if (!transcriptionLanguage) return detectedLanguage;
  const { baseLanguage } = resolveLanguagePreset(transcriptionLanguage);
  if (baseLanguage === 'auto') return detectedLanguage;
  return dominantSpokenLanguage(texts, baseLanguage) ?? detectedLanguage;
}
