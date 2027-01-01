// ABOUTME: Simulate Rocket Lab's countdown, sky-to-space climb, part powers and planet landing.
// ABOUTME: Keep flight physics, collectibles and passport saves independent of the renderer.

export const height = 560;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const tau = Math.PI * 2;

export const worlds = [
    {id: 'moon', name: 'Moon', sky: '#0c1640', surface: '#ddd9ce', accent: '#b0aba0', color: '#f1eee4'},
    {id: 'mars', name: 'Mars', sky: '#24112e', surface: '#e66942', accent: '#b53f24', color: '#ff7d52'},
    {id: 'saturn', name: 'Saturn', sky: '#141242', surface: '#f2c872', accent: '#d69745', color: '#ffdf85'},
    {id: 'donut', name: 'Donut Station', sky: '#1a0f45', surface: '#ff8cc6', accent: '#ffe169', color: '#ff9ad0'}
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
        this.mode = skipCountdown ? 'flying' : 'countdown';
        this.countdown = skipCountdown ? 0 : 1.75;
        this.time = 0;
        this.altitude = 0;
        this.x = this.targetX = this.width * .5;
        this.y = this.targetY = skipCountdown ? height * .64 : height * .74;
        this.vx = 0;
        this.tilt = 0;
        this.boost = 0;
        this.boing = 0;
        this.cheer = 0;
        this.landingProgress = 0;
        this.collected = 0;
        this.chain = 0;
        this.lastStar = -10;
        this.nextId = 1;
        this.stars = [];
        this.rings = [];
        this.rocks = [];
        this.clouds = [];
        this.particles = [];
        this.confetti = [];
        this.spawnTimer = 0;
        this.ringTimer = 1.6;
        this.rockTimer = 3.2;
        this.seedSky();
    }

    seedSky() {
        for (let i = 0; i < 6; i++) {
            this.clouds.push({
                x: this.width * ((i * .29 + .1) % .88 + .06),
                y: height * (.12 + i * .12),
                size: 36 + (i % 3) * 16,
                speed: 22 + (i % 2) * 12
            });
        }
        // Place three friendly starter stars right ahead of the rocket.
        for (let i = 0; i < 3; i++) {
            this.stars.push({
                id: this.nextId++,
                x: this.width * (.25 + i * .25),
                y: height * (.16 + (i % 2) * .12),
                r: 20,
                phase: i * 1.4
            });
        }
    }

    resize(width) {
        const next = clamp(width, 310, 1200);
        const ratio = next / this.width;
        this.x = clamp(this.x * ratio, 42, next - 42);
        this.targetX = clamp(this.targetX * ratio, 42, next - 42);
        for (const list of [this.stars, this.rings, this.rocks, this.clouds, this.particles, this.confetti]) {
            for (const item of list) item.x *= ratio;
        }
        this.width = next;
    }

    steer(x, y) {
        if (this.mode !== 'flying') return;
        this.targetX = clamp(x, 42, this.width - 42);
        this.targetY = clamp(y, 120, height * .82);
    }

    triggerBoost() {
        if (this.mode !== 'flying') return false;
        const duration = this.nose === 0 ? 1.55 : this.engine === 1 ? 1.4 : 1.15;
        this.boost = Math.max(this.boost, duration);
        this.cheer = .9;
        this.burst(this.x, this.y + 42, 10, this.engine === 2 ? 'rainbow' : 'flame');
        return true;
    }

    burst(x, y, count, style) {
        const colors = style === 'rainbow'
            ? ['#ff6392', '#ffd447', '#5ee8a2', '#5cc8ff', '#c285ff']
            : style === 'flame'
                ? ['#fff6a8', '#ffcf3d', '#ff6b2b']
                : style === 'shield'
                    ? ['#9bfaff', '#54e8d2', '#fff7b0']
                    : ['#fff49c', '#ffd447', '#ff94c2', '#82f5ff'];
        for (let i = 0; i < count; i++) {
            const a = (tau * i) / count + (Math.random() - .5) * .4;
            const speed = 55 + Math.random() * 95;
            this.particles.push({
                x, y,
                vx: Math.cos(a) * speed,
                vy: Math.sin(a) * speed + (style === 'flame' ? 95 : 0),
                size: 4 + Math.random() * 4,
                color: colors[i % colors.length],
                age: 0,
                maxAge: .45 + Math.random() * .28,
                shape: style === 'smoke' ? 'smoke' : style === 'pilot' ? perks.cabin[this.cabin].id : style === 'shield' ? 'ring' : 'star'
            });
        }
        if (this.particles.length > 90) this.particles.splice(0, this.particles.length - 90);
    }

    spawnConfetti() {
        const palette = ['#ffe04f', '#ff6b9a', '#63f2c4', '#70cbff', '#c285ff'];
        for (let i = 0; i < 36; i++) {
            this.confetti.push({
                x: this.width * (.1 + Math.random() * .8),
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
        const cx = this.width * (.18 + Math.random() * .64);
        const count = 3;
        const curve = (Math.random() - .5) * 65;
        for (let i = 0; i < count; i++) {
            this.stars.push({
                id: this.nextId++,
                x: clamp(cx + (i - 1) * curve, 38, this.width - 38),
                y: -26 - i * 48,
                r: 19,
                phase: this.time + i * .7
            });
        }
    }

    advance(dt) {
        const step = clamp(dt, 0, .05);
        const summary = {sounds: [], landed: false, countdownStep: null};
        this.time += step;
        this.boost = Math.max(0, this.boost - step);
        this.boing = Math.max(0, this.boing - step * 2.4);
        this.cheer = Math.max(0, this.cheer - step * 1.4);

        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.age += step;
            p.x += p.vx * step;
            p.y += p.vy * step;
            if (p.age >= p.maxAge) this.particles.splice(i, 1);
        }

        // Phase 1: 3-2-1 Countdown on the launch pad
        if (this.mode === 'countdown') {
            const before = Math.ceil(this.countdown / .58);
            this.countdown = Math.max(0, this.countdown - step);
            const after = Math.ceil(this.countdown / .58);
            if (after !== before && after > 0) {
                summary.countdownStep = after;
                summary.sounds.push('beep');
            }
            // Billowing white smoke puffs from the launch pad
            if (Math.random() < step * 18) {
                this.particles.push({
                    x: this.x + (Math.random() - .5) * 34,
                    y: this.y + 56,
                    vx: (Math.random() - .5) * 90,
                    vy: 25 + Math.random() * 40,
                    size: 11 + Math.random() * 10,
                    color: '#f4f7ffcc',
                    age: 0,
                    maxAge: .65,
                    shape: 'smoke'
                });
            }
            if (this.countdown <= 0) {
                this.mode = 'flying';
                this.boost = .85;
                this.targetY = height * .64;
                summary.countdownStep = 0;
                summary.sounds.push('ignition');
                this.burst(this.x, this.y + 52, 14, 'flame');
            }
            return summary;
        }

        // Phase 3: Touchdown descent
        if (this.mode === 'landing') {
            this.landingProgress = Math.min(1, this.landingProgress + step / 1.25);
            this.x += (this.width * .5 - this.x) * Math.min(1, step * 4.5);
            this.y += (height * .66 - this.y) * Math.min(1, step * 4.5);
            this.tilt *= Math.max(0, 1 - step * 8);
            if (this.landingProgress >= 1) {
                this.mode = 'landed';
                this.y = height * .66;
                this.tilt = 0;
                this.spawnConfetti();
                this.burst(this.x, this.y + 50, 12, 'smoke');
                summary.landed = true;
                summary.sounds.push('launch');
            }
            return summary;
        }

        // Phase 4: Landed planet celebration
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
            return summary;
        }

        // Phase 2: Flying from sunny clouds to outer space!
        const noseSpeed = this.nose === 0 ? 1.22 : 1;
        const engineSpeed = 1 + this.engine * .09;
        const boostMult = this.boost > 0 ? 1.9 : 1;
        const climbRate = 5.4 * noseSpeed * engineSpeed * boostMult;
        this.altitude = Math.min(100, this.altitude + climbRate * step);

        const scrollSpeed = 145 * noseSpeed * engineSpeed * boostMult;

        // Smooth responsive steering
        const follow = 1 - Math.exp(-step * 10);
        const prevX = this.x;
        this.x += (this.targetX - this.x) * follow;
        this.y += (this.targetY - this.y) * follow;
        this.vx = (this.x - prevX) / Math.max(step, .001);
        const targetTilt = clamp(this.vx * .0012, -.42, .42);
        this.tilt += (targetTilt - this.tilt) * Math.min(1, step * 12);

        // Emit continuous thruster sparks from each active nozzle
        const nozzles = perks.engine[this.engine].nozzles;
        if (Math.random() < step * (this.boost > 0 ? 45 : 24)) {
            const offset = nozzles[Math.floor(Math.random() * nozzles.length)];
            const palette = this.engine === 2
                ? ['#ff6392', '#ffe052', '#64f5d2', '#7cc7ff', '#c285ff']
                : ['#fff7b0', '#ffca38', '#ff6426'];
            this.particles.push({
                x: this.x + offset,
                y: this.y + 52,
                vx: (Math.random() - .5) * 24,
                vy: scrollSpeed * .7 + 60,
                size: (this.boost > 0 ? 7 : 5) + Math.random() * 3,
                color: palette[Math.floor(Math.random() * palette.length)],
                age: 0,
                maxAge: .28,
                shape: 'dot'
            });
        }

        // Scroll clouds in lower sky
        for (const c of this.clouds) {
            c.y += (scrollSpeed * .45 + c.speed) * step;
            if (c.y > height + 60 && this.altitude < 42) {
                c.y = -55;
                c.x = this.width * (.08 + Math.random() * .84);
            }
        }

        // Spawn stars, speed rings, and goofy asteroids
        this.spawnTimer -= step * boostMult;
        if (this.spawnTimer <= 0 && this.altitude < 94) {
            this.spawnStarArc();
            this.spawnTimer = 1.15;
        }
        this.ringTimer -= step * boostMult;
        if (this.ringTimer <= 0 && this.altitude < 90) {
            this.rings.push({
                id: this.nextId++,
                x: this.width * (.22 + Math.random() * .56),
                y: -36,
                rx: 46,
                hit: false
            });
            this.ringTimer = 3.1;
        }
        this.rockTimer -= step;
        if (this.rockTimer <= 0 && this.altitude > 48 && this.altitude < 92) {
            this.rocks.push({
                id: this.nextId++,
                x: this.width * (.16 + Math.random() * .68),
                y: -38,
                r: 25 + Math.random() * 8,
                vx: (Math.random() - .5) * 28,
                spin: Math.random() * tau,
                bounced: false
            });
            this.rockTimer = 2.4;
        }

        // Update stars (Yellow Antenna Nose = magnetic pull!)
        const magnetRange = this.nose === 1 ? 155 : 0;
        for (let i = this.stars.length - 1; i >= 0; i--) {
            const s = this.stars[i];
            s.y += scrollSpeed * step;
            const dx = this.x - s.x, dy = this.y - s.y;
            const dist = Math.hypot(dx, dy);
            if (magnetRange && dist < magnetRange && dist > 1) {
                const pull = (1 - dist / magnetRange) * 420 * step;
                s.x += (dx / dist) * pull;
                s.y += (dy / dist) * pull;
            }
            if (dist < 46) {
                this.stars.splice(i, 1);
                this.collected++;
                this.altitude = Math.min(100, this.altitude + 1.3);
                if (this.time - this.lastStar <= .95) this.chain = Math.min(7, this.chain + 1);
                else this.chain = 0;
                this.lastStar = this.time;
                this.burst(s.x, s.y, 7, 'pilot');
                summary.sounds.push('pop' + this.chain);
                continue;
            }
            if (s.y > height + 36) this.stars.splice(i, 1);
        }

        // Update glowing rainbow boost rings
        for (let i = this.rings.length - 1; i >= 0; i--) {
            const r = this.rings[i];
            r.y += scrollSpeed * .9 * step;
            if (!r.hit && Math.abs(r.x - this.x) < r.rx + 18 && Math.abs(r.y - this.y) < 34) {
                r.hit = true;
                this.altitude = Math.min(100, this.altitude + 4.5);
                this.triggerBoost();
                summary.sounds.push(perks.cabin[this.cabin].sound);
            }
            if (r.y > height + 50) this.rings.splice(i, 1);
        }

        // Update goofy bouncy space rocks (zero punishment!)
        for (let i = this.rocks.length - 1; i >= 0; i--) {
            const rock = this.rocks[i];
            rock.y += scrollSpeed * .82 * step;
            rock.x += rock.vx * step;
            rock.spin += step * 1.4;
            const dist = Math.hypot(rock.x - this.x, rock.y - this.y);
            if (!rock.bounced && dist < rock.r + 34) {
                rock.bounced = true;
                if (this.nose === 2) {
                    // Striped Teal Shield Nose blasts rocks into bonus stars!
                    this.rocks.splice(i, 1);
                    this.collected += 2;
                    this.burst(rock.x, rock.y, 12, 'shield');
                    summary.sounds.push('bell');
                    continue;
                } else {
                    // Gentle silly BOING! Never hurts or ends the trip.
                    this.boing = 1;
                    const pushDir = rock.x >= this.x ? 1 : -1;
                    rock.vx = pushDir * 240;
                    this.targetX = clamp(this.x - pushDir * 44, 42, this.width - 42);
                    this.burst(rock.x, rock.y, 8, 'star');
                    summary.sounds.push('drum');
                }
            }
            if (rock.y > height + 55 || rock.x < -70 || rock.x > this.width + 70) {
                this.rocks.splice(i, 1);
            }
        }

        if (this.altitude >= 100) {
            this.mode = 'landing';
            this.landingProgress = 0;
            this.stars = [];
            this.rings = [];
            this.rocks = [];
            summary.sounds.push('bell');
        }
        return summary;
    }
}
