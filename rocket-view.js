// ABOUTME: Draw Rocket Lab's launch pad, sky-to-space layers, thruster plumes and planets.
// ABOUTME: Render crisp world badges for the passport bar using the same planet art.

import {height, perks, worlds} from './rocket.js';

const tau = Math.PI * 2;

function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
}

function mixHex(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t));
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
        // Space Donut Station with colorful sprinkles!
        ctx.fillStyle = '#1b1148';
        ctx.beginPath();
        ctx.arc(0, 0, r * .36, 0, tau);
        ctx.fill();
        const sprinkles = ['#ffe169', '#6ef5d6', '#fff', '#7cc7ff', '#ff5c8a'];
        for (let i = 0; i < 8; i++) {
            const a = (tau * i) / 8;
            ctx.save();
            ctx.rotate(a);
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
    const world = worlds[worldIndex];
    drawWorldIcon(ctx, world, w * .5, h * .52, w * .30);
    if (visited) {
        drawStar(ctx, w * .78, h * .22, w * .17, '#ffe04f', '#c95c16');
    }
}

export function drawFlight(ctx, flight, {reduced = false} = {}) {
    const w = flight.width;
    const t = reduced ? 0 : flight.time;
    const alt = flight.altitude / 100;

    // Sky transitions smoothly: Sunny Blue (0) -> Sunset Coral/Violet (0.45) -> Deep Space (0.75+)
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
    ctx.fillRect(0, 0, w, height);

    // Multi-layer stars fade in smoothly as we climb into space.
    const starAlpha = clamp01((alt - .2) / .45);
    if (starAlpha > 0) {
        const streak = !reduced && flight.boost > 0 && flight.mode === 'flying' ? 24 : 0;
        for (let i = 0; i < 72; i++) {
            const sx = ((i * .6180339 % 1) * w);
            const scroll = flight.mode === 'flying' ? flight.time * (28 + (i % 4) * 26) : 0;
            const sy = ((i * .381966 % 1) * height + (reduced ? 0 : scroll)) % height;
            const r = 1 + (i % 3) * .85;
            ctx.fillStyle = `rgba(255, 250, 224, ${starAlpha * (.55 + (i % 3) * .18)})`;
            if (streak) {
                ctx.fillRect(sx - r * .5, sy - streak, r, streak + r);
            } else {
                ctx.beginPath();
                ctx.arc(sx, sy, r, 0, tau);
                ctx.fill();
            }
        }
    }

    // Fluffy clouds in the lower sky
    if (alt < .58) {
        const cloudAlpha = clamp01(1 - (alt - .32) / .26);
        ctx.fillStyle = `rgba(255, 252, 245, ${cloudAlpha * .82})`;
        for (const c of flight.clouds) {
            for (const [ox, oy, r] of [[0, 0, c.size * .52], [-c.size * .42, 6, c.size * .38], [c.size * .42, 7, c.size * .36]]) {
                ctx.beginPath();
                ctx.arc(c.x + ox, c.y + oy, r, 0, tau);
                ctx.fill();
            }
        }
    }

    // Launch pad at ground level (countdown + first moments of liftoff)
    if (flight.mode === 'countdown' || alt < .14) {
        const drop = flight.mode === 'countdown' ? 0 : (alt / .14) * 240;
        const groundY = height * .84 + drop;
        ctx.fillStyle = '#53c46b';
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.quadraticCurveTo(w * .5, groundY - 22, w, groundY);
        ctx.lineTo(w, height + 260);
        ctx.lineTo(0, height + 260);
        ctx.closePath();
        ctx.fill();
        // Wooden/metal launch gantry base
        ctx.fillStyle = '#7b85a8';
        ctx.fillRect(w * .5 - 58, groundY - 12, 116, 16);
        ctx.fillStyle = '#ffd44d';
        ctx.fillRect(w * .5 - 48, groundY - 8, 96, 6);
    }

    // Destination world approaches ahead during the top of the climb!
    if (flight.mode === 'flying' && alt > .55) {
        const approach = (alt - .55) / .45;
        const r = 24 + approach * 76;
        const py = lerp(-40, height * .18, approach);
        drawWorldIcon(ctx, flight.world, w * .5, py, r);
    }

    // Curved planet surface rising for touchdown and landed party!
    if (flight.mode === 'landing' || flight.mode === 'landed') {
        const p = flight.mode === 'landed' ? 1 : flight.landingProgress;
        const topY = lerp(height + 40, height * .76, p);
        ctx.fillStyle = flight.world.surface;
        ctx.beginPath();
        ctx.ellipse(w * .5, topY + 220, w * .85, 250, 0, Math.PI, tau);
        ctx.fill();
        ctx.fillStyle = flight.world.accent;
        for (const [ox, oy, rx, ry] of [[-.28, 36, 34, 12], [.24, 48, 42, 14], [0, 74, 28, 10]]) {
            ctx.beginPath();
            ctx.ellipse(w * .5 + ox * w, topY + oy, rx, ry, 0, 0, tau);
            ctx.fill();
        }
        if (flight.mode === 'landed') {
            // Plant a celebratory flag beside the landed rocket!
            const fx = w * .5 + 68, fy = topY + 6;
            ctx.strokeStyle = '#fff5d9';
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(fx, fy);
            ctx.lineTo(fx, fy - 58);
            ctx.stroke();
            ctx.fillStyle = perks.cabin[flight.cabin].color;
            ctx.beginPath();
            ctx.moveTo(fx + 2, fy - 58);
            ctx.lineTo(fx + 44, fy - 46 + Math.sin(t * 5) * 3);
            ctx.lineTo(fx + 2, fy - 33);
            ctx.closePath();
            ctx.fill();
            drawStar(ctx, fx + 16, fy - 45, 7, '#fff7b0', null);
        }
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

    // Goofy friendly space rocks (with silly eyes!)
    for (const rock of flight.rocks) {
        ctx.save();
        ctx.translate(rock.x, rock.y);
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
        // Cute surprised/goofy eyes
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-7, -3, 5, 0, tau);
        ctx.arc(7, -3, 5, 0, tau);
        ctx.fill();
        ctx.fillStyle = '#1b1742';
        ctx.beginPath();
        ctx.arc(-6, -3, 2.5, 0, tau);
        ctx.arc(8, -3, 2.5, 0, tau);
        ctx.fill();
        ctx.strokeStyle = '#332557';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 6, 4.5, 0, Math.PI);
        ctx.stroke();
        ctx.restore();
    }

    // Nose perk visual aura around the rocket during flight
    if (flight.mode === 'flying') {
        ctx.save();
        ctx.translate(flight.x, flight.y);
        if (flight.nose === 1) {
            // Yellow Antenna Nose: pulsing star-magnet field!
            const pulse = reduced ? 1 : .92 + .12 * Math.sin(t * 7);
            ctx.strokeStyle = 'rgba(255, 224, 92, .45)';
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 8]);
            ctx.beginPath();
            ctx.arc(0, 0, 74 * pulse, 0, tau);
            ctx.stroke();
        } else if (flight.nose === 2) {
            // Striped Teal Nose: shimmering bubble shield!
            const shield = ctx.createRadialGradient(0, 0, 32, 0, 0, 66);
            shield.addColorStop(0, 'rgba(92, 245, 228, .04)');
            shield.addColorStop(.82, 'rgba(92, 245, 228, .22)');
            shield.addColorStop(1, 'rgba(196, 255, 250, .62)');
            ctx.fillStyle = shield;
            ctx.beginPath();
            ctx.arc(0, 0, 66, 0, tau);
            ctx.fill();
        }
        ctx.restore();
    }

    // Dynamic engine flames (1 single / 2 twin / 3 rainbow plasma) directly under the rocket!
    if (flight.mode === 'flying' || flight.mode === 'landing') {
        const nozzles = perks.engine[flight.engine].nozzles;
        const boostScale = flight.mode === 'landing' ? .55 : flight.boost > 0 ? 1.55 : 1;
        const flicker = reduced ? 1 : .86 + .24 * Math.sin(t * 42);
        ctx.save();
        ctx.translate(flight.x, flight.y);
        ctx.rotate(flight.tilt);
        for (const [i, nx] of nozzles.entries()) {
            const len = (36 + (flight.engine === 1 ? 8 : 0)) * boostScale * flicker;
            const outer = flight.engine === 2
                ? ['#ff5c93', '#5ee8d2', '#b37dff'][i]
                : '#ff6426';
            const inner = flight.engine === 2 ? '#fff7b0' : '#ffea6b';
            ctx.fillStyle = outer;
            ctx.beginPath();
            ctx.moveTo(nx - 9, 53);
            ctx.lineTo(nx, 53 + len);
            ctx.lineTo(nx + 9, 53);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = inner;
            ctx.beginPath();
            ctx.moveTo(nx - 5, 53);
            ctx.lineTo(nx, 53 + len * .62);
            ctx.lineTo(nx + 5, 53);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }

    // Particles (smoke, sparks, pilot cheer shapes)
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

    // Confetti on planet landing!
    if (flight.mode === 'landed') {
        for (const c of flight.confetti) {
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.rotate(reduced ? 0 : c.spin);
            ctx.fillStyle = c.color;
            ctx.fillRect(-c.size * .5, -c.size * .35, c.size, c.size * .7);
            ctx.restore();
        }
    }
}

function clamp01(v) {
    return Math.max(0, Math.min(1, v));
}
