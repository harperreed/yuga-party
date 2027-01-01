// ABOUTME: Run the picture desktop and physical controls of the Vogon computer.
// ABOUTME: Send every exit through the same cleanup, including power and Surprise.

import { play } from './music.js';
import { bandStage } from './band-stage.js';
import { cosmicRoll } from './roll-game.js';
import { bubbleBay } from './bay-game.js';
import { rocketLab } from './rocket-game.js';
import { toyPages } from './toy-pages.js';
import { cometKarts } from './kart.js';
import { paint } from './paint.js';
import { brickDrive } from './bricks.js';
import { tinyTown } from './town.js';
import { starWings } from './wings.js';
import { galaxyGuide } from './guide.js';
import { skyTower } from './tower.js';
import { spacePilot } from './pilot.js';
import { sandLab } from './sand.js';
import { letterPatrol } from './letters.js';
import { starSums } from './sums.js';
import { terminal } from './terminal.js';
import { brickCity, alienBand } from './toys.js';

const get = id => document.getElementById(id);
const desktop = get('desktop');
const panel = get('window');
const volume = get('volume');
const radio = get('radio');
const apps = [...document.querySelectorAll('[data-app]')];
const revealToy = toyPages(get('space'));
let previous = 60;
let audio;
let stream;
let lastApp;
let cleanup;
const stopChoir = alienBand(sound);
const leave = {rocket: rocketLab(sound)};
brickCity(sound);
let drive;

function sound(name) {
    if (!Number(volume.value)) return;
    try {
        audio ??= new AudioContext();
        if (audio.state === 'suspended') audio.resume().catch(silence);
        play(audio, name, volume.value / 100);
    } catch {
        silence();
    }
}

function silence() {
    volume.value = 0;
    applyVolume();
}

function tuneVolume() {
    stream.volume = Number(volume.value) / 100;
    stream.muted = !Number(volume.value);
}

function radioState(message, busy = false, failed = false) {
    radio.title = radio.ariaLabel = message;
    radio.ariaPressed = String(!!stream);
    radio.ariaBusy = String(busy);
    radio.classList.toggle('failed', failed);
}

function stopRadio(failed = false) {
    const player = stream;
    stream = null;
    if (player) {
        player.pause();
        player.removeAttribute('src');
        player.load();
        player.remove();
    }
    radioState(failed ? 'Retry Radio Free Home' : 'Play Radio Free Home', false, failed);
}

radio.onclick = () => {
    if (stream) return stopRadio();
    // Keep late events from a cancelled connection out of the next session.
    const player = new Audio();
    stream = player;
    get('audio').append(player);
    tuneVolume();
    const connecting = () => {
        if (player === stream) radioState('Connecting to Radio Free Home. Tap to cancel', true);
    };
    const failed = () => {
        if (player === stream) stopRadio(true);
    };
    player.onplaying = () => {
        if (player === stream) radioState('Stop Radio Free Home');
    };
    player.onwaiting = connecting;
    player.onpause = () => {
        if (player === stream) stopRadio(!!player.error || player.ended);
    };
    player.onerror = player.onended = failed;
    connecting();
    player.src = 'https://radio.yuga.party/radio.mp3';
    player.play().catch(error => {
        if (player === stream) stopRadio(error.name !== 'AbortError');
    });
};

function applyVolume() {
    const value = Number(volume.value);
    if (stream) tuneVolume();
    if (value) previous = value;
    get('mute').ariaPressed = String(!value);
    get('knob').style.setProperty('--angle', (value - 50) * 2.7 + 'deg');
    if (!value) volume.dispatchEvent(new Event('silence'));
    if (!value && audio) {
        audio.close();
        audio = null;
    }
}

volume.oninput = applyVolume;
volume.onchange = () => sound('bell');
get('mute').onclick = () => {
    volume.value = Number(volume.value) ? 0 : previous;
    applyVolume();
    sound('bell');
};

function clock() {
    const now = new Date();
    document.querySelector('#status time').textContent = now.toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'});
    setTimeout(clock, 60000 - now.getSeconds() * 1000);
}
clock();

function home() {
    cleanup?.();
    cleanup = null;
    for (const toy of panel.querySelectorAll('section, iframe')) toy.hidden = true;
    panel.hidden = get('wake').hidden = true;
    radio.disabled = false;
    get('power').ariaPressed = 'true';
    desktop.hidden = false;
    lastApp?.focus({preventScroll: true});
}

const boot = terminal(sound, home);
function startFleet() {
    home();
    lastApp = get('terminal');
    desktop.hidden = true;
    cleanup = boot();
}
get('terminal').onclick = get('badge').onclick = startFleet;

function openToy(button) {
    home();
    lastApp = button;
    revealToy(button);
    const app = button.dataset.app;
    desktop.hidden = true;
    panel.hidden = false;
    panel.querySelector('h2').textContent = button.textContent;
    const toy = get(({whale:'whale-room', story:'book'})[app] || app);
    toy.hidden = false;
    cleanup = leave[app];
    sound('bell');
    get('close').focus({preventScroll: true});
    if (app === 'kart') cleanup = cometKarts(toy,sound);
    if (app === 'band') cleanup = bandStage(toy,volume,stopChoir);
    if (app === 'roll') cleanup = cosmicRoll(toy,sound);
    if (app === 'whale') cleanup = bubbleBay(toy,sound);
    if (app === 'paint') cleanup = paint(toy);
    if (app === 'town') cleanup = tinyTown(toy,sound);
    if (app === 'wings') cleanup = starWings(toy,sound);
    if (app === 'guide') cleanup = galaxyGuide(toy,sound,volume);
    if (app === 'tower') cleanup = skyTower(toy,sound);
    if (app === 'blocks') {
        drive ??= brickDrive(toy,sound);
        cleanup = drive();
    }
    if (app === 'pilot') cleanup = spacePilot(toy,sound);
    if (app === 'sand') cleanup = sandLab(toy);
    if (app === 'letters') cleanup = letterPatrol(toy,sound,volume);
    if (app === 'sums') cleanup = starSums(toy,sound);
    if (app === 'story') {
        toy.src = 'story.html';
        cleanup = () => toy.removeAttribute('src');
    }
}

for (const button of apps) button.onclick = () => openToy(button);
get('book').addEventListener('note', event => sound(event.detail));
get('book').addEventListener('exit', home);
get('home').onclick = get('close').onclick = get('wake').onclick = home;
get('surprise').onclick = () => {
    const choices = apps.filter(button => lastApp !== button);
    openToy(choices[Math.floor(Math.random() * choices.length)]);
};
get('power').onclick = () => {
    const sleep = get('wake').hidden;
    home();
    if (sleep) {
        stopRadio();
        radio.disabled = true;
        desktop.hidden = true;
        get('wake').hidden = false;
        get('power').ariaPressed = 'false';
        get('wake').focus();
    }
};
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        const pc = get('pc');
        if (pc) pc.dispatchEvent(new Event('escape'));
        else home();
    }
    if (event.key === '`' && !event.repeat && !desktop.hidden) startFleet();
});
