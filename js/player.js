'use strict';

function renderPlayers() {
    const known = byId('known-players');
    known.innerHTML = '';
    const names = Object.values(readPlayers()).map(p => p && p.name).filter(n => typeof n === 'string');
    if (!names.length) return;

    const title = document.createElement('div');
    title.className = 'known-title';
    title.textContent = 'Или выберите участника из списка:';
    known.appendChild(title);
    names.forEach(n => {
        const row = document.createElement('div');
        row.className = 'known-row';
        const pick = document.createElement('button');
        pick.textContent = n;
        pick.title = 'Играть под этим именем';
        if (currentPlayer && normalizeName(n) === normalizeName(currentPlayer)) pick.classList.add('primary');
        pick.onclick = () => selectPlayer(n);
        const del = document.createElement('button');
        del.textContent = '×';
        del.title = 'Удалить игрока и его результаты';
        del.onclick = () => deletePlayer(n);
        row.append(pick, del);
        known.appendChild(row);
    });
}

function selectPlayer(name) {
    if (isTestMode()) setTestMode(false);
    setPlayer(name);
    location.href = '../index.html';
}

function deletePlayer(name) {
    if (!confirm(`Удалить игрока «${name}» и все его результаты?`)) return;
    const players = readPlayers();
    delete players[normalizeName(name)];
    writePlayers(players);
    if (currentPlayer && normalizeName(currentPlayer) === normalizeName(name)) {
        try {
            localStorage.removeItem(APP_ID + '.currentUser');
        } catch (error) {
            console.error('Не удалось удалить текущего пользователя:', error);
        }
        currentPlayer = '';
        updateHeader();
    }
    renderPlayers();
}

function savePlayerName() {
    const name = byId('player-name').value.trim().replace(/\s+/g, ' ');
    if (!/^[\p{L}\p{N} _.\-]{2,20}$/u.test(name)) {
        byId('reg-error').textContent = 'Имя: от 2 до 20 символов (буквы, цифры, пробел, дефис, точка)';
        return;
    }
    const existing = Object.values(readPlayers()).find(p => p && typeof p.name === 'string' && normalizeName(p.name) === normalizeName(name));
    selectPlayer(existing ? existing.name : name);
}

function initPlayerPage() {
    byId('btn-save-player').addEventListener('click', savePlayerName);
    byId('player-name').addEventListener('keydown', e => { if (e.key === 'Enter') savePlayerName(); });
    renderPlayers();
    byId('player-name').focus();
}

initPlayerPage();
