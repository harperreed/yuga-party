// ABOUTME: Power the bridge's improbability drive with jumps and automatic tea.
// ABOUTME: Use a separate star counter so tapping never writes the fleet disk.

import { planetIcon } from './orbit.js';
import { sectors } from './fleet.js';

const disk = 'vogon-drive-v1';
const limit = 10 ** 15 - 1;
const trip = 42;
const leg = trip / sectors.length;
// Leave the completed route lit until the pilot makes the next jump.
const lap = jumps => Math.floor(Math.max(0,jumps-1)/trip);
const destination = (jumps,stop) => (lap(jumps)+stop)%sectors.length;
const goals = [42,210,1050,5250,26250,131250];
const rank = s => goals.filter(goal => s.total >= goal).length;
const rate = s => s.auto ** 2;
const multiplier = s => 2 ** rank(s);
export const power = s => (s.boost + 1) * multiplier(s);

function price(s,item) {
    const n = s[item];
    // Scale costs with the expected picture bonus, never with the pilot's live balance.
    const cost = n < 2 ? 5+10*n : (n+1) * (8+n) * 2 ** Math.min(n-1,goals.length);
    return item === 'boost' ? cost : 2*cost;
}

export function readDrive(raw,now) {
    const blank = {stars:0,total:0,boost:0,auto:0,at:now,jumps:0};
    if (raw === null) return blank;
    try {
        const s = JSON.parse(raw);
        if (s.jumps === undefined) s.jumps=0;
        if (Object.keys(blank).every(key => Number.isSafeInteger(s[key]) && s[key] >= 0) &&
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
    collect(s, Math.min(seconds,8*3600)*rate(s));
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
const compact = new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1});
const number = n => n < 100000 ? String(n) : compact.format(n);

export function improbabilityDrive(sound,fire,report) {
    let state, snapshot, lastPaint, lastSave, chart;
    const jump = document.createElement('button');
    jump.id = 'jump';
    jump.innerHTML = icon(icons.jump)+' GO <span></span>'+star;
    const antenna = document.createElement('button');
    antenna.id = 'antenna';
    antenna.ariaLabel = antenna.title = 'Next radio station';
    antenna.innerHTML = icon(icons.antenna);
    let channel = 0;
    function tune(manual=false) {
        const [message,tone,path] = broadcasts[channel];
        channel = (channel+1)%broadcasts.length;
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
    panel.innerHTML = '<h2>Improbability drive<span></span></h2>'+
        '<div class="balance"><span class="bank">'+star+'<output id="stars"></output></span>'+
            '<span class="counter" hidden>'+icon(icons.jump)+'<output id="hops"></output></span></div>'+
        '<div class="guide"></div>'+
        '<div class="course"><div class="distance"><div></div></div><span class="target"></span></div>'+
        '<div class="upgrades">'+['boost','auto'].map(item =>
            '<button id="'+item+'">'+icon(icons[item])+'<span>'+item+'</span><span class="price">'+star+'<span></span></span></button>'
        ).join('')+'</div>';
    const find = selector => panel.querySelector(selector);
    const bank = find('.bank');
    const heading = find('h2').firstChild;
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
        const level = rank(state);
        const next = goals[level];
        const start = goals[level-1] || 0;
        const touring = !next;
        const hops = state.jumps - lap(state.jumps)*trip;
        const strength = Math.min(power(state),limit-state.stars);
        route(touring,panel.closest('#fleet').dataset.color==='amber');
        jump.querySelector('span').textContent = strength ? '+'+number(strength) : '';
        jump.lastElementChild.style.display = strength ? '' : 'none';
        jump.ariaLabel = strength ? 'Go! Earn '+strength+' stars' : 'Go! Star bank full';
        find('#stars').textContent = state.stars===limit ? 'MAX' : number(state.stars);
        find('#stars').ariaLabel = state.stars+' stars';
        heading.data = touring ? 'Tour '+number(1+lap(state.jumps)) : 'Improbability drive';
        find('h2 span').textContent = state.readOnly ? 'RAM' : '+'+number(Math.min(rate(state),limit-state.stars))+'/s';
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

    function update(action) {
        const now = Date.now();
        if (!action && now-lastPaint < 1000 && now >= lastPaint) return;
        lastPaint = now;
        if (!state?.readOnly) {
            try {
                const raw = localStorage.getItem(disk);
                if (!state || raw !== snapshot) {
                    state = readDrive(raw,now);
                    snapshot = raw;
                    lastSave = state.at;
                }
            } catch {
                state ??= readDrive(null,now);
                state.readOnly = true;
            }
        }
        const before = rank(state);
        earn(state,now);
        if (action === 'jump') {
            const gain = Math.min(power(state),limit-state.stars);
            if (!state.total) tune();
            if (rank(state)===goals.length) state.jumps++;
            collect(state,gain);
            fire();
            if (gain) flash('+'+number(gain)+star,'gain');
            sound('pop');
        } else if (action && buy(state,action)) {
            if (action==='auto' && state.auto===1) state.at=now;
            sound('stamp');
        }
        if (!state.readOnly && (action || (state.auto && now-lastSave >= 60000))) {
            try {
                snapshot = JSON.stringify(state);
                localStorage.setItem(disk,snapshot);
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
        paint();
        if (action && action !== 'jump') jump.focus({preventScroll:true});
    }
    jump.onclick = () => update('jump');
    for (const id of ['boost','auto']) find('#'+id).onclick = () => update(id);
    return {jump,antenna,panel,tick:()=>update(),open:()=>{ lastPaint=undefined; update(); }};
}
