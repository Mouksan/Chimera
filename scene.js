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
// Безопасность (safety.js) вшита: adult man / adult woman / adult в каждом блоке, анти-детские теги в негативе,
// вычистка тегов про возраст.

import { getSettings, saveSettings, escapeHtml } from './store.js';
import { ADULT_TAG, ANTI_CHILD_NEG, stripUnsafeTags, stripUnsafeText, withSafeNegative } from './safety.js';
import { buildPrompt } from './builder.js';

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
    // open / grp — развёрнут ли раздел и какие его категории открыты (open не задан → открыт только первый)
    return { src: '', charId: '', text: '', gender: '', name: '', sel: {}, lock: false };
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
    data.hay = new Map(data.names.map((n) => [n, normQuery(`${n} ${(poses[n].sh || []).join(' ')}`)]));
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
    const env = {};
    for (const g of Object.keys(data.envGroups)) {
        const valid = new Set([...data.envGroups[g], ...(st.customChips[g] || [])]);
        const list = [...new Set((Array.isArray(st.env?.[g]) ? st.env[g] : []).filter((t) => valid.has(t)))];
        if (list.length) env[g] = list;
    }
    st.env = env;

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
        acts.push({ g: e.g, t: e.t, who, whom });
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

/** Выбранные детали персонажа по порядку категорий; скрытые категории пропускаем. */
function visibleDetails(card) {
    const out = [];
    for (const g of Object.keys(data.detGroups)) {
        if (isHidden(g)) continue;
        out.push(...(card?.sel?.[g] || []));
    }
    return out;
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

    // Ракурс: «без кадра» — берём из позы
    const shotKey = st.shot && data.shots[st.shot] ? st.shot : data.firstShot;
    const shotRaw = data.shots[shotKey] || [];
    const shotTags = shotRaw.length ? shotRaw : (a.cam || []);

    // «Сцена»: сеттинг, локация, обстановка, атмосфера (в этом порядке); скрытая категория в промте не участвует
    const env = {};
    for (const g of Object.keys(data.envGroups)) env[g] = isHidden(g) ? [] : (st.env?.[g] || []);
    const envTags = Object.values(env).flat();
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
        const details = visibleDetails(cards[i]);
        if (!roleNeeded(a, i) && !cardFilled(cards[i]) && !details.length && !isActor(i)) continue;
        const info = charInfo(i);
        const role = free ? 'free' : (i === 0 ? (shape.B ? 'source' : 'solo') : (i === 1 && shape.B ? 'target' : (i === 2 && shape.C ? 'third' : 'extra')));
        cast.push({ i, letter: LETTERS[i], role, ...info, eg: effGender(info.gender), custom: String(cards[i]?.name || '').trim(), details });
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
    const commonTags = edited('common', commonAuto, false);
    const personBlocks = people.map((p, i) => ({ key: p.key, label: p.label, who: p.who, lead: leadFor(p.gender), tags: edited(p.key, personAuto[i], true, [adultFor(p.eg)]) }));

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
        negative: withSafeNegative(negKept.join(', ')),
        negAlways: ANTI_CHILD_NEG,
        count: flat.length,
        own: [],
        charIds,
        removed,
        warnings,
        cardRoles,
        summary,
        sceneInfo: { mode: builder ? 'builder' : 'premade', pose: builder ? '' : st.pose, acts: acts.map(({ e }) => ({ g: e.g, t: e.t, who: e.who, whom: e.whom })), shot: st.shot || '', env, charDetails: Object.fromEntries(cast.map((p) => [p.letter, p.details])), chars: charIds, comic: comicOn ? a.story.length : 0 },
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
let onSceneChange = () => {};
let renderedOnce = false;
let libOpen = false;      // открыта ли «Библиотека поз»
let chipEditor = null;    // где открыт ввод своего чипа: { owner, group } (null — нигде)
let secMenuOpen = false;  // открыто ли меню «Разделы» (категории)

const POSE_SEC = { id: 'pose', title: 'Поза и кадр', en: 'POSE & FRAME' };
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

function setSel(owner, group, list) {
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
    const rest = data.names.filter((n) => !data.poses[n].empty && (cat === 'all' || data.poses[n].c === cat) && hit(n));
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

function renderPoseList() {
    if (!col) return;
    const list = filteredPoses();
    const real = list.filter((n) => !data.poses[n].empty).length;
    const box = col.querySelector('.chm-scene-poses');
    box.innerHTML = list.map(poseButton).join('') || '<div class="chm-prompt-empty">// ничего не нашла — попробуй короче или по-английски</div>';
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
        chip.hidden = st().cat === 'all';
        chip.textContent = cat ? `${cat.label} ✕` : '';
    }
}

function shotOptions() {
    const cur = st().shot;
    return Object.keys(data.shots).map((k, i) => {
        const value = i === 0 ? '' : k;
        return `<option value="${escapeHtml(value)}" ${value === cur ? 'selected' : ''}>${escapeHtml(k)}</option>`;
    }).join('');
}

// ----- «Детали»: группы-категории и чипы со своим «＋» -----

function chipHtml(text, group, custom, chosen) {
    const on = chosen.has(text);
    const main = `<button type="button" class="chm-det${custom ? ' chm-custom' : ''}${on ? ' chm-active' : ''}" data-d="${escapeHtml(text)}" aria-pressed="${on}">${escapeHtml(text)}</button>`;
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

function groupHtml(owner, group) {
    const open = isGroupOpen(owner, group);
    const { n, total } = groupCount(owner, group);
    return `
        <div class="chm-catbox chm-scene-grp${open ? ' chm-open' : ''}" data-owner="${owner}" data-group="${escapeHtml(group)}"${isHidden(group) ? ' hidden' : ''}>
            <div class="chm-catbox-head">
                <button type="button" class="chm-catbox-toggle" aria-expanded="${open}">
                    <i class="fa-solid fa-chevron-down chm-chev"></i>
                    <span class="chm-catbox-title">${escapeHtml(group)}</span>
                    <span class="chm-catbox-mode">· мультивыбор</span>
                </button>
                <span class="chm-catbox-count${n ? ' chm-has' : ''}">${n ? `${n} / ${total}` : total}</span>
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
    el.querySelector('.chm-catbox-body').innerHTML = chipsBodyHtml(owner, group);
    if (chipEditor && chipEditor.owner === owner && chipEditor.group === group) el.querySelector('.chm-det-input')?.focus({ preventScroll: true });
}

/** Свои чипы общие для категории: появился или пропал чип — обновляем эту категорию у всех персонажей. */
function renderGroupEverywhere(group) {
    for (const el of col?.querySelectorAll('.chm-scene-grp') || []) {
        if (el.dataset.group === group) renderGroup(ownerOf(el), group);
    }
}

function lockBtn(key) {
    const on = Boolean(st().locks[key]);
    return `<button type="button" class="chm-lock${on ? ' chm-active' : ''}" data-lock="${key}" aria-pressed="${on}" title="Не менять при «Случайной сцене»"><i class="fa-solid ${on ? 'fa-lock' : 'fa-lock-open'}"></i></button>`;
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
    const toggle = col.querySelector('.chm-comic-toggle');
    if (!toggle) return;
    toggle.disabled = !story;
    toggle.checked = on;
    col.querySelector('.chm-comic-count').textContent = story ? plural(a.story.length, 'кадр', 'кадра', 'кадров') : '';
    col.querySelector('.chm-comic-hint').textContent = !story
        ? 'У этой позы нет сюжета — одна картинка'
        : (on ? 'В комиксе ракурс задаёт сам кадр' : '');
    const shot = col.querySelector('.chm-scene-shot');
    if (shot) shot.disabled = on;
}

// ----- Разделы -----

function isSecHidden(id) {
    // раздел прячется, когда скрыты все его категории; «Взаимодействие» — ещё и в режиме «Готовая поза»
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
    return isSecOpen('pose') || (!isSecHidden('act') && isSecOpen('act')) || (!isSecHidden('env') && isSecOpen('env'));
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
        <div class="chm-pmode">
            <button type="button" class="chm-chip chm-pmode-btn" data-pmode="builder">Конструктор</button>
            <button type="button" class="chm-chip chm-pmode-btn" data-pmode="premade">Готовая поза</button>
        </div>
        <div class="chm-set-hint chm-pmode-hint">В режиме «Конструктор» готовая поза не используется</div>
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
            <div class="chm-frame-cell">
                <div class="chm-frame-label"><i class="fa-solid fa-camera"></i> Ракурс ${lockBtn('shot')}</div>
                <select class="text_pole chm-scene-shot">${shotOptions()}</select>
            </div>
            <div class="chm-poselib" hidden>
                <div class="chm-card-head"><i class="fa-solid fa-book-open"></i> Библиотека поз <span class="chm-scene-shown"></span></div>
                <label class="chm-search chm-scene-search">
                    <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                    <input type="search" class="chm-search-input chm-scene-q" placeholder="Найти позу…" autocomplete="off" spellcheck="false" value="${escapeHtml(s.q)}">
                </label>
                <div class="chm-scene-cats">${cats}</div>
                <div class="chm-scene-poses" role="listbox" aria-label="Поза"></div>
            </div>
        </div>
        <div class="chm-set-hint">Место теперь в разделе «Сцена»</div>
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

    const env = `
        <div class="chm-details-head">
            <span class="chm-set-hint">Сеттинг, локация, обстановка и атмосфера идут в общий блок промта. Если выбран хоть один тег, место из позы не используется</span>
            ${lockBtn('env')}
        </div>
        <div class="chm-scene-groups">${Object.keys(data.envGroups).map((g) => groupHtml(ENV_OWNER, g)).join('')}</div>`;

    return `
        <div class="chm-scene-bar">
            <button type="button" class="chm-btn chm-scene-roll" title="Перебросить всё, что не закреплено замочком"><i class="fa-solid fa-dice"></i> Случайная сцена</button>
            <button type="button" class="chm-btn chm-scene-reset" title="Сбросить ракурс, сцену, детали и действия (готовая поза остаётся)"><i class="fa-solid fa-rotate-left"></i> Очистить</button>
        </div>
        <div class="chm-scene-tools">
            <button type="button" class="chm-btn chm-scene-collapse"></button>
            <span class="chm-scene-secwrap">
                <select class="text_pole chm-nsfw" aria-label="NSFW" title="Авто: теги nsfw, explicit, uncensored ставятся, когда выбрано действие из «Интим» или «Особое» или включена готовая поза">
                    <option value="auto">NSFW: авто</option>
                    <option value="always">NSFW: всегда</option>
                    <option value="never">NSFW: никогда</option>
                </select>
                <button type="button" class="chm-btn chm-scene-eye" title="Показать / скрыть категории" aria-expanded="false" aria-label="Разделы"><i class="fa-solid fa-eye"></i></button>
                <div class="chm-secmenu" hidden></div>
            </span>
        </div>
        <div class="chm-slots-head">
            <span class="chm-chars-summary chm-set-hint"></span>
            <button type="button" class="chm-btn chm-slot-swap" title="Поменять A и B местами вместе с их деталями: актив остаётся активом, меняются люди"><i class="fa-solid fa-right-left"></i> Поменять местами</button>
        </div>
        <div class="chm-slots-body"></div>
        <div class="chm-chars-foot">
            <button type="button" class="chm-btn chm-char-add" title="До 5 персонажей"><i class="fa-solid fa-plus"></i> Добавить персонажа</button>
        </div>
        <div class="chm-set-hint">В режиме «Конструктор» ролей позы нет: актив и пассив считаются из выбранных действий, а в сцене те, у кого заполнена карточка, выбраны детали или кто участвует в действии. С готовой позой роли идут по порядку разделов: первый актив, второй пассив, третий (если у позы есть третий), остальные просто присутствуют в кадре. «Имя в промте» — латиницей, например Veyne: нужно, чтобы панели комикса ссылались на персонажей. У персонажа из «Моих» подставляется его имя, если оно латиницей.</div>
        ${sectionHtml(POSE_SEC, pose)}
        ${sectionHtml(ACT_SEC, act)}
        ${sectionHtml(ENV_SEC, env)}
`;
}

function partsHtml(built, editing) {
    if (!built.parts.length) return '<span class="chm-prompt-empty">// выбери позу слева</span>';
    const comma = '<span class="chm-pcomma">, </span>';
    return built.parts.map((p) => {
        const added = new Set(((p.edit && p.edit.add) || []).map(tagKey));
        const body = editing
            ? `<div class="chm-pedit-row">${p.lead ? `<span class="chm-pedit-lead">${escapeHtml(p.lead)},</span>` : ''}<textarea class="text_pole chm-pedit-area" data-key="${escapeHtml(p.key)}" rows="${Math.min(8, Math.max(2, Math.ceil(p.tags.join(', ').length / 42)))}" spellcheck="false" autocomplete="off">${escapeHtml(p.tags.join(', '))}</textarea></div>`
            : `<div class="chm-scene-text">${[...(p.lead ? [p.lead] : []), ...p.tags].map((t) => `<span class="chm-ptag${/^panel \d+:/.test(t) ? ' chm-ptag-panel' : ''}${added.has(tagKey(t)) ? ' chm-ptag-add' : ''}">${escapeHtml(t)}</span>`).join(comma)}</div>`;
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
    if (!e || (!e.add.length && !e.del.length)) return '';
    return `Правки: +${e.add.length} −${e.del.length} · <button type="button" class="chm-linkbtn chm-pedit-reset" data-key="${escapeHtml(p.key)}">Сбросить блок</button>`;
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
function renderSide(keepAreas = false) {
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
    side.querySelector('.chm-pedit-resetall').hidden = !Object.keys(st().edits || {}).length;
    side.querySelector('.chm-scene-route').textContent = built.nai
        ? '// NovelAI: по персонажам (общее + блок на каждого) · Наистера и таверна: склеенно'
        : '// склеенно: общее, потом персонажи (разбивка по персонажам выключена в настройках)';
    const warn = side.querySelector('.chm-scene-warn');
    warn.hidden = !built.warnings.length;
    warn.textContent = built.warnings.map((w) => `// ${w}`).join(' ');
    const removed = side.querySelector('.chm-scene-removed');
    removed.hidden = !built.removed;
    removed.textContent = built.removed ? `// убрала ${built.removed} тег. про возраст` : '';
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
        renderSide();
        saveSettings();
        onSceneChange();
        return;
    }
    if (t.closest('.chm-pedit-resetall')) {
        s.edits = {};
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
    const typed = splitList(area.value);
    const typedKeys = new Set(typed.map(tagKey));
    const autoKeys = new Set(part.auto.map(tagKey));
    const del = part.auto.filter((t) => !typedKeys.has(tagKey(t)));
    const add = cleanList(typed.filter((t) => !autoKeys.has(tagKey(t))));
    if (add.length || del.length) st().edits[key] = { add, del };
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
 * (положение, ноги, голова и взгляд) не трогаем. Ракурс — без «обрезает…»; в «Сцене» локация и атмосфера (сеттинг и обстановка только руками),
 * замок раздела держит; у каждого персонажа 2–5 своих деталей (замок персонажа держит).
 */
function rollScene() {
    const s = st();
    const L = s.locks;
    const premade = s.pmode === 'premade';
    s.edits = {};   // «Случайная сцена» — полная пересборка: ручные правки промта сбрасываются

    if (premade && !L.pose) {
        const pool = filteredPoses().filter((n) => !data.poses[n].empty && !(data.poses[n].third && !cardFilled(s.chars[2])));
        if (pool.length) s.pose = pick(pool);
    }
    if (!L.shot) {
        const keys = Object.keys(data.shots);
        const pool = keys.filter((k) => !k.includes('обрезает'));
        const key = pick(pool.length ? pool : keys);
        s.shot = key === keys[0] ? '' : key;
    }
    // Сцена: бросаем локацию и атмосферу (сеттинг и обстановку не трогаем). Если у готовой позы своё место, локацию и атмосферу очищаем — работает место позы
    if (!L.env) {
        const own = premade ? data.poses[s.pose]?.place : null;
        for (const [g, [lo, hi]] of Object.entries(ENV_ROLL)) {
            if (isHidden(g)) continue;
            const pool = data.envGroups[g] || [];
            const want = own && own.length ? 0 : Math.min(lo + Math.floor(Math.random() * (hi - lo + 1)), pool.length);
            const chosen = new Set();
            while (chosen.size < want) chosen.add(pick(pool));
            if (chosen.size) s.env[g] = [...chosen];
            else delete s.env[g];
        }
    }
    // Детали: у каждого персонажа свои, 2–5 встроенных чипов из его видимых категорий (кроме тела — это конструктор позы); замок персонажа держит.
    // Бросаем тем, кто в сцене (по роли или с заполненной карточкой); в «Конструкторе» — всем карточкам. Свои чипы рандом не берёт
    const a = premade ? data.poses[s.pose] : BLANK;
    const cats = Object.keys(data.detGroups).filter((g) => !isHidden(g) && !BODY_CATS.includes(g));
    s.chars.forEach((card, i) => {
        if (card.lock) return;
        if (!a?.empty && !roleNeeded(a, i) && !cardFilled(card)) return;
        const body = {};
        for (const g of BODY_CATS) if (card.sel?.[g]) body[g] = card.sel[g];
        card.sel = { ...body, ...rollSel(cats) };
    });
    renderCol();
    save();
}

/** 2–5 случайных встроенных чипов из видимых категорий → { категория: [теги] }. */
function rollSel(cats) {
    const pool = cats.flatMap((g) => (data.detGroups[g] || []).map((t) => [g, t]));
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
        for (let i = s.chars.length; i < MAX_CHARS; i++) delete s.edits[LETTERS[i].toLowerCase()];   // правки блока убранного персонажа не висят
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
    if (t.closest('.chm-pose-filter')) {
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
        for (const c of s.chars) {
            if (!c.sel?.[g]) continue;
            c.sel[g] = c.sel[g].filter((x) => x !== d);
            if (!c.sel[g].length) delete c.sel[g];
        }
        s.acts = s.acts.filter((x) => !(x.g === g && x.t === d));
        renderActRows();
        if (s.env[g]) {
            s.env[g] = s.env[g].filter((x) => x !== d);
            if (!s.env[g].length) delete s.env[g];
        }
        renderGroupEverywhere(g);
        renderSecMenu();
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
        else set.add(d);
        setSel(owner, g, [...set]);
        renderGroup(owner, g);
        if (owner === ACT_OWNER) renderActRows();
        renderSecMenu();
        save();
        return;
    }

    if (t.closest('.chm-scene-reset')) {
        s.shot = '';
        s.env = {};
        s.acts = [];
        s.edits = {};   // «Очистить» тоже сбрасывает ручные правки промта
        s.chars.forEach((c) => { c.sel = {}; });
        renderCol();
        save();
    }
}

/** Enter сохраняет свой чип, Esc отменяет ввод (и не закрывает окно). */
function onKeydown(e) {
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
    if (e.target.closest('.chm-nsfw')) {
        st().nsfw = e.target.value;
        save();
    } else if (e.target.closest('.chm-scene-shot')) {
        st().shot = e.target.value;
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
}

export function isSceneReady() {
    return renderedOnce;
}
