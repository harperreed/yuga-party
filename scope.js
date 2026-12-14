// ABOUTME: Render the hull survey and sector plot on a monochrome vector scope.
// ABOUTME: The hull uses an orthographic projection of modular construction barges.

import { sectors } from './fleet.js';

function line(ctx, points) {
    ctx.beginPath();
    points.forEach(([x,y]) => ctx.lineTo(x,y));
    ctx.stroke();
}

function hull(ctx, w, h, angle, model) {
    const scale = Math.min(w / 14, h / 8);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    function point(x,y,z) {
        const depth = x * sin + z * cos;
        return [w/2 + (x * cos - z * sin) * scale, h * .57 - (y - .44 * depth) * scale];
    }
    function box(x, y, z, length, height, width) {
        const face = dy => [[0,0],[length,0],[length,width],[0,width],[0,0]].map(
            ([a,b]) => point(x + a, y + dy, z + b));
        const base = face(0), roof = face(height);
        line(ctx, base);
        line(ctx, roof);
        for (let i = 0; i < 4; i++) line(ctx, [base[i],roof[i]]);
    }
    // Paired girders carry modular freight bins and the gantry.
    box(-4.8,-.6,-1.5,9.6,1.1,3);
    for (const side of [-1,1]) {
        box(-5,-.72,1.9*side-.35,9,.85,.7);
        box(-5.7,-.82,1.9*side-.5,1,1.1,1);
        for (let i = 0; i < 5; i++) {
            box(-2.8 + i*1.46,.5,side*.77-.64,1.3,.55+((i+model)%3)*.22,1.28);
        }
        for (const x of [-3.6,1.15]) box(x,-1.05,side*1.6-.15,.22,2.7,.3);
    }
    box(-4.6,.5,-1,1.5,1.48,2);
    box(-4.8,1.98,-1.32,1.9,.48,2.64);
    box(-4,2.46,-.09,.12,1.22,.18);
    box(1.1,1.65,-1.8,.38,.32,3.6);
    line(ctx,[point(1.25,1.97,0),point(3,3.02,0),point(5,2.35,0),point(1.25,1.97,0)]);
    line(ctx,[point(5,2.35,0),point(5,.5,0)]);
}

function chart(ctx, w, h, state, now) {
    const pos = i => [w*sectors[i].x/100,h*sectors[i].y/100];
    ctx.setLineDash([4,5]);
    line(ctx,[0,2,4,1,5,3,0].map(pos));
    ctx.setLineDash([]);
    ctx.font = Math.max(16, Math.min(25, w/19)) + 'px VT323,monospace';
    sectors.forEach((sector, i) => {
        const [x,y] = pos(i);
        ctx.beginPath();
        ctx.arc(x,y,6,0,2*Math.PI);
        ctx.stroke();
        ctx.fillText(String(i+1),x+10,y+5);
    });
    state.ships.forEach((ship,i) => {
        const [x,y] = pos(ship.at);
        let a = x, b = y;
        const task = ship.task;
        if (task?.kind === 'GO') {
            const [u,v] = pos(task.to);
            line(ctx,[[x,y],[u,v]]);
            const pct = Math.min(1, (now-task.start)/(task.end-task.start));
            a += (u-x)*pct;
            b += (v-y)*pct;
        }
        if (state.active === i) ctx.strokeRect(a-15,b-15,30,30);
        ctx.fillRect(a-3,b-3,6,6);
    });
}

function crane(ctx, w, h, state, fall) {
    const step = Math.min(w/5.5, h/4);
    const size = step*.83;
    const height = step*.52;
    const x = i => w/2 + (i-2)*step;
    const base = h*.91;
    const top = base - 3.35*step;
    function crate(center, y) {
        const a = center - size/2, b = center + size/2;
        ctx.strokeRect(a, y, size, height);
        line(ctx, [[a,y],[b,y+height],[b,y],[a,y+height]]);
    }
    for (const y of [top,top+step*.14,base]) line(ctx,[[x(-.5),y],[x(4.5),y]]);
    for (let i = 0; i < 10; i++) {
        const start = x(-.5 + i*.5);
        line(ctx, [[start,top],[start+.25*step,top+.14*step],[start+.5*step,top]]);
    }
    const hook = x(state.crane);
    ctx.fillRect(hook-step*.28,top-.04*step,.56*step,.26*step);
    line(ctx, [[hook,top],[hook,top+step*.45]]);
    if (fall >= 1) crate(hook,top+step*.45);
    ctx.fillRect(hook-size/2,base,size,step*.07);
    state.bays.forEach((n,i) => {
        if (i === state.crane && fall < 1) {
            n = (n || 4) - 1;
            const start = top + step*.45;
            crate(hook, start + (base-(n+1)*step*.56-start)*fall*fall);
        }
        for (let j = 1; j <= n; j++) crate(x(i),base-j*step*.56);
    });
}

export function drawScope(canvas, state, now, motion) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio);
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
        canvas.width = Math.round(w*dpr);
        canvas.height = Math.round(h*dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.strokeStyle = ctx.fillStyle = getComputedStyle(canvas).color;
    ctx.globalAlpha = .14;
    for (let x = w/2 % 26; x < w; x += 26) line(ctx,[[x,0],[x,h]]);
    for (let y = h/2 % 26; y < h; y += 26) line(ctx,[[0,y],[w,y]]);
    ctx.globalAlpha = .88;
    if (canvas.dataset.plot === 'chart') chart(ctx,w,h,state,now);
    else if (canvas.dataset.plot === 'crane') {
        const elapsed = now - Number(canvas.dataset.drop || 0);
        crane(ctx,w,h,state,motion ? Math.min(1, elapsed/480) : 1);
    }
    else hull(ctx,w,h,.56 + (motion ? Math.sin(now/4100)*.27 : 0),state.active);
}
