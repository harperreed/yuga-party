// ABOUTME: Project the orbital road and its drivers from a low chase camera.
// ABOUTME: Draw distant track strips first so near bends and karts cover them.

import { lapLength } from './race.js';

const tau=2*Math.PI;
const sides=[-1,1];

export function circuit(canvas) {
    const c=canvas.getContext('2d');
    const racers=['pilot0','pilot1','pilot2','pilot3','turn'].map(name=>{
        const image=new Image();
        image.src='toys/karts/'+name+'.webp';
        return image;
    });
    function polygon(color,...coords) {
        c.fillStyle=color;
        c.beginPath();
        for(let i=0;i<coords.length;i+=2) c.lineTo(coords[i],coords[i+1]);
        c.closePath();
        c.fill();
    }
    function oval(color,x,y,a,b=a) {
        c.fillStyle=color;
        c.beginPath();
        c.ellipse(x,y,a,b,0,0,tau);
        c.fill();
    }
    function wash(y,height,...colors) {
        const g=c.createLinearGradient(0,y,0,y+height);
        colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
        return g;
    }
    function star(x,y,r) {
        c.save();
        c.translate(x,y);
        c.scale(r,r);
        const points=[];
        for(let i=0;i<10;i++) {
            const a=tau*i/10, len=i%2?.52:1;
            points.push(len*Math.sin(a),-len*Math.cos(a));
        }
        c.lineJoin='round';
        polygon('#ffb31e',...points);
        c.lineWidth=.19;
        c.strokeStyle='#cd5e29';
        c.stroke();
        polygon(wash(-1,1.7,'#fffcc0','#ffe34b','#ff9b14'),...points);
        c.strokeStyle='#fff7bf';
        c.lineWidth=.07;
        c.stroke();
        oval('#fff',-.19,-.26,.105);
        c.restore();
    }
    function space(w,h,y,travel,night) {
        c.fillStyle=night?wash(0,y,'#080c49','#1366ad','#7dffef'):wash(0,y,'#171153','#6339be','#f58eb6','#ffd08c');
        c.fillRect(0,0,w,h);
        const u=Math.min(h,w);
        for(let i=0;i<96;i++){
            const x=((i*.618-travel*.08+1)%1)*w, py=i*.387%1*y;
            const r=.6+(i%4)*u*.00059;
            oval('#fffcebcc',x,py,r);
            if (i%9===0) {
                c.fillRect(x-r*4,py-.6,r*8,1.2);
                c.fillRect(x-.6,py-r*4,1.2,r*8);
            }
        }
        c.save();
        c.translate(w*(.22-travel*.095),y*.5);
        c.rotate(-.24);
        const r=u*.118;
        oval('#ffefc3',0,0,1.65*r,.18*r);
        oval(wash(-r,2*r,...(night?['#e6fbff','#7ae6ff','#7074f4']:['#fff88c','#ffad58','#ff4f75'])),0,0,r);
        c.beginPath();
        c.ellipse(0,0,1.63*r,.21*r,0,0,Math.PI);
        c.lineWidth=r*.115;
        c.strokeStyle='#fff5d4';
        c.stroke();
        c.restore();
        oval('#fff5c9',w*(.84-travel*.06),y*.61,u*.031);
        // Parallax ridges and a glowing sea below the elevated raceway.
        for(let j=0;j<2;j++) {
            const gap=u*(.13+j*.06);
            for(let i=-3;i<w/gap+4;i++){
                const x=(i-travel*(1+j))*gap,top=y-u*(.025+.07*Math.cos(i*7.94+j)**2)+j*7;
                polygon(j?'#493397':'#ab6ac3',x-gap,y+1,x,top,x+gap,y+1);
                polygon(j?'#7e58cc':'#dea0d2',x,top,x+gap*.35,y+1,x+gap,y+1);
            }
        }
        c.fillStyle=wash(y,h-y,night?'#146296':'#ab69c4','#452583','#170e49');
        c.fillRect(0,y,w,h-y);
        for(let i=1;i<=35;i++){
            c.fillStyle=i%4?'#ffe5f321':'#ffd3e558';
            c.fillRect(0,y+(h-y)*(i/35)**2,w,1+i*.05);
        }
    }
    function car(index,x,y,width,turn,boost,t) {
        c.save();
        c.translate(x,y);
        c.scale(width,width);
        oval('#12073680',0,-.036,.45,.096);
        if (turn>0) c.scale(-1,1);
        c.rotate(turn?-.07*Math.abs(turn):0);
        const sprite=racers[index===0 && Math.abs(turn)>.32?4:index];
        if (sprite.naturalWidth) c.drawImage(sprite,-.5,-.945,1,1);
        else {
            oval(['#ff4135','#2b9fff','#9b48fd','#ffb032'][index],0,-.25,.43,.23);
            oval('#beff69',0,-.54,.22);
            for(const s of sides) oval('#21163d',s*.34,-.19,.12,.18);
        }
        if (boost) {
            for (const s of sides) {
                const x=s*.14+(Math.abs(turn)>.32?.15:0),v=.15+.07*Math.sin(48*t+s);
                polygon('#ff672b',x-.065,-.137,x,v,x+.065,-.137);
                polygon('#fff193',x-.043,-.14,x,v*.56,x+.043,-.14);
                oval('white',x,-.14,.038);
            }
        }
        c.restore();
    }
    return (s,time,reduced)=>{
        const w=canvas.clientWidth,h=canvas.clientHeight;
        if (!w || !h) return;
        const ratio=Math.min(2,devicePixelRatio,1500/w,1200/h);
        if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
            canvas.width=Math.round(w*ratio);
            canvas.height=Math.round(h*ratio);
        }
        c.setTransform(ratio,0,0,ratio,0,0);
        const t=reduced?0:time;
        const d=s.distance;
        const {bend,items}=s.course;
        const horizon=h*(.34+(reduced?0:.018*Math.sin(tau*d/180)));
        const half=Math.min(w*.62,h*.73);
        const feet=h*.84;
        space(w,h,horizon,reduced?0:bend(d)*.72,d>=lapLength);
        // Look down the tangent. The chase camera follows part of each lateral move.
        function project(z,lane=0) {
            const scale=8/(8+z);
            const curve=.19*z*z/(52+Math.max(0,z))*bend(d+.37*z);
            const r=scale*half;
            return {x:w/2+(lane-s.x*.62+curve)*r,y:horizon+(feet-horizon)*scale,r};
        }
        function strip(a,b,left,right,color) {
            polygon(color,a.x+a.r*left,a.y,a.x+a.r*right,a.y,
                b.x+b.r*right,b.y+.65,b.x+b.r*left,b.y+.65);
        }
        const start=Math.floor(d);
        let far=project(start+132-d);
        for(let i=start+131;i>=start-3;i--){
            const z=i-d;
            if(z< -2.99) break;
            const near=project(z);
            const section=(i%lapLength+lapLength)%lapLength;
            strip(far,near,-1.12,1.12,'#22174e');
            strip(far,near,-1,1,section%8<4?'#414178':'#44447e');
            for (const side of sides) {
                strip(far,near,side*.97,side*1.08,section%6<3?'#ff4c76':'#fffade');
                strip(far,near,side*1.08,side*1.105,'#68effb');
                strip(far,near,side*.89,side*.905,'#bebcfc');
                if(section%9<4) strip(far,near,side*.31,side*.33,'#9c9ddd');
            }
            if (section<2) {
                for(let j=-8;j<8;j++) strip(far,near,j/8,(j+1)/8,(j+section)%2?'#fffbe5':'#181541');
            }
            far=near;
        }

        const objects=[];
        for(let i=Math.ceil(d/9);i<d/9+12;i++) {
            const z=i*9-d;
            objects.push({z,draw:()=>{
                for(const side of sides) {
                    const {x,y,r}=project(z,side*1.065);
                    const height=i%3 ? .17 : .38;
                    c.fillStyle='#312462';
                    c.fillRect(x-r*.022,y-height*r,r*.044,height*r);
                    oval('#52fbfa',x,y-height*r,r*.045);
                    oval('#fafff2',x,y-height*r,r*.026);
                    if(i%3===0) {
                        const u=side*r*.23;
                        polygon(i%2?'#ff547b':'#58f1ff',x,y-.38*r,x+u,y-.31*r,x,y-.24*r);
                    }
                }
            }});
        }
        for (const item of items) {
            const z=(item.at-d%lapLength+lapLength)%lapLength;
            if (z>95 || d+z>lapLength*2) continue;
            const {x,y,r}=project(z,item.x);
            if (item.kind==='star') {
                objects.push({z,draw:()=>{
                    oval('#100c4366',x,y,r*.086,r*.022);
                    star(x,y-r*(.17+.022*Math.sin(5*t+item.at)),r*.117);
                }});
            } else {
                const a=project(z+4),b=project(z);
                strip(a,b,item.x-.31,item.x+.31,'#fa6085');
                strip(a,b,item.x-.285,item.x+.285,'#ff9b27');
                for(let j=0;j<3;j++) {
                    const p=project(z+j*1.24,item.x),q=project(z+j*1.24+1,item.x);
                    polygon('#fff9a3',p.x-p.r*.24,p.y,q.x,q.y,p.x+p.r*.24,p.y,
                        p.x+p.r*.13,p.y,p.x,(p.y+q.y)*.5,p.x-p.r*.13,p.y);
                }
            }
        }
        const finish=lapLength-d%lapLength;
        if(finish<90) objects.push({z:finish,draw:()=>{
            const {x,y,r}=project(finish);
            c.fillStyle='#fff6d5';
            for (const side of sides) c.fillRect(x+(side-.022)*r,y-1.22*r,r*.044,r*1.22);
            for(let i=-10;i<10;i++) for(let j=0;j<2;j++) {
                c.fillStyle=(i+j)%2?'#211441':'#fff7df';
                c.fillRect(x+i*.1*r,y+(-1.22+j*.1)*r,.101*r,.101*r);
            }
        }});
        s.rivals.forEach((k,i)=>{
            const z=k.distance-d;
            if(z< -2 || z>115) return;
            objects.push({z,draw:()=>{
                const offset=k.x-s.x;
                // Leave the driver's line of sight clear as two karts pass.
                const alongside=Math.max(0,1-Math.abs(z)/5);
                const lane=k.x+Math.sign(offset||1)*alongside*Math.max(0,.46-Math.abs(offset));
                const {x,y,r}=project(z,lane);
                car(i+1,x,y,r*.44,0,false,t);
            }});
        });
        objects.sort((a,b)=>b.z-a.z).forEach(o=>o.draw());
        const boost=(s.boost || s.comet) && !s.done;
        if (boost && !reduced) {
            for(let i=0;i<24;i++) {
                const p=(t*2+i*.618)%1;
                const x=w*(.5+(i%2?1:-1)*(.32+p*.22));
                const y=h*(.45+(i%11)*.052);
                polygon('#fff9c080',x,y,x+2,y+2,x+(x-w*.5)*.22,y+(y-horizon)*.22);
            }
        }
        const player=project(0,s.x).x;
        const size=Math.min(.33*h,.41*w);
        if (s.comet && !s.done) {
            const colors=['#fd4488','#ff9955','#fff796','#56fbc7','#52caff','#b284ff'];
            const tail=player-size*s.turn*.6;
            colors.forEach((color,i)=>{
                const offset=(i-3)*size*.1;
                polygon(color,player+offset,feet-size*.1,player+offset+size*.101,feet-size*.1,
                    tail+offset*1.6+size*.162,h,tail+offset*1.6,h);
            });
        }
        car(0,player,feet,size,s.turn,boost,t);
        if(s.done) {
            for(let i=0;i<65;i++){
                c.fillStyle=['#ffdf48','#eb67fd','#93ffde'][i%3];
                c.fillRect((i*.618%1)*w,(i*.337%1)*h,4+i%5,4+(i+2)%8);
            }
        }
    };
}
