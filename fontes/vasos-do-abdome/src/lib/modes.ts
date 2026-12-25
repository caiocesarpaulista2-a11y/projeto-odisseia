import type {Lang} from './typing';
import {getUi} from './i18n';

// Artérias: todas, digestivas, aorta e rins, pelve. Veias: todas, sistema porta, cava e rins, pelve
export type Category = 'all' | 'digestive' | 'aorta' | 'pelvis' | 'v_all' | 'v_porta' | 'v_cava' | 'v_pelve';
export const CATS: Record<'art' | 'vei', Category[]> = {art: ['all', 'digestive', 'aorta', 'pelvis'], vei: ['v_all', 'v_porta', 'v_cava', 'v_pelve']};
export type Kind = 'word' | 'sentence';
type Pre = '' | 'd-' | 'a-' | 'p-' | 'vt-' | 'vp-' | 'vc-' | 'vi-';
export type Mode = `${'' | 'b-'}${Pre}${Lang}-${Kind}`;

const PREFIX: Record<Category, Pre> = {all: '', digestive: 'd-', aorta: 'a-', pelvis: 'p-', v_all: 'vt-', v_porta: 'vp-', v_cava: 'vc-', v_pelve: 'vi-'};
export const modeOf = (cat: Category, lang: Lang, kind: Kind, blind = false) => `${blind ? 'b-' : ''}${PREFIX[cat]}${lang}-${kind}` as Mode;
export const parseMode = (m: Mode): {cat: Category; lang: Lang; kind: Kind; blind: boolean} => {
  const blind = m.startsWith('b-');
  const base = m.replace(/^b-/, '');
  const pre = (/^(d|a|p|v[tpci])-/.exec(base)?.[0] ?? '') as Pre;
  const cat = (Object.keys(PREFIX) as Category[]).find((c) => PREFIX[c] === pre)!;
  const [lang, kind] = base.slice(pre.length).split('-') as [Lang, Kind];
  return {cat, lang, kind, blind};
};

const CAT_PT: Record<Category, string> = {all: 'Artérias', digestive: 'Digestivas', aorta: 'Aorta e rins', pelvis: 'Pelve', v_all: 'Veias', v_porta: 'Sistema porta', v_cava: 'Cava e rins', v_pelve: 'Veias da pelve'};
const CAT_EN: Record<Category, string> = {all: 'Arteries', digestive: 'Digestive', aorta: 'Aorta & kidneys', pelvis: 'Pelvis', v_all: 'Veins', v_porta: 'Portal system', v_cava: 'Vena cava & kidneys', v_pelve: 'Pelvic veins'};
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
