import type {Bone, Part} from '../data/vasos';
import type {Category} from './modes';
import type {Lang} from './typing';
import {getUi} from './i18n';

// 학습 모드: 낱말 · 문장 · 고른 영역의 문제를 모두 맞혀야 끝남 (틀린 문제는 다시) · 결과는 걸린 시간
export type {Part};

export const PARTS: Record<Category, Part[]> = {
  all: ['celiac', 'sma', 'ima', 'aorta', 'renal', 'iliac', 'pelvic'],
  digestive: ['celiac', 'sma', 'ima'],
  aorta: ['aorta', 'renal'],
  pelvis: ['iliac', 'pelvic'],
  v_all: ['v_portal', 'v_mes', 'v_hepatic', 'v_cava', 'v_iliac', 'v_pelvic'],
  v_porta: ['v_portal', 'v_mes'],
  v_cava: ['v_hepatic', 'v_cava'],
  v_pelve: ['v_iliac', 'v_pelvic'],
};
const LABEL: Record<Part, [string, string]> = {
  celiac: ['Tronco celíaco', 'Celiac trunk'],
  sma: ['Mesentérica superior', 'Superior mesenteric'],
  ima: ['Mesentérica inferior', 'Inferior mesenteric'],
  aorta: ['Aorta e parietais', 'Aorta & parietal'],
  renal: ['Renais e gonadais', 'Renal & gonadal'],
  iliac: ['Ilíacas', 'Iliac'],
  pelvic: ['Ramos pélvicos', 'Pelvic branches'],
  v_portal: ['Porta e esplênica', 'Portal & splenic'],
  v_mes: ['Mesentéricas', 'Mesenteric'],
  v_hepatic: ['Hepáticas', 'Hepatic'],
  v_cava: ['Cava, rins e gônadas', 'Cava, renal & gonadal'],
  v_iliac: ['Ilíacas', 'Iliac'],
  v_pelvic: ['Tributárias pélvicas', 'Pelvic tributaries'],
};
export const partLabel = (p: Part) => LABEL[p][getUi() === 'en' ? 1 : 0];
export const partOf = (b: Bone): Part => b.part;

// 걸린 시간 표시: 1:23.4 (1시간 넘으면 1:02:03.4)
export const formatTime = (ms: number) => {
  const d = Math.floor(ms / 100) % 10;
  const s = Math.floor(ms / 1000);
  const ss = String(s % 60).padStart(2, '0');
  const m = Math.floor(s / 60);
  if (m >= 60) return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${ss}.${d}`;
  return `${m}:${ss}.${d}`;
};

// 이 기기 최고 기록 (같은 분류 · 언어 · 용어 · 영역 조합끼리)
const BEST = 'arterias:study-best';
export const studyKey = (cat: Category, lang: Lang, term: string, parts: Part[], blind = false, kind = 'word') =>
  `${cat}|${lang}|${lang === 'ko' ? term : '-'}|${[...parts].sort().join(',')}${blind ? '|blind' : ''}${kind === 'sentence' ? '|sentence' : ''}`;
const readBest = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(BEST) || '{}');
  } catch {
    return {};
  }
};
export const getBest = (key: string): number | null => readBest()[key] ?? null;
// 새 기록이면 저장하고 true
export const saveBest = (key: string, ms: number) => {
  const all = readBest();
  if (all[key] != null && all[key] <= ms) return false;
  all[key] = ms;
  try {
    localStorage.setItem(BEST, JSON.stringify(all));
  } catch {
    /* 무시 */
  }
  return true;
};
