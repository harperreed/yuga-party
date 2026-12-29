// ABOUTME: Build a little town by painting lots and connected transport lines.
// ABOUTME: Give each road or railway a vehicle that follows its junctions and turns.

import {mapControls} from './town-map.js';

const blockWidth=8,blockHeight=10,blockSize=blockWidth*blockHeight;
const columns=blockWidth*3,rows=blockHeight*3,capacity=columns*rows;
const column=i=>i%columns;
const row=i=>Math.floor(i/columns);
const center=blockHeight*columns+blockWidth;
const widthOf=lots=>lots.length===blockSize?blockWidth:columns;

// Reading a small save leaves its original snapshots intact until the player edits.
function cityMap(lots) {
    if (lots.length===capacity) return lots;
    const map=Array(capacity).fill('grass');
    lots.forEach((type,i)=>map[center+Math.floor(i/blockWidth)*columns+i%blockWidth]=type);
    return map;
}

function focus(lot) {
    const x=Math.max(0,Math.min(columns-blockWidth,column(lot)-blockWidth/2));
    const y=Math.max(0,Math.min(rows-blockHeight,row(lot)-blockHeight/2));
    return y*columns+x;
}
export function buildingView(corner,wide) {
    const x=(column(corner)+blockWidth/2)/columns;
    const y=(row(corner)+blockHeight/2)/rows;
    return {x:wide?y:x,y:wide?x:y,zoom:columns/blockWidth};
}
const routes=['road','rail','crossing'];
const bridges=new Map(routes.map(type=>[type+' bridge',type]));
const wet=type=>type==='pond'||bridges.has(type);
const surface=type=>bridges.get(type) || type;
const transport=type=>routes.includes(surface(type));

function overlay(lot,tool) {
    if (landmarks[lot] && tool!=='grass') return lot;
    if (tool==='pond' && transport(lot)) return surface(lot)+' bridge';
    if (!transport(tool)) return tool;
    const line=transport(lot) && surface(lot)!==tool?'crossing':tool;
    return wet(lot)?line+' bridge':line;
}

export function stroke(lots,from,to,type) {
    // Walk through cell edges so even a diagonal swipe leaves a continuous route.
    const width=widthOf(lots);
    const dx=to%width-from%width,dy=Math.floor(to/width)-Math.floor(from/width);
    let x=0,y=0;
    function paint(i) {
        lots[i]=overlay(lots[i],type);
    }
    paint(from);
    while (from!==to) {
        if ((2*x+1)*Math.abs(dy)<(2*y+1)*Math.abs(dx)) {
            from+=Math.sign(dx);
            x++;
        } else {
            from+=Math.sign(dy)*width;
            y++;
        }
        paint(from);
    }
}

function beside(lots,i) {
    const width=widthOf(lots);
    return [i%width<width-1?i+1:-1,i+width,i%width?i-1:-1,i-width].filter(j=>j>=0 && j<lots.length);
}
function links(lots,i,type) {
    return beside(lots,i).filter(j=>type==='pond'?wet(lots[j]):
        surface(lots[j])===type || surface(lots[j])==='crossing');
}

const destinations=['park','bakery','school','pond'];

function connected(a,b) {
    return a===b || a==='crossing' || b==='crossing';
}

// Search outwards once per destination. All families can follow the same directions.
function journeys(lots,homes,place) {
    const steps=new Map();
    lots.forEach((type,i)=>{
        if (place==='pond'?wet(type):type===place) steps.set(i,null);
    });
    for (const [here,toward] of steps) {
        for (const next of beside(lots,here)) {
            if (steps.has(next)) continue;
            if (homes.has(next)) {
                // A front door can end a trip but cannot carry traffic.
                if (homes.get(next).trips.has(place)) continue;
                const path=[next];
                for (let i=here;i!==null;i=steps.get(i)) path.push(i);
                homes.get(next).trips.set(place,path);
            } else if (transport(lots[next]) &&
                (toward===null || connected(surface(lots[here]),surface(lots[next])))) {
                steps.set(next,here);
            }
        }
    }
}

function buildingSites(lots,home) {
    const route=new Set([home]),sites=new Set();
    for (const i of route) {
        for (const j of beside(lots,i)) {
            if (lots[j]==='grass') sites.add(j);
            if (transport(lots[j]) && (i===home || connected(surface(lots[i]),surface(lots[j])))) route.add(j);
        }
    }
    return sites;
}

export function neighborhood(lots) {
    const homes=new Map(),empty=new Set();
    let population=0;
    lots.forEach((type,i)=>{
        if (type==='grass') empty.add(i);
        if (type==='house') homes.set(i,{trips:new Map()});
    });
    for (const place of destinations) journeys(lots,homes,place);
    for (const family of homes.values()) population+=1+family.trips.size;
    // Help the least connected family first. Never suggest replacing a building.
    if (empty.size) {
        for (const [home,family] of [...homes].sort((a,b)=>a[1].trips.size-b[1].trips.size)) {
            const wish=destinations.find(type=>!family.trips.has(type));
            if (!wish) break;
            const sites=buildingSites(lots,home);
            if (sites.size) return {homes,population,wish,sites};
        }
    }
    return {homes,population,wish:empty.size?'house':null,sites:empty};
}

export function traffic(lots,previous=[]) {
    const fleet=[],seen={road:new Set(),rail:new Set()};
    function start(type,i) {
        if (seen[type].has(i)) return;
        const route=new Set([i]);
        for(const tile of route) {
            seen[type].add(tile);
            for(const j of links(lots,tile,type)) route.add(j);
        }
        if (route.size<2) return;
        const active=previous.find(v=>v.type===type && route.has(v.at) && route.has(v.next));
        fleet.push(active || {type,at:i,next:links(lots,i,type)[0],progress:0});
    }
    lots.forEach((lot,i)=>{
        const type=surface(lot);
        if (type==='road' || type==='crossing') start('road',i);
        if (type==='rail' || type==='crossing') start('rail',i);
    });
    return fleet;
}

export function move(lots,v,steps) {
    v.progress+=steps;
    while (v.progress>=1) {
        const choices=links(lots,v.next,v.type).filter(i=>i!==v.at);
        const next=choices.length ? choices[Math.floor(Math.random()*choices.length)] : v.at;
        v.at=v.next;
        v.next=next;
        v.progress--;
    }
}

const svg=body=>`<svg viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
const shadow='<ellipse cx="32" cy="53" rx="29" ry="8" fill="#28724955"/>';
function house(i) {
    const color=['#fa4d51','#6762db','#2aa8ce','#f18c23','#ea568e'][i%5];
    return shadow+`<path d="M26 48h12l5 16H21Z" fill="#ffe49a"/>
        <rect x="39" y="8" width="10" height="22" rx="2" fill="#ab5040"/>
        <path d="M8 54V27L32 9l24 18v27Z" fill="#fff2ce"/>
        <path d="M8 30 32 14l24 16v6L32 20 8 36" fill="#a55c59"/>
        <path d="M5 29 32 9l27 20" stroke="${color}" stroke-width="9"/>
        <circle cx="32" cy="26" r="4" fill="${color}"/>
        <path d="M25 54V42a7 7 0 0 1 14 0v12Z" fill="${color}"/>
        <path class="windows" d="M13 36h9v10h-9zm29 0h9v10h-9Z" fill="#55bbda"/>
        <path d="M10 47h12m20 0h12" stroke="#ffad3b" stroke-width="3"/>
        <circle cx="35" cy="46" r="1.6" fill="#fff"/>`;
}
function park(i) {
    const blossom=i%3===0;
    return shadow+`<path d="M22 53V27m24 26V40" stroke="#8c522e" stroke-width="7"/>
        <circle cx="22" cy="25" r="20" fill="${blossom?'#d85982':'#197e55'}"/>
        <circle cx="19" cy="20" r="17" fill="${blossom?'#ff96b4':'#37b750'}"/>
        <circle cx="14" cy="14" r="7" fill="#fff5"/>
        <path d="M46 9 32 33h6L27 46h36L54 33h6Z" fill="#128c69"/>
        <path d="M46 9 32 33h14Z" fill="#58d87b"/>
        <path d="M8 50h.1m19 5h.1m9-4h.1" stroke="#ffea6b" stroke-width="5"/>`;
}

function apartments(i,people) {
    const color=['#f9605b','#7766d8','#1e99cc','#ee8744','#df5388'][i%5];
    const roof=34-(people-3)*10;
    let floors='';
    for(let y=roof+3;y<48;y+=10) {
        floors+='<path class="glass" stroke="#4180a6" stroke-width="6" d="M16 '+y+'h4m10 0h4m10 0h4"/>';
    }
    return shadow+`<rect x="8" y="${roof-6}" width="48" height="${62-roof}" rx="4" fill="#fff2cb"/>
        <path d="M8 ${roof-5}h48M10 52h12m20 0h12" stroke="${color}" stroke-width="8"/>
        ${floors}<path d="M28 56V46h8v10" fill="${color}"/>
        <path d="M22 56h20l6 8H16" fill="#ffdb99"/>`;
}

function school() {
    return shadow+`<rect x="3" y="27" width="58" height="28" rx="4" fill="#f39241"/>
        <path d="M3 28h58" stroke="#6355c7" stroke-width="6"/>
        <path d="M32 18V4h12l-2 4 2 4H32" fill="#ff4955" stroke="#a34856" stroke-width="2"/>
        <path d="M17 55V25l15-12 15 12v30" fill="#ffdb71"/>
        <path d="M15 26 32 14l17 12" stroke="#a73641" stroke-width="5"/>
        <circle cx="32" cy="29" r="8" fill="white"/>
        <path d="M32 24v5l4 2" stroke="#383663" stroke-width="3"/>
        <path d="M25 55V42h14v13" fill="#6064bf"/>
        <path class="glass" d="M10 36v8m44-8v8" stroke="#b4edff" stroke-width="6"/>
        <path d="M20 56h24" stroke="white" stroke-width="4"/>`;
}

function bakery() {
    return shadow+`<rect x="6" y="20" width="52" height="35" rx="5" fill="#fff1d7"/>
        <rect x="11" y="35" width="24" height="15" rx="3" fill="#6accea"/>
        <path d="M40 54V35h12v19" fill="#d15a62"/>
        <path d="M14 47l6-4 4 4 5-4 3 4" stroke="#ffce67" stroke-width="4"/>
        <path d="M4 28l5-12h46l5 12" fill="#ff657e"/>
        <path d="M8 29h48" stroke="#df3f60" stroke-width="9"/>
        <path d="M18 29l2-11m12 11V18m14 11-2-11" stroke="#fff4d9" stroke-width="8"/>
        <path d="M19 18Q14 2 32 2T45 18Z" fill="#ffbd42" stroke="#a55b33"/>
        <path d="M25 7l2 4m5-5 2 4m5-3 2 4" stroke="#fff1b4" stroke-width="3"/>`;
}

function pond(i,angles) {
    const water=angles.map(a=>`<path transform="rotate(${a} 32 32)" d="M31 6H64V58H31Z" fill="#40bded"/>`).join('');
    return `<circle cx="32" cy="32" r="30" fill="#fff3a3"/>${water}
        <circle cx="32" cy="32" r="26" fill="#40bded"/>
        <path d="M17 45q5 3 10 0t10 0m-8-29h9" stroke="#b8f5ff" stroke-width="3"/>
        ${i%3===1?'<path d="M22 21a10 10 0 1 0 1 4l-8 1Z" fill="#39a974"/><circle cx="14" cy="22" r="5" fill="#ff97b0"/>':
        '<path d="M16 28q2 19 26 9v-8q-20 6-26-1" fill="#ffcb25"/><circle cx="39" cy="25" r="9" fill="#ffe23f"/><circle cx="42" cy="23" r="2" fill="#33244c"/><path d="M46 26h6" stroke="#ff813b" stroke-width="4"/>'}`;
}

function friend(i) {
    return `<path d="M13 60V49a19 17 0 0 1 38 0v11" fill="${['#fc526b','#7c64d4','#28bcca'][i%3]}"/>
        <circle cx="32" cy="26" r="22" fill="${['#ffc893','#b77546','#edab80'][i%3]}"/>
        <path d="M8 29Q5 1 32 1T56 29Q40 26 34 14Q26 26 8 29" fill="#502848"/>
        <path d="M23 29v1m18-1v1" stroke="#32183c" stroke-width="5"/>
        <path d="M27 37q5 5 10 0" stroke="#63303c" stroke-width="3"/>`;
}

const sunshine='<circle cx="32" cy="32" r="16" fill="#ffbb19"/><path stroke="#f89421" stroke-width="6" d="M32 4v4m0 48v4M4 32h4m48 0h4M12 12l3 3m34 34 3 3M12 52l3-3m34-34 3-3"/>';
const moon='<path d="M43 5A27 27 0 1 0 59 40Q24 45 43 5" fill="#ffdb63"/><path d="M51 5l3 10 9 2-9 3-3 9-3-9-9-3 9-2Z" fill="white"/>';
const heart='<path d="M32 57Q-9 26 9 12Q22 3 32 18Q42 3 55 12Q73 26 32 57" fill="#ec4564"/>';
const landmarks={wheel:5,castle:12,rocket:20};
const giftBox=`<path d="M7 25h50v32H7" fill="#ee4560"/><path d="M4 17h56v14H4" fill="#ff6c71"/>
    <path d="M27 17h10v40H27" fill="#ffdd46"/>
    <path d="M32 17Q8 21 15 8T32 17Q56 21 49 8T32 17" stroke="#ffb916" stroke-width="6"/>`;

function landmark(type) {
    if (type==='wheel') {
        const seats=['#fb4774','#ffcf39','#41c9ea','#8951c9','#f95942','#fada68','#35bf8a','#6e72ff'];
        return shadow+`<path d="M17 58l15-34 15 34" stroke="#634674" stroke-width="6"/>
            <g class="seats"><circle cx="32" cy="27" r="21" stroke="#c84455" stroke-width="4"/>
            ${seats.map((color,i)=>`<g transform="rotate(${i*45} 32 27)">
                <path d="M32 27V6" stroke="#fff7d4" stroke-width="3"/>
                <rect x="26" y="0" width="12" height="12" rx="4" fill="${color}" stroke="#632f63" stroke-width="1.5"/></g>`).join('')}
            </g><circle cx="32" cy="27" r="6" fill="#ffde60" stroke="#b64553"/>`;
    }
    if (type==='castle') return shadow+`<path d="M32 23V2h17l-6 5 6 5H32" fill="#ff4668" stroke="#b33f65"/>
        <path d="M14 55V29l18-16 18 16v26" fill="#fff0dd"/>
        <path d="M12 30l20-17 20 17" stroke="#8d56c5" stroke-width="5"/>
        <path d="M6 55V24h13v31m26 0V24h13v31" fill="#ea98d2"/>
        <path d="M1 27 12 9l12 18m16 0L52 9l11 18" fill="#6664e9"/>
        <path class="glass" d="M12 33v5m40-5v5" stroke="#52296c" stroke-width="4"/>
        <path d="M24 55V44a8 8 0 0 1 16 0v11" fill="#a13968"/>
        <path d="M18 57h28" stroke="#fff1aa" stroke-width="4"/>`;
    return shadow+`<path d="M6 56h52" stroke="#404d82" stroke-width="8"/>
        <path d="M12 54V13h14m-14 9h11m-11 9h11" stroke="#7e7c92" stroke-width="4"/>
        <g class="spaceship"><g class="town-flame">
        <path d="M28 46Q27 59 35 78Q43 59 42 46" fill="#ff7232"/>
        <path d="M31 46Q30 54 35 67Q40 54 39 46" fill="#ffe347"/></g>
        <path d="M18 52Q16 35 35 29Q53 36 52 52L35 45Z" fill="#ef3954"/>
        <path d="M26 47Q19 16 35 2Q51 16 44 47Z" fill="#fffbec"/>
        <path d="M26 15Q29 6 35 2Q41 6 44 15" fill="#ea3754"/>
        <circle cx="35" cy="26" r="6" fill="#56ccf9" stroke="#434977"/>
        <path d="M29 46h12" stroke="#344775" stroke-width="5"/></g>`;
}


function route(type,angles) {
    const extend=body=>angles.map(angle=>`<g transform="rotate(${angle} 32 32)">${body}</g>`).join('');
    if (type==='road') {
        return '<circle cx="32" cy="32" r="22" fill="#505776"/>'+
            extend('<path d="M32 10H64V54H32Z" fill="#505776"/>')+
            extend('<path d="M46 32H56" stroke="#ffeb9f" stroke-width="4"/>');
    }
    if (angles.length===2 && Math.abs(angles[0]-angles[1])===180) {
        return `<g transform="rotate(${angles[0]} 32 32)"><path d="M0 11h64v42H0" fill="#af835d"/>
            <path d="M8 14v36m16-36v36m16-36v36m16-36v36" stroke="#714632" stroke-width="8"/>
            <path d="M0 21h64M0 43h64" stroke="#eff1ff" stroke-width="5"/></g>`;
    }
    return '<circle cx="32" cy="32" r="19" fill="#af835d"/>'+
        extend('<path d="M32 11H64V53H32Z" fill="#af835d"/>')+
        extend('<path d="M41 13V51M56 13V51" stroke="#714632" stroke-width="8"/>')+
        extend('<path d="M32 21H64M32 43H64" stroke="#e9edff" stroke-width="5"/>')+
        '<circle cx="32" cy="32" r="11" stroke="#e9edff" stroke-width="5" fill="#90593f"/>';
}

function picture(type,i=0,angles=[],people=1) {
    if (type==='map') return `<path d="M4 13l18-7 20 7 18-7v45l-18 7-20-7-18 7Z" fill="#8bdf7c" stroke="#295285" stroke-width="4"/>
        <path d="M22 8l20 7v41l-20-7Z" fill="#56b967"/>
        <path d="M7 37q11-11 20 1t30-5" stroke="#5ccaff" stroke-width="8"/>
        <path d="M32 42C-5-5 69-5 32 42Z" fill="#fe5358" stroke="#ae3849"/>
        <circle cx="32" cy="19" r="6" fill="#fff"/>`;
    if (landmarks[type]) return landmark(type);
    if (type==='house' && people>=3) return apartments(i,people);
    if (type==='school') return school();
    if (type==='bakery') return bakery();
    if (type==='pond') return pond(i,angles);
    if (type==='house') return house(i);
    if (type==='park') return park(i);
    if (transport(type)) return route(type,angles.length?angles:[0,180]);
    if (type==='erase') return '<path d="M6 39 36 6l22 18-28 30H19Z" fill="#ff7894"/><path d="M6 39 18 26l22 17-10 11H19Z" fill="white"/><path d="M6 39 36 6l22 18-28 30H19ZM26 54h31" stroke="#342955" stroke-width="4"/>';
    if (type==='undo') return '<path d="M24 9 9 24l15 15M11 24h28a15 15 0 0 1 0 30H27" stroke="#342955" stroke-width="8"/>';
    if (type==='redo') return '<g transform="translate(64 0) scale(-1 1)">'+picture('undo')+'</g>';
    if (type==='clear') return '<path d="M14 20h36l-4 37H18Z" fill="#fff"/><path d="M9 17h46M24 16V7h16v9M27 28v18m10 0V28" stroke="#342955" stroke-width="6"/>';
    return i%4===0 ? '<path d="M20 39 16 32m4 7 5-9" stroke="#599a48" stroke-width="3"/>' :
        i%7===0 ? '<circle cx="43" cy="17" r="4" fill="#fff8cf"/><circle cx="36" cy="24" r="3" fill="#ffeb79"/>' : '';
}

function vehicle(type) {
    const el=document.createElement('span');
    el.className=type==='road'?'town-car':'town-train';
    el.innerHTML=svg(type==='road'?`<path d="M13 17h36M13 47h36" stroke="#242343" stroke-width="8" stroke-dasharray="7 21"/>
        <rect x="4" y="15" width="56" height="34" rx="12" fill="#ff5447"/>
        <rect x="12" y="18" width="34" height="28" rx="8" fill="#19345e"/>
        <rect x="18" y="17" width="20" height="30" rx="6" fill="#ffbb3d"/>
        <path d="M56 24v1m0 14v1" stroke="white" stroke-width="6"/>`:
        `<path d="M13 17h36M13 47h36" stroke="#28243d" stroke-width="8" stroke-dasharray="6 8"/>
        <rect x="11" y="17" width="48" height="30" rx="10" fill="#158bc9"/>
        <rect x="1" y="12" width="27" height="40" rx="5" fill="#ffe04c"/>
        <path d="M22 19v26M34 20v24" stroke="#22466f" stroke-width="5"/>
        <circle cx="46" cy="32" r="9" fill="#243354"/>
        <circle cx="43" cy="23" r="6" fill="#fff"/>
        <circle cx="34" cy="11" r="8" fill="#fffc"/>`);
    return el;
}

function bridge(deck) {
    return '<rect width="64" height="64" fill="#40bded"/>'+
        '<path d="M4 5h8m35 53h12M5 60h3m42-55h7" stroke="#b1ecff" stroke-width="3"/>'+deck;
}

const saveKey='vogon-town-v1';
const palette=['house','road','rail','park','pond','bakery','school','map','erase','undo','redo','clear'];
const maxEdits=32;
const lotTypes=new Set(['grass','house',...routes,...bridges.keys(),...destinations,...Object.keys(landmarks)]);

export function readTown(text) {
    const {peak,maps,redo=[],corner}=JSON.parse(text);
    if (!Number.isInteger(peak) || peak<0 || peak>capacity*5 || !Array.isArray(maps) || !maps.length ||
        !Array.isArray(redo) || maps.length+redo.length>maxEdits+1 ||
        [...maps,...redo].some(map=>!Array.isArray(map) || ![blockSize,capacity].includes(map.length) ||
            map.some(type=>!lotTypes.has(type)))) {
        throw Error('Invalid Tiny Town map');
    }
    const state={peak,maps};
    if (redo.length) state.redo=redo;
    if (Number.isInteger(corner) && corner>=0 && column(corner)<=columns-blockWidth &&
        row(corner)<=rows-blockHeight) state.corner=corner;
    return state;
}

function starter() {
    const town=Array(blockSize).fill('grass');
    town.splice(18,4,'house','park','house','park');
    for (const [from,to] of [[9,14],[14,38],[38,33],[33,9]]) stroke(town,from,to,'rail');
    stroke(town,49,54,'road');
    stroke(town,54,70,'road');
    return town;
}

let town,history=[],redo=[],stored,peak=0,pending=false,corner=center;
function load() {
    if (pending) return;
    try {
        const text=localStorage.getItem(saveKey);
        if (town && text===stored) return;
        const state=text===null?{peak:0,maps:[]}:readTown(text);
        stored=text;
        peak=state.peak;
        history=state.maps;
        redo=state.redo || [];
        corner=state.corner??center;
        town=cityMap(history.pop() || starter());
    } catch {
        // Keep playing in memory. Leave unreadable data alone.
        stored=undefined;
        town??=cityMap(starter());
    }
}
function saveTown() {
    pending=true;
    try {
        // Don't replace a different tab's work or a save we couldn't read.
        if (stored===undefined || localStorage.getItem(saveKey)!==stored) return;
        const text=JSON.stringify({peak,maps:[...history,town],redo,corner});
        localStorage.setItem(saveKey,text);
        stored=text;
        pending=false;
    } catch {
        // Retry on the next edit or when leaving the game.
    }
}


export function tinyTown(toy,sound) {
    load();
    toy.classList.remove('night');
    toy.innerHTML=`<div id="town-status">
        <div>${svg(friend(1))}<output id="town-population" aria-label="Residents"></output>
            <small id="town-save-warning" role="status" hidden>⚠ Not saved</small>
        </div>
        <button id="town-wish">${svg(friend(0))}<b></b></button>
        <button id="town-gift" aria-label="Landmarks" aria-expanded="false" aria-controls="town-prizes">${svg(giftBox)}</button>
        <button id="town-sky" aria-label="Night" aria-pressed="false">${svg(sunshine)}</button>
        </div>
        <div id="town-nav" role="group" aria-label="City map" hidden>
            <button id="map-out" aria-label="Zoom out">−</button>
            <button id="map-in" aria-label="Zoom in">+</button>
            <button id="map-center" aria-label="Back to town center">
                ${svg('<path d="M32 4v56M4 32h56" stroke="#1865c7" stroke-width="6"/><circle cx="32" cy="32" r="19" stroke="#1865c7" fill="white" stroke-width="6"/><circle cx="32" cy="32" r="10" fill="#2880ed"/>')}
            </button>
            <button id="map-layers"></button>
        </div>
        <div id="town-field"><div id="town-board"><div id="town-world">
        <div id="town-grid"></div><div id="town-map-frame" hidden></div></div></div>
        <div id="town-prizes" hidden role="group" aria-label="Town landmarks"></div></div>
        <div id="town-tools" role="group" aria-label="Building tools"></div>`;
    const board=toy.querySelector('#town-board'),grid=toy.querySelector('#town-grid');
    const tools=toy.querySelector('#town-tools');
    const count=toy.querySelector('#town-population'),wish=toy.querySelector('#town-wish');
    const sky=toy.querySelector('#town-sky');
    const outline=toy.querySelector('#town-map-frame');
    const world=toy.querySelector('#town-world'),nav=toy.querySelector('#town-nav');
    const layers=nav.querySelector('#map-layers');
    let overview=false,streets=true;
    const navigation=mapControls(board,nav,framePosition,build,explore);
    function explore() {
        shelf(false);
        stopShow();
        overview=true;
        streets=false;
        render();
        return buildingView(corner,wide);
    }
    layers.onclick=()=>{
        navigation.cancel();
        streets=!streets;
        render();
        sound('pop');
    };
    function framePosition(point) {
        if (point) {
            const index=(n,length)=>Math.min(length-1,Math.max(0,Math.floor(n*length)));
            corner=focus(index(wide?point.y:point.x,columns)+columns*index(wide?point.x:point.y,rows));
        }
        const view=buildingView(corner,wide);
        outline.style.left=(view.x-.5/view.zoom)*100+'%';
        outline.style.top=(view.y-.5/view.zoom)*100+'%';
        return view;
    }
    const visible=i=>column(i)>=column(corner) && column(i)<column(corner)+blockWidth &&
        row(i)>=row(corner) && row(i)<row(corner)+blockHeight;
    const lotAt=slot=>overview?slot:corner+slot%blockWidth+Math.floor(slot/blockWidth)*columns;
    const tileAt=i=>tiles[overview?i:(row(i)-row(corner))*blockWidth+column(i)-column(corner)];
    const warning=toy.querySelector('#town-save-warning');
    function save() {
        saveTown();
        warning.hidden=!pending;
    }
    let hinted=false,walkers=[];
    const gift=toy.querySelector('#town-gift'),prizes=toy.querySelector('#town-prizes');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function shelf(open) {
        prizes.hidden=!open;
        gift.ariaExpanded=String(open);
    }
    gift.onclick=()=>{
        release();
        shelf(prizes.hidden);
        gift.classList.remove('ready');
        sound('pop');
    };
    for (const [type,goal] of Object.entries(landmarks)) {
        const key=document.createElement('button');
        key.dataset.landmark=type;
        key.innerHTML=svg(landmark(type))+'<b></b>';
        key.onclick=()=>{
            release();
            overview=false;
            selected=type;
            hinted=false;
            shelf(false);
            render();
            sound('snap');
        };
        key.title=type+' · '+goal;
        prizes.append(key);
    }

    function play(i) {
        const type=town[i];
        const stage=document.createElement('div');
        stopShow();
        stage.className='town-show';
        stage.dataset.show=type;
        const tile=tileAt(i),field=toy.querySelector('#town-field');
        field.append(stage);
        const rect=tile.getBoundingClientRect(),area=stage.getBoundingClientRect();
        const x=rect.left-area.left+rect.width/2,y=rect.top-area.top+rect.height/2;
        const centerX=area.width/2,centerY=area.height/2;
        const size=Math.min(168,area.width*.42,area.height*.48);
        stage.innerHTML=svg(landmark(type));
        const prop=stage.firstChild;
        prop.style.width=prop.style.height=size+'px';
        const duration=reduced.matches?900:2700;
        sound('bell');
        if (!reduced.matches) {
            const start=`translate(${x-centerX}px,${y-centerY}px) scale(${rect.width/size})`;
            prop.animate([{transform:start},{transform:'none',offset:.23},{transform:'none',offset:.73},
                {transform:type==='rocket'?'none':start}],{duration});
            if (type==='rocket') {
                prop.querySelector('.town-flame').animate({opacity:[0,1,.7,1]}, {delay:700,duration:230,iterations:6});
                prop.querySelector('.spaceship').animate({transform:['translateY(0)','translateY(-430%)']},
                    {delay:950,duration:1500,easing:'ease-in',fill:'forwards'});
            }
            if (type==='wheel') prop.querySelector('.seats').animate({rotate:['0deg','360deg']},duration);
            if (type==='castle') {
                for (let k=0;k<3;k++) {
                    const burst=document.createElement('div');
                    burst.style.left=[25,75,50][k]+'%';
                    burst.style.top=[35,31,18][k]+'%';
                    burst.innerHTML=svg(Array.from({length:12},(_,a)=>
                        `<path transform="rotate(${a*30} 32 32)" d="M32 4v11" stroke="${a%2?'#fff68e':'#ff6298'}" stroke-width="5"/>`).join(''));
                    stage.append(burst);
                    burst.animate([{transform:'scale(.1)'},{opacity:1,offset:.5},{transform:'scale(1.6)',opacity:0}],
                        {delay:420+k*450,duration:850,fill:'both'});
                }
            }
        }
        stage.animate({opacity:[0,1,1,1,1,0]},duration).onfinish=()=>stage.remove();
    }
    function stopShow() {
        const stage=toy.querySelector('.town-show');
        if (!stage) return;
        for (const effect of stage.getAnimations({subtree:true})) effect.cancel();
        stage.remove();
    }
    wish.onclick=()=>{
        release();
        if (!wish.dataset.wish) return;
        shelf(false);
        selected=wish.dataset.wish;
        overview=false;
        hinted=true;
        const sites=neighborhood(town).sites;
        if (![...sites].some(visible) && sites.size) corner=focus(sites.values().next().value);
        render();
        sound('snap');
    };
    sky.onclick=()=>{
        const night=toy.classList.toggle('night');
        sky.ariaPressed=String(night);
        sky.innerHTML=svg(night?moon:sunshine);
        sound('pop');
    };
    let selected='house',wide,frame,last,pointer,previous,touch,edited=false,fleet=[];
    const tiles=[];
    function addTile(slot) {
        const b=document.createElement('button');
        b.onclick=e=>{
            // Keyboard activation does not go through pointer capture.
            if (!e.detail) build(lotAt(slot));
        };
        grid.append(b);
        tiles.push(b);
    }
    for(const type of palette) {
        const b=document.createElement('button');
        b.dataset.townTool=type;
        b.ariaLabel=b.title=type[0].toUpperCase()+type.slice(1);
        b.innerHTML=svg(picture(type));
        b.onclick=()=>{
            release();
            shelf(false);
            stopShow();
            if (type==='map') {
                overview=!overview;
                render();
                sound('pop');
                return;
            }
            if (type==='clear' && !town.some(t=>t!=='grass')) return;
            overview=false;
            if (type==='undo' || type==='redo') {
                const [from,to]=type==='undo'?[history,redo]:[redo,history];
                if (!from.length) return;
                to.push(town);
                const next=cityMap(from.pop());
                const changed=next.findIndex((tile,i)=>tile!==town[i]);
                if (changed!==-1 && !visible(changed)) corner=focus(changed);
                town=next;
                save();
            } else if (type==='clear') {
                remember();
                town.fill('grass');
                save();
            } else selected=type;
            hinted=false;
            render();
            sound('snap');
        };
        tools.append(b);
    }

    function remember(before=town.slice()) {
        redo.length=0;
        if (history.length>=maxEdits) history.shift();
        history.push(before);
    }
    function build(i,from) {
        if (from===i) return;
        if (!prizes.hidden) {
            shelf(false);
            return;
        }
        if (overview) {
            corner=focus(i);
            overview=false;
            render();
            sound('pop');
            return;
        }
        const type=selected==='erase'?'grass':selected;
        if (from===undefined && landmarks[town[i]] && type!=='grass') {
            play(i);
            return;
        }
        if (landmarks[type] && (town[i]!=='grass' || from!==undefined)) return;
        if (hinted && !tileAt(i).classList.contains('site')) return;
        const before=town.slice();
        stroke(town,from??i,i,type);
        if (town.every((lot,j)=>lot===before[j])) return;
        stopShow();
        if (!edited) {
            remember(before);
            edited=pointer!==undefined;
            sound(type==='grass'?'pop':'snap');
        }
        hinted=false;
        render();
        if (pointer===undefined) save();
    }
    function render() {
        const landscape=board.clientWidth>board.clientHeight;
        if (landscape!==wide || overview===nav.hidden) {
            release();
            navigation.reset();
        }
        wide=landscape;
        const size=overview?capacity:blockSize;
        while (tiles.length<size) addTile(tiles.length);
        while (tiles.length>size) tiles.pop().remove();
        board.classList.toggle('overview',overview);
        board.classList.toggle('streets',overview && streets);
        toy.querySelector('#town-status').hidden=overview;
        nav.hidden=!overview;
        layers.ariaLabel=streets?'Show toy buildings':'Show street map';
        layers.innerHTML=svg(picture(streets?'house':'map'));
        outline.hidden=!overview;
        framePosition();
        warning.hidden=stored!==undefined && !pending;
        const city=neighborhood(town);
        count.textContent=city.population;
        for (const key of prizes.children) {
            const type=key.dataset.landmark,goal=landmarks[type];
            if (city.population>=goal && peak<goal) {
                gift.classList.add('ready');
                sound('bell');
            }
            key.disabled=Math.max(city.population,peak)<goal;
            key.ariaLabel=key.disabled?type+' at '+goal+' residents':type;
            key.querySelector('b').textContent=key.disabled?goal:'★';
            key.ariaPressed=String(type===selected);
        }
        peak=Math.max(peak,city.population);
        gift.ariaPressed=String(!overview && !!landmarks[selected]);
        gift.innerHTML=svg(landmarks[selected]?landmark(selected):giftBox);
        wish.dataset.wish=city.wish || '';
        wish.disabled=!city.wish;
        wish.ariaLabel=wish.title=city.wish?'Find a spot for a '+city.wish:'Town full';
        wish.querySelector('b').innerHTML=svg(city.wish?picture(city.wish):heart);
        for(const b of tools.children) {
            const type=b.dataset.townTool;
            if (type==='undo') b.disabled=!history.length;
            else if (type==='redo') b.disabled=!redo.length;
            else if (type!=='clear') b.ariaPressed=String(type===(overview?'map':selected));
        }
        const directions=wide?[columns,1,-columns,-1]:[1,columns,-1,-columns];
        const pins=[];
        tiles.forEach((b,slot)=>{
            const i=lotAt(slot);
            const type=town[i];
            const site=!overview && (hinted?city.sites.has(i):!!landmarks[selected] && type==='grass');
            b.classList.toggle('site',site);
            const pin=overview && streets && (destinations.includes(type) || !!landmarks[type]) &&
                !pins.some(p=>Math.abs(column(i)-column(p))<3 && Math.abs(row(i)-row(p))<3);
            if (pin) pins.push(i);
            b.classList.toggle('map-pin',pin);
            const family=city.homes.get(i);
            const people=family?1+family.trips.size:0;
            const kind=surface(type),crossing=kind==='crossing';
            const angles=key=>links(town,i,key).map(j=>directions.indexOf(j-i)*90);
            const connections=transport(type) || type==='pond'?angles(crossing?'road':kind):[];
            const rails=crossing?angles('rail'):[];
            const layout=[i,overview,pin,type,people,connections,rails].join('/');
            if (b.dataset.layout===layout) return;
            b.dataset.layout=layout;
            if (!overview && !reduced.matches && b.dataset.lot===String(i) && people>Number(b.dataset.people)) {
                b.animate([{transform:'scale(.8)'},{transform:'scale(1.13)'},{transform:'none'}],360);
            }
            b.dataset.tile=type;
            b.dataset.lot=i;
            b.dataset.people=people;
            b.ariaLabel=(overview?'Zoom to ':'')+`${type}, lot ${i+1}`+(people?', residents '+people:'');
            const art=crossing?picture('road',i,connections)+picture('rail',i,rails):
                picture(kind,i,connections,people);
            b.innerHTML=svg(bridges.has(type)?bridge(art):art);
            if (pin) b.insertAdjacentHTML('beforeend','<i>'+svg(picture(type,i))+'</i>');
        });
        const next=traffic(town,fleet);
        for(const v of fleet) if (!next.includes(v)) v.el.remove();
        fleet=next;
        for(const v of fleet) {
            if (!v.el) {
                v.el=vehicle(v.type);
                world.append(v.el);
            }
            position(v);
        }
        // Keep an active journey when its path still exists after a build or turn.
        const active=walkers;
        walkers=[];
        for (const [home,family] of city.homes) {
            if (!overview && !visible(home)) continue;
            if (!family.trips.size || walkers.length>=6) continue;
            const paths=[...family.trips.values()].sort((a,b)=>b.length-a.length);
            let walker=active.find(w=>w.home===home);
            if (!walker) {
                const el=document.createElement('span');
                el.className='town-walker';
                el.innerHTML=svg(friend(home));
                world.append(el);
                walker={el,home,trip:0,step:0,progress:0};
            } else {
                const current=walker.paths[walker.trip];
                const trip=paths.findIndex(path=>path.length===current.length && path.every((p,j)=>p===current[j]));
                if (trip===-1) walker.trip=walker.step=walker.progress=0;
                else walker.trip=trip;
            }
            walker.paths=paths;
            walkers.push(walker);
            walk(walker,0);
        }
        for (const w of active) if (!walkers.includes(w)) w.el.remove();
    }
    function walk(w,dt) {
        w.progress+=dt*1.1;
        if (w.progress>=1) {
            w.progress--;
            w.step++;
            if (w.step===2*(w.paths[w.trip].length-1)) {
                w.step=0;
                w.trip=(w.trip+1)%w.paths.length;
            }
        }
        const path=w.paths[w.trip],end=path.length-1;
        const stop=step=>path[end-Math.abs(end-step)];
        w.at=stop(w.step);
        w.next=stop(w.step+1);
        position(w);
    }
    function position(v) {
        const dx=column(v.next)-column(v.at),dy=row(v.next)-row(v.at);
        const origin=overview?0:corner;
        const x=100*(column(v.at)-column(origin)+.5+dx*v.progress)/(overview?columns:blockWidth);
        const y=100*(row(v.at)-row(origin)+.5+dy*v.progress)/(overview?rows:blockHeight);
        v.el.hidden=x<0 || x>=100 || y<0 || y>=100;
        if (v.el.hidden) return;
        v.el.style.left=(wide?y:x)+'%';
        v.el.style.top=(wide?x:y)+'%';
        if (v.type) v.el.style.rotate=(wide?Math.atan2(dx,dy):Math.atan2(dy,dx))+'rad';
    }
    function draw(e) {
        if (pointer!==e.pointerId) return;
        const r=grid.getBoundingClientRect();
        const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
        if (x<0||x>=1||y<0||y>=1) return release();
        const i=lotAt(Math.floor((wide?y:x)*blockWidth)+Math.floor((wide?x:y)*blockHeight)*blockWidth);
        // A wish, prize or dismissal takes exactly one tap, even if the finger slips.
        const tap=hinted || !prizes.hidden || landmarks[selected] ||
            (previous===undefined && selected!=='erase' && landmarks[town[i]]);
        build(i,previous);
        if (tap) release();
        else previous=i;
    }
    function release() {
        navigation.cancel();
        if (edited) save();
        edited=false;
        touch=previous=pointer=undefined;
    }
    grid.onpointerdown=e=>{
        if (overview) return navigation.down(e);
        if (touch && e.pointerType==='touch' && e.pointerId!==pointer) {
            return navigation.pinch(touch.latest,e);
        }
        if (!e.isPrimary || e.button!==0 || pointer!==undefined) return;
        pointer=e.pointerId;
        grid.setPointerCapture(pointer);
        // Wait for a tap or deliberate stroke so a second finger can start a pinch.
        if (e.pointerType==='touch') touch={start:e,latest:e};
        else draw(e);
    };
    grid.onpointermove=e=>{
        if (pointer!==e.pointerId) return;
        if (touch) {
            touch.latest=e;
            if (Math.hypot(e.clientX-touch.start.clientX,e.clientY-touch.start.clientY)<10) return;
            draw(touch.start);
            touch=undefined;
        }
        draw(e);
    };
    grid.onpointerup=grid.onpointercancel=grid.onlostpointercapture=e=>{
        if (e.pointerId!==pointer) return;
        if (touch && e.type==='pointerup') draw(touch.start);
        release();
    };
    function suspend() {
        if (pending && !edited) save();
        release();
    }
    function sync() {
        if (edited || pending) return;
        const before=stored;
        load();
        if (stored===before) return;
        release();
        if (landmarks[selected]>peak) selected='house';
        if (hinted) selected=neighborhood(town).wish || selected;
        stopShow();
        render();
    }
    const events=new AbortController();
    const options={signal:events.signal};
    window.addEventListener('pagehide',suspend,options);
    window.addEventListener('blur',suspend,options);
    window.addEventListener('pageshow',sync,options);
    window.addEventListener('storage',e=>{
        if (e.key===saveKey || e.key===null) sync();
    },options);
    document.addEventListener('visibilitychange',()=>{
        if (document.hidden) suspend();
        else sync();
    },options);
    function animate(now) {
        const dt=Math.min(.1,(now-(last??now))/1000);
        last=now;
        for (const w of walkers) walk(w,dt);
        for(const v of fleet) {
            move(town,v,dt*(v.type==='rail'?1.45:2));
            position(v);
        }
        frame=requestAnimationFrame(animate);
    }
    const observer=new ResizeObserver(render);
    observer.observe(board);
    render();
    frame=requestAnimationFrame(animate);
    return ()=>{
        events.abort();
        observer.disconnect();
        stopShow();
        cancelAnimationFrame(frame);
        suspend();
        toy.replaceChildren();
    };
}
