// Chimera — фильтры поз (этап 18а).
//
// У каждой позы есть набор «меток»: часть считается сама (по флагам one / third / soft и по словам в названии и тегах sh / top / bot),
// часть — твои собственные (поле «Метки» в редакторе позы). Фильтры в библиотеке комбинируются так:
// внутри группы «или» (стоя или на коленях), между группами «и» (стоя И анал).
//
// Таблица слов — один список ниже: если автофильтр промахивается, правится здесь.
// Слово — это начало слова без учёта регистра («kiss» поймает kissing и kisses; «анал» — «анал» и «анальный»).

/** Группы автофильтров. words — слова для поиска в названии и тегах позы; flag — условие по флагам позы. */
export const POSE_FILTER_GROUPS = [
    {
        id: 'n', label: 'Сколько',
        items: [
            { id: 'n:solo', label: 'соло', flag: (p) => Boolean(p.one) },
            { id: 'n:two', label: 'двое', flag: (p) => !p.one && !p.third?.length },
            { id: 'n:three', label: 'трое', flag: (p) => Boolean(p.third?.length) },
        ],
    },
    {
        id: 'tone', label: 'Тон',
        items: [
            { id: 'tone:soft', label: 'нежно', flag: (p) => Boolean(p.soft) },
            { id: 'tone:sex', label: 'секс', flag: (p) => !p.soft },
        ],
    },
    {
        id: 'do', label: 'Что происходит',
        items: [
            { id: 'do:kiss', label: 'поцелуи и объятия', words: ['kiss', 'hug', 'embrac', 'cuddl', 'поцел', 'объят', 'обним', 'обнима'] },
            { id: 'do:oral', label: 'оральное', words: ['fellatio', 'deepthroat', 'blowjob', 'oral', 'cunnilingus', 'anilingus', 'rimming', '69', 'минет', 'римминг', 'облизыван', 'куннилингус'] },
            { id: 'do:anal', label: 'анал', words: ['anal sex', 'penis in anus', 'anal', 'анал'] },
            { id: 'do:hands', label: 'руками', words: ['handjob', 'masturbat', 'fingering', 'дрочк', 'ручн', 'пальц'] },
            { id: 'do:rub', label: 'трение', words: ['frottage', 'intercrural', 'grinding', 'фроттаж', 'трение', 'между бёдер', 'между бедер'] },
        ],
    },
    {
        id: 'pos', label: 'Положение',
        items: [
            { id: 'pos:stand', label: 'стоя', words: ['standing', 'стоя'] },
            { id: 'pos:knee', label: 'на коленях', words: ['kneeling', 'на колен'] },
            { id: 'pos:lie', label: 'лёжа', words: ['lying', 'prone', 'supine', 'лёжа', 'лежа'] },
            { id: 'pos:sit', label: 'сидя', words: ['sitting', 'seated', 'riding', 'cowgirl', 'сидя', 'сидени', 'наездник'] },
            { id: 'pos:fours', label: 'на четвереньках', words: ['on hands and knees', 'all fours', 'doggystyle', 'догги', 'четвер'] },
        ],
    },
];

/** Метка своя: id вида «tag:любимая». */
export const OWN_PREFIX = 'tag:';
export const OWN_LABEL = 'Мои метки';

function norm(text) {
    return String(text || '').toLowerCase().replace(/ё/g, 'е');
}

/** Слово встречается как начало слова (чтобы «69» не находилось внутри «1.69», а «kiss» — внутри «mis-kiss»). */
function hasWord(hay, word) {
    const w = norm(word);
    let from = 0;
    for (;;) {
        const i = hay.indexOf(w, from);
        if (i < 0) return false;
        if (i === 0 || !/[a-zа-я0-9]/.test(hay[i - 1])) return true;
        from = i + 1;
    }
}

/** Все id фильтров, подходящие позе: автоматические + её собственные метки. */
export function poseFilterIds(name, pose) {
    const hay = norm(`${name} ${(pose.sh || []).join(' ')} ${(pose.top || []).join(' ')} ${(pose.bot || []).join(' ')}`);
    const ids = new Set();
    for (const g of POSE_FILTER_GROUPS) {
        for (const it of g.items) {
            if (it.flag ? it.flag(pose) : it.words.some((w) => hasWord(hay, w))) ids.add(it.id);
        }
    }
    for (const t of pose.tags || []) ids.add(OWN_PREFIX + norm(t));
    return ids;
}

/** Группа фильтра по id (для «или внутри группы»). */
function groupOf(id) {
    if (id.startsWith(OWN_PREFIX)) return 'own';
    return id.split(':')[0];
}

/** Подходит ли поза выбранным фильтрам: внутри группы «или», между группами «и». Пустой выбор подходит всем. */
export function matchPoseFilters(poseIds, selected) {
    if (!selected || !selected.length) return true;
    const byGroup = new Map();
    for (const id of selected) {
        const g = groupOf(id);
        if (!byGroup.has(g)) byGroup.set(g, []);
        byGroup.get(g).push(id);
    }
    for (const ids of byGroup.values()) {
        if (!ids.some((id) => poseIds.has(id))) return false;
    }
    return true;
}

/** Метки из текста поля «Метки»: через запятую или точку с запятой, без повторов, не длиннее 30 знаков. */
export function cleanLabels(text) {
    const seen = new Set();
    const out = [];
    const list = Array.isArray(text) ? text : String(text || '').split(/[,;]/);
    for (const raw of list) {
        const v = String(raw).trim().replace(/\s+/g, ' ').slice(0, 30);
        const k = norm(v);
        if (!v || seen.has(k)) continue;
        seen.add(k);
        out.push(v);
    }
    return out;
}

/** Подпись фильтра по id (для плашек и окна пресетов). */
export function filterLabel(id) {
    if (id.startsWith(OWN_PREFIX)) return id.slice(OWN_PREFIX.length);
    for (const g of POSE_FILTER_GROUPS) {
        const it = g.items.find((x) => x.id === id);
        if (it) return it.label;
    }
    return id;
}
