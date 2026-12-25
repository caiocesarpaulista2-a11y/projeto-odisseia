import type {Category} from '../lib/modes';

// Conteúdo do jogo. Frases escritas para estudo: revisar com alguém da área antes de publicar.
export type Part = 'celiac' | 'sma' | 'ima' | 'aorta' | 'renal' | 'iliac' | 'pelvic' | 'v_portal' | 'v_mes' | 'v_hepatic' | 'v_cava' | 'v_iliac' | 'v_pelvic';
// hl: em destaque · near: vizinhos mais visíveis · organs: órgãos translúcidos · back: vista posterior
// Nos modos de caminho: root = vaso atual, done = já respondidos, focus = o que a pessoa escolheu na lista
export type ModelRef = {hl: string[]; near: string[]; organs: string[]; back?: boolean; root?: string[]; done?: string[]; focus?: string; drawn?: boolean};
export type Bone = {id: string; pt: string; en: string; part: Part; model: ModelRef; sentence: {pt: string; en: string}};

// Trajetos desenhados para este projeto (não existem no modelo original). A tela avisa
const DRAWN = new Set(('left_gastric left_hepatic cystic right_gastric short_gastric dorsal_pancreatic great_pancreatic ileal superior_suprarenal middle_suprarenal lateral_sacral umbilical superior_vesical inferior_vesical middle_rectal inferior_rectal uterine ovarian ' +
  'v_portal v_portal_right v_portal_left v_hepatic_right v_hepatic_middle v_hepatic_left v_left_gastric_v v_right_gastric_v v_cystic_v v_short_gastric_v v_pancreatic_v v_pancreaticoduodenal_v v_jejunal_v v_appendicular_v v_left_colic_v v_superior_rectal_v v_left_suprarenal_v v_right_suprarenal_v v_inferior_phrenic_v v_obturator_v v_vesical_v v_middle_rectal_v v_inferior_rectal_v v_uterine_v v_median_sacral_v').split(' '));

type Row = [id: string, pt: string, en: string, ptS: string, enS: string, near?: string[], organs?: string[], back?: boolean];
const make = (part: Part, organs: string[], near: string[], rows: Row[]): Bone[] =>
  rows.map(([id, pt, en, ptS, enS, n, o, back]) => ({id, pt, en, part, sentence: {pt: ptS, en: enS}, model: {hl: [id], near: [...new Set([...near, ...(n ?? [])])].filter((x) => x !== id), organs: o ?? organs, back, drawn: DRAWN.has(id)}}));

export const ARTERIAS: Bone[] = [
  ...make('celiac', ['o_liver', 'o_stomach', 'o_spleen'], ['aorta', 'celiac'], [
    ['celiac', 'Tronco celíaco', 'Celiac trunk', 'O tronco celíaco nasce da face anterior da aorta, em geral no nível de T12 a L1.', 'The celiac trunk arises from the anterior aorta, usually at the T12 to L1 level.', ['common_hepatic', 'splenic', 'left_gastric']],
    ['left_gastric', 'Artéria gástrica esquerda', 'Left gastric artery', 'A artéria gástrica esquerda é o menor ramo do tronco celíaco e irriga a curvatura menor do estômago.', 'The left gastric artery is the smallest branch of the celiac trunk and supplies the lesser curvature of the stomach.', ['common_hepatic', 'splenic'], ['o_stomach']],
    ['common_hepatic', 'Artéria hepática comum', 'Common hepatic artery', 'A artéria hepática comum se divide em hepática própria e gastroduodenal.', 'The common hepatic artery divides into the proper hepatic and gastroduodenal arteries.', ['proper_hepatic', 'gastroduodenal', 'splenic'], ['o_liver']],
    ['proper_hepatic', 'Artéria hepática própria', 'Proper hepatic artery', 'A artéria hepática própria corre no ligamento hepatoduodenal, à frente da veia porta.', 'The proper hepatic artery runs in the hepatoduodenal ligament, anterior to the portal vein.', ['common_hepatic', 'gastroduodenal', 'right_hepatic'], ['o_liver']],
    ['right_hepatic', 'Artéria hepática direita', 'Right hepatic artery', 'Em algumas pessoas, a artéria hepática direita nasce da mesentérica superior.', 'In some people, the right hepatic artery arises from the superior mesenteric artery.', ['common_hepatic', 'proper_hepatic', 'gastroduodenal'], ['o_liver', 'o_gallbladder']],
    ['left_hepatic', 'Artéria hepática esquerda', 'Left hepatic artery', 'A artéria hepática esquerda pode nascer da gástrica esquerda, uma variação importante na cirurgia.', 'The left hepatic artery may arise from the left gastric, a variant that matters in surgery.', ['common_hepatic', 'proper_hepatic', 'right_hepatic'], ['o_liver']],
    ['cystic', 'Artéria cística', 'Cystic artery', 'A artéria cística costuma nascer da hepática direita, no triângulo de Calot.', 'The cystic artery usually arises from the right hepatic, within the triangle of Calot.', ['proper_hepatic', 'right_hepatic'], ['o_gallbladder', 'o_liver']],
    ['right_gastric', 'Artéria gástrica direita', 'Right gastric artery', 'A artéria gástrica direita percorre a curvatura menor e se une à gástrica esquerda.', 'The right gastric artery runs along the lesser curvature and joins the left gastric.', ['common_hepatic', 'proper_hepatic', 'left_gastric'], ['o_stomach']],
    ['gastroduodenal', 'Artéria gastroduodenal', 'Gastroduodenal artery', 'Uma úlcera na parede posterior do duodeno pode erodir a artéria gastroduodenal e sangrar.', 'An ulcer in the posterior duodenal wall can erode the gastroduodenal artery and bleed.', ['common_hepatic', 'proper_hepatic'], ['o_duodenum', 'o_pancreas']],
    ['splenic', 'Artéria esplênica', 'Splenic artery', 'A artéria esplênica é tortuosa e segue a borda superior do pâncreas até o baço.', 'The splenic artery is tortuous and follows the upper border of the pancreas to the spleen.', ['common_hepatic', 'left_gastric'], ['o_spleen', 'o_pancreas']],
    ['right_gastroomental', 'Artéria gastromental direita', 'Right gastro-omental artery', 'A artéria gastromental direita é ramo da gastroduodenal e percorre a curvatura maior do estômago.', 'The right gastro-omental artery branches from the gastroduodenal and runs along the greater curvature of the stomach.', ['common_hepatic', 'gastroduodenal', 'left_gastroomental', 'splenic'], ['o_stomach']],
    ['left_gastroomental', 'Artéria gastromental esquerda', 'Left gastro-omental artery', 'A artéria gastromental esquerda é ramo da esplênica e se une à direita na curvatura maior.', 'The left gastro-omental artery branches from the splenic and joins the right one along the greater curvature.', ['splenic', 'right_gastroomental', 'gastroduodenal'], ['o_stomach', 'o_spleen']],
    ['short_gastric', 'Artérias gástricas curtas', 'Short gastric arteries', 'As artérias gástricas curtas saem perto do hilo do baço e irrigam o fundo do estômago.', 'The short gastric arteries leave near the splenic hilum and supply the gastric fundus.', ['splenic', 'left_gastroomental'], ['o_stomach', 'o_spleen']],
    ['dorsal_pancreatic', 'Artéria pancreática dorsal', 'Dorsal pancreatic artery', 'A artéria pancreática dorsal costuma nascer do início da esplênica e desce atrás do pâncreas.', 'The dorsal pancreatic artery usually arises from the proximal splenic and descends behind the pancreas.', ['splenic', 'great_pancreatic', 'common_hepatic'], ['o_pancreas']],
    ['great_pancreatic', 'Artéria pancreática magna', 'Great pancreatic artery', 'A artéria pancreática magna é o maior ramo da esplênica para o corpo e a cauda do pâncreas.', 'The great pancreatic artery is the largest splenic branch to the body and tail of the pancreas.', ['splenic', 'dorsal_pancreatic', 'common_hepatic'], ['o_pancreas']],
  ]),
  ...make('sma', ['o_colon'], ['aorta', 'sma'], [
    ['sma', 'Artéria mesentérica superior', 'Superior mesenteric artery', 'A mesentérica superior irriga do duodeno distal até perto da flexura esquerda do cólon.', 'The superior mesenteric artery supplies from the distal duodenum to near the left colic flexure.', ['celiac', 'ileocolic', 'right_colic', 'middle_colic']],
    ['pancreaticoduodenal', 'Arcada pancreaticoduodenal', 'Pancreaticoduodenal arcade', 'A arcada pancreaticoduodenal une os territórios do tronco celíaco e da mesentérica superior.', 'The pancreaticoduodenal arcade connects the celiac and superior mesenteric territories.', ['gastroduodenal', 'common_hepatic', 'celiac'], ['o_duodenum', 'o_pancreas']],
    ['jejunal', 'Artérias jejunais', 'Jejunal arteries', 'As artérias jejunais saem do lado esquerdo da mesentérica superior e formam arcadas.', 'The jejunal arteries leave the left side of the superior mesenteric artery and form arcades.', ['ileal'], ['o_jejunum']],
    ['ileal', 'Artérias ileais', 'Ileal arteries', 'As artérias ileais formam mais arcadas e têm vasos retos mais curtos que as jejunais.', 'The ileal arteries form more arcades and have shorter vasa recta than the jejunal ones.', ['jejunal', 'ileocolic'], ['o_jejunum']],
    ['middle_colic', 'Artéria cólica média', 'Middle colic artery', 'A artéria cólica média entra no mesocolo transverso e irriga o cólon transverso.', 'The middle colic artery enters the transverse mesocolon and supplies the transverse colon.', ['right_colic']],
    ['right_colic', 'Artéria cólica direita', 'Right colic artery', 'A artéria cólica direita irriga o cólon ascendente e varia bastante entre as pessoas.', 'The right colic artery supplies the ascending colon and varies considerably between people.', ['middle_colic', 'ileocolic']],
    ['ileocolic', 'Artéria ileocólica', 'Ileocolic artery', 'A artéria ileocólica irriga o íleo terminal, o ceco e o apêndice.', 'The ileocolic artery supplies the terminal ileum, cecum and appendix.', ['right_colic', 'appendicular']],
    ['appendicular', 'Artéria apendicular', 'Appendicular artery', 'A artéria apendicular é ramo da ileocólica e corre no mesoapêndice.', 'The appendicular artery is a branch of the ileocolic and runs in the mesoappendix.', ['ileocolic'], ['o_colon', 'o_appendix']],
    ['marginal', 'Artéria marginal do cólon', 'Marginal artery of the colon', 'A artéria marginal acompanha o cólon e liga os ramos das duas mesentéricas.', 'The marginal artery runs along the colon and links the branches of both mesenteric arteries.', ['ima', 'left_colic', 'right_colic', 'ileocolic', 'middle_colic']],
  ]),
  ...make('ima', ['o_colon'], ['aorta', 'ima'], [
    ['ima', 'Artéria mesentérica inferior', 'Inferior mesenteric artery', 'A mesentérica inferior nasce da aorta no nível de L3 e irriga o cólon esquerdo.', 'The inferior mesenteric artery arises from the aorta at L3 and supplies the left colon.', ['sma', 'left_colic', 'sigmoid', 'superior_rectal', 'common_iliac']],
    ['left_colic', 'Artéria cólica esquerda', 'Left colic artery', 'A artéria cólica esquerda se divide em ramos ascendente e descendente.', 'The left colic artery divides into ascending and descending branches.', ['sigmoid']],
    ['left_colic_asc', 'Ramo ascendente da artéria cólica esquerda', 'Ascending branch of left colic artery', 'O ramo ascendente segue para a flexura esquerda do cólon, uma área vulnerável à isquemia.', 'The ascending branch heads to the left colic flexure, an area vulnerable to ischemia.', ['left_colic', 'sigmoid']],
    ['left_colic_desc', 'Ramo descendente da artéria cólica esquerda', 'Descending branch of left colic artery', 'O ramo descendente irriga o cólon descendente e se une às artérias sigmóideas.', 'The descending branch supplies the descending colon and joins the sigmoid arteries.', ['left_colic', 'sigmoid']],
    ['sigmoid', 'Artérias sigmóideas', 'Sigmoid arteries', 'As artérias sigmóideas costumam ser de duas a quatro e irrigam o cólon sigmoide.', 'There are usually two to four sigmoid arteries, and they supply the sigmoid colon.', ['left_colic', 'superior_rectal', 'common_iliac']],
    ['superior_rectal', 'Artéria retal superior', 'Superior rectal artery', 'A artéria retal superior é a continuação da mesentérica inferior e desce pelo mesorreto.', 'The superior rectal artery is the continuation of the inferior mesenteric and descends in the mesorectum.', ['sigmoid', 'common_iliac'], ['o_colon', 'b_sacrum']],
  ]),
  ...make('aorta', [], ['aorta', 'common_iliac'], [
    ['aorta', 'Aorta abdominal', 'Abdominal aorta', 'A aorta abdominal é considerada aneurismática a partir de três centímetros de diâmetro.', 'The abdominal aorta is considered aneurysmal at three centimeters or more in diameter.', ['celiac', 'sma', 'ima', 'right_renal', 'left_renal']],
    ['inferior_phrenic', 'Artéria frênica inferior', 'Inferior phrenic artery', 'A artéria frênica inferior irriga o diafragma e dá ramos para a suprarrenal.', 'The inferior phrenic artery supplies the diaphragm and gives branches to the adrenal gland.', ['celiac', 'sma'], ['o_adrenals', 'o_liver']],
    ['subcostal', 'Artéria subcostal', 'Subcostal artery', 'A artéria subcostal corre abaixo da décima segunda costela e nasce da aorta torácica.', 'The subcostal artery runs below the twelfth rib and arises from the thoracic aorta.', ['lumbar']],
    ['lumbar', 'Artérias lombares', 'Lumbar arteries', 'As artérias lombares podem manter um vazamento tipo dois após o reparo endovascular da aorta.', 'The lumbar arteries can sustain a type two endoleak after endovascular aortic repair.', ['subcostal']],
    ['median_sacral', 'Artéria sacral mediana', 'Median sacral artery', 'A artéria sacral mediana nasce perto da bifurcação da aorta e desce à frente do sacro.', 'The median sacral artery arises near the aortic bifurcation and descends in front of the sacrum.', ['internal_iliac', 'external_iliac']],
  ]),
  ...make('renal', ['o_kidneys'], ['aorta', 'right_renal', 'left_renal'], [
    ['right_renal', 'Artéria renal direita', 'Right renal artery', 'A artéria renal direita passa atrás da veia cava inferior.', 'The right renal artery passes behind the inferior vena cava.', ['sma', 'renal_anterior', 'renal_posterior']],
    ['left_renal', 'Artéria renal esquerda', 'Left renal artery', 'A artéria renal esquerda é mais curta que a direita e fica atrás da veia renal esquerda.', 'The left renal artery is shorter than the right and lies behind the left renal vein.', ['sma', 'renal_anterior', 'renal_posterior']],
    ['renal_anterior', 'Ramo anterior da artéria renal', 'Anterior branch of renal artery', 'O ramo anterior da artéria renal origina a maioria das artérias segmentares do rim.', 'The anterior branch of the renal artery gives rise to most segmental arteries of the kidney.', ['renal_posterior', 'arcuate']],
    ['renal_posterior', 'Ramo posterior da artéria renal', 'Posterior branch of renal artery', 'O ramo posterior da artéria renal passa atrás da pelve renal.', 'The posterior branch of the renal artery passes behind the renal pelvis.', ['renal_anterior', 'arcuate']],
    ['inferior_suprarenal', 'Artéria suprarrenal inferior', 'Inferior suprarenal artery', 'A artéria suprarrenal inferior nasce da artéria renal.', 'The inferior suprarenal artery arises from the renal artery.', ['inferior_phrenic'], ['o_kidneys', 'o_adrenals']],
    ['superior_suprarenal', 'Artérias suprarrenais superiores', 'Superior suprarenal arteries', 'As artérias suprarrenais superiores são ramos da frênica inferior.', 'The superior suprarenal arteries are branches of the inferior phrenic.', ['inferior_phrenic', 'middle_suprarenal', 'inferior_suprarenal'], ['o_adrenals', 'o_kidneys']],
    ['middle_suprarenal', 'Artéria suprarrenal média', 'Middle suprarenal artery', 'A artéria suprarrenal média nasce direto da aorta.', 'The middle suprarenal artery arises directly from the aorta.', ['superior_suprarenal', 'inferior_suprarenal', 'sma'], ['o_adrenals', 'o_kidneys']],
    ['testicular', 'Artéria testicular', 'Testicular artery', 'As artérias testiculares nascem da aorta, abaixo das artérias renais.', 'The testicular arteries arise from the aorta, below the renal arteries.', ['common_iliac', 'external_iliac', 'ima']],
    ['ovarian', 'Artéria ovárica', 'Ovarian artery', 'A artéria ovárica nasce da aorta e chega ao ovário pelo ligamento suspensor.', 'The ovarian artery arises from the aorta and reaches the ovary through the suspensory ligament.', ['common_iliac', 'external_iliac', 'uterine'], ['o_uterus', 'o_ovaries']],
  ]),
  ...make('iliac', [], ['aorta', 'common_iliac', 'external_iliac', 'internal_iliac'], [
    ['common_iliac', 'Artéria ilíaca comum', 'Common iliac artery', 'A aorta se divide nas ilíacas comuns no nível de L4.', 'The aorta divides into the common iliac arteries at the L4 level.', ['ima']],
    ['external_iliac', 'Artéria ilíaca externa', 'External iliac artery', 'A ilíaca externa passa a se chamar femoral ao cruzar o ligamento inguinal.', 'The external iliac becomes the femoral artery as it crosses the inguinal ligament.', ['femoral', 'inferior_epigastric']],
    ['internal_iliac', 'Artéria ilíaca interna', 'Internal iliac artery', 'A artéria ilíaca interna irriga as vísceras da pelve, o períneo e a região glútea.', 'The internal iliac artery supplies the pelvic viscera, the perineum and the gluteal region.', ['iliac_anterior', 'iliac_posterior', 'superior_gluteal', 'inferior_gluteal']],
    ['iliac_anterior', 'Divisão anterior da artéria ilíaca interna', 'Anterior division of internal iliac artery', 'A divisão anterior dá os ramos viscerais da pelve e a artéria obturatória.', 'The anterior division gives the visceral branches of the pelvis and the obturator artery.', ['iliac_posterior', 'obturator', 'inferior_gluteal', 'internal_pudendal']],
    ['iliac_posterior', 'Divisão posterior da artéria ilíaca interna', 'Posterior division of internal iliac artery', 'A divisão posterior origina as artérias iliolombar, sacral lateral e glútea superior.', 'The posterior division gives rise to the iliolumbar, lateral sacral and superior gluteal arteries.', ['iliac_anterior', 'superior_gluteal', 'iliolumbar']],
  ]),
  ...make('pelvic', [], ['common_iliac', 'external_iliac', 'internal_iliac', 'iliac_anterior', 'iliac_posterior'], [
    ['iliolumbar', 'Artéria iliolombar', 'Iliolumbar artery', 'A artéria iliolombar sobe em direção à fossa ilíaca e irriga os músculos ilíaco e psoas.', 'The iliolumbar artery ascends toward the iliac fossa and supplies the iliacus and psoas muscles.'],
    ['lateral_sacral', 'Artérias sacrais laterais', 'Lateral sacral arteries', 'As artérias sacrais laterais dão ramos que entram nos forames sacrais anteriores.', 'The lateral sacral arteries give branches that enter the anterior sacral foramina.', ['median_sacral', 'superior_gluteal']],
    ['superior_gluteal', 'Artéria glútea superior', 'Superior gluteal artery', 'A artéria glútea superior sai da pelve acima do músculo piriforme.', 'The superior gluteal artery leaves the pelvis above the piriformis muscle.', ['inferior_gluteal'], [], true],
    ['inferior_gluteal', 'Artéria glútea inferior', 'Inferior gluteal artery', 'A artéria glútea inferior sai da pelve abaixo do músculo piriforme.', 'The inferior gluteal artery leaves the pelvis below the piriformis muscle.', ['superior_gluteal', 'internal_pudendal'], [], true],
    ['internal_pudendal', 'Artéria pudenda interna', 'Internal pudendal artery', 'A artéria pudenda interna contorna a espinha isquiática e segue para o períneo.', 'The internal pudendal artery winds around the ischial spine and heads to the perineum.', ['inferior_gluteal'], [], true],
    ['inferior_rectal', 'Artéria retal inferior', 'Inferior rectal artery', 'A artéria retal inferior é ramo da pudenda interna e irriga o canal anal.', 'The inferior rectal artery is a branch of the internal pudendal and supplies the anal canal.', ['internal_pudendal', 'middle_rectal'], ['o_rectum'], true],
    ['middle_rectal', 'Artéria retal média', 'Middle rectal artery', 'A artéria retal média pode faltar e varia bastante entre as pessoas.', 'The middle rectal artery may be absent and varies considerably between people.', ['internal_pudendal', 'superior_rectal', 'inferior_rectal'], ['o_rectum']],
    ['umbilical', 'Artéria umbilical', 'Umbilical artery', 'Depois do nascimento, a parte distal da artéria umbilical se fecha e vira um ligamento.', 'After birth, the distal part of the umbilical artery closes and becomes a ligament.', ['superior_vesical'], ['o_bladder']],
    ['superior_vesical', 'Artérias vesicais superiores', 'Superior vesical arteries', 'As artérias vesicais superiores nascem da artéria umbilical e irrigam o topo da bexiga.', 'The superior vesical arteries arise from the umbilical artery and supply the dome of the bladder.', ['umbilical', 'inferior_vesical'], ['o_bladder']],
    ['inferior_vesical', 'Artéria vesical inferior', 'Inferior vesical artery', 'A artéria vesical inferior irriga a base da bexiga, a próstata e as glândulas seminais.', 'The inferior vesical artery supplies the bladder base, prostate and seminal glands.', ['umbilical', 'superior_vesical'], ['o_bladder', 'o_prostate']],
    ['uterine', 'Artéria uterina', 'Uterine artery', 'A artéria uterina cruza por cima do ureter, perto do colo do útero.', 'The uterine artery crosses above the ureter, near the cervix.', ['ovarian'], ['o_uterus', 'o_ovaries']],
    ['obturator', 'Artéria obturatória', 'Obturator artery', 'A artéria obturatória sai da pelve pelo canal obturatório.', 'The obturator artery leaves the pelvis through the obturator canal.', ['internal_pudendal']],
    ['inferior_epigastric', 'Artéria epigástrica inferior', 'Inferior epigastric artery', 'A hérnia inguinal direta surge medial à artéria epigástrica inferior, e a indireta, lateral.', 'A direct inguinal hernia emerges medial to the inferior epigastric artery, and an indirect one, lateral.', ['femoral', 'aorta']],
  ]),
];

export const VEIAS: Bone[] = [
  ...make('v_portal', ['o_liver'], ['v_portal', 'v_splenic_v', 'v_smv'], [
    ['v_portal', 'Veia porta', 'Portal vein', 'A veia porta se forma atrás do colo do pâncreas, na união da esplênica com a mesentérica superior.', 'The portal vein forms behind the neck of the pancreas, where the splenic and superior mesenteric veins join.', ['v_portal_right', 'v_portal_left'], ['o_liver', 'o_pancreas']],
    ['v_portal_right', 'Ramo direito da veia porta', 'Right branch of portal vein', 'O ramo direito da veia porta se divide em ramos anterior e posterior.', 'The right branch of the portal vein divides into anterior and posterior branches.', ['v_portal_left']],
    ['v_portal_left', 'Ramo esquerdo da veia porta', 'Left branch of portal vein', 'O ramo esquerdo da veia porta segue até a fissura umbilical do fígado.', 'The left branch of the portal vein runs to the umbilical fissure of the liver.', ['v_portal_right']],
    ['v_splenic_v', 'Veia esplênica', 'Splenic vein', 'A veia esplênica corre atrás do pâncreas, e sua trombose pode causar varizes gástricas.', 'The splenic vein runs behind the pancreas, and its thrombosis can cause gastric varices.', ['v_imv'], ['o_spleen', 'o_pancreas']],
    ['v_left_gastric_v', 'Veia gástrica esquerda', 'Left gastric vein', 'Na hipertensão portal, a veia gástrica esquerda alimenta as varizes do esôfago.', 'In portal hypertension, the left gastric vein feeds esophageal varices.', ['v_right_gastric_v'], ['o_stomach']],
    ['v_right_gastric_v', 'Veia gástrica direita', 'Right gastric vein', 'A veia gástrica direita acompanha a curvatura menor e drena para a veia porta.', 'The right gastric vein follows the lesser curvature and drains into the portal vein.', ['v_left_gastric_v'], ['o_stomach']],
    ['v_cystic_v', 'Veia cística', 'Cystic vein', 'As veias císticas drenam a vesícula biliar para a veia porta ou direto para o fígado.', 'The cystic veins drain the gallbladder into the portal vein or directly into the liver.', ['v_portal_right'], ['o_gallbladder', 'o_liver']],
    ['v_short_gastric_v', 'Veias gástricas curtas', 'Short gastric veins', 'As veias gástricas curtas drenam o fundo do estômago para a veia esplênica.', 'The short gastric veins drain the gastric fundus into the splenic vein.', ['v_left_gastroomental_v'], ['o_stomach', 'o_spleen']],
    ['v_left_gastroomental_v', 'Veia gastromental esquerda', 'Left gastro-omental vein', 'A veia gastromental esquerda drena a curvatura maior para a veia esplênica.', 'The left gastro-omental vein drains the greater curvature into the splenic vein.', ['v_right_gastroomental_v'], ['o_stomach', 'o_spleen']],
    ['v_pancreatic_v', 'Veias pancreáticas', 'Pancreatic veins', 'As veias pancreáticas drenam o corpo e a cauda do pâncreas para a veia esplênica.', 'The pancreatic veins drain the body and tail of the pancreas into the splenic vein.', [], ['o_pancreas']],
  ]),
  ...make('v_mes', ['o_colon'], ['v_portal', 'v_splenic_v', 'v_smv'], [
    ['v_smv', 'Veia mesentérica superior', 'Superior mesenteric vein', 'A veia mesentérica superior normalmente fica à direita da artéria de mesmo nome.', 'The superior mesenteric vein normally lies to the right of the artery of the same name.', ['v_ileocolic_v', 'v_right_colic_v', 'v_middle_colic_v']],
    ['v_right_gastroomental_v', 'Veia gastromental direita', 'Right gastro-omental vein', 'A veia gastromental direita drena para a mesentérica superior.', 'The right gastro-omental vein drains into the superior mesenteric vein.', ['v_left_gastroomental_v'], ['o_stomach']],
    ['v_pancreaticoduodenal_v', 'Veias pancreaticoduodenais', 'Pancreaticoduodenal veins', 'As veias pancreaticoduodenais acompanham as arcadas arteriais na cabeça do pâncreas.', 'The pancreaticoduodenal veins accompany the arterial arcades in the head of the pancreas.', [], ['o_pancreas', 'o_duodenum']],
    ['v_jejunal_v', 'Veias jejunais e ileais', 'Jejunal and ileal veins', 'As veias jejunais e ileais drenam o intestino delgado para a mesentérica superior.', 'The jejunal and ileal veins drain the small bowel into the superior mesenteric vein.', [], ['o_jejunum']],
    ['v_middle_colic_v', 'Veia cólica média', 'Middle colic vein', 'A veia cólica média drena o cólon transverso.', 'The middle colic vein drains the transverse colon.', ['v_right_colic_v']],
    ['v_right_colic_v', 'Veia cólica direita', 'Right colic vein', 'A veia cólica direita drena o cólon ascendente.', 'The right colic vein drains the ascending colon.', ['v_middle_colic_v', 'v_ileocolic_v']],
    ['v_ileocolic_v', 'Veia ileocólica', 'Ileocolic vein', 'A veia ileocólica drena o íleo terminal, o ceco e o apêndice.', 'The ileocolic vein drains the terminal ileum, cecum and appendix.', ['v_right_colic_v', 'v_appendicular_v']],
    ['v_appendicular_v', 'Veia apendicular', 'Appendicular vein', 'A infecção do apêndice pode subir pela veia apendicular e causar pileflebite.', 'Appendix infection can ascend through the appendicular vein and cause pylephlebitis.', ['v_ileocolic_v'], ['o_ascending', 'o_appendix']],
    ['v_imv', 'Veia mesentérica inferior', 'Inferior mesenteric vein', 'A veia mesentérica inferior costuma drenar para a veia esplênica.', 'The inferior mesenteric vein usually drains into the splenic vein.', ['v_left_colic_v', 'v_sigmoid_v', 'v_superior_rectal_v']],
    ['v_left_colic_v', 'Veia cólica esquerda', 'Left colic vein', 'A veia cólica esquerda drena o cólon descendente para a mesentérica inferior.', 'The left colic vein drains the descending colon into the inferior mesenteric vein.', ['v_imv', 'v_sigmoid_v']],
    ['v_sigmoid_v', 'Veias sigmóideas', 'Sigmoid veins', 'As veias sigmóideas drenam o cólon sigmoide para a mesentérica inferior.', 'The sigmoid veins drain the sigmoid colon into the inferior mesenteric vein.', ['v_imv', 'v_left_colic_v']],
    ['v_superior_rectal_v', 'Veia retal superior', 'Superior rectal vein', 'A veia retal superior leva o sangue do reto ao sistema porta, por isso há metástases no fígado.', 'The superior rectal vein carries rectal blood to the portal system, hence metastases to the liver.', ['v_imv', 'v_sigmoid_v'], ['o_sigmoid', 'o_rectum']],
  ]),
  ...make('v_hepatic', ['o_liver'], ['v_ivc', 'v_hepatic_right', 'v_hepatic_middle', 'v_hepatic_left'], [
    ['v_hepatic_right', 'Veia hepática direita', 'Right hepatic vein', 'A veia hepática direita separa os setores anterior e posterior do lobo direito.', 'The right hepatic vein separates the anterior and posterior sectors of the right lobe.'],
    ['v_hepatic_middle', 'Veia hepática média', 'Middle hepatic vein', 'A veia hepática média corre no plano entre o fígado direito e o esquerdo.', 'The middle hepatic vein runs in the plane between the right and left liver.'],
    ['v_hepatic_left', 'Veia hepática esquerda', 'Left hepatic vein', 'A veia hepática esquerda costuma se unir à média antes de chegar à cava.', 'The left hepatic vein usually joins the middle one before reaching the vena cava.'],
  ]),
  ...make('v_cava', ['o_kidneys'], ['v_ivc', 'v_left_renal_v', 'v_right_renal_v'], [
    ['v_ivc', 'Veia cava inferior', 'Inferior vena cava', 'A veia cava inferior se forma no nível de L5, pela união das ilíacas comuns.', 'The inferior vena cava forms at L5, where the common iliac veins join.', ['v_common_iliac_v', 'v_hepatic_right', 'v_hepatic_middle', 'v_hepatic_left']],
    ['v_right_renal_v', 'Veia renal direita', 'Right renal vein', 'A veia renal direita é curta e drena direto para a cava.', 'The right renal vein is short and drains directly into the vena cava.'],
    ['v_left_renal_v', 'Veia renal esquerda', 'Left renal vein', 'A veia renal esquerda passa entre a aorta e a mesentérica superior, onde pode ser comprimida.', 'The left renal vein passes between the aorta and the superior mesenteric artery, where it can be compressed.', ['v_left_testicular_v', 'v_left_suprarenal_v']],
    ['v_right_suprarenal_v', 'Veia suprarrenal direita', 'Right suprarenal vein', 'A veia suprarrenal direita é curta e drena direto para a cava.', 'The right suprarenal vein is short and drains directly into the vena cava.', ['v_left_suprarenal_v'], ['o_kidneys', 'o_adrenals']],
    ['v_left_suprarenal_v', 'Veia suprarrenal esquerda', 'Left suprarenal vein', 'A veia suprarrenal esquerda drena para a veia renal esquerda.', 'The left suprarenal vein drains into the left renal vein.', ['v_right_suprarenal_v'], ['o_kidneys', 'o_adrenals']],
    ['v_right_testicular_v', 'Veia testicular direita', 'Right testicular vein', 'A veia testicular direita drena direto para a cava, em ângulo agudo.', 'The right testicular vein drains directly into the vena cava, at an acute angle.', ['v_left_testicular_v', 'v_common_iliac_v'], []],
    ['v_left_testicular_v', 'Veia testicular esquerda', 'Left testicular vein', 'A veia testicular esquerda drena para a renal esquerda, e por isso a varicocele é mais comum desse lado.', 'The left testicular vein drains into the left renal vein, so varicocele is more common on that side.', ['v_right_testicular_v', 'v_common_iliac_v'], []],
    ['v_inferior_phrenic_v', 'Veias frênicas inferiores', 'Inferior phrenic veins', 'As veias frênicas inferiores drenam o diafragma.', 'The inferior phrenic veins drain the diaphragm.', ['v_hepatic_right', 'v_hepatic_left'], ['o_liver']],
    ['v_lumbar_v', 'Veias lombares', 'Lumbar veins', 'As veias lombares ligam a cava ao sistema ázigo por meio das lombares ascendentes.', 'The lumbar veins connect the vena cava to the azygos system through the ascending lumbar veins.', ['v_common_iliac_v'], []],
  ]),
  ...make('v_iliac', [], ['v_ivc', 'v_common_iliac_v', 'v_external_iliac_v', 'v_internal_iliac_v'], [
    ['v_common_iliac_v', 'Veia ilíaca comum', 'Common iliac vein', 'A artéria ilíaca comum direita pode comprimir a veia ilíaca comum esquerda.', 'The right common iliac artery can compress the left common iliac vein.'],
    ['v_external_iliac_v', 'Veia ilíaca externa', 'External iliac vein', 'A veia ilíaca externa é a continuação da veia femoral.', 'The external iliac vein is the continuation of the femoral vein.', ['v_inferior_epigastric_v']],
    ['v_internal_iliac_v', 'Veia ilíaca interna', 'Internal iliac vein', 'A veia ilíaca interna drena as vísceras da pelve, o períneo e a região glútea.', 'The internal iliac vein drains the pelvic viscera, the perineum and the gluteal region.', ['v_superior_gluteal_v', 'v_inferior_gluteal_v']],
    ['v_median_sacral_v', 'Veia sacral mediana', 'Median sacral vein', 'A veia sacral mediana costuma drenar para a ilíaca comum esquerda.', 'The median sacral vein usually drains into the left common iliac vein.', ['v_lateral_sacral_v']],
    ['v_iliolumbar_v', 'Veia iliolombar', 'Iliolumbar vein', 'A veia iliolombar drena a fossa ilíaca para a ilíaca comum.', 'The iliolumbar vein drains the iliac fossa into the common iliac vein.'],
    ['v_inferior_epigastric_v', 'Veia epigástrica inferior', 'Inferior epigastric vein', 'A veia epigástrica inferior drena a parede abdominal para a ilíaca externa.', 'The inferior epigastric vein drains the abdominal wall into the external iliac vein.'],
  ]),
  ...make('v_pelvic', [], ['v_common_iliac_v', 'v_external_iliac_v', 'v_internal_iliac_v'], [
    ['v_superior_gluteal_v', 'Veias glúteas superiores', 'Superior gluteal veins', 'As veias glúteas superiores entram na pelve acima do músculo piriforme.', 'The superior gluteal veins enter the pelvis above the piriformis muscle.', ['v_inferior_gluteal_v'], [], true],
    ['v_inferior_gluteal_v', 'Veias glúteas inferiores', 'Inferior gluteal veins', 'As veias glúteas inferiores entram na pelve abaixo do músculo piriforme.', 'The inferior gluteal veins enter the pelvis below the piriformis muscle.', ['v_superior_gluteal_v', 'v_internal_pudendal_v'], [], true],
    ['v_internal_pudendal_v', 'Veia pudenda interna', 'Internal pudendal vein', 'A veia pudenda interna drena o períneo e recebe a retal inferior.', 'The internal pudendal vein drains the perineum and receives the inferior rectal vein.', ['v_inferior_rectal_v', 'v_inferior_gluteal_v'], [], true],
    ['v_obturator_v', 'Veia obturatória', 'Obturator vein', 'A veia obturatória entra na pelve pelo canal obturatório.', 'The obturator vein enters the pelvis through the obturator canal.'],
    ['v_lateral_sacral_v', 'Veias sacrais laterais', 'Lateral sacral veins', 'As veias sacrais laterais se comunicam com o plexo venoso vertebral.', 'The lateral sacral veins communicate with the vertebral venous plexus.', ['v_median_sacral_v']],
    ['v_vesical_v', 'Veias vesicais', 'Vesical veins', 'As veias vesicais drenam o plexo que envolve a bexiga e a próstata.', 'The vesical veins drain the plexus around the bladder and prostate.', [], ['o_bladder', 'o_prostate']],
    ['v_uterine_v', 'Veias uterinas', 'Uterine veins', 'As veias uterinas drenam para a ilíaca interna.', 'The uterine veins drain into the internal iliac vein.', [], ['o_uterus', 'o_ovaries']],
    ['v_middle_rectal_v', 'Veias retais médias', 'Middle rectal veins', 'As veias retais médias levam o sangue do reto para a circulação sistêmica.', 'The middle rectal veins carry rectal blood to the systemic circulation.', ['v_superior_rectal_v', 'v_inferior_rectal_v'], ['o_rectum']],
    ['v_inferior_rectal_v', 'Veias retais inferiores', 'Inferior rectal veins', 'O tumor do reto baixo pode chegar ao pulmão pelas veias retais inferiores, sem passar pelo fígado.', 'Low rectal tumors can reach the lungs through the inferior rectal veins, bypassing the liver.', ['v_internal_pudendal_v', 'v_middle_rectal_v'], ['o_rectum'], true],
  ]),
];

export const TODOS = [...ARTERIAS, ...VEIAS];
const BY_ID = new Map(TODOS.map((b) => [b.id, b]));
export const vaso = (id: string) => BY_ID.get(id)!;

const GROUP: Record<Part, Category> = {celiac: 'digestive', sma: 'digestive', ima: 'digestive', aorta: 'aorta', renal: 'aorta', iliac: 'pelvis', pelvic: 'pelvis', v_portal: 'v_porta', v_mes: 'v_porta', v_hepatic: 'v_cava', v_cava: 'v_cava', v_iliac: 'v_pelve', v_pelvic: 'v_pelve'};
export const poolOf = (cat: Category) => (cat === 'all' ? ARTERIAS : cat === 'v_all' ? VEIAS : TODOS.filter((b) => GROUP[b.part] === cat));

// ── Árvore: vaso → ramos (artérias) ou tributárias (veias). A arcada pancreaticoduodenal tem duas origens
export const RAMOS: Record<string, string[]> = {
  aorta: ['inferior_phrenic', 'celiac', 'middle_suprarenal', 'sma', 'right_renal', 'left_renal', 'testicular', 'ovarian', 'lumbar', 'ima', 'median_sacral', 'common_iliac'],
  inferior_phrenic: ['superior_suprarenal'],
  celiac: ['left_gastric', 'common_hepatic', 'splenic'],
  common_hepatic: ['proper_hepatic', 'gastroduodenal'],
  proper_hepatic: ['right_gastric', 'right_hepatic', 'left_hepatic'],
  right_hepatic: ['cystic'],
  gastroduodenal: ['right_gastroomental', 'pancreaticoduodenal'],
  splenic: ['dorsal_pancreatic', 'great_pancreatic', 'short_gastric', 'left_gastroomental'],
  sma: ['pancreaticoduodenal', 'jejunal', 'ileal', 'middle_colic', 'right_colic', 'ileocolic'],
  ileocolic: ['appendicular'],
  right_renal: ['renal_anterior', 'renal_posterior', 'inferior_suprarenal'],
  left_renal: ['renal_anterior', 'renal_posterior', 'inferior_suprarenal'],
  ima: ['left_colic', 'sigmoid', 'superior_rectal'],
  left_colic: ['left_colic_asc', 'left_colic_desc'],
  common_iliac: ['external_iliac', 'internal_iliac'],
  external_iliac: ['inferior_epigastric'],
  internal_iliac: ['iliac_anterior', 'iliac_posterior'],
  iliac_posterior: ['iliolumbar', 'lateral_sacral', 'superior_gluteal'],
  iliac_anterior: ['umbilical', 'obturator', 'inferior_vesical', 'uterine', 'middle_rectal', 'internal_pudendal', 'inferior_gluteal'],
  umbilical: ['superior_vesical'],
  internal_pudendal: ['inferior_rectal'],
  v_ivc: ['v_hepatic_right', 'v_hepatic_middle', 'v_hepatic_left', 'v_inferior_phrenic_v', 'v_right_suprarenal_v', 'v_right_renal_v', 'v_left_renal_v', 'v_right_testicular_v', 'v_lumbar_v', 'v_common_iliac_v'],
  v_left_renal_v: ['v_left_suprarenal_v', 'v_left_testicular_v'],
  v_common_iliac_v: ['v_external_iliac_v', 'v_internal_iliac_v', 'v_iliolumbar_v', 'v_median_sacral_v'],
  v_external_iliac_v: ['v_inferior_epigastric_v'],
  v_internal_iliac_v: ['v_superior_gluteal_v', 'v_inferior_gluteal_v', 'v_internal_pudendal_v', 'v_obturator_v', 'v_lateral_sacral_v', 'v_vesical_v', 'v_uterine_v', 'v_middle_rectal_v'],
  v_internal_pudendal_v: ['v_inferior_rectal_v'],
  v_portal: ['v_splenic_v', 'v_smv', 'v_left_gastric_v', 'v_right_gastric_v', 'v_cystic_v'],
  v_splenic_v: ['v_short_gastric_v', 'v_left_gastroomental_v', 'v_pancreatic_v', 'v_imv'],
  v_smv: ['v_right_gastroomental_v', 'v_pancreaticoduodenal_v', 'v_jejunal_v', 'v_middle_colic_v', 'v_right_colic_v', 'v_ileocolic_v'],
  v_ileocolic_v: ['v_appendicular_v'],
  v_imv: ['v_left_colic_v', 'v_sigmoid_v', 'v_superior_rectal_v'],
};
export const origens = (id: string) => Object.keys(RAMOS).filter((k) => RAMOS[k].includes(id));

// ── Órgãos: artérias que irrigam e veias que drenam
export type Orgao = {id: string; pt: string; en: string; show: string[]; art: string[]; vei: string[]};
export const ORGAOS: Orgao[] = [
  {id: 'stomach', pt: 'Estômago', en: 'Stomach', show: ['o_stomach'], art: ['left_gastric', 'right_gastric', 'left_gastroomental', 'right_gastroomental', 'short_gastric'], vei: ['v_left_gastric_v', 'v_right_gastric_v', 'v_left_gastroomental_v', 'v_right_gastroomental_v', 'v_short_gastric_v']},
  {id: 'liver', pt: 'Fígado', en: 'Liver', show: ['o_liver'], art: ['right_hepatic', 'left_hepatic'], vei: ['v_hepatic_right', 'v_hepatic_middle', 'v_hepatic_left']},
  {id: 'gallbladder', pt: 'Vesícula biliar', en: 'Gallbladder', show: ['o_gallbladder', 'o_liver'], art: ['cystic'], vei: ['v_cystic_v']},
  {id: 'spleen', pt: 'Baço', en: 'Spleen', show: ['o_spleen'], art: ['splenic'], vei: ['v_splenic_v']},
  {id: 'pancreas', pt: 'Pâncreas', en: 'Pancreas', show: ['o_pancreas', 'o_duodenum'], art: ['pancreaticoduodenal', 'dorsal_pancreatic', 'great_pancreatic'], vei: ['v_pancreaticoduodenal_v', 'v_pancreatic_v']},
  {id: 'small_bowel', pt: 'Jejuno e íleo', en: 'Jejunum and ileum', show: ['o_jejunum'], art: ['jejunal', 'ileal'], vei: ['v_jejunal_v']},
  {id: 'appendix', pt: 'Apêndice', en: 'Appendix', show: ['o_appendix', 'o_ascending'], art: ['appendicular'], vei: ['v_appendicular_v']},
  {id: 'ascending', pt: 'Ceco e cólon ascendente', en: 'Cecum and ascending colon', show: ['o_ascending'], art: ['ileocolic', 'right_colic'], vei: ['v_ileocolic_v', 'v_right_colic_v']},
  {id: 'transverse', pt: 'Cólon transverso', en: 'Transverse colon', show: ['o_transverse'], art: ['middle_colic'], vei: ['v_middle_colic_v']},
  {id: 'descending', pt: 'Cólon descendente', en: 'Descending colon', show: ['o_descending'], art: ['left_colic'], vei: ['v_left_colic_v']},
  {id: 'sigmoid', pt: 'Cólon sigmoide', en: 'Sigmoid colon', show: ['o_sigmoid'], art: ['sigmoid'], vei: ['v_sigmoid_v']},
  {id: 'rectum', pt: 'Reto e canal anal', en: 'Rectum and anal canal', show: ['o_rectum', 'o_sigmoid'], art: ['superior_rectal', 'middle_rectal', 'inferior_rectal'], vei: ['v_superior_rectal_v', 'v_middle_rectal_v', 'v_inferior_rectal_v']},
  {id: 'kidneys', pt: 'Rins', en: 'Kidneys', show: ['o_kidneys'], art: ['right_renal', 'left_renal'], vei: ['v_right_renal_v', 'v_left_renal_v']},
  {id: 'adrenals', pt: 'Suprarrenais', en: 'Adrenal glands', show: ['o_adrenals', 'o_kidneys'], art: ['superior_suprarenal', 'middle_suprarenal', 'inferior_suprarenal'], vei: ['v_right_suprarenal_v', 'v_left_suprarenal_v']},
  {id: 'bladder', pt: 'Bexiga', en: 'Bladder', show: ['o_bladder'], art: ['superior_vesical', 'inferior_vesical'], vei: ['v_vesical_v']},
  {id: 'uterus', pt: 'Útero', en: 'Uterus', show: ['o_uterus', 'o_ovaries'], art: ['uterine', 'ovarian'], vei: ['v_uterine_v']},
  {id: 'testes', pt: 'Testículos', en: 'Testes', show: ['o_testes'], art: ['testicular'], vei: ['v_right_testicular_v', 'v_left_testicular_v']},
];

// ── Resposta digitada: aceita com ou sem "artéria"/"veia", singular ou plural, português ou inglês, e sinônimos comuns
const SKIP = new Set('arteria veia artery vein da do de dos das a o e of the and'.split(' '));
export const chave = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ')
    .map((w) => (/^arteries$/.test(w) ? 'artery' : /ais$/.test(w) ? w.slice(0, -3) + 'al' : /[^s]s$/.test(w) && w.length > 3 ? w.slice(0, -1) : w))
    .filter((w) => w && !SKIP.has(w)).join(' ');
const SIN: Record<string, string[]> = {
  sma: ['AMS', 'SMA'], ima: ['AMI', 'IMA'], celiac: ['Celíaca', 'Celíaco', 'Celiac', 'Eixo celíaco', 'Tronco celíaco'], aorta: ['Aorta'], splenic: ['Lienal'], internal_iliac: ['Hipogástrica'], left_gastroomental: ['Gastroepiploica esquerda', 'Left gastroepiploic'], right_gastroomental: ['Gastroepiploica direita', 'Right gastroepiploic'],
  pancreaticoduodenal: ['Pancreaticoduodenal', 'Pancreatoduodenal'], testicular: ['Gonadal', 'Espermática'], ovarian: ['Ovariana'], iliac_anterior: ['Divisão anterior', 'Tronco anterior', 'Anterior division'], iliac_posterior: ['Divisão posterior', 'Tronco posterior', 'Posterior division'], left_colic_asc: ['Ramo ascendente', 'Ascending branch'], left_colic_desc: ['Ramo descendente', 'Descending branch'],
  renal_anterior: ['Ramo anterior', 'Anterior branch'], renal_posterior: ['Ramo posterior', 'Posterior branch'], median_sacral: ['Sacral média'], superior_suprarenal: ['Adrenal superior'], middle_suprarenal: ['Adrenal média'], inferior_suprarenal: ['Adrenal inferior'], great_pancreatic: ['Pancreática maior'],
  v_portal: ['Porta', 'Porta hepática'], v_ivc: ['VCI', 'IVC', 'Cava', 'Cava inferior'], v_smv: ['VMS', 'SMV'], v_imv: ['VMI', 'IMV'], v_splenic_v: ['Lienal'], v_left_gastric_v: ['Coronária', 'Gástrica coronária'], v_left_gastroomental_v: ['Gastroepiploica esquerda'], v_right_gastroomental_v: ['Gastroepiploica direita'], v_jejunal_v: ['Jejunais', 'Ileais'], v_internal_iliac_v: ['Hipogástrica'],
  v_right_testicular_v: ['Gonadal direita'], v_left_testicular_v: ['Gonadal esquerda'], v_right_suprarenal_v: ['Adrenal direita'], v_left_suprarenal_v: ['Adrenal esquerda'], v_pancreaticoduodenal_v: ['Pancreatoduodenais'],
};
export const chaves = (id: string) => [vaso(id).pt, vaso(id).en, ...(SIN[id] ?? [])].map(chave);
