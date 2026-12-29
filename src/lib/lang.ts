export type Lang = 'en' | 'ru' | 'kk';
export const LANGS: [Lang, string][] = [['kk', 'Қазақша'], ['ru', 'Русский'], ['en', 'English']];
// Picks the wording for one language: say('ru')('Companies', 'Компании', 'Компаниялар').
export const say = (lang: string) => <T,>(en: T, ru: T, kk: T) => {
  const text = { en, ru, kk }[lang];
  if (text === undefined) throw new Error(`No ${lang} wording for: ${en}`);
  return text as T;
};

// Browsers have no Kazakh hyphenation, so long words get invisible soft hyphens between syllables.
// A new syllable starts at a consonant followed by a vowel. The stylesheet uses the breaks only where space is tight.
export const syllables = (text: string) => text.replace(/\p{L}{10,}/gu, (word) =>
  word.replace(/(?<=\p{L}{3})(?=[бвгғджзйкқлмнңпрстфхһцчшщ][аәеёиоөуұүыіэюя]\p{L})/giu, '\u00ad'));
