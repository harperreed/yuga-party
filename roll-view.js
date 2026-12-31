// ABOUTME: Project the rolling world and its tumbling souvenirs into the toy window.
// ABOUTME: Share that projection with steering so every visible prize can be tapped.

const tau=Math.PI*2;
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
const palettes=[
    ['#67dfda','#0e7389'],['#98e2fa','#4d75c8'],['#fdf2ca','#d89878'],
    ['#fedb8d','#e08459'],['#ffcede','#c96888'],['#ffd599','#c17a55'],
    ['#d7ed78','#519f65'],['#b9ec85','#479a69'],['#ade1b5','#528f83'],
    ['#aadf69','#477f55'],['#66d4ee','#3377bd'],['#52b1e0','#283e87']
];

function circle(c,x,y,r,colour) {
    c.fillStyle=colour;
    c.beginPath();
    c.arc(x,y,r,0,tau);
    c.fill();
}

function oval(c,x,y,w,h,colour) {
    c.fillStyle=colour;
    c.beginPath();
    c.ellipse(x,y,w,h,0,0,tau);
    c.fill();
}

// Keep the soft lighting in camera space as the markings roll across it.
function fluff() {
    const texture=document.createElement('canvas');
    texture.width=texture.height=320;
    const c=texture.getContext('2d');
    c.translate(160,160);
    const coat=c.createRadialGradient(-54,-74,8,0,0,143);
    for(const [r,colour] of [[0,'#c0fff2'],[.43,'#50f4d8'],[.77,'#10c9c2'],[1,'#00647e']]) coat.addColorStop(r,colour);
    circle(c,0,0,141,coat);
    for(let i=0;i<4800;i++) {
        const a=i*2.4,r=140*Math.sqrt(Math.random()),x=Math.cos(a)*r,y=Math.sin(a)*r;
        c.strokeStyle=i%2?'#d5fff638':'#00597820';
        c.lineWidth=1+Math.random()*3;
        c.beginPath();
        c.moveTo(x,y);
        c.lineTo(1.09*x-4,1.09*y+4*Math.sin(i));
        c.stroke();
    }
    return texture;
}

export function rollView(canvas) {
    const c=canvas.getContext('2d',{alpha:false});
    const images=['roll-0','roll-1','roll-2','roll-3','worlds','roll-sky'].map(name=>{
        const image=new Image();
        image.src='toys/'+name+'.webp';
        return image;
    });
    const coat=fluff();
    let width,height,unit,horizon,base,focus,scale;
    const visible=[],sparks=[];
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function resize() {
        const ratio=Math.min(2,devicePixelRatio);
        width=canvas.clientWidth;
        height=canvas.clientHeight;
        canvas.width=Math.max(1,Math.round(width*ratio));
        canvas.height=Math.max(1,Math.round(height*ratio));
        c.setTransform(ratio,0,0,ratio,0,0);
    }
    function project(x,z) {
        const k=1+z/focus;
        return {x:width/2+x*unit/k,y:horizon+(base-horizon)/k,scale:unit/k};
    }
    function target(x,y) {
        for(let i=visible.length-1;i>=0;i--) {
            const p=visible[i];
            if(Math.hypot(p.x-x,p.y-y)<Math.max(19,p.r)) return p.item;
        }
        // Invert the ground plane, clamping sky taps to the far end of the field.
        const k=(base-horizon)/Math.max(y-horizon,(base-horizon)/3);
        return {x:(x-width/2)*k/unit,z:(k-1)*focus};
    }
    function sprite(index,x,y,d,rotation=0) {
        const sheet=images[Math.floor(index/16)];
        if(!sheet.naturalWidth) {
            circle(c,x,y,d*.35,['#ffc946','#ff98be','#6aeedd'][index%3]);
            return;
        }
        const slot=index%16,cols=index>=64?3:4,cell=sheet.naturalWidth/cols;
        c.save();
        c.translate(x,y);
        if(rotation) c.rotate(rotation);
        c.drawImage(sheet,(slot%cols)*cell+2,Math.floor(slot/cols)*cell+2,cell-4,cell-4,-d/2,-d/2,d,d);
        c.restore();
    }

    function landscape(game) {
        const sky=images[5],space=clamp((scale-10)/2,0,1);
        c.fillStyle='#17113a';
        c.fillRect(0,0,width,height);
        if(sky.naturalWidth) {
            const w=sky.naturalWidth/2,h=sky.naturalHeight/2;
            const position=clamp((scale-1)/3,0,1)+clamp((scale-5)/3,0,1);
            function backdrop(scene,opacity,bottom) {
                if(!opacity) return;
                const ratio=Math.max(width/(w-4),bottom/(h-4));
                c.globalAlpha=opacity;
                c.drawImage(sky,scene%2*w+(w-width/ratio)/2,Math.floor(scene/2)*h+(h-bottom/ratio)*.65,
                    width/ratio,bottom/ratio,0,0,width,bottom);
            }
            backdrop(Math.floor(position),1,horizon+height*.06);
            backdrop(Math.ceil(position),position%1,horizon+height*.06);
            backdrop(3,space,height);
        }
        const band=Math.floor(scale);
        function ground(i,opacity) {
            if(!opacity) return;
            const [far,near]=palettes[Math.min(i,palettes.length-1)];
            c.globalAlpha=opacity;
            const skyLine=c.createLinearGradient(0,horizon,0,height);
            skyLine.addColorStop(0,far+'00');
            skyLine.addColorStop(.055,far);
            skyLine.addColorStop(1,near);
            c.fillStyle=skyLine;
            c.fillRect(0,horizon,width,height-horizon);
        }
        ground(band,1-space);
        ground(band+1,(scale%1)*(1-space));
        speckles(game,band,1-scale%1);
        speckles(game,band+1,scale%1);
        c.globalAlpha=1;
    }
    // Blend overlapping grids so the ground stays anchored as the camera rises.
    function speckles(game,band,opacity) {
        if(!opacity) return;
        c.globalAlpha=opacity;
        const span=1.7*2**band;
        const driftX=game.x%span,driftZ=game.z%span;
        for(let j=-5;j<14;j++) {
            for(let i=-13;i<=13;i++) {
                const p=project(i*span-driftX+.17*span,j*span-driftZ);
                p.scale*=span/1.7;
                if(p.scale<=0 || p.x<0 || p.x>width || p.y>height+30) continue;
                const n=(i+Math.trunc(game.x/span))*91+(j+Math.trunc(game.z/span))*137;
                const x=p.x+Math.sin(n)*p.scale*.43,y=p.y+Math.cos(n)*p.scale*.32;
                if(band>=11) {
                    circle(c,x,y,1.1+Math.sin(n)*.7,'#ffffffb0');
                } else if(band<3) {
                    const r=p.scale*(.1+.08*Math.sin(n*3));
                    oval(c,x,y,r,r*.7,'#ffffff24');
                    circle(c,x-r*.43,y-r*.29,r*.17,'#ffffff77');
                } else {
                    oval(c,x,y,p.scale*.11,p.scale*.035,'#53304420');
                    oval(c,x+4,y-3,p.scale*.06,p.scale*.025,'#ffffff50');
                }
            }
        }
    }

    function dustball(game) {
        // Use the same camera tilt as the souvenirs. Positive depth faces the player.
        const [right,up,away]=game.axes.map(p=>({x:p.x,y:-p.y*.86-p.z*.51,depth:p.y*.51-p.z*.86}));
        function point(x,y,z) {
            return {
                x:right.x*x+up.x*y+away.x*z,
                y:right.y*x+up.y*y+away.y*z,
                depth:right.depth*x+up.depth*y+away.depth*z
            };
        }
        function antennae(front) {
            for(const sign of [-1,1]) {
                const root=point(.4*sign,.87,-.28),tip=point(.6*sign,1.14,.16);
                if((tip.depth>=0)!==front) continue;
                c.strokeStyle='#086d76';
                c.lineWidth=.068;
                c.beginPath();
                c.moveTo(root.x,root.y);
                c.lineTo(tip.x,tip.y);
                c.stroke();
                circle(c,tip.x,tip.y,.155,'#ffba35');
                circle(c,tip.x-.03,tip.y-.04,.09,'#fff074');
            }
        }
        antennae(false);
        c.drawImage(coat,-1.1,-1.1,2.2,2.2);
        // Flatten each spot against the shell as it rounds the rim.
        for(let i=0;i<15;i++) {
            const y=(i-7)/7.5,r=Math.sqrt(1-y*y),z=r*Math.sin(i*2.4);
            if(.51*y-.86*z>.72) continue;
            const p=point(r*Math.cos(i*2.4),y,z);
            if(p.depth<=0) continue;
            const size=i%3===0?.16:.095;
            c.fillStyle=i%3===0?'#007f95ab':'#bcfff2cd';
            c.beginPath();
            c.ellipse(p.x*.94,p.y*.94,size*p.depth,size,Math.atan2(p.y,p.x),0,tau);
            c.fill();
        }
        // Each feature has its own tangent plane so the eyes disappear one at a time.
        const down=point(0,-.86,-.51),front=point(0,.51,-.86);
        function feature(x,y,draw) {
            const z=Math.sqrt(1-x*x-y*y);
            const p=point(x,.51*z-.86*y,-.86*z-.51*y);
            if(p.depth<=0) return;
            c.save();
            c.transform(right.x-front.x*x/z,right.y-front.y*x/z,
                down.x-front.x*y/z,down.y-front.y*y/z,p.x*.95,p.y*.95);
            draw();
            c.restore();
        }
        const blink=!reduced.matches && game.time%4.3>4.17;
        for(const sign of [-1,1]) {
            feature(.45*sign,.14,()=>oval(c,0,0,.13,.09,'#ff8c97'));
            feature(.31*sign,-.1,()=>{
                oval(c,0,0,.115,blink?.028:.15,'#281838');
                if(!blink) circle(c,-.035,-.06,.045,'#fff');
            });
        }
        feature(0,.105,()=>{
            oval(c,0,0,.134,.115,'#471434');
            oval(c,0,.06,.087,.05,'#ff7080');
        });
        antennae(true);
    }
    function ball(game,r) {
        const x=width/2,y=base-r*.88;
        if(scale<12) oval(c,x,base+1,r*1.13,r*.35,'#18113647');
        const layers=game.stuck.map((p,i)=>({
            ...p,depth:p.z*.86-p.y*.51,age:game.stuck.length-1-i
        })).sort((a,b)=>b.depth-a.depth);
        function attached(p) {
            const front=1-p.depth*.16;
            const size=r*.88*front*.9**p.age;
            sprite(p.art,x+p.x*r,y-(p.y*.86+p.z*.51)*r,size,Math.atan2(p.x,p.y));
        }
        for(const p of layers) if(p.depth>=0) attached(p);
        c.save();
        c.translate(x,y);
        c.scale(r,r);
        dustball(game);
        c.restore();
        for(const p of layers) if(p.depth<0) attached(p);
    }
    function collect(big) {
        if(reduced.matches) return;
        for(let i=0;i<(big?32:10);i++) {
            const angle=tau*Math.random(),speed=65+Math.random()*145;
            sparks.push({x:width/2,y:height*.53,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed-75,
                life:.62,colour:['#ffd145','#ffffff','#ff75ab'][i%3]});
        }
    }
    function draw(game,dt,aim,hint) {
        if(!width || !height) return;
        if(scale===undefined || scale>game.scale || reduced.matches) scale=game.scale;
        else scale+=(game.scale-scale)*(1-Math.exp(-4*dt));
        const diameter=game.diameter;
        unit=Math.min(width*.194,height*.208)/2**scale;
        horizon=height*.206;
        const r=unit*diameter/2;
        base=height*.57+r*.88;
        focus=(base-horizon)/(.64*unit);
        landscape(game);
        visible.length=0;
        for(const item of game.items) {
            if(item.z<=-focus+.25*diameter) continue;
            const p=project(item.x,item.z);
            const d=item.size*p.scale*1.11;
            if(p.x+d/2<0 || p.x-d/2>width || p.y-d>height || p.y<horizon) continue;
            visible.push({...p,item,r:d/2,ground:p.y,y:p.y-d*.43});
        }
        visible.sort((a,b)=>a.ground-b.ground);
        for(const p of visible) {
            oval(c,p.x,p.ground,p.r*.89,p.r*.23,game.level<12?'#150f3d36':'transparent');
            if(p.item===aim || p.item===hint) {
                c.lineWidth=3;
                c.strokeStyle='#fff69a';
                c.stroke();
            }
        }
        if(hint) {
            const length=Math.hypot(hint.x,hint.z);
            for(let d=diameter*.72;d<Math.min(length,diameter*6);d+=diameter*.36) {
                const p=project(hint.x*d/length,hint.z*d/length);
                if(p.scale<=0 || p.y>height) break;
                circle(c,p.x,p.y,clamp(p.scale*diameter*.06,2,7),'#ffe672');
            }
        }
        let drew=false;
        for(const p of visible) {
            if(!drew && p.item.z<0) {ball(game,r);drew=true;}
            const large=!game.canTake(p.item);
            if(Math.abs(p.x-width/2)<p.r+r && p.ground>base) c.globalAlpha=.44;
            sprite(p.item.art,p.x,p.y,2*p.r);
            c.globalAlpha=1;
            if(large && p.r>18 && p.r<r*3.8) {
                const y=p.y-p.r*.69;
                circle(c,p.x,y,10,'#331c50bc');
                c.fillStyle='#ffe689';
                c.font='bold 16px Nunito';
                c.textAlign='center';
                c.fillText('↑',p.x,y+5);
            }
        }
        if(!drew) ball(game,r);
        for(let i=sparks.length-1;i>=0;i--) {
            const s=sparks[i];
            s.life-=dt;
            if(s.life<=0) {sparks.splice(i,1);continue;}
            s.x+=s.dx*dt;
            s.y+=s.dy*dt;
            s.dy+=350*dt;
            c.globalAlpha=clamp(s.life*3,0,1);
            circle(c,s.x,s.y,s.life*7,s.colour);
        }
        c.globalAlpha=1;
    }
    return {resize,draw,target,collect};
}
