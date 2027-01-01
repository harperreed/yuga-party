// ABOUTME: Check browser installability and launch the real desktop without a server.
// ABOUTME: Serve a checkout or Pages build on a disposable origin with agent-browser.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve, sep, extname } from 'node:path';
import { promisify } from 'node:util';

const root = resolve(process.argv[2] || '.');
const redirects = process.argv[2] ? new Map([
    ['/index.html', '/'], ['/story.html', '/story'], ['/pc/index.html', '/pc/']
]) : new Map();
const mime = {
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
    '.json': 'application/json', '.webmanifest': 'application/manifest+json',
    '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp',
    '.ttf': 'font/ttf', '.wasm': 'application/wasm'
};
let portal = false;
let release = 'first';
let missingArt = false;
let mismatchedLauncher = redirects.size > 0;
const desktopRequests = [];
const server = createServer(async (request, response) => {
    if (portal) return response.writeHead(503, {'Content-Type': 'text/html'}).end('Connect to Wi-Fi');
    const {pathname, search} = new URL(request.url, 'http://localhost');
    if (missingArt && pathname === '/toys/skies.webp') return response.writeHead(503).end();
    if (pathname === '/computer.js') desktopRequests.push(search);
    // Serve the built site's HTML aliases the way Cloudflare Pages does.
    if (redirects.has(pathname)) {
        response.writeHead(308, {Location: redirects.get(pathname) + search}).end();
        return;
    }
    const file = redirects.size && pathname === '/story' ? '/story.html' : pathname;
    const path = resolve(root, '.' + (file.endsWith('/') ? file + 'index.html' : file));
    try {
        if (!path.startsWith(root + sep)) throw Error('Outside site');
        const bytes = await readFile(path);
        response.writeHead(200, {'Content-Type': mime[extname(path)] || 'application/octet-stream'});
        // Give successive real installs distinct cache names on this disposable origin.
        if (pathname === '/sw.js' && release) {
            return response.end(bytes.toString().replace("const version = '", "const version = '"+release+"-"));
        }
        if (mismatchedLauncher && pathname === '/computer.js') response.write('// Different release\n');
        response.end(bytes);
    } catch {
        response.writeHead(404).end('File not found');
    }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const session = 'vogon-pwa-' + randomUUID();
const run = promisify(execFile);
const browser = async (...args) => (await run('agent-browser', ['--session', session, ...args])).stdout.trim();
const evaluate = async expression => JSON.parse(await browser('eval', expression));

try {
    if (mismatchedLauncher) {
        // Register outside the desktop so the test can observe a rejected installation.
        await browser('open', origin + '/star.svg');
        const result = await evaluate(`(async () => {
            const registration = await navigator.serviceWorker.register('/sw.js');
            const worker = registration.installing;
            return new Promise(resolve => {
                function check() {
                    if (worker.state !== 'installing') resolve(worker.state);
                }
                worker.onstatechange = check;
                check();
            });
        })()`);
        assert.equal(result, 'redundant', 'Never install a different launcher with the new toy pages');
        mismatchedLauncher = false;
    }
    await browser('open', origin);
    const manifest = await evaluate(`(async () => {
        const link = document.querySelector('link[rel="manifest"]');
        if (!link) return null;
        const manifest = await (await fetch(link.href)).json();
        const icons = await Promise.all(manifest.icons.map(async icon => {
            const image = new Image();
            image.src = new URL(icon.src, link.href);
            await image.decode();
            return [image.naturalWidth, image.naturalHeight, icon.purpose];
        }));
        return {name: manifest.name, display: manifest.display, icons,
            start: new URL(manifest.start_url, link.href).href, scope: new URL(manifest.scope, link.href).href};
    })()`);
    assert(manifest, 'The desktop links to a web app manifest');
    assert.equal(manifest.name, 'Vogon Universe');
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.start, origin + '/');
    assert.equal(manifest.scope, origin + '/');
    for (const size of [192, 512]) {
        assert(manifest.icons.some(([w, h, purpose]) => w === size && h === size && purpose.includes('any')));
    }
    assert(manifest.icons.some(([w, h, purpose]) => w === 512 && h === 512 && purpose.includes('maskable')));
    await browser('wait', '--fn', '!!navigator.serviceWorker.controller');
    assert(desktopRequests.length && !desktopRequests.includes(''),
        'Neither the desktop nor its installer asks the CDN for the unversioned launcher');
    assert.equal(await evaluate("fetch('/pc/library/index.json', {cache: 'no-store'}).then(r => r.status)"), 200);
    assert.equal(await evaluate("fetch('/not-a-vogon-page').then(r => r.status)"), 404);
    const stamp = () => evaluate('performance.timeOrigin');
    const original = await stamp();
    await browser('click','[data-app=tower]');
    release = 'second';
    await evaluate(`new Promise(async resolve=>{
        navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(true),{once:true});
        await (await navigator.serviceWorker.ready).update();
    })`);
    assert.equal(await stamp(),original,'Keep the running toy when an update lands');
    await browser('click','#home');
    const update = 'document.querySelector("#update")';
    assert.equal(await evaluate(update+'?.innerText.trim() ?? null'),'Reload','Offer the new toys at Home');
    await browser('click','#update');
    await browser('wait','--fn','performance.timeOrigin!=='+original+' && !!'+update);
    const paged = await stamp();
    await browser('click','#next-toys');
    release = 'paged';
    await browser('click','#update');
    await browser('wait','--fn','performance.timeOrigin!=='+paged+' || '+update+'?.innerText.trim()==="Reload"');
    assert.equal(await stamp(),paged,'Keep the chosen toy page until the player taps Reload');
    await browser('click','#update');
    await browser('wait','--fn','performance.timeOrigin!=='+paged+' && !!'+update);
    const second = await stamp();
    release = '';
    missingArt = true;
    await browser('click','#update');
    await browser('wait','--fn',update+'.innerText.trim()==="Retry"');
    assert.equal(await stamp(),second,'Keep the last install when an asset is missing');
    assert(await evaluate('fetch("/toys/skies.webp").then(r=>r.ok)'),'Old art still works');
    missingArt = false;
    await browser('set','offline','on');
    await browser('wait','--fn','!navigator.onLine');
    await browser('click','#update');
    assert.equal(await evaluate(update+'.innerText.trim()'),'Offline','Report airplane mode immediately');
    await browser('set','offline','off');
    await browser('wait','--fn','performance.timeOrigin!=='+second+' && !!'+update);
    assert(await evaluate('caches.keys().then(keys=>keys.length===1 && !keys[0].includes("paged-"))'),
        'Reconnect installs the complete bundle and refreshes untouched Home');
    await browser('click','#update');
    await browser('wait','--fn',update+'.innerText.trim()==="Current"');
    await browser('eval', `localStorage.setItem('vogon-drive-v1',
        JSON.stringify({stars: 5, total: 5, at: Date.now(), boost: 0, auto: 0}))`);

    // A plane's Wi-Fi can return a portal page even when the internet is unreachable.
    portal = true;
    await browser('click','#update');
    await browser('wait','--fn',update+'.innerText.trim()==="Offline"');
    const cached = await evaluate(`(async () => {
        const response = await fetch('/computer.js?plane', {cache: 'no-store'});
        return [response.status, response.headers.get('content-type')];
    })()`);
    assert.deepEqual(cached, [200, 'text/javascript'], 'Use installed code on captive Wi-Fi');
    assert.equal(await evaluate("fetch('/pc/library/index.json').then(r => r.status)"), 503);

    // Close the actual origin before navigating so HTTP caching cannot hide missed assets.
    await new Promise(resolve => server.close(resolve));
    await browser('reload');
    await browser('wait', '--fn', '!!navigator.serviceWorker.controller && !!document.querySelector("#computer")');
    assert.equal(await evaluate("fetch('/pc/library/index.json', {cache: 'no-store'}).then(() => true, () => false)"), false);
    assert.equal(await evaluate("fetch('/not-a-vogon-page').then(() => true, () => false)"), false);

    assert(await evaluate(`[...document.querySelectorAll('[data-app] img')].every(img=>img.naturalWidth>0)`));
    await browser('click','[data-app=tower]');
    await browser('click','#tower [data-room=reef]');
    await browser('click','#tower-site');
    await browser('reload');
    await browser('click','[data-app=tower]');
    assert.equal(await evaluate('document.querySelector("#tower-height").value'),'1 / 30','Keep an aquarium offline');
    assert.equal(await evaluate('document.querySelector("#tower-site").ariaDescription'),'Bumblebee','Restore the visitor offline');
    await browser('click','#tower-view');
    await browser('click','#tower-ground');
    assert.equal(await evaluate('document.querySelector("#tower-height").value'),'0 / 1','Ride the lift offline');
    await browser('click','#tower-build');
    await browser('click','#home');
    await browser('click','[data-app=paint]');
    await browser('click','#paint canvas');
    const center = `(() => {
        const c=document.querySelector('#paint canvas');
        return c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[0];
    })()`;
    assert.equal(await evaluate(center),36,'Paint an ink dot offline');
    await browser('click','[data-tool=erase]');
    await browser('click','#paint canvas');
    assert.equal(await evaluate(center),255,'Erase that dot');
    await browser('click','#close');
    await browser('click','[data-app=pilot]');
    await browser('click','#star-map');
    await browser('wait','--fn','[...document.querySelectorAll("#places canvas")].filter(c=>c.width>=400).length===15');
    await browser('click','#places [aria-label="Dock at Moon"]');
    await browser('wait','--fn',`document.querySelector('#pilot output').textContent.includes('Docked')`);
    await browser('click','#pilot-go');
    assert.equal(await evaluate("document.querySelector('#pilot-go').ariaPressed"),'true');
    await browser('click','#home');
    await browser('click','[data-app=blocks]');
    await browser('click','#city-view');
    const driving="document.querySelector('#drive-go').ariaPressed";
    assert.equal(await evaluate(driving),'true','Clicking the road starts the car');
    await browser('wait','--fn',`document.querySelector('#road output').textContent==='★ 1'`);
    await browser('click','#city-view');
    assert.equal(await evaluate(driving),'false','Tap the car to brake');
    const [left,right,y]=await evaluate(`(() => {
        const r=document.querySelector('#city-view').getBoundingClientRect();
        return [r.left+.15*r.width,r.right-.15*r.width,r.top+.4*r.height].map(Math.round);
    })()`);
    await browser('mouse','move',String(left),String(y));
    await browser('mouse','down');
    assert.equal(await evaluate(driving),'true','A side press starts driving too');
    const steering="document.querySelector('#wheel [data-turn][aria-pressed=true]')?.dataset.turn ?? null";
    assert.equal(await evaluate(steering),'-1','Hold the left side to turn');
    await browser('mouse','move',String(right),String(y));
    assert.equal(await evaluate(steering),'1','Drag across the road to turn right');
    await browser('mouse','up');
    assert.equal(await evaluate(steering),null,'Release steering without stopping the car');
    await browser('click','#drive-reset');
    await browser('wait','--fn',`document.querySelector('#road output').textContent==='★ 0'`);
    await browser('click','#home');
    await browser('set','viewport','390','844');
    await browser('click','[data-app=town]');
    const dragLots=async (from,to,leave=false)=>{
        const point=i=>evaluate(`(() => {
            const b=document.querySelectorAll('#town-grid button')[${i}].getBoundingClientRect();
            return [Math.round(b.x+b.width/2),Math.round(b.y+b.height/2)];
        })()`);
        // Touching the overview immediately switches to the smaller building grid.
        const start=await point(from),end=await point(to);
        await browser('mouse','move',...start.map(String));
        await browser('mouse','down');
        if (leave) await browser('mouse','move','5','250');
        await browser('mouse','move',...end.map(String));
        await browser('mouse','up');
    };
    const lot=i=>evaluate(`document.querySelectorAll('#town-grid button')[${i}].dataset.tile`);
    await browser('click','[data-town-tool=road]');
    await dragLots(0,79,true);
    assert.equal(await lot(0),'road');
    assert.equal(await lot(79),'grass','Stop painting when a finger leaves the board');
    assert.equal(await evaluate("document.querySelectorAll('#town [data-tile=road]').length"),9);
    await browser('click','[data-town-tool=undo]');
    await dragLots(49,73);
    assert.equal(await lot(57),'road','Extend a road in one fast gesture');
    await browser('click','[data-town-tool=undo]');
    assert.equal(await lot(49),'road');
    assert.equal(await lot(57),'grass');
    // A second instance saves while the first finger rests on an existing road.
    await browser('eval',`new Promise(resolve=>{
        const copy=document.createElement('iframe');
        copy.id='town-copy';
        copy.hidden=true;
        copy.src='/';
        copy.onload=()=>{
            copy.contentDocument.querySelector('[data-app=town]').click();
            resolve(true);
        };
        document.body.append(copy);
    })`);
    await browser('mouse','move','86','451');
    await browser('mouse','down');
    await browser('eval',`document.querySelector('#town-copy').contentDocument.querySelector('[data-town-tool=clear]').click()`);
    await browser('mouse','up');
    await browser('wait','--fn',`document.querySelectorAll('#town [data-tile=grass]').length===80`);
    await browser('eval',"document.querySelector('#town-copy').remove()");
    await browser('click','[data-town-tool=undo]');
    assert.equal(await lot(49),'road','Receive the second map during an idle press');
    await browser('click','#town-gift');
    await dragLots(0,1);
    assert.equal(await lot(1),'grass','Closing the prize box cannot paint');
    await browser('click','#town-wish');
    await browser('tab','new','--label','other',origin);
    await browser('tab','close','other');
    await browser('click','#town-grid button:nth-child(19)');
    assert.equal(await lot(18),'house','Returning to a wish still protects occupied lots');
    await dragLots(2,10);
    assert.equal(await lot(10),'rail','A wish places one building even if the finger slides');
    await browser('click','#town-gift');
    await browser('click','[data-landmark=wheel]');
    await browser('click','#town-grid button:nth-child(57)');
    await browser('click','#town-grid button:nth-child(57)');
    assert.equal(await evaluate("document.querySelector('.town-show').dataset.show"),'wheel');
    await browser('click','[data-town-tool=clear]');
    await browser('reload');
    await browser('click','[data-app=town]');
    assert.equal(await evaluate("document.querySelectorAll('#town [data-tile=grass]').length"),80,
        'Remember a cleared city across offline reloads');
    await browser('click','[data-town-tool=undo]');
    assert(await evaluate("!!document.querySelector('#town .town-train')"),'Undo a clear across reloads');
    assert(await evaluate("!!document.querySelector('#town [data-tile=wheel]')"),'Restore the wheel too');
    await browser('reload');
    await browser('click','[data-app=town]');
    await browser('click','[data-town-tool=redo]');
    assert.equal(await evaluate("document.querySelectorAll('#town [data-tile=grass]').length"),80,'Redo after a reload');
    await browser('click','[data-town-tool=undo]');
    await browser('click','#town-gift');
    assert(await evaluate("!document.querySelector('[data-landmark=wheel]').disabled"),'Remember the prize offline');
    await browser('click','#town-gift');
    await browser('click','[data-town-tool=clear]');
    for (const [tool,vehicle,row] of [['road','car',0],['rail','train',1]]) {
        await browser('click','[data-town-tool='+tool+']');
        const [start,end,top]=await evaluate(`(() => {
            const r=document.querySelector('#town-grid').getBoundingClientRect();
            return [r.left+r.width*.06,r.right-r.width*.06,r.top+r.height*(${row}+.5)/10].map(Math.round);
        })()`);
        await browser('mouse','move',String(start),String(top));
        await browser('mouse','down');
        await browser('mouse','move',String(end),String(top));
        await browser('mouse','up');
        const position=`document.querySelector('.town-${vehicle}').getBoundingClientRect().left`;
        const left=await evaluate(position);
        await browser('wait','--fn',`Math.abs(${position}-${left})>2`);
    }
    await browser('click','[data-town-tool=house]');
    await browser('click','#town-grid button:nth-child(17)');
    await browser('click','#town-wish');
    await browser('click','#town-grid button:nth-child(24)');
    assert.equal(await evaluate("document.querySelector('#town-population').textContent"),'2');
    const walker="document.querySelector('.town-walker').getBoundingClientRect().left";
    const start=await evaluate(walker);
    await browser('wait','--fn',`Math.abs(${walker}-${start})>4`);
    await browser('reload');
    await browser('click','[data-app=town]');
    assert.equal(await evaluate("document.querySelector('#town-population').textContent"),'2','Restore the family offline');
    await browser('click','[data-town-tool=pond]');
    await dragLots(4,20);
    assert.equal(await lot(4),'road bridge');
    assert.equal(await lot(12),'rail bridge');
    assert.equal(await evaluate("document.querySelector('#town-population').textContent"),'3');
    await browser('click','[data-town-tool=undo]');
    assert.equal(await lot(12),'rail');
    await browser('click','[data-town-tool=redo]');
    assert.equal(await lot(12),'rail bridge');
    await browser('click','[data-town-tool=school]');
    await browser('mouse','move','40','184');
    await browser('mouse','down');
    await browser('reload');
    await browser('mouse','up');
    await browser('click','[data-app=town]');
    assert.equal(await lot(0),'school','Keep an interrupted edit when the page closes during a stroke');
    await browser('click','[data-town-tool=undo]');
    assert.equal(await lot(0),'road','Undo an interrupted stroke');
    await browser('tab','new','--label','second',origin);
    await browser('click','[data-app=town]');
    await browser('click','[data-town-tool=clear]');
    await browser('tab','close','second');
    await browser('wait','--fn',`document.querySelectorAll('#town [data-tile=grass]').length===80`);
    await browser('click','[data-town-tool=undo]');
    assert.equal(await lot(12),'rail bridge','Pick up the other tab’s edit and its history');
    await browser('click','[data-town-tool=map]');
    await dragLots(719,700);
    assert.equal(await evaluate("document.querySelectorAll('#town-grid button').length"),720,
        'A map drag never enters building mode');
    await browser('click','#map-center');
    const mapLeft=()=>evaluate("document.querySelector('#town-grid').getBoundingClientRect().left");
    const beforePan=await mapLeft();
    await dragLots(372,370);
    assert(await mapLeft()<beforePan-10,'Drag the zoomed map left');
    await browser('click','#map-out');
    await browser('click','#town-grid button:nth-child(720)');
    assert.equal(await lot(79),'grass','Pan to the corner without painting on the way');
    await browser('click','[data-town-tool=school]');
    await browser('click','#town-grid button:nth-child(80)');
    await browser('reload');
    await browser('click','[data-app=town]');
    assert.equal(await lot(79),'school','Return to the new neighbourhood offline');
    await browser('click','[data-town-tool=map]');
    assert.equal(await lot(719),'school');
    assert.equal(await lot(10*24+8+24+4),'rail bridge','Preserve the original neighbourhood');
    await browser('set','viewport','844','390');
    await browser('click','#town-grid button:nth-child(1)');
    assert.equal(await evaluate("document.querySelector('#town-grid button').dataset.lot"),'0');
    await browser('click','[data-town-tool=undo]');
    assert.equal(await lot(79),'grass');
    await browser('click','[data-town-tool=redo]');
    assert.equal(await lot(79),'school');
    await browser('set','viewport','390','844');
    const savedTown=await evaluate("localStorage.getItem('vogon-town-v1')");
    await browser('eval',"localStorage.setItem('vogon-town-v1','unreadable')");
    await browser('reload');
    await browser('click','[data-app=town]');
    assert(await evaluate("!document.querySelector('#town-save-warning').hidden"),'Explain memory-only play');
    await browser('click','[data-town-tool=clear]');
    assert.equal(await evaluate("localStorage.getItem('vogon-town-v1')"),'unreadable','Do not overwrite unreadable data');
    await browser('eval',`localStorage.setItem('vogon-town-v1',${JSON.stringify(savedTown)})`);
    await browser('click','#home');
    await browser('set','viewport','1280','720');
    await browser('click','[data-app="sand"]');
    assert.equal(await evaluate('document.querySelector("#sand-size").value'),'2');
    await browser('click','[data-material=oil]');
    assert.equal(await evaluate("document.querySelector('[data-material=oil]').ariaPressed"),'true');
    await browser('click','[data-material=sand]');
    assert(await evaluate('document.querySelector("[data-app=sand] img").naturalWidth>0'));
    await browser('click','#sand-clear');
    await browser('click','#sand-tilt');
    await browser('keydown','d');
    await browser('click','#sand canvas');
    await browser('wait','--fn',`(() => {
        const c=document.querySelector('#sand canvas');
        return c.getContext('2d').getImageData(c.width*.6,c.height-1,c.width*.4,1).data.some(Boolean);
    })()`);
    await browser('keyup','d');
    await browser('click','#home');
    await browser('set','media','reduced-motion');
    assert(await evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches'));
    await browser('click','[aria-label="Page 2"]');
    await browser('click','[data-app=band]');
    await browser('click','#band-title');
    await browser('click','[data-song="3"]');
    await browser('click','[data-lane="0"]');
    assert.equal(await evaluate('document.querySelector("#band-score").value'),'1');
    assert(await evaluate('Promise.all([...document.querySelectorAll("#band-stage img")].map(i=>i.decode())).then(()=>true)'));
    await browser('click','#band-title');
    await browser('click','[data-song="8"]');
    const eggs=await evaluate(`(async()=>{
        const lyrics=[];
        for(const lane of [3,2,1,0]) {
            for(let tap=0;tap<3;tap++) {
                const pad=document.querySelector('[data-lane="'+lane+'"]');
                const deadline=performance.now()+2500;
                while(!pad.classList.contains('lit')) {
                    if(performance.now()>deadline) return 'No cue for '+lane;
                    await new Promise(requestAnimationFrame);
                }
                if(!tap) lyrics.push(document.querySelector('#band-hint').textContent);
                pad.click();
            }
        }
        return [lyrics,document.querySelector('#band-score').value,document.querySelector('#band').dataset.mode];
    })()`);
    assert.deepEqual(eggs,[['Eggs, eggs, eggs.','Flying through the air, air, air.',
        'Landing in the dirt, dirt, dirt.','Rolling on the ground, ground, ground.'],'12','finished']);
    await browser('click','#band-repeat');
    await browser('click','#band-pause');
    await browser('click','#band-jam');
    await browser('click','#choir button');
    await browser('click','#home');
    assert.equal(await evaluate('document.querySelector("#choir button").ariaPressed'),'false');
    await browser('click','[data-app=rocket]');
    await browser('click','#kit-tray [data-part=tank]');
    await browser('click','#kit-go');
    await browser('wait','--fn','JSON.parse(localStorage.getItem("vogon-rocket-kit-v1")).owned.includes("rocket")');
    await browser('click','#home');
    await browser('click','[data-app=rocket]');
    assert.match(await evaluate('document.querySelector("#rocket canvas").ariaLabel'),/engine, fuel tank, pilot/,'Keep the rocket offline');
    assert(await evaluate('!!document.querySelector("#kit-tray [data-part=rocket]")'),'Keep the caught booster offline');
    await browser('click','#home');
    await browser('click','[aria-label="Page 1"]');
    await browser('click', '#previous-toys');
    await browser('click','[data-app=roll]');
    assert.equal(await evaluate('document.querySelector("#roll-size").value'),'1 µm');
    await browser('click','#roll-go');
    await browser('wait','--fn','Number(document.querySelector("#roll-score").value)>0');
    await browser('click','#roll-go');
    await browser('wait','--fn','Number(document.querySelector("#roll-score").value)>=2');
    await browser('click','#roll-go');
    assert.equal(await evaluate('document.querySelector("#roll-go").ariaLabel'),'Show a prize');
    assert.equal(await evaluate('document.querySelector("#roll-toast").textContent'),'Follow the arrow');
    await browser('click','#home');
    await browser('click','[data-app=roll]');
    assert(Number(await evaluate('document.querySelector("#roll-score").value'))>0);
    await browser('click','#roll-pause');
    await browser('click','#roll-reset');
    await browser('click','#roll-confirm');
    assert.equal(await evaluate('document.querySelector("#roll-score").value'),'0');
    await browser('click','#home');
    await browser('click','[data-app=guide]');
    await browser('wait','--fn','document.querySelector("#guide-listen").ariaPressed==="true"');
    await browser('click','#guide p [data-topic=sun]');
    await browser('wait','--fn','document.querySelector("#guide-listen").ariaPressed==="true" && document.querySelector("#guide-picture img").naturalWidth>0');
    await browser('click','#guide-return');
    await browser('click','#mute');
    assert.equal(await evaluate('document.querySelector("#guide-listen").ariaPressed'),'false','Mute stops the narrator');
    await browser('click','#mute');
    const fact=await evaluate('document.querySelector("#guide p").textContent');
    await browser('click','#guide-picture');
    assert.notEqual(await evaluate('document.querySelector("#guide p").textContent'),fact);
    await browser('wait','--fn','document.querySelector("#guide-listen").ariaPressed==="true"');
    await browser('click','#guide-next');
    assert(await evaluate('!!document.querySelector("#guide-picture svg")'),'Show the next diagram offline');
    await browser('click','#guide-index');
    assert.equal(await evaluate('document.querySelector("#guide-listen").ariaPressed'),'false','Opening the atlas cancels the story');
    const decoded=await evaluate(`(async()=>{
        const decoder=new OfflineAudioContext(1,1,32000);
        const topics=[...document.querySelectorAll('#guide-atlas button')];
        for(const tile of topics) {
            await tile.querySelector('img').decode();
            for(const suffix of ['.mp3','-more.mp3']) {
                const response=await fetch('toys/guide/'+tile.dataset.topic+suffix);
                const buffer=await decoder.decodeAudioData(await response.arrayBuffer());
                if(buffer.duration<2 || !buffer.getChannelData(0).some(n=>Math.abs(n)>.05)) return tile.dataset.topic;
            }
        }
        return topics.length;
    })()`);
    assert.equal(decoded,16,'All Guide pictures and both narrations per topic work offline');
    const library=await evaluate(`(async()=>{
        const {entries}=await import('./guide.js');
        const decoder=new OfflineAudioContext(1,1,24000);
        let count=0,data,file;
        for(const page of entries.filter(p=>p.sheet)) {
            if(file!==page.audio) {
                const image=new Image();
                image.src=page.sheet;
                await image.decode();
                file=page.audio;
                data=await (await fetch(file)).arrayBuffer();
            }
            for(const clip of page.tracks) {
                const buffer=await decoder.decodeAudioData(data.slice(...clip));
                if(buffer.duration<2 || !buffer.getChannelData(0).some(n=>Math.abs(n)>.05)) return page.id;
            }
            count++;
        }
        return count;
    })()`);
    assert.equal(library,208,'Decode the extra illustrations and both stories offline');
    await browser('click','#guide-books');
    await browser('click','#guide-atlas [data-shelf="11"]');
    await browser('click','#guide-atlas [data-topic=stegosaurus]');
    await browser('wait','--fn','document.querySelector("#guide-listen").ariaPressed==="true"');
    await browser('click','#guide-picture');
    await browser('wait','--fn','document.querySelector("#guide-listen").ariaPressed==="true"');
    await browser('click','#guide-return');
    await browser('click','#guide-index');
    await browser('click','#guide-atlas [data-topic=sound]');
    await browser('wait','--fn','document.querySelector("#guide-listen").ariaPressed==="true"');
    await browser('click','#guide-listen');
    assert.equal(await evaluate('document.querySelector("#guide-listen").ariaPressed'),'false','Stop narration');
    await browser('click','#home');
    await evaluate('localStorage.setItem("vogon-wings-route-v1","1");true');
    await browser('click','[data-app=wings]');
    await browser('wait','--fn','document.querySelector("#wings").dataset.mode==="ready"');
    assert.equal(await evaluate('document.querySelector("#wings-wave").value'),'8 / 21','Resume the ice route offline');
    await browser('click','#wings canvas');
    await browser('wait','--fn','Number(document.querySelector("#wings-score").value)>0');
    await browser('click','#home');
    await browser('click', '[data-app="letters"]');
    assert(await evaluate('document.querySelector("#letters img").naturalWidth>0'));
    for (const score of [1,2]) {
        const initial=await evaluate('document.querySelector("#letter-picture").ariaLabel[0]');
        await browser('press', initial);
        await browser('wait','--fn',`document.querySelector("#letter-score").textContent==="${score}/5"`);
        await browser('wait','--fn','!document.querySelector("#comets button").disabled');
    }
    assert.equal(await evaluate('document.querySelectorAll("#letter-field .beam").length'),0,
        'Two hits with reduced motion leave no beams over the next question');
    await browser('click', '#home');
    await browser('set','media','light');
    await browser('click', '[data-app="sums"]');
    assert(await evaluate('document.querySelector("#sums img").naturalWidth>0 && document.querySelectorAll("#sums .rock").length===3'));
    await browser('click', '#zap');
    await browser('wait','--fn','!document.querySelector("#sum-pause").disabled');
    await browser('click', '#home');
    await browser('click', '#previous-toys');
    await browser('click', '[data-app="kart"]');
    await browser('wait', '--fn', '!document.querySelector("#kart canvas").hidden');
    await browser('click', '#home');
    await browser('click', '#next-toys');
    await browser('click', '[data-app="story"]');
    await browser('wait', '--fn', 'document.querySelector("#book").contentDocument?.querySelector("#start")');
    await browser('eval', 'document.querySelector("#book").contentDocument.querySelector("#start").click()');
    await browser('wait', '--fn', `(() => {
        const art = document.querySelector('#book').contentDocument.querySelector('#art');
        return art.src.endsWith('/art/chicago.webp') && art.naturalWidth > 0;
    })()`);
    await browser('click', '#home');
    await browser('click', '#terminal');
    await browser('click', '#skip');
    assert.equal(await evaluate('Number(document.querySelector("#stars").textContent)'), 5);
    await browser('click', '#jump');
    assert.equal(await evaluate('JSON.parse(localStorage.getItem("vogon-drive-v1")).stars'), 6);
    await browser('click', '#shell');
    await browser('wait', '--fn', 'document.querySelector("#pc")?.contentDocument?.querySelector("#running")?.textContent === "SHELL"');
    console.log('Checked installation, captive Wi-Fi, offline desktop, Paint, Space Pilot, Brick City, Tiny Town, Sand Lab, letters, sums, karts, story and DOS.');
} finally {
    server.close();
    await browser('close');
}
