import {useSyncExternalStore} from 'react';

// 화면 언어 (메뉴·안내·결과 등). 타자 언어(lang)와는 따로
export type Ui = 'pt' | 'en';

const KEY = 'bone-typing:ui';
let ui: Ui = (() => {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'pt' || v === 'en') return v;
  } catch {
    /* 무시 */
  }
  return /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en';
})();
const subs = new Set<() => void>();
const htmlLang = (v: Ui) => (v === 'pt' ? 'pt-BR' : 'en');
document.documentElement.lang = htmlLang(ui);

export const getUi = () => ui;
export const setUi = (v: Ui) => {
  ui = v;
  document.documentElement.lang = htmlLang(v);
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* 무시 */
  }
  subs.forEach((f) => f());
};
export const useUi = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => ui,
  );

const D = {
  // 타이틀
  logo1: ['Osso', 'Bone'],
  logo2: ['a Osso', 'Typing'],
  tagline: ['DIGITAÇÃO DE ANATOMIA', 'BONE NAME TYPING'],
  bone: ['Ossos', 'Bones'],
  langKo: ['Coreano', 'Korean'],
  muscle: ['Músculos', 'Muscles'],
  nerve: ['Nervos', 'Nerves'],
  hanja: ['Sino-coreano', 'Sino-Korean'],
  native: ['Nativo', 'Native'],
  word: ['Palavras', 'Words'],
  sentence: ['Frases', 'Sentences'],
  caseNote: ['Aa Maiúsculas não fazem diferença', 'Aa Letter case doesn’t matter'],
  blind: ['Modo cego', 'Blind mode'],
  blindSub: ['Esconde a resposta · só aparece depois de um erro', 'Hide the answer · shown only after a mistake'],
  blindWordOnly: ['Disponível só em Palavras', 'Available in Words only'],
  nickPh: ['Apelido (até 12)', 'Nickname (up to 12)'],
  start: ['Começar', 'Start'],
  checking: ['Verificando apelido…', 'Checking nickname…'],
  showCode: ['Ver meu código de recuperação', 'Show my recovery code'],
  codeIs: ['Código de recuperação', 'Recovery code'],
  taken: ['O apelido “{n}” já está em uso. Escolha outro ou, se ele for seu, digite o código de recuperação.', '“{n}” is already taken. Pick another nickname, or enter your recovery code if it’s yours.'],
  codePh: ['Código (XXXX-XXXX-XXXX)', 'Recovery code (XXXX-XXXX-XXXX)'],
  ok: ['OK', 'OK'],
  code12: ['O código de recuperação tem 12 caracteres', 'A recovery code has 12 characters'],
  codeWrong: ['Esse código não confere', 'That code doesn’t match'],
  codeFail: ['Não foi possível verificar. Tente de novo mais tarde', 'Couldn’t verify. Please try again later'],
  vs: ['Você supera os {s} pontos de {n}? ({m} · {r}º no geral)', 'Can you beat {n}’s {s} points? ({m} · #{r} overall)'],
  appHome: ['Projeto Odisseia', 'Projeto Odisseia'],
  scopeAll: ['Geral', 'Global'],
  scopeLocal: ['Este aparelho', 'This device'],
  boardErr: ['Não foi possível carregar o ranking', 'Couldn’t load the ranking'],
  boardEmpty: ['Ainda não há recordes. Seja o primeiro!', 'No records yet — be the first!'],
  cpmUnit: ['CPM', 'CPM'],
  credit: ['Modelos 3D: BodyParts3D © DBCLS, CC BY-SA 2.1 JP · nervos: Z-Anatomy, CC BY-SA 4.0 (unidades, simplificação e nomes modificados)', '3D models: BodyParts3D © DBCLS, CC BY-SA 2.1 JP · nerves: Z-Anatomy, CC BY-SA 4.0 (units, simplification, names modified)'],
  bgmTitle: ['Música', 'Music'],
  sfxTitle: ['Efeitos sonoros', 'Sound effects'],
  // 게임
  quit: ['Sair', 'Quit'],
  blindBadge: ['CEGO', 'BLIND'],
  peek: ['CEGO · visível', 'BLIND · shown'],
  pass: ['Passar', 'Pass'],
  accentNote: ['Aa Maiúsculas e acentos são opcionais', 'Aa Letter case and accents are optional'],
  accentHint: ['Maiúsculas e acentos opcionais · ', 'Case and accents optional · '],
  langEn: ['Inglês', 'English'],
  langPt: ['Português', 'Portuguese'],
  imeWarn: ['Mude o teclado para coreano', 'Switch your keyboard to Korean input'],
  caseHint: ['Maiúsculas opcionais · ', 'Case-insensitive · '],
  wordHint: ['Espaço ou Enter para confirmar', 'Space or Enter to submit'],
  sentHint: ['Digite até o ponto final e aperte Espaço ou Enter', 'Type through the period, then Space or Enter'],
  touchHint: ['Toque na palavra para abrir o teclado · Espaço/Enter confirma', 'Tap the word for the keyboard · Space/Enter to submit'],
  // 결과
  resultAria: ['Resultado do jogo', 'Game result'],
  formula: ['Pontos = CPM × precisão²', 'Score = CPM × accuracy²'],
  passes: [' · {n} puladas (contam como erro)', ' · {n} passed (counted as errors)'],
  cpm: ['CPM', 'CPM'],
  acc: ['Precisão', 'Accuracy'],
  time: ['Tempo', 'Time'],
  saving: ['Salvando no ranking…', 'Saving to the ranking…'],
  saveFail: ['Não foi possível salvar no ranking', 'Couldn’t save to the ranking'],
  review: ['Recorde muito rápido: vai aparecer depois de uma revisão', 'Very fast record — it will appear after review'],
  rankPre: ['', '#'],
  rankPreLocal: ['', '#'],
  rankPostLocal: ['º neste aparelho', ' on this device'],
  rankPost: ['º no geral', ' overall'],
  savedOk: ['Salvo no ranking', 'Saved to the ranking'],
  follow: ['Conheça o criador do jogo original', 'Meet the creator of the original game'],
  claimed: ['O apelido “{n}” agora é seu. Para usá-lo em outro aparelho, você vai precisar deste código.', '“{n}” is now yours. You’ll need this recovery code to use it on another device.'],
  copy: ['Copiar', 'Copy'],
  codeCopied: ['Código copiado', 'Recovery code copied'],
  copyBlocked: ['Não foi possível copiar', 'Copying is blocked'],
  share: ['Compartilhar', 'Share'],
  again: ['Jogar de novo', 'Play again'],
  shareSys: ['Compartilhar…', 'Share…'],
  shareCopy: ['Copiar resultado', 'Copy result'],
  shareImg: ['Salvar imagem', 'Save image'],
  shareFail: ['Não foi possível compartilhar. Use Copiar resultado ou Salvar imagem.', 'Couldn’t open sharing. Use Copy result or Save image.'],
  copied: ['Resultado copiado. Agora é só colar na conversa.', 'Result copied — paste it into a chat.'],
  imgSaved: ['Imagem do resultado salva.', 'Result card saved.'],
  // 학습 모드
  modeRanked: ['Ranking', 'Ranked'],
  modeStudy: ['Estudo', 'Study'],
  studyNote: ['Acerte todos os itens das áreas escolhidas. Você pode corrigir enquanto digita. Se confirmar uma resposta errada, passa para a próxima, e os erros voltam embaralhados até você acertar tudo.', 'Finish every item in the chosen areas — fix typos freely; submitting a wrong answer skips ahead, and missed items come back shuffled until you get them all.'],
  studyParts: ['Áreas', 'Areas'],
  studyCount: ['{n} itens', '{n} items'],
  studyStart: ['Começar · {n} itens', 'Start · {n} items'],
  studyPick: ['{n} de {total} frases · uma frase por estrutura', '{n} of {total} sentences · one random sentence per structure'],
  studyBest: ['Melhor tempo neste aparelho', 'Best on this device'],
  studyNoBest: ['Ainda sem recorde', 'No record yet'],
  studyRound: ['Rodada {n}', 'Round {n}'],
  studyMiss: ['Erros', 'Misses'],
  studyDone: ['ESTUDO CONCLUÍDO', 'STUDY COMPLETE'],
  studySub: ['Itens: {n} · erros: {m} · rodadas: {r}', '{n} items · {m} misses · done in round {r}'],
  studyPerfect: ['Nenhum erro!', 'No misses at all!'],
  newBest: ['NOVO RECORDE', 'NEW BEST'],
  toTitle: ['Início', 'Home'],
  // 오류
  errFast: ['Rápido demais para ser salvo no ranking', 'That record was too fast to be saved'],
  errRound: ['Esta rodada expirou. Comece outra em Jogar de novo', 'This round expired — start a new one with Play again'],
  errNick: ['Esse apelido não é permitido', 'That nickname isn’t allowed'],
  errMany: ['Muitos envios seguidos. Tente de novo daqui a pouco', 'Too many submissions — try again shortly'],
  errTaken: ['Esse apelido é de outra pessoa', 'That nickname belongs to someone else'],
} as const;

export type TKey = keyof typeof D;
export const t = (k: TKey, vars: Record<string, string | number> = {}) =>
  D[k][ui === 'pt' ? 0 : 1].replace(/\{(\w+)\}/g, (_, v) => String(vars[v] ?? ''));
