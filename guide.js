// ABOUTME: Turn the pages of a pocket guide to real space and imaginary space travel.
// ABOUTME: Each diagram answers a second question when tapped.

import {localReader} from './reader.js';

const earth=`<circle r="74" fill="#092252"/>
    <path d="M-74 0H74M0-74V74" opacity=".5"/>
    <g opacity=".5"><ellipse rx="74" ry="36"/><ellipse rx="38" ry="74"/></g>
    <path class="land" d="M-67-26L-48-49L-21-56L-11-45L-18-33L-33-30L-43-8L-29 2L-24 20L-39 17L-57-6Z
    M-22 9L10 24L-4 42L-14 61L-20 48L-17 32L-29 23Z
    M10-49L42-53L63-30L48-12L34-22L22-11L45 1L37 21L23 37L13 12L-1 3L6-12L18-19L8-30Z"/>`;
const moon=`<circle r="67" fill="#142047"/>
    <g class="ice"><circle cx="-30" cy="-25" r="15"/><circle cx="31" cy="19" r="21"/>
    <circle cx="-12" cy="37" r="9"/><circle cx="22" cy="-36" r="6"/>
    <path d="M-40-25Q-37-37-26-34M16 19Q18 5 32 4M-49 6L-36 19M-43 4L-39 8"/></g>`;
const rocket=`<path fill="#0a1d3e" d="M0-79Q-32-50-23 44H23Q32-50 0-79Z"/>
    <path class="hot" d="M-22-34H22M-23 4L-44 31V53L-23 34M23 4L44 31V53L23 34M-13 45L-17 56H17L13 45"/>
    <circle cy="-7" r="14"/><circle cy="-7" r="9" class="gold"/>`;
const ray='<path d="M0-24V-38"/>';
const sun=`<g class="gold"><circle r="19" fill="#ffbb18"/>${Array.from({length:12},(_,i)=>`<g transform="rotate(${i*30})">${ray}</g>`).join('')}</g>`;
const dots=Array.from({length:18},(_,i)=>`<circle cx="${40+(i*71)%275}" cy="${25+(i*i*17)%196}" r="${i%3+1}" fill="currentColor"/>`).join('');

export const entries=[
    {
        title:'Earth',fact:'Earth spins. The side facing the Sun has day.',
        extra:'On the other side, it’s night. Time for the owls to get up.',
        drawing:`<g transform="translate(122 122)">${earth}
            <path class="extra" d="M0-74A74 74 0 0 0 0 74Z" fill="#030615ed" stroke="none"/>
            <path class="gold" d="M-60-72Q-12-106 40-87L28-86M40-87L34-97"/></g>
            <g transform="translate(302 122)">${sun}</g>
            <path class="gold flow" d="M255 98H209M248 122H218M255 146H209"/>`
    },
    {
        title:'The Moon',fact:'The Moon shines because sunlight bounces off it.',
        extra:'Space rocks made these round holes. They’re called craters.',
        drawing:`<g transform="translate(185 123)">${moon}</g>
            <path class="gold flow less" d="M20 60L128 87L70 169M20 94L120 110L52 197"/>
            <g class="hot extra"><path d="M155 98L120 45H56M216 142L261 191H323"/>
            <circle cx="155" cy="98" r="20"/><circle cx="216" cy="142" r="26"/></g>`
    },
    {
        title:'Rockets',fact:'A rocket pushes hot gas down. The gas pushes the rocket up.',
        extra:'A rocket can fly in empty space. It needs no air to push against.',
        drawing:`<g class="launch"><g transform="translate(180 102)">${rocket}
            <path class="gold" d="M-13 62L-5 88L0 77L6 104L14 62"/></g></g>
            <path class="hot flow" d="M120 151V210M240 151V210"/>
            <path class="gold" d="M81 155V62L69 77M81 62L93 77M108 197L120 210L132 197M228 197L240 210L252 197"/>
            <g class="extra"><path d="M197 117L256 79H308M197 134L256 111H308"/><circle cx="195" cy="117" r="4"/><circle cx="195" cy="134" r="4"/></g>`
    },
    {
        title:'Orbit',fact:'Gravity pulls a space station toward Earth as it flies sideways.',
        extra:'It flies so fast that it keeps missing the ground. That’s an orbit!',
        drawing:`<g transform="translate(180 122) scale(.62)">${earth}</g>
            <circle class="gold flow" cx="180" cy="122" r="96"/>
            <g class="spin"><g transform="translate(180 26)">
            <path fill="#030c27" d="M-44-9H44V9H-44Z"/><path d="M-34-9V9M-24-9V9M24-9V9M34-9V9M-44 0H44"/>
            <rect x="-11" y="-15" width="22" height="30" class="gold" fill="#091225"/>
            <path class="extra hot" d="M0 18V44L-7 35M0 44L7 35"/></g></g>`
    },
    {
        title:'Saturn',fact:'Saturn wears rings made of countless pieces of ice and rock.',
        extra:'Some pieces are tiny grains. Others are as big as houses.',
        drawing:`<g transform="translate(180 122) rotate(-18)">
            <circle r="72" fill="#2b1331" class="gold"/>
            <path class="gold" d="M-61-38H61M-68-23H68M-67 26H67M-55 45H55"/>
            <g class="ice"><path d="M-66-24C-217-20-145 34 0 34S217-20 66-24"/>
            <path d="M-68-18C-165-15-111 22 0 22S165-15 68-18"/></g>
            <path class="extra hot" d="M61 32L104 72H146"/><g class="extra" transform="translate(126 72)">
            <circle r="31" fill="#0b1835"/><path d="M-18-6L-4-17L4-3L-8 2ZM5 8L13 2L20 12L9 16Z"/></g></g>`
    },
    {
        title:'Black holes',fact:'A black hole pulls so hard that even light can’t get out once it falls in.',
        extra:'Far enough away, a star can orbit a black hole without falling in.',
        drawing:`<g transform="translate(180 122) rotate(-17)">
            <ellipse rx="149" ry="37" class="hot"/><circle r="57" fill="black" class="gold"/>
            <circle r="62" class="hot"/><path class="gold flow" d="M-149 0C-126 44 126 44 149 0M-127 2C-115 30 115 30 127 2"/></g>
            <g class="extra"><circle cx="180" cy="122" r="98" stroke-dasharray="3 6"/>
            <g class="spin"><g transform="translate(180 24) scale(.5)">${sun}</g></g></g>`
    },
    {
        title:'Lava',fact:'Melted rock under the ground is magma. When it comes out, we call it lava.',
        extra:'As lava cools, it turns into solid rock. A very slow way to make a brick.',
        drawing:`<path d="M12 194H348M26 194L145 75H209L334 194M68 174L123 158M250 159L288 165"/>
            <path class="hot" fill="#64143a" d="M152 75H202L188 92V169Q227 185 203 213H147Q117 180 166 168V93Z"/>
            <path class="gold flow" d="M180 189V46M164 67Q111 4 69 87M198 62Q240 8 281 73"/>
            <path class="hot less" d="M144 76L104 131L92 132L58 183M204 79L228 122L250 129L271 163"/>
            <path class="extra" fill="#112740" d="M44 193L56 165L78 159L97 181L113 194M243 194L253 166L289 163L311 194"/>`
    },
    {
        title:'Space towers',toy:true,fact:'In Sky Tower, a floor that sticks out makes the top lean.',
        extra:'Build on the other side to balance it. A gold brace helps every ten floors.',
        drawing:`<path d="M30 215H330M176 15V213" stroke-dasharray="5 6"/>
            ${Array.from({length:6},(_,i)=>`<g transform="translate(${122+Math.max(i-2,0)*13} ${185-30*i})">
            <path fill="#071f36" d="M0 0H108V29H0Z"/><path d="M12 9H26V20H12ZM44 9H58V20H44ZM76 9H90V20H76Z"/></g>`).join('')}
            <path class="extra gold" d="M116 154H237V160H116Z M129 22H57L68 10M57 22L68 34"/>
            <path class="hot less" d="M249 20H313L301 8M313 20L301 32"/>`
    },
    {
        title:'Vogon poetry',toy:true,fact:'A Vogon poem is a long string of words that makes your ears ask to leave.',
        extra:'The best bits of a Vogon poem are the quiet spaces between the words.',
        drawing:`<path d="M42 32H157L187 62V208H42ZM157 32V62H187M66 82H157M66 106H138M66 130H159M66 154H135M66 178H151"/>
            <path class="hot" d="M194 122H208L215 91L224 169L235 62L247 157L253 118H266"/>
            <path class="gold" d="M274 97Q269 58 304 58Q350 62 327 115L304 158Q281 189 279 148M289 109Q273 77 303 79Q323 85 306 108L295 126"/>
            <path class="extra" d="M260 58L341 166M342 58L259 166"/>`
    },
    {
        title:'Towels',toy:true,fact:'A space traveller packs a towel. It works as a blanket, a flag or a tiny tent.',
        extra:'In an emergency, you can even use it to dry yourself.',
        drawing:`<g class="less"><path d="M40 198L126 58H241L325 198H40L126 58L211 198M86 198L126 124L166 198"/>
            <path class="gold" d="M64 160H92M198 170H304M191 157H298M126 58V14L169 29L126 42"/></g>
            <g class="extra"><path d="M101 29H259V209H101ZM101 55H259M101 66H259M101 169H259M101 181H259"/>
            <path class="gold" d="M180 86Q132 151 180 151T180 86Z"/></g>`
    }
];

export const entry=i=>entries[(i%entries.length+entries.length)%entries.length];

export function galaxyGuide(toy,sound,volume) {
    toy.innerHTML=`<div class="guide-page">
        <header><span>Hitchhiker’s Guide</span><output></output></header>
        <button id="guide-picture" aria-pressed="false"></button>
        <div class="guide-copy" aria-live="polite"><small></small><h3></h3><p></p></div>
        <nav aria-label="Guide pages">
            <button id="guide-back" aria-label="Previous entry">◀</button>
            <button id="guide-listen" aria-label="Read aloud" hidden>
                <svg viewBox="0 0 30 30"><path d="M3 11H8L15 5V25L8 19H3ZM20 10Q25 15 20 20M24 5Q33 15 24 25"/></svg>
            </button>
            <button id="guide-next" aria-label="Next entry">▶</button>
        </nav>
    </div>`;
    const get=selector=>toy.querySelector(selector);
    const diagram=get('#guide-picture'),listen=get('#guide-listen');
    const events=new AbortController();
    const {speak,quiet}=localReader(volume,listen,{signal:events.signal});
    let page=entry(0);
    function explain(extra) {
        diagram.ariaPressed=String(extra);
        diagram.ariaLabel=page.title+(extra?' • Show first picture':' • Find out more');
        get('p').textContent=extra?page.extra:page.fact;
    }
    function show() {
        get('output').value=String(entries.indexOf(page)+1).padStart(2,'0')+' / '+entries.length;
        get('small').textContent=page.toy?'Make-believe':'Real world';
        get('h3').textContent=page.title;
        diagram.innerHTML=`<svg viewBox="0 0 360 244" aria-hidden="true">
            <g opacity=".48" stroke="none">${dots}</g>
            <path class="corners" d="M7 30V7H30M330 7H353V30M7 214V237H30M330 237H353V214"/>
            ${page.drawing}
            </svg><span aria-hidden="true"></span>`;
        explain(false);
    }
    function turn(step) {
        quiet();
        page=entry(entries.indexOf(page)+step);
        show();
        sound('snap');
    }
    get('#guide-back').onclick=()=>turn(-1);
    get('#guide-next').onclick=()=>turn(1);
    listen.onclick=()=>speak(page.title+'. '+get('p').textContent);
    diagram.onclick=()=>{
        quiet();
        explain(diagram.ariaPressed!=='true');
        sound('bell');
    };
    document.addEventListener('keydown',event=>{
        if(event.target===volume || event.altKey || event.ctrlKey || event.metaKey) return;
        if(event.key!=='ArrowLeft' && event.key!=='ArrowRight') return;
        event.preventDefault();
        turn(event.key==='ArrowLeft'?-1:1);
    },{signal:events.signal});
    document.addEventListener('visibilitychange',()=>{ if(document.hidden) quiet(); },{signal:events.signal});
    show();
    return ()=>{
        events.abort();
        toy.replaceChildren();
    };
}
