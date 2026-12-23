// ABOUTME: Power the bridge's improbability drive with jumps and automatic tea.
// ABOUTME: Use a separate star counter so tapping never writes the fleet disk.

import { planetIcon } from './orbit.js';
import { fleet, sectors } from './fleet.js';

const disk = 'vogon-drive-v1';
const limit = 10 ** 15 - 1;
const trip = 42;
const leg = trip / sectors.length;
// Leave the completed route lit until the pilot makes the next jump.
const lap = jumps => Math.floor(Math.max(0,jumps-1)/trip);
const destination = (jumps,stop) => (lap(jumps)+stop)%sectors.length;
const goals = [42,210,1050,5250,26250,131250];
const weldCosts = [3,5,8,12];
const classic = [0,0,0,0];
// Each slot uses the same three indices on disk and in the ship builder.
const styles = {
    HULL:['CLASSIC','ARMOR','RADAR'],
    WINGS:['SWEPT','DELTA','FORWARD'],
    PODS:['LINER','CARGO','SCOUT'],
    RINGS:['TWIN','SINGLE','TRIPLE'],
    BAYS:['FREIGHT','TANKS','BULK'],
    COCKPIT:['DOME','BUBBLE','NEEDLE'],
    ENGINES:['ION','TWIN','FLARE']
};
const silhouettes = {
    HULL:['M2 5h28l8 5-8 5H2z','M2 5h5V2h6v3h2V2h6v3h2V2h6v3l9 6-9 5H2z',
        'M2 10h28l8 4-8 4H2zM13 10V6L9 4 21 0l-4 6v4z'],
    WINGS:['M1 18L14 2h5l-8 16z','M1 18L14 2h5v16z','M1 2h7l11 16h-6z'],
    PODS:['M6 2h8v16H6z','M2 4h12v14H2z','M4 6l3-6 2 6v12H4zM11 4h4v14h-4z'],
    RINGS:['M11 1h5v18h-5zM24 1h5v18h-5z','M17 1h6v18h-6z','M6 1h5v18H6zM18 1h5v18h-5zM30 1h5v18h-5z'],
    BAYS:['M2 4h11v12H2zM15 4h10v12H15zM27 4h11v12H27z','M8 4h24l6 6-6 6H8l-6-6z','M2 2h36v16H2z'],
    COCKPIT:['M6 3h12l10 4 4 6-4 4H6z','M8 4h7a9 9 0 1 1 0 12H8z','M2 3h9l28 7-28 7H2z'],
    ENGINES:['M10 4h20v12H10z','M10 1h20v7H10zM10 12h20v7H10z','M6 1l15 6h12v6H21L6 19z']
};
function yardAction({fitted,welds}) {
    if (fitted===weldCosts.length) return 'launch';
    return welds===weldCosts[fitted] ? 'fit' : 'weld';
}
const rank = s => goals.filter(goal => s.total >= goal).length;
const rate = s => s.auto ** 2;
const multiplier = s => 2 ** rank(s) * (s.hull && s.fizz ? 2 : 1);
export const power = s => (s.boost + 1) * multiplier(s);
const missing = s => !s.boost ? 'boost' : !s.auto ? 'auto' : !rank(s) ? 'star' : null;

function price(s,item) {
    const n = s[item];
    // Scale costs with the expected picture bonus, never with the pilot's live balance.
    const cost = n < 2 ? 5+10*n : (n+1) * (8+n) * 2 ** Math.min(n-1,goals.length);
    return item === 'boost' ? cost : 2*cost;
}

export function readDrive(raw,now) {
    const blank = {stars:0,total:0,boost:0,auto:0,at:now,jumps:0,hull:0,fizz:0};
    // Only a fresh drive starts in the yard. Earlier pilots already have a ship.
    if (raw === null) return {...blank,yard:{fitted:0,welds:0}};
    try {
        const s = JSON.parse(raw);
        if (s.jumps === undefined) s.jumps=0;
        if (s.hull === undefined) s.hull=0;
        if (s.fizz === undefined) s.fizz=0;
        if (s.design!==undefined) {
            const {ship,parts}=s.design;
            if (!Number.isInteger(ship) || !fleet[ship] || !Array.isArray(parts) ||
                parts.length!==weldCosts.length || !parts.every(n=>Number.isInteger(n) && n>=0 && n<3)) {
                return {...blank,readOnly:true};
            }
        }
        if (s.yard !== undefined) {
            const {fitted,welds} = s.yard;
            if (!Number.isInteger(fitted) || fitted<0 || fitted>weldCosts.length ||
                !Number.isInteger(welds) || welds<0 || welds>(weldCosts[fitted] ?? 0) ||
                s.total || s.auto || s.boost || s.jumps || s.fizz) return {...blank,readOnly:true};
        }
        if (Object.keys(blank).every(key => Number.isSafeInteger(s[key]) && s[key] >= 0) &&
            s.hull<=fleet.length && s.fizz<=3 && (!s.hull || !missing(s)) &&
            s.stars <= s.total && s.total <= limit && s.boost <= 30 && s.auto <= 30 && s.jumps <= limit) return s;
    } catch {
        // Keep unreadable media untouched.
    }
    return {...blank,readOnly:true};
}

function collect(s,n) {
    s.stars = Math.min(limit,s.stars+n);
    s.total = Math.min(limit,s.total+n);
}

export function earn(s,now) {
    const seconds = Math.floor((now-s.at)/1000);
    if (seconds <= 0) return;
    if (s.yard) {
        const {fitted,welds} = s.yard;
        if (fitted || welds) s.yard.welds = Math.min(weldCosts[fitted] ?? 0,welds+seconds);
    } else collect(s, Math.min(seconds,8*3600)*rate(s));
    s.at += seconds*1000;
}

export function buy(s,item) {
    const cost = price(s,item);
    if (s[item] >= 30 || s.stars < cost) return false;
    s.stars -= cost;
    s[item]++;
    return true;
}

const guide = [
    ['Whale','M1 8h2v1h2V8h2v3h2V7h2V6h7v1h2v2h1v4h-2v2h-3v1H9v-1H6v-2H4v-2H1z M16 9v2h2V9z M11 1h2v2h-2zM17 1h2v2h-2zM13 3h4v2h-4z'],
    ['Petunias','M5 10h12v2H5zM7 13h8v4H7zM10 9V6H8V4h2V2h2v2h2v2h-2v3zM3 5h2V3h2v2h1v2H7v2H5V7H3zM14 5h2V3h2v2h2v2h-2v2h-2V7h-2z'],
    ['Towel','M2 4h18v2h-2v10H5V6H2z M7 7v2h9V7z M7 12v2h9v-2z M5 17h2v1H5zM9 17h2v1H9zM13 17h2v1h-2zM17 17h1v1h-1z'],
    ['Fish','M1 4h2v2h2v2h2V6h3V4h6v1h2v2h2v2h2v1h-2v2h-2v2h-3v1h-5v-2H7v-2H5v2H3v2H1z M15 7v2h2V7z'],
    ['Teapot','M2 6h4v2h2V6h10v2h3v6h-4v2H8v-2H6v-3H4V9H2z M18 10v2h1v-2z M9 3h2V1h3v2h3v2H9z'],
    ['Planet','M5 7h1V5h2V3h7v2h2v2h1L5 12zM7 14l11-5v3h-1v2h-2v2H9v-1H7zM1 14L21 5v2L1 16z']
];
const broadcasts = [
    ['MARVIN / SOCK STORM','drum',
        'M2 5h2V3h4V1h6v2h4v2h2v4H2z M3 10h3v4H4v2H1v-3h2z M10 12h3v4h-2v2H8v-3h2z M17 10h3v4h-2v2h-3v-3h2z'],
    ['FORD / SKY TRAIN','whistle',
        'M1 6h11V3h4v3h2v2h2v2h2v3H1z M3 8v3h3V8z M8 8v3h3V8z M14 8v2h4V8z M3 14h4v2H3z M14 14h4v2h-4z M1 2h3v2H1z M6 3h4v2H6z'],
    ['TRILLIAN / TWIN SUNS','bell',
        'M4 4h5v2h2v5H9v2H4v-2H2V6h2z M5 0h2v3H5z M5 14h2v3H5z M0 7h1v3H0z M11 2h2v2h-2z M15 8h4v2h2v3h-2v2h-4v-2h-2v-3h2z M16 5h2v2h-2z M16 16h2v2h-2z M20 6h2v2h-2z']
];
const icons = {
    heart:'M1 3h2V1h6v2h4V1h6v2h2v6h-2v2h-2v2h-2v2h-2v2H9v-2H7v-2H5v-2H3V9H1z',
    soda:'M12 7l3-7h6v2h-5l-2 5h4l-2 11H6L4 7z M7 9v2h8V9z M5 1h2v2H5z M9 4h2v2H9z M1 4h2v2H1z',
    antenna:'M10 6h2v3h-2z M10 10h2v3h2v3h2v2H6v-2h2v-3h2z M6 4h2v2H6v4h2v2H6v-2H4V6h2z M14 4h2v2h2v4h-2v2h-2v-2h2V6h-2z M3 1h2v2H3v2H2v6h1v2h2v2H3v-2H1v-2H0V5h1V3h2z M17 1h2v2h2v2h1v6h-1v2h-2v2h-2v-2h2v-2h1V5h-1V3h-2z',
    star:'M10 0h2v3h2v3h7v2h-2v2h-2v2h-2v2h2v4h-3v-2h-2v-1h-2v1H8v2H5v-4h2v-2H5v-2H3V8H1V6h7V3h2z',
    jump:'M10 0h2v2h2v2h1v5h2v2h2v5h-2v-2h-3v-1H8v1H5v2H3v-5h2V9h2V4h1V2h2z M9 5v3h4V5z M9 14h4v2h-1v2h-2v-2H9z',
    boost:'M11 0h7l-5 7h5L7 18l2-8H4z',
    auto:'M2 6h15v1h4v6h-5v2h-2v1H6v-1H4v-2H2z M17 9v2h2V9z M5 0h2v2H5zM6 2h2v3H6zM11 0h2v2h-2zM12 2h2v3h-2zM2 17h17v1H2z'
};
function icon(path) {
    return '<svg aria-hidden="true" viewBox="0 0 22 18"><path fill-rule="evenodd" d="'+path+'"/></svg>';
}
const star = icon(icons.star);
const goldRadio = [...broadcasts,['ZAPHOD / LEMON FIZZ','bell',icons.soda]];
const compact = new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1});
const number = n => n < 100000 ? String(n) : compact.format(n);

export function improbabilityDrive(sound,fire,report,pilot,changeHull) {
    let state, snapshot, lastPaint, lastSave, chart;
    const jump = document.createElement('button');
    jump.id = 'jump';
    const go = icon(icons.jump)+' GO <span></span>'+star;
    const antenna = document.createElement('button');
    antenna.id = 'antenna';
    antenna.ariaLabel = antenna.title = 'Next radio station';
    antenna.innerHTML = icon(icons.antenna);
    let channel = 0;
    function tune(manual=false) {
        const stations = state.hull ? goldRadio : broadcasts;
        const [message,tone,path] = stations[channel%stations.length];
        channel = (channel+1)%stations.length;
        report(message);
        // Automatic calls share the planet or souvenir's picture and sound.
        if (manual) {
            flash(icon(path),'bulletin');
            sound(tone);
        }
    }
    antenna.onclick = () => tune(true);
    const panel = document.createElement('article');
    panel.id = 'improbability';
    panel.innerHTML = '<h2><button id="pass"></button><span class="readings"><span class="tour"></span><span class="rate"></span></span></h2>'+
        '<div class="balance"><span class="bank">'+star+'<output id="stars"></output></span>'+
            '<span class="counter" hidden>'+icon(icons.jump)+'<output id="hops"></output></span></div>'+
        '<div class="guide"></div>'+
        '<div class="course"><div class="distance"><div></div></div><span class="target"></span></div>'+
        '<div class="upgrades">'+['boost','auto'].map(item =>
            '<button id="'+item+'">'+icon(icons[item])+'<span>'+item+'</span><span class="price">'+star+'<span></span></span></button>'
        ).join('')+'</div>';
    const find = selector => panel.querySelector(selector);
    const yard = document.createElement('article');
    yard.id = 'shipyard';
    yard.innerHTML = '<h2>SHIPYARD <span></span></h2>'+
        weldCosts.map(()=>'<div class="part"><span></span><span></span></div>').join('')+
        '<div class="distance"><div></div></div><output></output>';
    const choices = document.createElement('div');
    choices.className = 'choices';
    choices.setAttribute('role','group');
    for (let i=0;i<3;i++) {
        const button=document.createElement('button');
        button.onclick=()=>update('choose',i);
        choices.append(button);
    }
    function showChoices(row,part,selected) {
        if (choices.parentNode!==yard || row.nextSibling!==choices) row.after(choices);
        if (choices.ariaLabel!==part) {
            choices.ariaLabel=part;
            const mirror=part==='WINGS' || part==='PODS';
            styles[part].forEach((name,i)=>{
                const path='<path d="'+silhouettes[part][i]+'"/>';
                choices.children[i].innerHTML='<svg aria-hidden="true" viewBox="0 0 40 20">'+path+
                    (mirror ? '<g transform="translate(40) scale(-1 1)">'+path+'</g>' : '')+'</svg>'+name;
            });
        }
        for (const button of choices.children) button.ariaPressed=String(button===choices.children[selected]);
    }
    function paintYard() {
        const {fitted,welds} = state.yard;
        const parts = ['HULL',['WINGS','PODS','RINGS','BAYS'][pilot()],'COCKPIT','ENGINES'];
        const selected=state.design?.parts ?? classic;
        const cost = weldCosts[fitted];
        const ready = yardAction(state.yard)==='fit';
        const next = parts[fitted];
        yard.querySelector('h2 span').textContent = fitted+' / '+parts.length+' FITTED';
        yard.querySelectorAll('.part').forEach((row,i)=>{
            row.classList.toggle('inverse',i===fitted);
            row.classList.toggle('installed',i<fitted);
            row.firstChild.textContent = '0'+(i+1)+'  '+parts[i];
            row.lastChild.textContent = i<fitted ? '✓ '+styles[parts[i]][selected[i]] : i>fitted ? '—' : ready ? 'READY' : welds+' / '+cost;
            if (i===fitted) showChoices(row,next,selected[i]);
        });
        if (!next) choices.remove();
        yard.querySelector('.distance div').style.width = (cost ? 100*welds/cost : 100)+'%';
        const tip = !next ? 'ALL SYSTEMS READY' : ready ? 'FIT THE '+next :
            fitted || welds ? 'AUTO WELDER +1/S' : 'TAP WELD TO START';
        yard.querySelector('output').textContent = (state.readOnly ? 'RAM / ' : '')+tip;
        jump.textContent = !next ? '▲ LAUNCH' : ready ? 'FIT '+next : '✦ WELD +1';
        jump.ariaLabel = !next ? 'Launch ship' : ready ? 'Fit '+next : 'Weld '+next+', '+welds+' of '+cost;
    }
    const bank = find('.bank');
    const pass = find('#pass');
    function paintPass() {
        const needed = missing(state);
        const mode = state.hull ? 'drink' : needed ? 'cover' : 'board';
        const stamp = (key,done) => '<span class="'+(done?'stamped':'pending')+'">'+icon(icons[key])+'</span>';
        pass.dataset.mode = mode;
        pass.disabled = mode==='drink' && state.fizz>0;
        if (mode==='cover') {
            pass.innerHTML = 'CREW ID '+stamp('boost',state.boost)+stamp('auto',state.auto)+stamp('star',rank(state))+'42';
            pass.ariaLabel = 'Crew ID. '+hint().text;
        } else if (mode==='board') {
            pass.innerHTML = icon(icons.heart)+' HEART OF GOLD ▶';
            pass.ariaLabel = 'Board the Heart of Gold';
        } else {
            pass.innerHTML = icon(icons.soda)+(state.fizz ? ' ×2 '+'●'.repeat(state.fizz) : ' GARGLE BLASTER');
            pass.ariaLabel = state.fizz ? state.fizz+' double jumps left' : 'Gargle Blaster soda. Double the next three jumps';
        }
    }
    function hint() {
        const item = missing(state);
        if (item==='star') return {text:'EARN 42 STARS',path:icons.star};
        if (state.stars<price(state,item)) return {text:'TAP GO',path:icons.jump};
        return {text:'TAP '+item.toUpperCase(),path:icons[item]};
    }
    function route(touring,amber) {
        const mode = touring ? (amber ? 'amber' : 'green')+destination(state.jumps,0) : 'guide';
        if (mode === chart) return;
        chart = mode;
        find('.counter').hidden = !touring;
        find('.target').hidden = touring;
        if (touring) find('.course').append(bank);
        else find('.balance').prepend(bank);
        const row = find('.guide');
        row.replaceChildren();
        for (const [i,[name,path]] of guide.entries()) {
            const id = destination(state.jumps,i);
            const gift = document.createElement('span');
            gift.className = 'souvenir';
            gift.title = touring ? sectors[id].name : name;
            if (touring) gift.append(planetIcon(id,amber));
            else gift.innerHTML = icon(path);
            row.append(gift);
        }
    }

    function paint() {
        if (state.yard) {
            if (panel.isConnected) panel.replaceWith(yard);
            return paintYard();
        }
        if (yard.isConnected) yard.replaceWith(panel);
        if (!jump.querySelector('span')) jump.innerHTML = go;
        const level = rank(state);
        const next = goals[level];
        const start = goals[level-1] || 0;
        const touring = !next;
        const hops = state.jumps - lap(state.jumps)*trip;
        const strength = Math.min(power(state),limit-state.stars);
        route(touring,!!state.hull || panel.closest('#fleet').dataset.color==='amber');
        jump.querySelector('span').textContent = strength ? '+'+number(strength) : '';
        jump.lastElementChild.style.display = strength ? '' : 'none';
        jump.ariaLabel = strength ? 'Go! Earn '+strength+' stars' : 'Go! Star bank full';
        find('#stars').textContent = state.stars===limit ? 'MAX' : number(state.stars);
        find('#stars').ariaLabel = state.stars+' stars';
        paintPass();
        find('.tour').textContent = touring ? 'Tour '+number(1+lap(state.jumps)) : '';
        find('.rate').textContent = state.readOnly ? 'RAM' : '+'+number(Math.min(rate(state),limit-state.stars))+'/s';
        if (touring) find('#hops').textContent = hops+' / '+trip;
        const stops = touring ? Math.floor(hops/leg) : level;
        find('.guide').querySelectorAll('.souvenir').forEach((gift,i) => {
            gift.classList.toggle('unlocked',i<stops);
            gift.classList.toggle('next',touring && i===stops);
        });
        const progress = touring ? hops/trip : (state.total-start)/(next-start);
        find('.distance div').style.width = 100*progress+'%';
        if (next) find('.target').textContent = number(state.total)+' / '+number(next);
        for (const item of ['boost','auto']) {
            const button = find('#'+item);
            button.classList.toggle('running',item==='auto' && state.auto>0);
            const cost = price(state,item);
            const max = state[item] >= 30;
            button.disabled = max || state.stars < cost;
            const close = state.stars < cost && number(cost) === number(state.stars);
            button.querySelector('.price span').textContent = max ? 'MAX' : close ? '+'+number(cost-state.stars) : number(cost);
            const reward = item==='boost' ? (power(state)+multiplier(state))+' per jump' : (state.auto+1)**2+' per second';
            button.ariaLabel = max ? item+' max' : item+', '+cost+' stars for '+reward;
        }
    }

    function flash(html,style) {
        const burst = document.createElement('span');
        burst.className = 'warp '+style;
        burst.innerHTML = html;
        const scope = jump.parentElement.querySelector('.scope');
        // Tuning takes the whole display. Repeated jumps leave the last reward visible.
        const replace = style==='bulletin' ? '.warp' : '.bulletin, .warp.'+style;
        scope.querySelectorAll(replace).forEach(prior => prior.remove());
        scope.append(burst);
        setTimeout(()=>burst.remove(),1100);
    }

    function mount(now=Date.now()) {
        try {
            const raw = localStorage.getItem(disk);
            // Preserve RAM progress until the operator actually replaces the disk.
            if (state && raw === snapshot) return;
            state = readDrive(raw,now);
            snapshot = raw;
            lastSave = state.at;
        } catch {
            state ??= readDrive(null,now);
            state.readOnly = true;
        }
    }
    function update(action,option) {
        const now = Date.now();
        if (!action && now-lastPaint < 1000 && now >= lastPaint) return;
        lastPaint = now;
        const oldHull = state?.hull;
        const stage = state?.yard?.fitted;
        mount(now);
        if (action==='choose' && (stage!==state.yard?.fitted || stage>=weldCosts.length)) action=null;
        const before = rank(state);
        const needed = missing(state);
        earn(state,now);
        if (state.yard) {
            const {fitted,welds} = state.yard;
            // A tick or another tab may have finished the work since the last paint.
            if (action==='choose') {
                const parts=[...(state.design?.parts ?? classic)];
                parts[fitted]=option;
                state.design={ship:pilot(),parts};
                sound('beep');
            } else if (action!==yardAction(state.yard)) action=null;
            else if (action==='weld') {
                if (!fitted && !welds) state.at=now;
                state.yard.welds++;
                sound('stamp');
            } else if (action==='fit') {
                state.yard={fitted:fitted+1,welds:0};
                state.at=now;
                report(fitted+1===weldCosts.length ? 'SHIP COMPLETE / READY FOR LAUNCH' : 'PART FITTED / WELDER ONLINE');
                sound('bell');
            } else if (action==='launch') {
                if (state.design) state.design.ship=pilot();
                delete state.yard;
                report('LIFTOFF / TAP GO FOR STARS');
                fire();
                sound('launch');
            }
        } else if (action==='cover') {
            if (missing(state)) {
                const next = hint();
                flash(icon(next.path),'bulletin');
                report('CREW ID / '+next.text);
                sound('beep');
            }
            action = null;
        } else if (action==='board' && !missing(state) && !state.hull) {
            // Borrow the active registration. Leave its cargo and orders on the fleet disk.
            state.hull = pilot()+1;
            channel = broadcasts.length;
            report('ZAPHOD / WELCOME ABOARD');
            sound('launch');
        } else if (action==='drink' && state.hull && !state.fizz) {
            state.fizz = 3;
            flash(icon(icons.soda)+' ×2','bonus');
            report('ZAPHOD / 3 FIZZY JUMPS');
            sound('bell');
        } else if (action==='disguise') {
            state.hull = 0;
            report('COVER ON / ACT NORMAL');
            sound('drive');
        } else if (action === 'jump') {
            const gain = Math.min(power(state),limit-state.stars);
            if (!state.total) tune();
            if (rank(state)===goals.length) state.jumps++;
            collect(state,gain);
            if (state.hull && state.fizz) state.fizz--;
            fire();
            if (gain) flash('+'+number(gain)+star,'gain');
            sound('pop');
        } else if (['boost','auto'].includes(action) && buy(state,action)) {
            if (action==='auto' && state.auto===1) state.at=now;
            sound('stamp');
        }
        if (!state.readOnly && (action || (state.auto && now-lastSave >= 60000))) {
            try {
                const next = JSON.stringify(state);
                localStorage.setItem(disk,next);
                snapshot = next;
                lastSave = now;
            } catch {
                state.readOnly = true;
            }
        }
        const level = rank(state);
        if (level > before) {
            const [name,path] = guide[level-1];
            flash(icon(path)+name+' ×'+(2 ** (level-before)),'bonus');
            if (action==='jump') tune();
            sound('launch');
        } else if (action==='jump' && state.jumps && state.jumps%leg===0) {
            const stop = destination(state.jumps,state.jumps/leg-1);
            const finish = state.jumps%trip===0;
            flash(icon(guide[stop][1])+(finish ? '42!' : sectors[stop].name),'bonus');
            tune();
            sound(finish ? 'launch' : 'radio'+stop);
        }
        if (needed && !missing(state)) report('ZAPHOD / HEART OF GOLD');
        if (oldHull!==state.hull) changeHull();
        else paint();
        if (action && action !== 'jump' && !state.yard) jump.focus({preventScroll:true});
    }
    jump.onclick = () => update(state.yard ? yardAction(state.yard) : 'jump');
    pass.onclick = () => update(pass.dataset.mode);
    for (const id of ['boost','auto']) find('#'+id).onclick = () => update(id);
    return {jump,antenna,mount,disk,get hull(){ return state.hull; },
        get panel(){ return state.yard ? yard : panel; },
        get fitted(){ return state.yard?.fitted; },
        get design(){ return state.design; },
        get auto(){ return state.auto>0; },
        get ready(){ return !missing(state) && !state.hull; },
        disguise:()=>update('disguise'),tick:()=>update(),open:()=>{ lastPaint=undefined; update(); }};
}
