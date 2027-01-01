// ABOUTME: Draw Bubble Bay's sunlit ocean, glossy wobbling bubbles and animated critters.
// ABOUTME: Reuse the same critter art for live swimmers, surprise bubbles and tray badges.

import {height} from './bay.js';

const tau = Math.PI * 2;

function starShape(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8;
        const len = i % 2 ? r * .36 : r;
        ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    }
    ctx.closePath();
    ctx.fill();
}

export function drawCritter(ctx, id, x, y, scale, dir, t, trick = 0, silhouette = false) {
    ctx.save();
    ctx.translate(x, y);
    if (trick > 0 && id !== 'crab') {
        ctx.rotate(Math.sin(trick * tau * 1.4) * .35 * dir);
    }
    const bounce = trick > 0 ? 1 + .14 * Math.sin(trick * tau * 2) : 1;
    ctx.scale(scale * dir * bounce, scale * bounce);

    const fill = c => silhouette ? '#226ca6' : c;
    const stroke = c => silhouette ? '#2d7fb8' : c;

    if (id === 'octopus') {
        // Wiggling tentacles
        ctx.strokeStyle = fill('#9c5bff');
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        for (let i = -2; i <= 2; i++) {
            const sway = Math.sin(t * 4.5 + i * 1.2) * 5;
            ctx.beginPath();
            ctx.moveTo(i * 6, 6);
            ctx.quadraticCurveTo(i * 10 + sway, 18, i * 11 - sway * .6, 25);
            ctx.stroke();
        }
        // Head
        ctx.fillStyle = fill('#b277ff');
        ctx.beginPath();
        ctx.arc(0, -3, 17, 0, tau);
        ctx.fill();
        if (!silhouette) {
            // Eyes & smile
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-5, -3, 4.5, 0, tau);
            ctx.arc(6, -3, 4.5, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#1b1742';
            ctx.beginPath();
            ctx.arc(-4, -3, 2.3, 0, tau);
            ctx.arc(7, -3, 2.3, 0, tau);
            ctx.fill();
            ctx.strokeStyle = '#4e1d8a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(.5, 2, 4.5, .15 * Math.PI, .85 * Math.PI);
            ctx.stroke();
            // Glass space helmet
            ctx.strokeStyle = '#9cf8ff';
            ctx.lineWidth = 2.6;
            ctx.fillStyle = '#9cf8ff26';
            ctx.beginPath();
            ctx.arc(0, -3, 22, 0, tau);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = '#ffffffaa';
            ctx.beginPath();
            ctx.arc(0, -3, 18, -2.5, -1.5);
            ctx.stroke();
        }
    } else if (id === 'fish') {
        // Thruster flame behind tail
        if (!silhouette) {
            const flame = 8 + Math.sin(t * 18) * 3;
            ctx.fillStyle = '#ffe55c';
            ctx.beginPath();
            ctx.moveTo(-22, -4);
            ctx.lineTo(-22 - flame, 0);
            ctx.lineTo(-22, 4);
            ctx.closePath();
            ctx.fill();
        }
        // Tail fin
        const wag = Math.sin(t * 7) * 4;
        ctx.fillStyle = fill('#ffd147');
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(-25, -11 + wag);
        ctx.lineTo(-25, 11 + wag);
        ctx.closePath();
        ctx.fill();
        // Rocket-fish body
        ctx.fillStyle = fill('#ff584d');
        ctx.beginPath();
        ctx.ellipse(0, 0, 21, 13, 0, 0, tau);
        ctx.fill();
        // Dorsal fin
        ctx.fillStyle = fill('#ffd147');
        ctx.beginPath();
        ctx.moveTo(-4, -12);
        ctx.lineTo(5, -21);
        ctx.lineTo(10, -11);
        ctx.closePath();
        ctx.fill();
        if (!silhouette) {
            ctx.fillStyle = '#fff5c4';
            ctx.fillRect(-6, -11, 5, 22);
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(10, -3, 4.4, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#1b1742';
            ctx.beginPath();
            ctx.arc(11.3, -3, 2.2, 0, tau);
            ctx.fill();
            ctx.strokeStyle = '#75151a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(12, 3, 4, .1 * Math.PI, .75 * Math.PI);
            ctx.stroke();
        }
    } else if (id === 'jelly') {
        const pulse = Math.sin(t * 4) * 2.5;
        // Ribbons
        ctx.strokeStyle = fill('#ff85cf');
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        for (let i = -2; i <= 2; i++) {
            ctx.beginPath();
            ctx.moveTo(i * 6, 4);
            ctx.quadraticCurveTo(i * 7 + Math.sin(t * 5 + i) * 5, 16, i * 6 - Math.sin(t * 5 + i) * 4, 26);
            ctx.stroke();
        }
        // Bell dome
        ctx.fillStyle = fill('#4bf1ff');
        ctx.beginPath();
        ctx.arc(0, 2, 19 + pulse * .4, Math.PI, 0);
        ctx.quadraticCurveTo(19, 10, 0, 8);
        ctx.quadraticCurveTo(-19, 10, -19 - pulse * .4, 2);
        ctx.fill();
        if (!silhouette) {
            // Disco dots
            for (const [dx, dy, c] of [[-9, -6, '#ffe55c'], [0, -10, '#ff79c6'], [9, -6, '#fff']]) {
                ctx.fillStyle = c;
                ctx.beginPath();
                ctx.arc(dx, dy, 2.6, 0, tau);
                ctx.fill();
            }
            ctx.fillStyle = '#172052';
            ctx.beginPath();
            ctx.arc(-5, 0, 2.3, 0, tau);
            ctx.arc(5, 0, 2.3, 0, tau);
            ctx.fill();
        }
    } else if (id === 'crab') {
        const wave = Math.sin(t * 7 + (trick > 0 ? 6 : 0)) * 5;
        // Legs
        ctx.strokeStyle = fill('#e66424');
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(side * 12, 4 + i * 3);
                ctx.lineTo(side * (23 + i * 2), 9 + i * 4 + (i % 2 ? wave * .3 : -wave * .3));
                ctx.stroke();
            }
            // Raised claws
            ctx.beginPath();
            ctx.moveTo(side * 14, -2);
            ctx.lineTo(side * 22, -13 + wave * .5);
            ctx.stroke();
            ctx.fillStyle = fill('#ff8538');
            ctx.beginPath();
            ctx.arc(side * 23, -15 + wave * .5, 6.5, .25 * Math.PI, 1.85 * Math.PI);
            ctx.lineTo(side * 23, -15 + wave * .5);
            ctx.fill();
        }
        // Body
        ctx.fillStyle = fill('#ff8538');
        ctx.beginPath();
        ctx.ellipse(0, 2, 18, 13, 0, 0, tau);
        ctx.fill();
        // Yellow construction hard hat!
        ctx.fillStyle = fill('#ffdb47');
        ctx.beginPath();
        ctx.arc(0, -7, 13, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(-16, -8, 32, 4);
        if (!silhouette) {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-6, 0, 4, 0, tau);
            ctx.arc(6, 0, 4, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#1b1742';
            ctx.beginPath();
            ctx.arc(-6, 0, 2, 0, tau);
            ctx.arc(6, 0, 2, 0, tau);
            ctx.fill();
            ctx.strokeStyle = '#73260b';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 4, 4.5, .15 * Math.PI, .85 * Math.PI);
            ctx.stroke();
        }
    } else if (id === 'seahorse') {
        // Curled body & snout
        ctx.strokeStyle = fill('#ffc73b');
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(2, -14);
        ctx.bezierCurveTo(-12, -4, 12, 8, -4, 20);
        ctx.quadraticCurveTo(-14, 24, -10, 14);
        ctx.stroke();
        // Head + snout
        ctx.fillStyle = fill('#ffd452');
        ctx.beginPath();
        ctx.arc(2, -14, 10, 0, tau);
        ctx.fill();
        ctx.fillRect(8, -16, 11, 5);
        // Back fin
        ctx.fillStyle = fill('#ff944d');
        ctx.beginPath();
        ctx.ellipse(-9, -1, 6, 9, -.3, 0, tau);
        ctx.fill();
        if (!silhouette) {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(5, -16, 3.6, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#1b1742';
            ctx.beginPath();
            ctx.arc(6, -16, 1.9, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#fff6b0';
            starShape(ctx, -12, 16, 6 + Math.sin(t * 6) * 1.5);
        }
    } else if (id === 'turtle') {
        const flap = Math.sin(t * 5) * 4;
        // Yellow submarine periscope!
        ctx.strokeStyle = fill('#ffe047');
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, -12);
        ctx.lineTo(-2, -25);
        ctx.lineTo(7, -25);
        ctx.stroke();
        // Flippers
        ctx.fillStyle = fill('#31b864');
        ctx.beginPath();
        ctx.ellipse(-10, 10 + flap * .5, 8, 5, -.4, 0, tau);
        ctx.ellipse(9, 10 - flap * .5, 9, 5, .4, 0, tau);
        ctx.fill();
        // Head
        ctx.beginPath();
        ctx.arc(20, 0, 8.5, 0, tau);
        ctx.fill();
        // Shell
        ctx.fillStyle = fill('#52d97c');
        ctx.beginPath();
        ctx.arc(-1, 4, 17, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        if (!silhouette) {
            ctx.strokeStyle = '#1d7d4a';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(-1, 4, 11, Math.PI, 0);
            ctx.stroke();
            ctx.fillStyle = '#9cf8ff';
            ctx.beginPath();
            ctx.arc(8, -25, 2.5, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(22, -2, 3.2, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#1b1742';
            ctx.beginPath();
            ctx.arc(23, -2, 1.7, 0, tau);
            ctx.fill();
        }
    } else if (id === 'narwhal') {
        const wag = Math.sin(t * 6) * 4;
        // Rainbow horn
        ctx.strokeStyle = fill('#ffd854');
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(16, -5);
        ctx.lineTo(35, -13);
        ctx.stroke();
        // Tail
        ctx.fillStyle = fill('#5cb2ff');
        ctx.beginPath();
        ctx.moveTo(-16, 2);
        ctx.lineTo(-27, -7 + wag);
        ctx.lineTo(-27, 9 + wag);
        ctx.closePath();
        ctx.fill();
        // Body
        ctx.fillStyle = fill('#7ccaff');
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 12.5, 0, 0, tau);
        ctx.fill();
        if (!silhouette) {
            ctx.fillStyle = '#dff5ff';
            ctx.beginPath();
            ctx.ellipse(2, 6, 13, 5.5, 0, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#ff94d8';
            starShape(ctx, 35, -13, 5.5 + Math.sin(t * 7) * 1.3);
            ctx.fillStyle = '#1b1742';
            ctx.beginPath();
            ctx.arc(11, -2, 2.5, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#ff9ac8';
            ctx.beginPath();
            ctx.arc(8, 3, 2.6, 0, tau);
            ctx.fill();
        }
    } else if (id === 'ray') {
        const flap = Math.sin(t * 4.5) * 6;
        // Tail
        ctx.strokeStyle = fill('#7b57eb');
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-16, 3);
        ctx.quadraticCurveTo(-26, 6, -33, 2 + flap * .3);
        ctx.stroke();
        // Wings
        ctx.fillStyle = fill('#9675ff');
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.quadraticCurveTo(2, -19 + flap, -18, 2);
        ctx.quadraticCurveTo(2, 20 - flap, 20, 0);
        ctx.fill();
        // Tiny teacup balanced on its head!
        ctx.fillStyle = fill('#fff4d2');
        ctx.fillRect(-3, -15, 11, 8);
        ctx.strokeStyle = stroke('#ff9a62');
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(9, -11, 3, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        if (!silhouette) {
            ctx.fillStyle = '#1b1742';
            ctx.beginPath();
            ctx.arc(10, -2, 2.3, 0, tau);
            ctx.arc(10, 4, 2.3, 0, tau);
            ctx.fill();
            // Steam curl
            ctx.strokeStyle = '#ffffffaa';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(2, -17);
            ctx.quadraticCurveTo(5 + Math.sin(t * 4) * 2, -22, 1, -26);
            ctx.stroke();
        }
    }
    ctx.restore();
}

export function renderBadge(canvas, id, found) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    drawCritter(ctx, id, w * .5, h * .53, w / 74, 1, 0, 0, !found);
}

function drawBubble(ctx, b, t, reduced) {
    const w = reduced ? 0 : Math.sin(t * 4.2 + b.phase) * .055 * b.wobble;
    const rx = b.r * (1 + w);
    const ry = b.r * (1 - w);
    ctx.save();
    ctx.translate(b.x, b.y);

    // Surprise bubbles glow gently with gold and show the critter inside.
    if (b.kind === 'surprise') {
        const glow = ctx.createRadialGradient(0, 0, b.r * .65, 0, 0, b.r * 1.35);
        glow.addColorStop(0, 'rgba(255, 224, 102, .38)');
        glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 1.35, 0, tau);
        ctx.fill();
        if (b.critter) {
            drawCritter(ctx, b.critter, 0, Math.sin(t * 3 + b.phase) * 2, b.r / 40, 1, reduced ? 0 : t, 0, false);
        }
    }

    // Translucent glossy soap body
    const fill = ctx.createRadialGradient(-rx * .28, -ry * .28, b.r * .08, 0, 0, Math.max(rx, ry));
    fill.addColorStop(0, 'rgba(255,255,255,.32)');
    fill.addColorStop(.55, `hsla(${b.hue}, 95%, 78%, .16)`);
    fill.addColorStop(.86, `hsla(${(b.hue + 68) % 360}, 95%, 76%, .42)`);
    fill.addColorStop(1, 'rgba(255,255,255,.78)');
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, tau);
    ctx.fill();

    // Iridescent rim
    ctx.lineWidth = b.kind === 'giant' ? 3 : 2;
    ctx.strokeStyle = b.kind === 'surprise'
        ? '#ffe57a'
        : b.kind === 'rainbow'
            ? `hsl(${(t * 140 + b.hue) % 360}, 100%, 80%)`
            : `hsla(${(b.hue + 20) % 360}, 100%, 88%, .85)`;
    ctx.stroke();

    if (b.kind === 'rainbow') {
        ctx.fillStyle = '#fff9c4';
        starShape(ctx, 0, 0, b.r * .36);
    }

    // Crisp specular shine crescent + bottom bounce dot
    ctx.fillStyle = 'rgba(255,255,255,.88)';
    ctx.beginPath();
    ctx.ellipse(-rx * .34, -ry * .34, rx * .21, ry * .11, -.65, 0, tau);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath();
    ctx.arc(rx * .36, ry * .34, Math.max(2, b.r * .08), 0, tau);
    ctx.fill();

    ctx.restore();
}

export function drawBay(ctx, bay, {reduced = false, wand = null} = {}) {
    const w = bay.width;
    const t = reduced ? 0 : bay.time;

    // Deep sunlit ocean gradient
    const water = ctx.createLinearGradient(0, 0, 0, height);
    water.addColorStop(0, '#1e88cf');
    water.addColorStop(.38, '#105ca3');
    water.addColorStop(.82, '#0b3570');
    water.addColorStop(1, '#08214c');
    ctx.fillStyle = water;
    ctx.fillRect(0, 0, w, height);

    // Gentle diagonal sunbeams
    ctx.save();
    for (let i = 0; i < 4; i++) {
        const bx = w * (.14 + i * .24) + Math.sin(t * .45 + i) * 16;
        const beam = ctx.createLinearGradient(bx, 0, bx + 48, height * .72);
        beam.addColorStop(0, 'rgba(175, 245, 255, .17)');
        beam.addColorStop(1, 'rgba(175, 245, 255, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(bx - 18, 0);
        ctx.lineTo(bx + 28, 0);
        ctx.lineTo(bx + 88, height * .74);
        ctx.lineTo(bx + 6, height * .74);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();

    // Subtle animated surface shimmer line
    ctx.strokeStyle = 'rgba(205, 252, 255, .36)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
        const sy = 10 + Math.sin(x * .03 + t * 2) * 3;
        if (x === 0) ctx.moveTo(x, sy);
        else ctx.lineTo(x, sy);
    }
    ctx.stroke();

    // Sandy sea floor
    ctx.fillStyle = '#d9b578';
    ctx.beginPath();
    ctx.moveTo(0, height * .90);
    ctx.quadraticCurveTo(w * .28, height * .86, w * .52, height * .90);
    ctx.quadraticCurveTo(w * .78, height * .94, w, height * .88);
    ctx.lineTo(w, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#efd29b';
    ctx.beginPath();
    ctx.moveTo(0, height * .93);
    ctx.quadraticCurveTo(w * .45, height * .89, w, height * .93);
    ctx.lineTo(w, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Swaying kelp along both sides
    const kelps = [
        [26, 130, '#22a684'], [52, 95, '#35c493'],
        [w - 28, 125, '#22a684'], [w - 54, 92, '#35c493']
    ];
    for (const [kx, kh, color] of kelps) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        const sway = Math.sin(t * 1.5 + kx * .05) * 14;
        ctx.beginPath();
        ctx.moveTo(kx, height * .94);
        ctx.quadraticCurveTo(kx + sway, height * .94 - kh * .5, kx - sway * .6, height * .94 - kh);
        ctx.stroke();
    }

    // Swimming freed critters
    for (const s of bay.swimmers) {
        drawCritter(ctx, s.id, s.x, s.y, .95, s.dir, t, s.trick, false);
    }

    // Swipe water-shimmer trail
    if (bay.trails.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < bay.trails.length; i++) {
            const prev = bay.trails[i - 1], cur = bay.trails[i];
            const alpha = Math.max(0, 1 - cur.age / .32) * .6;
            ctx.strokeStyle = `rgba(186, 250, 255, ${alpha})`;
            ctx.lineWidth = 10 * alpha + 2;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(cur.x, cur.y);
            ctx.stroke();
        }
        ctx.restore();
    }

    // Charging giant bubble at the whale's spout
    if (bay.charging) {
        drawBubble(ctx, {...bay.charging, kind: 'giant', phase: 0, wobble: 1.8}, t, reduced);
    }

    // Active bubbles
    for (const b of bay.bubbles) {
        drawBubble(ctx, b, t, reduced);
    }

    // Pop splash rings & droplets
    for (const burst of bay.bursts) {
        const p = burst.age / burst.maxAge;
        const alpha = Math.max(0, 1 - p);
        ctx.save();
        ctx.strokeStyle = `hsla(${burst.hue}, 100%, 88%, ${alpha * .9})`;
        ctx.lineWidth = Math.max(1, 3.5 * alpha);
        ctx.beginPath();
        ctx.arc(burst.x, burst.y, burst.r * (.7 + p * .85), 0, tau);
        ctx.stroke();
        for (const d of burst.drops) {
            ctx.fillStyle = `hsla(${d.hue}, 100%, 82%, ${alpha})`;
            if (d.star) starShape(ctx, d.x, d.y, d.size * (1.2 - p * .4));
            else {
                ctx.beginPath();
                ctx.arc(d.x, d.y, d.size * (1 - p * .5), 0, tau);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    // Keyboard wand focus ring
    if (wand) {
        ctx.save();
        ctx.strokeStyle = '#6cf6ff';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(wand.x, wand.y, 24, 0, tau);
        ctx.stroke();
        ctx.restore();
    }
}
