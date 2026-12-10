'use strict';

let score = 0;
let level = 1;
let sub = 1;
let bestStored = 0;
let placedCount = 0;
let totalToPlace = 0;
let locked = true;
let lives = 3;
let maxLives = 3;

const timers = { intervals: [], timeouts: [], raf: null };

const taskConfig = () => {
    return Object.assign({}, SUB[level + '.' + sub]);
};

const randomIndex = n => Math.floor(Math.random() * n);
const randomItem = arr => arr[randomIndex(arr.length)];

function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = randomIndex(i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

const clampValue = (v, min, max) => Math.max(min, Math.min(max, v));

function scheduleTimeout(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.timeouts.push(id);
    return id;
}

function scheduleInterval(fn, ms) {
    const id = setInterval(fn, ms);
    timers.intervals.push(id);
    return id;
}

function cancelTimers() {
    timers.intervals.forEach(clearInterval);
    timers.timeouts.forEach(clearTimeout);
    timers.intervals = [];
    timers.timeouts = [];
    if (timers.raf) { cancelAnimationFrame(timers.raf); timers.raf = null; }
    document.removeEventListener('keydown', handleArrows);
    window.removeEventListener('wheel', handleWheel);
}

function showFeedback(text, kind) {
    const el = byId('feedback');
    if (!el) return;
    el.textContent = text;
    el.className = 'feedback ' + (kind || '');
}

function updateScoreboard() {
    byId('global-score').textContent = score;
    byId('sublevel-indicator').textContent = `${level}.${sub}`;
    byId('best-score').textContent = Math.max(bestStored, score);
}

function renderLives() {
    byId('lives').textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, maxLives - lives));
}
function showFloatingScore(delta, anchor) {
    if (!anchor || !anchor.isConnected || !delta) return;
    const r = anchor.getBoundingClientRect();
    const label = document.createElement('span');
    label.className = 'score-float ' + (delta > 0 ? 'score-positive' : 'score-negative');
    label.textContent = delta > 0 ? '+' + delta : '−' + Math.abs(delta);
    label.setAttribute('aria-hidden', 'true');
    label.style.left = clampValue(r.left + r.width / 2, 28, Math.max(28, window.innerWidth - 28)) + 'px';
    label.style.top = clampValue(r.top, 42, Math.max(42, window.innerHeight - 16)) + 'px';
    document.body.appendChild(label);
    label.addEventListener('animationend', () => label.remove(), { once: true });
    setTimeout(() => label.remove(), 1100);
}

function addScore(delta, anchor) {
    showFloatingScore(delta, anchor);
    score = Math.max(0, score + delta);
    updateScoreboard();
}

function handleMistake(delta, anchor) {
    addScore(delta, anchor);
    lives--;
    renderLives();
    if (lives <= 0) endRound('lives');
}

function shakeElement(el) {
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
}

function hideResults() {
    byId('result-panel').classList.add('hidden');
    byId('level-content').classList.remove('game-over');
    byId('record-mascot')?.classList.remove('show');
    byId('lose-mascot')?.classList.remove('show');
    byId('norm-mascot')?.classList.remove('show');
}

function nextTask(l, s) {
    if (s < LEVELS[l]) return { key: `${l}.${s + 1}`, label: `Дальше: ${l}.${s + 1}`, fn: () => startTask(l, s + 1) };
    if (LEVELS[l + 1]) return { key: `${l + 1}.1`, label: `К уровню ${l + 1} (${l + 1}.1)`, fn: () => startTask(l + 1, 1) };
    return null;
}

function endRound(reason) {
    if (locked) return;
    locked = true;
    cancelTimers();
    renderTimer();
    byId('level-content').classList.add('game-over');

    const l = level, s = sub, k = l + '.' + s;
    const need = taskConfig().pass;
    const passed = reason !== 'lives' && score >= need;
    if (!currentPlayer) setPlayer(TEST_PLAYER_NAME);
    const r = saveResult(currentPlayer, k, score, passed, reason);
    bestStored = r.best;
    updateScoreboard();
    renderLevelTabs();

    byId('res-title').textContent = { time: 'Время вышло', lives: 'Жизни кончились', manual: 'Игра завершена' }[reason] || 'Игра окончена';
    byId('res-score').textContent = score;
    byId('res-best').textContent = r.best;
    byId('res-record').textContent = r.record ? 'Новый рекорд!' : '';
    const isLose = !passed || reason === 'lives';
    const isRecord = !isLose && r.record;
    const isNormal = !isLose && !r.record;
    
    byId('record-mascot')?.classList.toggle('show', isRecord);
    byId('lose-mascot')?.classList.toggle('show', isLose);
    byId('norm-mascot')?.classList.toggle('show', isNormal);
    byId('res-total').textContent = r.total;
    byId('res-rank').textContent = isTestMode() ? 'Режим проверки' : `${r.rank} из ${r.count}`;

    const next = nextTask(l, s);
    const pass = byId('res-pass');
    if (passed) {
        pass.textContent = r.allPassed ? 'Все подуровни пройдены!' : 'Подуровень пройден';
        pass.className = 'res-pass ok';
    } else {
        pass.textContent = reason === 'lives'
            ? 'Жизни закончились — подуровень не пройден'
            : `Чтобы пройти дальше, нужно ${need} очков`;
        pass.className = 'res-pass bad';
    }

    const box = byId('res-actions');
    box.innerHTML = '';
    const addBtn = (label, fn, primary, titleText) => {
        const b = document.createElement('button');
        b.textContent = label;
        if (primary) b.classList.add('primary');
        b.onclick = fn;
        if (titleText) b.title = titleText;
        box.appendChild(b);
    };
    addBtn('Играть заново', () => startTask(l, s), true, 'Начать этот же подуровень сначала');
    if (next && isTaskOpen(currentPlayer, next.key)) addBtn(next.label, next.fn, false, 'Перейти к следующему заданию');
    byId('result-panel').classList.remove('hidden');
}

function finishRound() {
    if (!locked) endRound('manual');
}

function renderLevelTabs() {
    const nav = byId('level-nav');
    nav.innerHTML = '';
    Object.keys(LEVELS).forEach(l => {
        const group = document.createElement('div');
        group.className = 'nav-group';
        for (let n = 1; n <= LEVELS[l]; n++) {
            const k = l + '.' + n;
            const b = document.createElement('button');
            b.textContent = k;
            const open = isTaskOpen(currentPlayer, k);
            b.disabled = !open;
            b.title = open ? `Переключиться на задание ${k}` : 'Сначала пройдите предыдущее задание';
            if (+l === level && n === sub) b.classList.add('active');
            b.onclick = () => startTask(+l, n);
            group.appendChild(b);
        }
        nav.appendChild(group);
    });
}

function startTask(l, s) {
    if (!isTaskOpen(currentPlayer, l + '.' + s)) return;
    cancelTimers();
    hideResults();
    document.querySelectorAll('.score-float').forEach(el => el.remove());
    level = l; sub = s;
    score = 0; placedCount = 0; totalToPlace = 0;
    maxLives = lives = 3;
    bestStored = bestScore(currentPlayer, l + '.' + s);
    locked = false;
    byId('level-content').innerHTML = '';
    try { history.replaceState(null, '', '?task=' + l + '.' + s); } catch (e) {}
    updateScoreboard();
    renderLives();
    renderLevelTabs();
    renderTaskInfo();

    if (l === 1) startSearchStage();
    if (l === 2) startSortingStage();
    if (l === 3) startReactionStage();
    startTimer(taskConfig().time);
}

function renderTaskInfo() {
    const c = taskConfig();
    const minus = n => String(n).replace('-', '−');
    byId('panel-title').textContent = `${level}.${sub} ${c.name}`;

    const pts = [`Верно: +${c.ok}`];
    if (c.bad) pts.push(`Ошибка: ${minus(c.bad)} и одна жизнь`);
    if (c.trap) pts.push(`Красная фигура: ${minus(c.trap)} и одна жизнь`);
    pts.push(`Для следующего: ${c.pass} очков за ${c.time} с`);
    byId('points-list').innerHTML = pts.map(t => `<li>${t}</li>`).join('');
    byId('rules-list').innerHTML = c.rules.map(t => `<li>${t}</li>`).join('');
    byId('rules-box').open = window.innerWidth >= 860;
}

let deadline = 0, timeTotal = 0;

function secondsLeft() {
    return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

function renderTimer() {
    const left = secondsLeft();
    const m = Math.floor(left / 60), sec = left % 60;
    byId('time-left').textContent = `${m}:${String(sec).padStart(2, '0')}`;
    byId('time-left').classList.toggle('time-low', left <= 10);
    byId('time-bar-fill').classList.toggle('time-low', left <= 10);
    byId('time-bar-fill').style.width = (timeTotal ? left / timeTotal * 100 : 0) + '%';
}

function startTimer(seconds) {
    timeTotal = seconds;
    deadline = Date.now() + seconds * 1000;
    renderTimer();
    scheduleInterval(() => {
        renderTimer();
        if (secondsLeft() <= 0) endRound('time');
    }, 250);
}

(function startGame() {
    if (!currentPlayer) {
        if (!isTestMode()) {
            location.replace('player.html');
            return;
        }
        setPlayer(TEST_PLAYER_NAME);
        updateHeader();
    }

    const side = byId('side-open-all');
    side.checked = isTestMode();
    side.addEventListener('change', e => {
        setTestMode(e.target.checked);
        updateHeader();

        if (!currentPlayer && !isTestMode()) {
            location.href = 'player.html';
            return;
        }

        if (!isTaskOpen(currentPlayer, level + '.' + sub)) {
            const fallbackLevel = lastOpenTask(getPlayer(currentPlayer));
            const [fallbackL, fallbackS] = fallbackLevel.split('.').map(Number);
            startTask(fallbackL, fallbackS);
            return;
        }

        startTask(level, sub);
    });
    byId('btn-finish').addEventListener('click', finishRound);

    let key = new URLSearchParams(location.search).get('task');
    if (!SUB[key] || !isTaskOpen(currentPlayer, key)) key = lastOpenTask(getPlayer(currentPlayer));
    const [l, s] = key.split('.').map(Number);
    startTask(l, s);
})();
