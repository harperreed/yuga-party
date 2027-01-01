// ABOUTME: Wire the Rocket Lab wooden workshop, destination passport and live flight controls.
// ABOUTME: Keep the chosen rocket parts intact between visits and stop flight cleanly on Home.

import {height, perks, RocketFlight, validPassport, worlds} from './rocket.js';
import {drawFlight, renderWorldBadge} from './rocket-view.js';

const checkpoint = 'vogon-rocket-v1';

export function rocketLab(sound) {
    const rocket = document.getElementById('rocket');
    const workshop = document.getElementById('workshop');
    const flightEl = document.getElementById('flight');
    const ship = flightEl.querySelector('.ship');
    const launchBtn = document.getElementById('launch');
    const landBtn = document.getElementById('land');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const parts = ['nose', 'cabin', 'engine'];
    const choice = {nose: 0, cabin: 0, engine: 0};

    let saved, baseline;
    try {
        const text = localStorage.getItem(checkpoint);
        saved = JSON.parse(text);
        if (text === null || validPassport(saved)) baseline = text;
    } catch { /* Storage is optional. */ }

    const passport = {
        visited: validPassport(saved) ? saved.visited.slice() : [],
        world: validPassport(saved) && Number.isInteger(saved.world) ? saved.world : 0
    };

    function persist() {
        try {
            if (localStorage.getItem(checkpoint) !== baseline) throw Error('Passport changed');
            const text = JSON.stringify(passport);
            localStorage.setItem(checkpoint, text);
            baseline = text;
        } catch {
            baseline = undefined;
        }
    }

    function bounce(element) {
        if (!reduced.matches) {
            element.animate([{scale: .82}, {scale: 1.08}, {scale: 1}], {duration: 260});
        }
    }

    // Build workshop destination passport bar and live part-perk badges.
    const worldsBar = document.createElement('div');
    worldsBar.id = 'rocket-worlds';
    worldsBar.setAttribute('role', 'group');
    worldsBar.ariaLabel = 'Choose destination planet';
    const worldButtons = worlds.map((w, i) => {
        const btn = document.createElement('button');
        btn.dataset.world = w.id;
        btn.ariaLabel = w.name;
        const icon = document.createElement('canvas');
        icon.width = icon.height = 56;
        icon.setAttribute('aria-hidden', 'true');
        btn.append(icon);
        btn.onclick = () => {
            passport.world = i;
            syncWorlds();
            persist();
            bounce(btn);
            sound('snap');
        };
        worldsBar.append(btn);
        return {btn, icon};
    });
    workshop.prepend(worldsBar);

    const perksBar = document.createElement('div');
    perksBar.id = 'rocket-perks';
    perksBar.ariaHidden = 'true';
    const perkPills = {};
    for (const part of parts) {
        const pill = document.createElement('span');
        pill.className = 'rocket-perk';
        perksBar.append(pill);
        perkPills[part] = pill;
    }
    launchBtn.before(perksBar);

    function syncWorlds() {
        worldButtons.forEach(({btn, icon}, i) => {
            const visited = passport.visited.includes(worlds[i].id);
            btn.ariaPressed = String(i === passport.world);
            btn.dataset.visited = String(visited);
            renderWorldBadge(icon, i, visited);
        });
    }

    function syncPerks() {
        for (const part of parts) {
            const info = perks[part][choice[part]];
            perkPills[part].textContent = info.icon;
            perkPills[part].style.setProperty('--perk', info.color);
            perkPills[part].title = info.label;
        }
    }

    // Wire the three wooden rocket part selectors and sync desktop thumbnail + flight ship.
    for (const part of parts) {
        const control = document.getElementById(part);
        const parents = [document.querySelector('[data-app="rocket"] .ship'), control, ship].filter(Boolean);
        const images = parents.map(parent => {
            const img = document.createElement('img');
            img.alt = '';
            img.className = part;
            parent.append(img);
            return img;
        });
        function assemble() {
            for (const img of images) img.src = 'toys/' + part + choice[part] + '.webp';
            syncPerks();
        }
        control.onclick = event => {
            const bounds = control.getBoundingClientRect();
            const backwards = event.detail && event.clientX < bounds.left + bounds.width / 2;
            choice[part] = (choice[part] + (backwards ? 2 : 1)) % 3;
            assemble();
            bounce(control.querySelector('img'));
            sound('crunch');
        };
        assemble();
    }

    // Build flight canvas, altitude meter, boost button, countdown banner & landing overlay.
    const canvas = document.createElement('canvas');
    canvas.id = 'rocket-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    flightEl.prepend(canvas);
    const ctx = canvas.getContext('2d');

    const hud = document.createElement('header');
    hud.id = 'rocket-hud';
    hud.innerHTML = `
        <div id="rocket-stars">★ <output id="rocket-score">0</output></div>
        <div id="rocket-meter" aria-label="Trip progress">
            <div id="rocket-bar"><i></i></div>
            <canvas id="rocket-goal" width="44" height="44" aria-hidden="true"></canvas>
        </div>`;
    flightEl.append(hud);

    const countdownEl = document.createElement('output');
    countdownEl.id = 'rocket-count';
    countdownEl.hidden = true;
    flightEl.append(countdownEl);

    const boostBtn = document.createElement('button');
    boostBtn.id = 'rocket-boost';
    boostBtn.ariaLabel = 'Turbo boost';
    boostBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7Z"/></svg>';
    flightEl.append(boostBtn);

    const party = document.createElement('div');
    party.id = 'rocket-party';
    party.hidden = true;
    party.innerHTML = `
        <strong id="rocket-arrival"></strong>
        <div>
            <button id="rocket-next" aria-label="Fly to next planet">▶▶</button>
            <button id="rocket-build" aria-label="Back to workshop">🔧</button>
        </div>`;
    flightEl.append(party);

    const scoreOut = hud.querySelector('#rocket-score');
    const meterFill = hud.querySelector('#rocket-bar i');
    const goalCanvas = hud.querySelector('#rocket-goal');
    const arrivalOut = party.querySelector('#rocket-arrival');
    const nextWorldBtn = party.querySelector('#rocket-next');
    const buildBtn = party.querySelector('#rocket-build');

    let flight = null;
    let frame = null;
    let lastTime = null;
    let pointerId = null;
    const keys = new Set();

    function resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h || !flight) return;
        const dpr = Math.min(2, devicePixelRatio || 1);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
        }
        flight.resize(height * w / h);
    }

    function toWorld(e) {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height || !flight) return {x: 240, y: height * .6};
        return {
            x: (e.clientX - rect.left) / rect.width * flight.width,
            y: (e.clientY - rect.top) / rect.height * height
        };
    }

    function triggerBoost() {
        if (flight && flight.triggerBoost()) {
            sound('whistle');
            bounce(ship);
        }
    }

    boostBtn.onclick = e => {
        e.stopPropagation();
        triggerBoost();
    };

    flightEl.onpointerdown = event => {
        if (!flight || flight.mode !== 'flying') return;
        if (event.target.closest('button')) return;
        flightEl.setPointerCapture(event.pointerId);
        pointerId = event.pointerId;
        const p = toWorld(event);
        flight.steer(p.x, p.y);
    };

    flightEl.onpointermove = event => {
        if (event.pointerId !== pointerId || !flight) return;
        const p = toWorld(event);
        flight.steer(p.x, p.y);
    };

    flightEl.onpointerup = flightEl.onpointercancel = flightEl.onlostpointercapture = event => {
        if (event.pointerId === pointerId) pointerId = null;
    };

    flightEl.onkeydown = event => {
        if (!flight || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === ' ' && !event.repeat) {
            event.preventDefault();
            triggerBoost();
            return;
        }
        const map = {ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right'};
        const dir = map[event.key] || map[event.key.toLowerCase()];
        if (!dir) return;
        event.preventDefault();
        keys.add(dir);
    };

    flightEl.onkeyup = event => {
        const map = {ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right'};
        const dir = map[event.key] || map[event.key.toLowerCase()];
        if (dir) keys.delete(dir);
    };

    function syncShipElement() {
        if (!flight) return;
        const px = (flight.x / flight.width) * 100;
        const py = (flight.y / height) * 100;
        const wobble = !reduced.matches && flight.mode === 'countdown'
            ? (Math.sin(flight.time * 48) * 2) + 'px' : '0px';
        const boing = flight.boing > 0 && !reduced.matches
            ? 1 + Math.sin(flight.boing * Math.PI * 3) * .12 : 1;
        ship.style.left = `calc(${px}% + ${wobble})`;
        ship.style.top = py + '%';
        ship.style.rotate = (flight.tilt * 57.3) + 'deg';
        ship.style.scale = String(boing);
    }

    function tick(now) {
        if (!flight) return;
        const dt = Math.min(.05, Math.max(0, (now - (lastTime ?? now)) / 1000));
        lastTime = now;
        resize();

        if (flight.mode === 'flying' && keys.size) {
            const dx = (keys.has('right') - keys.has('left')) * 360 * dt;
            const dy = (keys.has('down') - keys.has('up')) * 320 * dt;
            flight.steer(flight.targetX + dx, flight.targetY + dy);
        }

        const summary = flight.advance(dt);
        for (const s of summary.sounds) sound(s);

        if (flight.mode === 'countdown') {
            const n = Math.max(1, Math.ceil(flight.countdown / .58));
            countdownEl.textContent = String(n);
            countdownEl.hidden = false;
            boostBtn.hidden = true;
        } else {
            countdownEl.hidden = true;
            boostBtn.hidden = flight.mode !== 'flying';
        }

        if (summary.landed) {
            if (!passport.visited.includes(flight.world.id)) {
                passport.visited.push(flight.world.id);
                syncWorlds();
                persist();
            }
            arrivalOut.textContent = '★ ' + flight.world.name + '!';
            party.hidden = false;
            nextWorldBtn.focus({preventScroll: true});
        }

        scoreOut.value = String(flight.collected);
        meterFill.style.width = flight.altitude.toFixed(1) + '%';
        rocket.dataset.mode = flight.mode;
        rocket.dataset.stars = String(flight.collected);

        if (canvas.width && canvas.height) {
            ctx.setTransform(canvas.width / flight.width, 0, 0, canvas.height / height, 0, 0);
            drawFlight(ctx, flight, {reduced: reduced.matches});
        }
        syncShipElement();
        frame = requestAnimationFrame(tick);
    }

    function startFlight(worldIndex = passport.world) {
        cancelAnimationFrame(frame);
        keys.clear();
        pointerId = null;
        passport.world = ((worldIndex % worlds.length) + worlds.length) % worlds.length;
        syncWorlds();
        persist();
        workshop.hidden = true;
        flightEl.hidden = false;
        party.hidden = true;
        flight = new RocketFlight({
            nose: choice.nose,
            cabin: choice.cabin,
            engine: choice.engine,
            world: passport.world,
            skipCountdown: reduced.matches
        });
        renderWorldBadge(goalCanvas, passport.world, false);
        flightEl.focus({preventScroll: true});
        sound(reduced.matches ? 'launch' : 'beep');
        resize();
        lastTime = performance.now();
        tick(lastTime);
    }

    function land() {
        cancelAnimationFrame(frame);
        frame = null;
        flight = null;
        pointerId = null;
        keys.clear();
        party.hidden = true;
        countdownEl.hidden = true;
        flightEl.hidden = true;
        workshop.hidden = false;
        delete rocket.dataset.mode;
        delete rocket.dataset.stars;
    }

    launchBtn.onclick = () => startFlight(passport.world);
    nextWorldBtn.onclick = () => startFlight((passport.world + 1) % worlds.length);
    buildBtn.onclick = () => { land(); launchBtn.focus({preventScroll: true}); };
    landBtn.onclick = () => { land(); launchBtn.focus({preventScroll: true}); };
    window.addEventListener('blur', () => { keys.clear(); pointerId = null; });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { keys.clear(); pointerId = null; }
    });

    syncWorlds();
    syncPerks();
    return land;
}
