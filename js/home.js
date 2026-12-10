'use strict';

function renderProgress() {
    const testMode = isTestMode();
    const player = currentPlayer && !testMode ? getPlayer(currentPlayer) : null;
    const count = player ? ORDER.filter(key => player.passed?.[key] === true).length : 0;
    const bar = byId('player-progress');
    bar.max = ORDER.length;
    bar.value = count;
    byId('progress-count').textContent = `${count} из ${ORDER.length}`;
    byId('progress-note').textContent = testMode ? 'В режиме проверки личный прогресс не учитывается.'
        : !player ? 'Выберите игрока, чтобы увидеть личный прогресс.'
        : count === ORDER.length ? 'Все подуровни пройдены!' : `Пройдено ${Math.round(count / ORDER.length * 100)}%`;
}

function renderMenu() {
    renderProgress();
    const hasPlayer = Boolean(currentPlayer);
    byId('player-box').hidden = hasPlayer;
    byId('player-text').textContent = 'Перед тем как начать играть, добавьте игрока.';
    byId('btn-player').textContent = 'Добавить участника или выбрать';
    byId('btn-player').title = 'Переход на страницу добавления игрока';
    byId('menu-hint').textContent = hasPlayer
        ? 'Чтобы перейти на следующий подуровень, сначала пройдите предыдущий.'
        : '';
    byId('menu-open-all').checked = isTestMode();

    const grid = byId('menu-grid');
    grid.innerHTML = '';
    Object.keys(LEVELS).forEach(l => {
        const group = document.createElement('div');
        group.className = 'menu-level-group';
        const h = document.createElement('h3');
        h.textContent = LEVEL_TITLES[l];
        group.appendChild(h);
        for (let n = 1; n <= LEVELS[l]; n++) {
            const k = l + '.' + n;
            const b = document.createElement('button');
            const open = isTaskOpen(currentPlayer, k);
            b.textContent = `${k} ${SUB[k].name}` + (open ? '' : ' (закрыто)');
            b.disabled = !open;
            b.title = open
                ? 'Начать прохождение этого задания'
                : (!hasPlayer ? 'Сначала добавьте игрока' : 'Задание пока недоступно');
            b.onclick = () => { location.href = 'pages/game.html?task=' + k; };
            group.appendChild(b);
        }
        grid.appendChild(group);
    });
}

function initHome() {
    byId('btn-player').addEventListener('click', () => { location.href = 'pages/player.html'; });
    byId('menu-open-all').addEventListener('change', e => {
        setTestMode(e.target.checked);
        updateHeader();
        renderMenu();
    });
    renderMenu();
}

initHome();
