export type Lang = 'en' | 'ru' | 'kk';
export const LANGS: [Lang, string][] = [['kk', 'Қазақша'], ['ru', 'Русский'], ['en', 'English']];
// Picks the wording for one language: say('ru')('Companies', 'Компании', 'Компаниялар').
export const say = (lang: string) => <T,>(en: T, ru: T, kk: T) => {
  const text = { en, ru, kk }[lang];
  if (text === undefined) throw new Error(`No ${lang} wording for: ${en}`);
  return text as T;
};
