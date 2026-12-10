
(() => {
function initTitle() {
    const title = document.getElementById('magnetic-title');
    if (!title) return;
    const area = title.parentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const text = title.textContent;
    title.setAttribute('aria-label', text);
    const letters = [];
    title.replaceChildren();
    text.split(' ').forEach((word, index) => {
        if (index) title.append(' ');
        const group = document.createElement('span');
        group.className = 'magnetic-word';
        group.setAttribute('aria-hidden', 'true');
        for (const char of word) {
            const anchor = document.createElement('span');
            anchor.className = 'magnetic-anchor';
            const letter = document.createElement('span');
            letter.className = 'magnetic-letter';
            letter.textContent = char;
            anchor.append(letter);
            group.append(anchor);
            letters.push({ anchor, letter });
        }
        title.append(group);
    });
    function reset() {
        letters.forEach(({ letter }) => {
            letter.style.transform = '';
            letter.style.color = '';
        });
    }
    area.addEventListener('pointermove', event => {
        if (motion.matches || event.pointerType === 'touch') return;
        const centers = letters.map(({ anchor }) => anchor.getBoundingClientRect());
        letters.forEach(({ letter }, i) => {
            const r = centers[i];
            const dx = r.left + r.width / 2 - event.clientX;
            const dy = r.top + r.height / 2 - event.clientY;
            const distance = Math.hypot(dx, dy);
            const force = Math.max(0, 1 - distance / 105);
            const ux = distance > 0.01 ? dx / distance : 0;
            const uy = distance > 0.01 ? dy / distance : -1;
            letter.style.transform = `translate(${ux * force * 27}px, ${uy * force * 27}px) rotate(${ux * force * 17}deg)`;
            letter.style.color = force > 0.12 ? '#4d8f4a' : '';
        });
    });
    area.addEventListener('pointerleave', reset);
    area.addEventListener('pointercancel', reset);
    window.addEventListener('blur', reset);
    motion.addEventListener('change', reset);
}

initTitle();
})();
