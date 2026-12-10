'use strict';

const TEST_PLAYER_NAME = 'Гость (режим проверки)';
let testPlayer = null;

function readStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
    } catch (error) {
        console.error(`Не удалось прочитать "${key}" из localStorage:`, error);
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error(`Не удалось сохранить "${key}" в localStorage:`, error);
        return false;
    }
}

function readPlayers() {
    const d = readStorage(APP_ID + '.players', {});
    const players = Object.create(null);
    if (d && typeof d === 'object' && !Array.isArray(d)) {
        for (const [key, player] of Object.entries(d)) {
            if (player && typeof player.name === 'string' && key !== normalizeName(TEST_PLAYER_NAME)) players[key] = player;
        }
    }
    return players;
}

function writePlayers(p) { return writeStorage(APP_ID + '.players', p); }

function readUser() {
    const u = readStorage(APP_ID + '.currentUser', null);
    if (!u || typeof u.name !== 'string' || !u.name.trim()) return null;
    return u;
}

function writeUser(u) { return writeStorage(APP_ID + '.currentUser', u); }

const normalizeName = name => String(name || '').trim().toLowerCase();
const sumScores = best => Object.values(best || {}).reduce((a, b) => a + (Number(b) || 0), 0);

function createPlayer(name) {
    return { name: String(name || '').trim(), best: {}, passed: {}, total: 0, games: 0, last: null, history: [] };
}

function getPlayer(name) {
    const key = normalizeName(name);
    if (key === normalizeName(TEST_PLAYER_NAME) && testPlayer) return testPlayer;
    if (!key) return createPlayer('');
    const players = readPlayers();
    return players[key] || createPlayer(String(name).trim());
}

function bestScore(name, subKey) {
    const p = getPlayer(name);
    return p.best ? (Number(p.best[subKey]) || 0) : 0;
}

function isTestMode() {
    return !location.pathname.endsWith('/rating.html') && !location.pathname.endsWith('/player.html') && readStorage(APP_ID + '.openAll', false) === true;
}

function startTestMode() {
    testPlayer = createPlayer(TEST_PLAYER_NAME);
    currentPlayer = TEST_PLAYER_NAME;
    return testPlayer;
}

function endTestMode() {
    testPlayer = null;
    const user = readUser();
    currentPlayer = user ? user.name : '';
}

function setTestMode(v) {
    if (!writeStorage(APP_ID + '.openAll', Boolean(v))) { alert('Не удалось изменить режим проверки.'); return; }
    if (v) startTestMode();
    else endTestMode();
}

function isTaskOpen(name, subKey) {
    if (isTestMode()) return true;
    if (!name) return false;
    const i = ORDER.indexOf(subKey);
    if (i <= 0) return true;
    const p = getPlayer(name);
    return !!(p.passed && p.passed[ORDER[i - 1]]);
}

function lastOpenTask(player) {
    let last = ORDER[0];
    ORDER.forEach((k, i) => { if (i === 0 || (player.passed && player.passed[ORDER[i - 1]])) last = k; });
    return last;
}

function setPlayer(name) {
    const cleanName = String(name || '').trim().replace(/\s+/g, ' ');
    if (!cleanName) return createPlayer('');
    if (isTestMode() && cleanName === TEST_PLAYER_NAME) return testPlayer || startTestMode();
    const players = readPlayers();
    const key = normalizeName(cleanName);
    let p = players[key];
    if (!p) {
        p = createPlayer(cleanName);
        players[key] = p;
        writePlayers(players);
    } else {
        p.name = String(p.name || cleanName).trim();
        p.history = Array.isArray(p.history) ? p.history : [];
    }
    currentPlayer = p.name;
    writeUser({ name: p.name, level: lastOpenTask(p), score: sumScores(p.best) });
    return p;
}

function saveResult(name, subKey, score, passed, reason = 'time') {
    const cleanName = String(name || '').trim().replace(/\s+/g, ' ');
    const key = normalizeName(cleanName);
    if (!key) {
        console.error('Результат игры не сохранён: не указан игрок.');
        return {
            record: false, best: Number(score) || 0, total: 0,
            rank: 0, count: 0, allPassed: false
        };
    }

    const players = readPlayers();
    const testing = isTestMode();
    const p = testing ? (testPlayer || startTestMode()) : (players[key] || createPlayer(cleanName));
    p.name = String(p.name || cleanName).trim();
    p.best = p.best && typeof p.best === 'object' ? p.best : {};
    p.passed = p.passed && typeof p.passed === 'object' ? p.passed : {};
    p.history = Array.isArray(p.history) ? p.history : [];

    const numericScore = Number(score) || 0;
    const prev = Number(p.best[subKey]) || 0;
    const record = numericScore > prev && numericScore > 0;
    if (record || p.best[subKey] === undefined) p.best[subKey] = Math.max(prev, numericScore);
    if (passed) p.passed[subKey] = true;

    const playedAt = new Date().toISOString();
    p.total = sumScores(p.best);
    p.games = (Number(p.games) || 0) + 1;
    p.last = playedAt;
    p.history.push({
        sublevel: subKey,
        score: numericScore,
        passed: Boolean(passed),
        finishReason: reason,
        date: playedAt
    });
    if (p.history.length > 500) p.history = p.history.slice(-500);

    if (testing || key === normalizeName(TEST_PLAYER_NAME)) {
        testPlayer = p;
        return { record, best: Number(p.best[subKey]) || 0, total: p.total, rank: 0, count: 0, allPassed: ORDER.every(k => p.passed[k]) };
    }
    players[key] = p;
    if (!writePlayers(players)) alert('Не удалось сохранить результат игры.');
    currentPlayer = p.name;
    writeUser({ name: p.name, level: lastOpenTask(p), score: p.total });

    const validPlayers = Object.values(players).filter(x =>
        x && typeof x === 'object' && typeof x.name === 'string' && x.name.trim()
    );
    const totals = validPlayers
        .map(x => sumScores(x.best))
        .filter(value => Number.isFinite(value))
        .sort((a, b) => b - a);

    return {
        record,
        best: Number(p.best[subKey]) || 0,
        total: p.total,
        rank: totals.indexOf(p.total) + 1,
        count: totals.length,
        allPassed: ORDER.every(k => p.passed[k])
    };
}

const byId = id => document.getElementById(id);

let currentPlayer = '';
(function initCurrentPlayer() {
    let user = readUser();
    if (user && user.name === TEST_PLAYER_NAME) {
        user = readStorage(APP_ID + '.regularUser', null);
        writeUser(user);
    }
    currentPlayer = user ? user.name : '';
    if (isTestMode()) startTestMode();
})();
