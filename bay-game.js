// ABOUTME: Connect touch, swipe, keyboard and the discovery tray to Bubble Bay.
// ABOUTME: Keep freed critters saved on this device and stop motion cleanly on Home.

import {Bay, critters, height, validBay} from './bay.js';
import {drawBay, renderBadge} from './bay-view.js';

const checkpoint = 'vogon-bay-v1';

export function bubbleBay(toy, sound) {
    const whale = toy.querySelector('#whale');
    const stage = document.createElement('div');
    stage.id = 'bay-stage';
    stage.innerHTML = `
        <canvas id="bay-canvas" tabindex="0" aria-label="Tap or swipe to pop bubbles. Press Space to pop."></canvas>
        <header id="bay-hud">
            <div id="bay-tray" role="group" aria-label="Bay friends"></div>
            <button id="bay-reset" aria-label="Fresh bay" title="Fresh bay">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/></svg>
            </button>
        </header>
        <div id="bay-confirm" hidden>
            <button id="bay-yes" aria-label="Clear bay">✓</button>
            <button id="bay-no" aria-label="Keep friends">✕</button>
        </div>`;
    toy.prepend(stage);

    const canvas = stage.querySelector('#bay-canvas');
    const ctx = canvas.getContext('2d');
    const tray = stage.querySelector('#bay-tray');
    const resetBtn = stage.querySelector('#bay-reset');
    const confirmBar = stage.querySelector('#bay-confirm');
    const yesBtn = stage.querySelector('#bay-yes');
    const noBtn = stage.querySelector('#bay-no');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController();
    const opts = {signal: events.signal};

    let saved, baseline;
    try {
        const text = localStorage.getItem(checkpoint);
        saved = JSON.parse(text);
        if (text === null || validBay(saved)) baseline = text;
    } catch { /* Storage is optional. */ }

    const bay = new Bay(saved);
    const badges = new Map();

    for (const c of critters) {
        const button = document.createElement('button');
        button.dataset.critter = c.id;
        button.ariaLabel = c.name;
        const icon = document.createElement('canvas');
        icon.width = icon.height = 56;
        icon.setAttribute('aria-hidden', 'true');
        button.append(icon);
        button.addEventListener('click', () => {
            const spec = bay.callCritter(c.id);
            if (spec) sound(spec.sound);
        }, opts);
        tray.append(button);
        badges.set(c.id, {button, icon});
    }

    function syncTray() {
        for (const c of critters) {
            const found = bay.found.includes(c.id);
            const {button, icon} = badges.get(c.id);
            button.ariaPressed = String(found);
            button.disabled = !found;
            renderBadge(icon, c.id, found);
        }
        resetBtn.disabled = bay.found.length === 0;
        if (resetBtn.disabled) confirmBar.hidden = true;
    }

    function persist() {
        try {
            if (localStorage.getItem(checkpoint) !== baseline) throw Error('Bay changed');
            const text = JSON.stringify(bay.save());
            localStorage.setItem(checkpoint, text);
            baseline = text;
        } catch {
            baseline = undefined;
        }
    }

    function playSummary(summary) {
        if (summary.allFound) sound('launch');
        else if (summary.freed.length) sound('bell');
        else if (summary.rainbow) sound('harp');
        else if (summary.sounds.length) sound(summary.sounds.at(-1));
        if (summary.freed.length) {
            syncTray();
            persist();
            for (const spec of summary.freed) {
                const badge = badges.get(spec.id)?.button;
                if (badge && !reduced.matches) {
                    badge.animate([{scale: .7}, {scale: 1.25}, {scale: 1}], {duration: 380});
                }
            }
        }
    }

    function point(e) {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return {x: bay.width * .5, y: height * .5};
        return {
            x: (e.clientX - rect.left) / rect.width * bay.width,
            y: (e.clientY - rect.top) / rect.height * height
        };
    }

    let swipePointer = null;
    let lastPos = null;
    let whalePointer = null;
    let wand = null;
    let frame, lastTime;

    function bounceWhale() {
        if (!reduced.matches) {
            whale.animate([{scale: .84}, {scale: 1.12}, {scale: 1}], {duration: 280});
        }
    }

    function releaseInputs() {
        swipePointer = lastPos = null;
        if (whalePointer !== null) {
            whalePointer = null;
            whale.classList.remove('charging');
            bay.charging = null;
        }
    }

    canvas.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0) return;
        confirmBar.hidden = true;
        wand = null;
        canvas.setPointerCapture(e.pointerId);
        swipePointer = e.pointerId;
        const p = point(e);
        lastPos = p;
        const summary = bay.popAt(p.x, p.y);
        if (summary.popped) playSummary(summary);
        else {
            const poked = bay.pokeCritter(p.x, p.y);
            if (poked) sound(poked.sound);
        }
    }, opts);

    canvas.addEventListener('pointermove', e => {
        if (e.pointerId !== swipePointer || !lastPos) return;
        const p = point(e);
        const summary = bay.swipe(lastPos.x, lastPos.y, p.x, p.y);
        lastPos = p;
        if (summary.popped) playSummary(summary);
    }, opts);

    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        canvas.addEventListener(type, e => {
            if (e.pointerId === swipePointer) { swipePointer = lastPos = null; }
        }, opts);
    }

    whale.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0) return;
        confirmBar.hidden = true;
        whale.setPointerCapture(e.pointerId);
        whalePointer = e.pointerId;
        whale.classList.add('charging');
        bay.startCharge();
    }, opts);

    whale.addEventListener('pointerup', e => {
        if (e.pointerId !== whalePointer) return;
        whalePointer = null;
        whale.classList.remove('charging');
        const result = bay.releaseCharge();
        bounceWhale();
        sound(result.giant ? 'whistle' : 'moo');
    }, opts);

    for (const type of ['pointercancel', 'lostpointercapture']) {
        whale.addEventListener(type, e => {
            if (e.pointerId === whalePointer) {
                whalePointer = null;
                whale.classList.remove('charging');
                bay.charging = null;
            }
        }, opts);
    }

    // Keyboard activation of #whale (Enter / Space fires click with detail === 0)
    whale.addEventListener('click', e => {
        if (e.detail !== 0) return;
        confirmBar.hidden = true;
        bay.blow();
        bounceWhale();
        sound('moo');
    }, opts);

    canvas.addEventListener('focus', () => {
        wand ??= {x: bay.width * .5, y: height * .42};
    }, opts);
    canvas.addEventListener('blur', () => { wand = null; }, opts);

    canvas.addEventListener('keydown', e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const step = 36;
        const delta = {ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step]}[e.key];
        if (delta) {
            e.preventDefault();
            wand ??= {x: bay.width * .5, y: height * .42};
            wand.x = Math.max(20, Math.min(bay.width - 20, wand.x + delta[0]));
            wand.y = Math.max(70, Math.min(height - 40, wand.y + delta[1]));
            return;
        }
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            const target = wand ?? {x: bay.width * .5, y: height * .42};
            const summary = bay.popNearest(target.x, target.y);
            if (summary.popped) playSummary(summary);
            else {
                bay.blow();
                bounceWhale();
                sound('moo');
            }
        }
    }, opts);

    resetBtn.addEventListener('click', () => {
        confirmBar.hidden = !confirmBar.hidden;
        if (!confirmBar.hidden) noBtn.focus({preventScroll: true});
    }, opts);

    noBtn.addEventListener('click', () => {
        confirmBar.hidden = true;
        resetBtn.focus({preventScroll: true});
    }, opts);

    yesBtn.addEventListener('click', () => {
        confirmBar.hidden = true;
        bay.reset();
        syncTray();
        persist();
        sound('pop0');
        whale.focus({preventScroll: true});
    }, opts);

    window.addEventListener('blur', releaseInputs, opts);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) releaseInputs();
    }, opts);

    function resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        const dpr = Math.min(2, devicePixelRatio || 1);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
        }
        bay.resize(height * w / h);
    }

    function render(now) {
        const dt = Math.min(.05, Math.max(0, (now - (lastTime ?? now)) / 1000));
        lastTime = now;
        resize();
        bay.advance(dt);
        if (canvas.width && canvas.height) {
            ctx.setTransform(canvas.width / bay.width, 0, 0, canvas.height / height, 0, 0);
            drawBay(ctx, bay, {reduced: reduced.matches, wand});
        }
        toy.dataset.bubbles = String(bay.bubbles.length);
        toy.dataset.found = String(bay.found.length);
        frame = requestAnimationFrame(render);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    syncTray();
    resize();
    frame = requestAnimationFrame(render);

    return () => {
        events.abort();
        observer.disconnect();
        cancelAnimationFrame(frame);
        releaseInputs();
        stage.remove();
        delete toy.dataset.bubbles;
        delete toy.dataset.found;
    };
}
