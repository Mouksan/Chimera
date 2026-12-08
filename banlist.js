// Chimera — окошко «Бан-лист» поверх окна: всё забаненное, «вернуть» по одному и «очистить всё».
// Одно окошко на два режима: бан-лист «Персонажа» (ключи из базы тегов) и бан-лист «Сцены» (категория + текст чипа).

import { getSettings, saveSettings, escapeHtml } from './store.js';
import { describeBan, removeBan } from './bans.js';
import { banEntries, banCount, removeCatBan, removeChipBan, clearSceneBans } from './scenebans.js';

let db = null;
let onChanged = () => {};
let kind = 'char';              // 'char' — «Персонаж» | 'scene' — «Сцена»
let onSceneChanged = () => {};

const GROUPS = [
    { kind: 'cat', title: 'Категории' },
    { kind: 'sub', title: 'Подгруппы' },
    { kind: 'tag', title: 'Теги' },
];

function modalEl() {
    return document.querySelector('#chm-overlay .chm-modal-wrap');
}

export function isBanListOpen() {
    return Boolean(modalEl());
}

function listHtml() {
    const keys = getSettings().banned;
    const items = keys
        .map((key) => ({ key, ...describeBan(db, key) }))
        .filter((x) => x.kind);
    if (!items.length) {
        return '<div class="chm-prompt-empty">// бан-лист пуст. Банить можно правым кликом по тегу (на телефоне — долгим нажатием), 🚫 у подгруппы или в шапке категории.</div>';
    }
    return GROUPS.map((g) => {
        const list = items.filter((x) => x.kind === g.kind);
        if (!list.length) return '';
        return `<div class="chm-bl-group">
            <div class="chm-mono-label">${g.title} · ${list.length}</div>
            ${list.map((x) => `
                <div class="chm-bl-row" data-key="${escapeHtml(x.key)}">
                    <span class="chm-bl-title">${escapeHtml(x.title)}</span>
                    <span class="chm-bl-note">${escapeHtml(x.note)}</span>
                    <button type="button" class="chm-btn chm-bl-back" title="Вернуть в рандом"><i class="fa-solid fa-rotate-left"></i> Вернуть</button>
                </div>`).join('')}
        </div>`;
    }).join('');
}

/** Бан-лист сцены: строки «Категория: тег ✕». */
function sceneListHtml() {
    const items = banEntries();
    if (!items.length) {
        return '<div class="chm-prompt-empty">// Пока ничего не забанено. Банить можно правым кликом по чипу (на телефоне — долгим нажатием), 🚫 в шапке категории или в списке «Теги».</div>';
    }
    return `<div class="chm-bl-group">${items.map((x) => `
        <div class="chm-bl-row" data-group="${escapeHtml(x.group)}" data-tag="${x.text === null ? '' : escapeHtml(x.text)}" data-whole="${x.text === null ? '1' : ''}">
            <span class="chm-bl-title">${escapeHtml(x.group)}: ${x.text === null ? '<i>вся категория</i>' : escapeHtml(x.text)}</span>
            <span class="chm-bl-note"></span>
            <button type="button" class="chm-icon-btn chm-bl-back chm-bl-x" title="Вернуть в рандом" aria-label="Вернуть в рандом"><i class="fa-solid fa-xmark"></i></button>
        </div>`).join('')}</div>`;
}

function render() {
    const wrap = modalEl();
    if (!wrap) return;
    const scene = kind === 'scene';
    wrap.querySelector('.chm-bl-list').innerHTML = scene ? sceneListHtml() : listHtml();
    const n = scene ? banCount() : getSettings().banned.length;
    wrap.querySelector('.chm-bl-clear').disabled = n === 0;
    wrap.querySelector('.chm-modal-count').textContent = n ? String(n) : '';
}

function changed() {
    (kind === 'scene' ? onSceneChanged : onChanged)();
}

function open(which) {
    if (isBanListOpen()) return;
    const win = document.querySelector('#chm-overlay .chm-window');
    if (!win) return;
    kind = which;
    const scene = kind === 'scene';
    const clearLabel = scene ? 'Очистить бан-лист' : 'Очистить всё';
    const wrap = document.createElement('div');
    wrap.className = 'chm-modal-wrap';
    wrap.innerHTML = `
        <div class="chm-modal" role="dialog" aria-label="${scene ? 'Бан-лист сцены' : 'Бан-лист'}">
            <div class="chm-modal-head">
                <span class="chm-modal-title"><i class="fa-solid fa-ban"></i> ${scene ? 'Бан-лист сцены' : 'Бан-лист'} <span class="chm-modal-count"></span></span>
                <button type="button" class="chm-icon-btn chm-modal-close" title="Закрыть"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="chm-set-hint chm-bl-hint">Это не предлагает рандом. Руками выбрать забаненное можно всегда.</div>
            <div class="chm-bl-list"></div>
            <div class="chm-modal-foot">
                <button type="button" class="chm-btn chm-bl-clear" data-label="${clearLabel}"><i class="fa-solid fa-broom"></i> ${clearLabel}</button>
            </div>
        </div>`;
    win.appendChild(wrap);

    wrap.addEventListener('mousedown', (e) => {
        if (e.target === wrap) closeBanList();
    });
    wrap.addEventListener('click', (e) => {
        if (e.target.closest('.chm-modal-close')) {
            closeBanList();
            return;
        }
        const back = e.target.closest('.chm-bl-back');
        if (back) {
            const row = back.closest('.chm-bl-row');
            if (kind === 'scene') {
                if (row.dataset.whole) removeCatBan(row.dataset.group);
                else removeChipBan(row.dataset.group, row.dataset.tag);
            } else {
                removeBan(row.dataset.key);
            }
            render();
            changed();
            return;
        }
        const clear = e.target.closest('.chm-bl-clear');
        if (clear) {
            const label = clear.dataset.label;
            if (clear.dataset.confirm !== '1') {
                // Двойное нажатие вместо системного confirm (диалоги таверны тут лишние)
                clear.dataset.confirm = '1';
                clear.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Точно очистить? Нажми ещё раз';
                setTimeout(() => {
                    if (!clear.isConnected) return;
                    clear.dataset.confirm = '';
                    clear.innerHTML = `<i class="fa-solid fa-broom"></i> ${label}`;
                }, 3000);
                return;
            }
            if (kind === 'scene') {
                clearSceneBans();
            } else {
                getSettings().banned = [];
                saveSettings();
            }
            render();
            changed();
        }
    });
    render();
}

export function openBanList() {
    open('char');
}

/** Бан-лист сцены; changed — что сделать, когда в нём что-то поменялось (перерисовать чипы и счётчик). */
export function openSceneBanList(changedFn) {
    onSceneChanged = changedFn || (() => {});
    open('scene');
}

export function closeBanList() {
    modalEl()?.remove();
}

export function initBanList(database, changed) {
    db = database;
    onChanged = changed || (() => {});
}
