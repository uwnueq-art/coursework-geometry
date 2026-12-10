
(() => {
    const layer = document.querySelector('.ambient-shapes');
    if (!layer) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { x: 0, y: 0, active: false };
    let width = 0, height = 0, frame = 0, previous = null, shapes = [];
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    function resize() {
        width = layer.clientWidth;
        height = layer.clientHeight;
        shapes.forEach(s => {
            s.x = clamp(s.x, s.r, Math.max(s.r, width - s.r));
            s.y = clamp(s.y, s.r, Math.max(s.r, height - s.r));
        });
    }
    function init() {
        resize();
        shapes = Array.from(layer.querySelectorAll('span'), (el, i) => {
            const style = getComputedStyle(el);
            const size = el.offsetWidth;
            const r = size * Math.SQRT2 / 2;
            const angle = i * 2.39996;
            const speed = 12 + i % 4 * 5;
            return { el, size, r, x: parseFloat(style.left) + size / 2,
                y: parseFloat(style.top) + size / 2, vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed, speed, angle: i * 17, spin: (i % 2 ? -1 : 1) * (15 + i % 5 * 3) };
        });
        layer.classList.add('ambient-interactive');
        resize();
    }
    function tick(now) {
        const dt = previous === null ? 0 : Math.min((now - previous) / 1000, .05);
        previous = now;
        for (const s of shapes) {
            const dx = s.x - pointer.x, dy = s.y - pointer.y;
            const distance = Math.hypot(dx, dy);
            const radius = 190 + s.size / 2;
            if (pointer.active && distance < radius) {
                const force = 1100 * (1 - distance / radius);
                s.vx += (distance > .01 ? dx / distance : 1) * force * dt;
                s.vy += (distance > .01 ? dy / distance : 0) * force * dt;
            }
            const velocity = Math.hypot(s.vx, s.vy);
            if (velocity > .01) {
                const target = clamp(s.speed + (velocity - s.speed) * Math.exp(-1.6 * dt), s.speed, 360);
                s.vx *= target / velocity;
                s.vy *= target / velocity;
            } else { s.vx = s.speed; }
            s.x += s.vx * dt; s.y += s.vy * dt;
            const maxX = Math.max(s.r, width - s.r), maxY = Math.max(s.r, height - s.r);
            if (s.x < s.r || s.x > maxX) { s.vx = s.x < s.r ? Math.abs(s.vx) : -Math.abs(s.vx); s.x = clamp(s.x, s.r, maxX); }
            if (s.y < s.r || s.y > maxY) { s.vy = s.y < s.r ? Math.abs(s.vy) : -Math.abs(s.vy); s.y = clamp(s.y, s.r, maxY); }
            s.angle = (s.angle + s.spin * dt) % 360;
            s.el.style.transform = `translate3d(${s.x - s.size / 2}px, ${s.y - s.size / 2}px, 0) rotate(${s.angle}deg)`;
        }
        frame = requestAnimationFrame(tick);
    }
    function stop() { cancelAnimationFrame(frame); frame = 0; previous = null; pointer.active = false; }
    function sync() {
        stop();
        if (reduced.matches) {
            layer.classList.remove('ambient-interactive');
            shapes.forEach(s => s.el.style.removeProperty('transform'));
            shapes = [];
        } else if (!document.hidden) {
            if (!shapes.length) init();
            frame = requestAnimationFrame(tick);
        }
    }
    window.addEventListener('mousemove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { pointer.active = false; });
    window.addEventListener('blur', () => { pointer.active = false; });
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', sync);
    sync();
})();
