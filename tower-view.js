// ABOUTME: Project studded bricks, windows and the crane into a turnable toy skyline.
// ABOUTME: Follow the roof through daylight, sunset, the stars and a view of the whole tower.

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
    g.globalAlpha=smooth((n-6)/9);
    box(g,0,0,w,h,fade(g,0,h,'#7650c5','#ffb675'));
    const night=smooth((n-14)/10);
    g.globalAlpha=night;
    box(g,0,0,w,h,fade(g,0,h,'#0e1147','#3d278c'));
    for(let i=0;i<110;i++) {
        const x=(i*.618%1)*w,y=(i*i*.341+n*.018)%1*h;
        if(i%9===0) star(g,x,y,3+Math.sin(time+i),'#fff9be');
        else oval(g,x,y,1.3,1.3,'white');
    }
    if (n>18) {
        const x=w*.8,y=h*(.16+(n-18)*.012),r=Math.min(w,h)*.12;
        oval(g,x,y,r,r,fade(g,y-r,r*2,'#fff599','#ff8271'));
        g.save();
        g.translate(x,y);
        g.rotate(-.34);
        g.strokeStyle='#fff3b6';
        g.lineWidth=r*.17;
        g.beginPath();
        g.ellipse(0,0,1.62*r,.35*r,0,-.85,Math.PI+.85);
        g.stroke();
        g.restore();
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
    const x=(time*.06+.07)%1*(w+100)-50, y=h*(.28+.075*Math.sin(time*.65));
    if (n<8) {
        oval(g,w*.13,y,18,22,'#fd4a64');
        oval(g,w*.13,y,9,22,'#ffdb44');
        box(g,w*.13-6,y+23,12,9,'#9b4f38',2);
    } else if (n<18) {
        shape(g,'#ed3258',[x-21,y],[x-30,y-18],[x-19,y-18],[x-4,y]);
        box(g,x-24,y-6,56,14,'white',9);
        box(g,x+17,y-4,10,6,'#304f8f',3);
        shape(g,'#f34a44',[x+8,y],[x-9,y+18],[x-20,y+18],[x-9,y]);
    } else {
        oval(g,x,y-4,15,13,'#74f8ff');
        oval(g,x,y-4,9,9,'#9fe957');
        for(const s of [-1,1]) oval(g,x+4*s,y-6,2,3,'#233059');
        oval(g,x,y+3,28,8,'#ac84ff');
        for(let i=-2;i<=2;i++) oval(g,x+i*10,y+4,2.4,2.4,'#fff452');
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

function model(g,angle,scale,center,base) {
    const c=Math.cos(angle),s=Math.sin(angle),pitch=.39;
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
            box(g,0,0,span,h,paint);
            box(g,0,0,span,.06,'#ffffff65');
            box(g,0,h-.08,span,.08,'#171c5050');
            if (index!==undefined && scale>5) wall(g,span,room,index);
            g.restore();
        }
        face(a,b,w,front);
        face(l,r,d,side);
        shape(g,top,a,b,p(right,y+h,-edge),p(left,y+h,-edge));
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
export function towerCamera(w,h,rise,full,complete) {
    const stack=(rise+1)*height;
    const fit=complete ? .64 : .43;
    const scale=Math.min(w/14,h/15,full ? h*fit/(stack+2) : Infinity);
    const base=full ? Math.min(h*.91,h-3.5*scale) : Math.max(h*.835,h*.59+stack*scale);
    return {scale,base};
}

function orbit(g,w,h,time) {
    // A slice of Earth stays under the tower as the camera pulls back.
    const radius=Math.max(w*.82,h*.65);
    const horizon=h*.87;
    oval(g,w/2,horizon+radius,radius+5,radius+5,'#81faff');
    oval(g,w/2,horizon+radius,radius,radius,fade(g,horizon,h*.18,'#249cf6','#293dc4'));
    oval(g,w*.44,h*.95,w*.14,h*.037,'#42cd93');
    oval(g,w*.61,h*.99,w*.08,h*.045,'#48db9e');
    g.save();
    g.translate(w*.29,h*(.61+.06*Math.sin(time*2)));
    g.rotate(.29);
    const size=Math.min(w,h)*.002;
    g.scale(size,size);
    shape(g,'#ff8f26',[-10,26],[0,62+6*Math.sin(time*12)],[10,26]);
    shape(g,'#ff5a54',[-12,-6],[-30,34],[0,18],[30,34],[12,-6]);
    oval(g,0,-4,17,34,'#fff9dc');
    shape(g,'#ff5356',[-15,-20],[0,-47],[15,-20]);
    oval(g,0,-4,11,11,'#164582');
    oval(g,-2,-6,7,7,'#58deff');
    box(g,-12,22,24,7,'#604db2',3);
    g.restore();
}

export function drawTower(g,{tower,goal,room,angle,full,time,offset,flash,reduced}) {
    const canvas=g.canvas, w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w || !h) return;
    const density=Math.min(devicePixelRatio,2);
    if(canvas.width!==Math.round(w*density) || canvas.height!==Math.round(h*density)) {
        canvas.width=Math.round(w*density);
        canvas.height=Math.round(h*density);
    }
    g.setTransform(density,0,0,density,0,0);
    const {floors,falling,complete}=tower;
    const n=floors.length, count=falling?n-1:n;
    const rise=n-smooth(falling);
    const {base,scale}=towerCamera(w,h,rise,full,complete);
    const mid=w/2;
    const {brick,p}=model(g,angle,scale,mid,base);
    sky(g,w,h,rise,time,angle);
    if (complete && full) orbit(g,w,h,time);
    if (base<h+4*scale) {
        oval(g,mid,base+.8*scale,scale*6.6,scale*1.8,'#28245733');
        brick(0,-.62,10,.62,8,'lawn',true);
        brick(0,0,6,height,4,'lobby',!count,0);
    }
    const shift=f=>Math.sign(f.offset);
    for(let i=0;i<count;i++) {
        if(base-(i+2)*height*scale>h+scale*2) continue;
        const f=floors[i], top=i===count-1 || shift(f)!==shift(floors[i+1]);
        brick(shift(f),(i+1)*height,6,height,4,f.room,top,i+1);
    }
    const roof=base-(count+1)*height*scale;
    if (!complete) {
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
        brick(x,worldY,6,height,4,moving?.room || room,true,n+1);
    } else {
        const [x,y]=p(0,(goal+1)*height,0);
        const pole=Math.min(37,h*.06);
        box(g,x-1.5,y-pole,3,pole,'#fff8d8');
        shape(g,'#ff4255',[x,y-pole],[x+pole*.8,y-pole*.75],[x,y-pole*.5]);
        const font=Math.max(19,Math.min(w*.095,h*.092,56));
        g.font=font+'px Chewy, sans-serif';
        g.textAlign='center';
        g.fillStyle='#fff3a1';
        g.fillText('Space!',mid,h*.145);
        for(const sign of [-1,1]) {
            for(let i=0;i<15;i++) {
                const a=i*Math.PI*2/15;
                const burst=reduced ? .65 : (time*.7+(sign+1)*.26)%1;
                const radius=burst*Math.min(w,h)*.18;
                g.globalAlpha=1-burst*.8;
                star(g,mid+sign*w*.32+Math.cos(a)*radius,h*.42+Math.sin(a)*radius,7,
                    ['#ff5e88','#ffe865','#61ffeb'][i%3]);
            }
        }
        g.globalAlpha=1;
    }
    if (flash && !complete && !falling && !reduced) {
        const perfect=!floors.at(-1).offset;
        g.globalAlpha=flash;
        for(let i=0;i<10;i++) {
            const a=i*.63, radius=scale*(2.3+2*(1-flash));
            star(g,mid+Math.cos(a)*radius,roof+Math.sin(a)*radius*.6-(1-flash)*scale,
                perfect?11:6,perfect?'#ffe334':'white');
        }
        g.globalAlpha=1;
    }
}
