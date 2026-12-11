// Chimera — режим «Сцена» (этапы 2–3): позы, место, ракурс, детали, слоты персонажей A/B/C → промт сцены.
// Каталоги — data/scene.json (порт из генератора поз; её сюжетные позы с готовыми персонажами не переносим; категории деталей и окружения — свои),
// грузятся только когда режим «Сцена» открыт. Тумблер «Сцена 18+» — в настройках, по умолчанию выключено.
//
// Персонажи сцены (7): список из 2–5 карточек (A…E). В карточку ставится персонаж из «Моих персонажей» или просто текст тегов.
// Роли идут по порядку: A — актив, B — пассив, C — третий (только у поз с третьим), остальные просто присутствуют в кадре.
// В сцене участвуют: A всегда; B и C — если у позы есть для них роль или карточка заполнена; D и E — только заполненные.
// Теги количества (2boys, 2boys + 1girl…) считаются по полу тех, кто в сцене. Структура промта: общий блок (основа, общие теги позы, место, детали, ракурс) и блоки персонажей —
// у каждого пол boy/girl/other, adult, теги слота, роль позы и взаимодействия source# / target# / mutual#.
// Для NovelAI напрямую блоки уходят персонажными (nai), для Наистеры и таверны — склейка без `#`-тегов (positive).
// Детали по персонажам (8): общих «Деталей» нет. У каждого персонажа свой раздел «Персонаж A…E» («Кто» + 13 категорий мультивыбор-чипов
// со своими чипами «＋»); выбранное идёт в блок именно этого персонажа. Глаз «Разделы» скрывает категории у всех сразу (скрытая в промте
// не участвует). «Поза и кадр» — основа, скрыть нельзя. Раздел «Сцена» (9) — конструктор окружения: «Сеттинг», «Локация», «Обстановка», «Атмосфера»
// (мультивыбор-чипы, общий блок промта, один замок на раздел). Выбран хоть один чип — место, прописанное в позе, не используется.
// Конструктор позы (10): переключатель «Конструктор / Готовая поза». В «Конструкторе» поза = тело каждого персонажа (категории «Положение тела»,
// «Ноги», «Голова и взгляд» в его разделе) + раздел «Взаимодействие»: действия с участниками («кто → кому»): общий тег в общий блок,
// source# / target# / mutual# — в блоки участников. Роль (актив / пассив / обоюдно) считается из действий. Готовые позы не меняются.
// Редакторы (11): ручная правка промта — правки поверх сборки (убрала / добавила теги в блоке), живут до пересборки («Случайная сцена», «Очистить»);
// карандаш у готовой позы — окно правки (название, категория, теги, панели комикса): «Заменить» (оригинал в данных цел, есть «Вернуть оригинал»)
// или «Сохранить копию». Правки поз лежат в настройках (poseEdits, userPoses).
// «Взаимодействие» (13): 16 категорий в 5 группах по нарастанию градуса (data.actLayout); кнопка «18+» прячет группы «Интим» и «Особое»;
// переключатель «NSFW: авто / всегда / никогда» решает, ставить ли в основу nsfw, explicit, uncensored (авто — по выбору).
// Поза «— пусто —» — без ролей и тегов позы: на ней пробуют конструктор. Поза выбирается из «Библиотеки» (выпадающая панель).
// Комикс: у поз с сюжетом (story) страница рисуется одной картинкой — панели это кадры сюжета (теговый формат, как в
// генераторе поз: comic, N panels, раскладка позы, «panel i: кто, теги кадра»). Имена персонажей берутся из слотов.
// Генерация идёт тем же блоком, что и в режиме «Персонаж».
// Баны, закрепы и список «Теги» (14): у каждой категории (деталей, «Взаимодействия», «Сцены») в шапке 🚫 / 📌 / 🎲, правый клик по чипу — бан (рандом его не берёт, руками выбрать можно).
// Закреп чипа держит его при «Случайной сцене» и 🎲 (у персонажа — в card.pins, у «Сцены» — st.envPins, у действий — флаг pin). 🎲 категории — единственный рандом для тела и действий.
// Под картинкой список «Теги»: каждый тег промта строкой; у чипов из категорий вес (st.wt по блокам, вшивается в блок после правок), 📌, 🚫, ✕; остальное — серые строки «авто».
// Поиск, «Назад» и веса (16): одно поле поиска сверху ищет чипы по английскому тексту тега и по названию категории во всех разделах (совпавшие категории раскрываются сами,
// выбранные чипы видны всегда); «↶» откатывает «Случайную сцену», «Очистить», 🎲 категории и бан чипа (20 шагов, в памяти); у веса двойной клик возвращает ×1, у списка «Теги» есть «Сбросить веса».
// «Мои сцены» (17): кнопка в верхней панели открывает окно (scenes.js) — недавние (после каждой картинки) и избранное; сохранить можно целиком или «без персонажей»;
// загрузка заменяет сцену (шаг «Назад»), «без персонажей» накладывается на текущих героев.
// Фильтры поз и пресеты рандома (18): в библиотеке поз строка «Фильтры» (авто-метки по таблице слов из posefilters.js + твои «Метки» из редактора позы; внутри группы «или», между группами «и»);
// список «Пресет» рядом с рандомом (presets.js) сужает «Случайную сцену»: позы, действия (в «Конструкторе» бросаются впервые), детали, окружение, камера.
// Безопасность (safety.js) вшита: adult man / adult woman / adult в каждом блоке, анти-детские теги в негативе,
// вычистка тегов про возраст.

import { getSettings, saveSettings, escapeHtml } from './store.js';
import { ADULT_TAG, ANTI_CHILD_NEG, stripUnsafeTags, stripUnsafeText, withSafeNegative } from './safety.js';
import { buildPrompt } from './builder.js';
import { showUndo, toast } from './notice.js';
import { isCatBanned, isChipBanned, toggleCatBan, addChipBan, removeChipBan, removeCatBan, banCount } from './scenebans.js';
import { openSceneBanList } from './banlist.js';
import { initScenes, openScenes } from './scenes.js';
import { POSE_FILTER_GROUPS, OWN_PREFIX, OWN_LABEL, poseFilterIds, matchPoseFilters, cleanLabels, filterLabel } from './posefilters.js';
import { initPresets, openPresets, activePreset, presetOptionsHtml, setActivePreset, normalizePresets } from './presets.js';

// ---------- Режимы окна ----------

export const MODES = Object.freeze([
    { id: 'character', label: 'Персонаж', icon: 'fa-user' },
    { id: 'scene', label: 'Сцена', icon: 'fa-film' },
    // сюда же потом встанет «Гардероб»: одна строка + её экран
]);

export function sceneEnabled() {
    return Boolean(getSettings().sceneEnabled);
}

/** Режимы, доступные сейчас (Сцена — только при включённом тумблере). */
export function availableModes() {
    return MODES.filter((m) => m.id === 'character' || (m.id === 'scene' && sceneEnabled()));
}

export function currentMode() {
    const s = getSettings();
    return s.sceneEnabled && s.mode === 'scene' ? 'scene' : 'character';
}

export function sceneModeOn() {
    return currentMode() === 'scene';
}

export function setMode(id) {
    const s = getSettings();
    s.mode = id === 'scene' && s.sceneEnabled ? 'scene' : 'character';
    saveSettings();
}

// ---------- Данные ----------

const CATS = [
    { id: 'all', label: 'Все' },
    { id: 'rom', label: 'Романтика' },
    { id: 'solo', label: 'Соло' },
    { id: 'port', label: 'Портреты' },
    { id: 'story', label: 'Сюжеты' },
    { id: 'arch', label: 'Архив' },
];

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const MIN_CHARS = 2;
const MAX_CHARS = LETTERS.length;
const ENV_OWNER = 'env';         // «хозяин» категорий раздела «Сцена» вместо номера персонажа
// Этап 15: камера — две категории раздела «Сцена» (выбор лежит в st.env, как у остальных), но в промте они идут на прежнее место «ракурса»,
// в конец общего блока, и не гасят место позы. «Ракурс» — можно несколько, «Крупность плана» — один чип.
const CAM_GROUPS = {
    'Ракурс': ['sideways', 'straight-on', 'upside-down', 'dutch angle', 'from below', 'from side', 'from above', 'from behind', 'high up', 'pov'],
    'Крупность плана': ['close-up', 'cowboy shot', 'full body', 'upper body', 'portrait', 'wide shot', 'very wide shot', 'lower body', 'profile', 'group profile', 'medium shot'],
};
const CAM_NAMES = Object.keys(CAM_GROUPS);
const SINGLE_CATS = new Set(['Крупность плана']);   // в категории выбирается только один чип
const ENV_ROLL = { 'Локация': [1, 1], 'Атмосфера': [1, 3] };   // что бросает «Случайная сцена»: сколько чипов (от, до); сеттинг и обстановка — только руками
const ACT_OWNER = 'act';         // «хозяин» категорий раздела «Взаимодействие»
const LEGACY_EMPTY = '— пусто —';   // старая «пустая» поза этапов 8–9: теперь это режим «Конструктор»
const BLANK = { empty: true, soft: true, sh: [], top: [], bot: [], cam: [] };   // «поза» режима «Конструктор»: тегов позы и ролей нет
const BODY_CATS = ['Положение тела', 'Ноги', 'Голова и взгляд'];   // тело — часть конструктора позы: «Случайная сцена» эти категории не трогает
const OTHER = 'Прочее';
// Этап 12 (наполнение категорий): «Помада» → «Макияж»; выбранные теги, переехавшие в другую категорию, переезжают вместе с выбором
const RENAMED_CATS = { 'Помада': 'Макияж' };
const ACT_RENAME = { 'Близость': 'Романтичное', 'Рот': 'Оральный', 'Руками': 'Прелюдия', 'Секс': 'Позиции', 'Втроём': 'Групповой' };   // этап 13: старые категории действий → новые
const NSFW_TAGS = ['nsfw', 'explicit', 'uncensored', 'sex'];
const MOVED_TAGS = [
    ['Эмоции', 'Голова и взгляд', ['looking at viewer', 'closed eyes', 'eye contact', 'rolling eyes', 'glaring']],
    ['Одежда', 'Аксессуары', ['harness']],
];         // сюда переехали свои «＋»-чипы из старых деталей
// Пол карточки: ♂ парень, ♀ девушка, футанари (девушка + futanari), пуссибой (парень + pussyboy). «Не указан» считается ♂
const GENDER_OPTIONS = [['m', '♂ парень'], ['f', '♀ девушка'], ['x', '⚥ футанари'], ['p', '⚥ пуссибой'], ['', 'не указан (считается ♂)']];
const GENDER_ICON = { m: '♂', f: '♀', x: '⚥', p: '⚥' };
const LOCK_KEYS = ['pose', 'shot', 'env'];   // замки полей; у деталей замок свой на каждого персонажа (card.lock)

// «Счётные» теги считает сцена по составу (2boys, 2boys + 1girl…), у карточки их быть не должно
const COUNT_TAGS = new Set(['1boy', '1girl', '1other', 'solo', '2boys', '2girls', '3boys', '3girls', '4boys', '4girls', '5boys', '5girls', 'multiple boys', 'multiple girls']);

const NAME_RE = /^[A-Za-z][A-Za-z0-9 '.\-]*$/;

/** Имя для промта из имени персонажа: только латиницей, иначе пусто (его впишут руками). */
function latinName(name) {
    const n = String(name || '').trim();
    return NAME_RE.test(n) ? n : '';
}

function hasStory(a) {
    return Boolean(a && Array.isArray(a.story) && a.story.length);
}

/** «1 кадр / 2 кадра / 5 кадров». */
function plural(n, one, few, many) {
    const m10 = n % 10;
    const m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return `${n} ${one}`;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} ${few}`;
    return `${n} ${many}`;
}

/** Пол карточки для сборки: «не указан» считается ♂ (так устроены все премейд-позы). */
function effGender(gender) {
    return ['m', 'f', 'x', 'p'].includes(gender) ? gender : 'm';
}

/** Футанари — девушка, пуссибой — парень (в счёте, в boy/girl и в adult). */
function isGirl(g) {
    return g === 'f' || g === 'x';
}

function adultFor(gender) {
    return isGirl(effGender(gender)) ? 'adult woman' : 'adult man';
}

/** Сколько слотов у позы: B нет у соло-поз, C — только у поз с третьим. */
function poseShape(a) {
    const second = a.bot || [];
    const single = Boolean(a.one) || (!second.length && !a.third);
    return { B: !single, C: Boolean(a.third) };
}

let data = null;
let loading = null;

function normQuery(text) {
    return String(text || '').trim().toLowerCase().replace(/ё/g, 'е');
}

function prepare(raw) {
    if (!raw || !raw.poses || !raw.shots || !raw.detGroups || !raw.envGroups || !raw.actGroups || !Array.isArray(raw.actLayout)) throw new Error('scene.json: неожиданный формат');
    const names = Object.keys(raw.poses);
    const hay = new Map(names.map((n) => [n, normQuery(`${n} ${(raw.poses[n].sh || []).join(' ')}`)]));
    // «— пусто —» в счётчики категорий не входит
    const real = names.filter((n) => !raw.poses[n].empty);
    const counts = { all: real.length };
    for (const n of real) {
        const c = raw.poses[n].c;
        counts[c] = (counts[c] || 0) + 1;
    }
    return {
        ...raw,
        envGroups: { ...CAM_GROUPS, ...raw.envGroups },   // камера (этап 15) — первые категории раздела «Сцена»
        adultCats: new Set(raw.actLayout.filter((g) => g.adult).flatMap((g) => g.cats)),   // категории «Интим» и «Особое» (прячутся кнопкой «18+»)
        actHome: Object.fromEntries(Object.entries(raw.actGroups).flatMap(([cat, list]) => list.map((a) => [a.t, cat]).reverse()).reverse()),   // тег действия → его категория (для миграции)
        origPoses: raw.poses,   // оригиналы каталога; data.poses = оригиналы + правки и копии из настроек (rebuildPoses)
        names,
        hay,
        counts,
        emptyName: names.find((n) => raw.poses[n].empty) || '',
        detAll: new Set(Object.values(raw.detGroups).flat()),
        firstShot: Object.keys(raw.shots)[0],
    };
}

/** Загрузить каталоги один раз за сессию. */
export async function loadSceneData() {
    if (data) return data;
    if (!loading) {
        loading = (async () => {
            const res = await fetch(new URL('./data/scene.json', import.meta.url), { cache: 'no-cache' });
            if (!res.ok) throw new Error(`scene.json: HTTP ${res.status}`);
            data = prepare(await res.json());
            return data;
        })().finally(() => {
            loading = null;
        });
    }
    return loading;
}

function emptyChar() {
    // sel — выбранные детали этого персонажа по категориям { 'Одежда': ['...'] }; lock — «Случайная сцена» его не трогает;
    // pins — закреплённые чипы по категориям { 'Эмоции': ['smile'] } («Случайная сцена» и 🎲 их не убирают); open / grp — развёрнут ли раздел и какие его категории открыты (open не задан → открыт только первый)
    return { src: '', charId: '', text: '', gender: '', name: '', sel: {}, pins: {}, lock: false };
}

/** Карточка заполнена: выбран персонаж или вписан текст. */
function cardFilled(card) {
    return Boolean(card && (card.src === 'char' || (card.src === 'text' && String(card.text || '').trim())));
}

/** Скрытая категория в промте не участвует (как будто пуста). Группы «Интим» и «Особое» прячутся ещё и кнопкой «18+». Основа («Поза и кадр») скрываться не умеет. */
function isHidden(id) {
    if (id === 'pose') return false;
    const st = getSettings().scene;
    if (st.hide18 && data?.adultCats?.has(id)) return true;
    return Boolean(st.ui?.hidden?.[id]);
}

/** Привести сохранённый выбор в порядок: что-то могли убрать из каталога. */
const POSE_WHO = ['', 'A', 'B', 'C', 'AB'];   // у кого панель комикса: все / A / B / C / A и B (как в каталоге)

function tagKey(t) {
    return String(t).trim().toLowerCase();
}

/** Список строк без пустых и повторов (без учёта регистра). */
function cleanList(x) {
    const seen = new Set();
    const out = [];
    for (const t of Array.isArray(x) ? x : []) {
        const v = typeof t === 'string' ? t.trim() : '';
        if (v && !seen.has(tagKey(v))) {
            seen.add(tagKey(v));
            out.push(v);
        }
    }
    return out;
}

/** Поза в каноническом виде (как в каталоге): списки тегов, флаги, панели комикса. */
function cleanPose(raw, base) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const out = {
        c: CATS.some((c) => c.id === r.c && c.id !== 'all') ? r.c : (base?.c || 'arch'),
        sh: cleanList(r.sh), top: cleanList(r.top), bot: cleanList(r.bot), cam: cleanList(r.cam),
    };
    for (const k of ['third', 'place', 'layout']) {
        const list = cleanList(r[k]);
        if (list.length) out[k] = list;
    }
    if (r.one) out.one = 1;
    if (r.soft) out.soft = 1;
    const tags = cleanLabels(r.tags);   // свои метки для поиска и фильтров (этап 18)
    if (tags.length) out.tags = tags;
    const story = (Array.isArray(r.story) ? r.story : [])
        .map((pn) => [POSE_WHO.includes(pn?.[0]) ? pn[0] : '', String(pn?.[1] || '').trim()])
        .filter((pn) => pn[1]);
    if (story.length) out.story = story;
    return out;
}

/** «Название» → «Название (2)», «Название (2)» → «Название (3)», пока имя занято. */
function uniqueName(name, taken) {
    let nm = String(name || '').trim().slice(0, 80) || 'Без названия';
    while (taken.has(nm)) {
        const m = nm.match(/^(.*) \((\d+)\)$/);
        nm = m ? `${m[1]} (${Number(m[2]) + 1})` : `${nm} (2)`;
    }
    return nm;
}

/**
 * Каталог поз = оригиналы + твои правки (poseEdits: «Заменить») + твои копии (userPoses: «Сохранить копию», стоят сразу за оригиналом).
 * Пересобираем data.poses / names / hay / counts; оригинал в data/scene.json не меняется.
 */
function rebuildPoses() {
    const s = st();
    const orig = data.origPoses;
    // чистим сохранённое: правки только у существующих оригиналов, имена уникальны
    const edits = {};
    const taken = new Set(Object.keys(orig).filter((k) => !(s.poseEdits && s.poseEdits[k])));
    for (const k of Object.keys(orig)) {
        const e = s.poseEdits && s.poseEdits[k];
        if (!e || typeof e !== 'object') continue;
        const name = uniqueName(typeof e.name === 'string' && e.name.trim() ? e.name : k, taken);
        taken.add(name);
        edits[k] = { name, pose: cleanPose(e.pose, orig[k]) };
    }
    s.poseEdits = edits;
    const copies = {};
    for (const [k, v] of Object.entries(s.userPoses && typeof s.userPoses === 'object' ? s.userPoses : {})) {
        if (!v || typeof v !== 'object') continue;
        const name = uniqueName(k, taken);
        taken.add(name);
        copies[name] = { from: orig[v.from] ? v.from : '', pose: cleanPose(v.pose) };
    }
    s.userPoses = copies;

    const poses = {};
    const copiesOf = {};
    for (const [k, v] of Object.entries(copies)) (copiesOf[v.from] = copiesOf[v.from] || []).push(k);
    for (const k of Object.keys(orig)) {
        const e = edits[k];
        poses[e ? e.name : k] = e ? { ...e.pose, mod: 'edited', orig: k } : { ...orig[k], orig: k };
        for (const c of copiesOf[k] || []) poses[c] = { ...copies[c].pose, mod: 'copy', orig: k };
    }
    for (const c of copiesOf[''] || []) poses[c] = { ...copies[c].pose, mod: 'copy', orig: '' };
    data.poses = poses;
    data.names = Object.keys(poses);
    data.hay = new Map(data.names.map((n) => [n, normQuery(`${n} ${(poses[n].sh || []).join(' ')} ${(poses[n].tags || []).join(' ')}`)]));
    // Фильтры поз (этап 18а): какие фильтры подходят каждой позе, и список своих меток
    data.pf = new Map(data.names.map((n) => [n, poseFilterIds(n, poses[n])]));
    const own = new Map();
    for (const n of data.names) for (const t of poses[n].tags || []) if (!own.has(OWN_PREFIX + normQuery(t))) own.set(OWN_PREFIX + normQuery(t), t);
    data.pfOwn = [...own].map(([id, label]) => ({ id, label })).sort((a, b) => a.label.localeCompare(b.label, 'ru'));
    const known = new Set([...POSE_FILTER_GROUPS.flatMap((g) => g.items.map((it) => it.id)), ...data.pfOwn.map((o) => o.id)]);
    s.pf = (Array.isArray(s.pf) ? s.pf : []).filter((id) => known.has(id));
    const counts = { all: data.names.length };
    for (const n of data.names) counts[poses[n].c] = (counts[poses[n].c] || 0) + 1;
    data.counts = counts;
}

function normSceneEdits(st) {
    const edits = {};
    for (const k of ['common', ...LETTERS.map((l) => l.toLowerCase())]) {
        const e = st.edits && st.edits[k];
        if (!e) continue;
        const add = cleanList(e.add);
        const del = cleanList(e.del);
        if (add.length || del.length) edits[k] = { add, del };
    }
    st.edits = edits;
}

/** Веса тегов по блокам: только известные блоки и числа 0.5…2 (единицу не храним). */
function normWeights(st) {
    const out = {};
    for (const k of ['common', ...LETTERS.map((l) => l.toLowerCase())]) {
        const src = st.wt && st.wt[k];
        if (!src || typeof src !== 'object') continue;
        const m = {};
        for (const [tag, w] of Object.entries(src)) {
            const n = Number(w);
            if (tag && Number.isFinite(n) && n >= W_MIN && n <= W_MAX && Math.abs(n - 1) >= 0.001) m[tag] = Math.round(n * 100) / 100;
        }
        if (Object.keys(m).length) out[k] = m;
    }
    st.wt = out;
}

/** Закрепы категорий: остаётся только то, что реально выбрано. */
function cleanPins(raw, sel) {
    const out = {};
    for (const [g, list] of Object.entries(raw && typeof raw === 'object' ? raw : {})) {
        const chosen = new Set(sel[g] || []);
        const pins = [...new Set((Array.isArray(list) ? list : []).filter((t) => chosen.has(t)))];
        if (pins.length) out[g] = pins;
    }
    return out;
}

/** Баны рандома: только существующие категории и чипы (встроенные или свои). */
function normBans(st) {
    const raw = st.bans && typeof st.bans === 'object' ? st.bans : {};
    const known = (g) => Boolean(data.detGroups[g] || data.envGroups[g] || data.actGroups[g]);
    const out = { cats: [...new Set((Array.isArray(raw.cats) ? raw.cats : []).filter(known))], tags: {} };
    for (const [g, list] of Object.entries(raw.tags && typeof raw.tags === 'object' ? raw.tags : {})) {
        if (!known(g) || !Array.isArray(list)) continue;
        const valid = new Set([...builtinOf(g), ...(st.customChips[g] || [])].map(tagKey));
        const seen = new Set();
        const keep = [];
        for (const t of list) {
            const v = typeof t === 'string' ? t.trim() : '';
            if (!v || seen.has(tagKey(v)) || !valid.has(tagKey(v))) continue;
            seen.add(tagKey(v));
            keep.push(v);
        }
        if (keep.length) out.tags[g] = keep;
    }
    st.bans = out;
}

function normSel(rawSel) {
    const out = {};
    for (const g of Object.keys(data.detGroups)) {
        const valid = new Set([...data.detGroups[g], ...customList(g)]);
        const list = rawSel && Array.isArray(rawSel[g]) ? rawSel[g] : [];
        const uniq = [...new Set(list.filter((t) => valid.has(t)))];
        if (uniq.length) out[g] = uniq;
    }
    return out;
}

function normalizeState() {
    const st = getSettings().scene;
    if (!st.poseEdits || typeof st.poseEdits !== 'object') st.poseEdits = {};
    if (!st.userPoses || typeof st.userPoses !== 'object') st.userPoses = {};
    rebuildPoses();      // каталог поз с твоими правками и копиями — до проверки выбранной позы
    normSceneEdits(st);  // правки промта
    normWeights(st);     // веса тегов (этап 14)
    if (!CATS.some((c) => c.id === st.cat)) st.cat = 'all';
    // Этап 10, один раз: режим позы. Кто стоял на «— пусто —» (или пришёл с этапа 7), встаёт в «Конструктор»; с настоящей готовой позой — «Готовая поза»
    if (st.v10 !== true) {
        st.pmode = !st.pose || st.pose === LEGACY_EMPTY || st.v8 !== true ? 'builder' : 'premade';
        st.ui = st.ui && typeof st.ui === 'object' ? st.ui : {};
        st.ui.open = { ...(st.ui.open || {}), act: true };
        st.v10 = true;
    }
    if (st.pmode !== 'premade') st.pmode = 'builder';
    if (!data.poses[st.pose]) st.pose = data.names[0] || '';   // запоминается последняя готовая поза, даже когда включён «Конструктор»
    if (st.shot && !data.shots[st.shot]) st.shot = '';
    if (typeof st.q !== 'string') st.q = '';

    // Каркас: состояние разделов и категорий, скрытые категории, свои чипы
    if (!st.ui || typeof st.ui !== 'object') st.ui = {};
    st.ui.open = { ...(st.ui.open || {}) };
    st.ui.groups = { ...(st.ui.groups || {}) };
    st.ui.hidden = { ...(st.ui.hidden || {}) };
    if (!st.customChips || typeof st.customChips !== 'object') st.customChips = {};

    // Этап 8, один раз: общие «Детали» ушли. Старый выбор сбрасываем (он тестовый), свои «＋»-чипы переезжают в «Прочее»,
    // открытые/скрытые группы старой раскладки забываем, поза встаёт «— пусто —», чтобы сразу пробовать конструктор
    if (st.v8 !== true) {
        const moved = [];
        for (const list of Object.values(st.customChips)) if (Array.isArray(list)) moved.push(...list);
        st.customChips = {};
        if (moved.length) st.customChips[OTHER] = moved;
        delete st.details;
        st.atmo = [];
        st.ui.groups = {};
        st.ui.hidden = {};
        delete st.ui.open.chars;
        delete st.ui.open.details;
        st.v8 = true;
    }
    // Этап 9, один раз: «Атмосфера» вошла в раздел «Сцена», выпадашка «Место» ушла (её выбор тестовый — сбрасываем)
    if (st.v9 !== true) {
        st.env = { ...(st.env || {}) };
        if (Array.isArray(st.atmo)) st.env['Атмосфера'] = [...st.atmo];
        delete st.atmo;
        delete st.place;
        if (st.ui.open.atmo !== undefined) st.ui.open.env = st.ui.open.atmo;
        delete st.ui.open.atmo;
        st.v9 = true;
    }
    // Этап 13, один раз: новые категории действий. Свои чипы, скрытие и открытость переезжают по ACT_RENAME; выбранные действия — в категорию, где их тег теперь живёт
    if (st.v13 !== true) {
        for (const [from, to] of Object.entries(ACT_RENAME)) {
            if (Array.isArray(st.customChips[from])) st.customChips[to] = [...(st.customChips[to] || []), ...st.customChips[from]];
            delete st.customChips[from];
            if (st.ui.hidden[from] !== undefined) st.ui.hidden[to] = st.ui.hidden[from];
            delete st.ui.hidden[from];
            if (st.ui.groups[from] !== undefined) st.ui.groups[to] = st.ui.groups[from];
            delete st.ui.groups[from];
        }
        st.acts = (Array.isArray(st.acts) ? st.acts : []).map((e) => (e && typeof e === 'object' ? { ...e, g: data.actHome[e.t] || ACT_RENAME[e.g] || e.g } : e));
        st.v13 = true;
    }
    st.hide18 = Boolean(st.hide18);
    if (!['auto', 'always', 'never'].includes(st.nsfw)) st.nsfw = 'auto';
    const migrate12 = st.v12 !== true;   // один раз: переименованные и переехавшие категории
    if (migrate12) {
        for (const [from, to] of Object.entries(RENAMED_CATS)) {
            if (Array.isArray(st.customChips[from])) st.customChips[to] = [...(st.customChips[to] || []), ...st.customChips[from]];
            delete st.customChips[from];
            if (st.ui.hidden[from] !== undefined) st.ui.hidden[to] = st.ui.hidden[from];
            delete st.ui.hidden[from];
        }
    }
    for (const g of Object.keys(st.customChips)) {
        if (!(data.detGroups[g] || data.envGroups[g] || data.actGroups[g]) || !Array.isArray(st.customChips[g])) {
            delete st.customChips[g];
            continue;
        }
        const seen = new Set();
        st.customChips[g] = st.customChips[g].map((t) => (typeof t === 'string' ? t.trim() : '')).filter((t) => {
            const k = t.toLowerCase();
            if (!t || seen.has(k)) return false;
            seen.add(k);
            return true;
        });
    }
    // категории раздела «Сцена»: что выбрано, какие открыты (общие для всего раздела), какие скрыты
    const envGroups = {};
    for (const g of [...Object.keys(data.envGroups), ...Object.keys(data.actGroups)]) envGroups[g] = Boolean(st.ui.groups[g]);
    st.ui.groups = envGroups;
    for (const k of Object.keys(st.ui.hidden)) {
        if (data.detGroups[k] || data.envGroups[k] || data.actGroups[k]) st.ui.hidden[k] = Boolean(st.ui.hidden[k]);
        else delete st.ui.hidden[k];
    }
    // Этап 15, один раз: прежний «Ракурс» (одна строка st.shot) становится чипами камеры. Чего среди чипов нет (например `pov crotch`) — свой чип
    if (st.shot) {
        const cur = st.env && typeof st.env === 'object' ? { ...st.env } : {};
        for (const t of data.shots[st.shot] || []) {
            const home = CAM_NAMES.find((g) => CAM_GROUPS[g].some((x) => tagKey(x) === tagKey(t)));
            const g = home || 'Ракурс';
            const chip = home ? CAM_GROUPS[g].find((x) => tagKey(x) === tagKey(t)) : t;
            if (!home && !(st.customChips[g] || []).some((x) => tagKey(x) === tagKey(t))) st.customChips[g] = [...(st.customChips[g] || []), t];
            cur[g] = [...new Set([...(Array.isArray(cur[g]) ? cur[g] : []), chip])];
        }
        st.env = cur;
        st.shot = '';
    }
    if (st.v15 !== true) {   // раздел «Сцена» теперь первый и в нём камера: открываем его один раз, если не трогала
        if (st.ui.open.env === undefined) st.ui.open.env = true;
        st.v15 = true;
    }
    const env = {};
    for (const g of Object.keys(data.envGroups)) {
        const valid = new Set([...data.envGroups[g], ...(st.customChips[g] || [])]);
        const list = [...new Set((Array.isArray(st.env?.[g]) ? st.env[g] : []).filter((t) => valid.has(t)))];
        if (SINGLE_CATS.has(g)) list.splice(1);   // «один»: лишнее отрезаем
        if (list.length) env[g] = list;
    }
    st.env = env;
    st.envPins = cleanPins(st.envPins, st.env);
    normBans(st);   // баны — после своих чипов и «Сцены»: ссылаются на них
    normalizePresets();   // пресеты рандома (этап 18б): только существующие категории

    // Персонажи сцены: список из 2–5 карточек. Старые слоты A/B/C (до этапа 7) переезжают в список один раз;
    // сами `slots` остаются нетронутыми (на случай отката на прошлую версию)
    const ids = new Set((getSettings().characters || []).map((c) => c.id));
    if (!Array.isArray(st.chars)) {
        const old = st.slots || {};
        st.chars = [old.A || {}, old.B || {}];
        if (old.C && old.C.src) st.chars.push(old.C);
    }
    st.chars = st.chars.slice(0, MAX_CHARS).map((raw) => {
        const v = { ...emptyChar(), ...(raw || {}) };
        if (!['', 'char', 'text'].includes(v.src)) v.src = '';
        if (v.src === 'char' && !ids.has(v.charId)) {   // удалённого персонажа убираем
            v.src = '';
            v.charId = '';
        }
        if (!['m', 'f', 'x', 'p', ''].includes(v.gender)) v.gender = '';
        v.text = String(v.text || '');
        v.name = String(v.name || '');
        // карточка с персонажем без имени: подставить его имя, если оно латиницей
        if (v.src === 'char' && !v.name.trim()) v.name = latinName((getSettings().characters || []).find((c) => c.id === v.charId)?.name);
        let rawSel = raw && raw.sel;
        let rawGrp = raw && raw.grp;
        if (migrate12) {
            if (rawSel) {
                rawSel = { ...rawSel };
                for (const [from, to] of Object.entries(RENAMED_CATS)) if (rawSel[from]) { rawSel[to] = [...(rawSel[to] || []), ...rawSel[from]]; delete rawSel[from]; }
                for (const [from, to, tags] of MOVED_TAGS) {
                    const hit = (Array.isArray(rawSel[from]) ? rawSel[from] : []).filter((t) => tags.includes(t));
                    if (!hit.length) continue;
                    rawSel[from] = rawSel[from].filter((t) => !tags.includes(t));
                    rawSel[to] = [...(rawSel[to] || []), ...hit];
                }
            }
            if (rawGrp) {
                rawGrp = { ...rawGrp };
                for (const [from, to] of Object.entries(RENAMED_CATS)) if (rawGrp[from]) { rawGrp[to] = true; delete rawGrp[from]; }
            }
        }
        v.sel = normSel(rawSel);
        v.pins = cleanPins(raw && raw.pins, v.sel);
        v.lock = Boolean(raw && raw.lock);
        v.open = raw && typeof raw.open === 'boolean' ? raw.open : undefined;
        v.grp = {};
        for (const g of Object.keys(data.detGroups)) if (rawGrp && rawGrp[g]) v.grp[g] = true;
        return v;
    });
    while (st.chars.length < MIN_CHARS) st.chars.push(emptyChar());
    st.v12 = true;

    // Действия раздела «Взаимодействие»: { g: категория, t: тег, who: [номера карточек], whom: [...] }. Участники — это номера карточек персонажей
    const nCards = st.chars.length;
    const cleanIdx = (arr) => [...new Set((Array.isArray(arr) ? arr : []).filter((i) => Number.isInteger(i) && i >= 0 && i < nCards))];
    const seenAct = new Set();
    const acts = [];
    for (const e of Array.isArray(st.acts) ? st.acts : []) {
        if (!e || !data.actGroups[e.g]) continue;
        const valid = new Set([...data.actGroups[e.g].map((a) => a.t), ...(st.customChips[e.g] || [])]);
        const key = `${e.g}|${e.t}`;
        if (!valid.has(e.t) || seenAct.has(key)) continue;
        seenAct.add(key);
        const k = actDefOf(e.g, e.t).k;
        let who = k === 'p' ? [] : cleanIdx(e.who);
        if (k !== 'p' && !who.length) who = [0];
        const whom = k === 'd' ? cleanIdx(e.whom).filter((i) => !who.includes(i)) : [];
        acts.push({ g: e.g, t: e.t, who, whom, ...(e.pin ? { pin: true } : {}) });
    }
    st.acts = acts;
    st.locks = { pose: false, shot: false, env: false, ...(st.locks || {}) };
    delete st.locks.details;   // общих деталей больше нет: замок теперь у каждого персонажа
    delete st.locks.place;     // «Место» заменил раздел «Сцена» с одним замком на весь раздел
    st.comic = st.comic !== false;
}

// ---------- Сборка промта ----------

function splitList(text) {
    return String(text || '').split(',').map((x) => x.trim()).filter(Boolean);
}

function bare(tag) {
    return String(tag).trim().replace(/^[\d.]+::/, '').replace(/::$/, '').toLowerCase();
}

// ----- Веса (этап 14) -----
const W_MIN = 0.5;
const W_MAX = 2;
const W_STEP = 0.1;

function fmtW(w) {
    return String(Math.round(w * 100) / 100);
}

/** Тег уже с весом (из сохранённого персонажа или набранный руками): «1.2::тег::» или «(тег:1.2)». */
function isWeighted(t) {
    const v = String(t).trim();
    return /^-?[\d.]+::.+::$/.test(v) || /^\(.+:-?[\d.]+\)$/.test(v);
}

/** «1.2::тег::» или «(тег:1.2)» → { text, w }; тег без веса → { text, w: 1 }. */
function parseWeighted(raw) {
    const v = String(raw).trim();
    const nai = v.match(/^(-?[\d.]+)::(.+)::$/);
    if (nai) return { text: nai[2].trim(), w: Number(nai[1]) || 1 };
    const sd = v.match(/^\((.+):(-?[\d.]+)\)$/);
    if (sd) return { text: sd[1].trim(), w: Number(sd[2]) || 1 };
    return { text: v, w: 1 };
}

/** Тег без веса, строчными: для сверки «этот тег уже есть» независимо от того, с весом он или без. */
function plainKey(t) {
    return bare(parseWeighted(t).text);
}

function clampW(w) {
    return Math.min(W_MAX, Math.max(W_MIN, Math.round((Number(w) || 1) * 100) / 100));
}

/** Вес тега в блоке (1 — без веса). */
function weightOf(wt, blockKey, tag) {
    const w = Number(wt?.[blockKey]?.[bare(tag)]);
    return Number.isFinite(w) && w >= W_MIN && w <= W_MAX ? w : 1;
}

/** Вес в записи промта: «1.2::тег::» (веса NAI) или «(тег:1.2)»; тумблеры те же, что у «Персонажа». */
function withWeight(text, w, toggles) {
    if (!toggles.weights || Math.abs(w - 1) < 0.001) return text;
    return toggles.naiWeights ? `${fmtW(w)}::${text}::` : `(${text}:${fmtW(w)})`;
}

/** Номер карточки → ключ блока в правках и весах (A → 'a'). */
function blockKeyOf(i) {
    return LETTERS[i].toLowerCase();
}

const INTERACTION_RE = /^(?:[\d.]+::)?(source|target|mutual)#/i;

function interKind(tag) {
    const m = String(tag || '').trim().match(INTERACTION_RE);
    return m ? m[1].toLowerCase() : '';
}

function noInter(list) {
    return list.filter((t) => !String(t).includes('#'));
}

function leadFor(gender) {
    return isGirl(effGender(gender)) ? 'girl' : 'boy';   // пол персонажа в NovelAI: boy / girl
}

/** Без повторов; `source#…` / `target#…` / `mutual#…` остаются только если keepInter (блоки персонажей). */
function cleanTags(list, keepInter = false) {
    const seen = new Set();
    const out = [];
    for (const raw of list) {
        const t = String(raw || '').trim();
        if (!t || (!keepInter && t.includes('#'))) continue;
        const key = t.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(t);
    }
    return out;
}

let getDb = () => null;    // база тегов (её отдаёт index.js), нужна, чтобы собрать теги сохранённого персонажа

function dropCount(tags) {
    return tags.filter((t) => !COUNT_TAGS.has(bare(t)));
}

/** Что карточка (по номеру) кладёт в промт: теги, пол (m/f/x/p/'') и подпись. */
function charInfo(i) {
    const s = getSettings();
    const card = (s.scene.chars || [])[i];
    const none = { tags: [], gender: '', who: '' };
    if (!card || !card.src) return none;

    if (card.src === 'text') {
        return { tags: dropCount(splitList(card.text)), gender: card.gender || '', who: 'свой текст' };
    }

    const c = (s.characters || []).find((x) => x.id === card.charId);
    const db = getDb();
    if (!c || !db) return none;
    try {
        // Теги персонажа — тем же сборщиком, что и в режиме «Персонаж», но по его сохранённой сборке.
        // Одежда по умолчанию и свои «общие» теги (custom) не нужны: об этом заботятся поза и стиль.
        const synth = {
            ...s,
            build: (c.build || []).filter((b) => db.tags.has(b.id)).map((b) => ({ ...b })),
            autoOff: [...(c.autoOff || [])],
            ownTags: c.ownTags || '',
            toggles: { ...s.toggles, clothing: false },
            custom: { place: 'start', text: '' },
            negative: '',
            loadedCharId: c.id,
        };
        const built = buildPrompt(db, synth);
        const fromBuild = built.gender === 'm' ? 'm' : (built.gender === 'f' ? 'f' : '');
        return { tags: dropCount(splitList(built.positive)), gender: c.gender || fromBuild, who: c.name };
    } catch (error) {
        console.error('[Chimera] Не удалось собрать теги персонажа для карточки', LETTERS[i], error);
        return { ...none, who: c.name };
    }
}

/** Нужна ли карточке роль у этой позы: A всегда; B и C — если у позы есть для них роль. У «— пусто —» ролей нет, обязательна только A. */
function roleNeeded(a, i) {
    if (a.empty) return i === 0;
    const shape = poseShape(a);
    return i === 0 || (i === 1 && shape.B) || (i === 2 && shape.C);
}

/** Описание действия: из каталога или «своё» (обычный тег без ролей). k: d — кто → кому, m — взаимное, s — соло, p — просто тег. */
function actDefOf(g, t) {
    return (data.actGroups[g] || []).find((a) => a.t === t) || { t, k: 'p' };
}

/** Действия, которые идут в промт: режим «Конструктор», видимые категории. */
function activeActs() {
    const st = getSettings().scene;
    if (st.pmode === 'premade') return [];
    return (st.acts || []).filter((e) => !isHidden(e.g)).map((e) => ({ e, def: actDefOf(e.g, e.t) }));
}

/** Выбранные детали персонажа по порядку категорий как пары [категория, тег]; скрытые категории пропускаем. */
function visibleDetailEntries(card) {
    const out = [];
    for (const g of Object.keys(data.detGroups)) {
        if (isHidden(g)) continue;
        for (const t of card?.sel?.[g] || []) out.push([g, t]);
    }
    return out;
}

/** Выбранные детали персонажа по порядку категорий; скрытые категории пропускаем. */
function visibleDetails(card) {
    return visibleDetailEntries(card).map(([, t]) => t);
}

function emptyBuilt(s) {
    return {
        scene: true,
        parts: [],
        positive: '',
        negative: withSafeNegative(s.negative),
        negAlways: ANTI_CHILD_NEG,
        count: 0,
        own: [],
        charIds: [],
        removed: 0,
        warnings: [],
        nai: null,
        rows: [],
        cardRoles: LETTERS.map(() => ''),
        summary: '',
        sceneInfo: null,
    };
}

/**
 * Собрать промт сцены по текущему выбору.
 * Блок персонажа: имя, пол и adult, теги карточки (внешность), его выбранные детали по порядку категорий, теги роли позы и взаимодействия — в самом конце.
 * @returns {{ scene: true, parts: {key:string,label:string,who:string,lead:string,tags:string[]}[], positive: string, negative: string,
 *             negAlways: readonly string[], count: number, own: [], charIds: string[], removed: number,
 *             warnings: string[], nai: {base:string, chars:string[]}|null, sceneInfo: object|null }}
 */
export function buildScene() {
    const s = getSettings();
    const st = s.scene;
    const builder = st.pmode !== 'premade';   // «Конструктор»: поза без готовых тегов, всё из тела персонажей и раздела «Взаимодействие»
    if (!data || (!builder && !data.poses[st.pose])) return emptyBuilt(s);

    const a = builder ? BLANK : data.poses[st.pose];

    // «Сцена»: сеттинг, локация, обстановка, атмосфера (в этом порядке); скрытая категория в промте не участвует
    const env = {};
    for (const g of Object.keys(data.envGroups)) env[g] = isHidden(g) ? [] : (st.env?.[g] || []);
    // Камера (этап 15): чипы «Ракурса» и «Крупности плана»; ничего не выбрано — кадр берётся из готовой позы. Место позы они не гасят
    const camTags = CAM_NAMES.flatMap((g) => env[g] || []);
    const shotTags = camTags.length ? camTags : (a.cam || []);
    const envTags = Object.entries(env).filter(([g]) => !CAM_NAMES.includes(g)).flatMap(([, list]) => list);
    // Место позы: выбран хоть один чип «Сцены» — место позы не используется; пусто — место позы, а если его нет, у готовых поз спальня (у «— пусто —» ничего)
    const placeTags = envTags.length ? [] : (a.place && a.place.length ? a.place : (a.empty ? [] : (data.fallbackPlace || [])));

    const shape = poseShape(a);
    const split = s.sceneSplit !== false;
    const sh = a.sh || [];
    const cards = st.chars || [];

    // Действия «Взаимодействия»: общий тег идёт в общий блок, а source# / target# / mutual# — в блоки участников
    const acts = builder ? activeActs() : [];
    const isActor = (i) => acts.some(({ e }) => e.who.includes(i) || e.whom.includes(i));
    const actCommon = acts.flatMap(({ def }) => [def.t, ...(def.x || [])]);
    const actOwn = (i) => acts.flatMap(({ e, def }) => (def.k === 's' && e.who.includes(i) ? [def.t, ...(def.x || [])] : []));   // соло: обычные теги в блок того, кто делает
    const actInter = (i) => acts.flatMap(({ e, def }) => {
        if (def.k === 'd') return [...(e.who.includes(i) ? [`source#${def.i}`] : []), ...(e.whom.includes(i) ? [`target#${def.i}`] : [])];
        if (def.k === 'm') return e.who.includes(i) && def.i ? [`mutual#${def.i}`] : [];
        return [];
    });
    // Роль считается из действий: актив (делает), пассив (ему делают), обоюдно (и то и другое или взаимное), иначе просто в кадре
    const derivedRole = (i) => {
        const dir = acts.filter(({ def }) => def.k === 'd');
        const src = dir.some(({ e }) => e.who.includes(i));
        const tgt = dir.some(({ e }) => e.whom.includes(i));
        const mut = acts.some(({ e, def }) => def.k === 'm' && e.who.includes(i));
        if ((src && tgt) || (mut && !src && !tgt)) return 'обоюдно';
        return src ? 'актив' : (tgt ? 'пассив' : 'в кадре');
    };
    const free = Boolean(a.empty);   // «— пусто —»: у позы нет ролей, в сцене те, кого ты заполнила или кому выбрала детали

    // Кто в сцене: A всегда; B и C — если у позы есть для них роль; остальные — только заполненные карточки
    // или те, кому выбраны детали (в видимых категориях)
    const cast = [];
    for (let i = 0; i < MAX_CHARS; i++) {
        const entries = visibleDetailEntries(cards[i]);
        const details = entries.map(([, t]) => t);
        if (!roleNeeded(a, i) && !cardFilled(cards[i]) && !details.length && !isActor(i)) continue;
        const info = charInfo(i);
        const role = free ? 'free' : (i === 0 ? (shape.B ? 'source' : 'solo') : (i === 1 && shape.B ? 'target' : (i === 2 && shape.C ? 'third' : 'extra')));
        cast.push({ i, letter: LETTERS[i], role, ...info, eg: effGender(info.gender), custom: String(cards[i]?.name || '').trim(), details, entries });
    }
    const roleChars = cast.filter((p) => p.role !== 'extra');

    // Теги количества по полу тех, кто в сцене: сначала парни, потом девушки; solo — когда человек один
    const boys = cast.filter((p) => !isGirl(p.eg)).length;
    const girls = cast.length - boys;
    const countTag = (n, one, many) => (n === 1 ? `1${one}` : `${n}${many}`);
    const countTags = [...(boys ? [countTag(boys, 'boy', 'boys')] : []), ...(girls ? [countTag(girls, 'girl', 'girls')] : [])];
    // NSFW в основе: «всегда» / «никогда» / «авто» (готовая поза или выбрано действие из групп «Интим» и «Особое»)
    const nsfwMode = ['always', 'never'].includes(st.nsfw) ? st.nsfw : 'auto';
    const nsfwOn = nsfwMode === 'always' || (nsfwMode === 'auto' && (!builder || acts.some(({ e }) => data.adultCats.has(e.g))));
    const baseRest = (a.one
        ? ['nsfw', 'explicit', 'uncensored']
        : data.base.filter((t) => !/^\d+(boys?|girls?)$/.test(t) && t !== 'solo' && !(a.soft && t === 'sex'))).filter((t) => nsfwOn || !NSFW_TAGS.includes(t));
    const base = [...countTags, ...(cast.length === 1 ? ['solo'] : []), ...(a.one && !girls ? ['male focus'] : []), ...baseRest];

    // Комикс: у позы с сюжетом страница рисуется одной картинкой, панели — кадры сюжета
    const comicOn = st.comic !== false && hasStory(a);
    const nameOf = (p) => p.custom || `character ${p.letter}`;          // в комиксе имя нужно всегда: на него ссылаются панели
    const nameTags = (p) => (comicOn ? [nameOf(p)] : (p.custom ? [p.custom] : []));
    const joinNames = (list) => (list.length < 2 ? (list[0] || '') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
    let panelRemoved = 0;
    let comicTags = [];
    if (comicOn) {
        const groupRoles = joinNames(roleChars.map(nameOf));             // в панелях — те, у кого есть роль в сюжете
        const byLetter = (l) => cast.find((p) => p.letter === l && p.role !== 'extra');
        const whoFor = (w) => ((w === 'A' || w === 'B' || w === 'C') && byLetter(w) ? nameOf(byLetter(w)) : groupRoles);
        const panels = a.story.map(([who, text], i) => {
            const raw = `panel ${i + 1}: ${whoFor(who)}, ${text}`;
            const safe = stripUnsafeText(raw);
            panelRemoved += raw.split(',').length - safe.split(',').length;
            return safe;
        });
        // остальные (без роли) упоминаются только здесь, в строке «одни и те же персонажи»
        const words = ['', 'one', 'two', 'three', 'four', 'five'];
        const preface = cast.length === 1
            ? `the same character in every panel: ${nameOf(cast[0])}`
            : `the same ${words[cast.length]} characters in every panel: ${joinNames(cast.map(nameOf))}`;
        comicTags = [preface, ...panels];
    }

    // Общий блок: основа (с тегами количества), общие теги позы, общие теги действий, (комикс: раскладка), место позы (если «Сцена» пуста), сеттинг/локация/обстановка/атмосфера, ракурс (в комиксе его задаёт кадр), кадры.
    // Взаимодействия (#) уходят в блоки персонажей
    const mutual = [...sh, ...cast.flatMap((p) => p.details)].filter((t) => interKind(t) === 'mutual');
    const comicHead = comicOn ? ['comic', `${a.story.length} panels`, ...(a.layout || []), 'narrow gutters'] : [];
    const comicTail = comicOn ? ['consistent character design', 'same characters in every panel', 'consistent faces', 'no text'] : [];
    const common = { key: 'common', label: comicOn ? 'общее · комикс' : 'общее', who: '', lead: '',
        tags: [...base, ...noInter(sh), ...actCommon, ...comicHead, ...placeTags, ...noInter(envTags), ...(comicOn ? [] : shotTags), ...comicTags, ...comicTail] };

    // Теги роли позы идут в самом конце блока. Взаимодействия `mutual#` встают в блоки всех, у кого есть роль (или «свободны» в пустой позе)
    const roleTags = (p) => {
        if (p.role === 'source' || p.role === 'solo') return [...(a.top || []), ...mutual];
        if (p.role === 'target') return [...(a.bot || []), ...mutual];
        if (p.role === 'third') return [...(a.third || []), ...mutual];
        if (p.role === 'free') return [...actOwn(p.i), ...mutual, ...actInter(p.i)];   // взаимодействия — в самом конце блока
        return [];   // без роли: просто присутствует в кадре
    };
    const ROLE_LABEL = { source: 'актив (source)', solo: 'персонаж', target: 'пассив (target)', third: 'третий', extra: 'без роли', free: 'персонаж' };
    // [имя] → пол/adult (+ futanari / pussyboy) → теги карточки (внешность) → детали этого персонажа по порядку категорий → роль позы → взаимодействия
    const people = cast.map((p) => ({
        key: p.letter.toLowerCase(),
        label: ROLE_LABEL[p.role] + (cast.length > 2 || p.role === 'free' ? ` · ${p.letter}` : ''),
        who: p.who,
        gender: p.eg,
        tags: [...nameTags(p), adultFor(p.eg), ...(p.eg === 'x' ? ['futanari'] : (p.eg === 'p' ? ['pussyboy'] : [])), ...p.tags, ...p.details, ...roleTags(p)],
    }));

    // Защита: теги про возраст вычищаются из каждого блока
    let removed = panelRemoved;
    const clean = (tags, keepInter) => {
        const safe = stripUnsafeTags(cleanTags(tags, keepInter));
        removed += safe.removed;
        return safe.tags;
    };
    const commonAuto = clean(common.tags, false);
    const personAuto = people.map((p) => clean(p.tags, true));
    // Ручные правки поверх сборки: убранные теги остаются убранными, добавленные — в конец блока; возрастные теги вычищаются снова
    // adult в блоке персонажа вшит: убрать его правкой нельзя (protect)
    const edited = (key, auto, keepInter, protect = []) => {
        const e = st.edits && st.edits[key];
        if (!e || (!e.add.length && !e.del.length)) return auto;
        const keep = new Set(protect.map(tagKey));
        const del = new Set(e.del.map(tagKey).filter((k) => !keep.has(k)));
        const out = [...auto.filter((t) => !del.has(tagKey(t))), ...e.add];
        const safe = stripUnsafeTags(cleanTags(out, keepInter));
        removed += safe.removed;
        return safe.tags;
    };
    const commonPlain = edited('common', commonAuto, false);
    const personPlain = people.map((p, i) => edited(p.key, personAuto[i], true, [adultFor(p.eg)]));
    // Веса (этап 14) вшиваются в блок после правок и вычистки возраста. Без веса остаются теги с `#`, с готовым весом (из сохранённого персонажа) и без записи в st.wt
    const weighted = (key, tags) => tags.map((t) => (String(t).includes('#') || isWeighted(t) ? t : withWeight(t, weightOf(st.wt, key, t), s.toggles)));
    const commonTags = weighted('common', commonPlain);
    const personBlocks = people.map((p, i) => ({ key: p.key, label: p.label, who: p.who, lead: leadFor(p.gender), tags: weighted(p.key, personPlain[i]) }));

    // Склеенный промт (Наистера, таверна, разбивка выключена): общее первым, потом персонажи; `#`-тегов и boy/girl нет
    const seen = new Set();
    const flat = [];
    for (const tags of [commonTags, ...personBlocks.map((p) => noInter(p.tags))]) {
        for (const t of tags) {
            const k = t.toLowerCase();
            if (seen.has(k)) continue;
            seen.add(k);
            flat.push(t);
        }
    }

    // Что показываем в карточке: при разбивке — как увидит NovelAI (с boy/girl и #-тегами), иначе — склейка по блокам
    // auto — что собрала сборка до твоих правок (то, с чем сравнивается поле правки), edit — правки блока
    const parts = [
        { ...common, tags: commonTags, auto: commonAuto, edit: (st.edits && st.edits.common) || null },
        ...personBlocks.map((p, i) => (split
            ? { ...p, auto: personAuto[i], edit: (st.edits && st.edits[p.key]) || null }
            : { ...p, lead: '', tags: noInter(p.tags), auto: noInter(personAuto[i]), edit: (st.edits && st.edits[p.key]) || null })),
    ];

    // Список «Теги» (14б): каждый тег промта строкой. Чип из категории (деталь, действие, «Сцена») — с управлением, остальное — серая строка «авто»
    const origin = { common: new Map() };
    for (const [g, list] of Object.entries(env)) for (const t of list) origin.common.set(bare(t), { owner: ENV_OWNER, group: g, text: t });
    for (const { e } of acts) origin.common.set(bare(e.t), { owner: ACT_OWNER, group: e.g, text: e.t });
    for (const p of cast) {
        const m = new Map();
        for (const [g, t] of p.entries) m.set(bare(t), { owner: p.i, group: g, text: t });
        for (const { e, def } of acts) if (def.k === 's' && e.who.includes(p.i)) m.set(bare(def.t), { owner: ACT_OWNER, group: e.g, text: e.t });
        origin[blockKeyOf(p.i)] = m;
    }
    const rowItems = (blockKey, lead, plain) => {
        const items = lead ? [{ kind: 'auto', text: lead }] : [];
        for (const t of plain) {
            const o = origin[blockKey]?.get(bare(t));
            if (!o) {
                items.push({ kind: 'auto', text: t });
                continue;
            }
            const inter = String(t).includes('#');
            items.push({ kind: 'chip', text: t, owner: o.owner, group: o.group, chip: o.text, weightable: !inter && !isWeighted(t), w: weightOf(st.wt, blockKey, t) });
        }
        return items;
    };
    const rows = [
        { block: 'common', title: 'Общее', items: rowItems('common', '', commonPlain) },
        ...personBlocks.map((p, i) => ({ block: p.key, title: charTitle(cast[i].i), items: rowItems(p.key, split ? p.lead : '', split ? personPlain[i] : noInter(personPlain[i])) })),
    ];

    const warnings = [];
    if (girls && !free) warnings.push('Готовые позы написаны для пар ♂♂: в смешанных составах теги роли могут не подходить');
    if (cast.length > roleChars.length) {
        warnings.push(`У этой позы роли только для ${roleChars.length === 1 ? 'одного' : (roleChars.length === 2 ? 'первых двух' : 'первых трёх')} — остальные просто присутствуют в кадре`);
    }
    if (comicOn) {
        const unnamed = cast.filter((p) => !p.custom);
        if (unnamed.length) warnings.push(`Карточки без «Имени в промте» (${unnamed.map((p) => p.letter).join(', ')}) в панелях называются ${unnamed.map((p) => `«character ${p.letter}»`).join(', ')} — впиши имена латиницей`);
    }

    // Чьи это картинки: персонажи из карточек, которые реально участвуют в сцене
    const charIds = [...new Set(cast
        .map((p) => cards[p.i])
        .filter((v) => v && v.src === 'char' && v.charId)
        .map((v) => v.charId))];

    // Для интерфейса: роль каждой карточки и строка «В сцене: …»
    const roleShort = { source: 'актив', solo: 'персонаж', target: 'пассив', third: 'третий', extra: 'без роли', free: 'в кадре' };
    const cardRoles = LETTERS.map((_, i) => { const p = cast.find((x) => x.i === i); return p ? (p.role === 'free' ? derivedRole(p.i) : roleShort[p.role]) : 'не в сцене'; });
    const summary = `В сцене: ${[boys ? plural(boys, 'парень', 'парня', 'парней') : '', girls ? plural(girls, 'девушка', 'девушки', 'девушек') : ''].filter(Boolean).join(', ')} → ${countTags.join(', ')}`;

    const plus = new Set(flat.map(bare));
    const negKept = splitList(s.negative).filter((t) => !plus.has(bare(t)));

    return {
        scene: true,
        parts,
        positive: flat.join(', '),
        // NovelAI напрямую: base_caption + по блоку на персонажа (стиль gen.js добавит в базу)
        nai: split ? { base: commonTags.join(', '), chars: personBlocks.map((p) => [p.lead, ...p.tags].join(', ')) } : null,
        rows,
        negative: withSafeNegative(negKept.join(', ')),
        negAlways: ANTI_CHILD_NEG,
        count: flat.length,
        own: [],
        charIds,
        removed,
        warnings,
        cardRoles,
        summary,
        sceneInfo: { mode: builder ? 'builder' : 'premade', pose: builder ? '' : st.pose, acts: acts.map(({ e }) => ({ g: e.g, t: e.t, who: e.who, whom: e.whom })), shot: camTags.join(', '), env: Object.fromEntries(Object.entries(env).filter(([g]) => !CAM_NAMES.includes(g))), charDetails: Object.fromEntries(cast.map((p) => [p.letter, p.details])), chars: charIds, comic: comicOn ? a.story.length : 0 },
    };
}

/** Для блока генерации: промт сцены. */
export function currentSceneBuilt() {
    return buildScene();
}

// ---------- Экран режима ----------

let col = null;       // левая колонка: разделы персонажей, «Поза и кадр», «Атмосфера»
let pEdit = false;     // включён режим «Править» на карточке промта
let side = null;      // кусок правой колонки: промт сцены
let tagsEl = null;    // кусок правой колонки под блоком генерации: список «Теги»
let chipQuery = '';   // что набрано в поиске по чипам (не сохраняется)
const HISTORY_MAX = 20;
const history = [];   // снимки для «Назад»; лежат в памяти и сбрасываются перезагрузкой страницы
let onSceneChange = () => {};
let renderedOnce = false;
let libOpen = false;      // открыта ли «Библиотека поз»
let chipEditor = null;    // где открыт ввод своего чипа: { owner, group } (null — нигде)
let secMenuOpen = false;  // открыто ли меню «Разделы» (категории)

const POSE_SEC = { id: 'pose', title: 'Поза', en: 'POSE' };   // видна только в режиме «Готовая поза»; кадр теперь в «Сцене»
const ACT_SEC = { id: 'act', title: 'Взаимодействие', en: 'INTERACTION' };
const ENV_SEC = { id: 'env', title: 'Сцена', en: 'SCENE' };

function st() {
    return getSettings().scene;
}

/** Раздел «Поза и кадр» / «Атмосфера» развёрнут: по умолчанию оба свёрнуты. */
function isSecOpen(id) {
    return Boolean(st().ui.open[id]);
}

/** Раздел персонажа развёрнут: пока не трогала — открыт только первый. */
function isCharOpen(i) {
    const v = st().chars[i]?.open;
    return v === undefined ? i === 0 : Boolean(v);
}

/** Какой «хозяин» у блока категорий: номер персонажа или 'env' (раздел «Сцена»). */
function ownerOf(el) {
    return el.dataset.owner === ENV_OWNER || el.dataset.owner === ACT_OWNER ? el.dataset.owner : Number(el.dataset.owner);
}

/** Встроенные чипы категории (деталей персонажа или раздела «Сцена»). */
function builtinOf(group) {
    return data.detGroups[group] || data.envGroups[group] || (data.actGroups[group] || []).map((a) => a.t);
}

/** Что выбрано в категории у хозяина блока (копия, можно менять). */
function getSel(owner, group) {
    if (owner === ACT_OWNER) return st().acts.filter((e) => e.g === group).map((e) => e.t);
    if (owner === ENV_OWNER) return [...(st().env[group] || [])];
    return [...(st().chars[owner]?.sel?.[group] || [])];
}

/** Ключи блоков, где живёт вес чипа этого хозяина (действие — в общем блоке и у каждого персонажа: соло-действие дублируется в блок того, кто делает). */
function weightBlocks(owner) {
    if (owner === ENV_OWNER) return ['common'];
    if (owner === ACT_OWNER) return ['common', ...LETTERS.map((_, i) => blockKeyOf(i))];
    return [blockKeyOf(owner)];
}

/** Забыть вес снятого чипа: вернёшь его — он придёт без веса. */
function dropWeights(owner, tag) {
    const k = bare(tag);
    for (const b of weightBlocks(owner)) {
        if (st().wt?.[b]?.[k] === undefined) continue;
        delete st().wt[b][k];
        if (!Object.keys(st().wt[b]).length) delete st().wt[b];
    }
}

/** Закрепы чипов категории у хозяина блока (копия). */
function getPins(owner, group) {
    if (owner === ACT_OWNER) return st().acts.filter((e) => e.g === group && e.pin).map((e) => e.t);
    if (owner === ENV_OWNER) return [...(st().envPins[group] || [])];
    return [...(st().chars[owner]?.pins?.[group] || [])];
}

function setPins(owner, group, list) {
    if (owner === ACT_OWNER) {
        const keep = new Set(list);
        for (const e of st().acts) {
            if (e.g !== group) continue;
            if (keep.has(e.t)) e.pin = true;
            else delete e.pin;
        }
        return;
    }
    const holder = owner === ENV_OWNER ? st().envPins : (st().chars[owner] && (st().chars[owner].pins = st().chars[owner].pins || {}));
    if (!holder) return;
    if (list.length) holder[group] = list;
    else delete holder[group];
}

function setSel(owner, group, list) {
    if (SINGLE_CATS.has(group) && list.length > 1) list = list.slice(-1);   // «один»: новый чип вытесняет прежний
    // что снято, у того уходят вес и закреп
    const was = getSel(owner, group);
    const now = new Set(list);
    for (const t of was) if (!now.has(t)) dropWeights(owner, t);
    if (owner !== ACT_OWNER) {
        const pins = getPins(owner, group).filter((t) => now.has(t));
        if (pins.length !== getPins(owner, group).length) setPins(owner, group, pins);
    }
    if (owner === ACT_OWNER) {
        // выбрали чип — появилось действие (по умолчанию A → B, взаимное — A и B, соло — A); сняли — убрали; участники остальных не меняются
        const cur = st().acts.filter((e) => e.g === group);
        const kept = new Set(list);
        st().acts = st().acts.filter((e) => e.g !== group || kept.has(e.t));
        for (const t of list) {
            if (cur.some((e) => e.t === t)) continue;
            const k = actDefOf(group, t).k;
            const n = st().chars.length;
            st().acts.push({ g: group, t, who: k === 'p' ? [] : (k === 'm' ? [0, 1].filter((i) => i < n) : [0]), whom: k === 'd' && n > 1 ? [1] : [] });
        }
        return;
    }
    if (owner === ENV_OWNER) {
        if (list.length) st().env[group] = list;
        else delete st().env[group];
        return;
    }
    const card = st().chars[owner];
    if (!card) return;
    if (!card.sel) card.sel = {};
    if (list.length) card.sel[group] = list;
    else delete card.sel[group];
}

function isGroupOpen(owner, group) {
    if (owner === ENV_OWNER || owner === ACT_OWNER) return Boolean(st().ui.groups[group]);
    return Boolean(st().chars[owner]?.grp?.[group]);
}

function setGroupOpen(owner, group, open) {
    if (owner === ENV_OWNER || owner === ACT_OWNER) {
        st().ui.groups[group] = open;
        return;
    }
    const card = st().chars[owner];
    if (!card) return;
    if (!card.grp) card.grp = {};
    if (open) card.grp[group] = true;
    else delete card.grp[group];
}

/** Сколько всего выбрано в категории у всех персонажей (цифра в меню «Разделы»). */
function totalSel(group) {
    if (data.actGroups[group]) return st().acts.filter((e) => e.g === group).length;
    if (data.envGroups[group]) return st().env[group]?.length || 0;
    return st().chars.reduce((sum, c) => sum + (c.sel?.[group]?.length || 0), 0);
}

function customList(group) {
    return st().customChips[group] || [];
}

function filteredPoses() {
    const { cat, q } = st();
    const query = normQuery(q);
    const hit = (n) => !query || data.hay.get(n).includes(query);
    // «— пусто —» стоит первой и от категории не зависит (поиск сужает список, как и остальные позы)
    const blank = data.names.filter((n) => data.poses[n].empty && hit(n));
    const rest = data.names.filter((n) => !data.poses[n].empty && (cat === 'all' || data.poses[n].c === cat) && hit(n) && matchPoseFilters(data.pf.get(n), st().pf));
    return [...blank, ...rest];
}

function poseButton(name) {
    const a = data.poses[name];
    const mark = a.mod === 'edited' ? '<span class="chm-pose-badge">изм.</span>' : (a.mod === 'copy' ? '<span class="chm-pose-badge">моя</span>' : '');
    const badge = a.third ? '<span class="chm-pose-badge">3 перс.</span>' : (a.one ? '<span class="chm-pose-badge">соло</span>' : '');
    const on = name === st().pose;
    return `<button type="button" class="chm-pose${on ? ' chm-active' : ''}" data-pose="${escapeHtml(name)}" role="option" aria-selected="${on}"><span class="chm-pose-name">${escapeHtml(name)}</span>${mark}${badge}<span class="chm-pose-edit" role="button" tabindex="0" title="Править позу" aria-label="Править позу"><i class="fa-solid fa-pen"></i></span></button>`;
}

/** Активная поза в видимой части списка (вручную: scrollIntoView прокручивает ВСЕ родительские контейнеры). */
function scrollActivePose() {
    const box = col?.querySelector('.chm-scene-poses');
    const act = box?.querySelector('.chm-pose.chm-active');
    if (!box || !act) return;
    if (act.offsetTop < box.scrollTop) box.scrollTop = act.offsetTop;
    else if (act.offsetTop + act.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = act.offsetTop + act.offsetHeight - box.clientHeight;
}

// ----- Фильтры поз (этап 18а) -----

let pfOpen = false;

function pfBodyHtml() {
    const sel = new Set(st().pf);
    const chip = (id, label) => `<button type="button" class="chm-chip chm-pf-chip${sel.has(id) ? ' chm-active' : ''}" data-pf="${escapeHtml(id)}" aria-pressed="${sel.has(id)}">${escapeHtml(label)}</button>`;
    const groups = POSE_FILTER_GROUPS.map((g) => `<div class="chm-pf-group"><span class="chm-mono-label">${g.label}</span><div class="chm-pf-chips">${g.items.map((it) => chip(it.id, it.label)).join('')}</div></div>`);
    if (data.pfOwn.length) groups.push(`<div class="chm-pf-group"><span class="chm-mono-label">${OWN_LABEL}</span><div class="chm-pf-chips">${data.pfOwn.map((o) => chip(o.id, o.label)).join('')}</div></div>`);
    return groups.join('');
}

function renderPf() {
    const root = col?.querySelector('.chm-pf');
    if (!root || !data) return;
    const n = st().pf.length;
    const toggle = root.querySelector('.chm-pf-toggle');
    toggle.textContent = n ? `Фильтры · ${n}` : 'Фильтры';
    toggle.classList.toggle('chm-active', n > 0);
    toggle.setAttribute('aria-expanded', String(pfOpen));
    root.querySelector('.chm-pf-reset').hidden = !n;
    const body = root.querySelector('.chm-pf-body');
    body.hidden = !pfOpen;
    if (pfOpen) body.innerHTML = pfBodyHtml();
}

/** Фильтры или категория поменялись: если выбранной позы нет в списке, встаёт первая из списка (как при смене категории). */
function afterPoseFilterChange() {
    const s = st();
    const list = filteredPoses();
    if (list.length && !list.includes(s.pose)) s.pose = list.find((n) => !data.poses[n].empty) || list[0];
    renderPoseList();
    updatePoseLabel();
    renderChars();
    renderComicRow();
    save();
}

function renderPoseList() {
    if (!col) return;
    const list = filteredPoses();
    const real = list.filter((n) => !data.poses[n].empty).length;
    const box = col.querySelector('.chm-scene-poses');
    box.innerHTML = list.map(poseButton).join('') || `<div class="chm-prompt-empty">// ${st().pf.length ? 'Под такие фильтры поз нет' : 'ничего не нашла — попробуй короче или по-английски'}</div>`;
    renderPf();
    const total = data.counts[st().cat] ?? data.counts.all;
    col.querySelector('.chm-scene-shown').textContent = real === total ? `${total}` : `${real} из ${total}`;
    scrollActivePose();
}

function updatePoseLabel() {
    const el = col?.querySelector('.chm-pose-current-name');
    if (!el) return;
    el.textContent = st().pose;
    el.parentElement.title = st().pose;
    // выбранная категория видна на поле: она сужает «Случайную сцену» и ‹ ›
    const chip = col.querySelector('.chm-pose-filter');
    if (chip) {
        const cat = CATS.find((c) => c.id === st().cat);
        const parts = [];
        if (st().cat !== 'all' && cat) parts.push(cat.label);
        if (st().pf.length) parts.push(`Фильтры · ${st().pf.length}`);
        chip.hidden = !parts.length;
        chip.textContent = parts.length ? `${parts.join(' · ')} ✕` : '';
    }
}

// ----- «Детали»: группы-категории и чипы со своим «＋» -----

function chipHtml(text, group, custom, chosen) {
    const on = chosen.has(text);
    const direct = isChipBanned(group, text);
    const banned = direct || isCatBanned(group);
    let title = 'Правый клик (долгий тап) — в бан';
    if (direct) title = 'В бане: рандом не берёт. Клик выберет, правый клик вернёт в рандом';
    else if (banned) title = 'Вся категория в бане: рандом не берёт, руками выбрать можно';
    const main = `<button type="button" class="chm-det${custom ? ' chm-custom' : ''}${on ? ' chm-active' : ''}${banned ? ' chm-banned' : ''}" data-d="${escapeHtml(text)}" aria-pressed="${on}" title="${escapeHtml(title)}">${escapeHtml(text)}</button>`;
    if (!custom) return main;
    return `<span class="chm-det-wrap">${main}<button type="button" class="chm-det-x" data-group="${escapeHtml(group)}" data-d="${escapeHtml(text)}" title="Удалить свой тег" aria-label="Удалить свой тег ${escapeHtml(text)}">✕</button></span>`;
}

function chipEditorHtml(owner, group) {
    return `<span class="chm-det-edit" data-owner="${owner}" data-group="${escapeHtml(group)}">
        <input type="text" class="text_pole chm-det-input" placeholder="свой тег…" maxlength="80" spellcheck="false" autocomplete="off" aria-label="Свой тег">
        <button type="button" class="chm-det-ok" title="Сохранить">✓</button>
        <button type="button" class="chm-det-cancel" title="Отмена">✕</button>
    </span>`;
}

function chipsBodyHtml(owner, group) {
    const chosen = new Set(getSel(owner, group));
    const builtin = builtinOf(group);
    const own = customList(group);
    const editing = chipEditor && chipEditor.owner === owner && chipEditor.group === group;
    const add = editing
        ? chipEditorHtml(owner, group)
        : `<button type="button" class="chm-det chm-det-add" title="${data.actGroups[group] ? 'Свой тег идёт в общий блок без ролей' : 'Добавить свой тег'}">＋</button>`;
    return `<div class="chm-scene-chips">
            ${builtin.map((d) => chipHtml(d, group, false, chosen)).join('')}
            ${own.map((d) => chipHtml(d, group, true, chosen)).join('')}
            ${add}
        </div>
        ${builtin.length || own.length ? '' : '<div class="chm-set-hint chm-det-empty">Пока пусто — добавь свой тег кнопкой «＋»</div>'}
        <div class="chm-set-hint chm-det-hint" hidden></div>`;
}

function groupCount(owner, group) {
    const chosen = new Set(getSel(owner, group));
    const all = [...builtinOf(group), ...customList(group)];
    return { n: all.filter((d) => chosen.has(d)).length, total: all.length };
}

/** Три кнопки в шапке категории: 🚫 бан категории, 📌 закрепить выбранное, 🎲 случайно только эту категорию. */
function groupToolsHtml(owner, group) {
    const chosen = getSel(owner, group);
    const pins = new Set(getPins(owner, group));
    const allPinned = chosen.length > 0 && chosen.every((t) => pins.has(t));
    const banned = isCatBanned(group);
    const pinTitle = !chosen.length ? 'Закрепить выбранное — сначала выбери что-нибудь' : (allPinned ? 'Открепить всё в категории' : 'Закрепить выбранное');
    return `
        <button type="button" class="chm-icon-btn chm-cat-ban${banned ? ' chm-active' : ''}" aria-pressed="${banned}" title="${banned ? 'Вернуть категорию в рандом' : 'Бан категории: рандом её не трогает'}"><i class="fa-solid fa-ban"></i></button>
        <button type="button" class="chm-icon-btn chm-cat-pin${allPinned ? ' chm-active' : ''}" aria-pressed="${allPinned}" ${chosen.length ? '' : 'disabled'} title="${pinTitle}"><i class="fa-solid fa-thumbtack"></i></button>
        <button type="button" class="chm-icon-btn chm-cat-dice" title="Случайно только эту категорию"><i class="fa-solid fa-dice"></i></button>`;
}

function groupHtml(owner, group) {
    const open = isGroupOpen(owner, group);
    const { n, total } = groupCount(owner, group);
    return `
        <div class="chm-catbox chm-scene-grp${open ? ' chm-open' : ''}${isCatBanned(group) ? ' chm-cat-banned' : ''}" data-owner="${owner}" data-group="${escapeHtml(group)}"${isHidden(group) ? ' hidden' : ''}>
            <div class="chm-catbox-head">
                <button type="button" class="chm-catbox-toggle" aria-expanded="${open}">
                    <i class="fa-solid fa-chevron-down chm-chev"></i>
                    <span class="chm-catbox-title">${escapeHtml(group)}</span>
                    <span class="chm-catbox-mode">· ${SINGLE_CATS.has(group) ? 'один' : 'мультивыбор'}</span>
                </button>
                <span class="chm-catbox-count${n ? ' chm-has' : ''}">${n ? `${n} / ${total}` : total}</span>
                <span class="chm-catbox-tools">${groupToolsHtml(owner, group)}</span>
            </div>
            <div class="chm-catbox-body">${chipsBodyHtml(owner, group)}</div>
        </div>`;
}

function findGroupEl(owner, group) {
    return [...(col?.querySelectorAll('.chm-scene-grp') || [])].find((x) => x.dataset.owner === String(owner) && x.dataset.group === group);
}

/** Обновить одну категорию у одного хозяина (счётчик и чипы), не трогая остальной экран. */
function renderGroup(owner, group) {
    const el = findGroupEl(owner, group);
    if (!el) return;
    const { n, total } = groupCount(owner, group);
    const count = el.querySelector('.chm-catbox-count');
    count.textContent = n ? `${n} / ${total}` : String(total);
    count.classList.toggle('chm-has', Boolean(n));
    el.classList.toggle('chm-cat-banned', isCatBanned(group));
    const tools = el.querySelector('.chm-catbox-tools');
    if (tools) tools.innerHTML = groupToolsHtml(owner, group);
    el.querySelector('.chm-catbox-body').innerHTML = chipsBodyHtml(owner, group);
    if (chipEditor && chipEditor.owner === owner && chipEditor.group === group) el.querySelector('.chm-det-input')?.focus({ preventScroll: true });
    applySearch();
}

/** Свои чипы общие для категории: появился или пропал чип — обновляем эту категорию у всех персонажей. */
function renderGroupEverywhere(group) {
    for (const el of col?.querySelectorAll('.chm-scene-grp') || []) {
        if (el.dataset.group === group) renderGroup(ownerOf(el), group);
    }
}

function lockBtn(key, title = 'Не менять при «Случайной сцене»') {
    const on = Boolean(st().locks[key]);
    return `<button type="button" class="chm-lock${on ? ' chm-active' : ''}" data-lock="${key}" aria-pressed="${on}" title="${escapeHtml(title)}"><i class="fa-solid ${on ? 'fa-lock' : 'fa-lock-open'}"></i></button>`;
}

// ----- «Персонажи» -----

function charOptions(card) {
    const chars = getSettings().characters || [];
    return `<option value="">пусто</option>`
        + chars.map((c) => `<option value="c:${escapeHtml(c.id)}" ${card.src === 'char' && card.charId === c.id ? 'selected' : ''}>${GENDER_ICON[c.gender] ? `${GENDER_ICON[c.gender]} ` : ''}${escapeHtml(c.name)}</option>`).join('')
        + `<option value="t" ${card.src === 'text' ? 'selected' : ''}>свой текст</option>`;
}

function charTitle(i) {
    const card = st().chars[i];
    let name = '';
    if (card.src === 'char') name = ((getSettings().characters || []).find((c) => c.id === card.charId)?.name || '').trim();
    else if (card.src === 'text') name = String(card.name || '').trim();
    return `Персонаж ${LETTERS[i]}${name ? ` (${name})` : ''}`;
}

/** «Кто»: сохранённый персонаж или свой текст, имя в промте, пол (для текста). */
function whoHtml(i) {
    const card = st().chars[i];
    const text = card.src === 'text';
    return `
        <div class="chm-slot" data-idx="${i}">
            <select class="text_pole chm-slot-src" aria-label="Кто в разделе ${LETTERS[i]}">${charOptions(card)}</select>
            <input type="text" class="text_pole chm-slot-name" placeholder="Имя в промте, например Veyne" value="${escapeHtml(card.name || '')}" spellcheck="false" autocomplete="off" aria-label="Имя в промте">
            <div class="chm-slot-text" ${text ? '' : 'hidden'}>
                <textarea class="text_pole chm-slot-tags" rows="2" placeholder="hadrian vaelmont, wolf ears, short silver-gray hair…" spellcheck="false">${escapeHtml(card.text)}</textarea>
                <div class="chm-set-hint">Впиши готовые теги через запятую</div>
                <select class="text_pole chm-slot-gender" aria-label="Пол">${GENDER_OPTIONS.map(([v, l]) => `<option value="${v}" ${card.gender === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
            </div>
            <div class="chm-set-hint chm-slot-empty" ${card.src ? 'hidden' : ''}></div>
        </div>`;
}

/** Раздел персонажа: заголовок с ролью, замком и ↑ ↓ ✕, внутри «Кто» и 13 категорий деталей именно этого персонажа. */
function charSecHtml(i) {
    const card = st().chars[i];
    const open = isCharOpen(i);
    const last = st().chars.length - 1;
    const groups = Object.keys(data.detGroups).map((g) => groupHtml(i, g)).join('');
    return `
        <section class="chm-sec chm-scene-sec chm-char-sec${open ? ' chm-open' : ''}" data-sec="char" data-idx="${i}">
            <div class="chm-char-headrow">
                <button type="button" class="chm-sec-head" aria-expanded="${open}">
                    <span class="chm-sec-title">${escapeHtml(charTitle(i))}</span>
                    <span class="chm-sec-line"></span>
                    <i class="fa-solid fa-chevron-down chm-chev"></i>
                </button>
                <span class="chm-role-chip"></span>
                <span class="chm-slot-tools">
                    <button type="button" class="chm-lock chm-char-lock${card.lock ? ' chm-active' : ''}" aria-pressed="${Boolean(card.lock)}" title="Не менять при «Случайной сцене»"><i class="fa-solid ${card.lock ? 'fa-lock' : 'fa-lock-open'}"></i></button>
                    <button type="button" class="chm-btn chm-char-up" title="Выше (роли идут по порядку: первый актив, второй пассив)" aria-label="Выше" ${i === 0 ? 'disabled' : ''}>↑</button>
                    <button type="button" class="chm-btn chm-char-down" title="Ниже" aria-label="Ниже" ${i === last ? 'disabled' : ''}>↓</button>
                    ${i >= MIN_CHARS ? '<button type="button" class="chm-btn chm-char-del" title="Убрать персонажа" aria-label="Убрать персонажа">✕</button>' : ''}
                </span>
            </div>
            <div class="chm-sec-body">
                ${whoHtml(i)}
                <div class="chm-scene-groups">${groups}</div>
            </div>
        </section>`;
}

/** Разделы персонажей (по одному на карточку) и кнопка «＋ Добавить персонажа». */
function renderChars() {
    if (!col) return;
    const body = col.querySelector('.chm-slots-body');
    if (!body) return;
    body.innerHTML = st().chars.map((_, i) => charSecHtml(i)).join('');
    renderCharsMeta();
    applySearch();
}

/** Роли на чипах, заголовки разделов, строка «В сцене: …», подсказки пустых карточек и состояние кнопок — по текущей сборке. */
function renderCharsMeta() {
    if (!col || !data) return;
    const built = buildScene();
    col.querySelectorAll('.chm-char-sec').forEach((el) => {
        const i = Number(el.dataset.idx);
        const role = built.cardRoles[i] || '';
        const chip = el.querySelector('.chm-role-chip');
        chip.textContent = role;
        chip.classList.toggle('chm-out', role === 'не в сцене');
        el.querySelector('.chm-sec-title').textContent = charTitle(i);
        const hint = el.querySelector('.chm-slot-empty');
        if (!st().chars[i].src) hint.textContent = role === 'не в сцене' ? 'Пусто — в сцену не попадёт, пока не выберешь персонажа или детали' : 'Пусто — в блоке будут только adult, детали и теги позы';
    });
    const sum = col.querySelector('.chm-chars-summary');
    if (sum) sum.textContent = built.summary;
    const add = col.querySelector('.chm-char-add');
    if (add) add.disabled = st().chars.length >= MAX_CHARS;
}

/** Переключатель комикса: у позы с сюжетом он активен и показывает число кадров; в комиксе «Ракурс» неактивен. */
function renderComicRow() {
    if (!col) return;
    const a = data?.poses[st().pose];
    const story = hasStory(a);
    const on = story && st().comic !== false;
    // комикс бывает только у готовой позы: в «Конструкторе» поза от прошлого выбора не в счёте, камера свободна
    const comicActive = on && st().pmode === 'premade';
    const toggle = col.querySelector('.chm-comic-toggle');
    if (!toggle) return;
    toggle.disabled = !story;
    toggle.checked = on;
    col.querySelector('.chm-comic-count').textContent = story ? plural(a.story.length, 'кадр', 'кадра', 'кадров') : '';
    col.querySelector('.chm-comic-hint').textContent = !story
        ? 'У этой позы нет сюжета — одна картинка'
        : (on ? 'В комиксе ракурс задаёт сам кадр' : '');
    // в комиксе камеру задают сами кадры: категории «Кадра» неактивны
    const cam = col.querySelector('.chm-cam-block');
    if (cam) {
        cam.classList.toggle('chm-cam-off', comicActive);
        cam.querySelector('.chm-cam-hint').textContent = comicActive
            ? 'В комиксе ракурс задаёт сам кадр: выбор здесь не используется'
            : 'Ракурс и крупность плана идут в общий блок. Если ничего не выбрано, кадр берётся из готовой позы';
    }
}

// ----- Разделы -----

function isSecHidden(id) {
    // раздел прячется, когда скрыты все его категории; «Взаимодействие» — ещё и в режиме «Готовая поза»
    if (id === 'pose') return st().pmode !== 'premade';   // в «Конструкторе» позы нет: тело в персонажах, действия во «Взаимодействии»
    if (id === 'env') return Object.keys(data.envGroups).every(isHidden);
    if (id === 'act') return st().pmode === 'premade' || Object.keys(data.actGroups).every(isHidden);
    return false;
}

function sectionHtml(sec, body) {
    const open = isSecOpen(sec.id);
    return `
        <section class="chm-sec chm-scene-sec${open ? ' chm-open' : ''}" data-sec="${sec.id}"${isSecHidden(sec.id) ? ' hidden' : ''}>
            <button type="button" class="chm-sec-head" aria-expanded="${open}">
                <span class="chm-sec-title">${sec.title}</span>
                <span class="chm-sec-line"></span>
                <span class="chm-sec-en">${sec.en}</span>
                <i class="fa-solid fa-chevron-down chm-chev"></i>
            </button>
            <div class="chm-sec-body">${body}</div>
        </section>`;
}

function anyGroupOpen() {
    const cats = Object.keys(data.detGroups).filter((g) => !isHidden(g));
    for (let i = 0; i < st().chars.length; i++) {
        if (isCharOpen(i) && cats.some((g) => isGroupOpen(i, g))) return true;
    }
    if (!isSecHidden('act') && isSecOpen('act') && Object.keys(data.actGroups).some((g) => !isHidden(g) && isGroupOpen(ACT_OWNER, g))) return true;
    return !isSecHidden('env') && isSecOpen('env') && Object.keys(data.envGroups).some((g) => !isHidden(g) && isGroupOpen(ENV_OWNER, g));
}

function anySectionOpen() {
    if (st().chars.some((_, i) => isCharOpen(i))) return true;
    return (!isSecHidden('pose') && isSecOpen('pose')) || (!isSecHidden('act') && isSecOpen('act')) || (!isSecHidden('env') && isSecOpen('env'));
}

/** Подпись кнопки сворачивания — как в «Персонаже»: «Свернуть всё» → «Свернуть разделы» → «Развернуть разделы». */
function renderCollapseLabel() {
    const btn = col?.querySelector('.chm-scene-collapse');
    if (!btn) return;
    if (anyGroupOpen()) btn.innerHTML = '<i class="fa-solid fa-compress"></i> Свернуть всё';
    else if (anySectionOpen()) btn.innerHTML = '<i class="fa-solid fa-angles-up"></i> Свернуть разделы';
    else btn.innerHTML = '<i class="fa-solid fa-angles-down"></i> Развернуть разделы';
}

/** Привести DOM в соответствие с состоянием «развёрнуто / свёрнуто / скрыто». */
function applyOpenStates() {
    if (!col) return;
    for (const sec of col.querySelectorAll('.chm-scene-sec')) {
        const id = sec.dataset.sec;
        const open = id === 'char' ? isCharOpen(Number(sec.dataset.idx)) : isSecOpen(id);
        sec.classList.toggle('chm-open', open);
        sec.querySelector('.chm-sec-head').setAttribute('aria-expanded', String(open));
        sec.hidden = isSecHidden(id);
    }
    for (const grp of col.querySelectorAll('.chm-scene-grp')) {
        const open = isGroupOpen(ownerOf(grp), grp.dataset.group);
        grp.classList.toggle('chm-open', open);
        grp.querySelector('.chm-catbox-toggle').setAttribute('aria-expanded', String(open));
        grp.hidden = isHidden(grp.dataset.group);
    }
    for (const g of col.querySelectorAll('.chm-act-group')) g.hidden = g.dataset.cats.split('|').every(isHidden);
    renderCollapseLabel();
}

/** Кнопка сворачивания: категории → разделы → развернуть разделы (как в «Персонаже»). */
function collapseStep() {
    const s = st();
    if (anyGroupOpen()) {
        s.chars.forEach((c) => { c.grp = {}; });
        s.ui.groups = {};
    } else if (anySectionOpen()) {
        s.chars.forEach((c) => { c.open = false; });
        s.ui.open.pose = false;
        s.ui.open.act = false;
        s.ui.open.env = false;
    } else {
        s.chars.forEach((c) => { c.open = true; });
        s.ui.open.pose = true;
        s.ui.open.act = true;
        s.ui.open.env = true;
    }
    saveSettings();
    applyOpenStates();
}

/** Меню «Разделы»: галочки показывать/скрыть категории (для всех персонажей сразу) и счётчики выбранного. */
function renderSecMenu() {
    const menu = col?.querySelector('.chm-secmenu');
    if (!menu) return;
    const item = (key, name, n) => `
            <label class="chm-secmenu-item">
                <input type="checkbox" data-cat="${escapeHtml(key)}" ${isHidden(key) ? '' : 'checked'} ${st().hide18 && data.adultCats.has(key) ? 'disabled' : ''}>
                <span class="chm-secmenu-name">${escapeHtml(name)}</span>
                <span class="chm-secmenu-n">${n || ''}</span>
            </label>`;
    menu.innerHTML = `
        ${Object.keys(data.detGroups).map((g) => item(g, g, totalSel(g))).join('')}
        <div class="chm-secmenu-sep"></div>
        ${data.actLayout.map((grp) => `<div class="chm-secmenu-grp">${escapeHtml(grp.title)}</div>${grp.cats.map((g) => item(g, g, totalSel(g))).join('')}`).join('')}
        <div class="chm-secmenu-sep"></div>
        ${Object.keys(data.envGroups).map((g) => item(g, g, totalSel(g))).join('')}
        <div class="chm-set-hint">Скрывает категории: верхние у всех персонажей сразу, дальше — в «Взаимодействии» и в «Сцене». Скрытая категория в промте не участвует, цифра — сколько в ней выбрано. Сами разделы персонажей скрыть нельзя — для этого есть ✕</div>`;
    menu.hidden = !secMenuOpen;
    col.querySelector('.chm-scene-eye')?.setAttribute('aria-expanded', String(secMenuOpen));
}

function setSecMenu(open) {
    secMenuOpen = open;
    renderSecMenu();
}

// ----- Библиотека поз (выпадающая панель) -----

function setLib(open) {
    const was = libOpen;
    libOpen = open;
    const lib = col?.querySelector('.chm-poselib');
    if (!lib) return;
    lib.hidden = !open;
    if (was && !open && st().q) {
        // закрыли библиотеку — поиск сбрасывается (иначе скрытая строка тихо сужала бы рандом и ‹ ›)
        st().q = '';
        col.querySelector('.chm-scene-q').value = '';
        renderPoseList();
        saveSettings();
    }
    col.querySelector('.chm-pose-current')?.setAttribute('aria-expanded', String(open));
    if (open) {
        scrollActivePose();
        col.querySelector('.chm-scene-q')?.focus({ preventScroll: true });
    }
}

/** Закрыть всплывающее (библиотеку, меню «Разделы», ввод чипа). true — если что-то закрыли: тогда Esc окно не закрывает. */
export function closeSceneOverlays() {
    let closed = false;
    if (libOpen) { setLib(false); closed = true; }
    if (secMenuOpen) { setSecMenu(false); closed = true; }
    if (chipEditor) { const g = chipEditor; chipEditor = null; renderGroup(g.owner, g.group); closed = true; }
    return closed;
}

export function isSceneOverlayOpen() {
    return libOpen || secMenuOpen || Boolean(chipEditor);
}

/** Окно правки готовой позы: название, категория, списки тегов, панели комикса. «Заменить» / «Сохранить копию» / «Вернуть оригинал» / «Удалить». */
function openPoseEditor(key) {
    const a = data?.poses[key];
    const win = document.querySelector('#chm-overlay .chm-window');
    if (!a || !win) return;
    win.querySelector('.chm-pose-modal')?.remove();
    const fieldArea = (f, label, rows = 2) => `
            <label class="chm-pe-field"><span class="chm-pe-lab">${label}</span>
                <textarea class="text_pole chm-pe-area" data-f="${f}" rows="${rows}" spellcheck="false" autocomplete="off">${escapeHtml((a[f] || []).join(', '))}</textarea>
            </label>`;
    const whoLabel = { '': 'Все', A: 'A', B: 'B', C: 'C', AB: 'A и B' };
    const wrap = document.createElement('div');
    wrap.className = 'chm-modal-wrap chm-pose-modal';
    wrap.innerHTML = `
        <div class="chm-modal chm-modal-wide chm-pe" role="dialog" aria-label="Правка позы">
            <div class="chm-modal-head">
                <span class="chm-modal-title"><i class="fa-solid fa-pen"></i> Поза: ${escapeHtml(key)}</span>
                <button type="button" class="chm-icon-btn chm-modal-close" title="Закрыть"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="chm-pe-body">
                <label class="chm-pe-field"><span class="chm-pe-lab">Название</span>
                    <input type="text" class="text_pole chm-pe-name" maxlength="80" value="${escapeHtml(key)}" spellcheck="false" autocomplete="off">
                </label>
                <label class="chm-pe-field"><span class="chm-pe-lab">Категория</span>
                    <select class="text_pole chm-pe-cat">${CATS.filter((c) => c.id !== 'all').map((c) => `<option value="${c.id}" ${c.id === a.c ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}</select>
                </label>
                <label class="chm-pe-field"><span class="chm-pe-lab">Метки</span>
                    <textarea class="text_pole chm-pe-area" data-f="tags" rows="1" spellcheck="false" autocomplete="off" placeholder="любимая, у окна">${escapeHtml((a.tags || []).join(', '))}</textarea>
                    <span class="chm-set-hint">Метки для поиска и фильтров, через запятую</span>
                </label>
                ${fieldArea('sh', 'Общие теги', 3)}
                ${fieldArea('top', 'Теги актива (source)')}
                ${fieldArea('bot', 'Теги пассива (target)')}
                ${fieldArea('third', 'Теги третьего')}
                ${fieldArea('cam', 'Ракурс')}
                ${fieldArea('place', 'Место')}
                <div class="chm-pe-checks">
                    <label class="checkbox_label"><input type="checkbox" class="chm-pe-one" ${a.one ? 'checked' : ''}><span>Один персонаж</span></label>
                    <label class="checkbox_label"><input type="checkbox" class="chm-pe-soft" ${a.soft ? 'checked' : ''}><span>Без тега sex</span></label>
                </div>
                <div class="chm-pe-lab">Панели комикса</div>
                <div class="chm-pe-panels"></div>
                <button type="button" class="chm-btn chm-pe-addpanel">＋ Добавить панель</button>
                ${fieldArea('layout', 'Раскладка (теги)')}
                <div class="chm-set-hint">Теги через запятую. Взаимодействия: source#sex, target#sex, mutual#kiss. Теги про возраст вычищаются</div>
            </div>
            <div class="chm-modal-foot chm-pe-foot">
                <span class="chm-pe-foot-l">
                    ${a.mod === 'edited' ? '<button type="button" class="chm-btn chm-pe-restore">Вернуть оригинал</button>' : ''}
                    ${a.mod === 'copy' ? '<button type="button" class="chm-btn chm-pe-delete">Удалить</button>' : ''}
                </span>
                <span class="chm-pe-foot-r">
                    <button type="button" class="chm-btn chm-modal-close">Отмена</button>
                    <button type="button" class="chm-btn chm-pe-copy">Сохранить копию</button>
                    <button type="button" class="chm-btn chm-btn-accent chm-pe-replace">Заменить</button>
                </span>
            </div>
        </div>`;
    win.appendChild(wrap);

    let panels = (a.story || []).map((pn) => [pn[0], pn[1]]);
    const box = wrap.querySelector('.chm-pe-panels');
    const drawPanels = () => {
        box.innerHTML = panels.length ? panels.map(([who, text], i) => `
            <div class="chm-pe-panel" data-i="${i}">
                <span class="chm-pe-pn">${i + 1}</span>
                <select class="text_pole chm-pe-who" aria-label="Кто">${POSE_WHO.map((w) => `<option value="${w}" ${w === who ? 'selected' : ''}>${whoLabel[w]}</option>`).join('')}</select>
                <textarea class="text_pole chm-pe-ptext" rows="2" spellcheck="false" placeholder="Текст панели (теги через запятую)">${escapeHtml(text)}</textarea>
                <span class="chm-pe-ptools">
                    <button type="button" class="chm-btn chm-pe-pup" title="Выше" aria-label="Выше" ${i === 0 ? 'disabled' : ''}>↑</button>
                    <button type="button" class="chm-btn chm-pe-pdown" title="Ниже" aria-label="Ниже" ${i === panels.length - 1 ? 'disabled' : ''}>↓</button>
                    <button type="button" class="chm-btn chm-pe-pdel" title="Убрать панель" aria-label="Убрать панель">✕</button>
                </span>
            </div>`).join('') : '<div class="chm-set-hint">Панелей нет: у позы одна картинка</div>';
    };
    const syncPanels = () => {
        panels = [...box.querySelectorAll('.chm-pe-panel')].map((el) => [el.querySelector('.chm-pe-who').value, el.querySelector('.chm-pe-ptext').value]);
    };
    drawPanels();

    const collect = () => {
        syncPanels();
        const val = (f) => splitList(wrap.querySelector(`[data-f="${f}"]`).value);
        return cleanPose({
            c: wrap.querySelector('.chm-pe-cat').value,
            sh: val('sh'), top: val('top'), bot: val('bot'), third: val('third'), cam: val('cam'), place: val('place'), layout: val('layout'),
            one: wrap.querySelector('.chm-pe-one').checked, soft: wrap.querySelector('.chm-pe-soft').checked,
            tags: val('tags'),
            story: panels,
        }, a);
    };
    const close = () => wrap.remove();
    const done = (newKey, msg) => {
        rebuildPoses();
        const s = st();
        s.pose = data.poses[newKey] ? newKey : (data.names[0] || '');
        renderPoseList();
        updatePoseLabel();
        renderChars();
        renderComicRow();
        save();
        close();
        if (msg) window.toastr?.success(msg, 'Chimera');
    };
    // имена занятых поз (кроме той, которую правим «на месте»)
    const takenNames = (except) => new Set(data.names.filter((n) => n !== except));

    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
    wrap.querySelectorAll('.chm-modal-close').forEach((b) => b.addEventListener('click', close));
    wrap.addEventListener('click', (e) => {
        const t = e.target;
        const s = st();
        const row = t.closest('.chm-pe-panel');
        if (t.closest('.chm-pe-addpanel')) {
            syncPanels();
            panels.push(['', '']);
            drawPanels();
        } else if (row && t.closest('.chm-pe-pdel')) {
            syncPanels();
            panels.splice(Number(row.dataset.i), 1);
            drawPanels();
        } else if (row && (t.closest('.chm-pe-pup') || t.closest('.chm-pe-pdown'))) {
            syncPanels();
            const i = Number(row.dataset.i);
            const j = t.closest('.chm-pe-pup') ? i - 1 : i + 1;
            if (j >= 0 && j < panels.length) [panels[i], panels[j]] = [panels[j], panels[i]];
            drawPanels();
        } else if (t.closest('.chm-pe-replace')) {
            const pose = collect();
            const want = wrap.querySelector('.chm-pe-name').value;
            const name = uniqueName(want, takenNames(key));
            if (a.mod === 'copy') {
                const from = s.userPoses[key]?.from || '';
                delete s.userPoses[key];
                s.userPoses[name] = { from, pose };
            } else {
                s.poseEdits[a.orig] = { name, pose };
            }
            done(name, name === want.trim() ? 'Поза сохранена' : 'Такое название уже есть, добавила (2)');
        } else if (t.closest('.chm-pe-copy')) {
            const pose = collect();
            const want = wrap.querySelector('.chm-pe-name').value;
            const name = uniqueName(want, takenNames(''));
            s.userPoses[name] = { from: a.orig || '', pose };
            done(name, name === want.trim() ? 'Копия сохранена' : 'Такое название уже есть, добавила (2)');
        } else if (t.closest('.chm-pe-restore')) {
            delete s.poseEdits[a.orig];
            done(a.orig, 'Вернула оригинал');
        } else if (t.closest('.chm-pe-delete')) {
            const from = a.orig;
            delete s.userPoses[key];
            done(from && !s.poseEdits[from] ? from : (s.poseEdits[from]?.name || ''), 'Копия удалена');
        }
    });
}

function setPose(name) {
    const s = st();
    s.pose = name;
    col?.querySelectorAll('.chm-pose').forEach((b) => {
        const on = b.dataset.pose === name;
        b.classList.toggle('chm-active', on);
        b.setAttribute('aria-selected', String(on));
    });
    updatePoseLabel();
    renderChars();
    renderComicRow();
    save();
}

/** ‹ › — соседняя поза в текущем списке (с учётом категории и поиска). */
function stepPose(dir) {
    const list = filteredPoses();
    if (!list.length) return;
    let i = list.indexOf(st().pose);
    i = i < 0 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length;
    setPose(list[i]);
    scrollActivePose();
}

function colHtml() {
    const s = st();
    const cats = CATS.map((c) => `<button type="button" class="chm-chip chm-scene-cat${c.id === s.cat ? ' chm-active' : ''}" data-cat="${c.id}">${escapeHtml(c.label)} <span class="chm-scene-cat-n">${data.counts[c.id] || 0}</span></button>`).join('');

    const pose = `
        <div class="chm-frame-grid">
            <div class="chm-frame-cell chm-frame-pose">
                <div class="chm-frame-label"><i class="fa-solid fa-people-arrows"></i> Поза / действие <button type="button" class="chm-pose-filter" hidden title="Сбросить категорию (она сужает «Случайную сцену» и ‹ ›)"></button> ${lockBtn('pose')}</div>
                <div class="chm-pose-picker">
                    <button type="button" class="chm-btn chm-pose-prev" title="Предыдущая поза в списке" aria-label="Предыдущая поза">‹</button>
                    <button type="button" class="text_pole chm-pose-current" aria-haspopup="listbox" aria-expanded="false" title="Открыть библиотеку поз">
                        <span class="chm-pose-current-name"></span><i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
                    </button>
                    <button type="button" class="chm-btn chm-pose-next" title="Следующая поза в списке" aria-label="Следующая поза">›</button>
                    <button type="button" class="chm-btn chm-pose-editcur" title="Править позу" aria-label="Править позу"><i class="fa-solid fa-pen"></i></button>
                </div>
            </div>
            <div class="chm-poselib" hidden>
                <div class="chm-card-head"><i class="fa-solid fa-book-open"></i> Библиотека поз <span class="chm-scene-shown"></span></div>
                <label class="chm-search chm-scene-search">
                    <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                    <input type="search" class="chm-search-input chm-scene-q" placeholder="Найти позу…" autocomplete="off" spellcheck="false" value="${escapeHtml(s.q)}">
                </label>
                <div class="chm-scene-cats">${cats}</div>
                <div class="chm-pf">
                    <div class="chm-pf-bar">
                        <button type="button" class="chm-btn chm-pf-toggle" aria-expanded="false">Фильтры</button>
                        <button type="button" class="chm-linkbtn chm-pf-reset" hidden>Сбросить фильтры</button>
                    </div>
                    <div class="chm-pf-body" hidden></div>
                </div>
                <div class="chm-scene-poses" role="listbox" aria-label="Поза"></div>
            </div>
        </div>
        <div class="chm-set-hint">Место и кадр теперь в разделе «Сцена»</div>
        <div class="chm-comic-row">
            <label class="chm-switch">
                <input type="checkbox" class="chm-comic-toggle">
                <span class="chm-switch-track"></span>
                <span class="chm-switch-label">Комикс по сюжету позы</span>
            </label>
            <span class="chm-comic-count"></span>
        </div>
        <div class="chm-set-hint chm-comic-hint"></div>`;

    const act = `
        <div class="chm-set-hint">Выбери действие и укажи, кто и кому. Взаимные (поцелуй, объятия) — для всех отмеченных</div>
        <div class="chm-details-head">
            <span class="chm-set-hint chm-hide18-hint" hidden>Прячет группы «Интим» и «Особое». Выбранное из них в промт не идёт</span>
            <button type="button" class="chm-btn chm-hide18" title="Прячет группы «Интим» и «Особое». Выбранное из них в промт не идёт">Скрыть 18+</button>
        </div>
        <div class="chm-acts-sel"></div>
        ${data.actLayout.map((grp) => `
        <div class="chm-act-group" data-cats="${escapeHtml(grp.cats.join('|'))}">
            <div class="chm-act-group-title">${escapeHtml(grp.title)}</div>
            <div class="chm-scene-groups">${grp.cats.map((g) => groupHtml(ACT_OWNER, g)).join('')}</div>
        </div>`).join('')}`;

    const cam = `
        <div class="chm-cam-block">
            <div class="chm-details-head">
                <span class="chm-frame-label"><i class="fa-solid fa-camera"></i> Кадр</span>
                ${lockBtn('shot', 'Случайная сцена не трогает ракурс и крупность плана')}
            </div>
            <div class="chm-set-hint chm-cam-hint"></div>
            <div class="chm-scene-groups">${CAM_NAMES.map((g) => groupHtml(ENV_OWNER, g)).join('')}</div>
        </div>`;

    const env = `${cam}
        <div class="chm-details-head">
            <span class="chm-set-hint">Сеттинг, локация, обстановка и атмосфера идут в общий блок промта. Если выбран хоть один тег, место из позы не используется</span>
            ${lockBtn('env')}
        </div>
        <div class="chm-scene-groups">${Object.keys(data.envGroups).filter((g) => !CAM_NAMES.includes(g)).map((g) => groupHtml(ENV_OWNER, g)).join('')}</div>`;

    return `
        <div class="chm-scene-bar">
            <button type="button" class="chm-btn chm-scene-roll" title="Перебросить всё, что не закреплено замочком"><i class="fa-solid fa-dice"></i> Случайная сцена</button>
            <button type="button" class="chm-btn chm-scene-reset" title="Сбросить ракурс, сцену, детали и действия (готовая поза остаётся)"><i class="fa-solid fa-rotate-left"></i> Очистить</button>
            <button type="button" class="chm-btn chm-scene-undo" title="Откатить последний рандом или сброс" aria-label="Назад" disabled><i class="fa-solid fa-clock-rotate-left"></i></button>
            <button type="button" class="chm-btn chm-scene-mine" title="Сохранённые и недавние сцены"><i class="fa-solid fa-film"></i> <span class="chm-scene-mine-t">Мои сцены</span></button>
        </div>
        <div class="chm-rndrow">
            <span class="chm-mono-label">Пресет</span>
            <select class="text_pole chm-rnd-preset" title="Сужает то, что бросает «Случайная сцена»: позы, действия, детали, окружение, камера">${presetOptionsHtml()}</select>
            <button type="button" class="chm-icon-btn chm-rnd-edit" title="Править пресеты" aria-label="Править пресеты"><i class="fa-solid fa-gear"></i></button>
        </div>
        <label class="chm-search chm-chipsearch">
            <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            <input type="search" class="chm-search-input chm-chipq" placeholder="Найти чип: например, collar" autocomplete="off" spellcheck="false" value="${escapeHtml(chipQuery)}">
        </label>
        <div class="chm-set-hint chm-chipq-empty" hidden>Ничего не нашлось</div>
        <div class="chm-scene-tools">
            <div class="chm-pmode">
                <button type="button" class="chm-chip chm-pmode-btn" data-pmode="builder" title="В режиме «Конструктор» готовая поза не используется">Конструктор</button>
                <button type="button" class="chm-chip chm-pmode-btn" data-pmode="premade" title="Поза из библиотеки поз">Готовая поза</button>
            </div>
            <button type="button" class="chm-btn chm-scene-collapse"></button>
            <span class="chm-scene-secwrap">
                <select class="text_pole chm-nsfw" aria-label="NSFW" title="Авто: теги nsfw, explicit, uncensored ставятся, когда выбрано действие из «Интим» или «Особое» или включена готовая поза">
                    <option value="auto">NSFW: авто</option>
                    <option value="always">NSFW: всегда</option>
                    <option value="never">NSFW: никогда</option>
                </select>
                <button type="button" class="chm-btn chm-scene-banlist" title="Бан-лист: всё, что не предлагает рандом"><i class="fa-solid fa-ban"></i> <span class="chm-scene-banlist-t">Бан-лист</span> <span class="chm-scene-banlist-n"></span></button>
                <button type="button" class="chm-btn chm-scene-eye" title="Показать / скрыть категории" aria-expanded="false" aria-label="Разделы"><i class="fa-solid fa-eye"></i></button>
                <div class="chm-secmenu" hidden></div>
            </span>
        </div>
        ${sectionHtml(ENV_SEC, env)}
        ${sectionHtml(POSE_SEC, pose)}
        <div class="chm-slots-head">
            <span class="chm-chars-summary chm-set-hint"></span>
            <button type="button" class="chm-btn chm-slot-swap" title="Поменять A и B местами вместе с их деталями: актив остаётся активом, меняются люди"><i class="fa-solid fa-right-left"></i> Поменять местами</button>
        </div>
        <div class="chm-slots-body"></div>
        <div class="chm-chars-foot">
            <button type="button" class="chm-btn chm-char-add" title="До 5 персонажей"><i class="fa-solid fa-plus"></i> Добавить персонажа</button>
        </div>
        <div class="chm-set-hint">В режиме «Конструктор» ролей позы нет: актив и пассив считаются из выбранных действий, а в сцене те, у кого заполнена карточка, выбраны детали или кто участвует в действии. С готовой позой роли идут по порядку разделов: первый актив, второй пассив, третий (если у позы есть третий), остальные просто присутствуют в кадре. «Имя в промте» — латиницей, например Veyne: нужно, чтобы панели комикса ссылались на персонажей. У персонажа из «Моих» подставляется его имя, если оно латиницей.</div>
        ${sectionHtml(ACT_SEC, act)}
`;
}

function partsHtml(built, editing) {
    if (!built.parts.length) return '<span class="chm-prompt-empty">// выбери позу слева</span>';
    const comma = '<span class="chm-pcomma">, </span>';
    return built.parts.map((p) => {
        const added = new Set(((p.edit && p.edit.add) || []).map(plainKey));
        const body = editing
            ? `<div class="chm-pedit-row">${p.lead ? `<span class="chm-pedit-lead">${escapeHtml(p.lead)},</span>` : ''}<textarea class="text_pole chm-pedit-area" data-key="${escapeHtml(p.key)}" rows="${Math.min(8, Math.max(2, Math.ceil(p.tags.join(', ').length / 42)))}" spellcheck="false" autocomplete="off">${escapeHtml(p.tags.join(', '))}</textarea></div>`
            : `<div class="chm-scene-text">${[...(p.lead ? [p.lead] : []), ...p.tags].map((t) => `<span class="chm-ptag${/^panel \d+:/.test(t) ? ' chm-ptag-panel' : ''}${added.has(plainKey(t)) ? ' chm-ptag-add' : ''}">${escapeHtml(t)}</span>`).join(comma)}</div>`;
        return `
        <div class="chm-scene-part" data-key="${escapeHtml(p.key)}">
            <div class="chm-scene-part-l">${escapeHtml(p.label)}${p.who ? ` · ${escapeHtml(p.who)}` : ''}</div>
            ${body}
            <div class="chm-set-hint chm-pedit-info">${peditInfoHtml(p)}</div>
        </div>`;
    }).join('');
}

/** «Правки: +2 −1 · Сбросить блок» (пусто, если правок у блока нет). */
function peditInfoHtml(p) {
    const e = p.edit;
    const edited = Boolean(e && (e.add.length || e.del.length));
    const nw = Object.keys(st().wt?.[p.key] || {}).length;
    if (!edited && !nw) return '';
    const bits = [];
    if (edited) bits.push(`Правки: +${e.add.length} −${e.del.length}`);
    if (nw) bits.push(`весов: ${nw}`);
    return `${bits.join(' · ')} · <button type="button" class="chm-linkbtn chm-pedit-reset" data-key="${escapeHtml(p.key)}">Сбросить блок</button>`;
}

function sideHtml() {
    return `
        <div class="chm-scene-head">
            <span class="chm-panel-title">Сцена</span>
            <span class="chm-scene-count">0 тег.</span>
        </div>
        <div class="chm-card chm-prompt-card">
            <div class="chm-pedit-head">
                <span class="chm-mono-label">prompt.txt</span>
                <button type="button" class="chm-btn chm-pedit-toggle" title="Править промт руками">Править</button>
            </div>
            <div class="chm-set-hint chm-pedit-hint" hidden>Теги через запятую. Убранные остаются убранными, добавленные добавляются, остальное пересобирается само. Теги про возраст всё равно вычищаются</div>
            <div class="chm-scene-parts"></div>
            <button type="button" class="chm-linkbtn chm-pedit-resetall" hidden>Сбросить все правки</button>
            <div class="chm-set-hint chm-scene-route"></div>
            <div class="chm-set-hint chm-scene-warn" hidden></div>
            <div class="chm-set-hint chm-scene-removed" hidden></div>
            <div class="chm-set-hint chm-scene-safe">Вшито и не отключается: в каждом блоке стоит adult, а в негатив при рисовании всегда добавляются ${escapeHtml(ANTI_CHILD_NEG.join(', '))}. Теги про возраст из промта вычищаются.</div>
        </div>`;
}

/** keepAreas: пока печатаешь в поле правки, сами поля не пересоздаём (иначе пропадёт курсор) — обновляем только остальное. */
function renderSide(keepAreas = false, skipList = false) {
    if (!side) return;
    const built = buildScene();
    side.querySelector('.chm-scene-count').textContent = `${built.count} тег.`;
    const parts = side.querySelector('.chm-scene-parts');
    if (keepAreas && pEdit) {
        for (const p of built.parts) {
            const info = parts.querySelector(`.chm-scene-part[data-key="${p.key}"] .chm-pedit-info`);
            if (info) info.innerHTML = peditInfoHtml(p);
        }
    } else {
        parts.innerHTML = partsHtml(built, pEdit);
    }
    const toggle = side.querySelector('.chm-pedit-toggle');
    toggle.textContent = pEdit ? 'Готово' : 'Править';
    toggle.classList.toggle('chm-active', pEdit);
    side.querySelector('.chm-pedit-hint').hidden = !pEdit;
    side.querySelector('.chm-pedit-resetall').hidden = !Object.keys(st().edits || {}).length && !Object.keys(st().wt || {}).length;
    side.querySelector('.chm-scene-route').textContent = built.nai
        ? '// NovelAI: по персонажам (общее + блок на каждого) · Наистера и таверна: склеенно'
        : '// склеенно: общее, потом персонажи (разбивка по персонажам выключена в настройках)';
    const warn = side.querySelector('.chm-scene-warn');
    warn.hidden = !built.warnings.length;
    warn.textContent = built.warnings.map((w) => `// ${w}`).join(' ');
    const removed = side.querySelector('.chm-scene-removed');
    removed.hidden = !built.removed;
    removed.textContent = built.removed ? `// убрала ${built.removed} тег. про возраст` : '';
    if (!skipList) renderTagList(built);
}

function onSideClick(e) {
    if (!data) return;
    const t = e.target;
    const s = st();
    if (t.closest('.chm-pedit-toggle')) {
        pEdit = !pEdit;
        renderSide();
        return;
    }
    const reset = t.closest('.chm-pedit-reset');
    if (reset) {
        delete s.edits[reset.dataset.key];
        delete s.wt[reset.dataset.key];   // веса живут рядом с правками блока и сбрасываются вместе с ними
        renderSide();
        saveSettings();
        onSceneChange();
        return;
    }
    if (t.closest('.chm-pedit-resetall')) {
        s.edits = {};
        s.wt = {};
        renderSide();
        saveSettings();
        onSceneChange();
    }
}

/** Поле правки блока: сравниваем текст со сборкой — что убрала и что добавила, и запоминаем это как правки блока. */
function onSideInput(e) {
    const area = e.target.closest?.('.chm-pedit-area');
    if (!area || !data) return;
    const key = area.dataset.key;
    const part = buildScene().parts.find((p) => p.key === key);
    if (!part) return;
    // В поле теги с весами («1.2::тег::» или «(тег:1.2)»): вес уходит в st.wt, а правка (убрала / добавила) считается по тегу без веса
    const items = splitList(area.value).map((raw) => ({ raw, ...parseWeighted(raw) }));
    const autoMap = new Map(part.auto.map((t) => [bare(t), t]));
    const seen = new Set(items.map((x) => bare(x.text)));
    const del = part.auto.filter((t) => !seen.has(bare(t)));
    const add = [];
    const weightsOn = getSettings().toggles.weights;
    const wt = st().wt;
    const setW = (k, w) => {
        const m = (wt[key] = wt[key] || {});
        if (Math.abs(w - 1) < 0.001) delete m[k];
        else m[k] = clampW(w);
        if (!Object.keys(m).length) delete wt[key];
    };
    for (const it of items) {
        const k = bare(it.text);
        const a = autoMap.get(k);
        if (a && isWeighted(a)) {
            // тег уже пришёл с весом (из сохранённого персонажа): изменили запись — это правка «убрала старое, добавила новое»
            if (tagKey(it.raw) !== tagKey(a)) {
                del.push(a);
                add.push(it.raw);
            }
            continue;
        }
        if (!a) add.push(it.text);
        if (it.text.includes('#')) continue;
        // тумблер «веса» выключен: поле показывает теги без весов, поэтому вес берём только у тега, где его вписали явно
        if (weightsOn || it.w !== 1) setW(k, it.w);
    }
    const addClean = cleanList(add);
    if (addClean.length || del.length) st().edits[key] = { add: addClean, del };
    else delete st().edits[key];
    saveSettings();
    renderSide(true);
    onSceneChange();
}

function renderCol() {
    if (!col) return;
    libOpen = false;
    chipEditor = null;
    secMenuOpen = false;
    col.innerHTML = colHtml();
    renderChars();
    renderActRows();
    renderComicRow();
    renderPoseList();
    updatePoseLabel();
    applyPmode();
    applyActToggles();
    renderSecMenu();
    renderCollapseLabel();
    updateBanBtn();
    updateUndoBtn();
    applySearch();
}

/** Подготовить экран: загрузить каталоги и нарисовать выбор и промт. Зовётся при входе в режим. */
export async function refreshScene() {
    if (!col) return;
    if (!data) col.innerHTML = '<div class="chm-stub chm-stub-big"><i class="fa-solid fa-spinner fa-spin"></i> Загружаю позы…</div>';
    try {
        await loadSceneData();
    } catch (error) {
        console.error('[Chimera] Не удалось загрузить каталог сцены', error);
        col.innerHTML = `<div class="chm-stub chm-stub-big">Не удалось загрузить каталог сцены.<br><small>${escapeHtml(error?.message || error)}</small></div>`;
        window.toastr?.error('Не удалось загрузить каталог сцены — подробности в консоли.', 'Chimera');
        return;
    }
    normalizeState();
    renderCol();
    renderSide();
    renderedOnce = true;
    onSceneChange();
}

// ---------- Рандом и слоты ----------

function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
}

/**
 * «Случайная сцена»: перебрасывает всё, что не закреплено замочком.
 * «Готовая поза»: поза из текущего списка (поза с третьим — только когда у карточки C кто-то есть); «Конструктор»: позу, действия и тело
 * (положение, ноги, голова и взгляд) не трогаем. Камера — ракурс и крупность плана чипами (замок «Кадр»); в «Сцене» локация и атмосфера (сеттинг и обстановка только руками),
 * замок раздела держит; у каждого персонажа 2–5 своих деталей (замок персонажа держит).
 */
function rollScene() {
    pushHistory();
    const s = st();
    const L = s.locks;
    const premade = s.pmode === 'premade';
    const P = activePreset();   // пресет рандома (этап 18): null — без пресета, всё как раньше
    s.edits = {};   // «Случайная сцена» — полная пересборка: ручные правки промта и веса сбрасываются
    s.wt = {};

    if (premade && !L.pose) {
        // с пресетом позы сужаются ещё и его категорией и фильтрами (вместе с тем, что выбрано в библиотеке)
        const poseOk = (n) => !P || ((P.cat === 'all' || data.poses[n].c === P.cat) && matchPoseFilters(data.pf.get(n), P.pf));
        const pool = filteredPoses().filter((n) => !data.poses[n].empty && !(data.poses[n].third && !cardFilled(s.chars[2])) && poseOk(n));
        if (pool.length) s.pose = pick(pool);
        else if (P) toast(`Под пресет «${P.name}» подходящих поз нет: оставила прежнюю`);
    }
    if (P && P.acts.length && !premade) rollPresetActs(P);
    if (!L.shot && (!P || P.cam)) {
        // Камера (этап 15): ракурс и крупность плана — каждая примерно в трети случаев остаётся пустой (кадр берётся из готовой позы, как раньше «без кадра»).
        // Закреплённое остаётся, забаненное не берётся, забаненную категорию не трогаем
        for (const g of CAM_NAMES) {
            if (isHidden(g) || isCatBanned(g)) continue;
            const pins = getPins(ENV_OWNER, g).filter((t) => (s.env[g] || []).includes(t));
            if (pins.length) {
                setSel(ENV_OWNER, g, pins);
                continue;
            }
            const pool = CAM_GROUPS[g].filter((t) => !isChipBanned(g, t));
            setSel(ENV_OWNER, g, pool.length && Math.random() >= 1 / 3 ? [pick(pool)] : []);
        }
    }
    // Сцена: бросаем локацию и атмосферу (сеттинг и обстановку не трогаем). Если у готовой позы своё место, локацию и атмосферу очищаем — работает место позы
    if (!L.env) {
        const own = premade ? data.poses[s.pose]?.place : null;
        for (const g of P ? P.env : Object.keys(ENV_ROLL)) {
            const [lo, hi] = ENV_ROLL[g] || [1, 1];
            if (!data.envGroups[g] || isHidden(g) || isCatBanned(g)) continue;   // забаненная категория: рандом её выбор не трогает
            const pins = getPins(ENV_OWNER, g).filter((t) => (s.env[g] || []).includes(t));   // закреплённые остаются
            const pool = (data.envGroups[g] || []).filter((t) => !pins.includes(t) && !isChipBanned(g, t));
            const want = own && own.length && ENV_ROLL[g] ? 0 : Math.min(lo + Math.floor(Math.random() * (hi - lo + 1)), pool.length);
            const chosen = new Set();
            while (chosen.size < want) chosen.add(pick(pool));
            setSel(ENV_OWNER, g, [...pins, ...chosen]);
        }
    }
    // Детали: у каждого персонажа свои, 2–5 встроенных чипов из его видимых категорий (кроме тела — это конструктор позы); замок персонажа держит.
    // Бросаем тем, кто в сцене (по роли или с заполненной карточкой); в «Конструкторе» — всем карточкам. Свои чипы рандом не берёт
    const a = premade ? data.poses[s.pose] : BLANK;
    const allowed = (g) => !P || P.dets.includes(g);   // пресет: какие категории деталей рандому можно менять
    const cats = Object.keys(data.detGroups).filter((g) => !isHidden(g) && !BODY_CATS.includes(g) && allowed(g));
    s.chars.forEach((card, i) => {
        if (card.lock) return;
        if (!a?.empty && !roleNeeded(a, i) && !cardFilled(card)) return;
        // Остаётся: тело (конструктор позы), выбор забаненных категорий и закреплённые чипы; остальное перебрасывается
        const keep = {};
        for (const g of Object.keys(data.detGroups)) {
            const cur = card.sel?.[g] || [];
            const stay = BODY_CATS.includes(g) || isCatBanned(g) || (!isHidden(g) && !allowed(g)) ? cur : cur.filter((t) => (card.pins?.[g] || []).includes(t));
            if (stay.length) keep[g] = [...stay];
        }
        const sel = { ...keep };
        for (const [g, list] of Object.entries(rollSel(cats, keep))) sel[g] = [...(sel[g] || []), ...list];
        card.sel = sel;
        card.pins = cleanPins(card.pins, card.sel);
    });
    renderCol();
    save();
}

/**
 * Пресет с категориями действий: в «Конструкторе» «Случайная сцена» заменяет действия на одно-два из них (по категории, потом чип).
 * Остаются закреплённые действия и всё из забаненных категорий; забаненные чипы и скрытые категории не берутся.
 */
function rollPresetActs(P) {
    const s = st();
    s.acts = s.acts.filter((e) => e.pin || isCatBanned(e.g));
    const groups = P.acts.filter((g) => data.actGroups[g] && !isHidden(g) && !isCatBanned(g));
    const n = Math.random() < 0.5 ? 1 : 2;
    for (let k = 0; k < n; k++) {
        const have = new Set(s.acts.map((e) => e.t));
        const open = groups.filter((g) => builtinOf(g).some((t) => !isChipBanned(g, t) && !have.has(t)));
        if (!open.length) return;
        const g = pick(open);
        const t = pick(builtinOf(g).filter((x) => !isChipBanned(g, x) && !have.has(x)));
        setSel(ACT_OWNER, g, [...getSel(ACT_OWNER, g), t]);
    }
}

/** 2–5 случайных встроенных чипов из видимых категорий (без забаненных) → { категория: [теги] }. */
function rollSel(cats, taken = {}) {
    // не берём: забаненные категории и чипы, а также то, что уже осталось (закреплённое)
    const pool = cats.filter((g) => !isCatBanned(g)).flatMap((g) => (data.detGroups[g] || []).filter((t) => !isChipBanned(g, t) && !(taken[g] || []).includes(t)).map((t) => [g, t]));
    const sel = {};
    const want = Math.min(2 + Math.floor(Math.random() * 4), pool.length);
    const chosen = new Set();
    while (chosen.size < want) chosen.add(pick(pool));
    for (const [g, t] of chosen) (sel[g] = sel[g] || []).push(t);
    return sel;
}

/** «Поменять местами»: меняет людей в A и B, роли остаются. */
/** «Конструктор» / «Готовая поза»: что показывать в «Позе и кадре» (сами скрытия — классом, см. стили). */
/** Кнопка «18+» и переключатель NSFW — по сохранённому состоянию. */
function applyActToggles() {
    if (!col) return;
    const s = st();
    const btn = col.querySelector('.chm-hide18');
    if (btn) {
        btn.textContent = s.hide18 ? 'Показать 18+' : 'Скрыть 18+';
        btn.classList.toggle('chm-active', s.hide18);
        btn.setAttribute('aria-pressed', String(s.hide18));
    }
    const hint = col.querySelector('.chm-hide18-hint');
    if (hint) hint.hidden = !s.hide18;
    const sel = col.querySelector('.chm-nsfw');
    if (sel) sel.value = s.nsfw;
}

function applyPmode() {
    if (!col) return;
    const builder = st().pmode !== 'premade';
    col.classList.toggle('chm-pmode-builder', builder);
    col.querySelectorAll('.chm-pmode-btn').forEach((b) => {
        const on = b.dataset.pmode === (builder ? 'builder' : 'premade');
        b.classList.toggle('chm-active', on);
        b.setAttribute('aria-pressed', String(on));
    });
    const hint = col.querySelector('.chm-pmode-hint');
    if (hint) hint.hidden = !builder;
    if (builder && libOpen) setLib(false);
    renderComicRow();   // камера тускнеет только в комиксе готовой позы
}

/** Полоска «Выбрано»: по строке на действие, буквами отмечены участники (кто → кому). */
function renderActRows() {
    const box = col?.querySelector('.chm-acts-sel');
    if (!box) return;
    const n = st().chars.length;
    const acts = st().acts.filter((e) => !isHidden(e.g));
    if (!acts.length) {
        box.innerHTML = '<div class="chm-set-hint">Пока ничего не выбрано</div>';
        return;
    }
    const letters = (e, role) => LETTERS.slice(0, n).map((L, i) => `<button type="button" class="chm-act-l${e[role].includes(i) ? ' chm-active' : ''}" data-role="${role}" data-i="${i}" aria-pressed="${e[role].includes(i)}">${L}</button>`).join('');
    box.innerHTML = acts.map((e) => {
        const k = actDefOf(e.g, e.t).k;
        const who = k === 'p' ? '' : `<span class="chm-act-grp"><span class="chm-act-lab">${k === 'm' ? 'Участвуют:' : 'Кто:'}</span>${letters(e, 'who')}</span>`;
        const whom = k === 'd' ? `<span class="chm-act-grp"><span class="chm-act-lab">Кому:</span>${letters(e, 'whom')}</span>` : '';
        return `<div class="chm-act-row" data-g="${escapeHtml(e.g)}" data-t="${escapeHtml(e.t)}"><span class="chm-act-name">${escapeHtml(e.t)}</span>${who}${whom}<button type="button" class="chm-act-x" title="Убрать" aria-label="Убрать">✕</button></div>`;
    }).join('');
}

/** Карточки поменялись местами / одну убрали: участники действий переезжают вместе с людьми (fn: старый номер → новый, -1 — убран). */
function remapActs(fn) {
    const s = st();
    const map = (arr) => [...new Set(arr.map(fn).filter((i) => i >= 0))].sort((a, b) => a - b);
    s.acts = s.acts
        .map((e) => ({ ...e, who: map(e.who), whom: map(e.whom) }))
        .filter((e) => actDefOf(e.g, e.t).k === 'p' || e.who.length);
}

function swapChars() {
    const s = st();
    [s.chars[0], s.chars[1]] = [s.chars[1], s.chars[0]];
    remapActs((i) => (i === 0 ? 1 : (i === 1 ? 0 : i)));
    renderChars();
    renderActRows();
    save();
}

/** ↑ / ↓ у карточки: переставить на одно место (роли идут по порядку). */
function moveChar(i, dir) {
    const s = st();
    const j = i + dir;
    if (j < 0 || j >= s.chars.length) return;
    [s.chars[i], s.chars[j]] = [s.chars[j], s.chars[i]];
    remapActs((x) => (x === i ? j : (x === j ? i : x)));
    renderChars();
    renderActRows();
    save();
}

// ---------- Поиск по чипам (этап 16а) ----------

/** Показать только подходящие чипы: по тексту тега и по названию категории. Совпавшие категории и разделы раскрываются сами (сохранённое «открыто / закрыто» не трогаем), выбранные чипы видны всегда. */
function applySearch() {
    if (!col || !data) return;
    const q = normQuery(chipQuery);
    const empty = col.querySelector('.chm-chipq-empty');
    if (!q) {
        if (col.classList.contains('chm-searching')) {
            col.classList.remove('chm-searching');
            col.querySelectorAll('.chm-q-hide, .chm-q-open, .chm-q-none').forEach((el) => el.classList.remove('chm-q-hide', 'chm-q-open', 'chm-q-none'));
        }
        if (empty) empty.hidden = true;
        return;
    }
    col.classList.add('chm-searching');
    let any = false;
    for (const grp of col.querySelectorAll('.chm-scene-grp')) {
        let hit = false;
        if (!grp.hidden) {
            const nameHit = normQuery(grp.dataset.group).includes(q);
            for (const chip of grp.querySelectorAll('.chm-det')) {
                const wrap = chip.closest('.chm-det-wrap') || chip;
                if (chip.dataset.d === undefined) {   // кнопка «＋» на время поиска не нужна
                    wrap.classList.add('chm-q-hide');
                    continue;
                }
                const match = nameHit || normQuery(chip.dataset.d).includes(q);
                if (match) hit = true;
                wrap.classList.toggle('chm-q-hide', !(match || chip.classList.contains('chm-active')));
            }
            hit = hit || nameHit;
        }
        grp.classList.toggle('chm-q-open', hit);
        grp.classList.toggle('chm-q-none', !hit);
        if (hit) any = true;
    }
    for (const sec of col.querySelectorAll('.chm-scene-sec')) {
        const hit = Boolean(sec.querySelector('.chm-scene-grp.chm-q-open'));
        sec.classList.toggle('chm-q-open', hit);
        sec.classList.toggle('chm-q-none', !hit);
    }
    for (const box of col.querySelectorAll('.chm-act-group, .chm-cam-block')) {
        box.classList.toggle('chm-q-none', !box.querySelector('.chm-scene-grp.chm-q-open'));
    }
    if (empty) empty.hidden = any;
}

// ---------- «Назад» (этап 16б) ----------

function updateUndoBtn() {
    const btn = col?.querySelector('.chm-scene-undo');
    if (btn) btn.disabled = !history.length;
}

/** Снимок всего, что меняют рандом и сброс: поза, окружение с камерой, действия, выбор и закрепы персонажей, правки и веса. */
function pushHistory(extra = {}) {
    const s = st();
    const snap = structuredClone({
        pose: s.pose,
        env: s.env,
        envPins: s.envPins,
        acts: s.acts,
        edits: s.edits,
        wt: s.wt,
        chars: s.chars.map((c) => ({ sel: c.sel, pins: c.pins })),
    });
    Object.assign(snap, extra);   // extra.unban — бан, который этот шаг добавил: откат его снимает
    history.push(snap);
    if (history.length > HISTORY_MAX) history.shift();
    updateUndoBtn();
    return snap;
}

function restoreSnapshot(snap) {
    const s = st();
    s.pose = snap.pose;
    s.env = snap.env;
    s.envPins = snap.envPins;
    s.acts = snap.acts;
    s.edits = snap.edits;
    s.wt = snap.wt;
    snap.chars.forEach((c, i) => {
        if (!s.chars[i]) return;
        s.chars[i].sel = c.sel;
        s.chars[i].pins = c.pins;
    });
    if (snap.unban) removeChipBan(snap.unban.group, snap.unban.text);
}

/** «Назад»: вернуть состояние до последнего рандома, сброса, 🎲 или бана чипа. */
function undoScene() {
    const snap = history.pop();
    if (!snap) return false;
    restoreSnapshot(snap);
    renderColKeep();
    save();
    updateUndoBtn();
    return true;
}

/** Что знает presets.js о каталоге: категории поз, действий, деталей (без тела), окружения (без камеры), свои метки поз. */
function presetCatalog() {
    if (!data) return { cats: CATS, acts: [], dets: [], env: [], ownTags: [] };
    return {
        cats: CATS,
        acts: Object.keys(data.actGroups),
        dets: Object.keys(data.detGroups).filter((g) => !BODY_CATS.includes(g)),
        env: Object.keys(data.envGroups).filter((g) => !CAM_NAMES.includes(g)),
        ownTags: data.pfOwn || [],
    };
}

function refreshPresetSelect() {
    const sel = col?.querySelector('.chm-rnd-preset');
    if (sel) sel.innerHTML = presetOptionsHtml();
}

/**
 * Загрузить сцену из «Мои сцены» (этап 17). «Целиком» заменяет всё; «Без персонажей» накладывает детали, действия и окружение
 * на текущих героев (кто они — остаётся), лишних героев добавляет пустыми карточками, а у «лишних» текущих стирает старые детали.
 * Перед этим снимок идёт в «Назад». Свои чипы сохранения подмешиваются к твоим; чего нет в каталоге, тихо выпадает при нормализации.
 */
function applySavedScene(entry) {
    if (!data || !entry?.data) return false;
    const d = structuredClone(entry.data);
    const s = st();
    const snap = pushHistory();
    for (const [g, list] of Object.entries(d.customChips || {})) {
        if (!Array.isArray(list)) continue;
        s.customChips[g] = [...new Set([...(s.customChips[g] || []), ...list.filter((t) => typeof t === 'string')])];
    }
    s.pmode = d.pmode === 'premade' ? 'premade' : 'builder';
    s.pose = String(d.pose || '');
    s.comic = d.comic !== false;
    s.env = d.env && typeof d.env === 'object' ? d.env : {};
    s.envPins = d.envPins && typeof d.envPins === 'object' ? d.envPins : {};
    s.acts = Array.isArray(d.acts) ? d.acts : [];
    s.edits = d.edits && typeof d.edits === 'object' ? d.edits : {};
    s.wt = d.wt && typeof d.wt === 'object' ? d.wt : {};
    const saved = Array.isArray(d.chars) ? d.chars : [];
    if (entry.kind === 'pose') {
        const n = Math.min(MAX_CHARS, Math.max(s.chars.length, saved.length));
        while (s.chars.length < n) s.chars.push(emptyChar());
        s.chars.forEach((card, i) => {
            card.sel = saved[i]?.sel || {};
            card.pins = saved[i]?.pins || {};
        });
    } else {
        s.chars = saved.map((c) => ({ ...emptyChar(), ...c }));
    }
    normalizeState();
    renderCol();
    save();
    const label = entry.name || 'Недавняя';
    showUndo(entry.kind === 'pose' ? `Поза «${label}» применена к текущим героям` : `Сцена «${label}» загружена`, () => {
        if (history[history.length - 1] === snap) undoScene();
        else toast('После загрузки были другие шаги: откатывай кнопкой «Назад»');
    });
    return true;
}

// ---------- Баны, закрепы и 🎲 категорий (этап 14а) ----------

/** Счётчик на кнопке «Бан-лист». */
function updateBanBtn() {
    const n = banCount();
    const el = col?.querySelector('.chm-scene-banlist-n');
    if (el) el.textContent = n ? `(${n})` : '';
}

/** Бан-лист или бан поменялся: перерисовать чипы и шапки категорий у всех персонажей, обновить счётчик. */
function refreshBans() {
    for (const el of col?.querySelectorAll('.chm-scene-grp') || []) renderGroup(ownerOf(el), el.dataset.group);
    updateBanBtn();
}

/** Перерисовать колонку целиком, не теряя прокрутку. */
function renderColKeep() {
    const top = col?.scrollTop || 0;
    renderCol();
    if (col) col.scrollTop = top;
}

/** Копия всего, что меняют бан чипа и ✕: выбор, закрепы, действия, веса (для «Отменить»). */
function snapshotSel() {
    const s = st();
    return structuredClone({ chars: s.chars.map((c) => ({ sel: c.sel, pins: c.pins })), env: s.env, envPins: s.envPins, acts: s.acts, wt: s.wt });
}

function restoreSel(snap) {
    const s = st();
    snap.chars.forEach((c, i) => {
        if (!s.chars[i]) return;
        s.chars[i].sel = c.sel;
        s.chars[i].pins = c.pins;
    });
    s.env = snap.env;
    s.envPins = snap.envPins;
    s.acts = snap.acts;
    s.wt = snap.wt;
}

/** Забанить чип категории (бан общий для всех персонажей) и снять его с выбора у этого хозяина. Правый клик по забаненному возвращает его в рандом. */
function banChipWithUndo(owner, group, text, onlyBan = false) {
    if (!onlyBan && isChipBanned(group, text)) {
        removeChipBan(group, text);
        refreshBans();
        saveSettings();
        toast(`«${text}» снова в рандоме`);
        return;
    }
    const snap = snapshotSel();
    const wasBanned = isChipBanned(group, text);
    const entry = pushHistory(wasBanned ? {} : { unban: { group, text } });
    const sel = getSel(owner, group);
    if (sel.includes(text)) setSel(owner, group, sel.filter((x) => x !== text));
    addChipBan(group, text);
    renderGroup(owner, group);
    refreshBans();
    if (owner === ACT_OWNER) renderActRows();
    renderSecMenu();
    save();
    showUndo(`«${text}» в бане`, () => {
        // если после бана ничего не откатывали и не бросали, это тот же шаг «Назад»
        if (history[history.length - 1] === entry) {
            undoScene();
            return;
        }
        if (!wasBanned) removeChipBan(group, text);
        restoreSel(snap);
        renderColKeep();
        save();
    });
}

/** 📌 у категории: закрепить всё выбранное; все уже закреплены — снять закреп со всех. */
function togglePinGroup(owner, group) {
    const chosen = getSel(owner, group);
    if (!chosen.length) return;
    const pins = new Set(getPins(owner, group));
    setPins(owner, group, chosen.every((t) => pins.has(t)) ? [] : chosen);
    renderGroup(owner, group);
    save();
}

/**
 * 🎲 у категории: незакреплённое в ней перебрасывается, закреплённое остаётся, забаненное не берётся.
 * Сколько: 1–3 чипа в деталях, 1 действие во «Взаимодействии» (участники по умолчанию A → B), 1–2 в «Сцене».
 * Свои чипы рандом не берёт. Замки не мешают: кубик нажали руками.
 */
function rollGroup(owner, group) {
    if (isCatBanned(group)) {
        toast('Категория в бане — рандом её не трогает');
        return;
    }
    const pinned = new Set(getPins(owner, group));
    if (SINGLE_CATS.has(group) && pinned.size) {
        toast('Чип закреплён: перебрасывать нечего');
        return;
    }
    const prev = new Set(getSel(owner, group).filter((t) => !pinned.has(t)));
    const pool = builtinOf(group).filter((t) => !pinned.has(t) && !isChipBanned(group, t));
    const [lo, hi] = owner === ACT_OWNER || CAM_NAMES.includes(group) ? [1, 1] : (owner === ENV_OWNER ? [1, 2] : [1, 3]);
    const want = Math.min(lo + Math.floor(Math.random() * (hi - lo + 1)), pool.length);
    if (!want) {
        toast('Нечего предложить: всё в бане или закреплено');
        return;
    }
    // прошлый выбор не повторяем, пока есть из чего выбирать
    const chosen = [];
    const take = (list) => {
        const rest = [...list];
        while (chosen.length < want && rest.length) chosen.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
    };
    take(pool.filter((t) => !prev.has(t)));
    take(pool.filter((t) => prev.has(t)));
    const kept = getSel(owner, group).filter((t) => pinned.has(t));
    pushHistory();
    setSel(owner, group, [...kept, ...chosen]);
    renderGroup(owner, group);
    if (owner === ACT_OWNER) renderActRows();
    renderSecMenu();
    save();
}

/** Правый клик (на телефоне — долгое нажатие) по чипу: в бан, с полоской «Отменить»; по забаненному — вернуть. */
function onContextMenu(e) {
    if (!data) return;
    const det = e.target.closest('.chm-det');
    if (!det || det.classList.contains('chm-det-add') || det.dataset.d === undefined) return;
    const grpEl = det.closest('.chm-scene-grp');
    if (!grpEl) return;
    e.preventDefault();
    banChipWithUndo(ownerOf(grpEl), grpEl.dataset.group, det.dataset.d);
}

// ---------- Список «Теги» под картинкой (этап 14б) ----------

function trowHtml(block, it) {
    if (it.kind === 'auto') {
        return `<div class="chm-row chm-row-auto chm-trow chm-trow-auto"><div class="chm-row-top"><span class="chm-row-name">${escapeHtml(it.text)}</span><span class="chm-badge" title="Добавлен сам: основа, пол, adult, теги позы, роли и действия. Поправить можно в режиме «Править» у промта">авто</span></div></div>`;
    }
    const pinned = getPins(it.owner, it.group).includes(it.chip);
    const where = it.owner === ENV_OWNER ? 'сцена' : (it.owner === ACT_OWNER ? 'действие' : LETTERS[it.owner]);
    return `
        <div class="chm-row chm-trow${pinned ? ' chm-pinned' : ''}" data-block="${escapeHtml(block)}" data-owner="${it.owner}" data-group="${escapeHtml(it.group)}" data-d="${escapeHtml(it.chip)}">
            <div class="chm-row-top">
                <span class="chm-row-name" title="${escapeHtml(it.text)}">${escapeHtml(it.text)}</span>
                <span class="chm-row-en" title="${escapeHtml(`${it.group} · ${where}`)}">${escapeHtml(it.group)} · ${escapeHtml(where)}</span>
                <span class="chm-row-tools">
                    ${it.weightable ? `<span class="chm-row-w" title="Двойной клик — вернуть ×1">×${fmtW(it.w)}</span>` : ''}
                    <button type="button" class="chm-row-btn chm-trow-pin${pinned ? ' chm-active' : ''}" title="${pinned ? 'Открепить' : 'Закрепить: рандом не уберёт'}"><i class="fa-solid fa-thumbtack"></i></button>
                    <button type="button" class="chm-row-btn chm-trow-ban" title="В бан: уберу и больше не предложу"><i class="fa-solid fa-ban"></i></button>
                    <button type="button" class="chm-row-btn chm-trow-x" title="Убрать из выбора"><i class="fa-solid fa-xmark"></i></button>
                </span>
            </div>
            ${it.weightable ? `<input type="range" class="chm-trow-w" min="${W_MIN}" max="${W_MAX}" step="${W_STEP}" value="${it.w}" aria-label="Вес тега" title="Двойной клик — вернуть ×1">` : ''}
        </div>`;
}

/** Список «Теги»: по блокам (общее, персонажи) каждый тег промта строкой. */
function renderTagList(built) {
    if (!tagsEl) return;
    const box = tagsEl.querySelector('.chm-scene-rows');
    const note = tagsEl.querySelector('.chm-trow-note');
    const weightsOn = getSettings().toggles.weights;
    note.hidden = weightsOn;
    note.textContent = weightsOn ? '' : '// веса выключены тумблером «веса» в режиме «Персонаж»: ползунки на месте, но в промт веса не идут';
    tagsEl.querySelector('.chm-tags-resetw').hidden = !Object.keys(st().wt || {}).length;
    const blocks = (built.rows || []).filter((b) => b.items.length);
    if (!blocks.length) {
        box.innerHTML = '<div class="chm-prompt-empty">// тут появятся теги сцены: выбери позу или чипы слева</div>';
        return;
    }
    box.innerHTML = blocks.map((b) => `
        <div class="chm-trow-head chm-mono-label">${escapeHtml(b.title)} · ${b.items.length}</div>
        ${b.items.map((it) => trowHtml(b.block, it)).join('')}`).join('');
}

function onTagsClick(e) {
    if (!data) return;
    if (e.target.closest('.chm-tags-resetw')) {
        st().wt = {};
        save();   // веса уходят из промта, список перерисуется без ползунков не на единице
        return;
    }
    const row = e.target.closest('.chm-trow[data-group]');
    if (!row) return;
    const owner = ownerOf(row);
    const group = row.dataset.group;
    const chip = row.dataset.d;
    if (e.target.closest('.chm-trow-pin')) {
        const pins = getPins(owner, group);
        setPins(owner, group, pins.includes(chip) ? pins.filter((x) => x !== chip) : [...pins, chip]);
        renderGroup(owner, group);
        save();
        return;
    }
    if (e.target.closest('.chm-trow-x')) {
        setSel(owner, group, getSel(owner, group).filter((x) => x !== chip));
        renderGroup(owner, group);
        if (owner === ACT_OWNER) renderActRows();
        renderSecMenu();
        save();
        return;
    }
    if (e.target.closest('.chm-trow-ban')) banChipWithUndo(owner, group, chip, true);
}

/** Двойной клик по ползунку или по подписи веса возвращает ×1. */
function onTagsDblClick(e) {
    if (!data || !e.target.closest?.('.chm-trow-w, .chm-row-w')) return;
    const row = e.target.closest('.chm-trow');
    const slider = row?.querySelector('.chm-trow-w');
    if (!slider) return;
    slider.value = '1';
    onTagsInput({ target: slider });
}

/** Ползунок веса: меняем st.wt, обновляем промт; сам список не перерисовываем, чтобы не сбить ползунок. */
function onTagsInput(e) {
    const slider = e.target.closest?.('.chm-trow-w');
    if (!slider || !data) return;
    const row = slider.closest('.chm-trow');
    const w = clampW(slider.value);
    const block = row.dataset.block;
    const wt = st().wt;
    const m = (wt[block] = wt[block] || {});
    const k = bare(row.dataset.d);
    if (Math.abs(w - 1) < 0.001) delete m[k];
    else m[k] = w;
    if (!Object.keys(m).length) delete wt[block];
    row.querySelector('.chm-row-w').textContent = `×${fmtW(w)}`;
    tagsEl.querySelector('.chm-tags-resetw').hidden = !Object.keys(wt).length;
    saveSettings();
    renderSide(false, true);
    onSceneChange();
}

// ---------- События ----------

function save() {
    saveSettings();
    renderSide();
    renderCharsMeta();   // роли на карточках и строка «В сцене: …» зависят от позы и состава
    onSceneChange();
}

/** Сохранить свой чип (один тег, без запятых). */
function commitChip(owner, group) {
    const grpEl = findGroupEl(owner, group);
    const input = grpEl?.querySelector('.chm-det-input');
    if (!input) return;
    const text = input.value.trim();
    if (!text) {
        chipEditor = null;
        renderGroup(owner, group);
        return;
    }
    if (text.includes(',')) {
        const hint = grpEl.querySelector('.chm-det-hint');
        hint.textContent = 'Один тег на чип — без запятых';
        hint.hidden = false;
        input.focus({ preventScroll: true });
        return;
    }
    const s = st();
    const all = [...builtinOf(group), ...customList(group)];
    const existing = all.find((x) => x.toLowerCase() === text.toLowerCase());   // такой уже есть — просто выбираем его
    const value = existing || text;
    if (!existing) {
        if (!s.customChips[group]) s.customChips[group] = [];
        s.customChips[group].push(value);
    }
    const sel = getSel(owner, group);
    if (!sel.includes(value)) setSel(owner, group, [...sel, value]);
    chipEditor = null;
    if (owner === ACT_OWNER) renderActRows();
    renderGroupEverywhere(group);   // свой чип общий для категории: он появляется у всех персонажей (выбран только у этого)
    renderSecMenu();
    save();
}

function onClick(e) {
    if (!data) return;
    const s = st();
    const t = e.target;

    // Ввод своего чипа открыт, а кликнули мимо него: отменяем ввод (клик съедаем, чтобы не промахнуться по чипам)
    if (chipEditor && !t.closest('.chm-det-edit')) {
        const g = chipEditor;
        chipEditor = null;
        renderGroup(g.owner, g.group);
        return;
    }
    // Меню «Разделы» и библиотека закрываются кликом мимо
    if (secMenuOpen && !t.closest('.chm-scene-secwrap')) setSecMenu(false);
    if (libOpen && !t.closest('.chm-poselib') && !t.closest('.chm-frame-pose')) setLib(false);

    if (t.closest('.chm-scene-roll')) {
        rollScene();
        return;
    }
    // Шапка категории: 🚫 бан, 📌 закреп, 🎲 только эта категория
    const catBan = t.closest('.chm-cat-ban');
    if (catBan) {
        const g = catBan.closest('.chm-scene-grp').dataset.group;
        const on = toggleCatBan(g);
        refreshBans();   // бан категории общий: шапки и чипы обновляются у всех персонажей
        if (on) showUndo(`«${g}» в бане`, () => {
            removeCatBan(g);
            refreshBans();
        });
        return;
    }
    const catPin = t.closest('.chm-cat-pin');
    if (catPin) {
        const grpEl = catPin.closest('.chm-scene-grp');
        togglePinGroup(ownerOf(grpEl), grpEl.dataset.group);
        return;
    }
    const catDice = t.closest('.chm-cat-dice');
    if (catDice) {
        const grpEl = catDice.closest('.chm-scene-grp');
        rollGroup(ownerOf(grpEl), grpEl.dataset.group);
        return;
    }
    if (t.closest('.chm-scene-banlist')) {
        setSecMenu(false);
        openSceneBanList(refreshBans);
        return;
    }
    if (t.closest('.chm-pose-editcur')) {
        openPoseEditor(s.pose);
        return;
    }
    const poseEdit = t.closest('.chm-pose-edit');
    if (poseEdit) {
        openPoseEditor(poseEdit.closest('.chm-pose').dataset.pose);
        return;
    }
    if (t.closest('.chm-hide18')) {
        s.hide18 = !s.hide18;
        applyActToggles();
        applyOpenStates();
        renderActRows();
        renderSecMenu();
        save();
        return;
    }
    const pmode = t.closest('.chm-pmode-btn');
    if (pmode) {
        s.pmode = pmode.dataset.pmode === 'premade' ? 'premade' : 'builder';
        applyPmode();
        applyOpenStates();
        renderChars();
        renderComicRow();
        save();
        return;
    }
    // Участники действия: буквами отмечаем, кто и кому (один человек не бывает и «кто», и «кому» у одного действия)
    const actL = t.closest('.chm-act-l');
    if (actL) {
        const row = actL.closest('.chm-act-row');
        const e = s.acts.find((x) => x.g === row.dataset.g && x.t === row.dataset.t);
        if (e) {
            const role = actL.dataset.role;
            const other = role === 'who' ? 'whom' : 'who';
            const i = Number(actL.dataset.i);
            const set = new Set(e[role]);
            if (set.has(i)) set.delete(i);
            else {
                set.add(i);
                e[other] = e[other].filter((x) => x !== i);
            }
            e[role] = [...set].sort((a, b) => a - b);
            renderActRows();
            save();
        }
        return;
    }
    const actX = t.closest('.chm-act-x');
    if (actX) {
        const row = actX.closest('.chm-act-row');
        const g = row.dataset.g;
        dropWeights(ACT_OWNER, row.dataset.t);
        s.acts = s.acts.filter((x) => !(x.g === g && x.t === row.dataset.t));
        renderGroup(ACT_OWNER, g);
        renderActRows();
        renderSecMenu();
        save();
        return;
    }
    if (t.closest('.chm-slot-swap')) {
        swapChars();
        return;
    }
    const up = t.closest('.chm-char-up');
    const down = t.closest('.chm-char-down');
    if (up || down) {
        moveChar(Number(t.closest('.chm-char-sec').dataset.idx), up ? -1 : 1);
        return;
    }
    if (t.closest('.chm-char-del')) {
        const idx = Number(t.closest('.chm-char-sec').dataset.idx);
        s.chars.splice(idx, 1);
        remapActs((i) => (i === idx ? -1 : (i > idx ? i - 1 : i)));
        for (let i = s.chars.length; i < MAX_CHARS; i++) {   // правки и веса блока убранного персонажа не висят
            delete s.edits[LETTERS[i].toLowerCase()];
            delete s.wt[LETTERS[i].toLowerCase()];
        }
        while (s.chars.length < MIN_CHARS) s.chars.push(emptyChar());
        renderChars();
        renderActRows();
        for (const g of Object.keys(data.actGroups)) renderGroup(ACT_OWNER, g);   // чип действия, у которого не осталось участников, гаснет
        renderSecMenu();
        save();
        return;
    }
    if (t.closest('.chm-char-add')) {
        if (s.chars.length < MAX_CHARS) {
            s.chars.push({ ...emptyChar(), open: true });
            renderChars();
            renderActRows();
            save();
        }
        return;
    }

    // Замок персонажа: «Случайная сцена» его детали не трогает
    const charLock = t.closest('.chm-char-lock');
    if (charLock) {
        const card = s.chars[Number(charLock.closest('.chm-char-sec').dataset.idx)];
        card.lock = !card.lock;
        charLock.classList.toggle('chm-active', card.lock);
        charLock.setAttribute('aria-pressed', String(card.lock));
        charLock.querySelector('i').className = `fa-solid ${card.lock ? 'fa-lock' : 'fa-lock-open'}`;
        saveSettings();
        return;
    }

    // Разделы и категории
    const secHead = t.closest('.chm-sec-head');
    if (secHead) {
        const secEl = secHead.closest('.chm-scene-sec');
        if (secEl.dataset.sec === 'char') {
            const i = Number(secEl.dataset.idx);
            s.chars[i].open = !isCharOpen(i);
        } else {
            const id = secEl.dataset.sec;
            s.ui.open[id] = !isSecOpen(id);
        }
        saveSettings();
        applyOpenStates();
        return;
    }
    const grpToggle = t.closest('.chm-catbox-toggle');
    if (grpToggle) {
        const grpEl = grpToggle.closest('.chm-scene-grp');
        const owner = ownerOf(grpEl);
        setGroupOpen(owner, grpEl.dataset.group, !isGroupOpen(owner, grpEl.dataset.group));
        saveSettings();
        applyOpenStates();
        return;
    }
    if (t.closest('.chm-scene-collapse')) {
        collapseStep();
        return;
    }
    if (t.closest('.chm-scene-eye')) {
        setSecMenu(!secMenuOpen);
        return;
    }

    const lock = t.closest('.chm-lock');
    if (lock) {
        const key = lock.dataset.lock;
        if (!LOCK_KEYS.includes(key)) return;
        s.locks[key] = !s.locks[key];
        lock.classList.toggle('chm-active', s.locks[key]);
        lock.setAttribute('aria-pressed', String(s.locks[key]));
        lock.querySelector('i').className = `fa-solid ${s.locks[key] ? 'fa-lock' : 'fa-lock-open'}`;
        saveSettings();
        return;
    }

    // Поза: фильтр-чип, поле, ‹ ›, библиотека
    if (t.closest('.chm-pf-toggle')) {
        pfOpen = !pfOpen;
        renderPf();
        return;
    }
    const pfChip = t.closest('.chm-pf-chip');
    if (pfChip) {
        const id = pfChip.dataset.pf;
        s.pf = s.pf.includes(id) ? s.pf.filter((x) => x !== id) : [...s.pf, id];
        afterPoseFilterChange();
        return;
    }
    if (t.closest('.chm-pf-reset')) {
        s.pf = [];
        afterPoseFilterChange();
        return;
    }
    if (t.closest('.chm-pose-filter')) {
        s.pf = [];
        s.cat = 'all';
        col.querySelectorAll('.chm-scene-cat').forEach((b) => b.classList.toggle('chm-active', b.dataset.cat === 'all'));
        renderPoseList();
        updatePoseLabel();
        saveSettings();
        return;
    }
    if (t.closest('.chm-pose-current')) {
        setLib(!libOpen);
        return;
    }
    if (t.closest('.chm-pose-prev')) {
        stepPose(-1);
        return;
    }
    if (t.closest('.chm-pose-next')) {
        stepPose(1);
        return;
    }
    const cat = t.closest('[data-cat]');
    if (cat && cat.classList.contains('chm-scene-cat')) {
        s.cat = cat.dataset.cat;
        col.querySelectorAll('.chm-scene-cat').forEach((b) => b.classList.toggle('chm-active', b === cat));
        const list = filteredPoses();
        // как у подруги: если позы нет в разделе, встаёт первая настоящая («— пусто —» всегда в списке, но сама собой не встаёт)
        if (list.length && !list.includes(s.pose)) s.pose = list.find((n) => !data.poses[n].empty) || list[0];
        renderPoseList();
        updatePoseLabel();
        renderChars();
        renderComicRow();
        save();
        return;
    }
    const pose = t.closest('.chm-pose');
    if (pose) {
        setPose(pose.dataset.pose);
        setLib(false);
        return;
    }

    // Чипы: свои (удалить, добавить, сохранить, отмена)
    const del = t.closest('.chm-det-x');
    if (del) {
        const g = del.dataset.group;
        const d = del.dataset.d;
        s.customChips[g] = customList(g).filter((x) => x !== d);
        removeChipBan(g, d);   // чипа больше нет — его бан, закрепы и веса уходят вместе с ним
        for (const b of Object.keys(s.wt)) {
            delete s.wt[b][bare(d)];
            if (!Object.keys(s.wt[b]).length) delete s.wt[b];
        }
        for (const c of s.chars) {
            if (!c.sel?.[g]) continue;
            c.sel[g] = c.sel[g].filter((x) => x !== d);
            if (!c.sel[g].length) delete c.sel[g];
            c.pins = cleanPins(c.pins, c.sel);
        }
        s.acts = s.acts.filter((x) => !(x.g === g && x.t === d));
        renderActRows();
        if (s.env[g]) {
            s.env[g] = s.env[g].filter((x) => x !== d);
            if (!s.env[g].length) delete s.env[g];
        }
        s.envPins = cleanPins(s.envPins, s.env);
        renderGroupEverywhere(g);
        renderSecMenu();
        updateBanBtn();
        save();
        return;
    }
    const add = t.closest('.chm-det-add');
    if (add) {
        const grpEl = add.closest('.chm-scene-grp');
        chipEditor = { owner: ownerOf(grpEl), group: grpEl.dataset.group };
        renderGroup(chipEditor.owner, chipEditor.group);
        return;
    }
    if (t.closest('.chm-det-ok')) {
        const ed = t.closest('.chm-det-edit');
        commitChip(ownerOf(ed), ed.dataset.group);
        return;
    }
    if (t.closest('.chm-det-cancel')) {
        const ed = t.closest('.chm-det-edit');
        chipEditor = null;
        renderGroup(ownerOf(ed), ed.dataset.group);
        return;
    }

    // Чипы: выбор (у этого персонажа, в этой категории)
    const det = t.closest('.chm-det');
    if (det) {
        const grpEl = det.closest('.chm-scene-grp');
        const owner = ownerOf(grpEl);
        const g = grpEl.dataset.group;
        const d = det.dataset.d;
        const set = new Set(getSel(owner, g));
        if (set.has(d)) set.delete(d);
        else {
            if (SINGLE_CATS.has(g)) set.clear();
            set.add(d);
        }
        setSel(owner, g, [...set]);
        renderGroup(owner, g);
        if (owner === ACT_OWNER) renderActRows();
        renderSecMenu();
        save();
        return;
    }

    if (t.closest('.chm-scene-undo')) {
        undoScene();
        return;
    }
    if (t.closest('.chm-scene-mine')) {
        openScenes();
        return;
    }
    if (t.closest('.chm-rnd-edit')) {
        openPresets();
        return;
    }
    if (t.closest('.chm-scene-reset')) {
        pushHistory();
        s.shot = '';
        s.env = {};
        s.acts = [];
        s.edits = {};   // «Очистить» тоже сбрасывает ручные правки промта, веса и закрепы
        s.wt = {};
        s.envPins = {};
        s.chars.forEach((c) => { c.sel = {}; c.pins = {}; });
        renderCol();
        save();
    }
}

/** Enter сохраняет свой чип, Esc отменяет ввод (и не закрывает окно). */
function onKeydown(e) {
    const q = e.target.closest?.('.chm-chipq');
    if (q && e.key === 'Escape' && q.value) {   // Esc в поиске очищает его (и не закрывает окно)
        e.preventDefault();
        e.stopPropagation();
        q.value = '';
        chipQuery = '';
        applySearch();
        return;
    }
    const pe = e.target.closest?.('.chm-pose-edit');
    if (pe && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        e.stopPropagation();
        openPoseEditor(pe.closest('.chm-pose').dataset.pose);
        return;
    }
    const input = e.target.closest?.('.chm-det-input');
    if (!input) return;
    const ed = input.closest('.chm-det-edit');
    if (e.key === 'Enter') {
        e.preventDefault();
        commitChip(ownerOf(ed), ed.dataset.group);
    } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        const g = chipEditor;
        chipEditor = null;
        if (g) renderGroup(g.owner, g.group);
    }
}

function onInput(e) {
    if (!data) return;
    if (e.target.closest('.chm-chipq')) {
        chipQuery = e.target.value;
        applySearch();
        return;
    }
    if (e.target.closest('.chm-scene-q')) {
        st().q = e.target.value;
        renderPoseList();
        saveSettings();
        return;
    }
    const tags = e.target.closest('.chm-slot-tags');
    if (tags) {
        st().chars[Number(tags.closest('.chm-slot').dataset.idx)].text = tags.value;
        save();   // слот не перерисовываем — иначе пропадёт фокус в поле
        return;
    }
    const name = e.target.closest('.chm-slot-name');
    if (name) {
        st().chars[Number(name.closest('.chm-slot').dataset.idx)].name = name.value;
        save();
    }
}

function onChange(e) {
    if (!data) return;
    if (e.target.closest('.chm-rnd-preset')) {
        setActivePreset(e.target.value);
        return;
    }
    if (e.target.closest('.chm-nsfw')) {
        st().nsfw = e.target.value;
        save();
    } else if (e.target.closest('.chm-slot-src')) {
        const card = e.target.closest('.chm-slot');
        const slot = st().chars[Number(card.dataset.idx)];
        const v = e.target.value;
        if (v === 't') {
            slot.src = 'text';
            slot.charId = '';
        } else if (v.startsWith('c:')) {
            slot.src = 'char';
            slot.charId = v.slice(2);
            // имя в промте: имя персонажа, если оно латиницей, иначе пусто (впишут руками)
            slot.name = latinName((getSettings().characters || []).find((c) => c.id === slot.charId)?.name);
            card.querySelector('.chm-slot-name').value = slot.name;
        } else {
            slot.src = '';
            slot.charId = '';
        }
        card.querySelector('.chm-slot-text').hidden = slot.src !== 'text';
        card.querySelector('.chm-slot-empty').hidden = Boolean(slot.src);   // подсказку заполнит renderCharsMeta (в save)
        save();
    } else if (e.target.closest('.chm-secmenu input[data-cat]')) {
        st().ui.hidden[e.target.dataset.cat] = !e.target.checked;   // глаз скрывает категорию у всех персонажей сразу
        applyOpenStates();
        renderActRows();   // скрытые категории из полоски «Выбрано» уходят
        renderSecMenu();
        save();   // скрытая категория в промте не участвует
    } else if (e.target.closest('.chm-comic-toggle')) {
        st().comic = e.target.checked;
        renderComicRow();
        save();
    } else if (e.target.closest('.chm-slot-gender')) {
        st().chars[Number(e.target.closest('.chm-slot').dataset.idx)].gender = e.target.value;
        save();
    }
}

/** Быстрый поиск по позам: «/» в режиме «Сцена». */
export function focusPoseSearch() {
    if (!data || !col) return;
    const sec = col.querySelector('.chm-scene-sec[data-sec="pose"]');
    if (sec && !sec.classList.contains('chm-open')) {
        st().ui.open.pose = true;
        saveSettings();
        applyOpenStates();
    }
    setLib(true);
}

/**
 * Встроить экран сцены в окно.
 * @param {HTMLElement} mainEl — .chm-main (там колонки)
 * @param {HTMLElement} panelEl — .chm-panel (правая колонка)
 * @param {{ onChange?: Function, getDb?: () => object|null }} callbacks   getDb — база тегов для сборки персонажей слотов
 */
export function initScene(mainEl, panelEl, callbacks = {}) {
    onSceneChange = callbacks.onChange || (() => {});
    getDb = callbacks.getDb || (() => null);

    col = document.createElement('section');
    col.className = 'chm-col chm-scene-col';
    col.dataset.col = 'scene';
    mainEl.insertBefore(col, panelEl);
    col.addEventListener('click', onClick);
    col.addEventListener('input', onInput);
    col.addEventListener('change', onChange);
    col.addEventListener('keydown', onKeydown);
    col.addEventListener('contextmenu', onContextMenu);   // правый клик (долгий тап) по чипу — в бан
    // Клик мимо колонки тоже закрывает библиотеку, меню «Разделы» и ввод чипа
    document.addEventListener('click', (e) => {
        // composedPath: к этому моменту кликнутый элемент мог быть уже перерисован (отцеплен), contains() ошибся бы
        if (col && !e.composedPath().includes(col)) closeSceneOverlays();
    });

    side = document.createElement('div');
    side.className = 'chm-scene-side';
    side.innerHTML = sideHtml();
    side.addEventListener('click', onSideClick);
    side.addEventListener('input', onSideInput);
    const head = panelEl.querySelector('.chm-panel-head');
    if (head) head.after(side);
    else panelEl.prepend(side);

    initScenes({ load: applySavedScene });   // «Мои сцены» (этап 17)
    initPresets({ catalog: presetCatalog, onChange: refreshPresetSelect });   // пресеты рандома (этап 18)

    // Список «Теги» — под блоком генерации (как у «Персонажа»)
    tagsEl = document.createElement('div');
    tagsEl.className = 'chm-scene-tags';
    tagsEl.innerHTML = `
        <div class="chm-trows-head"><span class="chm-mono-label">теги</span> <button type="button" class="chm-linkbtn chm-tags-resetw" title="Вернуть всем тегам вес ×1" hidden>Сбросить веса</button></div>
        <div class="chm-set-hint chm-trow-note" hidden></div>
        <div class="chm-trows chm-scene-rows"></div>`;
    tagsEl.addEventListener('click', onTagsClick);
    tagsEl.addEventListener('input', onTagsInput);
    tagsEl.addEventListener('dblclick', onTagsDblClick);
    const gen = panelEl.querySelector('.chm-gen');
    if (gen) gen.after(tagsEl);
    else panelEl.append(tagsEl);
}

export function isSceneReady() {
    return renderedOnce;
}
