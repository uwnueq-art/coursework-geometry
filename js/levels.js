'use strict';

function startSearchStage() {
    stopAnimation();
    const content = byId('level-content');
    if (sub === 1) playColorSearch(content);
    else if (sub === 2) playRotation(content);
    else if (sub === 3) playWrongLabels(content);
    else playSizeAndColor(content);
}

function playColorSearch(content) {
    const COUNT = 12;
    const byColor = Math.random() < 0.5;
    const targetColor = randomItem(colors), targetShape = randomItem(shapes);
    const nTargets = 3 + randomIndex(2);
    const isTarget = it => byColor ? it.color === targetColor : it.shape === targetShape;

    const items = [];
    for (let i = 0; i < nTargets; i++) {
        items.push(byColor ? { shape: randomItem(shapes), color: targetColor }
                           : { shape: targetShape, color: randomItem(colors) });
    }
    while (items.length < COUNT) {
        const it = { shape: randomItem(shapes), color: randomItem(colors) };
        if (isTarget(it)) continue;
        items.push(it);
    }
    shuffle(items);

    content.innerHTML =
        `<div class="task-box"><h3>${byColor ? 'Найди все фигуры такого же цвета' : 'Найди все фигуры такой же формы'}</h3>` +
        `<p>${byColor ? 'Форма не важна, смотри только на цвет' : 'Цвет не важен, смотри только на форму'}</p><div id="example"></div></div>` +
        '<div id="l1-field" class="play-field"></div><div id="feedback" class="feedback"></div>';

    const example = createFigure(byColor ? randomItem(shapes) : targetShape, byColor ? targetColor : randomItem(colors), { size: 52 });
    example.classList.add('example-shape');
    byId('example').appendChild(example);

    const field = byId('l1-field');
    let found = 0;
    items.forEach(it => {
        const el = createFigure(it.shape, it.color, { size: 60 });
        el.addEventListener('mouseenter', () => el.classList.add('hover'));
        el.addEventListener('mouseleave', () => el.classList.remove('hover'));
        el.addEventListener('click', () => {
            if (locked || el.classList.contains('found') || el.classList.contains('dimmed')) return;
            if (!isTarget(it)) {
                shakeElement(el);
                handleMistake(taskConfig().bad, el);
                showFeedback(byColor ? 'Не тот цвет' : 'Не та форма', 'bad');
                el.classList.add('dimmed');
                return;
            }
            found++;
            el.classList.add('found');
            addScore(taskConfig().ok, el);
            if (found === nTargets) {
                showFeedback('Все найдены!', 'ok');
                field.style.pointerEvents = 'none';
                scheduleTimeout(startSearchStage, 800);
            } else {
                showFeedback(`Верно! Найдено ${found} из ${nTargets}`, 'ok');
            }
        });
        field.appendChild(el);
    });
    showFeedback(`Найдено 0 из ${nTargets}`, '');
}

function playRotation(content) {
    const SIZE = 64;
    const COUNT = window.innerWidth < 480 || window.innerHeight < 700 ? 8 : 10;
    const pool = shapes.filter(s => s.sym >= 180);
    const angles = [0, 90, 180, 270];

    const target = { shape: randomItem(pool), color: randomItem(colors) };
    const exAngle = randomItem(angles);
    const items = [target];
    while (items.length < COUNT) {
        const s = randomItem(pool), c = randomItem(colors);
        if (s === target.shape && c === target.color) continue;
        items.push({ shape: s, color: c });
    }
    items.forEach(it => { it.angle = randomItem(angles); });
    target.angle = randomItem(angles.filter(a => !anglesMatch(a, exAngle, target.shape.sym)));

    content.innerHTML =
        '<div class="task-box"><h3>Найди такую же фигуру в таком же положении</h3>' +
        '<p>Левая кнопка мыши выбирает фигуру и поворачивает ее влево, правая поворачивает вправо. Кнопка «Повернуть» тоже поворачивает вправо.</p>' +
        '<div id="example"></div></div>' +
        '<div id="l1-field" class="dynamic-field tall"></div><div id="feedback" class="feedback"></div>' +
        '<div class="controls"><button id="btn-rotate" title="Повернуть выбранную фигуру вправо на 90 градусов">↻ Повернуть</button>' +
        '<button id="btn-confirm" class="primary" title="Подтвердить выбор">✓ Это она</button></div>';

    const example = createFigure(target.shape, target.color, { size: 56 });
    example.classList.add('example-shape');
    example.style.transform = `rotate(${exAngle}deg)`;
    byId('example').appendChild(example);

    const field = byId('l1-field');
    const spots = findPositions(items.length, field.clientWidth, field.clientHeight, SIZE, 6);
    shuffle(items);

    let selected = null;
    let answered = false;
    items.forEach((it, i) => {
        const el = createFigure(it.shape, it.color, { size: SIZE });
        el.classList.add('abs');
        el.style.left = spots[i].x + 'px';
        el.style.top = spots[i].y + 'px';
        el.dataset.angle = it.angle;
        el.style.transform = `rotate(${it.angle}deg)`;
        it.el = el;
        el.addEventListener('pointerdown', () => { if (!locked) pickFigure(el); });
        el.addEventListener('click', () => { if (!locked) { pickFigure(el); turnFigure(el, -90); } });
        el.addEventListener('contextmenu', e => {
            e.preventDefault();
            if (!locked) { pickFigure(el); turnFigure(el, 90); }
        });
        field.appendChild(el);
    });

    function pickFigure(el) {
        if (selected) selected.classList.remove('selected');
        selected = el;
        el.classList.add('selected');
    }

    function turnFigure(el, turn = 90) {
        const a = parseInt(el.dataset.angle, 10) + turn;
        el.dataset.angle = a;
        el.style.transform = `rotate(${a}deg)`;
    }

    byId('btn-rotate').addEventListener('click', () => {
        if (locked || answered) return;
        if (!selected) { showFeedback('Сначала выбери фигуру', 'bad'); return; }
        turnFigure(selected);
    });

    byId('btn-confirm').addEventListener('click', () => {
        if (locked || answered) return;
        if (!selected) { showFeedback('Сначала выбери фигуру', 'bad'); return; }
        const it = items.find(i => i.el === selected);
        const ok = it === target && anglesMatch(((parseInt(selected.dataset.angle, 10) % 360) + 360) % 360, exAngle, it.shape.sym);
        if (ok) {
            answered = true;
            byId('btn-confirm').disabled = true;
            byId('btn-rotate').disabled = true;
            showFeedback('Верно!', 'ok');
            addScore(taskConfig().ok, selected);
            field.style.pointerEvents = 'none';
            scheduleTimeout(startSearchStage, 600);
        } else {
            shakeElement(selected);
            handleMistake(taskConfig().bad, selected);
            showFeedback('Не то', 'bad');
            selected.classList.remove('selected');
            selected = null;
        }
    });
}

function playWrongLabels(content) {
    const SIZE = 100;
    const pool = shapes.filter(s => !s.tri);
    const items = [];
    for (let i = 0; i < 5; i++) {
        const s = randomItem(pool);
        items.push({ shape: s, color: randomItem(colors), text: s.name });
    }
    const wrong = randomItem(items);
    wrong.text = randomItem(pool.filter(s => s.name !== wrong.shape.name)).name;

    content.innerHTML =
        '<div class="task-box"><h3>Найди фигуру, у которой надпись не совпадает с формой</h3></div>' +
        '<div id="l1-field" class="dynamic-field tall"></div><div id="feedback" class="feedback"></div>';

    const field = byId('l1-field');
    const spots = findPositions(items.length, field.clientWidth, field.clientHeight, SIZE, 10);
    const flyers = [];
    items.forEach((it, i) => {
        const el = createFigure(it.shape, it.color, { size: SIZE, text: it.text });
        el.classList.add('abs');
        el.style.left = spots[i].x + 'px';
        el.style.top = spots[i].y + 'px';
        flyers.push(createMovingFigure(el, spots[i].x, spots[i].y));
        el.addEventListener('mouseenter', () => el.classList.add('hover'));
        el.addEventListener('mouseleave', () => el.classList.remove('hover'));
        el.addEventListener('click', () => {
            if (locked || field.style.pointerEvents === 'none' || el.classList.contains('dimmed')) return;
            if (it === wrong) {
                showFeedback('Верно!', 'ok');
                addScore(taskConfig().ok, el);
                field.style.pointerEvents = 'none';
                scheduleTimeout(startSearchStage, 600);
            } else {
                shakeElement(el);
                handleMistake(taskConfig().bad, el);
                showFeedback('Не та фигура', 'bad');
                el.classList.add('dimmed');
            }
        });
        field.appendChild(el);
    });
    moveFigures(field, flyers, SIZE);
}

let onWheelAction = null;

function handleWheel(e) {
    if (locked || byId('rules-dialog')?.open) return;
    if (!onWheelAction) return;
    e.preventDefault();
    onWheelAction(e);
}

function playSizeAndColor(content) {
    const MIN_SIZE = 44;
    const MAX_SIZE = 148;
    const STEP = 6;
    const TOLERANCE = 12;

    const palette = shuffle(colors.slice()).slice(0, 5);
    const shapeObj = randomItem(shapes);

    const targetColorIdx = randomIndex(palette.length);
    let playerColorIdx;
    do {
        playerColorIdx = randomIndex(palette.length);
    } while (playerColorIdx === targetColorIdx);

    const targetSize = 56 + randomIndex(81);
    let playerSize;
    do {
        playerSize = MIN_SIZE + randomIndex(MAX_SIZE - MIN_SIZE + 1);
    } while (Math.abs(playerSize - targetSize) < 32);

    content.innerHTML =
        '<div class="task-box"><h3>Подбери размер и цвет как в образце</h3>' +
        '<p>Колесо мыши меняет размер фигуры, когда курсор внутри правого поля, вне поля — цвет. Можно использовать кнопки ниже.</p></div>' +
        '<div class="size-arena">' +
            '<div class="size-box"><span class="size-box-label">Образец</span><div id="size-target"></div></div>' +
            '<div class="size-box interactive" id="wheel-zone" title="Крути колесико здесь, чтобы менять размер">' +
                '<span class="size-box-label">Твоя фигура</span><div id="size-player"></div>' +
            '</div>' +
        '</div>' +
        '<div id="feedback" class="feedback"></div>' +
        '<div class="controls">' +
            '<button type="button" id="btn-smaller" title="Уменьшить фигуру">− Меньше</button>' +
            '<button type="button" id="btn-bigger" title="Увеличить фигуру">+ Больше</button>' +
            '<button type="button" id="btn-color" title="Сменить цвет фигуры">Цвет</button>' +
            '<button type="button" id="btn-size-ok" class="primary" title="Подтвердить ответ">✓ Готово</button>' +
        '</div>';

    const targetEl = createFigure(shapeObj, palette[targetColorIdx], { size: targetSize });
    targetEl.classList.add('example-shape');
    byId('size-target').appendChild(targetEl);

    const playerEl = createFigure(shapeObj, palette[playerColorIdx], { size: playerSize });
    playerEl.classList.add('size-player-shape');
    byId('size-player').appendChild(playerEl);

    const playerSvg = playerEl.querySelector('svg');
    const wheelZone = byId('wheel-zone');
    let lastColorWheel = 0;

    function renderPlayer() {
        playerEl.style.width = playerSize + 'px';
        playerEl.style.height = playerSize + 'px';
        playerSvg.setAttribute('fill', palette[playerColorIdx].val);
    }

    function changeSize(delta) {
        playerSize = clampValue(playerSize + delta, MIN_SIZE, MAX_SIZE);
        renderPlayer();
    }

    function changeColor(step) {
        playerColorIdx = (playerColorIdx + step + palette.length) % palette.length;
        renderPlayer();
    }

    onWheelAction = e => {
        if (wheelZone.contains(e.target)) {
            changeSize(e.deltaY < 0 ? STEP : -STEP);
        } else {
            const now = Date.now();
            if (now - lastColorWheel < 120) return;
            lastColorWheel = now;
            changeColor(e.deltaY > 0 ? 1 : -1);
        }
    };
    window.addEventListener('wheel', handleWheel, { passive: false });

    byId('btn-smaller').addEventListener('click', () => { if (!locked) changeSize(-STEP); });
    byId('btn-bigger').addEventListener('click', () => { if (!locked) changeSize(STEP); });
    byId('btn-color').addEventListener('click', () => { if (!locked) changeColor(1); });

    byId('btn-size-ok').addEventListener('click', () => {
        if (locked) return;
        const diff = Math.abs(playerSize - targetSize);
        const colorOk = playerColorIdx === targetColorIdx;
        const sizeOk = diff <= TOLERANCE;

        if (colorOk && sizeOk) {
            showFeedback('Верно!', 'ok');
            addScore(taskConfig().ok, playerEl);
            window.removeEventListener('wheel', handleWheel);
            byId('btn-size-ok').disabled = true;
            scheduleTimeout(startSearchStage, 600);
        } else if (!colorOk && !sizeOk) {
            handleMistake(taskConfig().bad, playerEl);
            showFeedback('Не совпали цвет и размер', 'bad');
        } else if (!colorOk) {
            handleMistake(taskConfig().bad, playerEl);
            showFeedback('Размер верный, но цвет не тот', 'bad');
        } else {
            handleMistake(taskConfig().bad, playerEl);
            showFeedback('Цвет верный, но размер не совпал', 'bad');
        }
    });
}

function startSortingStage() {
    stopAnimation();
    placedCount = 0;
    const content = byId('level-content');
    const flying = sub === 2;
    const SIZE = sub === 3 ? 90 : 70;

    let title, zonesCfg;
    const items = [];

    if (sub === 1) {
        title = 'Разложи фигуры по цвету';
        const cs = shuffle(colors.slice()).slice(0, 3);
        zonesCfg = cs.map(c => ({ key: c.name, label: c.name, color: c.val }));
        for (let i = 0; i < 6; i++) {
            const c = cs[i % 3];
            items.push({ shape: randomItem(shapes), color: c, key: c.name, text: '' });
        }
    } else if (sub === 2) {
        const N = randomItem([4, 5]);
        title = `Поймай фигуры: меньше ${N} углов в одну корзину, остальные в другую`;
        zonesCfg = [{ key: 'less', label: `меньше ${N} углов` }, { key: 'other', label: 'остальные' }];
        const lessPool = shapes.filter(s => s.corners < N);
        const otherPool = shapes.filter(s => s.corners >= N);
        for (let i = 0; i < 6; i++) {
            const less = i % 2 === 0;
            items.push({ shape: randomItem(less ? lessPool : otherPool), color: randomItem(colors),
                         key: less ? 'less' : 'other', text: '' });
        }
    } else {
        title = 'Читай надпись на фигуре: цвет самой фигуры может обмануть';
        const cs = shuffle(colors.slice()).slice(0, 3);
        zonesCfg = cs.map(c => ({ key: c.name, label: c.name }));
        const pool = shapes.filter(s => !s.tri);
        for (let i = 0; i < 6; i++) {
            const word = cs[i % 3];
            items.push({ shape: randomItem(pool), color: randomItem(colors.filter(c => c !== word)),
                         key: word.name, text: word.name });
        }
    }
    shuffle(items);

    content.innerHTML =
        `<div class="task-box"><h3>${title}</h3></div>` +
        `<div id="l2-source" class="${flying ? 'dynamic-field' : 'play-field'}"></div>` +
        '<div id="feedback" class="feedback"></div>' +
        '<div class="drop-zones">' +
        zonesCfg.map(z => {
            const style = z.color ? ` style="border-color:${z.color};background:${z.color}22"` : '';
            return `<div class="drop-zone" data-key="${z.key}"${style}><span class="zone-label">${z.label}</span></div>`;
        }).join('') +
        '</div>';

    const source = byId('l2-source');
    const zones = Array.from(document.querySelectorAll('.drop-zone'));
    totalToPlace = items.length;
    updateScoreboard();

    const fly = [];

    let nativeDrag = null;
    items.forEach((it, index) => {
        const el = createFigure(it.shape, it.color, { size: SIZE, text: it.text, fs: 0.11 });
        el.id = 'drag-figure-' + index;
        el.dataset.key = it.key;
        let fobj = null;

        if (flying) {
            const x = randomIndex(Math.max(1, source.clientWidth - SIZE));
            const y = randomIndex(Math.max(1, source.clientHeight - SIZE));
            el.style.position = 'absolute';
            el.style.left = x + 'px';
            el.style.top = y + 'px';
            fobj = createMovingFigure(el, x, y);
            fly.push(fobj);
        }
        initDrag(el, fobj);
        source.appendChild(el);
    });
    zones.forEach(zone => {
        zone.addEventListener('dragenter', e => {
            if (!nativeDrag || locked) return;
            e.preventDefault();
            zone.classList.add('drop-active');
        });
        zone.addEventListener('dragover', e => {
            if (!nativeDrag || locked) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        });
        zone.addEventListener('dragleave', e => {
            if (!zone.contains(e.relatedTarget)) zone.classList.remove('drop-active');
        });
        zone.addEventListener('drop', e => {
            e.preventDefault();
            zone.classList.remove('drop-active');
            if (locked || !nativeDrag || nativeDrag.el.classList.contains('placed')) return;
            const { el, fobj } = nativeDrag;
            if (e.dataTransfer.getData('text/plain') !== el.id) return;
            if (zone.dataset.key !== el.dataset.key) {
                shakeElement(zone);
                handleMistake(taskConfig().bad, zone);
                showFeedback('Не в ту корзину', 'bad');
                return;
            }
            const r = zone.getBoundingClientRect();
            el.style.position = 'absolute';
            el.style.left = clampValue(e.clientX - r.left - zone.clientLeft - SIZE / 2, 0, Math.max(0, zone.clientWidth - SIZE)) + 'px';
            el.style.top = clampValue(e.clientY - r.top - zone.clientTop - SIZE / 2, 0, Math.max(0, zone.clientHeight - SIZE)) + 'px';
            el.classList.add('placed');
            el.draggable = false;
            zone.appendChild(el);
            if (fobj) fly.splice(fly.indexOf(fobj), 1);
            placedCount++;
            addScore(taskConfig().ok, el);
            showFeedback('Верно!', 'ok');
            if (placedCount >= totalToPlace) scheduleTimeout(startSortingStage, 600);
        });
    });

    function initDrag(el, fobj) {
        let drag = null;
        el.draggable = true;
        el.addEventListener('dragstart', e => {
            if (locked || drag || el.classList.contains('placed')) { e.preventDefault(); return; }
            nativeDrag = { el, fobj };
            if (fobj) fobj.dragged = true;
            e.dataTransfer.setData('text/plain', el.id);
            e.dataTransfer.effectAllowed = 'move';
            el.classList.add('native-dragging');
        });
        el.addEventListener('dragend', () => {
            nativeDrag = null;
            if (fobj) fobj.dragged = false;
            el.classList.remove('native-dragging');
            zones.forEach(z => z.classList.remove('drop-active'));
        });

        el.addEventListener('pointerdown', e => {
            if (locked || drag || nativeDrag || !e.isPrimary || el.classList.contains('placed') || e.pointerType === 'mouse') return;
            e.preventDefault();
            const r = el.getBoundingClientRect();
            drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, ph: null };
            el.setPointerCapture(e.pointerId);

            if (!flying) {
                drag.ph = document.createElement('div');
                drag.ph.className = 'shape-placeholder';
                drag.ph.style.width = drag.ph.style.height = SIZE + 'px';
                el.before(drag.ph);
            }
            if (fobj) fobj.dragged = true;

            el.style.position = 'fixed';
            el.style.left = r.left + 'px';
            el.style.top = r.top + 'px';
            el.classList.add('dragging');
        });

        el.addEventListener('pointermove', e => {
            if (!drag || e.pointerId !== drag.id) return;
            el.style.left = (e.clientX - drag.dx) + 'px';
            el.style.top = (e.clientY - drag.dy) + 'px';
        });

        const dropEl = e => {
            if (!drag || e.pointerId !== drag.id) return;
            const d = drag;
            drag = null;
            try { el.releasePointerCapture(d.id); } catch (err) {}
            el.classList.remove('dragging');

            const r = el.getBoundingClientRect();
            const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            const zone = locked || e.type === 'pointercancel' ? null : zones.find(z => {
                const zr = z.getBoundingClientRect();
                return cx >= zr.left && cx <= zr.right && cy >= zr.top && cy <= zr.bottom;
            });

            if (zone && zone.dataset.key === el.dataset.key) {
                const zr = zone.getBoundingClientRect();
                const x = clampValue(r.left - zr.left - zone.clientLeft, 0, zone.clientWidth - SIZE);
                const y = clampValue(r.top - zr.top - zone.clientTop, 0, zone.clientHeight - SIZE);
                el.style.position = 'absolute';
                el.style.left = x + 'px';
                el.style.top = y + 'px';
                el.classList.add('placed');
                el.draggable = false;
                zone.appendChild(el);
                if (d.ph) d.ph.remove();
                if (fobj) fly.splice(fly.indexOf(fobj), 1);

                placedCount++;
                addScore(taskConfig().ok, el);
                showFeedback('Верно!', 'ok');
                if (placedCount >= totalToPlace) scheduleTimeout(startSortingStage, 600);
                return;
            }

            if (zone) {
                shakeElement(zone);
                handleMistake(taskConfig().bad, zone);
                showFeedback('Не в ту корзину', 'bad');
            }

            if (flying) {
                const fr = source.getBoundingClientRect();
                fobj.x = clampValue(r.left - fr.left - source.clientLeft, 0, source.clientWidth - SIZE);
                fobj.y = clampValue(r.top - fr.top - source.clientTop, 0, source.clientHeight - SIZE);
                el.style.position = 'absolute';
                el.style.left = fobj.x + 'px';
                el.style.top = fobj.y + 'px';
                fobj.dragged = false;
            } else {
                el.style.position = '';
                el.style.left = '';
                el.style.top = '';
                d.ph.replaceWith(el);
            }
        };
        el.addEventListener('pointerup', dropEl);
        el.addEventListener('pointercancel', dropEl);
    }

    if (flying) moveFigures(source, fly, SIZE);
}

let onDirection = null;

function handleArrows(e) {
    const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    if (locked || byId('rules-dialog')?.open || !keys.includes(e.key)) return;
    if (e.repeat) return;
    e.preventDefault();
    if (onDirection) onDirection(e.key);
}

function startReactionStage() {
    const content = byId('level-content');
    let title;
    if (sub === 1) title = 'Нажимай на фигуры, пока они не исчезли';
    if (sub === 2) title = 'Нажимай на цветные фигуры и не трогай красные';
    if (sub === 3) title = 'Куда смотрит вершина треугольника? Нажми такую же стрелку, пока он не улетел';
    if (sub === 4) title = 'Зеленый треугольник: нажми стрелку туда, куда он смотрит. Красный: туда, куда он летит';

    let html = `<div class="task-box"><h3>${title}</h3></div><div id="l3-field" class="dynamic-field"></div>`;
    html += '<div id="feedback" class="feedback"></div>';
    if (sub >= 3) {
        html += '<div class="arrow-pad">' +
            '<button class="up" data-key="ArrowUp" title="Стрелка вверх">↑</button>' +
            '<button class="left" data-key="ArrowLeft" title="Стрелка влево">←</button>' +
            '<button class="down" data-key="ArrowDown" title="Стрелка вниз">↓</button>' +
            '<button class="right" data-key="ArrowRight" title="Стрелка вправо">→</button></div>';
    }
    content.innerHTML = html;

    if (sub >= 3) playArrowTask();
    else playClickTask();
}

function playArrowTask() {
    const field = byId('l3-field');
    const TRI = 55;
    const dirs = [
        { key: 'ArrowUp', rot: 0, dx: 0, dy: -1 },
        { key: 'ArrowRight', rot: 90, dx: 1, dy: 0 },
        { key: 'ArrowDown', rot: 180, dx: 0, dy: 1 },
        { key: 'ArrowLeft', rot: 270, dx: -1, dy: 0 }
    ];
    const twoColors = sub === 4;
    let tri = null;
    let spawned = 0;

    function spawnTriangle() {
        if (locked) return;
        if (tri) tri.el.remove();
        const W = field.clientWidth, H = field.clientHeight;

        let move = dirs[3];
        let point = randomItem(dirs);
        const red = twoColors && spawned % 2 === 1;
        if (twoColors) {
            move = randomItem(dirs);
            if (red) point = randomItem(dirs.filter(d => d !== move));
        }
        spawned++;

        const color = twoColors ? (red ? '#e74c3c' : '#2ecc71') : '#f1c40f';
        const el = document.createElement('div');
        el.className = 'flying-triangle';
        el.innerHTML = drawArrowTriangle(color);
        el.firstChild.style.transform = `rotate(${point.rot}deg)`;
        field.appendChild(el);

        let x, y;
        if (move.dx < 0) { x = W; y = randomIndex(H - TRI); }
        else if (move.dx > 0) { x = -TRI; y = randomIndex(H - TRI); }
        else if (move.dy < 0) { y = H; x = randomIndex(W - TRI); }
        else { y = -TRI; x = randomIndex(W - TRI); }

        tri = { el, x, y, move, answer: red ? move.key : point.key, done: false };
        el.style.transform = `translate(${x}px, ${y}px)`;
    }

    function checkArrowAnswer(ok, text) {
        tri.done = true;
        tri.el.classList.add(ok ? 'flash-ok' : 'flash-bad');
        showFeedback(text, ok ? 'ok' : 'bad');
        if (ok) addScore(taskConfig().ok, tri.el); else handleMistake(taskConfig().bad, tri.el);
        if (!locked) scheduleTimeout(spawnTriangle, 600);
    }

    onDirection = key => {
        if (locked || !tri || tri.done) return;
        if (key === tri.answer) checkArrowAnswer(true, 'Верно!');
        else checkArrowAnswer(false, 'Не та стрелка');
    };

    document.addEventListener('keydown', handleArrows);
    document.querySelectorAll('.arrow-pad button').forEach(b =>
        b.addEventListener('click', () => onDirection(b.dataset.key)));

    let last = performance.now();
    const tick = now => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (tri && !tri.done) {
            const m = tri.move;
            const speed = (m.dx ? field.clientWidth : field.clientHeight) / 5;
            tri.x += m.dx * speed * dt;
            tri.y += m.dy * speed * dt;
            tri.el.style.transform = `translate(${tri.x}px, ${tri.y}px)`;
            const W = field.clientWidth, H = field.clientHeight;
            const out = (m.dx < 0 && tri.x < -TRI) || (m.dx > 0 && tri.x > W) ||
                        (m.dy < 0 && tri.y < -TRI) || (m.dy > 0 && tri.y > H);
            if (out) checkArrowAnswer(false, 'Не успел');
        }
        if (!locked) timers.raf = requestAnimationFrame(tick);
    };
    spawnTriangle();
    timers.raf = requestAnimationFrame(tick);
}

function playClickTask() {
    const field = byId('l3-field');
    const trapMode = sub === 2;
    const conf = trapMode ? { every: 1200, life: 2800, trap: 0.35 }
                         : { every: 1100, life: 2600, trap: 0 };
    const SIZE = 64;
    const safeColors = trapMode
        ? colors.filter(c => c.name !== 'красный' && c.name !== 'оранжевый')
        : colors;

    function spawnTarget() {
        if (locked) return;
        const isTrap = Math.random() < conf.trap;
        const color = isTrap ? RED : randomItem(safeColors);

        let pos = null;
        for (let i = 0; i < 20 && !pos; i++) {
            const x = randomIndex(Math.max(1, field.clientWidth - SIZE));
            const y = randomIndex(Math.max(1, field.clientHeight - SIZE));
            const busy = Array.from(field.children).some(o =>
                Math.abs(o.dataset.x - x) < SIZE + 8 && Math.abs(o.dataset.y - y) < SIZE + 8);
            if (!busy) pos = { x, y };
        }
        if (!pos) return;

        const el = createFigure(randomItem(shapes), color, { size: SIZE });
        el.classList.add('click-shape');
        el.dataset.x = pos.x;
        el.dataset.y = pos.y;
        el.style.left = pos.x + 'px';
        el.style.top = pos.y + 'px';

        el.addEventListener('click', () => {
            if (locked || el.dataset.hit) return;
            el.dataset.hit = '1';
            if (isTrap) {
                shakeElement(el);
                handleMistake(taskConfig().trap, el);
                showFeedback('Это красная ловушка!', 'bad');
                el.classList.add('hit-bad');
                scheduleTimeout(() => el.remove(), 300);
            } else {
                addScore(taskConfig().ok, el);
                showFeedback('', '');
                el.remove();
            }
        });

        field.appendChild(el);
        scheduleTimeout(() => el.classList.add('fading'), conf.life - 300);
        scheduleTimeout(() => el.remove(), conf.life);
    }

    spawnTarget();
    scheduleInterval(spawnTarget, conf.every);
}
