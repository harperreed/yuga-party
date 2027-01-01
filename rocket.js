// ABOUTME: Simulate Rocket Lab's gantry liftoff, sky-to-space hazards, part powers and landings.
// ABOUTME: Keep earned boosts, slalom obstacles, combos, fireworks and passport saves DOM-free.

export const height = 560;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const tau = Math.PI * 2;

export const worlds = [
    {id: 'moon', name: 'Moon', sky: '#0c1640', surface: '#ddd9ce', accent: '#b0aba0', color: '#f1eee4', difficulty: 1.0},
    {id: 'mars', name: 'Mars', sky: '#24112e', surface: '#e66942', accent: '#b53f24', color: '#ff7d52', difficulty: 1.15},
    {id: 'saturn', name: 'Saturn', sky: '#141242', surface: '#f2c872', accent: '#d69745', color: '#ffdf85', difficulty: 1.3},
    {id: 'donut', name: 'Donut Station', sky: '#1a0f45', surface: '#ff8cc6', accent: '#ffe169', color: '#ff9ad0', difficulty: 1.45}
];

export const perks = {
    nose: [
        {id: 'turbo', label: 'Turbo cone', icon: '⚡', color: '#ff5d47'},
        {id: 'magnet', label: 'Star magnet', icon: '🧲', color: '#ffd447'},
        {id: 'shield', label: 'Bubble shield', icon: '🛡️', color: '#54e8d2'}
    ],
    cabin: [
        {id: 'yuga', label: 'Yuga', icon: '🍭', color: '#ff7676', sound: 'harp'},
        {id: 'lulu', label: 'Lulu', icon: '🐾', color: '#ffab40', sound: 'mallet'},
        {id: 'alien', label: 'Alien', icon: '🎵', color: '#5ee8a2', sound: 'whistle'}
    ],
    engine: [
        {id: 'single', label: 'Classic thruster', icon: '🔥', color: '#ffb732', nozzles: [0]},
        {id: 'twin', label: 'Twin boosters', icon: '🔥🔥', color: '#ff7a29', nozzles: [-10, 10]},
        {id: 'triple', label: 'Rainbow plasma', icon: '🌈', color: '#b47aff', nozzles: [-13, 0, 13]}
    ]
};

const worldIds = new Set(worlds.map(w => w.id));

export function validPassport(save) {
    if (!save || !Array.isArray(save.visited)) return false;
    if (save.world !== undefined && (!Number.isInteger(save.world) || save.world < 0 || save.world >= worlds.length)) {
        return false;
    }
    return save.visited.length <= worlds.length &&
        new Set(save.visited).size === save.visited.length &&
        save.visited.every(id => worldIds.has(id));
}

export class RocketFlight {
    constructor({nose = 0, cabin = 0, engine = 0, world = 0, width = 480, skipCountdown = false} = {}) {
        this.width = clamp(width, 310, 1200);
        this.height = height;
        this.nose = nose % 3;
        this.cabin = cabin % 3;
        this.engine = engine % 3;
        this.worldIndex = ((world % worlds.length) + worlds.length) % worlds.length;
        this.world = worlds[this.worldIndex];
        this.difficulty = this.world.difficulty;
        this.mode = skipCountdown ? 'flying' : 'countdown';
        this.countdown = skipCountdown ? 0 : 1.75;
        this.time = 0;
        this.altitude = 0;
        this.x = this.targetX = this.width * .5;
        this.y = this.targetY = skipCountdown ? height * .64 : height * .73;
        this.vx = 0;
        this.tilt = 0;
        this.boost = 0;
        this.boostCost = this.nose === 0 ? 2 : 3;
        this.boostCharge = this.boostCost;
        this.shieldCooldown = 0;
        this.fever = 0;
        this.boing = 0;
        this.stall = 0;
        this.shake = 0;
        this.hop = 0;
        this.cheer = 0;
        this.hits = 0;
        this.landingProgress = 0;
        this.collected = 0;
        this.chain = 0;
        this.streak = 0;
        this.lastStar = -10;
        this.fireworkPitch = 0;
        this.nextId = 1;
        this.stars = [];
        this.rings = [];
        this.rocks = [];
        this.sights = [];
        this.clouds = [];
        this.trail = [];
        this.shockwaves = [];
        this.ripples = [];
        this.particles = [];
        this.confetti = [];
        this.fireworks = [];
        this.seenSights = new Set();
        this.spawnTimer = .45;
        this.ringTimer = 1.8;
        this.rockTimer = 1.45 / this.difficulty;
        this.cometTimer = 2.2;
        this.seedSky();
    }

    get shieldReady() {
        return this.nose === 2 && this.shieldCooldown <= 0;
    }

    get boostReady() {
        return this.boostCharge >= this.boostCost;
    }

    get rating() {
        if (this.hits <= 1 && this.collected >= 12) return 3;
        if (this.hits <= 3 && this.collected >= 6) return 2;
        return 1;
    }

    seedSky() {
        for (let i = 0; i < 8; i++) {
            this.clouds.push({
                x: this.width * ((i * .27 + .07) % .88 + .06),
                y: height * (.08 + i * .11),
                size: 32 + (i % 3) * 18,
                speed: 16 + (i % 3) * 11,
                layer: i % 2
            });
        }
        // Welcoming starter star arc + a cheerful hot-air balloon in the sunny sky!
        for (let i = 0; i < 3; i++) {
            this.stars.push({
                id: this.nextId++,
                x: this.width * (.26 + i * .24),
                y: height * (.16 + (i % 2) * .11),
                r: 18,
                phase: i * 1.3
            });
        }
        this.sights.push({
            id: this.nextId++,
            kind: 'balloon',
            x: this.width * .22,
            y: height * .28,
            vx: 16,
            vy: 36,
            r: 32,
            color: '#ff6384',
            accent: '#ffe052',
            cheered: false,
            spin: 0
        });
    }

    resize(width) {
        const next = clamp(width, 310, 1200);
        const ratio = next / this.width;
        this.x = clamp(this.x * ratio, 42, next - 42);
        this.targetX = clamp(this.targetX * ratio, 42, next - 42);
        for (const list of [this.stars, this.rings, this.rocks, this.sights, this.clouds, this.trail, this.shockwaves, this.ripples, this.particles, this.confetti, this.fireworks]) {
            for (const item of list) item.x *= ratio;
        }
        this.width = next;
    }

    steer(x, y, ripple = false) {
        if (this.mode !== 'flying') return;
        this.targetX = clamp(x, 42, this.width - 42);
        this.targetY = clamp(y, 120, height * .82);
        if (ripple) {
            this.ripples.push({x: this.targetX, y: this.targetY, age: 0, maxAge: .45});
            if (this.ripples.length > 6) this.ripples.shift();
        }
    }

    applyBoost(free = false) {
        if (this.mode !== 'flying') return false;
        if (!free) {
            if (!this.boostReady) return false;
            this.boostCharge = 0;
        }
        const duration = this.nose === 0 ? 1.55 : this.engine === 1 ? 1.4 : 1.15;
        this.boost = Math.max(this.boost, duration);
        this.stall = 0;
        this.shake = Math.max(this.shake, .34);
        this.cheer = 1;
        this.shockwaves.push({x: this.x, y: this.y, age: 0, maxAge: .48, color: perks.cabin[this.cabin].color});
        this.burst(this.x, this.y + 44, 12, this.engine === 2 ? 'rainbow' : 'flame');
        // Pilot boost wave grabs nearby stars!
        for (let i = this.stars.length - 1; i >= 0; i--) {
            const s = this.stars[i];
            if (Math.hypot(s.x - this.x, s.y - this.y) < 115) {
                this.stars.splice(i, 1);
                this.collected++;
                this.altitude = Math.min(100, this.altitude + 1.4);
                this.burst(s.x, s.y, 7, 'pilot');
            }
        }
        return true;
    }

    triggerBoost() {
        return this.applyBoost(false);
    }

    launchFirework(x = this.width * (.2 + Math.random() * .6), y = height * (.16 + Math.random() * .34)) {
        if (this.mode !== 'landed') return null;
        const palette = ['#ffe04f', '#ff6b9a', '#63f2c4', '#70cbff', '#c285ff', '#ff9b42'];
        const color = palette[this.fireworkPitch % palette.length];
        const soundName = 'pop' + (this.fireworkPitch % 8);
        this.fireworkPitch = (this.fireworkPitch + 1) % 8;
        this.hop = 1;
        const sparks = Array.from({length: 14}, (_, i) => {
            const a = (tau * i) / 14 + (Math.random() - .5) * .25;
            const speed = 55 + Math.random() * 85;
            return {
                x, y,
                vx: Math.cos(a) * speed,
                vy: Math.sin(a) * speed - 18,
                color: i % 3 === 0 ? '#fff9c4' : color,
                size: 4 + Math.random() * 3.5
            };
        });
        this.fireworks.push({x, y, color, age: 0, maxAge: .95, sparks});
        if (this.fireworks.length > 10) this.fireworks.shift();
        return soundName;
    }

    burst(x, y, count, style) {
        const colors = style === 'rainbow'
            ? ['#ff6392', '#ffd447', '#5ee8a2', '#5cc8ff', '#c285ff']
            : style === 'flame'
                ? ['#fff6a8', '#ffcf3d', '#ff6b2b']
                : style === 'shield'
                    ? ['#9bfaff', '#54e8d2', '#fff7b0']
                    : style === 'zap'
                        ? ['#ffe966', '#b894ff', '#fff']
                        : ['#fff49c', '#ffd447', '#ff94c2', '#82f5ff'];
        for (let i = 0; i < count; i++) {
            const a = (tau * i) / count + (Math.random() - .5) * .4;
            const speed = 55 + Math.random() * 95;
            this.particles.push({
                x, y,
                vx: Math.cos(a) * speed,
                vy: Math.sin(a) * speed + (style === 'flame' ? 95 : 0),
                size: (style === 'smoke' ? 10 : 4) + Math.random() * (style === 'smoke' ? 8 : 4),
                color: colors[i % colors.length],
                age: 0,
                maxAge: .45 + Math.random() * .28,
                shape: style === 'smoke' ? 'smoke' : style === 'pilot' ? perks.cabin[this.cabin].id : style === 'shield' ? 'ring' : 'star'
            });
        }
        if (this.particles.length > 110) this.particles.splice(0, this.particles.length - 110);
    }

    spawnStarShower(x, y, count = 3) {
        for (let i = 0; i < count; i++) {
            const spread = count === 1 ? 0 : (i / (count - 1) - .5);
            this.stars.push({
                id: this.nextId++,
                x: clamp(x + spread * 95, 38, this.width - 38),
                y: y + Math.abs(spread) * 26,
                r: 18,
                phase: this.time + i * .9
            });
        }
    }

    spawnConfetti() {
        const palette = ['#ffe04f', '#ff6b9a', '#63f2c4', '#70cbff', '#c285ff'];
        for (let i = 0; i < 40; i++) {
            this.confetti.push({
                x: this.width * (.08 + Math.random() * .84),
                y: -10 - Math.random() * 140,
                vx: (Math.random() - .5) * 65,
                vy: 55 + Math.random() * 70,
                size: 5 + (i % 4) * 2,
                color: palette[i % palette.length],
                spin: Math.random() * tau
            });
        }
    }

    spawnStarArc() {
        const cx = this.width * (.16 + Math.random() * .68);
        const curve = (Math.random() < .5 ? -1 : 1) * (42 + Math.random() * 44);
        for (let i = 0; i < 3; i++) {
            this.stars.push({
                id: this.nextId++,
                x: clamp(cx + (i - 1) * curve, 38, this.width - 38),
                y: -24 - i * 48,
                r: 18,
                phase: this.time + i * .7
            });
        }
    }

    spawnHazard() {
        if (this.altitude >= 94) return;
        // Layer 1 (Sunny Sky): Grumpy drifting thunderclouds!
        if (this.altitude < 36) {
            const fromLeft = Math.random() < .5;
            this.rocks.push({
                id: this.nextId++,
                kind: 'storm',
                x: this.width * (.16 + Math.random() * .68),
                y: -44,
                r: 32,
                vx: (fromLeft ? 1 : -1) * (24 + Math.random() * 26) * this.difficulty,
                vyMult: .74,
                spin: 0,
                bounced: false
            });
            return;
        }
        // Layer 2 (Sunset Stratosphere): Faster diagonal fire meteors!
        if (this.altitude < 68) {
            const fromLeft = Math.random() < .5;
            this.rocks.push({
                id: this.nextId++,
                kind: 'meteor',
                x: fromLeft ? this.width * (.1 + Math.random() * .35) : this.width * (.55 + Math.random() * .35),
                y: -42,
                r: 23,
                vx: (fromLeft ? 1 : -1) * (72 + Math.random() * 42) * this.difficulty,
                vyMult: 1.22,
                spin: 0,
                bounced: false
            });
            return;
        }
        // Layer 3 (Deep Space): Slalom space-rock pairs on higher worlds or tougher stretches!
        const gap = Math.max(128, this.width * .34);
        const firstX = this.width * (.15 + Math.random() * .7);
        this.rocks.push({
            id: this.nextId++,
            kind: 'rock',
            x: firstX,
            y: -40,
            r: 25 + Math.random() * 7,
            vx: (Math.random() - .5) * 44 * this.difficulty,
            vyMult: .95,
            spin: Math.random() * tau,
            bounced: false
        });
        if (this.width >= 380 && (this.difficulty >= 1.15 || Math.random() < .55)) {
            const secondX = firstX < this.width * .5
                ? Math.min(this.width - 42, firstX + gap + Math.random() * 70)
                : Math.max(42, firstX - gap - Math.random() * 70);
            this.rocks.push({
                id: this.nextId++,
                kind: 'rock',
                x: secondX,
                y: -96,
                r: 24 + Math.random() * 7,
                vx: (Math.random() - .5) * 38 * this.difficulty,
                vyMult: .95,
                spin: Math.random() * tau,
                bounced: false
            });
        }
    }

    maybeSpawnSights() {
        if (this.altitude > 16 && !this.seenSights.has('balloon2')) {
            this.seenSights.add('balloon2');
            this.sights.push({
                id: this.nextId++, kind: 'balloon',
                x: this.width * .78, y: -44, vx: -18, vy: 42, r: 32,
                color: '#5cc8ff', accent: '#fff49c', cheered: false, spin: 0
            });
        }
        if (this.altitude > 38 && !this.seenSights.has('cow')) {
            this.seenSights.add('cow');
            this.sights.push({
                id: this.nextId++, kind: 'cow',
                x: -46, y: height * .34, vx: 68, vy: 12, r: 36,
                cheered: false, spin: 0
            });
        }
        if (this.altitude > 68 && !this.seenSights.has('ufo')) {
            this.seenSights.add('ufo');
            this.sights.push({
                id: this.nextId++, kind: 'ufo',
                x: this.width + 50, y: height * .28, vx: -72, vy: 14, r: 38,
                cheered: false, spin: 0
            });
        }
    }

    advance(dt) {
        const step = clamp(dt, 0, .05);
        const summary = {sounds: [], landed: false, countdownStep: null, fever: false};
        this.time += step;
        this.boost = Math.max(0, this.boost - step);
        this.fever = Math.max(0, this.fever - step);
        this.shieldCooldown = Math.max(0, this.shieldCooldown - step);
        this.boing = Math.max(0, this.boing - step * 2.4);
        this.stall = Math.max(0, this.stall - step);
        this.shake = Math.max(0, this.shake - step * 1.8);
        this.hop = Math.max(0, this.hop - step * 2.2);
        this.cheer = Math.max(0, this.cheer - step * 1.4);

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.age += step;
            p.x += p.vx * step;
            p.y += p.vy * step;
            if (p.age >= p.maxAge) this.particles.splice(i, 1);
        }
        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            this.shockwaves[i].age += step;
            if (this.shockwaves[i].age >= this.shockwaves[i].maxAge) this.shockwaves.splice(i, 1);
        }
        for (let i = this.ripples.length - 1; i >= 0; i--) {
            this.ripples[i].age += step;
            if (this.ripples[i].age >= this.ripples[i].maxAge) this.ripples.splice(i, 1);
        }

        // Phase 1: 3-2-1 Gantry Liftoff Countdown
        if (this.mode === 'countdown') {
            const before = Math.ceil(this.countdown / .58);
            this.countdown = Math.max(0, this.countdown - step);
            const after = Math.ceil(this.countdown / .58);
            if (after !== before && after > 0) {
                summary.countdownStep = after;
                summary.sounds.push('beep');
            }
            if (Math.random() < step * 24) {
                this.particles.push({
                    x: this.x + (Math.random() - .5) * 44,
                    y: this.y + 56,
                    vx: (Math.random() - .5) * 120,
                    vy: 20 + Math.random() * 44,
                    size: 12 + Math.random() * 12,
                    color: '#f4f7ffdd',
                    age: 0,
                    maxAge: .72,
                    shape: 'smoke'
                });
            }
            if (this.countdown <= 0) {
                this.mode = 'flying';
                this.boost = .8;
                this.shake = .45;
                this.targetY = height * .64;
                summary.countdownStep = 0;
                summary.sounds.push('ignition');
                this.shockwaves.push({x: this.x, y: this.y + 42, age: 0, maxAge: .55, color: '#ffe566'});
                this.burst(this.x, this.y + 52, 16, 'flame');
            }
            return summary;
        }

        // Phase 3: Touchdown descent
        if (this.mode === 'landing') {
            this.landingProgress = Math.min(1, this.landingProgress + step / 1.25);
            this.x += (this.width * .5 - this.x) * Math.min(1, step * 4.5);
            this.y += (height * .66 - this.y) * Math.min(1, step * 4.5);
            this.tilt *= Math.max(0, 1 - step * 8);
            this.trail = [];
            if (this.landingProgress >= 1) {
                this.mode = 'landed';
                this.y = height * .66;
                this.tilt = 0;
                this.spawnConfetti();
                this.burst(this.x, this.y + 50, 14, 'smoke');
                this.launchFirework(this.width * .28, height * .28);
                this.launchFirework(this.width * .72, height * .24);
                summary.landed = true;
                summary.sounds.push('launch');
            }
            return summary;
        }

        // Phase 4: Interactive Planet Landing Party
        if (this.mode === 'landed') {
            for (const c of this.confetti) {
                c.x += c.vx * step;
                c.y += c.vy * step;
                c.spin += step * 4;
                if (c.y > height + 20) {
                    c.y = -14;
                    c.x = this.width * (.08 + Math.random() * .84);
                }
            }
            for (let i = this.fireworks.length - 1; i >= 0; i--) {
                const fw = this.fireworks[i];
                fw.age += step;
                for (const sp of fw.sparks) {
                    sp.x += sp.vx * step;
                    sp.y += sp.vy * step;
                    sp.vy += 115 * step;
                }
                if (fw.age >= fw.maxAge) this.fireworks.splice(i, 1);
            }
            return summary;
        }

        // Phase 2: Active Sky-to-Space Challenge!
        const noseSpeed = this.nose === 0 ? 1.2 : 1;
        const engineSpeed = 1 + this.engine * .08;
        const boostMult = this.boost > 0 ? 2.0 : this.fever > 0 ? 1.38 : 1;
        const stallMult = this.stall > 0 ? .25 : 1;
        // Modest passive climb rewards active star/ring catching & dodging hazards.
        const climbRate = 2.9 * noseSpeed * engineSpeed * boostMult * stallMult;
        this.altitude = Math.min(100, this.altitude + climbRate * step);

        const scrollSpeed = (165 + (this.difficulty - 1) * 45) * noseSpeed * engineSpeed * boostMult * (this.stall > 0 ? .65 : 1);

        // Snappy steering
        const follow = 1 - Math.exp(-step * 11.5);
        const prevX = this.x;
        this.x += (this.targetX - this.x) * follow;
        this.y += (this.targetY - this.y) * follow;
        this.vx = (this.x - prevX) / Math.max(step, .001);
        const targetTilt = clamp(this.vx * .0012, -.44, .44);
        this.tilt += (targetTilt - this.tilt) * Math.min(1, step * 12);

        // Ribbon exhaust trail
        for (let i = this.trail.length - 1; i >= 0; i--) {
            const pt = this.trail[i];
            pt.y += scrollSpeed * .72 * step;
            pt.age += step;
            if (pt.age >= .55) this.trail.splice(i, 1);
        }
        this.trail.push({
            x: this.x - Math.sin(this.tilt) * 54,
            y: this.y + Math.cos(this.tilt) * 54,
            age: 0,
            rainbow: this.engine === 2 || this.fever > 0
        });
        if (this.trail.length > 28) this.trail.shift();

        const nozzles = perks.engine[this.engine].nozzles;
        if (Math.random() < step * (this.boost > 0 ? 48 : 26)) {
            const offset = nozzles[Math.floor(Math.random() * nozzles.length)];
            const palette = (this.engine === 2 || this.fever > 0)
                ? ['#ff6392', '#ffe052', '#64f5d2', '#7cc7ff', '#c285ff']
                : ['#fff7b0', '#ffca38', '#ff6426'];
            this.particles.push({
                x: this.x + offset,
                y: this.y + 54,
                vx: (Math.random() - .5) * 24,
                vy: scrollSpeed * .7 + 60,
                size: (this.boost > 0 ? 7.5 : 5) + Math.random() * 3,
                color: palette[Math.floor(Math.random() * palette.length)],
                age: 0,
                maxAge: .28,
                shape: 'dot'
            });
        }

        for (const c of this.clouds) {
            const factor = c.layer ? .52 : .30;
            c.y += (scrollSpeed * factor + c.speed) * step;
            if (c.y > height + 60 && this.altitude < 42) {
                c.y = -55;
                c.x = this.width * (.08 + Math.random() * .84);
            }
        }

        // Spawn stars, narrower boost rings, sky/space hazards, comets and cameos!
        this.maybeSpawnSights();
        this.spawnTimer -= step * boostMult;
        if (this.spawnTimer <= 0 && this.altitude < 94) {
            this.spawnStarArc();
            this.spawnTimer = 1.18;
        }
        this.ringTimer -= step * boostMult;
        if (this.ringTimer <= 0 && this.altitude < 90) {
            this.rings.push({
                id: this.nextId++,
                x: this.width * (.18 + Math.random() * .64),
                y: -36,
                rx: 38,
                hit: false
            });
            this.ringTimer = 3.1;
        }
        this.rockTimer -= step;
        if (this.rockTimer <= 0 && this.altitude > 6 && this.altitude < 94) {
            this.spawnHazard();
            const baseGap = this.altitude < 36 ? 2.0 : this.altitude < 68 ? 1.65 : 1.55;
            this.rockTimer = baseGap / this.difficulty;
        }
        this.cometTimer -= step;
        if (this.cometTimer <= 0 && this.altitude > 32 && this.altitude < 92) {
            const fromLeft = Math.random() < .5;
            this.sights.push({
                id: this.nextId++, kind: 'comet',
                x: fromLeft ? -30 : this.width + 30,
                y: height * (.08 + Math.random() * .35),
                vx: (fromLeft ? 1 : -1) * (170 + Math.random() * 80),
                vy: 90 + Math.random() * 50,
                r: 14, cheered: true, spin: 0
            });
            this.cometTimer = 2.8 + Math.random() * 1.6;
        }

        for (let i = this.sights.length - 1; i >= 0; i--) {
            const s = this.sights[i];
            s.x += s.vx * step;
            s.y += (s.kind === 'balloon' ? scrollSpeed * .46 : s.vy) * step;
            if (s.cheered && s.kind !== 'comet') s.spin += step * 7;
            if (!s.cheered && Math.hypot(s.x - this.x, s.y - this.y) < s.r + 52) {
                s.cheered = true;
                this.cheer = 1;
                if (s.kind === 'balloon') {
                    this.spawnStarShower(s.x, s.y - 52, 2);
                    this.burst(s.x, s.y, 10, 'rainbow');
                    summary.sounds.push('pop5');
                } else if (s.kind === 'cow') {
                    this.spawnStarShower(s.x, s.y - 56, 3);
                    this.burst(s.x, s.y, 12, 'star');
                    summary.sounds.push('moo');
                } else if (s.kind === 'ufo') {
                    this.spawnStarShower(s.x, s.y - 56, 4);
                    this.burst(s.x, s.y, 14, 'rainbow');
                    summary.sounds.push('harp');
                }
            }
            if (s.y > height + 80 || s.x < -120 || s.x > this.width + 120) {
                this.sights.splice(i, 1);
            }
        }

        // Update stars (catching stars climbs altitude + charges Boost!)
        const magnetRange = this.nose === 1 ? 138 : this.fever > 0 ? 105 : 0;
        for (let i = this.stars.length - 1; i >= 0; i--) {
            const s = this.stars[i];
            s.y += scrollSpeed * step;
            const dx = this.x - s.x, dy = this.y - s.y;
            const dist = Math.hypot(dx, dy);
            if (magnetRange && dist < magnetRange && dist > 1) {
                const pull = (1 - dist / magnetRange) * 410 * step;
                s.x += (dx / dist) * pull;
                s.y += (dy / dist) * pull;
            }
            if (dist < 42) {
                this.stars.splice(i, 1);
                this.collected++;
                this.boostCharge = Math.min(this.boostCost, this.boostCharge + 1);
                this.altitude = Math.min(100, this.altitude + 1.65);
                if (this.time - this.lastStar <= 1.05) {
                    this.chain = Math.min(7, this.chain + 1);
                    this.streak++;
                } else {
                    this.chain = 0;
                    this.streak = 1;
                }
                this.lastStar = this.time;
                this.burst(s.x, s.y, 7, 'pilot');
                summary.sounds.push('pop' + this.chain);
                if (this.streak === 5 && this.fever <= 0) {
                    this.fever = 3.2;
                    this.streak = 0;
                    summary.fever = true;
                    summary.sounds.push('bell');
                    this.shockwaves.push({x: this.x, y: this.y, age: 0, maxAge: .6, color: '#ffe566'});
                }
                continue;
            }
            if (s.y > height + 36) this.stars.splice(i, 1);
        }

        // Update narrower rainbow boost rings (big altitude reward + free boost!)
        for (let i = this.rings.length - 1; i >= 0; i--) {
            const r = this.rings[i];
            r.y += scrollSpeed * .92 * step;
            if (!r.hit && Math.abs(r.x - this.x) < r.rx + 14 && Math.abs(r.y - this.y) < 30) {
                r.hit = true;
                this.altitude = Math.min(100, this.altitude + 5.5);
                this.boostCharge = this.boostCost;
                this.applyBoost(true);
                summary.sounds.push(perks.cabin[this.cabin].sound);
            }
            if (r.y > height + 50) this.rings.splice(i, 1);
        }

        // Update sky/space hazards (storm clouds, diagonal meteors, slalom rocks)
        for (let i = this.rocks.length - 1; i >= 0; i--) {
            const rock = this.rocks[i];
            rock.y += scrollSpeed * (rock.vyMult ?? .9) * step;
            rock.x += rock.vx * step;
            rock.spin += step * (rock.bounced ? 7 : 1.5);
            if (rock.kind === 'storm' && ((rock.x < 36 && rock.vx < 0) || (rock.x > this.width - 36 && rock.vx > 0))) {
                rock.vx = -rock.vx;
            }
            const dist = Math.hypot(rock.x - this.x, rock.y - this.y);
            if (!rock.bounced && dist < rock.r + 31) {
                rock.bounced = true;
                if (this.shieldReady) {
                    // Striped Teal Shield blasts one hazard into 2 bonus stars, then recharges!
                    this.rocks.splice(i, 1);
                    this.shieldCooldown = 4.0;
                    this.collected += 2;
                    this.boostCharge = Math.min(this.boostCost, this.boostCharge + 1);
                    this.burst(rock.x, rock.y, 12, 'shield');
                    summary.sounds.push('bell');
                    continue;
                } else {
                    // Real setback: altitude knockback, broken boost/streak, brief stall & spinout!
                    this.hits++;
                    this.boing = 1;
                    this.stall = .75;
                    this.boost = 0;
                    this.fever = 0;
                    this.streak = 0;
                    this.shake = .48;
                    this.altitude = Math.max(0, this.altitude - 5);
                    const pushDir = rock.x >= this.x ? 1 : -1;
                    rock.vx = pushDir * 250;
                    this.targetX = clamp(this.x - pushDir * 54, 42, this.width - 42);
                    this.burst(rock.x, rock.y, 10, rock.kind === 'storm' ? 'zap' : 'star');
                    summary.sounds.push('drum');
                }
            }
            if (rock.y > height + 65 || rock.x < -90 || rock.x > this.width + 90) {
                this.rocks.splice(i, 1);
            }
        }

        if (this.altitude >= 100) {
            this.mode = 'landing';
            this.landingProgress = 0;
            this.stars = [];
            this.rings = [];
            this.rocks = [];
            this.sights = [];
            summary.sounds.push('bell');
        }
        return summary;
    }
}
