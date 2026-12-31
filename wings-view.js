// ABOUTME: Scroll the islands independently of steering, from a lagoon to the night sky.
// ABOUTME: Draw the plane, robot formation, projectiles and shield in flight coordinates.

const skies=[
    ['#14679d','#25cbc9','#4de1cb','#ffdf85','#53c472','#168855'],
    ['#754490','#ff9780','#ffb1a2','#ffeeb2','#ff8c48','#c55459'],
    ['#181640','#4c3a95','#6068db','#a4b9ff','#8854c8','#493299'],
    ['#133586','#3aafe8','#389cce','#89e9ff','#e6fdff','#6dbcf4'],
    ['#511646','#f45937','#ff743e','#ffba43','#9c3350','#50234d']
];

function oval(g,x,y,w,h,color) {
    g.beginPath();
    g.ellipse(x,y,w,h,0,0,Math.PI*2);
    g.fillStyle=color;
    g.fill();
}

function island(g,x,y,size,colors,angle) {
    g.save();
    g.translate(x,y);
    g.rotate(angle);
    g.scale(size,size);
    for(const [i,pad] of [22,10,6,0].entries()) {
        for(const [dx,dy,r] of [[0,0,45],[6,39,24],[-29,5,25],[16,-36,31]]) {
            oval(g,dx,dy,r+pad,r+pad,colors[2+i]);
        }
    }
    for(let i=0;i<13;i++) {
        const u=Math.sin(i*7)*27, v=Math.cos(i*4)*38;
        oval(g,u+1,v+3,9,9,'#18357450');
        oval(g,u,v,9,9,colors[4]);
        oval(g,u-2,v-3,5,4,'#faffbb60');
    }
    g.restore();
}

function peaks(g,x,y,size,colors,angle,ice) {
    g.save();
    g.translate(x,y);
    g.scale(size,size);
    g.rotate(angle);
    oval(g,0,0,72,89,colors[2]);
    oval(g,0,0,64,83,colors[3]);
    for(let i=0;i<8;i++) {
        g.rotate(Math.PI/4);
        g.fillStyle=colors[4+i%2];
        g.fill(new Path2D('M0 0 L-26 -62 L26 -62 Z'));
    }
    if(ice) {
        g.fillStyle='#fff';
        g.fill(new Path2D('M-27 -10L5 -53L25 -17L9 21Z'));
    } else {
        oval(g,0,0,29,26,'#351541');
        oval(g,0,4,24,19,'#ff4624');
        oval(g,-4,7,15,11,'#ffdd54');
    }
    g.restore();
}

function sky(g,game,reduced) {
    const {time,width,route,stage}=game;
    const region=route?2+route:Math.min(2,Math.floor(stage/2));
    const colors=skies[region];
    const t=reduced?0:time;
    const sea=g.createLinearGradient(0,0,0,560);
    sea.addColorStop(0,route && stage>=4?'#1b124a':colors[0]);
    sea.addColorStop(1,colors[1]);
    g.fillStyle=sea;
    g.fillRect(0,0,width,560);
    for(let i=0;i<160;i++) {
        const x=i*137.52%width,y=(i*i*31.7+t*49)%565;
        if(route) oval(g,x,y,1+i%3,2,route===1?'#ffffff80':'#ffce668a');
        else oval(g,x,y,region===2?1.5:3+i%6,1,'#ffffff42');
    }
    for(let i=0;i<6;i++) {
        const x=width*(i%2?.97:.025)+Math.cos(i*5)*31;
        const y=(i*189+190+t*48)%1134-120;
        const size=.85+.3*Math.sin(i*2);
        if(route) peaks(g,x,y,size,colors,i*.83,route===1);
        else island(g,x,y,size,colors,i*.83);
    }
    for(let i=0;i<5;i++) {
        const x=(i*.37%1)*width;
        const y=(i*167+t*84)%835-100;
        oval(g,x,y,58,15,'#ffffff32');
        oval(g,x-22,y-6,17,15,'#ffffff36');
        oval(g,x+9,y-12,24,21,'#ffffff33');
    }
}

// The owl and the ray tuck their wingtips together on the sheet.
const frames=[
    [0,0,400,400],[400,0,400,400],[0,400,400,400],[400,400,400,400],
    [0,145,505,374],[465,0,789,577],[0,740,469,400],[462,580,792,670]
];

function aircraft(g,image,id,x,y,w,tilt=0) {
    g.save();
    g.translate(x,y);
    g.rotate(tilt);
    oval(g,5,w*.23,w*.39,w*.19,'#15134340');
    const [sx,sy,sw,sh]=frames[id],h=w*sh/sw;
    if(id===4 || id===5) {
        g.beginPath();
        if(id===4) { g.moveTo(w*.3,-h/2); g.lineTo(w*.5,-h/2); g.lineTo(w*.5,0); }
        else { g.moveTo(-w*.5,0); g.lineTo(-w*.5,h/2); g.lineTo(-w*.26,h/2); }
        g.closePath();
        g.rect(-w/2,-h/2,w,h);
        g.clip('evenodd');
    }
    g.drawImage(image,sx,sy,sw,sh,-w/2,-h/2,w,h);
    g.restore();
}

function pickup(g,image,item,t) {
    const {x,y,power}=item;
    const radius=31+2*Math.sin(t*6);
    oval(g,x,y,radius,radius,'#fff4ac80');
    oval(g,x,y,27,27,'#29205a');
    oval(g,x,y,25,25,'#ffe833');
    oval(g,x,y,20,20,'#fef8dc');
    if(power==='wingman') {
        aircraft(g,image,0,x,y,44);
        return;
    }
    g.save();
    g.translate(x,y);
    if(power==='spread') {
        g.fillStyle='#9440db';
        for(const a of [-.55,0,.55]) {
            g.save();
            g.translate(0,10);
            g.rotate(a);
            g.fill(new Path2D('M-2 0V-17H-5L0 -25L5 -17H2V0Z'));
            g.restore();
        }
    } else if(power==='rapid') {
        g.fillStyle='#fb6726';
        g.fill(new Path2D('M1 -16H12L3 -3H12L-7 17L-3 3H-12Z'));
    } else {
        g.fillStyle='#197bed';
        g.fill(new Path2D('M0 -16L14 -10Q14 10 0 16Q-14 10 -14 -10Z'));
    }
    g.restore();
}

export function drawSky(g,game,image,reduced,skiesArt) {
    sky(g,game,reduced);
    const {x,y,shots,bolts,enemies,shield,grace,time}=game;
    for(const e of enemies) {
        const boss=e.kind==='boss';
        const w=boss?139:e.kind==='spinner'?62:57;
        const id=game.route && e.kind!=='spinner'?2+2*game.route+Number(boss):boss?3:e.kind==='spinner'?2:1;
        aircraft(g,id>=4?skiesArt:image,id,e.x,e.y,w,e.hit>0 && !reduced ? .12 : 0);
        if(boss || e.life<e.max) {
            g.fillStyle='#271940';
            g.fillRect(e.x-w*.43,e.y+w*.44,.86*w,7);
            g.fillStyle='#ffda55';
            g.fillRect(e.x-w*.43+1,e.y+w*.44+1,(.86*w-2)*e.life/e.max,5);
        }
    }
    for(const b of shots) {
        oval(g,b.x,b.y,6,13,'#fff08677');
        oval(g,b.x,b.y,3.6,10,'#ffd62e');
        oval(g,b.x,b.y-2,2.3,7,'#fffde6');
    }
    for(const b of bolts) {
        oval(g,b.x,b.y,10,10,'#5e144e');
        oval(g,b.x,b.y,8,8,'#ff437e');
        oval(g,b.x-1,b.y-2,4,4,'#ffc6ed');
    }
    if(!reduced) for(const p of game.sparks) {
        g.globalAlpha=1-p.age/.55;
        for(let i=0;i<11;i++) oval(g,p.x+Math.sin(i*3.4)*p.age*83,p.y+Math.cos(i*3.4)*p.age*83,4,4,p.color);
        g.globalAlpha=1;
    }
    for(const item of game.pickups) pickup(g,image,item,reduced?0:time);
    if(shield || grace) {
        oval(g,x,y,41,41,'#b1ffff56');
        g.strokeStyle=grace?'#ffeb90':'#a5ffff';
        g.lineWidth=3;
        g.stroke();
    }
    for(const side of [-1,1]) oval(g,x+side*18,y+17,3,13+(reduced?0:3*Math.sin(time*23)),'#fffbe987');
    for(const ship of game.escorts) {
        oval(g,ship.x,ship.y+14,3,11,'#86ffffcc');
        aircraft(g,image,0,ship.x,ship.y,42);
    }
    aircraft(g,image,0,x,y,78,reduced?0:Math.max(-.27,Math.min(.27,(game.aimX-x)*.004)));
}
