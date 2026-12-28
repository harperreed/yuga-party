// ABOUTME: Build a little town by painting lots and connected transport lines.
// ABOUTME: Give each road or railway a vehicle that follows its junctions and turns.

const column=i=>i%8;
const row=i=>Math.floor(i/8);

export function stroke(lots,from,to,type) {
    // Walk through cell edges so even a diagonal swipe leaves a continuous route.
    const dx=column(to)-column(from),dy=row(to)-row(from);
    let x=0,y=0;
    lots[from]=type;
    while (from!==to) {
        if ((2*x+1)*Math.abs(dy)<(2*y+1)*Math.abs(dx)) {
            from+=Math.sign(dx);
            x++;
        } else {
            from+=Math.sign(dy)*8;
            y++;
        }
        lots[from]=type;
    }
}

function links(lots,i) {
    return [column(i)<7?i+1:-1,i+8,column(i)?i-1:-1,i-8].filter(j=>lots[j]===lots[i]);
}

export function traffic(lots,previous=[]) {
    const fleet=[],seen=new Set();
    lots.forEach((type,i)=>{
        if ((type!=='road' && type!=='rail') || seen.has(i)) return;
        const route=new Set([i]);
        for(const tile of route) {
            seen.add(tile);
            for(const j of links(lots,tile)) route.add(j);
        }
        if (route.size<2) return;
        const active=previous.find(v=>v.type===type && route.has(v.at) && route.has(v.next));
        fleet.push(active || {type,at:i,next:links(lots,i)[0],progress:0});
    });
    return fleet;
}

export function move(lots,v,steps) {
    v.progress+=steps;
    while (v.progress>=1) {
        const choices=links(lots,v.next).filter(i=>i!==v.at);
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
        <path d="M13 36h9v10h-9zm29 0h9v10h-9Z" fill="#55bbda"/>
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

function route(type,angles) {
    const extend=body=>angles.map(angle=>`<g transform="rotate(${angle} 32 32)">${body}</g>`).join('');
    if (type==='road') {
        return '<circle cx="32" cy="32" r="22" fill="#505776"/>'+
            extend('<path d="M32 10H64V54H32Z" fill="#505776"/>')+
            extend('<path d="M46 32H56" stroke="#ffeb9f" stroke-width="4"/>');
    }
    return '<circle cx="32" cy="32" r="19" fill="#af835d"/>'+
        extend('<path d="M32 11H64V53H32Z" fill="#af835d"/>')+
        extend('<path d="M41 13V51M56 13V51" stroke="#714632" stroke-width="8"/>')+
        extend('<path d="M32 21H64M32 43H64" stroke="#e9edff" stroke-width="5"/>')+
        '<circle cx="32" cy="32" r="11" stroke="#e9edff" stroke-width="5" fill="#90593f"/>';
}

function picture(type,i=0,angles=[0,180]) {
    if (type==='house') return house(i);
    if (type==='park') return park(i);
    if (type==='road'||type==='rail') return route(type,angles.length?angles:[0,180]);
    if (type==='erase') return '<path d="M6 39 36 6l22 18-28 30H19Z" fill="#ff7894"/><path d="M6 39 18 26l22 17-10 11H19Z" fill="white"/><path d="M6 39 36 6l22 18-28 30H19ZM26 54h31" stroke="#342955" stroke-width="4"/>';
    if (type==='undo') return '<path d="M24 9 9 24l15 15M11 24h28a15 15 0 0 1 0 30H27" stroke="#342955" stroke-width="8"/>';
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

const town=Array(80).fill('grass');
town.splice(18,4,'house','park','house','park');
// A small loop shows what happens when tracks join. Leave the rest of the map open.
for (const [from,to] of [[9,14],[14,38],[38,33],[33,9]]) stroke(town,from,to,'rail');
stroke(town,49,54,'road');
stroke(town,54,70,'road');
const history=[];

export function tinyTown(toy,sound) {
    toy.innerHTML=`<div id="town-field"><div id="town-board">
        <div id="town-grid"></div></div></div>
        <div id="town-tools" role="group" aria-label="Building tools"></div>`;
    const board=toy.querySelector('#town-board'),grid=toy.querySelector('#town-grid');
    const tools=toy.querySelector('#town-tools');
    let selected='house',wide,frame,last,pointer,previous,fleet=[];
    const tiles=town.map((_,i)=>{
        const b=document.createElement('button');
        b.onclick=e=>{
            // Keyboard activation does not go through pointer capture.
            if (!e.detail) build(i);
        };
        grid.append(b);
        return b;
    });
    for(const type of ['house','road','park','rail','erase','undo','clear']) {
        const b=document.createElement('button');
        b.dataset.townTool=type;
        b.ariaLabel=b.title=type[0].toUpperCase()+type.slice(1);
        b.innerHTML=svg(picture(type));
        b.onclick=()=>{
            if (type==='undo') {
                if (!history.length) return;
                town.splice(0,80,...history.pop());
            } else if (type==='clear') {
                if (!town.some(t=>t!=='grass')) return;
                remember();
                town.fill('grass');
            } else selected=type;
            render();
            sound('snap');
        };
        tools.append(b);
    }

    function remember() {
        if (history.length>=32) history.shift();
        history.push(town.slice());
    }
    function build(i,from) {
        if (from===i) return;
        const type=selected==='erase'?'grass':selected;
        if (from===undefined) {
            remember();
            sound(type==='grass'?'pop':'snap');
        }
        stroke(town,from??i,i,type);
        render();
    }
    function render() {
        wide=board.clientWidth>board.clientHeight;
        for(const b of tools.children) {
            const type=b.dataset.townTool;
            if (type==='undo') b.disabled=!history.length;
            else if (type!=='clear') b.ariaPressed=String(type===selected);
        }
        tiles.forEach((b,i)=>{
            const type=town[i];
            const route=type==='road' || type==='rail';
            if (!route && b.dataset.tile===type) return;
            const directions=wide?[8,1,-8,-1]:[1,8,-1,-8];
            const angles=route?links(town,i).map(j=>directions.indexOf(j-i)*90):[];
            b.dataset.tile=type;
            b.ariaLabel=`${type}, lot ${i+1}`;
            b.innerHTML=svg(picture(type,i,angles));
        });
        const next=traffic(town,fleet);
        for(const v of fleet) if (!next.includes(v)) v.el.remove();
        fleet=next;
        for(const v of fleet) {
            if (!v.el) {
                v.el=vehicle(v.type);
                board.append(v.el);
            }
            position(v);
        }
    }
    function position(v) {
        const dx=column(v.next)-column(v.at),dy=row(v.next)-row(v.at);
        const x=100*(column(v.at)+.5+dx*v.progress)/8;
        const y=100*(row(v.at)+.5+dy*v.progress)/10;
        v.el.style.left=(wide?y:x)+'%';
        v.el.style.top=(wide?x:y)+'%';
        v.el.style.rotate=(wide?Math.atan2(dx,dy):Math.atan2(dy,dx))+'rad';
    }
    function draw(e) {
        if (pointer!==e.pointerId) return;
        const r=grid.getBoundingClientRect();
        const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
        if (x<0||x>=1||y<0||y>=1) return;
        const i=Math.floor((wide?y:x)*8)+Math.floor((wide?x:y)*10)*8;
        build(i,previous);
        previous=i;
    }
    function release() {
        previous=pointer=undefined;
    }
    grid.onpointerdown=e=>{
        if (!e.isPrimary || e.button!==0) return;
        pointer=e.pointerId;
        grid.setPointerCapture(pointer);
        draw(e);
    };
    grid.onpointermove=draw;
    grid.onlostpointercapture=release;
    function animate(now) {
        const dt=Math.min(.1,(now-(last??now))/1000);
        last=now;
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
        observer.disconnect();
        cancelAnimationFrame(frame);
        release();
        toy.replaceChildren();
    };
}
