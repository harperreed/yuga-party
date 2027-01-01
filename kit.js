// ABOUTME: Work out how high a stack of rocket parts flies, one engine at a time.
// ABOUTME: Keep the parts, landmarks and saved design apart from drawing and touch.

const parts={engine:[1,1.25,1.5],tank:[.6,.6,.6],cabin:[.8,.8,.8]};
const flames=[1,1.4,1.8];
// Each bubble floats at its own height. Side parts come in pairs, so one entry weighs both.
export const extras={
    rocket:{sheet:3,slot:15,at:45,mass:.4,push:38,flame:'#ffcf3a'},
    duck:{sheet:1,slot:6,at:300,mass:.2,magnet:true},
    ball:{sheet:1,slot:8,at:750,mass:-.45},
    truck:{sheet:1,slot:14,at:1300,mass:.6,push:60,flame:'#ff9fe0'},
    bear:{sheet:1,slot:7,at:2200,mass:.1,fuel:2},
    castle:{sheet:2,slot:7,at:3600,mass:.8,push:45,flame:'#9fd0ff'},
    volcano:{sheet:2,slot:11,at:5600,mass:.7,push:150,flame:'#ff7a1c'},
    saucer:{sheet:3,slot:14,at:9000,mass:-.3,float:true}
};
export const landmarks=[
    {name:'Clouds',at:220},
    {name:'Jet',at:500,sheet:2,slot:2},
    {name:'Satellite',at:1000,sheet:3,slot:12},
    {name:'Hubble',at:1800,probe:[1,0]},
    {name:'Moon',at:3000,world:[0,1]},
    {name:'Mars',at:5000,world:[1,1]},
    {name:'Jupiter',at:8000,world:[2,1]},
    {name:'Saturn',at:12000,world:[0,2]},
    {name:'Milliways',at:17000,probe:[2,1]}
];

export const roomFor=best=>3+landmarks.filter(place=>best>=place.at).length;
export const starter=()=>({best:0,owned:[],nose:0,stack:[{kind:'engine',art:0},{kind:'cabin',art:0}]});

export function validKit(save) {
    if(!save || !Number.isFinite(save.best) || save.best<0 || ![0,1,2].includes(save.nose)) return false;
    const {owned,stack}=save;
    if(!Array.isArray(owned) || new Set(owned).size!==owned.length || !owned.every(name=>Object.hasOwn(extras,name))) return false;
    return Array.isArray(stack) && stack.length<=roomFor(save.best) && stack.every(p=>
        p && Object.hasOwn(parts,p.kind) && [0,1,2].includes(p.art) && (p.side===undefined || owned.includes(p.side)));
}

const sides=stack=>stack.flatMap(p=>p.side?[extras[p.side]]:[]);
function stageEnd(stack) {
    const next=stack.findIndex((p,i)=>i && p.kind==='engine');
    return next<0?stack.length:next;
}
export function fuelFor(stack) {
    const stage=stack.slice(0,stageEnd(stack));
    return 3+3.5*stage.filter(p=>p.kind==='tank').length+sides(stage).reduce((sum,e)=>sum+(e.fuel ?? 0),0);
}

// Anything below the lowest engine has nothing to push it, so it stays on the pad.
export function launch(design) {
    const lowest=design.findIndex(p=>p.kind==='engine');
    const stack=lowest<0?[]:design.slice(lowest);
    return {h:0,v:0,top:0,stack,left:lowest<0?[]:design.slice(0,lowest),fuel:stack.length?fuelFor(stack):0};
}

export function advance(flight,dt) {
    const strapped=sides(flight.stack);
    const weight=.3+flight.stack.reduce((sum,p)=>sum+parts[p.kind][p.art],0)+strapped.reduce((sum,e)=>sum+e.mass,0);
    const gravity=15/(1+flight.h/40000)*(strapped.some(e=>e.float)?.5:1);
    let thrust=0;
    if(flight.fuel>0) {
        const burn=flames[flight.stack[0].art];
        // Even a hopeless rocket hops, so Go always does something.
        thrust=Math.max(gravity+5,(58*burn+strapped.reduce((sum,e)=>sum+(e.push ?? 0),0))/Math.max(.7,weight));
        flight.fuel=Math.max(0,flight.fuel-burn*dt);
    }
    flight.v+=(thrust-gravity)*dt;
    flight.h=Math.max(0,flight.h+flight.v*dt);
    flight.top=Math.max(flight.top,flight.h);
}

export const canDrop=flight=>stageEnd(flight.stack)<flight.stack.length;
export function dropStage(flight) {
    const spent=flight.stack.slice(0,stageEnd(flight.stack));
    flight.stack=flight.stack.slice(spent.length);
    flight.v+=30;
    flight.fuel=fuelFor(flight.stack);
    return spent;
}
