import {useEffect, useMemo, useRef, useState} from 'react';
import {BoneStage} from './BoneStage';
import {SoundToggle} from './SoundToggle';
import {ORGAOS, RAMOS, TODOS, chave, chaves, origens, vaso, type ModelRef, type Orgao} from '../data/vasos';
import {t} from '../lib/i18n';
import {sfxBad, sfxFinish, sfxKey, sfxPass, sfxWord} from '../lib/sound';
import {formatTime} from '../lib/study';

// Pergunta aberta: root = de onde se parte, want = respostas possíveis, any = basta uma delas (origem dupla)
type Ask = {root: string | null; organ: Orgao | null; want: string[]; any: boolean};
type Step = {kind: 'ask'; ask: Ask} | {kind: 'choose'} | {kind: 'organ'} | {kind: 'end'};
type Trail = {queue: string[]; now: string | null; start: string | null};

export const Caminho: React.FC<{dir: 'down' | 'up'; vein: boolean; lang: string; onQuit: () => void}> = ({dir, vein, lang, onQuit}) => {
  const name = (id: string) => vaso(id)[lang === 'en' ? 'en' : 'pt'];
  const organName = (o: Orgao) => o[lang === 'en' ? 'en' : 'pt'];
  const roots = vein ? ['v_ivc', 'v_portal'] : ['aorta'];
  const askDown = (id: string): Ask => ({root: id, organ: null, want: RAMOS[id], any: false});
  const [step, setStep] = useState<Step>(() => (dir === 'up' ? {kind: 'organ'} : vein ? {kind: 'choose'} : {kind: 'ask', ask: askDown('aorta')}));
  const [found, setFound] = useState<Set<string>>(() => new Set(dir === 'down' ? roots : []));
  const [helped, setHelped] = useState<Set<string>>(new Set());
  const [traced, setTraced] = useState<Set<string>>(new Set());
  const [trail, setTrail] = useState<Trail>({queue: [], now: null, start: null});
  const [organs, setOrgans] = useState<string[]>([]);
  const [last, setLast] = useState<string>('aorta');
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState<{text: string; bad: boolean}>({text: '', bad: false});
  const [hints, setHints] = useState<Record<string, number>>({});
  const [focus, setFocus] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const [n, setN] = useState({ok: 0, wrong: 0, hints: 0});
  const [bursts, setBursts] = useState<number[]>([]);
  const [now, setNow] = useState(0);
  const t0 = useRef(performance.now());
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.classList.add('in-game');
    return () => document.documentElement.classList.remove('in-game');
  }, []);
  useEffect(() => {
    if (step.kind === 'end') return;
    const i = setInterval(() => setNow(performance.now() - t0.current), 200);
    return () => clearInterval(i);
  }, [step.kind]);
  useEffect(() => {
    if (step.kind === 'ask') input.current?.focus();
  }, [step]);

  const ask = step.kind === 'ask' ? step.ask : null;
  const isOpen = (id: string) => !found.has(id) || (dir === 'up' && !!ask?.any);
  // Órgão: as já citadas em outro órgão voltam a ser perguntadas, por isso a lista do órgão tem controle próprio
  const [here, setHere] = useState<Set<string>>(new Set());
  const answered = (id: string) => (ask?.organ ? here.has(id) : !isOpen(id));
  const left = ask ? (ask.any ? ask.want : ask.want.filter((x) => !answered(x))) : [];
  const target = focus && left.includes(focus) ? focus : left[0];

  // Vasos já conhecidos que ainda têm ramos por dizer
  const open = (set: Set<string>) => [...set].filter((id) => RAMOS[id]?.some((x) => !set.has(x)));
  const say = (text: string, isBad = false) => setMsg({text, bad: isBad});
  const go = (s: Step) => {
    setStep(s);
    setFocus(null);
    setValue('');
  };

  // Do órgão ao tronco: segue o próximo vaso da fila até o fim ou até um caminho já percorrido
  const climb = (tr: Trail, done: Set<string>) => {
    let {queue, now: cur, start} = tr;
    const text: string[] = [];
    for (;;) {
      if (!cur) {
        if (!queue.length) break;
        [cur, ...queue] = queue;
        start = cur;
      }
      const up = origens(cur);
      if (!up.length || done.has(cur)) {
        if (start !== cur || !up.length || done.has(cur)) text.push(t(up.length ? 'joined' : cur === 'v_portal' ? 'gonePorta' : vein ? 'goneCava' : 'goneAorta', {n: name(start!)}));
        done = new Set([...done, start!]);
        cur = null;
        continue;
      }
      setTraced(done);
      setTrail({queue, now: cur, start});
      if (text.length) say(text.join('. '));
      go({kind: 'ask', ask: {root: cur, organ: null, want: up, any: true}});
      return;
    }
    setTraced(done);
    setTrail({queue: [], now: null, start: null});
    say(text.join('. '));
    sfxFinish();
    go({kind: 'organ'});
  };

  const accept = (id: string, help: boolean) => {
    if (!ask) return;
    const next = new Set([...found, id]);
    setFound(next);
    setValue('');
    setFocus(null);
    if (help) setHelped((h) => new Set([...h, id]));
    else {
      setN((x) => ({...x, ok: x.ok + 1}));
      setBursts((b) => [...b.slice(-3), performance.now()]);
      sfxWord(0);
    }
    say(name(id));
    if (ask.organ) {
      const h = new Set([...here, id]);
      setHere(h);
      if (ask.want.every((x) => h.has(x))) setTimeout(() => climb({queue: ask.want, now: null, start: null}, traced), 600);
      return;
    }
    if (ask.any) {
      // o vaso de onde viemos passa a fazer parte do caminho percorrido
      const done = new Set([...traced, ...(trail.now && trail.now !== trail.start ? [trail.now] : [])]);
      setTimeout(() => climb({...trail, now: id}, done), 600);
      return;
    }
    if (ask.want.every((x) => next.has(x))) {
      setLast(ask.root!);
      setTimeout(() => {
        const more = open(next);
        if (more.length) go({kind: 'choose'});
        else {
          sfxFinish();
          go({kind: 'end'});
        }
      }, 600);
    }
  };

  const wrong = (text: string) => {
    setN((x) => ({...x, wrong: x.wrong + 1}));
    setBad(true);
    setTimeout(() => setBad(false), 380);
    sfxBad();
    say(text, true);
  };

  const submit = (raw: string, auto = false) => {
    if (!ask) return;
    const k = chave(raw);
    if (!k) return;
    const hit = left.find((id) => chaves(id).includes(k));
    if (hit) return accept(hit, (hints[hit] ?? 0) > 0);
    if (auto) return;
    const prev = ask.want.find((id) => !left.includes(id) && chaves(id).includes(k));
    if (prev) return say(t('already', {n: name(prev)}), true);
    if (left.some((id) => chaves(id).some((x) => x.startsWith(k) || k.split(' ').every((w) => x.split(' ').includes(w))))) return say(t('almost'), true);
    const other = TODOS.find((b) => b.id.startsWith('v_') === vein && chaves(b.id).includes(k));
    if (!other) return wrong(t('unknown'));
    const up = origens(other.id);
    wrong(up.length && !ask.any && !ask.organ ? t(vein ? 'notHereV' : 'notHereA', {n: name(other.id), p: up.map(name).join(lang === 'en' ? ' or ' : ' ou ')}) : t('notHereRoot', {n: name(other.id)}));
  };

  const type = (v: string) => {
    if (v.length > value.length) sfxKey(0);
    setValue(v);
    // Nome completo digitado: aceita sem precisar de Enter
    const k = chave(v);
    const full = k.length > 3 && left.some((id) => chaves(id).includes(k)) && !left.some((id) => chaves(id).some((x) => x !== k && x.startsWith(k)));
    if (full) submit(v, true);
  };
  const hint = () => {
    if (!target) return;
    setHints((h) => ({...h, [target]: (h[target] ?? 0) + 1}));
    setN((x) => ({...x, hints: x.hints + 1}));
    setFocus(target);
    input.current?.focus();
  };
  const reveal = () => {
    if (!target) return;
    sfxPass();
    accept(target, true);
    input.current?.focus();
  };
  const mask = (id: string) => {
    const k = hints[id] ?? 0;
    return name(id)
      .split(' ')
      .map((w) => (w.length < 3 ? w : w.slice(0, k * 2 - 1 > 0 ? k * 2 - 1 : 0) + '_'.repeat(Math.max(0, w.length - Math.max(0, k * 2 - 1)))))
      .join(' ');
  };

  const pickOrgan = (o: Orgao) => {
    setOrgans((x) => [...new Set([...x, o.id])]);
    setHere(new Set());
    say('');
    go({kind: 'ask', ask: {root: null, organ: o, want: vein ? o.vei : o.art, any: false}});
  };
  const follow = (id: string) => {
    say('');
    setLast(id);
    go({kind: 'ask', ask: askDown(id)});
  };

  const curOrgan = ask?.organ ?? (organs.length ? ORGAOS.find((o) => o.id === organs[organs.length - 1])! : null);
  const model: ModelRef = useMemo(() => {
    const far = {near: [], organs: [] as string[]};
    if (ask?.organ) return {...far, hl: left, done: [...here], root: [], organs: ask.organ.show, focus: focus ?? undefined};
    if (ask?.any) return {...far, hl: [ask.root!], root: [], done: [...traced, ...(trail.start && trail.start !== ask.root ? [trail.start] : [])], organs: curOrgan?.show ?? [], near: focus ? [] : []};
    if (ask) return {...far, hl: left, root: [ask.root!], done: ask.want.filter((x) => found.has(x)), focus: focus ?? undefined};
    if (step.kind === 'organ') return {...far, hl: vein ? ['v_ivc', 'v_portal'] : ['aorta'], done: [...traced], root: [], organs: curOrgan?.show ?? ['o_liver', 'o_stomach', 'o_kidneys']};
    return {...far, hl: open(found), done: [...found], root: []};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, found, here, focus, traced, trail]);

  // De onde viemos: aorta › tronco celíaco › …
  const crumbs = (id: string): string[] => {
    const up = origens(id)[0];
    return up ? [...crumbs(up), id] : [id];
  };
  const opts = step.kind === 'choose' ? open(found) : [];
  const first = opts.filter((id) => RAMOS[last]?.includes(id));
  const rest = opts.filter((id) => !first.includes(id));
  const total = n.ok + helped.size;

  return (
    <div className="game path">
      <div className="hud">
        <button className="ghost-btn" onClick={onQuit}>
          {t('quit')}
        </button>
        <div className="hud-stats">
          <span className="stopwatch">
            <b>{formatTime(now)}</b>
          </span>
          <span>
            <b>{total}</b> {vein ? t('veins').toLowerCase() : t('arteries').toLowerCase()}
          </span>
          <span className="study-miss">
            {t('studyMiss')} <b>{n.wrong}</b>
          </span>
        </div>
        <div className="hud-right">
          <SoundToggle />
        </div>
      </div>
      <div className="path-body">
        <div className="stage">
          <BoneStage items={[{key: 'path', model, slot: 'cur'}]} bad={bad} bursts={bursts} />
        </div>
        <aside className={bad ? 'shake' : ''}>
          {ask ? (
            <>
              {ask.root && !ask.any ? <div className="crumbs">{crumbs(ask.root).slice(0, -1).map(name).join(' › ')}</div> : null}
              {ask.any && curOrgan ? <div className="crumbs">{organName(curOrgan)}{trail.start !== ask.root ? ` › ${name(trail.start!)} › …` : ''}</div> : null}
              <h2>{ask.organ ? organName(ask.organ) : name(ask.root!)}</h2>
              <p className="path-ask">{t(ask.organ ? (vein ? 'askOrganV' : 'askOrganA') : ask.any ? (vein ? 'askUpV' : 'askUpA') : vein ? 'askDownV' : 'askDownA')}</p>
              <ol className={`slots ${ask.want.length > 7 ? 'many' : ''}`}>
                {(ask.any ? [target] : ask.want).map((id) => {
                  const done = !ask.any && answered(id);
                  return (
                    <li key={id}>
                      <button className={`${done ? (helped.has(id) ? 'helped' : 'done') : ''} ${!done && focus === id ? 'focus' : ''}`} disabled={done || ask.any} onClick={() => (setFocus(focus === id ? null : id), input.current?.focus())}>
                        {done ? name(id) : hints[id] ? mask(id) : '?'}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(value);
                }}
              >
                <input ref={input} id="path-answer" className="nick-input" value={value} placeholder={t('typeName')} aria-label={t('typeName')} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="done" onChange={(e) => type(e.target.value)}
                  onKeyDown={(e) => {
                    // Não depende do envio do formulário, que alguns quadros bloqueiam
                    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                    e.preventDefault();
                    submit(value);
                  }}
                />
              </form>
              <div className="path-btns">
                <button className="ghost-btn" onClick={hint}>
                  {t('hint')}
                </button>
                <button className="ghost-btn" onClick={reveal}>
                  {t('reveal')}
                </button>
              </div>
            </>
          ) : null}
          {step.kind === 'choose' ? (
            <>
              <h2>{t(found.size > roots.length ? 'choose' : 'startAt')}</h2>
              <div className="opts">
                {(first.length ? first : rest).map((id) => (
                  <button key={id} onClick={() => follow(id)}>
                    {name(id)}
                    <small>{RAMOS[id].length}</small>
                  </button>
                ))}
              </div>
              {first.length && rest.length ? (
                <>
                  <p className="path-ask">{t('others')}</p>
                  <div className="opts">
                    {rest.map((id) => (
                      <button key={id} onClick={() => follow(id)}>
                        {name(id)}
                        <small>{RAMOS[id].length}</small>
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </>
          ) : null}
          {step.kind === 'organ' ? (
            <>
              <h2>{t('pickOrgan')}</h2>
              <div className="opts">
                {ORGAOS.map((o) => (
                  <button key={o.id} className={organs.includes(o.id) ? 'done' : ''} onClick={() => pickOrgan(o)}>
                    {organName(o)}
                    <small>{organs.includes(o.id) ? '✓' : (vein ? o.vei : o.art).length}</small>
                  </button>
                ))}
              </div>
              <button
                className="start"
                onClick={() => {
                  const pool = ORGAOS.filter((o) => !organs.includes(o.id));
                  const from = pool.length ? pool : ORGAOS;
                  pickOrgan(from[Math.floor(Math.random() * from.length)]);
                }}
              >
                {t('randomOrgan')}
              </button>
            </>
          ) : null}
          {step.kind === 'end' ? (
            <>
              <h2>{t('pathDone')}</h2>
              <dl className="sum">
                <dt>{t('named')}</dt>
                <dd>
                  {n.ok}/{total}
                </dd>
                <dt>{t('studyMiss')}</dt>
                <dd>{n.wrong}</dd>
                <dt>{t('hints')}</dt>
                <dd>{n.hints}</dd>
                <dt>{t('time')}</dt>
                <dd>{formatTime(now)}</dd>
              </dl>
              <button className="start" onClick={onQuit}>
                {t('toTitle')}
              </button>
            </>
          ) : null}
          <p className={`path-msg ${msg.bad ? 'bad' : ''}`} role="status">
            {msg.text}
          </p>
          {step.kind !== 'end' && step.kind !== 'ask' && total > 0 ? (
            <button className="link-btn" onClick={() => go({kind: 'end'})}>
              {t('finish')}
            </button>
          ) : null}
        </aside>
      </div>
    </div>
  );
};
