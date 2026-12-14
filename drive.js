// ABOUTME: Power the bridge's improbability drive with jumps and automatic tea.
// ABOUTME: Use a separate star counter so tapping never writes the fleet disk.

const disk = 'vogon-drive-v1';
const limit = 10 ** 15 - 1;
const goals = Array.from({length:12}, (_,i) => 42 * 5 ** i);
const rank = s => goals.filter(goal => s.total >= goal).length;
const rate = s => s.auto ? 2 ** (s.auto - 1) : 0;
const price = (s,item) => (item === 'boost' ? 5 : 10) * 3 ** s[item];
export const power = s => 2 ** (s.boost + rank(s));

export function readDrive(raw,now) {
    const blank = {stars:0,total:0,boost:0,auto:0,at:now};
    if (raw === null) return blank;
    try {
        const s = JSON.parse(raw);
        if (Object.keys(blank).every(key => Number.isSafeInteger(s[key]) && s[key] >= 0) &&
            s.stars <= s.total && s.total <= limit && s.boost <= 30 && s.auto <= 30) return s;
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

// The second trip through the Guide revisits the same six souvenirs.
const guide = [
    ['Whale','M1 8h2v1h2V8h2v3h2V7h2V6h7v1h2v2h1v4h-2v2h-3v1H9v-1H6v-2H4v-2H1z M16 9v2h2V9z M11 1h2v2h-2zM17 1h2v2h-2zM13 3h4v2h-4z'],
    ['Petunias','M5 10h12v2H5zM7 13h8v4H7zM10 9V6H8V4h2V2h2v2h2v2h-2v3zM3 5h2V3h2v2h1v2H7v2H5V7H3zM14 5h2V3h2v2h2v2h-2v2h-2V7h-2z'],
    ['Towel','M2 4h18v2h-2v10H5V6H2z M7 7v2h9V7z M7 12v2h9v-2z M5 17h2v1H5zM9 17h2v1H9zM13 17h2v1h-2zM17 17h1v1h-1z'],
    ['Fish','M1 4h2v2h2v2h2V6h3V4h6v1h2v2h2v2h2v1h-2v2h-2v2h-3v1h-5v-2H7v-2H5v2H3v2H1z M15 7v2h2V7z'],
    ['Teapot','M2 6h4v2h2V6h10v2h3v6h-4v2H8v-2H6v-3H4V9H2z M18 10v2h1v-2z M9 3h2V1h3v2h3v2H9z'],
    ['Planet','M5 7h1V5h2V3h7v2h2v2h1L5 12zM7 14l11-5v3h-1v2h-2v2H9v-1H7zM1 14L21 5v2L1 16z']
];
const icons = {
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

export function improbabilityDrive(sound,fire) {
    let state, snapshot, lastPaint, lastSave;
    const jump = document.createElement('button');
    jump.id = 'jump';
    jump.innerHTML = icon(icons.jump)+' GO <span></span>'+star;
    const panel = document.createElement('article');
    panel.id = 'improbability';
    panel.innerHTML = '<h2>Improbability drive<span></span></h2>'+
        '<div class="balance">'+star+'<output id="stars"></output></div>'+
        '<div class="guide">'+guide.map(([name,path]) =>
            '<span class="souvenir" title="'+name+'">'+icon(path)+'</span>').join('')+'</div>'+
        '<div class="course"><div class="distance"><div></div></div><span></span></div>'+
        '<div class="upgrades">'+['boost','auto'].map(item =>
            '<button id="'+item+'">'+icon(icons[item])+'<span>'+item+'</span><span class="price">'+star+'<span></span></span></button>'
        ).join('')+'</div>';
    const find = selector => panel.querySelector(selector);
    const gifts = [...panel.querySelectorAll('.souvenir')];

    function paint() {
        const level = rank(state);
        const next = goals[level];
        const start = goals[level-1] || 0;
        const strength = power(state);
        jump.querySelector('span').textContent = '+'+number(strength);
        jump.ariaLabel = 'Go! Earn '+strength+' stars';
        find('#stars').textContent = number(state.stars);
        find('#stars').ariaLabel = state.stars+' stars';
        find('h2 span').textContent = state.readOnly ? 'RAM' : '+'+number(rate(state))+'/s';
        gifts.forEach((gift,i) => gift.classList.toggle('unlocked',level>i));
        find('.distance div').style.width = (next ? 100*(state.total-start)/(next-start) : 100)+'%';
        find('.course span').textContent = next ? number(state.total)+' / '+number(next) : '42!';
        for (const item of ['boost','auto']) {
            const button = find('#'+item);
            const cost = price(state,item);
            const max = state[item] >= 30;
            button.disabled = max || state.stars < cost;
            const close = state.stars < cost && number(cost) === number(state.stars);
            button.querySelector('.price span').textContent = max ? 'MAX' : close ? '+'+number(cost-state.stars) : number(cost);
            const reward = item==='boost' ? 2*strength+' per jump' : 2**state.auto+' per second';
            button.ariaLabel = max ? item+' max' : item+', '+cost+' stars for '+reward;
        }
    }

    function flash(html,style) {
        const burst = document.createElement('span');
        burst.className = 'warp '+style;
        burst.innerHTML = html;
        const scope = jump.parentElement.querySelector('.scope');
        scope.querySelector('.'+style)?.remove();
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
            const gain = power(state);
            collect(state,gain);
            fire();
            flash('+'+number(gain)+star,'gain');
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
            const [name,path] = guide[(level-1)%guide.length];
            flash(icon(path)+name+' ×'+(2 ** (level-before)),'bonus');
            sound('launch');
        }
        paint();
        if (action && action !== 'jump') jump.focus({preventScroll:true});
    }
    jump.onclick = () => update('jump');
    for (const id of ['boost','auto']) find('#'+id).onclick = () => update(id);
    return {jump,panel,tick:()=>update(),open:()=>{ lastPaint=undefined; update(); }};
}
