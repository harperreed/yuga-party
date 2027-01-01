// ABOUTME: Simulate wobbling bubbles, swipe chains and sea-space critters in Bubble Bay.
// ABOUTME: Keep physics, giant bubble splitting and discovery saves independent of rendering.

export const height = 560;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const tau = Math.PI * 2;
const maxBubbles = 36;

export const critters = [
    {id: 'octopus', name: 'Astro-Octopus', color: '#a86bff', accent: '#7df9ff', depth: .42, sound: 'mallet', speed: 34},
    {id: 'fish', name: 'Rocket-Fish', color: '#ff5a4f', accent: '#ffd84d', depth: .34, sound: 'whistle', speed: 62},
    {id: 'jelly', name: 'Disco-Jelly', color: '#45f0ff', accent: '#ff79c6', depth: .27, sound: 'harp', speed: 24},
    {id: 'crab', name: 'Helmet-Crab', color: '#ff8438', accent: '#ffe875', depth: .89, sound: 'snap', speed: 38},
    {id: 'seahorse', name: 'Star-Seahorse', color: '#ffc83d', accent: '#fff5a8', depth: .52, sound: 'bell', speed: 26},
    {id: 'turtle', name: 'Sub-Turtle', color: '#48d177', accent: '#ffd84a', depth: .61, sound: 'horn', speed: 40},
    {id: 'narwhal', name: 'Narwhal-Comet', color: '#78c8ff', accent: '#ff94d8', depth: .23, sound: 'accordion', speed: 54},
    {id: 'ray', name: 'Tea-Ray', color: '#8e6eff', accent: '#fff4d2', depth: .68, sound: 'bell', speed: 46}
];

const critterById = new Map(critters.map(c => [c.id, c]));

export function validBay(save) {
    if (!save || !Array.isArray(save.found)) return false;
    return save.found.length <= critters.length &&
        new Set(save.found).size === save.found.length &&
        save.found.every(id => critterById.has(id));
}

function segmentDistance(px, py, x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0;
    const lenSq = dx * dx + dy * dy;
    if (!lenSq) return Math.hypot(px - x0, py - y0);
    const t = clamp(((px - x0) * dx + (py - y0) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
}

export class Bay {
    constructor(save, width = 480) {
        this.width = clamp(width, 310, 1200);
        this.height = height;
        this.time = 0;
        this.found = validBay(save) ? save.found.slice() : [];
        this.bubbles = [];
        this.bursts = [];
        this.trails = [];
        this.swimmers = [];
        this.blows = 0;
        this.chain = 0;
        this.lastPop = -10;
        this.charging = null;
        this.celebrate = 0;
        this.whaleBounce = 0;
        this.nextId = 1;
        for (const [i, id] of this.found.entries()) {
            const spec = critterById.get(id);
            this.swimmers.push(this.makeSwimmer(spec,
                this.width * (.18 + ((i * .31) % .64)),
                height * spec.depth,
                i % 2 ? 1 : -1));
        }
        this.seedStarters();
    }

    spout() {
        return {x: this.width * .5, y: height * .72};
    }

    save() {
        return {found: this.found.slice()};
    }

    reset() {
        this.found = [];
        this.swimmers = [];
        this.bubbles = [];
        this.bursts = [];
        this.trails = [];
        this.charging = null;
        this.blows = 0;
        this.chain = 0;
        this.celebrate = 0;
        this.whaleBounce = 0;
        this.seedStarters();
    }

    seedStarters() {
        const spots = [.28, .5, .72];
        spots.forEach((f, i) => {
            this.bubbles.push(this.makeBubble({
                x: this.width * f,
                y: height * (.52 - i * .07),
                vx: (i - 1) * 10,
                vy: -24 - i * 4,
                r: 25 + (i % 2) * 7,
                hue: (185 + i * 75) % 360,
                kind: 'normal'
            }));
        });
    }

    makeBubble({x, y, vx, vy, r, hue, kind = 'normal', critter = null}) {
        return {
            id: this.nextId++,
            x, y, vx, vy, r, hue, kind, critter,
            age: 0,
            phase: Math.random() * tau,
            wobble: kind === 'giant' ? 1.5 : 1
        };
    }

    makeSwimmer(spec, x, y, dir = 1) {
        return {
            id: spec.id,
            spec,
            x: clamp(x, 42, this.width - 42),
            y: clamp(y, 92, height * .90),
            homeY: height * spec.depth,
            dir,
            speed: spec.speed,
            phase: Math.random() * tau,
            trick: 0,
            targetX: null
        };
    }

    resize(width) {
        const next = clamp(width, 310, 1200);
        const ratio = next / this.width;
        for (const b of this.bubbles) b.x = clamp(b.x * ratio, b.r + 6, next - b.r - 6);
        for (const s of this.swimmers) s.x = clamp(s.x * ratio, 42, next - 42);
        for (const p of this.bursts) p.x *= ratio;
        for (const t of this.trails) t.x *= ratio;
        if (this.charging) this.charging.x = next * .5;
        this.width = next;
    }

    nextUndiscovered() {
        const active = new Set(this.bubbles.filter(b => b.critter).map(b => b.critter));
        return critters.find(c => !this.found.includes(c.id) && !active.has(c.id)) || null;
    }

    trimBubbles() {
        while (this.bubbles.length > maxBubbles) {
            let idx = this.bubbles.findIndex(b => b.kind === 'normal' || b.kind === 'mini');
            if (idx < 0) idx = this.bubbles.findIndex(b => b.kind !== 'surprise');
            if (idx < 0) break;
            this.bubbles.splice(idx, 1);
        }
    }

    blow(count = 5) {
        this.blows++;
        this.whaleBounce = 1;
        const {x, y} = this.spout();
        const spawned = [];
        const missing = this.nextUndiscovered();
        const giveSurprise = Boolean(missing) && (this.blows === 1 || this.blows % 2 === 1);
        const giveRainbow = !giveSurprise && (this.blows % 3 === 0 || Math.random() < .18);
        for (let i = 0; i < count; i++) {
            const spread = count === 1 ? 0 : (i / (count - 1) - .5);
            const isSurprise = giveSurprise && i === Math.floor(count / 2);
            const isRainbow = !isSurprise && giveRainbow && i === Math.floor(count / 2);
            const kind = isSurprise ? 'surprise' : isRainbow ? 'rainbow' : 'normal';
            const r = isSurprise ? 36 : isRainbow ? 31 : 22 + Math.random() * 14;
            const bubble = this.makeBubble({
                x: x + spread * Math.min(this.width * .38, 120) + (Math.random() - .5) * 18,
                y: y - Math.random() * 14,
                vx: spread * 95 + (Math.random() - .5) * 28,
                vy: -(52 + Math.random() * 34),
                r,
                hue: isSurprise ? 46 : (175 + Math.random() * 210) % 360,
                kind,
                critter: isSurprise ? missing.id : null
            });
            this.bubbles.push(bubble);
            spawned.push(bubble);
        }
        this.trimBubbles();
        return spawned;
    }

    startCharge() {
        const {x, y} = this.spout();
        this.charging = {x, y: y - 10, r: 22, age: 0, hue: (185 + Math.random() * 180) % 360};
    }

    releaseCharge() {
        const charge = this.charging;
        this.charging = null;
        if (!charge || charge.age < .22) {
            return {giant: false, bubbles: this.blow()};
        }
        this.blows++;
        this.whaleBounce = 1;
        const giant = this.makeBubble({
            x: charge.x,
            y: charge.y,
            vx: (Math.random() - .5) * 22,
            vy: -42,
            r: charge.r,
            hue: charge.hue,
            kind: 'giant'
        });
        this.bubbles.push(giant);
        this.trimBubbles();
        return {giant: true, bubbles: [giant]};
    }

    addBurst(x, y, r, hue, kind = 'normal') {
        const count = kind === 'giant' ? 14 : kind === 'surprise' || kind === 'rainbow' ? 12 : 7;
        const drops = Array.from({length: count}, (_, i) => {
            const a = (tau * i) / count + (Math.random() - .5) * .35;
            const speed = (kind === 'giant' ? 95 : 68) + Math.random() * 58;
            return {
                x, y,
                vx: Math.cos(a) * speed,
                vy: Math.sin(a) * speed - 14,
                size: (kind === 'giant' ? 5.5 : 4) + Math.random() * 2.5,
                hue: kind === 'rainbow' ? (i * 45) % 360 : hue,
                star: (kind === 'surprise' || kind === 'rainbow') && i % 2 === 0
            };
        });
        this.bursts.push({x, y, r, hue, kind, age: 0, maxAge: kind === 'giant' ? .62 : .48, drops});
    }

    popBubble(bubble, summary) {
        const index = this.bubbles.indexOf(bubble);
        if (index < 0) return;
        this.bubbles.splice(index, 1);
        if (this.time - this.lastPop <= .95) this.chain = Math.min(7, this.chain + 1);
        else this.chain = 0;
        this.lastPop = this.time;

        summary.popped++;
        summary.chain = this.chain;
        this.addBurst(bubble.x, bubble.y, bubble.r, bubble.hue, bubble.kind);

        // Nearby swimmers do a happy little wiggle when a bubble pops close to them.
        for (const s of this.swimmers) {
            if (Math.hypot(s.x - bubble.x, s.y - bubble.y) < 125) {
                s.trick = Math.max(s.trick, .75);
            }
        }

        if (bubble.kind === 'giant') {
            summary.giant = true;
            summary.sounds.push('pop' + this.chain);
            const minis = 6;
            for (let i = 0; i < minis; i++) {
                const a = (tau * i) / minis + .25;
                this.bubbles.push(this.makeBubble({
                    x: bubble.x + Math.cos(a) * bubble.r * .45,
                    y: bubble.y + Math.sin(a) * bubble.r * .45,
                    vx: Math.cos(a) * 115,
                    vy: Math.sin(a) * 85 - 38,
                    r: 16 + (i % 2) * 4,
                    hue: (bubble.hue + i * 52) % 360,
                    kind: 'mini'
                }));
            }
            this.trimBubbles();
        } else if (bubble.kind === 'rainbow') {
            summary.rainbow = true;
            summary.sounds.push('harp');
            const nearby = this.bubbles
                .filter(other => Math.hypot(other.x - bubble.x, other.y - bubble.y) < 145)
                .slice(0, 4);
            for (const other of nearby) this.popBubble(other, summary);
        } else if (bubble.kind === 'surprise' && bubble.critter) {
            const spec = critterById.get(bubble.critter);
            if (spec) {
                const isNew = !this.found.includes(spec.id);
                if (isNew) {
                    this.found.push(spec.id);
                    const swimmer = this.makeSwimmer(spec, bubble.x, bubble.y, bubble.x < this.width * .5 ? 1 : -1);
                    swimmer.trick = 1.5;
                    this.swimmers.push(swimmer);
                } else {
                    const existing = this.swimmers.find(s => s.id === spec.id);
                    if (existing) existing.trick = 1.5;
                }
                summary.freed.push(spec);
                if (isNew && this.found.length === critters.length) {
                    summary.allFound = true;
                    this.celebrate = 2.6;
                    this.whaleBounce = 1.3;
                    summary.sounds.push('launch');
                    this.launchFountain();
                } else {
                    summary.sounds.push('bell');
                }
            }
        } else {
            summary.sounds.push('pop' + this.chain);
        }
    }

    launchFountain() {
        const {x, y} = this.spout();
        for (let i = 0; i < 10; i++) {
            const spread = i / 9 - .5;
            this.bubbles.push(this.makeBubble({
                x: x + spread * 40,
                y: y - 10,
                vx: spread * 170,
                vy: -(95 + Math.random() * 55),
                r: 20 + (i % 3) * 6,
                hue: (i * 36) % 360,
                kind: i % 3 === 0 ? 'rainbow' : 'normal'
            }));
        }
        this.trimBubbles();
    }

    emptySummary() {
        return {popped: 0, chain: this.chain, freed: [], allFound: false, rainbow: false, giant: false, sounds: []};
    }

    popAt(x, y, pad = 12) {
        return this.swipe(x, y, x, y, pad);
    }

    swipe(x0, y0, x1, y1, pad = 12) {
        this.trails.push({x: x1, y: y1, age: 0});
        if (this.trails.length > 22) this.trails.shift();
        const summary = this.emptySummary();
        const hits = this.bubbles.filter(b => segmentDistance(b.x, b.y, x0, y0, x1, y1) <= b.r + pad);
        for (const b of hits) this.popBubble(b, summary);
        return summary;
    }

    popNearest(x = this.width * .5, y = height * .45) {
        if (!this.bubbles.length) return this.emptySummary();
        let best = this.bubbles[0], bestDist = Infinity;
        for (const b of this.bubbles) {
            const d = Math.hypot(b.x - x, b.y - y);
            if (d < bestDist) { best = b; bestDist = d; }
        }
        const summary = this.emptySummary();
        this.popBubble(best, summary);
        return summary;
    }

    pokeCritter(x, y) {
        const hit = this.swimmers.find(s => Math.hypot(s.x - x, s.y - y) <= 42);
        if (!hit) return null;
        this.cheerSwimmer(hit);
        return hit.spec;
    }

    callCritter(id) {
        const hit = this.swimmers.find(s => s.id === id);
        if (!hit) return null;
        hit.targetX = this.width * (.35 + Math.random() * .3);
        this.cheerSwimmer(hit);
        return hit.spec;
    }

    cheerSwimmer(swimmer) {
        swimmer.trick = 1.45;
        for (let i = 0; i < 3; i++) {
            this.bubbles.push(this.makeBubble({
                x: swimmer.x + (i - 1) * 14,
                y: swimmer.y - 16,
                vx: (i - 1) * 26,
                vy: -44 - i * 10,
                r: 12 + i * 2,
                hue: (320 + i * 30) % 360,
                kind: 'mini'
            }));
        }
        this.trimBubbles();
    }

    advance(dt) {
        const step = clamp(dt, 0, .05);
        this.time += step;
        this.whaleBounce = Math.max(0, this.whaleBounce - step * 2.8);
        this.celebrate = Math.max(0, this.celebrate - step);

        if (this.charging) {
            this.charging.age += step;
            this.charging.r = Math.min(68, 22 + this.charging.age * 36);
            this.charging.x = this.width * .5;
            this.charging.y = height * .72 - 10 - (this.charging.r - 22) * .72;
        }

        // Update bubbles: gentle rise, sway, wall bounce, and soft mutual repulsion.
        for (let i = this.bubbles.length - 1; i >= 0; i--) {
            const b = this.bubbles[i];
            b.age += step;
            const targetVy = b.kind === 'giant' ? -24 : b.kind === 'surprise' ? -22 : b.kind === 'mini' ? -36 : -30;
            b.vy += (targetVy - b.vy) * Math.min(1, step * 1.8);
            const sway = Math.sin(this.time * 1.9 + b.phase) * (b.kind === 'giant' ? 14 : 22);
            b.vx += (sway - b.vx) * Math.min(1, step * 1.6);
            b.x += b.vx * step;
            b.y += b.vy * step;
            if (b.x < b.r + 8) { b.x = b.r + 8; b.vx = Math.abs(b.vx) * .6; }
            if (b.x > this.width - b.r - 8) { b.x = this.width - b.r - 8; b.vx = -Math.abs(b.vx) * .6; }
            if (b.y < -b.r * .45) {
                this.addBurst(b.x, 12, b.r * .65, b.hue, 'normal');
                this.bubbles.splice(i, 1);
            }
        }

        for (let i = 0; i < this.bubbles.length; i++) {
            const a = this.bubbles[i];
            for (let j = i + 1; j < this.bubbles.length; j++) {
                const b = this.bubbles[j];
                const dx = b.x - a.x, dy = b.y - a.y;
                const minDist = a.r + b.r + 2;
                const dist = Math.hypot(dx, dy);
                if (dist > 0 && dist < minDist) {
                    const push = (minDist - dist) * .25;
                    const nx = dx / dist, ny = dy / dist;
                    a.x -= nx * push; a.y -= ny * push;
                    b.x += nx * push; b.y += ny * push;
                }
            }
        }

        // Update swimmers: cruise gently across their depth band, loop/wave on tricks.
        for (const s of this.swimmers) {
            s.trick = Math.max(0, s.trick - step);
            const boost = s.trick > 0 ? 1.85 : 1;
            if (s.targetX !== null) {
                const dx = s.targetX - s.x;
                if (Math.abs(dx) < 16) s.targetX = null;
                else s.dir = Math.sign(dx);
            }
            s.x += s.dir * s.speed * boost * step;
            if (s.x < 44) { s.x = 44; s.dir = 1; }
            if (s.x > this.width - 44) { s.x = this.width - 44; s.dir = -1; }
            if (s.id === 'crab') {
                s.y = height * .89 - (s.trick > 0 ? Math.abs(Math.sin(s.trick * 9)) * 18 : 0);
            } else {
                const bob = Math.sin(this.time * 2.1 + s.phase) * 12;
                const loop = s.trick > 0 ? -Math.sin(s.trick * Math.PI) * 20 : 0;
                s.y += (s.homeY + bob + loop - s.y) * Math.min(1, step * 3.5);
            }
        }

        // Update pop bursts and swipe trails.
        for (let i = this.bursts.length - 1; i >= 0; i--) {
            const burst = this.bursts[i];
            burst.age += step;
            for (const d of burst.drops) {
                d.x += d.vx * step;
                d.y += d.vy * step;
                d.vy += 120 * step;
            }
            if (burst.age >= burst.maxAge) this.bursts.splice(i, 1);
        }

        for (let i = this.trails.length - 1; i >= 0; i--) {
            this.trails[i].age += step;
            if (this.trails[i].age >= .32) this.trails.splice(i, 1);
        }
    }
}
