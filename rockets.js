// ABOUTME: Build the fleet and the hitchhiker's ship from rings, panels and swept fins.
// ABOUTME: Each vertex belongs to a service module with its own separation vector.

const tau = Math.PI * 2;
const steel = .62, paint = 1, carbon = .22, glass = .08, lamp = 2;

function ship(name, assemble, [hull,sidesStyle,canopy,nozzle]=[], fitted=4) {
    const points = [], faces = [], modules = [], engines = [];
    const hasSides=fitted>=2, hasCabin=fitted>=3;
    let part;
    function module(label, x, y, z, spin = 0) {
        part = modules.length;
        modules.push({label, offset:[x,y,z], spin});
        return modules[part];
    }
    function vertex(x,y,z) {
        return points.push([x,y,z,part])-1;
    }
    function skin(a,b,tone) {
        a.forEach((v,i) => {
            const j = (i+1) % a.length;
            faces.push([tone,v,a[j],b[j],b[i]]);
        });
    }
    // A section specifies its station, radii and the finish of the incoming band.
    function lathe(y,z,sections,n = 20) {
        let prev;
        for (const [x,r,tone = paint, width = r] of sections) {
            const ring = Array.from({length:n}, (_,i) => {
                const theta = (i+.5)*tau/n;
                return vertex(x,y+r*Math.cos(theta),z+width*Math.sin(theta));
            });
            if (prev) skin(prev,ring,tone);
            else if (sections[0][0] !== sections.at(-1)[0]) faces.push([tone,...ring]);
            prev = ring;
        }
        if (sections[0][0] !== sections.at(-1)[0]) faces.push([sections.at(-1)[2] ?? paint,...prev]);
    }
    function slab(poly,axis,t) {
        const layers = [-1,1].map(sign => poly.map(p => {
            const q = [...p];
            q[axis] += sign*t/2;
            return vertex(...q);
        }));
        return layers;
    }
    function panel(poly,axis,t,tone) {
        const [a,b] = slab(poly,axis,t);
        faces.push([tone,...a],[tone,...b]);
        skin(a,b,tone*.84);
    }
    function box(x,y,z,l,h,w,tone = paint) {
        const a=x-l/2, b=x+l/2, c=y-h/2, d=y+h/2;
        panel([[a,c,z],[b,c,z],[b,d,z],[a,d,z]],2,w,tone);
    }
    function motor(x,y,z,r) {
        if (fitted<4) return;
        if (nozzle===1) {
            for (const side of sides) bell(x,y+side*r*.45,z,r*.52);
        } else bell(x,y,z,r);
    }
    function bell(x,y,z,r) {
        module('Ion bell ' + (engines.length+1),-1.6,y*.3,z*.3);
        if (nozzle===2) {
            x-=.85;
            lathe(y,z,[[x+.46,.32*r,lamp],[x+.35,.5*r,carbon],[x+.13,.72*r,lamp],
                [x,.82*r,carbon],[x,r,paint],[x+.12,r,paint],[x+.18,r,carbon],[x+.9,.63*r,steel],
                [x+1.3,.7*r,carbon],[x+1.36,.7*r,lamp],[x+1.85,r,paint]],12);
            engines.push([x,y,z,r,part]);
            return;
        }
        engines.push([x,y,z,r,part]);
        lathe(y,z,[[x+.24,.29*r,lamp],[x+.18,.37*r,carbon],[x+.14,.42*r,lamp],
            [x+.07,.52*r,carbon],[x,.59*r,steel],[x,.65*r,lamp],[x,.78*r,carbon],[x+.13,.8*r,paint],
            [x+.51,.55*r,carbon],[x+.55,.7*r,steel],[x+.75,.7*r,carbon],
            [x+.77,r,paint],[x+1,r,steel]]);
        for (let i=0;i<8;i++) {
            const a=tau*i/8;
            box(x+.61,y+.71*r*Math.cos(a),z+.71*r*Math.sin(a),.25,.085,.085,paint);
        }
    }
    function cabin(x,y,z,r) {
        if (!hasCabin) return;
        module('Observation deck',1.9,.38,0);
        if (canopy===1) {
            lathe(y,z,[[x,r,steel],[x+.28,r,paint],[x+.55,r*1.29,glass],[x+1,r*1.34,glass],
                [x+1.47,r*1.15,glass],[x+1.8,r*.68,glass],[x+1.95,0,lamp]]);
            lathe(y,z,[[x+.8,r*1.34,steel],[x+.94,r*1.36,paint]]);
            return;
        }
        if (canopy===2) {
            lathe(y,z,[[x,r,steel],[x+.4,r,paint],[x+1.4,r*.68,glass],
                [x+1.53,r*.69,steel],[x+2.75,r*.12,paint],[x+3.2,.04,lamp]],8);
            return;
        }
        lathe(y,z,[[x,r,carbon],[x+.15,r*1.04,steel],[x+.29,r*1.04,paint],
            [x+.32,r,carbon],[x+.86,r*.86,glass],[x+.92,r*.86,steel],
            [x+1.48,r*.55,paint],[x+1.75,r*.24,steel],[x+1.8,r*.18,carbon]]);
        for (let i=0;i<12;i++) {
            const a=tau*i/12;
            box(x+.54,y+.945*r*Math.cos(a),z+.945*r*Math.sin(a),.17,.105,.105,lamp);
        }
    }
    function tank(x,y,z,r,l) {
        const band = Math.min(1,l/3);
        lathe(y,z,[[x,r*.85,carbon],[x+.25*band,r,steel],[x+.47*band,r,carbon],
            [x+.55*band,r,paint],[x+l*.6,r,paint],[x+l*.6+.19*band,r,carbon],
            [x+l*.6+.27*band,r,steel],[x+l-.65*band,r,paint],[x+l-.18*band,r*.64,paint],[x+l,r*.3,carbon]],16);
    }
    function keel(z,x,h) {
        panel([[x,.1,z],[x-.45,h,z],[x+.15,h,z],[x+1.85,.1,z]],2,.12,paint);
        panel([[x-.38,h-.22,z],[x-.45,h,z],[x+.15,h,z],[x+.38,h-.22,z]],2,.14,carbon);
    }
    // Fit equipment directly to the spine, clear of the cabin and any rotating wheels.
    function dorsal(center,roof,length) {
        if (hull===1) {
            for (const x of [center-length,center,center+length]) {
                box(x,roof-.24,0,length*.91,1.06,2.12,steel);
                box(x,roof+.33,0,length*.83,.15,1.92,paint);
                box(x,roof+.42,0,length*.45,.05,.28,carbon);
            }
        } else if (hull===2) {
            box(center,roof+.22,0,.28,1.52,.28,steel);
            lathe(roof+1.04,0,[[center-.45,.16,steel],[center+.03,.58,paint],
                [center+.35,.89,paint],[center+.43,.89,carbon]],16);
            box(center+.77,roof+1.04,0,.75,.09,.09,lamp);
        }
    }
    // Build only installed hardware so every camera and part selector sees the same ship.
    if (fitted) assemble({module,box,panel,lathe,motor,cabin,tank,keel,vertex,skin,faces,sidesStyle,dorsal,hasSides,hasCabin});
    return {name,points,faces,modules,engines,customize:(parts,count)=>ship(name,assemble,parts,count)};
}

const sides = [-1,1];
export const models = [
    ship('Orbital tug', ({module,box,panel,lathe,motor,cabin,tank,keel,sidesStyle,dorsal,hasSides}) => {
        module('Pressure hull',0,0,0);
        dorsal(-.55,1.14,.9);
        lathe(0,0,[[-3.9,.94,carbon],[-3.6,1.15,steel],[-3.25,1.15,carbon],
            [-3.1,1.18,paint],[-1.85,1.18],[-1.65,1.15,carbon],[-1.47,1.15,steel],
            [1.2,1.06],[1.4,1.06,carbon],[2.9,.82]]);
        for (const side of sides) {
            for (let i=0;i<4;i++) box(-.7+i*.4,1.07,side*.24,.25,.11,.3,carbon);
            box(.24,.85,side*.69,2.6,.13,.12,steel);
            box(-.65,.85,side*.69,.58,.16,.14,lamp);
            box(1.9,.02,side*1,.33,.12,.05,carbon);
            box(1.9,.02,side*1,.12,.33,.05,carbon);
            for (let i=0;i<6;i++) box(-1.2+i*.37,.28,side*(1.1-i*.012),.24,.26,.12,glass);
            for (let i=0;i<5;i++) box(-3+i*.22,.62,side*1,.125,.22,.08,carbon);
        }
        if (!hasSides) return;
        for (const side of sides) {
            module(side>0?'Starboard wing':'Port wing',0,0,side*1.8);
            const z=side*(sidesStyle===1 ? 4.9 : 3.55);
            const tip=sidesStyle===2 ? .45 : -3.7;
            const edge=sidesStyle===1 ? -3.1 : tip+1.15;
            panel([[-3.35,0,side*.5],[tip,0,z],[edge,0,z],[1.85,0,side*.5]],1,.2,paint);
            panel([[tip+.32,0,z],[tip+.73,0,z],[1.1,0,side*.68],[.38,0,side*.68]],1,.22,carbon);
            keel(z,tip+.3,1.12);
            tank(tip-.05,0,z,.19,1.9);
            if (sidesStyle!==2) {
                box(-2.42,.16,side*2.65,.84,.09,.18,carbon);
                box(-2.42,.16,side*2.32,.84,.09,.18,carbon);
            }
            module(side>0?'Starboard pod':'Port pod',-.42,-1,side*1.15);
            tank(-3.9,-.18,side*1.55,.67,4.15);
            motor(-4.87,-.18,side*1.55,.7);
        }
        module('Dorsal rudder',-.45,1.6,0);
        keel(0,-3.1,2.83);
        motor(-4.83,0,0,1.08);
        cabin(2.87,0,0,.84);
    }),
    ship('Twin ferry', ({module,box,motor,cabin,tank,keel,sidesStyle,dorsal,hasSides}) => {
        module('Transfer bridge',0,0,0);
        dorsal(-.55,.77,.9);
        box(-.7,0,0,3.4,.52,4.6,steel);
        for (let i=0;i<6;i++) box(-2+i*.45,.3,0,.24,.14,3.5,i%2?paint:carbon);
        tank(-2.85,0,0,.77,4.18);
        cabin(1.2,0,0,.7);
        if (!hasSides) return;
        for (const side of sides) {
            const z=side*2.05;
            module(side>0?'Starboard ferry':'Port ferry',.24,0,side*1.5);
            tank(-3.77,0,z,.92,7.8);
            keel(z,-3.44,2);
            for (let i=0;i<7;i++) box(.24+i*.32,.22,z+side*.895,.2,.29,.09,glass);
            for (let i=0;i<3;i++) box(-2.68+i*.5,.91,z,.37,.18,.46,carbon);
            if (sidesStyle===1) box(-.4,0,side*3.15,5,1.45,1.1,steel);
            else tank(-3.44,-.18,side*3.05,.34,sidesStyle===2 ? 8.8 : 3.6);
            motor(-4.74,0,z,1.13);
        }
    }),
    ship('Ring surveyor', ({module,box,lathe,motor,cabin,tank,sidesStyle,dorsal,hasSides,hasCabin}) => {
        module('Survey mast',0,0,0);
        dorsal(1,.79,.61);
        tank(-3.7,0,0,.74,5.97);
        for (let i=0;i<7;i++) lathe(0,0,[[i*.27,.79,carbon],[i*.27+.13,.79,steel]]);
        cabin(2,0,0,1);
        if (!hasSides) return;
        if (hasCabin) {
            module('Signal probe',2.6,0,0);
            tank(3.67,0,0,.155,1.59);
        }
        motor(-4.69,0,0,.99);
        const wheels=sidesStyle===1 ? [0] : sidesStyle===2 ? [-1,0,1] : sides;
        for (const side of wheels) {
            const x=-1.45+side*.83;
            module(side===0?'Center wheel':side>0?'Fore wheel':'Aft wheel',side*1.2,0,0,side || 1);
            // A closed annulus leaves the centre open around the spindle.
            lathe(0,0,[[x-.24,2.44,steel],[x-.24,2.85,paint],[x-.13,2.98,steel],
                [x+.08,2.98,carbon],[x+.14,2.99,lamp],[x+.24,2.85,steel],
                [x+.24,2.44,paint],[x-.24,2.44,carbon]],32);
            box(x,0,0,.23,.25,5,steel);
            box(x,0,0,.23,5,.25,steel);
            for (const sign of sides) {
                tank(x-.38,0,sign*2.76,.39,1.29);
                tank(x-.38,sign*2.76,0,.39,1.29);
            }
        }
    }),
    ship('Heavy lifter', ({module,box,motor,cabin,tank,sidesStyle,dorsal,hasSides}) => {
        module('Container spine',0,0,0);
        dorsal(-.95,.95,.94);
        box(-.35,0,0,7.1,1.62,2.27,steel);
        for (let i=0;i<10;i++) box(-3.38+i*.44,.85,0,.34,.21,1.78,i%3 ? carbon : paint);
        box(1.95,.84,0,1.39,1.49,2.52,paint);
        box(1.94,1.46,0,1.57,.44,2.71,carbon);
        for (let i=0;i<7;i++) box(2.73,1.47,(i-3)*.34,.08,.14,.24,lamp);
        cabin(2.98,0,0,.84);
        motor(-4.79,0,0,1);
        if (!hasSides) return;
        for (const side of sides) {
            const z=side*1.87;
            module(side>0?'Starboard cradle':'Port cradle',0,-1,side*.6);
            tank(-3.99,-.78,z,.68,6.98);
            motor(-4.94,-.78,z,.84);
            if (sidesStyle) {
                module('Cargo hold',0,1,side*1.27);
                if (sidesStyle===1) tank(-3.65,.65,z,.97,6);
                else box(-.65,1,z,5.8,2.18,1.65,steel);
                continue;
            }
            for (let i=0;i<3;i++) {
                const x=-2.84+i*1.58;
                module('Freight bay ' + (i+(side>0?4:1)),0,1,side*1.27);
                box(x,.66,z,1.49,1.43,1.56,i===1?steel:paint);
                for (let j=0;j<5;j++) box(x-.49+j*.24,.65,z+side*.78,.095,1.12,.06,carbon);
                box(x,1.38,z,1.2,.07,1.19,carbon);
                box(x,1.42,z,.95,.045,.93,steel);
            }
        }
    })
];

export const heart = ship('Heart of Gold', ({module,box,panel,motor,vertex,skin,faces}) => {
    // Each station runs from the sole to the roof, with a half-width and toe lift.
    const stations = [
        [-4.6,1.35,.61,.15],[-4.45,1.87,1.04,.06],[-4,1.94,1.27,0],
        [-3.4,1.24,1.31,0],[-2.7,1.11,1.26,.02],[-2.1,1.29,1.2,.08],
        [-1.52,2.08,1.14,.16],[-1.23,2.13,1.13,.19],[.12,1.24,1.14,.21],
        [1.42,.47,1.35,.1],[2.4,.32,1.52,.02],[3.62,.27,1.48,.05],
        [4.46,.22,1.19,.13],[5,.12,.83,.26],[5.36,-.08,.35,.52],[5.45,-.15,.06,.65]
    ];
    // Mirror each half profile around the centreline and join successive frames.
    function shell(profile,tone) {
        let previous;
        for (const [x,roof,width,lift] of stations) {
            const half = profile(roof,width,lift);
            const mirror = half.map(([y,z])=>[y,-z]).reverse();
            const ring = [...half,...mirror].map(([y,z])=>vertex(x,y,z));
            if (previous) skin(previous,ring,tone);
            else faces.push([tone,...ring]);
            previous=ring;
        }
        faces.push([tone,...previous]);
    }
    module('Probability keel',0,-1.1,0);
    shell((h,w,l)=>[[-1.44+l,w*.68],[-1.35+l,w*.94],[-1.14+l,w*1.02],[-.98+l,w]],paint);
    shell((h,w,l)=>[[-1+l,w*.96],[-.86+l,w*.98]],carbon);
    for (let i=0;i<14;i++) {
        const x=-3.95+i*.62;
        box(x,Math.abs(x)<1.75?-1.27:-1.42,0,.36,.11,1.65,steel);
    }

    module('White hull',0,0,0);
    shell((h,w,l)=>{
        const b=-.87+l;
        const mid=(h+b)/2;
        return [[b,w*.91],[b+.05,w],[mid,w*.98],[h*.78+b*.22,w*.91],
            [h*.94+b*.06,w*.71],[h,w*.39]];
    },paint);
    for (const s of sides) {
        for (let i=0;i<17;i++) {
            const x=-3.82+i*.47;
            const j=stations.findIndex(([end])=>end>x);
            const [start,,w,l]=stations[j-1], [end,,width,lift]=stations[j];
            const t=(x-start)/(end-start);
            box(x,-.46+l+(lift-l)*t,s*(w+(width-w)*t)*.97,.24,.14,.12,glass);
        }
    }
    module('Observation collar',-.8,1.32,0);
    // Rolled white lip around the dark, recessed flight deck.
    const rim = (r,drop) => Array.from({length:36},(_,i)=>{
        const a=i*tau/36;
        return vertex(-2.88+1.39*r*Math.cos(a),2.04-.51*Math.sin(a)**2+.08*Math.cos(a)-drop,
            .96*r*Math.sin(a));
    });
    const edge=rim(1,0), inner=rim(.83,.04),well=rim(.73,.23);
    skin(rim(1.11,.8),edge,paint);
    skin(edge,inner,lamp);
    skin(inner,well,carbon);
    faces.push([glass,...well]);
    module('Bridge canopy',.6,1.1,0);
    panel([[-1.48,2.07,0],[-1.19,2.14,0],[1.55,.53,0],[1.31,.17,0],[-1.47,1.6,0]],2,1.72,glass);
    for (let i=0;i<5;i++) {
        const x=-.98+i*.49,y=2.02-i*.29;
        panel([[x-.14,y,0],[x+.04,y+.08,0],[x+.15,y-.08,0],[x-.06,y-.22,0]],2,1.94+.06*i,paint);
    }
    module('Infinite Improbability Drive',0,4.6,0).gold=true;
    box(0,.04,0,.88,.58,.66);
    for (const side of sides) motor(-5.08,.02,side*.61,.66);
});

export function telemetry(task, now) {
    if (!task) return {progress:1,power:0,phase:'DOCKED'};
    const progress = Math.min(1,Math.max(0,(now-task.start)/(task.end-task.start)));
    const power = task.kind === 'GO' ? Math.min(1,progress*6,(1-progress)*4) : 0;
    const phase = task.kind === 'BUILD' ? 'BUILD' : progress < 1/6 ? 'LAUNCH' : progress < .75 ? 'CRUISE' : 'DOCKING';
    return {progress,power,phase};
}
