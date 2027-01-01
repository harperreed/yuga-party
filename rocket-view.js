// ABOUTME: Draw Rocket Lab's launch gantry, workshop pad, absurd sky sights and 4 planet scenes.
// ABOUTME: Share crisp planet icons between the passport bar, HUD gauge and approaching worlds.

import {height, perks, worlds} from './rocket.js';

const tau = Math.PI * 2;
const clamp01 = v => Math.max(0, Math.min(1, v));

function lerp(a, b, t) {
    return a + (b - a) * clamp01(t);
}

function mixHex(c1, c2, t) {
    const k = clamp01(t);
    const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    const r = Math.round(lerp(a >> 16, b >> 16, k));
    const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, k));
    const bl = Math.round(lerp(a & 255, b & 255, k));
    return `rgb(${r},${g},${bl})`;
}

function drawStar(ctx, x, y, r, fill = '#ffd845', stroke = '#d9691e') {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = (tau * i) / 10 - Math.PI / 2;
        const len = i % 2 ? r * .46 : r;
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = Math.max(1.5, r * .14);
        ctx.lineJoin = 'round';
        ctx.stroke();
    }
    ctx.fillStyle = '#fff9c4';
    ctx.beginPath();
    ctx.arc(-r * .18, -r * .2, r * .18, 0, tau);
    ctx.fill();
    ctx.restore();
}

export function drawWorldIcon(ctx, world, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    if (world.id === 'saturn') {
        ctx.strokeStyle = '#ffefba';
        ctx.lineWidth = r * .24;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.48, r * .36, -.25, Math.PI, tau);
        ctx.stroke();
    }
    ctx.fillStyle = world.color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.fill();

    if (world.id === 'moon') {
        ctx.fillStyle = world.accent;
        for (const [cx, cy, cr] of [[-.32, -.22, .22], [.28, .22, .26], [-.1, .38, .14]]) {
            ctx.beginPath();
            ctx.arc(cx * r, cy * r, cr * r, 0, tau);
            ctx.fill();
        }
    } else if (world.id === 'mars') {
        ctx.fillStyle = world.accent;
        ctx.beginPath();
        ctx.ellipse(-.25 * r, .12 * r, .45 * r, .22 * r, -.3, 0, tau);
        ctx.ellipse(.32 * r, -.28 * r, .3 * r, .16 * r, .2, 0, tau);
        ctx.fill();
    } else if (world.id === 'saturn') {
        ctx.fillStyle = world.accent;
        ctx.fillRect(-r * .9, -r * .24, r * 1.8, r * .18);
        ctx.fillRect(-r * .85, r * .18, r * 1.7, r * .16);
        ctx.strokeStyle = '#fff5cc';
        ctx.lineWidth = r * .24;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.48, r * .36, -.25, 0, Math.PI);
        ctx.stroke();
    } else if (world.id === 'donut') {
        ctx.fillStyle = '#1b1148';
        ctx.beginPath();
        ctx.arc(0, 0, r * .36, 0, tau);
        ctx.fill();
        const sprinkles = ['#ffe169', '#6ef5d6', '#fff', '#7cc7ff', '#ff5c8a'];
        for (let i = 0; i < 8; i++) {
            ctx.save();
            ctx.rotate((tau * i) / 8);
            ctx.fillStyle = sprinkles[i % sprinkles.length];
            ctx.fillRect(r * .56, -r * .07, r * .24, r * .12);
            ctx.restore();
        }
    }
    ctx.restore();
}

export function renderWorldBadge(canvas, worldIndex, visited) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    drawWorldIcon(ctx, worlds[worldIndex], w * .5, h * .52, w * .30);
    if (visited) drawStar(ctx, w * .78, h * .22, w * .17, '#ffe04f', '#c95c16');
}

export function drawWorkshopPad(ctx, w, h, {time, engine, testFlame, testAura, reduced}) {
    const t = reduced ? 0 : time;
    // Cozy twilight launch-pad sky
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#12154a');
    sky.addColorStop(.55, '#252f7a');
    sky.addColorStop(.86, '#484998');
    sky.addColorStop(1, '#2f5e6e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars
    for (let i = 0; i < 42; i++) {
        const sx = ((i * .6180339 + .13) % 1) * w;
        const sy = ((i * .4142135 + (i * i * .1732)) % 1) * h * .7;
        const alpha = .35 + .45 * Math.sin(t * 2.5 + i);
        ctx.fillStyle = `rgba(255, 250, 224, ${reduced ? .6 : alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1 + (i % 3) * .7, 0, tau);
        ctx.fill();
    }

    // Soft glowing horizon hills
    const groundY = h * .80;
    ctx.fillStyle = '#276b68';
    ctx.beginPath();
    ctx.moveTo(0, groundY + 12);
    ctx.quadraticCurveTo(w * .25, groundY - 26, w * .55, groundY + 6);
    ctx.quadraticCurveTo(w * .82, groundY - 20, w, groundY + 10);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#38946e';
    ctx.beginPath();
    ctx.moveTo(0, groundY + 24);
    ctx.quadraticCurveTo(w * .5, groundY - 8, w, groundY + 24);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Launch pad deck & lights
    const cx = w * .5, padY = h * .78;
    ctx.fillStyle = '#5f6990';
    ctx.fillRect(cx - 88, padY, 176, 16);
    ctx.fillStyle = '#8b96bd';
    ctx.fillRect(cx - 72, padY - 5, 144, 7);
    for (let i = -3; i <= 3; i++) {
        const lit = Math.floor(t * 3 + i + 4) % 2 === 0;
        ctx.fillStyle = lit ? '#ffe566' : '#58e8d8';
        ctx.beginPath();
        ctx.arc(cx + i * 22, padY + 8, 3.2, 0, tau);
        ctx.fill();
    }

    // Red-and-white gantry tower beside the rocket
    const gx = Math.max(24, cx - Math.min(w * .28, 155));
    ctx.strokeStyle = '#ff6b57';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, padY);
    ctx.lineTo(gx, h * .24);
    ctx.moveTo(gx + 22, padY);
    ctx.lineTo(gx + 22, h * .24);
    for (let y = h * .28; y < padY; y += 26) {
        ctx.moveTo(gx, y);
        ctx.lineTo(gx + 22, y + 18);
        ctx.moveTo(gx + 22, y);
        ctx.lineTo(gx, y + 18);
    }
    ctx.stroke();
    // Service arm reaching toward the rocket
    ctx.strokeStyle = '#ffd859';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx + 22, h * .40);
    ctx.lineTo(cx - 64, h * .40);
    ctx.stroke();

    // Live test aura when swapping nose or pilot!
    if (testAura && testAura.age < .55) {
        const p = testAura.age / .55;
        ctx.save();
        ctx.strokeStyle = testAura.color;
        ctx.globalAlpha = 1 - p;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, h * .44, 46 + p * 75, 0, tau);
        ctx.stroke();
        ctx.restore();
    }

    // Live engine test flame puff right under the pad when swapping engines!
    if (testFlame > 0) {
        const nozzles = perks.engine[engine].nozzles;
        const scale = Math.min(1, testFlame * 2.2);
        ctx.save();
        for (const [i, nx] of nozzles.entries()) {
            const x = cx + nx * 1.3;
            const len = 46 * scale * (.85 + .2 * Math.sin(t * 40));
            const outer = engine === 2 ? ['#ff5c93', '#5ee8d2', '#b37dff'][i] : '#ff6a2b';
            ctx.fillStyle = outer;
            ctx.beginPath();
            ctx.moveTo(x - 11, padY - 12);
            ctx.lineTo(x, padY - 12 + len);
            ctx.lineTo(x + 11, padY - 12);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fff5a8';
            ctx.beginPath();
            ctx.moveTo(x - 5, padY - 12);
            ctx.lineTo(x, padY - 12 + len * .6);
            ctx.lineTo(x + 5, padY - 12);
            ctx.closePath();
            ctx.fill();
        }
        // Soft white smoke clouds puffing sideways across the pad
        ctx.fillStyle = `rgba(240, 246, 255, ${scale * .75})`;
        for (let i = -2; i <= 2; i++) {
            ctx.beginPath();
            ctx.arc(cx + i * 26, padY + 4, 14 + (1 - scale) * 10, 0, tau);
            ctx.fill();
        }
        ctx.restore();
    }
}

function drawLaunchGantry(ctx, w, groundY, countdown, t) {
    ctx.fillStyle = '#53c46b';
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.quadraticCurveTo(w * .5, groundY - 24, w, groundY);
    ctx.lineTo(w, height + 260);
    ctx.lineTo(0, height + 260);
    ctx.closePath();
    ctx.fill();

    // Launch deck
    ctx.fillStyle = '#6c769e';
    ctx.fillRect(w * .5 - 64, groundY - 12, 128, 16);
    ctx.fillStyle = '#ffd44d';
    ctx.fillRect(w * .5 - 52, groundY - 8, 104, 6);

    // Gantry tower + hinged service arm swinging open near liftoff!
    const gx = w * .5 - 98;
    ctx.strokeStyle = '#ff6352';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, groundY - 6);
    ctx.lineTo(gx, groundY - 148);
    ctx.moveTo(gx + 20, groundY - 6);
    ctx.lineTo(gx + 20, groundY - 148);
    for (let y = groundY - 134; y < groundY - 14; y += 24) {
        ctx.moveTo(gx, y); ctx.lineTo(gx + 20, y + 18);
        ctx.moveTo(gx + 20, y); ctx.lineTo(gx, y + 18);
    }
    ctx.stroke();

    // Swing arm open as countdown reaches 0
    const open = countdown <= 0 ? 1 : clamp01(1 - countdown / .6);
    ctx.save();
    ctx.translate(gx + 20, groundY - 98);
    ctx.rotate(-open * 1.15);
    ctx.strokeStyle = '#ffe05a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(52, 0);
    ctx.stroke();
    ctx.restore();

    // Countdown traffic lights on the gantry (red -> yellow -> green!)
    const step = countdown <= 0 ? 0 : Math.ceil(countdown / .58);
    const lights = [['#ff4d5a', step >= 3], ['#ffe04f', step === 2], ['#5ef28c', step <= 1]];
    lights.forEach(([color, lit], i) => {
        ctx.fillStyle = lit ? color : '#2b2d4a';
        ctx.beginPath();
        ctx.arc(gx + 10, groundY - 134 + i * 16, 4.8 + (lit ? Math.sin(t * 14) * .5 : 0), 0, tau);
        ctx.fill();
    });
}

function drawSight(ctx, s, t, reduced) {
    ctx.save();
    ctx.translate(s.x, s.y);
    if (s.kind === 'balloon') {
        const bob = reduced ? 0 : Math.sin(t * 3 + s.id) * 4;
        ctx.translate(0, bob);
        if (s.cheered && !reduced) ctx.rotate(Math.sin(s.spin) * .25);
        // Basket & ropes
        ctx.strokeStyle = '#e5d4b3';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-8, 22); ctx.lineTo(-6, 36);
        ctx.moveTo(8, 22); ctx.lineTo(6, 36);
        ctx.stroke();
        ctx.fillStyle = '#b8703b';
        ctx.fillRect(-9, 34, 18, 12);
        // Striped hot-air balloon envelope
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, tau);
        ctx.fill();
        ctx.fillStyle = s.accent;
        ctx.beginPath();
        ctx.ellipse(0, 0, 11, 25, 0, 0, tau);
        ctx.fill();
        ctx.fillStyle = '#ffffff88';
        ctx.beginPath();
        ctx.ellipse(-10, -10, 5, 9, -.4, 0, tau);
        ctx.fill();
    } else if (s.kind === 'cow') {
        // Classic Vogon/Story Time Flying Greeley Cow!
        if (s.cheered && !reduced) ctx.rotate(s.spin * .5);
        // Little red superhero cape fluttering behind!
        ctx.fillStyle = '#ff5263';
        ctx.beginPath();
        ctx.moveTo(-6, -12);
        ctx.lineTo(-36, -18 + Math.sin(t * 10) * 4);
        ctx.lineTo(-30, 4);
        ctx.closePath();
        ctx.fill();
        // Body
        ctx.fillStyle = '#fff9f0';
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 15, 0, 0, tau);
        ctx.fill();
        // Spots
        ctx.fillStyle = '#2d2642';
        ctx.beginPath();
        ctx.ellipse(-6, -4, 7, 5, .4, 0, tau);
        ctx.ellipse(7, 5, 5, 4, -.2, 0, tau);
        ctx.fill();
        // Head & pink snout
        ctx.fillStyle = '#fff9f0';
        ctx.beginPath();
        ctx.arc(22, -6, 11, 0, tau);
        ctx.fill();
        ctx.fillStyle = '#ffadc6';
        ctx.beginPath();
        ctx.ellipse(27, -2, 8, 6, 0, 0, tau);
        ctx.fill();
        // Cute horns & eye
        ctx.fillStyle = '#ffd978';
        ctx.fillRect(17, -19, 3, 7);
        ctx.fillRect(24, -19, 3, 7);
        ctx.fillStyle = '#1b1742';
        ctx.beginPath();
        ctx.arc(21, -8, 2.2, 0, tau);
        ctx.fill();
    } else if (s.kind === 'ufo') {
        const hover = reduced ? 0 : Math.sin(t * 5) * 5;
        ctx.translate(0, hover);
        // Glowing tractor shimmer when cheered
        if (s.cheered) {
            const beam = ctx.createLinearGradient(0, 10, 0, 66);
            beam.addColorStop(0, 'rgba(124, 255, 224, .55)');
            beam.addColorStop(1, 'rgba(124, 255, 224, 0)');
            ctx.fillStyle = beam;
            ctx.beginPath();
            ctx.moveTo(-14, 10); ctx.lineTo(14, 10);
            ctx.lineTo(36, 66); ctx.lineTo(-36, 66);
            ctx.closePath();
            ctx.fill();
        }
        // Glass dome & friendly green alien
        ctx.fillStyle = '#6cf5a6';
        ctx.beginPath();
        ctx.arc(0, -10, 10, 0, tau);
        ctx.fill();
        ctx.fillStyle = '#1b1742';
        ctx.beginPath();
        ctx.arc(-4, -11, 2, 0, tau);
        ctx.arc(4, -11, 2, 0, tau);
        ctx.fill();
        ctx.fillStyle = 'rgba(155, 245, 255, .42)';
        ctx.strokeStyle = '#b4fbff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -6, 17, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        // Saucer rim + blinking colored lights
        ctx.fillStyle = '#a095d8';
        ctx.beginPath();
        ctx.ellipse(0, 4, 34, 11, 0, 0, tau);
        ctx.fill();
        for (let i = -2; i <= 2; i++) {
            ctx.fillStyle = ['#ffe04f', '#ff6b9a', '#5ef2c4'][(i + 3 + Math.floor(t * 6)) % 3];
            ctx.beginPath();
            ctx.arc(i * 11, 4, 3.3, 0, tau);
            ctx.fill();
        }
    } else if (s.kind === 'comet') {
        const ang = Math.atan2(s.vy, s.vx);
        ctx.rotate(ang);
        const tail = ctx.createLinearGradient(0, 0, -78, 0);
        tail.addColorStop(0, 'rgba(255, 244, 180, .85)');
        tail.addColorStop(.5, 'rgba(116, 232, 255, .45)');
        tail.addColorStop(1, 'rgba(116, 232, 255, 0)');
        ctx.fillStyle = tail;
        ctx.beginPath();
        ctx.moveTo(0, -6); ctx.lineTo(-78, 0); ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();
        drawStar(ctx, 0, 0, 9, '#fff9c4', '#ffd845');
    }
    ctx.restore();
}

function drawPlanetLanding(ctx, flight, w, t, reduced) {
    const p = flight.mode === 'landed' ? 1 : flight.landingProgress;
    const topY = lerp(height + 40, height * .75, p);
    const id = flight.world.id;

    // Distinct sky spectacle per planet!
    if (id === 'moon') {
        // Blue-and-green Earth rising in the lunar sky!
        const ex = w * .20, ey = lerp(-60, height * .25, p);
        ctx.save();
        ctx.translate(ex, ey);
        ctx.fillStyle = '#2c8eff';
        ctx.beginPath();
        ctx.arc(0, 0, 36, 0, tau);
        ctx.fill();
        ctx.fillStyle = '#53d678';
        ctx.beginPath();
        ctx.ellipse(-10, -8, 13, 9, -.3, 0, tau);
        ctx.ellipse(12, 10, 14, 10, .4, 0, tau);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.beginPath();
        ctx.ellipse(4, -14, 16, 4.5, .2, 0, tau);
        ctx.fill();
        ctx.restore();
    } else if (id === 'saturn') {
        // Sweeping giant ice rings arching across the entire golden sky!
        ctx.save();
        ctx.globalAlpha = p * .78;
        ctx.strokeStyle = '#ffefc2';
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.ellipse(w * .5, height * .82, w * .92, height * .52, -.16, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        ctx.strokeStyle = '#8ef0ff88';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.ellipse(w * .5, height * .82, w * .84, height * .46, -.16, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        ctx.restore();
    } else if (id === 'donut') {
        // Spinning disco ball overhead casting party beams!
        const dy = lerp(-50, height * .11, p);
        ctx.save();
        ctx.strokeStyle = '#fff5d6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(w * .5, 0); ctx.lineTo(w * .5, dy);
        ctx.stroke();
        // Disco light rays
        for (let i = 0; i < 6; i++) {
            const a = (tau * i) / 6 + (reduced ? 0 : t * .7);
            ctx.strokeStyle = ['rgba(255,224,92,.22)', 'rgba(116,245,255,.22)', 'rgba(255,122,198,.22)'][i % 3];
            ctx.lineWidth = 14;
            ctx.beginPath();
            ctx.moveTo(w * .5, dy);
            ctx.lineTo(w * .5 + Math.cos(a) * 240, dy + Math.sin(a) * 240);
            ctx.stroke();
        }
        ctx.fillStyle = '#e8f6ff';
        ctx.beginPath();
        ctx.arc(w * .5, dy, 22, 0, tau);
        ctx.fill();
        ctx.fillStyle = '#89d4ff';
        for (let r = -12; r <= 12; r += 8) {
            for (let c = -12; c <= 12; c += 8) {
                if (r * r + c * c < 260 && (r + c + Math.floor(t * 4)) % 2 === 0) {
                    ctx.fillRect(w * .5 + c - 2, dy + r - 2, 5, 5);
                }
            }
        }
        ctx.restore();
    } else if (id === 'mars') {
        // Red canyon mesas on the Martian horizon
        ctx.fillStyle = '#9e3824';
        ctx.beginPath();
        ctx.moveTo(0, topY + 20);
        ctx.lineTo(w * .12, topY - 26);
        ctx.lineTo(w * .28, topY - 26);
        ctx.lineTo(w * .36, topY + 12);
        ctx.lineTo(w * .72, topY + 14);
        ctx.lineTo(w * .80, topY - 32);
        ctx.lineTo(w * .94, topY - 32);
        ctx.lineTo(w, topY + 10);
        ctx.lineTo(w, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fill();
    }

    // Curved planet surface
    ctx.fillStyle = flight.world.surface;
    ctx.beginPath();
    ctx.ellipse(w * .5, topY + 225, w * .88, 255, 0, Math.PI, tau);
    ctx.fill();

    // Surface details tailored per world
    if (id === 'donut') {
        // Frosting drip & colorful candy sprinkles across the donut ground!
        const sprinkles = ['#ffe169', '#6ef5d6', '#fff', '#7cc7ff', '#ff477e'];
        for (let i = 0; i < 16; i++) {
            const sx = w * (.08 + (i * .058));
            const sy = topY + 22 + Math.sin(i * 1.9) * 18;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(i * .7);
            ctx.fillStyle = sprinkles[i % sprinkles.length];
            ctx.fillRect(-8, -3, 16, 6);
            ctx.restore();
        }
    } else {
        ctx.fillStyle = flight.world.accent;
        for (const [ox, oy, rx, ry] of [[-.28, 36, 36, 12], [.25, 46, 44, 14], [0, 74, 30, 10]]) {
            ctx.beginPath();
            ctx.ellipse(w * .5 + ox * w, topY + oy, rx, ry, 0, 0, tau);
            ctx.fill();
        }
    }

    if (flight.mode === 'landed') {
        // Planted pilot flag
        const fx = w * .5 + 68, fy = topY + 8;
        ctx.strokeStyle = '#fff5d9';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx, fy - 62);
        ctx.stroke();
        ctx.fillStyle = perks.cabin[flight.cabin].color;
        ctx.beginPath();
        ctx.moveTo(fx + 2, fy - 62);
        ctx.lineTo(fx + 46, fy - 49 + (reduced ? 0 : Math.sin(t * 5) * 3));
        ctx.lineTo(fx + 2, fy - 35);
        ctx.closePath();
        ctx.fill();
        drawStar(ctx, fx + 17, fy - 48, 7.5, '#fff7b0', null);

        // World-specific animated landing buddies!
        if (id === 'mars') {
            // Cute Mars Rover rolling up and waving its camera!
            const rx = w * .5 - 88 + (reduced ? 0 : Math.sin(t * 1.4) * 14);
            const ry = topY + 12;
            ctx.fillStyle = '#ffe585';
            ctx.fillRect(rx - 20, ry - 20, 40, 16);
            ctx.strokeStyle = '#d9e3ff';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(rx + 8, ry - 20);
            ctx.lineTo(rx + 12, ry - 38);
            ctx.stroke();
            ctx.fillStyle = '#5ee8d2';
            ctx.fillRect(rx + 4, ry - 44, 16, 10);
            ctx.fillStyle = '#1b1742';
            ctx.beginPath();
            ctx.arc(rx + 12, ry - 39, 3, 0, tau);
            ctx.fill();
            for (const wx of [-14, 0, 14]) {
                ctx.fillStyle = '#332d4f';
                ctx.beginPath();
                ctx.arc(rx + wx, ry - 2, 6.5, 0, tau);
                ctx.fill();
            }
        } else if (id === 'donut') {
            // Bouncing mini astronaut buddy celebrating!
            const ax = w * .5 - 86;
            const ay = topY - 4 - (reduced ? 0 : Math.abs(Math.sin(t * 5)) * 18);
            ctx.fillStyle = '#fff9f0';
            ctx.beginPath();
            ctx.arc(ax, ay - 18, 12, 0, tau);
            ctx.fill();
            ctx.fillRect(ax - 9, ay - 8, 18, 18);
            ctx.fillStyle = '#4ad8ff';
            ctx.beginPath();
            ctx.ellipse(ax + 2, ay - 18, 7, 5.5, 0, 0, tau);
            ctx.fill();
        }
    }
}

export function drawFlight(ctx, flight, {reduced = false} = {}) {
    const w = flight.width;
    const t = reduced ? 0 : flight.time;
    const alt = flight.altitude / 100;

    ctx.save();
    if (!reduced && flight.shake > 0) {
        ctx.translate((Math.random() - .5) * 9 * flight.shake, (Math.random() - .5) * 7 * flight.shake);
    }

    // Sky transitions: Sunny Blue -> Sunset Coral/Violet -> Deep Space
    let topColor, midColor, botColor;
    if (alt < .45) {
        const k = alt / .45;
        topColor = mixHex('#2996e8', '#3c2578', k);
        midColor = mixHex('#68c8ff', '#cf5c9a', k);
        botColor = mixHex('#b5ecff', '#ffaa6b', k);
    } else {
        const k = (alt - .45) / .55;
        topColor = mixHex('#3c2578', '#080b29', k);
        midColor = mixHex('#cf5c9a', flight.world.sky, k);
        botColor = mixHex('#ffaa6b', '#171248', k);
    }
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, topColor);
    sky.addColorStop(.55, midColor);
    sky.addColorStop(1, botColor);
    ctx.fillStyle = sky;
    ctx.fillRect(-12, -12, w + 24, height + 24);

    // Warm sun peeking out in the lower sunny sky
    if (alt < .38) {
        const sunAlpha = clamp01(1 - alt / .38);
        const sunY = lerp(height * .16, height * .48, alt / .38);
        const glow = ctx.createRadialGradient(w * .16, sunY, 12, w * .16, sunY, 92);
        glow.addColorStop(0, `rgba(255, 246, 170, ${sunAlpha * .95})`);
        glow.addColorStop(.45, `rgba(255, 214, 92, ${sunAlpha * .42})`);
        glow.addColorStop(1, 'rgba(255, 214, 92, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(w * .16, sunY, 92, 0, tau);
        ctx.fill();
    }

    // Wavy aurora ribbons in the sunset stratosphere!
    if (alt > .26 && alt < .78) {
        const aAlpha = clamp01(Math.sin(((alt - .26) / .52) * Math.PI)) * .32;
        for (let band = 0; band < 2; band++) {
            ctx.strokeStyle = band ? `rgba(255, 120, 212, ${aAlpha})` : `rgba(98, 255, 218, ${aAlpha})`;
            ctx.lineWidth = 26;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 28) {
                const y = height * (.26 + band * .16) + Math.sin(x * .014 + t * 1.6 + band * 2) * 28;
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
    }

    // Deep-space twinkling stars & warp streaks
    const starAlpha = clamp01((alt - .18) / .42);
    if (starAlpha > 0) {
        const fast = !reduced && (flight.boost > 0 || flight.fever > 0) && flight.mode === 'flying';
        const streak = fast ? 26 : 0;
        for (let i = 0; i < 80; i++) {
            const sx = ((i * .6180339 + .07) % 1) * w;
            const scroll = flight.mode === 'flying' ? flight.time * (32 + (i % 4) * 28) : 0;
            const sy = (((i * .4142135 + i * i * .1732) % 1) * height + (reduced ? 0 : scroll)) % height;
            const r = 1 + (i % 3) * .85;
            ctx.fillStyle = `rgba(255, 250, 224, ${starAlpha * (.55 + (i % 3) * .18)})`;
            if (streak) ctx.fillRect(sx - r * .5, sy - streak, r, streak + r);
            else {
                ctx.beginPath();
                ctx.arc(sx, sy, r, 0, tau);
                ctx.fill();
            }
        }
    }

    // Edge speed lines during boost or Supernova Fever!
    if (!reduced && flight.mode === 'flying' && (flight.boost > 0 || flight.fever > 0)) {
        ctx.strokeStyle = flight.fever > 0 ? 'rgba(255, 232, 112, .45)' : 'rgba(255, 255, 255, .36)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 10; i++) {
            const side = i % 2 ? 1 : 0;
            const lx = side ? w - 14 - (i * 11 % 48) : 14 + (i * 13 % 48);
            const ly = ((t * 950 + i * 97) % (height + 120)) - 60;
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx, ly + 44);
            ctx.stroke();
        }
    }

    // Fluffy multi-layer clouds (single unified alpha path per cloud — no seams or notches!)
    if (alt < .58) {
        const cloudAlpha = clamp01(1 - (alt - .32) / .26);
        ctx.save();
        ctx.fillStyle = '#fffcf5';
        for (const c of flight.clouds) {
            ctx.globalAlpha = cloudAlpha * (c.layer ? .84 : .48);
            ctx.beginPath();
            for (const [ox, oy, r] of [[0, 0, c.size * .52], [-c.size * .42, 6, c.size * .38], [c.size * .42, 7, c.size * .36]]) {
                ctx.moveTo(c.x + ox + r, c.y + oy);
                ctx.arc(c.x + ox, c.y + oy, r, 0, tau);
            }
            ctx.fill();
        }
        ctx.restore();
    }

    // Launch gantry on ground (countdown + first moments of liftoff)
    if (flight.mode === 'countdown' || alt < .14) {
        const drop = flight.mode === 'countdown' ? 0 : (alt / .14) * 260;
        drawLaunchGantry(ctx, w, height * .84 + drop, flight.countdown, t);
    }

    // Approaching destination planet!
    if (flight.mode === 'flying' && alt > .52) {
        const approach = (alt - .52) / .48;
        const r = 22 + approach * 82;
        const py = lerp(-44, height * .18, approach);
        drawWorldIcon(ctx, flight.world, w * .5, py, r);
    }

    // Distinct planet landing surface & interactive buddies
    if (flight.mode === 'landing' || flight.mode === 'landed') {
        drawPlanetLanding(ctx, flight, w, t, reduced);
    }

    // Absurd sky & space sights (hot-air balloons, flying cow, UFO, comets)
    for (const s of flight.sights) drawSight(ctx, s, t, reduced);

    // Finger steering tap ripples
    for (const rp of flight.ripples) {
        const k = rp.age / rp.maxAge;
        ctx.strokeStyle = `rgba(255, 232, 118, ${(1 - k) * .75})`;
        ctx.lineWidth = 3 * (1 - k);
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, 10 + k * 28, 0, tau);
        ctx.stroke();
    }

    // Glowing rainbow speed rings
    for (const r of flight.rings) {
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.strokeStyle = r.hit ? '#ffffffaa' : `hsl(${(t * 160 + r.id * 45) % 360}, 100%, 72%)`;
        ctx.lineWidth = r.hit ? 4 : 8;
        ctx.beginPath();
        ctx.ellipse(0, 0, r.rx, 15, 0, 0, tau);
        ctx.stroke();
        ctx.strokeStyle = '#ffffffaa';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, r.rx - 5, 11, 0, 0, tau);
        ctx.stroke();
        ctx.restore();
    }

    // Collectible stars
    for (const s of flight.stars) {
        const pulse = reduced ? 1 : 1 + .1 * Math.sin(t * 6 + s.phase);
        drawStar(ctx, s.x, s.y, s.r * pulse);
    }

    // Hazards across all three layers: grumpy storm clouds, diagonal fire meteors, and goofy rocks!
    for (const rock of flight.rocks) {
        ctx.save();
        ctx.translate(rock.x, rock.y);
        if (rock.kind === 'storm') {
            // Grumpy thundercloud + crackling yellow lightning bolt!
            if (rock.bounced && !reduced) ctx.rotate(rock.spin * .2);
            const flash = !reduced && Math.sin(t * 20 + rock.id) > .1;
            ctx.fillStyle = flash ? '#ffe85c' : '#ffcf38';
            ctx.beginPath();
            ctx.moveTo(-2, 12); ctx.lineTo(-10, 28); ctx.lineTo(-1, 28);
            ctx.lineTo(-8, 46); ctx.lineTo(10, 24); ctx.lineTo(1, 24); ctx.lineTo(8, 12);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#4c4678';
            ctx.beginPath();
            for (const [ox, oy, r] of [[0, -2, 22], [-18, 4, 16], [18, 4, 16], [-9, -10, 14], [10, -8, 14]]) {
                ctx.moveTo(ox + r, oy);
                ctx.arc(ox, oy, r, 0, tau);
            }
            ctx.fill();
            // Cute grumpy eyes & furrowed brows
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-8, 2, 4.5, 0, tau); ctx.arc(8, 2, 4.5, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#1a153a';
            ctx.beginPath();
            ctx.arc(-7.5, 2.5, 2.2, 0, tau); ctx.arc(7.5, 2.5, 2.2, 0, tau);
            ctx.fill();
            ctx.strokeStyle = '#251e4d';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-14, -5); ctx.lineTo(-4, -2);
            ctx.moveTo(14, -5); ctx.lineTo(4, -2);
            ctx.stroke();
        } else if (rock.kind === 'meteor') {
            // Blazing diagonal fire meteor with trailing flame cone
            const angle = Math.atan2(190, rock.vx);
            ctx.rotate(angle);
            const flame = ctx.createLinearGradient(0, 0, -64, 0);
            flame.addColorStop(0, 'rgba(255, 232, 102, .95)');
            flame.addColorStop(.45, 'rgba(255, 102, 42, .75)');
            flame.addColorStop(1, 'rgba(255, 70, 42, 0)');
            ctx.fillStyle = flame;
            ctx.beginPath();
            ctx.moveTo(4, -rock.r * .85);
            ctx.lineTo(-64, 0);
            ctx.lineTo(4, rock.r * .85);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#c4523b';
            ctx.beginPath();
            for (let i = 0; i < 7; i++) {
                const a = (tau * i) / 7;
                const rad = rock.r * (i % 2 ? .84 : 1.05);
                ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ff984f';
            ctx.beginPath();
            ctx.arc(4, -4, rock.r * .38, 0, tau);
            ctx.fill();
        } else {
            ctx.rotate(reduced ? 0 : rock.spin * .25);
            ctx.fillStyle = '#9787ba';
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (tau * i) / 8;
                const rad = rock.r * (i % 2 ? .86 : 1.04);
                ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#736596';
            ctx.beginPath();
            ctx.arc(-rock.r * .3, rock.r * .25, rock.r * .2, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#fff';
            const eyeR = rock.bounced ? 6.5 : 5;
            ctx.beginPath();
            ctx.arc(-7, -3, eyeR, 0, tau);
            ctx.arc(7, -3, eyeR, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#1b1742';
            ctx.beginPath();
            ctx.arc(-6, -3, 2.5, 0, tau);
            ctx.arc(8, -3, 2.5, 0, tau);
            ctx.fill();
            ctx.strokeStyle = '#332557';
            ctx.lineWidth = 2;
            ctx.beginPath();
            if (rock.bounced) ctx.arc(0, 8, 4.2, 0, tau);
            else ctx.arc(0, 6, 4.5, 0, Math.PI);
            ctx.stroke();
        }
        ctx.restore();
    }

    // Smooth curved exhaust ribbon trail behind the ship!
    if (flight.mode === 'flying' && flight.trail.length > 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const rainbow = flight.engine === 2 || flight.fever > 0;
        const bands = rainbow ? ['#ff5c93', '#ffe052', '#5ee8d2', '#7cc7ff', '#c285ff'] : ['#ff9b38', '#fff4a3'];
        bands.forEach((color, b) => {
            const offset = (b - (bands.length - 1) / 2) * (rainbow ? 6 : 4);
            for (let i = 1; i < flight.trail.length; i++) {
                const a = flight.trail[i - 1], cur = flight.trail[i];
                const alpha = clamp01(1 - cur.age / .55) * .68;
                ctx.strokeStyle = color;
                ctx.globalAlpha = alpha;
                ctx.lineWidth = (rainbow ? 6 : 9 - b * 3) * (i / flight.trail.length);
                ctx.beginPath();
                ctx.moveTo(a.x + offset, a.y);
                ctx.lineTo(cur.x + offset, cur.y);
                ctx.stroke();
            }
        });
        ctx.restore();
    }

    // Sonic boom shockwave rings
    for (const sw of flight.shockwaves) {
        const k = sw.age / sw.maxAge;
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = (1 - k) * .85;
        ctx.lineWidth = 6 * (1 - k) + 1;
        ctx.beginPath();
        ctx.ellipse(sw.x, sw.y, 26 + k * 96, 14 + k * 42, 0, 0, tau);
        ctx.stroke();
        ctx.restore();
    }

    // Nose perk / Fever aura around the rocket during flight
    if (flight.mode === 'flying') {
        ctx.save();
        ctx.translate(flight.x, flight.y);
        if (flight.fever > 0) {
            ctx.strokeStyle = `hsl(${(t * 240) % 360}, 100%, 75%)`;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(0, 0, 68 + Math.sin(t * 10) * 5, 0, tau);
            ctx.stroke();
        }
        if (flight.nose === 1) {
            const pulse = reduced ? 1 : .92 + .12 * Math.sin(t * 7);
            ctx.strokeStyle = 'rgba(255, 224, 92, .48)';
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 8]);
            ctx.beginPath();
            ctx.arc(0, 0, 74 * pulse, 0, tau);
            ctx.stroke();
        } else if (flight.nose === 2) {
            if (flight.shieldReady) {
                const shield = ctx.createRadialGradient(0, 0, 32, 0, 0, 66);
                shield.addColorStop(0, 'rgba(92, 245, 228, .04)');
                shield.addColorStop(.82, 'rgba(92, 245, 228, .22)');
                shield.addColorStop(1, 'rgba(196, 255, 250, .65)');
                ctx.fillStyle = shield;
                ctx.beginPath();
                ctx.arc(0, 0, 66, 0, tau);
                ctx.fill();
            } else {
                // Recharging shield progress arc!
                const pct = clamp01(1 - flight.shieldCooldown / 4);
                ctx.strokeStyle = 'rgba(116, 245, 234, .65)';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(0, 0, 62, -Math.PI / 2, -Math.PI / 2 + tau * pct);
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    // Dynamic 1 / 2 / 3 engine flames aligned to the wooden rocket nozzles
    if (flight.mode === 'flying' || flight.mode === 'landing') {
        const nozzles = perks.engine[flight.engine].nozzles;
        const boostScale = flight.mode === 'landing' ? .55 : flight.boost > 0 ? 1.55 : 1;
        const flicker = reduced ? 1 : .86 + .24 * Math.sin(t * 42);
        ctx.save();
        ctx.translate(flight.x, flight.y);
        ctx.rotate(flight.tilt);
        for (const [i, nx] of nozzles.entries()) {
            const len = (36 + (flight.engine === 1 ? 8 : 0)) * boostScale * flicker;
            const outer = (flight.engine === 2 || flight.fever > 0)
                ? ['#ff5c93', '#5ee8d2', '#b37dff'][i % 3]
                : '#ff6426';
            const inner = flight.engine === 2 ? '#fff7b0' : '#ffea6b';
            ctx.fillStyle = outer;
            ctx.beginPath();
            ctx.moveTo(nx - 8.5, 53);
            ctx.lineTo(nx, 53 + len);
            ctx.lineTo(nx + 8.5, 53);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = inner;
            ctx.beginPath();
            ctx.moveTo(nx - 4.5, 53);
            ctx.lineTo(nx, 53 + len * .62);
            ctx.lineTo(nx + 4.5, 53);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }

    // Particles
    for (const p of flight.particles) {
        const alpha = Math.max(0, 1 - p.age / p.maxAge);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.shape === 'smoke') {
            ctx.fillStyle = '#eef5ff';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (1 + p.age * .9), 0, tau);
            ctx.fill();
        } else if (p.shape === 'ring') {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (1 + p.age * 2), 0, tau);
            ctx.stroke();
        } else if (p.shape === 'star' || p.shape === 'yuga') {
            drawStar(ctx, p.x, p.y, p.size, p.color, null);
        } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (1 - p.age * .4), 0, tau);
            ctx.fill();
        }
        ctx.restore();
    }

    // Interactive landing-party fireworks & confetti!
    if (flight.mode === 'landed') {
        for (const fw of flight.fireworks) {
            const alpha = clamp01(1 - fw.age / fw.maxAge);
            ctx.save();
            ctx.globalAlpha = alpha;
            for (const sp of fw.sparks) {
                drawStar(ctx, sp.x, sp.y, sp.size * (1 - fw.age * .4), sp.color, null);
            }
            ctx.restore();
        }
        for (const c of flight.confetti) {
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.rotate(reduced ? 0 : c.spin);
            ctx.fillStyle = c.color;
            ctx.fillRect(-c.size * .5, -c.size * .35, c.size, c.size * .7);
            ctx.restore();
        }
    }

    ctx.restore();
}
