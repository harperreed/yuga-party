// ABOUTME: Turn the pages of Yuga and Lulu's bilingual bedtime adventure.
// ABOUTME: The three stops introduce instruments for the Moon party.

import { play } from './music.js';

const pages = [
    {
        art: 'chicago', title: 'A box that rang',
        alt: 'Mama, Papa and Lulu peek inside a box with a flashing railway crossing.',
        lines: [
            'One night in Chicago, Yuga dreamed that Lulu jumped out of a box from 甲府.',
            '“ワン！” Around her neck was a note. “The Moon is having a party. Bring music!”',
            'パパ found a toy ふみきり. ママ winked. “ユウガ、鳴らしてみて！”'
        ],
        sounds: ['bell']
    },
    {
        art: 'greeley', title: 'One flying cow',
        alt: 'Yuga points his lollipop at a cow floating over the mountains.',
        lines: [
            '“出発！” Supernova Yuga zoomed over Greeley, his hair blazing like a comet.',
            'One twirl of his lollipop wand and Grandma and Grandpa’s cow floated up, up, UP!',
            '“もう！” said the cow. “My milk is upside down!”'
        ],
        sounds: ['moo']
    },
    {
        art: 'kofu', title: 'Snack cymbals',
        alt: 'Grandma and Grandpa hold up rice crackers under Mount Fuji.',
        lines: [
            'In 甲府, おじいちゃん and おばあちゃん clapped two rice crackers together.',
            '“パリッ！” Lulu ate one cymbal.',
            'Then she ate the other one. “ルル！” giggled Yuga. “You’re the drums now!”'
        ],
        sounds: ['crunch']
    },
    {
        art: 'party', title: 'Moon party!',
        alt: 'Two tiny astronauts drum while Yuga, Lulu and the cow dance under a disco ball.',
        lines: [
            '“せーの！” The crossing bell rang. The cow sang. Lulu drummed with her tummy.',
            'Two tiny white blood cells flew out in space boots. “アンコール！”',
            'Your turn, ユウガ！ Tap out a tune. Play it back!'
        ],
        sounds: ['bell', 'moo', 'crunch']
    },
    {
        art: 'sleep', title: 'One last woof',
        alt: 'Yuga curls up beside Lulu under a blanket of stars.',
        lines: [
            'A plane blinked above Chicago. Lulu gave it one tiny “わん” and snuggled closer.',
            'Half-asleep under the Milky Way, Yuga whispered to Lulu,',
            'おやすみ、Universe。 またあしたね。'
        ],
        sounds: []
    }
];
const instruments = {
    bell: ['Ding!', 'カンカン！'],
    moo: ['Moo!', 'モ〜ウ！'],
    crunch: ['Crunch!', 'パリッ！']
};
const byId = id => document.getElementById(id);
const art = byId('art');
const coverAlt = art.alt;
const sound = byId('sound');
const echo = byId('echo');
const heading = document.querySelector('h2');
let page = -1;
let audio;
const computer = window.frameElement?.id === 'book' ? window.frameElement : null;
if (computer) sound.hidden = true;
let echoTimer;
let beatTimer;
const tune = [];
const songLength = 8;

function mute() {
    sound.ariaPressed = 'false';
    sound.querySelector('span').textContent = 'Sound off';
    if (audio) audio.close();
    audio = null;
}

function unavailable() {
    mute();
    byId('notice').textContent = 'Audio unavailable. You can still play along.';
}

function listen(name) {
    if (computer) {
        computer.dispatchEvent(new CustomEvent('note', { detail: name }));
        return;
    }
    if (sound.ariaPressed !== 'true') return;
    try {
        audio ??= new AudioContext();
        if (audio.state === 'suspended') audio.resume().catch(unavailable);
        play(audio, name);
    } catch {
        unavailable();
    }
}

sound.onclick = () => {
    if (sound.ariaPressed === 'true') return mute();
    sound.ariaPressed = 'true';
    sound.querySelector('span').textContent = 'Sound on';
    byId('notice').textContent = '';
    listen('bell');
};

function strike(name) {
    listen(name);
    echo.textContent = instruments[name][1];
    clearTimeout(echoTimer);
    echoTimer = setTimeout(() => { echo.textContent = ''; }, 850);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        echo.getAnimations().forEach(animation => animation.cancel());
        echo.animate([
            { scale: .6, opacity: .3 }, { scale: 1.12, offset: .24 },
            { scale: 1, opacity: 1, offset: .72 }, { translate: '0 -38px', opacity: 0 }
        ], { duration: 850, easing: 'ease-out' });
    }
}

function stop() {
    clearTimeout(beatTimer);
    beatTimer = null;
    clearTimeout(echoTimer);
    echo.textContent = '';
    byId('playback').textContent = 'Play';
    byId('notes').querySelector('.playing')?.classList.remove('playing');
}

function score() {
    byId('notes').replaceChildren(...Array.from({ length: songLength }, (_, i) => {
        const note = document.createElement('span');
        if (tune[i]) {
            note.className = tune[i];
            note.textContent = instruments[tune[i]][0][0];
        }
        return note;
    }));
    byId('notes').ariaLabel = tune.join(', ') || 'Empty song';
    byId('playback').disabled = byId('clear').disabled = !tune.length;
}

function tap(name) {
    if (!byId('song').hidden) {
        stop();
        tune.push(name);
        if (tune.length > songLength) tune.shift();
        score();
    }
    strike(name);
}

byId('clear').onclick = () => {
    stop();
    tune.length = 0;
    score();
};
byId('playback').onclick = () => {
    if (beatTimer) return stop();
    byId('playback').textContent = 'Stop';
    let beat = 0;
    function nextBeat() {
        if (beat === tune.length) return stop();
        const notes = byId('notes').children;
        if (beat) notes[beat - 1].classList.remove('playing');
        notes[beat].classList.add('playing');
        strike(tune[beat++]);
        beatTimer = setTimeout(nextBeat, 400);
    }
    nextBeat();
};

function show(index) {
    stop();
    page = index;
    const current = pages[index];
    byId('song').hidden = current?.art !== 'party';
    if (!current) tune.length = 0;
    if (!byId('song').hidden) score();
    art.src = 'art/' + (current?.art ?? 'cover') + '.webp';
    art.alt = current?.alt ?? coverAlt;
    byId('cover').hidden = !!current;
    byId('spread').hidden = !current;
    window.scrollTo(0, 0);
    if (!current) {
        byId('start').focus({ preventScroll: true });
        return;
    }
    heading.textContent = current.title;
    byId('story').replaceChildren(...current.lines.map(line => {
        const p = document.createElement('p');
        p.textContent = line;
        return p;
    }));
    byId('instruments').replaceChildren(...current.sounds.map(name => {
        const button = document.createElement('button');
        button.dataset.play = name;
        button.textContent = instruments[name][0];
        button.onclick = () => tap(name);
        return button;
    }));
    byId('pages').replaceChildren(...pages.map((_, i) => {
        const star = document.createElement('i');
        star.classList.toggle('current', index === i);
        return star;
    }));
    byId('pages').ariaLabel = 'Page ' + (index + 1) + ' of ' + pages.length;
    byId('next').hidden = index === pages.length - 1;
    byId('replay').hidden = !byId('next').hidden;
    heading.focus({ preventScroll: true });
}

byId('start').onclick = () => { listen('launch'); show(0); };
byId('home').onclick = byId('replay').onclick = () => show(-1);
byId('next').onclick = () => show(page + 1);
byId('back').onclick = () => show(page - 1);
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') computer?.dispatchEvent(new Event('exit'));
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (event.key === 'ArrowLeft' && page >= 0) show(page - 1);
    if (event.key === 'ArrowRight' && page < pages.length - 1) {
        if (page < 0) byId('start').click();
        else show(page + 1);
    }
    const name = pages[page]?.sounds[Number(event.key) - 1];
    if (name) tap(name);
});

for (let i = 0; i < 42; i++) {
    const star = document.createElement('i');
    const size = i % 7 === 0 ? 12 : 3 + i % 4;
    star.style.cssText = 'left:' + ((i * 37 + 3) % 100) + '%;top:' + ((i * 23 + 16) % 96) +
        '%;width:' + size + 'px;height:' + size * 1.3 + 'px;animation-delay:-' + i * .43 + 's';
    byId('stars').append(star);
}
