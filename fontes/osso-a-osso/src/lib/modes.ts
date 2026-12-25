import type {Lang} from './typing';
import {getUi} from './i18n';

// 모드 = 블라인드 여부 × 분류(뼈·근육·신경) × 언어 × 낱말/문장
// 뼈 모드는 예전 이름 그대로 (랭킹 기록 유지), 근육은 'm-', 신경은 'n-', 블라인드는 맨 앞에 'b-'
export type Category = 'bone' | 'muscle' | 'nerve';
export type Kind = 'word' | 'sentence';
export type Mode = `${'' | 'b-'}${'' | 'm-' | 'n-'}${Lang}-${Kind}`;

const PREFIX: Record<Category, string> = {bone: '', muscle: 'm-', nerve: 'n-'};
export const modeOf = (cat: Category, lang: Lang, kind: Kind, blind = false) => `${blind ? 'b-' : ''}${PREFIX[cat]}${lang}-${kind}` as Mode;
export const parseMode = (m: Mode): {cat: Category; lang: Lang; kind: Kind; blind: boolean} => {
  const blind = m.startsWith('b-');
  const base = m.replace(/^b-/, '');
  const cat: Category = base.startsWith('m-') ? 'muscle' : base.startsWith('n-') ? 'nerve' : 'bone';
  const [lang, kind] = base.replace(/^[mn]-/, '').split('-') as [Lang, Kind];
  return {cat, lang, kind, blind};
};

const CAT_PT: Record<Category, string> = {bone: 'Ossos', muscle: 'Músculos', nerve: 'Nervos'};
const CAT_EN: Record<Category, string> = {bone: 'Bone', muscle: 'Muscle', nerve: 'Nerve'};
const LANG_PT: Record<Lang, string> = {ko: 'Coreano', en: 'Inglês', pt: 'Português'};
const LANG_EN: Record<Lang, string> = {ko: 'Korean', en: 'English', pt: 'Portuguese'};

// 화면 표시용 (랭킹 머리 · 결과 팝업)
export const modeLabel = (m: Mode) => {
  const {cat, lang, kind, blind} = parseMode(m);
  if (getUi() === 'pt') return `${CAT_PT[cat]} · ${LANG_PT[lang]} · ${kind === 'word' ? 'Palavras' : 'Frases'}${blind ? ' · Cego' : ''}`;
  return `${CAT_EN[cat]} · ${LANG_EN[lang]} · ${kind === 'word' ? 'Word' : 'Sentence'}${blind ? ' · Blind' : ''}`;
};

// 공유 글·카드용 짧은 이름
export const modeShort = (m: Mode) => {
  const {cat, lang, kind, blind} = parseMode(m);
  if (getUi() === 'en') return `${blind ? 'blind ' : ''}${CAT_EN[cat].toLowerCase()} ${LANG_EN[lang]} ${kind === 'word' ? 'words' : 'sentences'}`;
  return `${CAT_PT[cat]} em ${LANG_PT[lang].toLowerCase()}, ${kind === 'word' ? 'palavras' : 'frases'}${blind ? ', modo cego' : ''}`;
};
