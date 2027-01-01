// ABOUTME: Each toy owns its controls and session state.
// ABOUTME: Hooks returned to the computer stop sounds and motion when a toy closes.

const get = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function bounce(element) {
    if (!reduced.matches) {
        element.animate([{scale:.82}, {scale:1.08}, {scale:1}], {duration:260});
    }
}

export function brickCity(sound) {
    const colors = {red:'#fc503f', gold:'#ffcb13', blue:'#398cf7', purple:'#bb76ff', green:'#6edd53'};
    const board = get('board');
    const palette = get('palette');
    const undo = get('undo');
    const history = [];
    let selected;
    for (const [name, color] of Object.entries(colors)) {
        const swatch = document.createElement('button');
        swatch.ariaLabel = name;
        swatch.style.setProperty('--brick', color);
        swatch.onclick = () => {
            for (const item of palette.querySelectorAll('[aria-pressed]')) item.ariaPressed = 'false';
            selected = name;
            swatch.ariaPressed = 'true';
        };
        palette.insertBefore(swatch, undo);
    }
    palette.firstElementChild.click();
    undo.disabled = true;
    function set(cell, color) {
        cell.dataset.color = color;
        cell.ariaPressed = String(!!color);
        cell.style.setProperty('--brick', colors[color] || 'transparent');
        bounce(cell);
    }
    function stamp(cell, color) {
        if (cell.dataset.color === color) return;
        history.push([cell, cell.dataset.color]);
        if (history.length > 128) history.shift();
        undo.disabled = false;
        set(cell, color);
        sound('snap');
    }
    undo.onclick = () => {
        set(...history.pop());
        undo.disabled = !history.length;
    };
    for (let i = 0; i < 64; i++) {
        const cell = document.createElement('button');
        cell.ariaLabel = 'Brick ' + (i + 1);
        cell.ariaPressed = 'false';
        cell.dataset.color = '';
        cell.onclick = event => {
            if (event.detail === 0) stamp(cell, cell.dataset.color === selected ? '' : selected);
        };
        board.append(cell);
    }
    let ink;
    board.onpointerdown = event => {
        if (event.target.parentNode !== board || !event.isPrimary) return;
        board.setPointerCapture(event.pointerId);
        ink = event.target.dataset.color === selected ? '' : selected;
        stamp(event.target, ink);
    };
    board.onpointermove = event => {
        if (!board.hasPointerCapture(event.pointerId)) return;
        const cell = document.elementFromPoint(event.clientX, event.clientY);
        if (cell?.parentNode === board) stamp(cell, ink);
    };
}

export function alienBand(sound) {
    const choir = get('choir');
    const instruments = ['harp','drum','whistle','mallet','accordion','horn'];
    let timer;
    function perform(singer) {
        sound(singer.ariaLabel);
        bounce(singer);
    }
    function stop() {
        clearInterval(timer);
        timer = null;
        for (const singer of choir.children) singer.ariaPressed = 'false';
    }
    let beat = 0;
    function tick() {
        beat = (beat + 1) % 8;
        const rhythms = ['10011010','10101010','01010010','10110101','10001000','00100100'];
        [...choir.children].forEach((singer, i) => {
            if (singer.ariaPressed === 'true' && rhythms[i][beat] === '1') perform(singer);
        });
    }
    instruments.forEach((name, i) => {
        const singer = document.createElement('button');
        singer.ariaLabel = name;
        singer.ariaPressed = 'false';
        const img = document.createElement('img');
        img.alt = '';
        img.src = 'toys/singer' + i + '.webp';
        singer.append(img);
        singer.onclick = () => {
            singer.ariaPressed = String(singer.ariaPressed !== 'true');
            if (singer.ariaPressed === 'true') {
                perform(singer);
                timer ??= setInterval(tick, 240);
            } else if (!choir.querySelector('[aria-pressed=true]')) stop();
        };
        choir.append(singer);
    });
    return stop;
}

export function bubbleBay(sound) {
    const bay = get('whale-room');
    const whale = get('whale');
    function blow() {
        bounce(whale);
        sound('moo');
        for (let i = 0; i < 4; i++) {
            const bubbles = bay.querySelectorAll('.bubble');
            if (bubbles.length >= 16) bubbles[0].remove();
            const bubble = document.createElement('button');
            bubble.className = 'bubble';
            bubble.ariaLabel = 'Pop bubble';
            const left = 3 + (i + Math.random() * .5) * 21;
            const top = 3 + Math.random() * 43;
            bubble.style.left = left + '%';
            bubble.style.top = top + '%';
            bubble.style.filter = 'hue-rotate(' + Math.random() * 360 + 'deg)';
            bay.append(bubble);
            if (!reduced.matches) {
                bubble.animate([{left:'50%', top:'62%', scale:.3}, {left:left+'%', top:top+'%', scale:1}],
                    {duration:550 + 120 * i, easing:'ease-out'});
                bubble.animate([{translate:'0 0'}, {translate:'0 10px'}], {duration:900 + 110 * i, iterations:Infinity, direction:'alternate'});
            }
            bubble.onclick = () => {
                sound('pop');
                bubble.remove();
            };
        }
    }
    whale.onclick = blow;
    return () => bay.querySelectorAll('.bubble').forEach(bubble => bubble.remove());
}
