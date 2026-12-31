// ABOUTME: Stack one studded storey at a time and keep the tower on this device.
// ABOUTME: A tap drops a brick. A drag orbits the tower without placing anything.

import {drawTower} from './tower-view.js';

export const goal = 30;
const rooms = {home:'#ff5042', garden:'#43c962', reef:'#368aff'};
const key = 'vogon-tower-v1';
const duration = .55;

export class Tower {
    constructor(text = '[]') {
        this.floors = JSON.parse(text);
        if (!Array.isArray(this.floors) || this.floors.length > goal ||
            !this.floors.every(f => f && Object.hasOwn(rooms, f.room) && typeof f.room === 'string' &&
                Number.isFinite(f.offset) && Math.abs(f.offset) <= .5)) throw Error('Invalid tower');
        this.falling = 0;
    }
    get complete() { return this.floors.length === goal && !this.falling; }
    get stars() { return this.floors.filter(f => f.offset === 0).length; }
    drop(room, offset) {
        if (this.falling || this.complete) return false;
        this.floors.push({room, offset:Math.abs(offset) <= .16 ? 0 : offset});
        this.falling = 1;
        return true;
    }
    advance(seconds) {
        this.falling = Math.max(0, this.falling - seconds / duration);
    }
    undo() {
        if (this.falling || this.complete || !this.floors.length) return false;
        this.floors.pop();
        return true;
    }
    again() {
        if (!this.complete) return false;
        this.floors = [];
        return true;
    }
}

const icon = body => '<svg viewBox="0 0 64 64" aria-hidden="true">'+body+'</svg>';
function brick(color) {
    return icon(`<path fill="${color}" d="M4 22 37 9l23 11v24L27 57 4 46Z"/>
        <path fill="#12145855" d="M4 22 27 33v24L4 46Z"/><path fill="#fff5" d="M4 22 37 9l23 11-33 13Z"/>
        ${[[18,19],[32,13],[32,25],[46,19]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="6" ry="4" fill="#22255888"/><ellipse cx="${x}" cy="${y-3}" rx="6" ry="4" fill="${color}"/>`).join('')}
        <path fill="#cefcff" d="M32 36l9-4v12l-9 4zm14-6 9-4v12l-9 4Z"/>`);
}

export function skyTower(toy, sound) {
    let tower, saved;
    try {
        const text = localStorage.getItem(key);
        tower = new Tower(text ?? '[]');
        saved = text;
    } catch {
        tower = new Tower();
    }
    toy.innerHTML = `<button id="tower-site" aria-label="Drop a floor or drag to turn"><canvas></canvas></button>
        <div id="tower-stats">
            <span>▤ <output id="tower-height" aria-label="Floors"></output></span>
            <button id="tower-view" aria-label="See whole tower">${icon('<path stroke="currentColor" fill="none" stroke-width="6" d="M8 24V9h15m18 0h15v15M8 40v15h15m18 0h15V40M23 47V24h18v23Z"/>')}</button>
            <span>⭐ <output id="tower-stars" aria-label="Stars"></output></span>
        </div>
        <div id="tower-tools">
            ${Object.entries(rooms).map(([name,color])=>`<button data-room="${name}" aria-label="${name} brick">${brick(color)}</button>`).join('')}
            <button id="tower-drop" aria-label="Drop floor">${icon('<path fill="#26234a" d="M24 7h16v24h14L32 54 10 31h14Z"/>')}</button>
            <button id="tower-undo" aria-label="Remove top floor">↶</button>
        </div>
        <button id="tower-again" aria-label="Build again" hidden>↻</button>
        <small id="tower-warning" hidden>Not saved</small>`;
    const get = selector => toy.querySelector(selector);
    const site = get('#tower-site'), canvas = get('canvas'), ctx = canvas.getContext('2d');
    const drop = get('#tower-drop'), undo = get('#tower-undo'), view = get('#tower-view'), again = get('#tower-again');
    const options = [...toy.querySelectorAll('[data-room]')];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let room = 'home', angle = .57, full = tower.complete, time = 0, offset = 0, flash = 0;
    let drag, frame, last;

    function controls() {
        get('#tower-height').value = tower.floors.length+' / '+goal;
        get('#tower-stars').value = tower.stars;
        get('#tower-warning').hidden = saved !== undefined;
        get('#tower-tools').hidden = tower.complete;
        again.hidden = !tower.complete;
        site.ariaLabel = tower.complete ? 'Turn your skyscraper' : 'Drop a floor or drag to turn';
        view.ariaPressed = String(full);
        view.ariaLabel = full ? 'See the roof' : 'See whole tower';
        for (const b of options) b.ariaPressed = String(b.dataset.room === room);
        drop.disabled = !!tower.falling;
        undo.disabled = !!tower.falling || !tower.floors.length;
    }
    function save() {
        try {
            if (localStorage.getItem(key) !== saved) throw Error('Another tower is on this disk');
            const text = JSON.stringify(tower.floors);
            localStorage.setItem(key, text);
            saved = text;
        } catch {
            // Leave unreadable saves and edits from another tab intact.
            saved = undefined;
        }
        controls();
    }
    function land() {
        flash = 1;
        sound(tower.complete || !tower.floors.at(-1).offset ? 'bell' : 'snap');
        if (tower.complete) full = true;
        controls();
    }
    function place() {
        if (!tower.drop(room, offset)) return;
        save();
        if (reduced.matches) {
            tower.advance(1);
            land();
        } else sound('pop');
    }
    drop.onclick = place;
    undo.onclick = () => {
        if (!tower.undo()) return;
        flash = 0;
        sound('pop');
        save();
    };
    again.onclick = () => {
        if (!tower.again()) return;
        full = false;
        flash = 0;
        sound('snap');
        save();
        site.focus({preventScroll:true});
    };
    view.onclick = () => {
        full = !full;
        controls();
    };
    for (const b of options) b.onclick = () => {
        room = b.dataset.room;
        sound('snap');
        controls();
    };
    site.onpointerdown = e => {
        if (!e.isPrimary || e.button !== 0) return;
        site.setPointerCapture(e.pointerId);
        drag = {id:e.pointerId, x:e.clientX, y:e.clientY, angle, moved:false};
    };
    site.onpointermove = e => {
        if (drag?.id !== e.pointerId) return;
        const dx = e.clientX - drag.x;
        if (Math.hypot(dx, e.clientY - drag.y) >= 9) drag.moved = true;
        if (drag.moved) angle = drag.angle + dx * 5 / site.clientWidth;
    };
    site.onpointerup = e => {
        if (drag?.id !== e.pointerId) return;
        site.onpointermove(e);
        if (!drag.moved) place();
        drag = null;
    };
    site.onpointercancel = site.onlostpointercapture = e => {
        if (drag?.id === e.pointerId) drag = null;
    };
    site.onclick = e => { if (!e.detail) place(); };
    site.onkeydown = e => {
        if (e.repeat) return e.preventDefault();
        if (e.key === 'ArrowLeft') angle -= Math.PI / 8;
        if (e.key === 'ArrowRight') angle += Math.PI / 8;
    };
    function animate(now) {
        const dt = Math.min(.1, (now - (last ?? now)) / 1000);
        last = now;
        if (!reduced.matches) time += dt;
        flash = Math.max(0, flash - dt * 1.45);
        if (tower.falling) {
            tower.advance(dt);
            if (!tower.falling) land();
        }
        offset = reduced.matches ? 0 : .46 * Math.sin(time * 1.68);
        drawTower(ctx, {tower, goal, room, angle, full, time, offset, flash, reduced:reduced.matches});
        frame = requestAnimationFrame(animate);
    }
    controls();
    site.focus({preventScroll:true});
    frame = requestAnimationFrame(animate);
    return () => {
        cancelAnimationFrame(frame);
        toy.replaceChildren();
    };
}
