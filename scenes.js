// Chimera — «Мои сцены» (этап 17): сохранённые сцены (Избранное), недавние и окно со списком.
//
// Хранится в настройках: scenes — избранное { id, name, kind: 'full' | 'pose', data, coverId, createdAt, updatedAt },
// sceneRecent — недавние { id, kind: 'full', data, coverId, createdAt } (последние RECENT_MAX нарисованных сцен).
// data — снимок режима «Сцена» (takeSnapshot): режим и поза, окружение с камерой, действия, персонажи с деталями и закрепами,
// правки промта, веса и свои чипы, выбранные в сцене. Замки, баны и вид окна в снимок не входят.
// kind 'pose' («Без персонажей») — тот же снимок, но у героев стёрто, кто они (источник карточки, имя, пол, свой текст).
//
// Окно, карточки, двойное подтверждение удаления и редактор — как «Мои персонажи» (characters.js).
// Саму загрузку в сцену делает scene.js (initScenes({ load })): ей нужны нормализация и перерисовка.

import { getSettings, saveSettings, escapeHtml, makeId } from './store.js';
import { toast } from './notice.js';

export const RECENT_MAX = 3;

let api = { load: () => false };
let view = 'list';          // 'list' | 'edit'
let tab = 'recent';         // 'recent' | 'fav'
let query = '';
let saveName = '';          // что в поле «Название сцены» (пока не сохранили)
let edit = null;            // { id, from: 'fav' | 'recent', name, coverId }

export function initScenes(hooks) {
    api = { ...api, ...hooks };
}

// ---------- Снимок сцены ----------

/** Ключи по алфавиту: две одинаковые сцены дают одну строку, как бы ни кликали. */
function canon(v) {
    if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
    if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`;
    return JSON.stringify(v);
}

/** Снимок текущей сцены (копия, настройки не трогает). */
export function takeSnapshot() {
    const st = getSettings().scene;
    const card = (c) => ({
        src: c.src || '', charId: c.charId || '', text: c.text || '', gender: c.gender || '', name: c.name || '',
        sel: c.sel || {}, pins: c.pins || {},
    });
    const data = {
        pmode: st.pmode,
        pose: st.pose,
        comic: st.comic !== false,
        env: st.env || {},
        envPins: st.envPins || {},
        acts: st.acts || [],
        chars: (st.chars || []).map(card),
        edits: st.edits || {},
        wt: st.wt || {},
    };
    // Свои чипы, выбранные в сцене: едут вместе с ней, иначе на другой сцене они бы выпали
    const custom = {};
    const used = (g, t) => {
        if (!(st.customChips?.[g] || []).includes(t)) return;
        const list = (custom[g] = custom[g] || []);
        if (!list.includes(t)) list.push(t);
    };
    for (const [g, list] of Object.entries(st.env || {})) list.forEach((t) => used(g, t));
    for (const e of st.acts || []) used(e.g, e.t);
    for (const c of st.chars || []) for (const [g, list] of Object.entries(c.sel || {})) list.forEach((t) => used(g, t));
    if (Object.keys(custom).length) data.customChips = custom;
    return structuredClone(data);
}

/** Снимок для «Без персонажей»: героям стирается, кто они; детали, действия и окружение остаются. */
function withoutIdentity(data) {
    const copy = structuredClone(data);
    copy.chars = copy.chars.map((c) => ({ ...c, src: '', charId: '', text: '', gender: '', name: '' }));
    return copy;
}

// ---------- Недавние ----------

/** Сцена нарисована: кладём её наверх «Недавних» (такая же уже была — просто поднимаем и обновляем обложку). */
export function rememberScene(data, previewId) {
    const s = getSettings();
    const key = canon(data);
    const old = s.sceneRecent.find((x) => canon(x.data) === key);
    s.sceneRecent = s.sceneRecent.filter((x) => x !== old);
    s.sceneRecent.unshift({
        id: old?.id || makeId(),
        kind: 'full',
        data,
        coverId: previewId || old?.coverId || null,
        createdAt: Date.now(),
    });
    s.sceneRecent = s.sceneRecent.slice(0, RECENT_MAX);
    saveSettings();
    if (modal() && view === 'list') renderList();
}

// ---------- Мелочи для карточек ----------

function fmtDate(ts) {
    try {
        return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }).replace(/\.$/, '');
    } catch {
        return '';
    }
}

function defaultName() {
    return `Сцена от ${fmtDate(Date.now())}`;
}

function coverPath(item) {
    return getSettings().previews.find((p) => p.id === item.coverId)?.path || null;
}

function currentPreview() {
    const s = getSettings();
    return s.previews.find((p) => p.id === s.currentPreviewId) || null;
}

function metaLine(item) {
    const d = item.data || {};
    const n = (d.chars || []).length;
    const a = (d.acts || []).length;
    const bits = [`${n} перс.`];
    if (a) bits.push(`${a} ${a === 1 ? 'действие' : 'действ.'}`);
    bits.push(fmtDate(item.updatedAt || item.createdAt));
    return bits.join(' · ');
}

function titleOf(item) {
    return item.name || `Недавняя · ${fmtDate(item.createdAt)}`;
}

// ---------- Окно ----------

function modal() {
    return document.querySelector('#chm-overlay .chm-scenes-modal');
}

function cardHtml(item, recent) {
    const cover = coverPath(item);
    const badge = item.kind === 'pose' ? 'без персонажей' : 'целиком';
    return `
        <div class="chm-cc chm-sc" data-id="${escapeHtml(item.id)}">
            <div class="chm-cc-cover">${cover ? `<img src="${escapeHtml(cover)}" alt="" loading="lazy">` : '<i class="fa-solid fa-film"></i>'}</div>
            <div class="chm-cc-body">
                <div class="chm-cc-name" title="${escapeHtml(titleOf(item))}">${escapeHtml(titleOf(item))}</div>
                <div class="chm-cc-meta"><span class="chm-sc-badge">${badge}</span> ${escapeHtml(metaLine(item))}</div>
                <div class="chm-cc-btns">
                    <button type="button" class="chm-btn chm-btn-accent chm-sc-load">Загрузить</button>
                    ${recent
                        ? '<button type="button" class="chm-btn chm-sc-fav" title="Сохранить в «Избранное»"><i class="fa-solid fa-star"></i> В избранное</button>'
                        : '<button type="button" class="chm-icon-btn chm-sc-edit" title="Изменить: название, обложка"><i class="fa-solid fa-pen"></i></button>'}
                    <button type="button" class="chm-icon-btn chm-sc-del" title="${recent ? 'Убрать из недавних' : 'Удалить сцену (картинки останутся)'}"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        </div>`;
}

function itemsOfTab() {
    const s = getSettings();
    return tab === 'recent' ? s.sceneRecent : s.scenes;
}

function listBodyHtml() {
    const s = getSettings();
    const recent = tab === 'recent';
    const all = itemsOfTab();
    if (!all.length) {
        return recent
            ? '<div class="chm-prompt-empty">// Недавних нет: они появятся после первой картинки</div>'
            : '<div class="chm-prompt-empty">// Пока ничего не сохранено. Собери сцену и нажми «Сохранить целиком»</div>';
    }
    const q = query.trim().toLowerCase();
    const list = q && !recent ? all.filter((x) => (x.name || '').toLowerCase().includes(q)) : all;
    if (!list.length) return '<div class="chm-prompt-empty">// ничего с таким названием</div>';
    void s;
    return `<div class="chm-cc-grid">${list.map((x) => cardHtml(x, recent)).join('')}</div>`;
}

function listViewHtml() {
    const s = getSettings();
    return `
        <div class="chm-modal-head">
            <span class="chm-modal-title"><i class="fa-solid fa-film"></i> Мои сцены</span>
            <button type="button" class="chm-icon-btn chm-modal-close" title="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="chm-ed-field chm-sc-save">
            <span class="chm-mono-label">сохранить текущую сцену</span>
            <input type="text" class="text_pole chm-sc-name" maxlength="80" spellcheck="false" placeholder="Название сцены" value="${escapeHtml(saveName)}">
            <div class="chm-sc-savebtns">
                <button type="button" class="chm-btn chm-btn-accent chm-sc-save-full" title="Всё: персонажи, детали, действия, поза, окружение, кадр, правки и веса"><i class="fa-solid fa-floppy-disk"></i> Сохранить целиком</button>
                <button type="button" class="chm-btn chm-sc-save-pose" title="Всё, кроме того, кто они: имена, пол и источники карточек. Чтобы повторить на других героях"><i class="fa-solid fa-user-slash"></i> Без персонажей</button>
            </div>
        </div>
        <div class="chm-chars-tools chm-sc-tools">
            <div class="chm-sc-tabs">
                <button type="button" class="chm-chip chm-sc-tab${tab === 'recent' ? ' chm-active' : ''}" data-tab="recent">Недавние · ${s.sceneRecent.length}</button>
                <button type="button" class="chm-chip chm-sc-tab${tab === 'fav' ? ' chm-active' : ''}" data-tab="fav">Избранное · ${s.scenes.length}</button>
            </div>
            <label class="chm-search chm-chars-search"${tab === 'recent' ? ' hidden' : ''}>
                <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                <input type="search" class="chm-sc-q" placeholder="найти по имени" autocomplete="off" spellcheck="false" value="${escapeHtml(query)}">
            </label>
        </div>
        <div class="chm-chars-list chm-sc-list">${listBodyHtml()}</div>`;
}

function editViewHtml() {
    const d = edit;
    const cover = coverPath(d);
    const cur = currentPreview();
    return `
        <div class="chm-modal-head">
            <button type="button" class="chm-icon-btn chm-ed-back" title="К списку"><i class="fa-solid fa-arrow-left"></i></button>
            <span class="chm-modal-title">${d.from === 'recent' ? 'В избранное' : 'Изменить сцену'}</span>
            <button type="button" class="chm-icon-btn chm-modal-close" title="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="chm-ed">
            <label class="chm-ed-field">
                <span class="chm-mono-label">название</span>
                <input type="text" class="text_pole chm-ed-name" maxlength="80" spellcheck="false" placeholder="Название сцены" value="${escapeHtml(d.name)}">
            </label>
            <div class="chm-ed-field">
                <span class="chm-mono-label">обложка</span>
                <div class="chm-sc-coverrow">
                    <div class="chm-cc-cover chm-sc-cover">${cover ? `<img src="${escapeHtml(cover)}" alt="">` : '<i class="fa-solid fa-film"></i>'}</div>
                    <div class="chm-sc-coverbtns">
                        <button type="button" class="chm-btn chm-sc-cover-cur"${cur ? '' : ' disabled'} title="Взять картинку, которая сейчас в правой колонке">Обложка = текущая картинка</button>
                        <button type="button" class="chm-btn chm-sc-cover-none"${d.coverId ? '' : ' disabled'}>Без обложки</button>
                    </div>
                </div>
            </div>
        </div>
        <div class="chm-ed-foot">
            <button type="button" class="chm-btn chm-ed-cancel">Отмена</button>
            <button type="button" class="chm-btn chm-btn-accent chm-ed-save"><i class="fa-solid fa-floppy-disk"></i> Сохранить</button>
        </div>`;
}

function box() {
    return modal()?.querySelector('.chm-modal');
}

function renderList() {
    const b = box();
    if (!b) return;
    // не теряем фокус и курсор в поле поиска и в поле названия
    if (view === 'list' && b.querySelector('.chm-sc-list')) {
        b.querySelector('.chm-sc-list').innerHTML = listBodyHtml();
        const s = getSettings();
        const tabs = b.querySelectorAll('.chm-sc-tab');
        tabs[0].textContent = `Недавние · ${s.sceneRecent.length}`;
        tabs[1].textContent = `Избранное · ${s.scenes.length}`;
        tabs.forEach((t) => t.classList.toggle('chm-active', t.dataset.tab === tab));
        b.querySelector('.chm-chars-search').hidden = tab === 'recent';
        return;
    }
    showList();
}

function showList() {
    view = 'list';
    edit = null;
    const b = box();
    if (!b) return;
    b.innerHTML = listViewHtml();
    b.classList.remove('chm-chars-editing');
}

function showEditor(item, from) {
    view = 'edit';
    edit = { id: item.id, from, name: from === 'recent' ? defaultName() : item.name, coverId: item.coverId || null };
    const b = box();
    if (!b) return;
    b.innerHTML = editViewHtml();
    b.classList.add('chm-chars-editing');
    b.scrollTo?.(0, 0);
    b.querySelector('.chm-ed-name')?.focus({ preventScroll: true });
}

function armConfirm(btn, html, idle) {
    btn.dataset.confirm = '1';
    btn.classList.add('chm-danger');
    btn.innerHTML = html;
    setTimeout(() => {
        if (!btn.isConnected) return;
        btn.dataset.confirm = '';
        btn.classList.remove('chm-danger');
        btn.innerHTML = idle;
    }, 3500);
}

function saveFav(kind) {
    const s = getSettings();
    const input = box()?.querySelector('.chm-sc-name');
    const name = String(input?.value ?? saveName).trim() || defaultName();
    const now = Date.now();
    const snap = takeSnapshot();
    s.scenes.unshift({
        id: makeId(),
        name,
        kind,
        data: kind === 'pose' ? withoutIdentity(snap) : snap,
        coverId: s.currentPreviewId && currentPreview() ? s.currentPreviewId : null,   // обложка — картинка из правой колонки на момент сохранения
        createdAt: now,
        updatedAt: now,
    });
    saveSettings();
    saveName = defaultName();
    tab = 'fav';
    query = '';
    showList();
    toast(`Сохранено в избранное: «${name}»`);
}

function onClick(e) {
    if (e.target.closest('.chm-modal-close')) {
        modal()?.remove();
        return;
    }
    const s = getSettings();
    if (view === 'edit') {
        onEditClick(e);
        return;
    }
    if (e.target.closest('.chm-sc-save-full')) {
        saveFav('full');
        return;
    }
    if (e.target.closest('.chm-sc-save-pose')) {
        saveFav('pose');
        return;
    }
    const tabBtn = e.target.closest('.chm-sc-tab');
    if (tabBtn) {
        tab = tabBtn.dataset.tab;
        renderList();
        return;
    }
    const card = e.target.closest('.chm-sc');
    if (!card) return;
    const list = tab === 'recent' ? s.sceneRecent : s.scenes;
    const item = list.find((x) => x.id === card.dataset.id);
    if (!item) return;

    if (e.target.closest('.chm-sc-load')) {
        const ok = api.load(item);
        if (ok !== false) modal()?.remove();
        return;
    }
    if (e.target.closest('.chm-sc-fav')) {
        showEditor(item, 'recent');
        return;
    }
    if (e.target.closest('.chm-sc-edit')) {
        showEditor(item, 'fav');
        return;
    }
    const del = e.target.closest('.chm-sc-del');
    if (del) {
        if (del.dataset.confirm !== '1') {
            armConfirm(del, '<i class="fa-solid fa-trash"></i> Точно?', '<i class="fa-solid fa-trash"></i>');
            return;
        }
        if (tab === 'recent') s.sceneRecent = s.sceneRecent.filter((x) => x.id !== item.id);
        else s.scenes = s.scenes.filter((x) => x.id !== item.id);
        saveSettings();
        renderList();
    }
}

function onEditClick(e) {
    if (e.target.closest('.chm-ed-back') || e.target.closest('.chm-ed-cancel')) {
        showList();
        return;
    }
    if (e.target.closest('.chm-sc-cover-cur')) {
        edit.name = box().querySelector('.chm-ed-name').value;
        edit.coverId = getSettings().currentPreviewId;
        const b = box();
        b.innerHTML = editViewHtml();
        return;
    }
    if (e.target.closest('.chm-sc-cover-none')) {
        edit.name = box().querySelector('.chm-ed-name').value;
        edit.coverId = null;
        box().innerHTML = editViewHtml();
        return;
    }
    if (e.target.closest('.chm-ed-save')) saveEdit();
}

function saveEdit() {
    const s = getSettings();
    const name = String(box().querySelector('.chm-ed-name').value || '').trim() || defaultName();
    if (edit.from === 'recent') {
        const src = s.sceneRecent.find((x) => x.id === edit.id);
        if (src) {
            const now = Date.now();
            s.scenes.unshift({ id: makeId(), name, kind: 'full', data: structuredClone(src.data), coverId: edit.coverId, createdAt: now, updatedAt: now });
            tab = 'fav';
            toast(`Сохранено в избранное: «${name}»`);
        }
    } else {
        const item = s.scenes.find((x) => x.id === edit.id);
        if (item) {
            item.name = name;
            item.coverId = edit.coverId;
            item.updatedAt = Date.now();
        }
    }
    saveSettings();
    showList();
}

function onInput(e) {
    if (e.target.closest('.chm-sc-q')) {
        query = e.target.value;
        renderList();
        return;
    }
    if (e.target.closest('.chm-sc-name')) saveName = e.target.value;
}

function onKey(e) {
    if (view === 'edit') {
        if (e.key === 'Escape') {
            // Esc в редакторе — назад к списку, а не закрыть всё
            e.preventDefault();
            e.stopPropagation();
            showList();
            return;
        }
        if (e.key === 'Enter' && e.target.closest('.chm-ed-name')) {
            e.preventDefault();
            saveEdit();
        }
        return;
    }
    if (e.key === 'Enter' && e.target.closest('.chm-sc-name')) {
        e.preventDefault();
        saveFav('full');
    }
}

export function isScenesOpen() {
    return Boolean(modal());
}

export function openScenes() {
    const win = document.querySelector('#chm-overlay .chm-window');
    if (!win || modal() || document.querySelector('#chm-overlay .chm-modal-wrap')) return;
    view = 'list';
    query = '';
    if (!saveName) saveName = defaultName();
    const wrap = document.createElement('div');
    wrap.className = 'chm-modal-wrap chm-scenes-modal';
    wrap.innerHTML = '<div class="chm-modal chm-modal-wide" role="dialog" aria-label="Мои сцены"></div>';
    win.appendChild(wrap);
    showList();
    wrap.addEventListener('mousedown', (e) => {
        if (e.target === wrap) wrap.remove();
    });
    wrap.addEventListener('click', onClick);
    wrap.addEventListener('input', onInput);
    wrap.addEventListener('keydown', onKey);
}
