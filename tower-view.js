// ABOUTME: Project studded bricks, windows and the crane into a turnable toy skyline.
// ABOUTME: Follow the roof through daylight, sunset, the stars and a view of the whole tower.

import {drawVisitor} from './tower-visitors.js';

export const brace = 10;
export const interval = 30;
const worlds = [
    ['Sky',207], ['Earth',210], ['Moon',224], ['Mars',11], ['Jupiter',29],
    ['Saturn',46], ['Neptune',223], ['Venus',38], ['Mercury',21], ['Uranus',176]
];
const names = ['Bubble','Jelly','Pepper','Disco','Marble','Toffee','Pickle','Rainbow'];
export function worldAt(n) {
    const id=Math.floor(n/interval);
    const [name,hue]=worlds[id] || [names[id%names.length]+' '+(id-worlds.length+1),id*137%360];
    return {id,name,hue};
}

function planet(g,w,h,n,time) {
    const {id,hue}=worldAt(n);
    const r=Math.min(w,h)*(.16+.05*Math.sin(Math.PI*(n%interval)/interval));
    const x=w*.88, y=h*(.40+.24*(n%interval)/interval);
    const grayscale=id===2 || id===8;
    const paint=(l,shift=0)=>'hsl('+(hue+shift)+' '+(grayscale?12:83)+'% '+l+'%)';
    g.save();
    g.translate(x,y);
    g.rotate(-.31+Math.sin(id)*.24);
    const ring=id===5 || id===9 || (id>=10 && id%3===1);
    function band(start) {
        g.beginPath();
        g.ellipse(0,0,1.6*r,.28*r,0,start,start+Math.PI);
        g.lineWidth=r*.135; g.strokeStyle=paint(84,8); g.stroke();
    }
    if (ring) band(Math.PI);
    oval(g,0,0,r*1.06,r*1.06,'#b9ebff55');
    g.save();
    oval(g,0,0,r,r,paint(grayscale?78:60));
    g.clip();
    if (id===1) {
        for(let i=0;i<8;i++) {
            const a=i*2.6+time*.065;
            oval(g,r*Math.sin(a),r*Math.cos(i*4)*.74,r*.45,r*.22,'#63d885');
        }
        for(let i=-2;i<=2;i++) oval(g,r*Math.cos(i*15),r*i*.33,r*.63,r*.045,'#ffffffc7');
    } else if(grayscale || id===3 || (id>=10 && id%2===0)) {
        for(let i=0;i<13;i++) {
            const a=i*2.4+id, d=r*.27*Math.sqrt(i), size=r*(.05+i%4*.038);
            oval(g,d*Math.cos(a),d*Math.sin(a)+size*.18,size,size,paint(83));
            oval(g,d*Math.cos(a),d*Math.sin(a),size,size,paint(44,id>9?i*24:0));
        }
        if(id===3) oval(g,0,-r,r*.68,r*.16,'#ffe0cd');
    } else {
        for(let i=-5;i<6;i++) box(g,-r,r*i*.19,r*2,r*(.03+(i+5)%3*.045),paint(72+i%3*6,i*3));
        if(id===4 || id===6) oval(g,-r*.38,r*.26,r*.35,r*.14,id===4?'#d34821':'#2343af');
    }
    const shade=g.createRadialGradient(-r*.53,-r*.55,0,-r*.42,-r*.46,r*1.49);
    shade.addColorStop(0,'#ffffff60'); shade.addColorStop(.58,'#30166a00'); shade.addColorStop(1,'#130f55a0');
    box(g,-r,-r,2*r,2*r,shade);
    g.restore();
    if (ring) band(0);
    g.restore();
}

const colors = {
    home:['#ff5441','#b82641','#ff8971'], garden:['#47c968','#138765','#8dec76'],
    reef:['#368aff','#2546b8','#63cbff'], lobby:['#ffb31d','#dc6919','#ffe66b'],
    lawn:['#76c43a','#479638','#a8e854']
};
const clamp = x => Math.min(1,Math.max(0,x));
const smooth = x => clamp(x)**2*(3-2*clamp(x));

function box(g,x,y,w,h,color,r=0) {
    g.fillStyle=color;
    if (!r) return g.fillRect(x,y,w,h);
    g.beginPath();
    g.roundRect(x,y,w,h,r);
    g.fill();
}
function oval(g,x,y,w,h,color) {
    g.beginPath();
    g.ellipse(x,y,w,h,0,0,2*Math.PI);
    g.fillStyle=color;
    g.fill();
}
function shape(g,color,...points) {
    g.beginPath();
    for (const [x,y] of points) g.lineTo(x,y);
    g.closePath();
    g.fillStyle=color;
    g.fill();
}
function star(g,x,y,r,color) {
    shape(g,color,...Array.from({length:10},(_,i)=>{
        const a=i*Math.PI/5, d=i%2?r*.48:r;
        return [x+Math.sin(a)*d,y-Math.cos(a)*d];
    }));
}
function fade(g,y,h,a,b) {
    const gradient=g.createLinearGradient(0,y,0,y+h);
    gradient.addColorStop(0,a);
    gradient.addColorStop(1,b);
    return gradient;
}

function sky(g,w,h,n,time,angle) {
    box(g,0,0,w,h,fade(g,0,h,'#319dfb','#bdf6ff'));
    g.globalAlpha=smooth((n-3)/8);
    box(g,0,0,w,h,fade(g,0,h,'#7650c5','#ffb675'));
    const night=smooth((n-8)/10);
    g.globalAlpha=night;
    box(g,0,0,w,h,fade(g,0,h,'#0e1147','#3d278c'));
    if(n>8) {
        const hue=worldAt(n).hue;
        for(let i=0;i<3;i++) {
            const x=w*(.5+.55*Math.sin(n*.09+i*2)),y=h*(.42+.33*Math.cos(i*3+n*.1));
            const mist=g.createRadialGradient(x,y,0,x,y,Math.min(w,h)*.75);
            mist.addColorStop(0,'hsla('+(hue+i*63)+' 97% 61% / .57)');
            mist.addColorStop(1,'#5422ff00');
            box(g,0,0,w,h,mist);
        }
    }
    for(let i=0;i<110;i++) {
        const x=(i*.618%1)*w,y=(i*i*.341+n*.018)%1*h;
        if(i%9===0) star(g,x,y,3+Math.sin(time+i),'#fff9be');
        else oval(g,x,y,1.3,1.3,'white');
    }
    if(n>=interval) planet(g,w,h,n,time);
    else if(n>13) {
        for(let i=0;i<3;i++) {
            const r=Math.min(w,h)*(.047+i*.013),x=w*(i===0?.15:.89),y=h*(.24+i*.22+.09*Math.sin(n*.2+i));
            oval(g,x,y,r,r,fade(g,y-r,r*2,'#fff599',['#eb557c','#6655fc','#52ebd3'][i]));
        }
    }
    g.globalAlpha=1-night;
    const sun=Math.min(w,h)*.082;
    oval(g,w*.81,h*(.21+n*.027),sun*1.24,sun*1.24,'#fff8d54d');
    oval(g,w*.81,h*(.21+n*.027),sun,sun,'#fff186');
    for(let i=0;i<9;i++) {
        const size=Math.min(w,h)*(.033+i%3*.013);
        const x=((i*.385+time*.012) % 1)*(w+size*6)-size*3;
        const y=(i*.273+.16+n*.067)%1*h;
        box(g,x-size*2.2,y,size*4.4,size*.82,'#ffffffbb',size);
        oval(g,x-size*.8,y,size*.79,size*.7,'#ffffffbb');
        oval(g,x+size*.44,y,size,size,'#ffffffbb');
    }
    g.globalAlpha=1;
    const base=h*(.92+n*.092);
    if (base<h*1.55) {
        for(let row=0;row<2;row++) {
            const unit=h*(.08+row*.05);
            for(let i=-1;i<w/unit+2;i++) {
                const x=i*unit-unit*.23*Math.sin(angle+row);
                const y=base-h*(.2+.13*Math.sin(i*17+row)+.12*(1-row));
                box(g,x,y,unit*.92,h,row?'#579cc5':'#86c9e4',unit*.08);
                box(g,x+unit*.72,y,unit*.2,h,'#423e8b22');
                for(let k=0;k<6;k++) for(let j=1;j<4;j++)
                    box(g,x+j*unit*.19,y+(k+.7)*unit*.29,unit*.1,unit*.15,'#cefbff99');
            }
        }
        box(g,0,base-h*.09,w,h*.3,'#78d9b5');
        box(g,0,base-h*.04,w,h*.09,'#516084');
        for(let i=0;i<w;i+=42) box(g,i,base,20,3,'#ffea98');
    }
    if (n<1) {
        const y=h*(.28+.045*Math.sin(time*.65));
        oval(g,w*.13,y,18,22,'#fd4a64');
        oval(g,w*.13,y,9,22,'#ffdb44');
        box(g,w*.13-6,y+23,12,9,'#9b4f38',2);
    }
}

// Each visible wall gets its own local coordinates, measured in studs.
function wall(g,span,room,index) {
    for(let j=0;j<span/2;j++) {
        g.save();
        g.translate(j*2+.21,.26);
        box(g,0,0,1.58,1.08,'#17235299',.12);
        box(g,.07,.09,1.44,.91,room==='reef'?'#21e1ef':'#235393',.1);
        box(g,.13,.15,1.32,.75,fade(g,.15,.78,'#3089d1','#9df6ff'),.07);
        if(index>=10) {
            const tint=(index*61+j*21)%360;
            box(g,.13,.15,1.32,.75,'hsl('+tint+' 64% 29%)',.07);
            star(g,.36,.32,.1,'#fffbd6');
            if(index>=20 && j===1) {
                oval(g,.79,.55,.42,.45,'#ffffffd4');
                oval(g,.79,.54,.36,.35,'hsl('+tint+' 99% 68%)');
                for(const x of [.65,.93]) oval(g,x,.54,.065,.09,'#292045');
                g.restore();
                continue;
            }
        }
        if (room==='reef') {
            const x=.72+(index+j)%2*.19;
            shape(g,'#ff9935',[x-.2,.56],[x-.51,.32],[x-.51,.78]);
            oval(g,x,.55,.36,.23,'#ffb836');
            oval(g,x+.17,.51,.05,.06,'#242151');
            oval(g,x+.44,.29,.07,.07,'white');
        } else if(room==='garden') {
            box(g,.35,.74,.88,.25,'#ff8851',.045);
            for(const dx of [-.22,0,.22]) oval(g,.79+dx,.56,.18,dx?.22:.36,'#9efa66');
            oval(g,.79,.36,.12,.12,'#ff5371');
        } else if(room==='lobby' && j===1) {
            box(g,.1,.14,1.38,1.25,'#263867',.04);
            box(g,.74,.22,.08,1.16,'#fff9df');
        } else if((j+index)%3===1) {
            oval(g,.79,.55,.39,.38,'#ffdc64');
            for(const x of [.65,.93]) oval(g,x,.54,.045,.065,'#292045');
            oval(g,.79,.69,.1,.05,'#ab303b');
            box(g,.35,.86,.88,.14,'#ff6261',.05);
        } else {
            box(g,.76,.09,.08,.91,'#f0fcff');
            shape(g,'#ffffff88',[.12,.55],[.45,.17],[.67,.17],[.12,.8]);
        }
        box(g,-.05,1.02,1.68,.1,'#fff9da',.03);
        g.restore();
    }
}

function model(g,angle,scale,center,base,pitch,floor,tap) {
    const c=Math.cos(angle),s=Math.sin(angle);
    const depth=(x,z)=>z*c-x*s;
    const p=(x,y,z)=>[center+(x*c+z*s)*scale,base+(depth(x,z)*pitch-y)*scale];
    function brick(x,y,w,h,d,room,studs,index) {
        const [front,side,top]=colors[room];
        const left=x-w/2,right=x+w/2,end=d/2;
        const near=s>0?left:right, edge=c>0?end:-end;
        const a=p(left,y+h,edge),b=p(right,y+h,edge);
        const l=p(near,y+h,-end),r=p(near,y+h,end);
        function face(from,to,span,paint) {
            if(from[0]>to[0]) [from,to]=[to,from];
            if(to[0]-from[0]<.3) return;
            g.save();
            g.transform((to[0]-from[0])/span,(to[1]-from[1])/span,0,scale,...from);
            // Test the same projected walls the child sees, including the tower's lean.
            if(tap && index!==undefined) {
                g.beginPath();
                g.rect(0,0,span,h);
                if(g.isPointInPath(tap.x,tap.y)) tap.floor=index;
            }
            box(g,0,0,span,h,paint);
            box(g,0,0,span,.06,'#ffffff65');
            box(g,0,h-.08,span,.08,'#171c5050');
            if (index!==undefined && scale>5) wall(g,span,room,index);
            if (index && index%brace===0) {
                box(g,-.08,h-.26,span+.16,.28,'#fc9e20');
                box(g,-.08,h-.26,span+.16,.1,'#fff689');
            }
            if(index===floor) {
                g.lineWidth=.15;
                g.strokeStyle='#fff36b';
                g.strokeRect(0,0,span,h);
            }
            g.restore();
        }
        face(a,b,w,front);
        face(l,r,d,side);
        shape(g,top,a,b,p(right,y+h,-edge),p(left,y+h,-edge));
        if(tap && index!==undefined && g.isPointInPath(tap.x,tap.y)) tap.floor=index;
        if (!studs || scale<5) return;
        const dots=[];
        for(let i=left+.5;i<right;i++) for(let j=.5-end;j<end;j++)
            dots.push({point:p(i,y+h,j),z:depth(i,j)});
        for(const {point:[u,v]} of dots.sort((a,b)=>a.z-b.z)) {
            const radius=.31*scale;
            oval(g,u,v+.025*scale,radius*1.1,radius*pitch,'#15154040');
            oval(g,u,v,radius,radius*pitch,side);
            box(g,u-radius,v-.17*scale,radius*2,.17*scale,front);
            oval(g,u,v-.17*scale,radius,radius*pitch,top);
            oval(g,u-.08*scale,v-.21*scale,radius*.55,radius*.14,'#fff8');
        }
    }
    return {brick,p};
}

function crane(g,w,h,x,y,scale) {
    const rail=h*.026, unit=Math.min(scale,32);
    box(g,0,0,w,rail,'#ffa91b');
    for (let u=-18;u<w;u+=24)
        shape(g,'#af530e',[u,0],[u+6,0],[u+18,rail],[u+12,rail]);
    box(g,0,rail,w,3,'#58385e');
    box(g,x-2,rail,4,y-rail,'#263259');
    box(g,x-unit,0,unit*2,rail+9,'#343354',5);
    box(g,x-unit+3,2,unit*2-6,rail+2,'#ffbf14',3);
    for(const sign of [-1,1]) {
        g.strokeStyle='#263056';
        g.lineWidth=Math.max(2,unit*.09);
        g.beginPath();
        g.moveTo(x,y);
        g.lineTo(x+sign*scale*2,y+1.35*scale);
        g.stroke();
    }
    oval(g,x,y,unit*.31,unit*.31,'#232247');
    oval(g,x,y,unit*.2,unit*.2,'#ffcc25');
}

const height=1.65;
export function towerCamera(w,h,rise,floor=null) {
    const stack=(rise+1)*height;
    let pitch=.36+.145*Math.sin(rise*.146+.2);
    let scale=Math.min(w/14,h/15);
    let base=Math.max(h*.835,h*.59+stack*scale);
    if(floor!==null) {
        // Fit short towers. On long ones, follow the lift and stop at either end.
        pitch=.29;
        scale=Math.min(w/16,h/12,Math.max(Math.min(w/18,h/22),h*.79/(stack+5)));
        const ground=h-3.6*scale;
        const roof=Math.max(ground,stack*scale+h*.17+1.5*scale);
        base=Math.min(roof,Math.max(ground,h*.5+(floor+.5)*height*scale));
    }
    const step=height*scale;
    return {base,scale,pitch,step,first:Math.max(0,Math.floor((base-h)/step)-4),
        end:Math.min(Math.ceil(rise),Math.ceil(base/step)+3)};
}

// Sample the whole building once when the lift opens, even at six figures.
export function drawGuide(canvas,floors) {
    const g=canvas.getContext('2d'), h=canvas.height;
    for(let y=0;y<h;y++) {
        const floor=floors[Math.floor(y*floors.length/h)];
        const [front,side]=colors[floor?.room || 'lobby'];
        box(g,0,h-y-1,canvas.width,1,front);
        box(g,0,h-y-1,canvas.width*.28,1,side);
    }
}

export function drawTower(g,{tower,trick,room,angle,floor,time,offset,flash,reduced},point) {
    const canvas=g.canvas, w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w || !h) return;
    const density=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(w*density) || canvas.height!==Math.round(h*density)) {
        canvas.width=Math.round(w*density);
        canvas.height=Math.round(h*density);
    }
    g.setTransform(density,0,0,density,0,0);
    const tour=floor!==null;
    const {floors}=tower;
    const falling=tour ? 0 : tower.falling, wreck=tour ? null : tower.wreck;
    const n=floors.length, count=falling?n-1:n;
    const tumble= wreck && !reduced ? (wreck.floors.length-1)*(1-smooth(wreck.progress)) : 0;
    const rise=n-smooth(falling)+tumble;
    const {base,scale,pitch,first,end}=towerCamera(w,h,rise,floor);
    const mid=w/2;
    const turn=angle+.76*Math.sin(rise*.067);
    const tap=point && {x:point.x*density,y:point.y*density};
    const {brick,p}=model(g,turn,scale,mid,base,pitch,floor,tap);
    sky(g,w,h,floor??rise,time,turn);
    if (base<h+4*scale) {
        oval(g,mid,base+.8*scale,scale*6.6,scale*1.8,'#28245733');
        brick(0,-.62,10,.62,8,'lawn',true);
        brick(0,0,6,height,4,'lobby',!count,0);
    }
    const shift=f=>Math.sign(f.offset);
    const loose=count-count%brace;
    const roof=base-(count+1)*height*scale;
    const lean=tower.lean;
    g.save();
    for(let j=first;j<Math.min(count,end);j++) {
        if (lean && j===Math.max(first,loose)) {
            const pivot=base-(loose+1)*height*scale;
            g.translate(mid,pivot);
            g.rotate(lean*.038);
            g.translate(-mid,-pivot);
        }
        const f=floors[j], top=j===count-1 || shift(f)!==shift(floors[j+1]);
        brick(shift(f),(j+1)*height,6,height,4,f.room,top,j+1);
    }
    if(tour && roof>-scale) {
        const [x,y]=p(count?shift(floors[count-1]):0,(count+1)*height,0);
        const flag=Math.min(1.8*scale,h*.12);
        box(g,x-1.5,y-flag,3,flag,'#fffde3');
        shape(g,'#ff315a',[x,y-flag],[x+flag*.72,y-flag*.77],[x,y-flag*.52]);
    }
    g.restore();
    if(tour) {
        drawVisitor(g,w,h,floor,time,trick,reduced);
        return tap?.floor;
    }
    if(wreck) {
        const t=reduced ? .46 : wreck.progress;
        const pivot=roof+height*scale;
        g.save();
        g.translate(mid+wreck.side*t*t*w*.6,pivot+t*t*h);
        g.rotate(wreck.side*t*1.85);
        g.translate(-mid,-pivot);
        for(const [i,f] of wreck.floors.entries())
            brick(shift(f)+wreck.side*i*t,(count+i+1)*height,6,height,4,f.room,true,count+i+1);
        g.restore();
    } else {
        const moving=falling?floors.at(-1):null;
        const aim=moving?moving.offset:offset;
        const t=falling?1-falling:0;
        const drop=t*t;
        const start=h*.27+scale*.8;
        const y=start+(roof-start)*drop;
        const x=moving?aim*6+(shift(moving)-aim*6)*smooth(t*1.5):aim*6;
        const worldY=(base-y)/scale;
        const [cx,cy]=p(x,worldY+height,0);
        if (!moving) {
            const aligned=Math.abs(aim)<=.16;
            g.setLineDash([6,7]);
            g.lineWidth=3;
            g.strokeStyle=aligned?'#fff9a4':'#ffffff99';
            g.beginPath();
            g.moveTo(mid,start+scale);
            g.lineTo(mid,roof-scale*.3);
            g.stroke();
            g.setLineDash([]);
            const marker=Math.min(22,scale*.56);
            star(g,mid,roof,marker*1.23,'#704023');
            star(g,mid,roof,marker,aligned?'#ffcf18':'#fff8c7');
        }
        crane(g,w,h,cx,Math.min(cy-scale*.8,start-(height+.8)*scale),scale);
        brick(x,worldY,6,height,4,moving?.room || room,true,count+1);
    }
    if (flash && !falling && !reduced) {
        const perfect=!floors.at(-1).offset;
        g.globalAlpha=flash;
        for(let i=0;i<10;i++) {
            const a=i*.63, radius=scale*(2.3+2*(1-flash));
            star(g,mid+Math.cos(a)*radius,roof+Math.sin(a)*radius*.6-(1-flash)*scale,
                perfect?11:6,perfect?'#ffe334':'white');
        }
        g.globalAlpha=1;
    }
    if(n && n%interval===0 && !falling && !wreck) {
        for(const side of [-1,1]) for(let i=0;i<15;i++) {
            const a=i*Math.PI*2/15;
            const burst=reduced ? .65 : (time*.7+(side+1)*.26)%1;
            const radius=burst*Math.min(w,h)*.19;
            g.globalAlpha=1-burst*.8;
            star(g,mid+side*w*.32+Math.cos(a)*radius,h*.66+Math.sin(a)*radius,7,
                ['#ff5e88','#ffe865','#61ffeb'][i%3]);
        }
        g.globalAlpha=1;
    }
    drawVisitor(g,w,h,n,time,trick,reduced);
    if(Math.abs(lean)>=3) {
        g.save();
        g.translate(mid-Math.sign(lean)*w*.34,h*.78);
        g.scale(-Math.sign(lean),1);
        shape(g,'#fff696',[-21,-7],[1,-7],[1,-16],[23,0],[1,16],[1,7],[-21,7]);
        g.strokeStyle='#231c4b'; g.lineWidth=3; g.stroke();
        g.restore();
    }
}
