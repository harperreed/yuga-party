// ABOUTME: Each toy owns its controls and session state.
// ABOUTME: Hooks returned to the computer stop sounds and motion when a toy closes.

const get = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function bounce(element) {
    if (!reduced.matches) {
        element.animate([{scale:.82}, {scale:1.08}, {scale:1}], {duration:260});
    }
}

export function rocketLab(sound) {
    const flight = get('flight');
    const ship = flight.querySelector('.ship');
    const workshop = get('workshop');
    const parts = ['nose', 'cabin', 'engine'];

    for (const part of parts) {
        const control = get(part);
        const images = [document.querySelector('[data-app="rocket"] .ship'), control, ship].map(parent => {
            const img = document.createElement('img');
            img.alt = '';
            img.className = part;
            parent.append(img);
            return img;
        });
        let choice = 0;
        function assemble() {
            for (const img of images) img.src = 'toys/' + part + choice + '.webp';
        }
        control.onclick = event => {
            const bounds = control.getBoundingClientRect();
            const backwards = event.detail && event.clientX < bounds.left + bounds.width / 2;
            choice = (choice + (backwards ? 2 : 1)) % 3;
            assemble();
            bounce(control.querySelector('img'));
            sound('crunch');
        };
        assemble();
    }

    let frame, last, x, y, targetX, targetY;
    const stars = new Map();
    function addStar(column) {
        const star = document.createElement('button');
        star.className = 'star';
        star.ariaLabel = 'Catch a star';
        const left = .18 + column * .32;
        const top = y < .5 ? .64 + Math.random() * .12 : .18 + Math.random() * .12;
        star.style.left = left * 100 + '%';
        star.style.top = top * 100 + '%';
        star.onclick = () => {
            steer(left, top);
            collect(star);
        };
        stars.set(star, {left, top, column});
        flight.append(star);
    }
    function collect(star) {
        const {column} = stars.get(star);
        const focused = document.activeElement === star;
        stars.delete(star);
        star.remove();
        sound(['harp', 'mallet', 'whistle'][column]);
        bounce(ship);
        addStar(column);
        if (focused) flight.focus();
    }
    function steer(toX, toY) {
        targetX = Math.max(.10, Math.min(.90, toX));
        targetY = Math.max(.15, Math.min(.85, toY));
    }
    function point(event) {
        const rect = flight.getBoundingClientRect();
        steer((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
    }
    flight.onpointerdown = event => {
        if (event.target !== flight) return;
        flight.setPointerCapture(event.pointerId);
        point(event);
        sound('bell');
    };
    flight.onpointermove = event => {
        if (flight.hasPointerCapture(event.pointerId)) point(event);
    };
    flight.onkeydown = event => {
        const vector = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0]}[event.key];
        if (!vector) return;
        event.preventDefault();
        steer(targetX + .1 * vector[0], targetY + .1 * vector[1]);
    };
    function fly(now) {
        const dt = Math.min(50, now - last);
        last = now;
        const follow = reduced.matches ? 1 : 1 - Math.exp(-dt / 120);
        x += (targetX - x) * follow;
        y += (targetY - y) * follow;
        ship.style.left = x * 100 + '%';
        ship.style.top = y * 100 + '%';
        ship.style.rotate = (targetX - x) * 65 + 'deg';
        for (const [star, point] of stars) {
            if (Math.abs(x - point.left) < .07 && Math.abs(y - point.top) < .09) collect(star);
        }
        frame = requestAnimationFrame(fly);
    }
    get('launch').onclick = () => {
        workshop.hidden = true;
        flight.hidden = false;
        flight.focus();
        x = .5;
        y = .88;
        steer(.5, .4);
        for (let i = 0; i < 3; i++) addStar(i);
        sound('launch');
        if (!reduced.matches) {
            for (let i = 0; i < 36; i++) {
                const spark = document.createElement('i');
                spark.className = 'spark';
                spark.style.left = Math.random() * 100 + '%';
                flight.prepend(spark);
                spark.animate([{top:'-4%'}, {top:'104%'}], {
                    duration: 800 + Math.random() * 1700, delay: -Math.random() * 2000, iterations: Infinity
                });
            }
        }
        last = performance.now();
        fly(last);
    };
    function land() {
        cancelAnimationFrame(frame);
        for (const star of stars.keys()) star.remove();
        stars.clear();
        flight.querySelectorAll('.spark').forEach(star => star.remove());
        flight.hidden = true;
        workshop.hidden = false;
    }
    get('land').onclick = () => { land(); get('launch').focus(); };
    return land;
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
