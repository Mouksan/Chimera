// Chimera — пресеты рандома «Сцены» (этап 18б).
//
// Пресет сужает то, что бросает «Случайная сцена»:
//   cat + pf   — какие готовые позы (категория и фильтры из posefilters.js; работает вместе с тем, что выбрано в библиотеке);
//   acts       — из каких категорий «Взаимодействия» бросить одно-два действия в «Конструкторе» (пусто — действия не бросаются, как раньше);
//   dets       — какие категории деталей рандому можно трогать (остальные остаются как есть);
//   env        — какие категории раздела «Сцена» можно бросать;
//   cam        — бросать ли ракурс и крупность плана.
// Баны, закрепы и замки работают поверх пресета. 🎲 у категории пресет не трогает.
//
// Стартовые пресеты («Нежно», «Страсть», «Жёстко») только для чтения: из них делается своя копия.
// Свои лежат в settings.scene.rndPresets, выбранный — в settings.scene.rndPreset. В «Мои сцены» пресеты не входят.
//
// Каталог групп (какие бывают категории, позы, метки) даёт scene.js через initPresets({ catalog, onChange }).

import { getSettings, saveSettings, escapeHtml, makeId } from './store.js';
import { toast } from './notice.js';
import { POSE_FILTER_GROUPS, OWN_LABEL, filterLabel } from './posefilters.js';

let hooks = { catalog: () => ({ cats: [], acts: [], dets: [], env: [], ownTags: [] }), onChange: () => {} };
let view = 'list';      // 'list' | 'edit'
let draft = null;       // редактируемый пресет
let draftNew = false;

export function initPresets(h) {
    hooks = { ...hooks, ...h };
}

// ---------- Стартовые пресеты ----------

function builtins() {
    const cat = hooks.catalog();
    const only = (list, from) => list.filter((g) => from.includes(g));
    const without = (list, drop) => list.filter((g) => !drop.includes(g));
    const env = only(['Локация', 'Атмосфера'], cat.env);
    return [
        {
            id: 'b:soft', name: 'Нежно', builtin: true, cat: 'all', pf: ['tone:soft'],
            acts: only(['Милое', 'Романтичное', 'Поцелуи'], cat.acts),
            dets: without(cat.dets, ['Жидкости', 'Следы', 'Состояние члена', 'Состояние ануса']),
            env, cam: true,
        },
        {
            id: 'b:passion', name: 'Страсть', builtin: true, cat: 'all', pf: ['tone:sex'],
            acts: only(['Прелюдия', 'Дразнящее', 'Оральный', 'Анальный'], cat.acts),
            dets: [...cat.dets], env, cam: true,
        },
        {
            id: 'b:hard', name: 'Жёстко', builtin: true, cat: 'all', pf: ['tone:sex'],
            acts: only(['Дразнящее', 'БДСМ'], cat.acts),
            dets: [...cat.dets], env, cam: true,
        },
    ];
}

/** Привести сохранённый пресет в порядок: только существующие категории и поля нужного вида. */
export function cleanPreset(raw, cat = hooks.catalog()) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const list = (x, allowed) => [...new Set((Array.isArray(x) ? x : []).filter((v) => typeof v === 'string' && (!allowed || allowed.includes(v))))];
    const name = String(r.name || '').trim().slice(0, 60) || 'Мой пресет';
    return {
        id: typeof r.id === 'string' && r.id ? r.id : makeId(),
        name,
        cat: cat.cats.some((c) => c.id === r.cat) ? r.cat : 'all',
        pf: list(r.pf),
        acts: list(r.acts, cat.acts),
        dets: list(r.dets, cat.dets),
        env: list(r.env, cat.env),
        cam: r.cam !== false,
    };
}

function userPresets() {
    const st = getSettings().scene;
    if (!Array.isArray(st.rndPresets)) st.rndPresets = [];
    return st.rndPresets;
}

/** Привести хранилище в порядок (вызывает scene.js при нормализации). */
export function normalizePresets() {
    const st = getSettings().scene;
    const cat = hooks.catalog();
    const seen = new Set();
    st.rndPresets = userPresets().filter((p) => p && typeof p === 'object').map((p) => cleanPreset(p, cat)).filter((p) => !seen.has(p.id) && seen.add(p.id));
    if (!listPresets().some((p) => p.id === st.rndPreset)) st.rndPreset = '';
}

export function listPresets() {
    return [...builtins(), ...userPresets()];
}

/** Выбранный пресет или null («без пресета»). */
export function activePreset() {
    const id = getSettings().scene.rndPreset;
    return id ? listPresets().find((p) => p.id === id) || null : null;
}

/** Выпадающий список пресетов в верхней панели. */
export function presetOptionsHtml() {
    const cur = getSettings().scene.rndPreset;
    const opt = (id, name) => `<option value="${escapeHtml(id)}"${id === cur ? ' selected' : ''}>${escapeHtml(name)}</option>`;
    return [opt('', 'без пресета'), ...listPresets().map((p) => opt(p.id, p.name))].join('');
}

export function setActivePreset(id) {
    const st = getSettings().scene;
    st.rndPreset = listPresets().some((p) => p.id === id) ? id : '';
    saveSettings();
}

// ---------- Окно «Пресеты рандома» ----------

function modal() {
    return document.querySelector('#chm-overlay .chm-presets-modal');
}

function box() {
    return modal()?.querySelector('.chm-modal');
}

function summary(p) {
    const cat = hooks.catalog();
    const bits = [];
    const poses = [p.cat !== 'all' ? cat.cats.find((c) => c.id === p.cat)?.label : '', ...p.pf.map(filterLabel)].filter(Boolean);
    bits.push(`Позы: ${poses.length ? poses.join(', ') : 'любые'}`);
    bits.push(`Действия: ${p.acts.length ? p.acts.join(', ') : 'не бросает'}`);
    bits.push(`Детали: ${p.dets.length === cat.dets.length ? 'все' : `${p.dets.length} из ${cat.dets.length}`}`);
    bits.push(`Окружение: ${p.env.length ? p.env.join(', ') : 'не трогает'}`);
    bits.push(`Камера: ${p.cam ? 'бросает' : 'не трогает'}`);
    return bits.join(' · ');
}

function listHtml() {
    const active = getSettings().scene.rndPreset;
    const row = (p) => `
        <div class="chm-rp${p.id === active ? ' chm-active' : ''}" data-id="${escapeHtml(p.id)}">
            <div class="chm-rp-main">
                <div class="chm-rp-name">${escapeHtml(p.name)} ${p.builtin ? '<span class="chm-sc-badge">заготовка</span>' : ''}${p.id === active ? ' <span class="chm-sc-badge">выбран</span>' : ''}</div>
                <div class="chm-rp-sum">${escapeHtml(summary(p))}</div>
            </div>
            <div class="chm-rp-btns">
                <button type="button" class="chm-btn chm-btn-accent chm-rp-use">${p.id === active ? 'Снять' : 'Выбрать'}</button>
                <button type="button" class="chm-btn chm-rp-copy" title="Сделать свою копию и править">Копировать</button>
                ${p.builtin ? '' : '<button type="button" class="chm-icon-btn chm-rp-edit" title="Править"><i class="fa-solid fa-pen"></i></button><button type="button" class="chm-icon-btn chm-rp-del" title="Удалить пресет"><i class="fa-solid fa-trash"></i></button>'}
            </div>
        </div>`;
    return `
        <div class="chm-modal-head">
            <span class="chm-modal-title"><i class="fa-solid fa-sliders"></i> Пресеты рандома</span>
            <button type="button" class="chm-icon-btn chm-modal-close" title="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="chm-set-hint">Пресет сужает то, что бросает «Случайная сцена». Баны, закрепы и замки работают поверх него, а 🎲 у категории пресет не трогает.</div>
        <div class="chm-rp-list">${listPresets().map(row).join('')}</div>
        <div class="chm-modal-foot"><button type="button" class="chm-btn chm-rp-new"><i class="fa-solid fa-plus"></i> Новый пресет</button></div>`;
}

function chipGroupHtml(label, key, all, selected, hint = '', quick = false) {
    const sel = new Set(selected);
    return `
        <div class="chm-ed-field chm-rp-sec" data-key="${key}">
            <span class="chm-mono-label">${label}${quick ? ' <button type="button" class="chm-linkbtn chm-rp-all">все</button> <button type="button" class="chm-linkbtn chm-rp-none">ничего</button>' : ''}</span>
            <div class="chm-rp-chips">${all.map((g) => `<button type="button" class="chm-chip chm-rp-chip${sel.has(g) ? ' chm-active' : ''}" data-v="${escapeHtml(g)}">${escapeHtml(g)}</button>`).join('')}</div>
            ${hint ? `<div class="chm-set-hint">${hint}</div>` : ''}
        </div>`;
}

function editHtml() {
    const cat = hooks.catalog();
    const sel = new Set(draft.pf);
    const filterChip = (id, label) => `<button type="button" class="chm-chip chm-rp-pf${sel.has(id) ? ' chm-active' : ''}" data-v="${escapeHtml(id)}">${escapeHtml(label)}</button>`;
    const filters = POSE_FILTER_GROUPS.map((g) => `<div class="chm-pf-group"><span class="chm-mono-label">${g.label}</span><div class="chm-rp-chips">${g.items.map((it) => filterChip(it.id, it.label)).join('')}</div></div>`);
    if (cat.ownTags.length) filters.push(`<div class="chm-pf-group"><span class="chm-mono-label">${OWN_LABEL}</span><div class="chm-rp-chips">${cat.ownTags.map((t) => filterChip(t.id, t.label)).join('')}</div></div>`);
    return `
        <div class="chm-modal-head">
            <button type="button" class="chm-icon-btn chm-rp-back" title="К списку"><i class="fa-solid fa-arrow-left"></i></button>
            <span class="chm-modal-title">${draftNew ? 'Новый пресет' : 'Править пресет'}</span>
            <button type="button" class="chm-icon-btn chm-modal-close" title="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="chm-ed">
            <label class="chm-ed-field">
                <span class="chm-mono-label">название</span>
                <input type="text" class="text_pole chm-rp-name-in" maxlength="60" spellcheck="false" value="${escapeHtml(draft.name)}">
            </label>
            <div class="chm-ed-field">
                <span class="chm-mono-label">позы (в «Готовой позе»)</span>
                <select class="text_pole chm-rp-cat">${cat.cats.map((c) => `<option value="${c.id}"${c.id === draft.cat ? ' selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}</select>
                <div class="chm-rp-pfs">${filters.join('')}</div>
                <div class="chm-set-hint">Внутри группы «или», между группами «и». Работает вместе с категорией и фильтрами, выбранными в библиотеке поз.</div>
            </div>
            ${chipGroupHtml('действия (в «Конструкторе»)', 'acts', cat.acts, draft.acts, 'Пусто — «Случайная сцена» действия не бросает. Иначе берёт одно-два из отмеченных категорий.')}
            ${chipGroupHtml('детали', 'dets', cat.dets, draft.dets, 'Какие категории рандом может менять. Остальные остаются как есть.', true)}
            ${chipGroupHtml('окружение', 'env', cat.env, draft.env, 'Какие категории «Сцены» рандом может менять.')}
            <label class="checkbox_label chm-rp-camrow"><input type="checkbox" class="chm-rp-cam"${draft.cam ? ' checked' : ''}><span>Бросать ракурс и крупность плана</span></label>
        </div>
        <div class="chm-ed-foot">
            <button type="button" class="chm-btn chm-rp-back">Отмена</button>
            <button type="button" class="chm-btn chm-btn-accent chm-rp-save"><i class="fa-solid fa-floppy-disk"></i> Сохранить</button>
        </div>`;
}

function showList() {
    view = 'list';
    draft = null;
    const b = box();
    if (!b) return;
    b.innerHTML = listHtml();
    b.classList.remove('chm-chars-editing');
}

function showEdit(preset, isNew) {
    view = 'edit';
    draftNew = isNew;
    draft = structuredClone(preset);
    const b = box();
    if (!b) return;
    b.innerHTML = editHtml();
    b.classList.add('chm-chars-editing');
    b.scrollTo?.(0, 0);
}

function syncDraft() {
    const b = box();
    if (!b || !draft) return;
    draft.name = b.querySelector('.chm-rp-name-in')?.value ?? draft.name;
    draft.cat = b.querySelector('.chm-rp-cat')?.value ?? draft.cat;
    draft.cam = Boolean(b.querySelector('.chm-rp-cam')?.checked);
    const take = (key, sel) => [...b.querySelectorAll(`.chm-rp-sec[data-key="${key}"] .chm-rp-chip.chm-active`)].map((el) => el.dataset.v);
    draft.acts = take('acts');
    draft.dets = take('dets');
    draft.env = take('env');
    draft.pf = [...b.querySelectorAll('.chm-rp-pf.chm-active')].map((el) => el.dataset.v);
}

function save() {
    syncDraft();
    const p = cleanPreset(draft);
    const list = userPresets();
    const i = list.findIndex((x) => x.id === p.id);
    if (i >= 0) list[i] = p;
    else list.push(p);
    saveSettings();
    hooks.onChange();
    toast(`Пресет «${p.name}» сохранён`);
    showList();
}

function onClick(e) {
    const t = e.target;
    if (t.closest('.chm-modal-close')) {
        modal()?.remove();
        return;
    }
    if (view === 'edit') {
        if (t.closest('.chm-rp-back')) {
            showList();
            return;
        }
        if (t.closest('.chm-rp-save')) {
            save();
            return;
        }
        const chip = t.closest('.chm-rp-chip, .chm-rp-pf');
        if (chip) {
            chip.classList.toggle('chm-active');
            return;
        }
        const sec = t.closest('.chm-rp-sec');
        if (sec && (t.closest('.chm-rp-all') || t.closest('.chm-rp-none'))) {
            const on = Boolean(t.closest('.chm-rp-all'));
            sec.querySelectorAll('.chm-rp-chip').forEach((c) => c.classList.toggle('chm-active', on));
        }
        return;
    }
    if (t.closest('.chm-rp-new')) {
        const cat = hooks.catalog();
        showEdit(cleanPreset({ name: 'Мой пресет', dets: cat.dets, env: cat.env.filter((g) => ['Локация', 'Атмосфера'].includes(g)), cam: true, id: makeId() }), true);
        return;
    }
    const row = t.closest('.chm-rp');
    if (!row) return;
    const p = listPresets().find((x) => x.id === row.dataset.id);
    if (!p) return;
    if (t.closest('.chm-rp-use')) {
        setActivePreset(getSettings().scene.rndPreset === p.id ? '' : p.id);
        hooks.onChange();
        showList();
        return;
    }
    if (t.closest('.chm-rp-copy')) {
        showEdit(cleanPreset({ ...structuredClone(p), id: makeId(), name: `${p.name} (копия)` }), true);
        return;
    }
    if (t.closest('.chm-rp-edit')) {
        showEdit(p, false);
        return;
    }
    const del = t.closest('.chm-rp-del');
    if (del) {
        if (del.dataset.confirm !== '1') {
            del.dataset.confirm = '1';
            del.classList.add('chm-danger');
            del.innerHTML = '<i class="fa-solid fa-trash"></i> Точно?';
            setTimeout(() => {
                if (!del.isConnected) return;
                del.dataset.confirm = '';
                del.classList.remove('chm-danger');
                del.innerHTML = '<i class="fa-solid fa-trash"></i>';
            }, 3500);
            return;
        }
        const st = getSettings().scene;
        st.rndPresets = userPresets().filter((x) => x.id !== p.id);
        if (st.rndPreset === p.id) st.rndPreset = '';
        saveSettings();
        hooks.onChange();
        showList();
    }
}

function onKey(e) {
    if (e.key === 'Escape' && view === 'edit') {
        e.preventDefault();
        e.stopPropagation();
        showList();
        return;
    }
    if (e.key === 'Enter' && view === 'edit' && e.target.closest('.chm-rp-name-in')) {
        e.preventDefault();
        save();
    }
}

export function openPresets() {
    const win = document.querySelector('#chm-overlay .chm-window');
    if (!win || modal() || document.querySelector('#chm-overlay .chm-modal-wrap')) return;
    const wrap = document.createElement('div');
    wrap.className = 'chm-modal-wrap chm-presets-modal';
    wrap.innerHTML = '<div class="chm-modal chm-modal-wide" role="dialog" aria-label="Пресеты рандома"></div>';
    win.appendChild(wrap);
    showList();
    wrap.addEventListener('mousedown', (e) => {
        if (e.target === wrap) wrap.remove();
    });
    wrap.addEventListener('click', onClick);
    wrap.addEventListener('keydown', onKey);
}
