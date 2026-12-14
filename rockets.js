// ABOUTME: Build the fleet and the hitchhiker's ship from rings, panels and swept fins.
// ABOUTME: Each vertex belongs to a service module with its own separation vector.

const tau = Math.PI * 2;
const steel = .62, paint = 1, carbon = .22, glass = .08, lamp = 2;

function ship(name, assemble) {
    const points = [], faces = [], modules = [], engines = [];
    let part;
    function module(label, x, y, z, spin = 0) {
        part = modules.length;
        modules.push({label, offset:[x,y,z], spin});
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
        module('Ion bell ' + (engines.length+1),-1.6,y*.3,z*.3);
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
        module('Observation deck',1.9,.38,0);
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
    assemble({module,box,panel,lathe,motor,cabin,tank,keel});
    return {name,points,faces,modules,engines};
}

const sides = [-1,1];
export const models = [
    ship('Orbital tug', ({module,box,panel,lathe,motor,cabin,tank,keel}) => {
        module('Pressure hull',0,0,0);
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
        for (const side of sides) {
            module(side>0?'Starboard wing':'Port wing',0,0,side*1.8);
            const z=side*3.55;
            panel([[-3.35,0,side*.5],[-3.7,0,z],[-2.55,0,z],[1.85,0,side*.5]],1,.2,paint);
            panel([[-3.38,0,z],[-2.97,0,z],[1.1,0,side*.68],[.38,0,side*.68]],1,.22,carbon);
            keel(z,-3.4,1.12);
            tank(-3.75,0,z,.19,1.9);
            box(-2.42,.16,side*2.65,.84,.09,.18,carbon);
            box(-2.42,.16,side*2.32,.84,.09,.18,carbon);
            module(side>0?'Starboard pod':'Port pod',-.42,-1,side*1.15);
            tank(-3.9,-.18,side*1.55,.67,4.15);
            motor(-4.87,-.18,side*1.55,.7);
        }
        module('Dorsal rudder',-.45,1.6,0);
        keel(0,-3.1,2.83);
        motor(-4.83,0,0,1.08);
        cabin(2.87,0,0,.84);
    }),
    ship('Twin ferry', ({module,box,motor,cabin,tank,keel}) => {
        module('Transfer bridge',0,0,0);
        box(-.7,0,0,3.4,.52,4.6,steel);
        for (let i=0;i<6;i++) box(-2+i*.45,.3,0,.24,.14,3.5,i%2?paint:carbon);
        tank(-2.85,0,0,.77,4.18);
        cabin(1.2,0,0,.7);
        for (const side of sides) {
            const z=side*2.05;
            module(side>0?'Starboard ferry':'Port ferry',.24,0,side*1.5);
            tank(-3.77,0,z,.92,7.8);
            keel(z,-3.44,2);
            for (let i=0;i<7;i++) box(.24+i*.32,.22,z+side*.895,.2,.29,.09,glass);
            for (let i=0;i<3;i++) box(-2.68+i*.5,.91,z,.37,.18,.46,carbon);
            tank(-3.44,-.18,side*3.05,.34,3.6);
            motor(-4.74,0,z,1.13);
        }
    }),
    ship('Ring surveyor', ({module,box,lathe,motor,cabin,tank}) => {
        module('Survey mast',0,0,0);
        tank(-3.7,0,0,.74,5.97);
        for (let i=0;i<7;i++) lathe(0,0,[[i*.27,.79,carbon],[i*.27+.13,.79,steel]]);
        cabin(2,0,0,1);
        module('Signal probe',2.6,0,0);
        tank(3.67,0,0,.155,1.59);
        motor(-4.69,0,0,.99);
        for (const side of sides) {
            const x=-1.45+side*.83;
            module(side>0?'Fore wheel':'Aft wheel',side*1.2,0,0,side);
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
    ship('Heavy lifter', ({module,box,motor,cabin,tank}) => {
        module('Container spine',0,0,0);
        box(-.35,0,0,7.1,1.62,2.27,steel);
        for (let i=0;i<10;i++) box(-3.38+i*.44,.85,0,.34,.21,1.78,i%3 ? carbon : paint);
        box(1.95,.84,0,1.39,1.49,2.52,paint);
        box(1.94,1.46,0,1.57,.44,2.71,carbon);
        for (let i=0;i<7;i++) box(2.73,1.47,(i-3)*.34,.08,.14,.24,lamp);
        cabin(2.98,0,0,.84);
        motor(-4.79,0,0,1);
        for (const side of sides) {
            const z=side*1.87;
            module(side>0?'Starboard cradle':'Port cradle',0,-1,side*.6);
            tank(-3.99,-.78,z,.68,6.98);
            motor(-4.94,-.78,z,.84);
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

export const heart = ship('Heart of Gold', ({module,box,panel,lathe,motor}) => {
    module('Probability keel',0,0,0);
    lathe(0,0,[[-3.6,.43,steel,.82],[-2.9,.64,paint,1.1],[-1,.88,paint,1.5],
        [1.8,.76,paint,1.12],[3.7,.44,paint,.66],[4.8,.09,lamp,.12]],32);
    module('Sky lounge',.82,1.3,0);
    lathe(.62,0,[[-1,.18,steel,.46],[.1,.56,glass,.87],[.32,.58,steel,.88],
        [.36,.59,lamp,.88],[.4,.58,steel,.88],[1.4,.5,glass,.7],[2.95,.01,glass]],24);
    for (const side of sides) {
        module(side>0?'Sun sail':'Moon sail',0,.4,side*2);
        panel([[3,0,side*.42],[-3.9,.48,side*4.3],[-2.55,0,side*.6]],1,.19,paint);
        panel([[1.5,.13,side*1.1],[-3.65,.62,side*4.12],[-1.7,.14,side*1.5]],1,.06,carbon);
        panel([[.85,.19,side*1.65],[-3.8,.69,side*4.24],[-1.7,.22,side*2.4]],1,.04,lamp);
        lathe(.46,side*4.08,[[-4.17,.14,lamp],[-3.66,.22,steel],[-2.1,.02,paint]],12);
        module('Starlight gallery',.2,-.72,side*1.1);
        for(let i=0;i<10;i++) box(-1.6+i*.34,.32,side*(1.36-i*.035),.17,.14,.16,lamp);
        module('Aurora ring',-.7,0,side*1.3);
        lathe(0,side*1.7,[[-2.48,.74,carbon],[-2.48,.94,paint],[-2.2,1,lamp],
            [-2,1,paint],[-1.8,.9,steel],[-1.8,.74,paint],[-2.48,.74,glass]],32);
        motor(-3.07,0,side*1.7,.51);
    }
    motor(-4.48,0,0,.75);
});

export function telemetry(task, now) {
    if (!task) return {progress:1,power:0,phase:'DOCKED'};
    const progress = Math.min(1,Math.max(0,(now-task.start)/(task.end-task.start)));
    const power = task.kind === 'GO' ? Math.min(1,progress*6,(1-progress)*4) : 0;
    const phase = task.kind === 'BUILD' ? 'BUILD' : progress < 1/6 ? 'LAUNCH' : progress < .75 ? 'CRUISE' : 'DOCKING';
    return {progress,power,phase};
}
