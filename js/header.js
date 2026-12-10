'use strict';

function updateHeader() {
    const badge = byId('player-badge');
    if (badge) badge.textContent = currentPlayer || 'не выбран';
    const sw = byId('switch-player');
    if (sw) sw.textContent = currentPlayer ? 'Сменить игрока' : 'Выбрать игрока';

    const play = byId('tab-play');
    if (!play) return;
    if (!play.dataset.game) play.dataset.game = play.getAttribute('href');
    const canPlay = currentPlayer || isTestMode();
    play.href = canPlay ? play.dataset.game : play.dataset.auth;
    play.title = canPlay ? 'Переход к игре' : 'Переход на авторизацию';
}

updateHeader();

function showRules() {
    let dialog = byId('rules-dialog');
    if (!dialog) {
        dialog = document.createElement('dialog');
        dialog.id = 'rules-dialog';
        dialog.className = 'rules-dialog';
        dialog.innerHTML = '<div class="rules-body"><h2>Правила игры</h2>' + RULES_HTML +
            '<button class="primary" id="rules-close" type="button" title="Закрыть окно с правилами">Закрыть</button></div>';
        document.body.appendChild(dialog);
        byId('rules-close').addEventListener('click', () => dialog.close());
        dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    }
    dialog.showModal();
}

byId('btn-rules').addEventListener('click', showRules);

const menuButton = document.querySelector('.menu-toggle');
const headerMenu = byId('header-menu');
const compactHeader = window.matchMedia('(max-width: 992px)');

function setMenu(open) {
    headerMenu.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menuButton.firstElementChild.textContent = open ? '×' : '☰';
}

menuButton.addEventListener('click', () => setMenu(!headerMenu.classList.contains('open')));
document.addEventListener('click', e => {
    if (!e.target.closest('.site-header')) setMenu(false);
});
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && headerMenu.classList.contains('open')) {
        setMenu(false);
        menuButton.focus();
    }
});
headerMenu.addEventListener('click', e => {
    if (e.target.closest('a, button')) setMenu(false);
});
compactHeader.addEventListener('change', () => setMenu(false));
