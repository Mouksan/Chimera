// Chimera — баны режима «Сцена» (этап 14а).
// Лежат в settings.scene.bans = { cats: ['Эмоции'], tags: { 'Эмоции': ['smile'] } }.
// Бан общий для категории: у всех персонажей один. Бан — про рандом («Случайная сцена» и 🎲),
// руками выбрать забаненное можно всегда. В отличие от «Персонажа», у чипов сцены нет id из базы тегов — ключ это текст чипа.

import { getSettings, saveSettings } from './store.js';

const key = (t) => String(t ?? '').trim().toLowerCase();

/** Бан-лист сцены в настройках (с починкой формата). */
export function sceneBans() {
    const st = getSettings().scene;
    if (!st.bans || typeof st.bans !== 'object') st.bans = {};
    if (!Array.isArray(st.bans.cats)) st.bans.cats = [];
    if (!st.bans.tags || typeof st.bans.tags !== 'object' || Array.isArray(st.bans.tags)) st.bans.tags = {};
    return st.bans;
}

export function isCatBanned(group) {
    return sceneBans().cats.includes(group);
}

/** Чип забанен сам по себе (бан категории сюда не входит). */
export function isChipBanned(group, text) {
    const k = key(text);
    return (sceneBans().tags[group] || []).some((x) => key(x) === k);
}

/** Для рандома: чип недоступен, если забанен он сам или вся его категория. */
export function isOffLimits(group, text) {
    return isCatBanned(group) || isChipBanned(group, text);
}

/** Забанить / вернуть категорию. Возвращает true, если теперь в бане. */
export function toggleCatBan(group) {
    const b = sceneBans();
    const i = b.cats.indexOf(group);
    if (i >= 0) b.cats.splice(i, 1);
    else b.cats.push(group);
    saveSettings();
    return i < 0;
}

export function addChipBan(group, text) {
    if (isChipBanned(group, text)) return;
    const b = sceneBans();
    (b.tags[group] = b.tags[group] || []).push(String(text).trim());
    saveSettings();
}

export function removeChipBan(group, text) {
    const b = sceneBans();
    const k = key(text);
    if (!b.tags[group]) return;
    b.tags[group] = b.tags[group].filter((x) => key(x) !== k);
    if (!b.tags[group].length) delete b.tags[group];
    saveSettings();
}

export function removeCatBan(group) {
    const b = sceneBans();
    b.cats = b.cats.filter((g) => g !== group);
    saveSettings();
}

/** Забанить / вернуть чип. Возвращает true, если теперь в бане. */
export function toggleChipBan(group, text) {
    if (isChipBanned(group, text)) {
        removeChipBan(group, text);
        return false;
    }
    addChipBan(group, text);
    return true;
}

/** Сколько всего записей в бан-листе (категории + чипы) — цифра на кнопке. */
export function banCount() {
    const b = sceneBans();
    return b.cats.length + Object.values(b.tags).reduce((n, list) => n + list.length, 0);
}

/** Записи для окна: сначала категории целиком, потом чипы. */
export function banEntries() {
    const b = sceneBans();
    return [
        ...b.cats.map((group) => ({ group, text: null })),
        ...Object.entries(b.tags).flatMap(([group, list]) => list.map((text) => ({ group, text }))),
    ];
}

export function clearSceneBans() {
    const st = getSettings().scene;
    st.bans = { cats: [], tags: {} };
    saveSettings();
}
