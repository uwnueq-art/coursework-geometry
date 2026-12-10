'use strict';

function createFigure(shapeObj, colorObj, opts = {}) {
    const size = opts.size || 70;
    const el = document.createElement('div');
    el.className = 'shape-container';
    el.style.width = size + 'px';
    el.style.height = size + 'px';
    el.innerHTML =
        `<svg class="shape-svg" viewBox="0 0 100 100" fill="${colorObj.val}">${shapeObj.svg}</svg>` +
        (opts.text ? `<div class="shape-text" style="font-size:${(size * (opts.fs || 0.088)).toFixed(1)}px">${opts.text}</div>` : '');
    return el;
}

function stopAnimation() {
    if (timers.raf) { cancelAnimationFrame(timers.raf); timers.raf = null; }
}

function findPositions(count, w, h, size, gap) {
    const spots = [];
    for (let i = 0; i < count; i++) {
        let spot = null;
        for (let t = 0; t < 300; t++) {
            const x = randomIndex(Math.max(1, w - size));
            const y = randomIndex(Math.max(1, h - size));
            spot = { x, y };
            const free = spots.every(p => Math.abs(p.x - x) >= size + gap || Math.abs(p.y - y) >= size + gap);
            if (free) break;
        }
        spots.push(spot);
    }
    return spots;
}

function createMovingFigure(el, x, y) {
    const speed = () => (Math.random() < 0.5 ? -1 : 1) * 1.5;
    return { el, x, y, vx: speed(), vy: speed(), dragged: false };
}

function moveFigures(field, flyers, size) {
    stopAnimation();
    let last = performance.now();
    const tick = now => {
        last = now;
        const w = field.clientWidth, h = field.clientHeight;
        flyers.forEach(o => {
            if (o.dragged) return;
            o.x += o.vx;
            o.y += o.vy;
            if (o.x <= 0) { o.x = 0; o.vx = Math.abs(o.vx); }
            if (o.x + size >= w) { o.x = w - size; o.vx = -Math.abs(o.vx); }
            if (o.y <= 0) { o.y = 0; o.vy = Math.abs(o.vy); }
            if (o.y + size >= h) { o.y = h - size; o.vy = -Math.abs(o.vy); }
            o.el.style.left = o.x + 'px';
            o.el.style.top = o.y + 'px';
        });
        timers.raf = requestAnimationFrame(tick);
    };
    timers.raf = requestAnimationFrame(tick);
}

function anglesMatch(a, b, sym) {
    return (((a - b) % sym) + sym) % sym === 0;
}
