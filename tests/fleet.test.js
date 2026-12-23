// ABOUTME: Check fleet operations, the paper trail, and the embedded terminal.
// ABOUTME: Model checks advance time explicitly. The desktop runs with real timers.

const frame = document.querySelector('iframe');
const results = document.querySelector('#results');
const checks = [];
function check(value, label) {
    if (!value) throw new Error(label);
    checks.push(label);
}

async function run() {
    const doc = frame.contentDocument;
    // The frame loads its own Wasm instance. Its load event can precede compilation.
    await new Promise((resolve,reject)=>{
        const ready = doc.createElement('script');
        ready.type = 'module';
        ready.textContent = "import {machineReady} from './machine.js'; machineReady.then(()=>document.dispatchEvent(new Event('cpu-ready')));";
        ready.onerror = () => reject(Error('Cannot load the frame CPU'));
        doc.addEventListener('cpu-ready',resolve,{once:true});
        doc.head.append(ready);
    });
    const find = selector => doc.querySelector(selector);
    const click = selector => {
        check(find(selector)?.offsetWidth, 'Visible ' + selector);
        find(selector).click();
    };
    // Start the disposable test disk without any overdue flights from a prior run.
    localStorage.removeItem('vogon-fleet-v1');
    const driveKey = 'vogon-drive-v1';
    localStorage.removeItem(driveKey);
    click('#terminal');
    check(find('#boot').offsetHeight, 'Cold start');
    check(find('#boot').innerText.includes('SHIPYARD'),'Boot invites a new pilot to build');
    click('#skip');
    check(find('#console-view canvas')?.offsetWidth, 'Bridge shows a hull scan');
    check(!find('#station input')?.offsetWidth && !find('#dos'), 'The bridge has one DOS shell and no simulated prompt');
    const shell = find('#shell');
    check(shell.innerText.trim()==='SHELL' && shell.title==='Shell (F9)' && find('#report').innerText.includes('F9 SHELL'),
        'Introduce only Shell and its shortcut on the bridge');
    const go = find('#jump');
    check(go?.offsetHeight >= 54 && doc.activeElement === go && go.textContent.includes('WELD'),
        'Boot straight to a big weld key');
    const stars = () => Number(find('#stars').textContent);
    function hasPlume() {
        const canvas = find('canvas[data-plot=hull]');
        const pixels = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        // Both exhaust gradients have bright translucent cores. Hull pixels are opaque.
        let bright = 0;
        for (let i=0;i<pixels.length;i+=4) {
            if (pixels[i+1]>200 && pixels[i+3]>100 && pixels[i+3]<255) bright++;
        }
        return bright>canvas.width*canvas.height*.001;
    }
    check(!hasPlume(),'Cold engines before Auto');
    const yard=()=>JSON.parse(localStorage.getItem(driveKey))?.yard;
    const emptyBay=()=>{
        const canvas=find('canvas[data-plot=hull]');
        const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        // The sky is translucent. Only installed hardware draws opaque pixels.
        for (let i=3;i<pixels.length;i+=4) if (pixels[i]===255) return false;
        return true;
    };
    check(emptyBay(),'Start with no ship before the hull is fitted');
    check(!find('#boost') && find('#shipyard').innerText.includes('HULL'),'Start with the hull before upgrades');
    const options=()=>[...doc.querySelectorAll('#shipyard .choices button')];
    const choice=()=>options().find(b=>b.ariaPressed==='true')?.textContent;
    check(options().length===3 && choice()==='CLASSIC','Offer three hulls with the classic design selected');
    for (const [w,h] of [[1280,900],[390,844],[375,667],[320,568]]) {
        frame.width=w;
        frame.height=h;
        const view=find('#console-view');
        check(view.scrollWidth===view.clientWidth && find('#shipyard output').getBoundingClientRect().bottom<=view.getBoundingClientRect().bottom+1,
            'Fit the weld key and parts list at '+w);
        check(options().every(b=>b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth+1),'Fit the three part keys at '+w);
    }
    frame.width=390;
    frame.height=844;
    click('[data-cmd="CHART"]');
    click('[data-cmd="GO 2"]');
    check(find('#report').textContent.includes('LAUNCH') && !localStorage.getItem('vogon-fleet-v1'),
        'A course cannot fly before launch');
    click('#tapes');
    click('[data-cmd="PLAY"]');
    await new Promise(resolve=>setTimeout(resolve,350));
    check(find('#report').textContent.includes('LAUNCH'),'A tape cannot fly before launch');
    click('#tapes');
    check(!yard(),'Leave a new drive untouched until the first weld');
    options()[1].click();
    check(choice()==='ARMOR' && yard().welds===0,'Choose armor without starting the welder');
    find('#console-view canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    check(yard().welds===1 && !hasPlume(),'Tap the bay to weld without flying');
    click('#home');
    const partial=JSON.parse(localStorage.getItem(driveKey));
    partial.at-=10000;
    localStorage.setItem(driveKey,JSON.stringify(partial));
    click('#terminal');
    click('#skip');
    check(go.textContent.includes('FIT HULL') && choice()==='ARMOR','Resume the chosen hull without fitting it while away');
    check(emptyBay(),'A completed weld leaves the hull off the ship');
    for (const [i,name] of ['HULL','WINGS','COCKPIT','ENGINES'].entries()) {
        for (let n=0;n<12 && go.textContent.includes('WELD');n++) go.click();
        check(go.textContent.includes('FIT '+name),'Fit '+name+' by hand');
        const welds=[3,5,8,12][i];
        if (i===1) {
            check(options().map(b=>b.textContent).join(' ')==='SWEPT DELTA FORWARD','Pick the wing shape');
            options()[1].click();
            check(choice()==='DELTA','Preview delta wings');
        }
        const variant=['ARMOR','FORWARD','BUBBLE','FLARE'][i];
        options()[i===0 || i===2 ? 1 : 2].click();
        check(choice()===variant && yard().welds===welds,'Switch to '+variant+' without losing welds');
        go.click();
        check(yard().fitted===i+1 && yard().welds===0 && !hasPlume(),'Install '+name+' without jumping');
        check(find('#shipyard').innerText.includes(variant),'Keep '+variant+' on the fitted list');
        if (i===0) {
            click('[data-cmd="SCOPE"]');
            check(!emptyBay(),'Show the fitted hull in the scope');
            click('[data-cmd="PART"]');
            check(find('.caption').textContent==='Pressure hull','Inspect the fitted hull');
            click('[data-cmd="PART"]');
            check(find('.caption').textContent==='Orbital tug','Do not inspect unowned wings');
            click('[data-cmd="TEST"]');
            check(find('#report').textContent.includes('FIT ENGINES'),'Wait for engines before a test fire');
            click('[data-cmd="BRIDGE"]');
        }
    }
    check(go.textContent.includes('LAUNCH') && !find('#boost'),'Wait for the first launch');
    go.click();
    const launched=localStorage.getItem(driveKey);
    check(JSON.parse(launched).design.parts.join() === '1,2,1,2','Launch with all four choices');
    check(!yard() && go.textContent.includes('GO') && stars()===0,'Launch into the star game once');
    const gold = () => find('#computer').classList.contains('gold');
    check(!gold() && find('#pass')?.dataset.mode==='cover','The assembled ship starts undercover');
    click('#pass');
    check(!gold() && stars()===0 && find('.warp.bulletin'),'A locked ID points to the next stamp for free');
    check(find('#report').textContent.includes('TAP GO'),'Crew ID points to a playable key');
    check(stars() === 0 && find('#boost').disabled && find('#auto').disabled, 'Start with one playable key');
    const radio=find('#antenna');
    check(radio?.ariaLabel==='Next radio station','Bridge offers a radio button');
    const pictures=new Set();
    for (const call of ['MARVIN','FORD','TRILLIAN']) {
        radio.click();
        check(find('#report').textContent.startsWith(call+' / '),'Receive station '+call);
        pictures.add(find('.warp.bulletin svg path').getAttribute('d'));
    }
    check(pictures.size===3 && stars()===0 && localStorage.getItem(driveKey)===launched,
        'Each station has its own picture without charging a jump or writing a save');
    for (const [w,h] of [[1280,900],[390,844],[375,667],[320,568]]) {
        frame.width=w;
        frame.height=h;
        const view=find('#console-view');
        check(find('#pass').offsetHeight>=44 && find('#pass').scrollWidth<=find('#pass').clientWidth,
            'A big picture key at '+w);
        check(radio.offsetWidth>=44 && radio.getBoundingClientRect().right<=view.getBoundingClientRect().right &&
            radio.offsetTop===find('[data-cmd="SCOPE"]').offsetTop, 'Keep the antenna on the bridge key row at '+w);
        check(find('#programs').scrollWidth===find('#programs').clientWidth,'Keep fleet keys in view at '+w);
        check(find('#auto').getBoundingClientRect().bottom <= view.getBoundingClientRect().bottom + 1 &&
            view.scrollWidth === view.clientWidth, 'Both upgrades fit at '+w);
    }
    frame.height=844;
    frame.width=390;
    const hull=find('#console-view canvas');
    hull.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    check(stars()===1 && find('.warp.gain'),'Activate the ship itself to jump');
    check(find('#report').textContent.startsWith('MARVIN / ') && !find('.warp.bulletin'),
        'The first jump tunes in and clears the previous picture');
    for (let i=0;i<4;i++) go.click();
    check(stars()===5 && !find('#boost').disabled && find('#auto').disabled, 'Five jumps light up Boost');
    click('#pass');
    check(find('#report').textContent.includes('TAP BOOST'),'Crew ID points to the affordable upgrade');
    click('#boost');
    check(stars()===0 && find('#boost').disabled,'Charge the listed price once');
    for (let i=0;i<5;i++) go.click();
    check(stars()===10 && !find('#auto').disabled, 'Boost doubles jump earnings');
    click('#auto');
    await new Promise(resolve=>setTimeout(resolve,750));
    check(hasPlume(),'Auto keeps a plume after the jump burst ends');
    const ink = selector => doc.defaultView.getComputedStyle(find(selector)).color;
    check(ink('#auto svg')!==ink('#auto'),'Keep the running cup lit between upgrades');
    check(find('#pass').dataset.mode==='cover','Two upgrades still need the 42-star stamp');
    click('#home');
    await new Promise(resolve=>setTimeout(resolve,1100));
    click('#terminal');
    click('#skip');
    check(stars()>=1, 'The tea drive earns while the bridge sleeps');
    check(hasPlume(),'Restore Auto exhaust on boot');
    click('[data-cmd="SHIPS"]');
    click('[data-cmd="SHIP 2"]');
    check(find('#jump') && find('#console-view').textContent.includes('CARBON COPY'), 'Fly another ship with the same drive');
    for (let i=0;i<14;i++) find('#jump').click();
    check(find('.souvenir.unlocked') && find('#jump').textContent.includes('+4'), '42 lifetime stars unlock the whale and double power');
    check(parseFloat(doc.defaultView.getComputedStyle(find('.warp.bonus svg')).width) > 60,
        'The unlocked picture pops out of the Guide');
    check(find('#pass').dataset.mode==='board' && find('#report').textContent.includes('ZAPHOD'),
        'A complete ID receives the gold boarding key');
    const fleetDisk = localStorage.getItem('vogon-fleet-v1');
    const score = () => JSON.parse(localStorage.getItem(driveKey));
    const balance = score().stars;
    click('#pass');
    check(gold() && find('.caption').textContent==='Heart of Gold' && find('#pass').dataset.mode==='drink',
        'Board the gold ship with a drink key');
    check(hasPlume(),'Auto follows the gold engines');
    check(find('#masthead').textContent.includes('HEART OF GOLD') && find('#badge').textContent.includes('GOLD') &&
        score().stars>=balance && localStorage.getItem('vogon-fleet-v1')===fleetDisk,
        'Boarding changes the entire console and leaves the registered vessel intact');
    click('#antenna');
    check(find('#report').textContent.startsWith('ZAPHOD / ') && find('.bulletin svg'),'Tune the incoming soda signal again');
    click('#tapes');
    check(find('.flight-deck h2').textContent.includes('Heart of Gold') &&
        find('.orbit canvas').ariaLabel.startsWith('Heart of Gold'),'Tapes identifies the borrowed ship by its real name');
    click('#tapes');
    click('#pass');
    check(score().fizz===3 && find('#jump').textContent.includes('+8') && find('#report').textContent.includes('ZAPHOD'),
        'Gargle Blaster doubles the next three jumps');
    click('#jump');
    click('#home');
    check(gold() && find('#status').textContent.includes('Gold'),'Home keeps the new computer');
    click('#terminal');
    click('#skip');
    check(gold() && score().fizz===2 && find('.caption').textContent==='Heart of Gold','Reboot keeps the ship and bubbles');
    click('#jump');
    click('#jump');
    check(score().fizz===0 && find('#jump').textContent.includes('+4'),'Only three jumps use the soda');
    click('[data-cmd="SCOPE"]');
    check(find('.caption').textContent==='Heart of Gold','Inspect the acquired ship');
    check(!hasPlume() && find('.thrust').textContent==='THRUST 0%','Leave the docked test stand cold');
    const scope = find('canvas[data-plot=hull]');
    const photo = scope.getContext('2d').getImageData(0,0,scope.width,scope.height).data;
    let white = 0;
    for (let p=0;p<photo.length;p+=4) {
        if (photo[p]>185 && photo[p+2]>=photo[p] && photo[p+3]===255) white++;
    }
    check(white>scope.width*scope.height*.03,'The Heart of Gold has a white hull in the ship viewer');
    click('[data-cmd="PART"]');
    check(find('.caption').textContent==='Probability keel','Select the gold ship’s own parts');
    click('[data-cmd="BRIDGE"]');
    click('[data-cmd="SHIPS"]');
    click('#disguise');
    check(!gold() && find('.caption').textContent==='Twin ferry' && find('#pass').dataset.mode==='board',
        'Put the borrowed hull back without losing the key');
    click('[data-cmd="SHIPS"]');
    click('[data-cmd="SHIP 1"]');
    const {readDrive, earn, buy, power} = await import('../drive.js');
    check(readDrive(JSON.stringify({...score(),hull:5}),0).readOnly &&
        readDrive(JSON.stringify({...score(),fizz:4}),0).readOnly,'Protect malformed ship and drink saves');
    const fresh=readDrive(null,0);
    earn(fresh,30000);
    check(fresh.yard.welds===0,'Wait for a pilot before starting the welder');
    fresh.yard.welds=1;
    earn(fresh,31999);
    earn(fresh,31999);
    check(fresh.yard.welds===2 && !fresh.stars,'Idle work adds one weld per whole second');
    earn(fresh,100000);
    check(fresh.yard.welds===3 && !fresh.yard.fitted,'Stop at the cost of one part');
    for (const parts of [[0,0,0],[3,0,0,0],[0,-1,0,0],[0,0,0,1.5]]) {
        check(readDrive(JSON.stringify({...fresh,design:{ship:0,parts}}),0).readOnly,'Protect invalid part choices');
    }
    for (const yard of [{fitted:5,welds:0},{fitted:4,welds:1},{fitted:0,welds:4},null]) {
        check(readDrive(JSON.stringify({...fresh,yard}),0).readOnly,'Protect invalid shipyard saves');
    }
    const drive=readDrive(launched,0);
    check(!buy(drive,'boost') && drive.stars===0,'Refuse unaffordable upgrades');
    Object.assign(drive,{auto:1,at:1000});
    earn(drive,2500);
    earn(drive,2500);
    earn(drive,3000);
    earn(drive,500);
    check(drive.stars===2 && drive.at===3000,'Keep fractional time and never replay a second');
    earn(drive,86403000);
    earn(drive,86403000);
    check(drive.stars===2+8*3600 && drive.total===drive.stars,'Limit a long sleep to eight hours once');
    check(power({...drive,total:41})===1 && power({...drive,total:42})===2, 'First jump bonus starts at exactly 42');
    check(readDrive('{"boost":-1}',0).readOnly && !readDrive(JSON.stringify(drive),0).readOnly, 'Preserve broken saves and load valid ones');
    localStorage.setItem(driveKey,JSON.stringify({stars:10,total:10,at:Date.now(),boost:0,auto:0}));
    click('#jump');
    check(stars()===11,'A jump reads stars earned in another window before saving');
    localStorage.setItem(driveKey,JSON.stringify({stars:10,total:10,at:Date.now()-86400000,boost:0,auto:1}));
    click('[data-cmd="BRIDGE"]');
    check(find('.warp.bonus')?.textContent.includes('32') && find('#jump').textContent.includes('+32'),
        'Show all five power doublings after a long sleep');
    localStorage.setItem(driveKey,JSON.stringify({stars:10900,total:11000,at:Date.now(),boost:7,auto:0}));
    click('[data-cmd="BRIDGE"]');
    check(!find('#boost').disabled && find('#boost .price span').textContent==='7680',
        'Offer the cheaper level eight Boost to an existing pilot with 10900 stars');
    localStorage.setItem(driveKey,JSON.stringify({stars:7679,total:11000,at:Date.now(),boost:7,auto:0}));
    click('[data-cmd="BRIDGE"]');
    check(find('#boost').disabled && find('#boost .price span').textContent!==find('#stars').textContent,
        'Keep 7679 stars distinct from a 7680 star price');
    localStorage.setItem(driveKey,launched);
    click('[data-cmd="BRIDGE"]');
    for (let i=0;i<107;i++) {
        find('#jump').click();
        find('#boost').click();
    }
    const savedDrive=()=>JSON.parse(localStorage.getItem(driveKey));
    check(savedDrive().total>1050 && savedDrive().total<5250,
        '107 jumps with every Boost reach the third picture without racing into billions');
    const rich={stars:2400000000,total:5400000000,at:Date.now(),boost:19,auto:0};
    localStorage.setItem(driveKey,JSON.stringify(rich));
    click('[data-cmd="BRIDGE"]');
    check(find('#stars').textContent==='2.4B' && find('#hops').textContent==='0 / 42' &&
        !find('#boost').disabled && !find('#auto').disabled,'Keep the billion-star bank and give it a new route');
    for(let i=0;i<7;i++) find('#jump').click();
    check(find('#hops').textContent==='7 / 42' && findAllStops()===1 &&
        savedDrive().stars===rich.stars+7*power(rich),'Light a planet on the seventh jump');
    check(/^(MARVIN|FORD|TRILLIAN) \/ /.test(find('#report').textContent) && find('.warp.bonus'),
        'The radio checks in at a planet without hiding its reward');
    radio.click();
    check(find('.warp.bulletin') && !find('.warp.bonus') && !find('.warp.gain') && savedDrive().jumps===7,
        'Tuning on arrival shows one picture and keeps the same stop');
    function findAllStops() { return doc.querySelectorAll('.guide .unlocked').length; }
    click('#boost');
    check(savedDrive().boost===20 && savedDrive().jumps===7 && savedDrive().stars<rich.stars,'Spend stars without losing a stop');
    click('#home');
    click('#terminal');
    click('#skip');
    check(find('#hops').textContent==='7 / 42','Resume the tour when the bridge reopens');
    for(let i=7;i<42;i++) find('#jump').click();
    check(find('#hops').textContent==='42 / 42' && findAllStops()===6 &&
        find('.warp.bonus').textContent.includes('42'),'Celebrate with all six planets lit');
    const firstPlanet=find('.souvenir').title;
    click('#jump');
    check(find('#hops').textContent==='1 / 42' && findAllStops()===0 &&
        find('#improbability h2').textContent.includes('2') && find('.souvenir').title!==firstPlanet,
        'The next jump starts a new tour from another planet');
    const touring={...rich,jumps:41,auto:5,at:Date.now()-86400000};
    localStorage.setItem(driveKey,JSON.stringify(touring));
    click('[data-cmd="BRIDGE"]');
    check(find('#pass').dataset.mode==='board','Credit existing saves with all three stamps');
    check(savedDrive().stars>rich.stars && find('#hops').textContent==='41 / 42','Tea earns stars but leaves the last jump for the pilot');
    const full={...rich,total:999999999999999,stars:999999999999999,boost:30,auto:30,jumps:41};
    localStorage.setItem(driveKey,JSON.stringify(full));
    click('[data-cmd="BRIDGE"]');
    click('#jump');
    check(find('#boost').disabled && find('#auto').disabled && savedDrive().jumps===42 &&
        !find('.warp.gain') && !find('#jump').textContent.includes('+'),'A full bank keeps flying without phantom payouts');
    check(readDrive(JSON.stringify({...rich,jumps:-1}),0).readOnly,'Protect a broken tour counter');
    localStorage.setItem(driveKey,JSON.stringify({stars:123400000000,total:123400000000,at:Date.now(),boost:22,auto:23}));
    click('#jump');
    frame.width=320;
    frame.height=568;
    check(find('#console-view').scrollWidth===find('#console-view').clientWidth &&
        find('#auto').getBoundingClientRect().bottom<=find('#console-view').getBoundingClientRect().bottom+1,
        'Keep long scores and prices on the glass');
    frame.width=390;
    frame.height=844;
    click('[data-cmd="HELP"]');
    check(!/\bDOS(Box)?\b/i.test(find('#station').innerText),'Let players discover DOS after opening Shell');
    click('[data-cmd="DISK"]');
    click('[data-file="README.TXT"]');
    check(!/\bDOS(Box)?\b/i.test(find('#console-view').innerText),'The fleet disk keeps the surprise');
    const enter = text => {
        check(find('#entry')?.offsetWidth,'Instrument input is visible');
        find('#entry').value=text;
        find('#editor').requestSubmit();
    };
    click('#tapes');
    enter('ECHO TEA > FILE.TXT');
    check(find('#report').classList.contains('inverse') && find('.track'), 'Tapes reject DOS commands');
    enter('PLAY | SORT');
    check(find('#report').innerText.includes('SHELL'),'Point tape operators to Shell for redirection');
    enter('TAPE 3 SCAN');
    enter('SAVE TRIP.TAP');
    check(find('#report').textContent.includes('SAVED'),'Save a typed route');
    check(find('.orbit canvas')?.offsetWidth, 'Flight deck shows a planet and rocket');
    frame.width = 320;
    check(find('#masthead').offsetHeight<50 && find('#masthead').scrollWidth===find('#masthead').clientWidth,
        'Keep the tape drive and exit key on one line at 320px');
    frame.width = 390;
    click('[data-cmd="ERASE"]');
    click('[data-cmd="PUNCH 3"]');
    click('[data-cmd="PUNCH SCAN"]');
    check(findAllCards() === 2, 'Punch a route by touch');
    function findAllCards() { return doc.querySelectorAll('[data-card]').length; }
    click('[data-card="0"]');
    check(findAllCards() === 1,'Remove a card');
    click('[data-cmd="PLAY"]');
    click('[data-cmd="STOP"]');
    click('[data-cmd="PASS"]');
    check(doc.querySelectorAll('.stamp').length===6,'Passport has six worlds');
    click('[data-cmd="SIGNAL 1"]');
    check(find('.signal').textContent.includes('Vogsphere') || find('.signal').textContent.includes('purple'), 'Radio plays the selected station');
    check(!find('#entry').offsetWidth,'Passport has no command line');
    click('#tapes');
    click('#tapes');
    click('[data-cmd="MON"]');
    check(find('.monitor canvas')?.offsetWidth, 'Inspect the live CPU display');
    click('[data-cmd="ROM PIXEL"]');
    click('[data-cmd="STEP"]');
    check(find('.registers').textContent.includes('0202'), 'Single step advances the program counter');
    enter('PLAY TRIP.TAP');
    check(find('#report').classList.contains('inverse'),'The monitor rejects tape orders');
    enter('POKE 7777 AB');
    check(find('.ports').textContent.includes('7777  AB'), 'Watch memory at the last edited address');
    click('.monitor [data-cmd="BRIDGE"]');
    const scan = () => find('canvas[data-plot="hull"]');
    click('[data-cmd="SCOPE"]');
    check(scan()?.tabIndex === 0, 'Keyboard operators can turn the model');
    const shot = () => scan().toDataURL();
    const original = shot();
    scan().focus();
    scan().dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft', bubbles:true}));
    check(shot() !== original && find('.instrument').textContent.includes('AZ'), 'Arrow keys rotate the mesh');
    const label = find('.caption').textContent;
    scan().dispatchEvent(new KeyboardEvent('keydown',{key:'Enter', bubbles:true}));
    const selected = find('.caption').textContent;
    check(selected !== label, 'Inspect the selected module');
    click('[data-cmd="PART"]');
    check(find('.caption').textContent !== selected, 'Step through small parts without aiming');
    const solid = shot();
    click('[data-cmd="WIRE"]');
    check(find('[data-cmd="WIRE"]').ariaPressed === 'true' && shot() !== solid, 'Wire mode changes the scan');
    click('[data-cmd="ZOOM"]');
    check(find('[data-cmd="ZOOM"]').ariaPressed === 'true', 'Magnify the selected part');
    click('[data-cmd="SPLIT"]');
    check(find('[data-cmd="SPLIT"]').ariaPressed === 'true', 'Separate the ship into modules');
    click('[data-cmd="FIT"]');
    check(find('[data-cmd="SPLIT"]').ariaPressed === 'false', 'Fit reassembles the ship');
    frame.width = 320;
    check(find('.survey').scrollWidth === find('.survey').clientWidth, 'Scope controls fit small phones');
    frame.width = 390;
    click('[data-cmd="TEST"]');
    check(find('#console-view').textContent.includes('TEST FIRE'), 'Fire the engines on the stand');
    click('[data-cmd="BRIDGE"]');
    click('[data-cmd="DISK"]');
    find('[data-file="TRIP.TAP"]').focus();
    click('[data-file="TRIP.TAP"]');
    check(doc.activeElement!==find('#discard'),'Opening a file never focuses Delete');
    check(find('#console-view').textContent.includes('3 SCAN'), 'Read a saved tape on disk');
    click('[data-cmd="DISK"]');
    enter(find('#entry').placeholder);
    click('[data-cmd="RUN"]');
    check(!find('#console-view').textContent.includes('SYNTAX'),'The BASIC hint runs as printed');
    enter('10 PRINT "PLEASE WAIT"');
    const other = frame.cloneNode();
    await new Promise(resolve => {
        other.onload = resolve;
        document.body.append(other);
    });
    const second = other.contentDocument;
    second.querySelector('#terminal').click();
    second.querySelector('#skip').click();
    second.querySelector('[data-cmd="DISK"]').click();
    second.querySelector('#entry').value = '10 PRINT "LOST"';
    const updated = new Promise(resolve=>frame.contentWindow.addEventListener('storage',resolve,{once:true}));
    second.querySelector('#editor').requestSubmit();
    await updated;
    check(find('#console-view').textContent.includes('10 PRINT "LOST"'),'The BASIC listing follows edits in another terminal');
    const disk = () => JSON.parse(localStorage.getItem('vogon-fleet-v1'));
    click('[data-cmd="HELP"]');
    check(disk().program[10] === 'PRINT "LOST"', 'Help leaves the other terminal’s program intact');
    click('[data-cmd="DISK"]');
    enter('20 PRINT "FOUND"');
    check(disk().program[10] === 'PRINT "LOST"' && disk().program[20] === 'PRINT "FOUND"', 'Edits use the latest disk');
    other.remove();
    click('[data-cmd="RUN"]');
    check(find('#console-view').textContent.includes('LOST\nFOUND'),'Run edited BASIC from the disk');
    enter('SHIP 2');
    check(find('#report').classList.contains('inverse'),'BASIC rejects fleet orders');
    enter('NOPE <b>tea</b>');
    check(!find('#console-view b') && find('#report').classList.contains('inverse'), 'Unknown input is inert');
    click('#fleet [data-cmd="CRANE"]');
    frame.width = 320;
    check(find('#screen').scrollWidth === find('#screen').clientWidth, 'Crane and Exit fit at 320px');
    frame.width = 390;
    click('#fleet [data-cmd="LEFT"]');
    click('#fleet [data-cmd="DROP"]');
    check(disk().bays[disk().crane] > 0 || disk().mail[0].from === 'CARGO', 'Crane loads cargo');
    click('[data-cmd="HELP"]');
    if (disk().color!=='amber') click('[data-cmd="COLOR AMBER"]');
    check(find('#fleet').dataset.color === 'amber', 'Amber monitor');
    click('[data-cmd="CHART"]');
    click('#fleet [data-cmd="GO 2"]');
    check(find('#report').textContent, 'Course request returns a receipt');
    click('[data-cmd="VERSE"]');
    click('[data-cmd="COMPOSE"]');
    check(find('#console-view').textContent.includes('STANZA'), 'Verse is on screen');
    click('[data-cmd="DISK"]');
    check(find('#console-view').textContent.includes('VERSE.TXT'), 'Verse is on disk');
    click('[data-file="VERSE.TXT"]');
    check(find('#console-view').textContent.includes('STANZA'), 'Read verse from the disk');
    click('[data-cmd="HELP"]');
    click('[data-cmd="REBOOT"]');
    click('#home');
    check(find('#desktop').offsetWidth && !find('#fleet').offsetWidth, 'Home cancels boot');
    click('#terminal');
    click('#skip');
    check(find('#fleet').dataset.color === 'amber', 'Disk restores settings');
    click('#home');
    localStorage.setItem(driveKey,'bad disk');
    click('#terminal');
    click('#skip');
    click('#jump');
    check(stars()===1 && localStorage.getItem(driveKey)==='bad disk' && find('#console-view').innerText.includes('RAM'),
        'Keep playing without overwriting an unreadable drive');
    click('#jump');
    check(stars()===2 && localStorage.getItem(driveKey)==='bad disk','Keep RAM progress on the same bad drive');
    localStorage.setItem(driveKey,JSON.stringify({...rich,auto:1,hull:1}));
    click('[data-cmd="BRIDGE"]');
    check(gold() && find('#pass').dataset.mode==='drink','Mount a repaired disk in the same session');
    check(doc.querySelectorAll('.caption').length===1,'Attach the repaired ship once');
    click('[data-cmd="EXIT"]');
    check(find('#desktop').offsetWidth, 'Exit returns to the toys');

    const { createFleet, execute, advance, runBasic, readDisk } = await import('../fleet.js');
    const { createDevices } = await import('../devices.js');
    await (await import('../machine.js')).machineReady;
    const flight = createFleet();
    const operations = createDevices();
    const issue = (text,now=0) => operations.operate(flight,text,now);
    const reader = operations.deck;
    const cpu = operations.cpu;
    check(cpu && !issue('ASM LDI 41; OUT 01; HLT').error, 'Assemble hex instructions for the Wasm CPU');
    check(issue('ASM LDI 1FF').error && cpu.peek(513)===65,'Reject invalid assembly without losing the program');
    issue('STEP');
    check(cpu.register(1)===65 && cpu.register(0)===514,'Wasm loads the accumulator');
    issue('STEP');
    check(cpu.text==='A','Port 1 prints to the monitor');
    issue('POKE FFFF FF');
    issue('POKE 0000 A5');
    check(issue('PEEK FFFF').text.startsWith('FFFF  FF A5'), 'Memory reads wrap at the last byte');
    check(cpu.peek(65535)===255 && issue('POKE 10000 01').error,'Inspect the last byte without wrapping invalid input');
    issue('ROM PIXEL');
    check(cpu.peek(0x1000)!==0, 'The computer carries the rocket animation in ROM');
    issue('EXEC');
    cpu.tick();
    check(cpu.peek(0x8000)===cpu.peek(0x1000) && cpu.port.startsWith('04'),'The pixel demo writes video memory and yields');
    const firstFrame=Array.from({length:256},(_,i)=>cpu.peek(0x8000+i));
    cpu.tick();
    check(firstFrame.some((value,i)=>value!==cpu.peek(0x8000+i)),'The pixel demo advances to a different frame');
    issue('HALT');
    issue('ASM LDI 09; OUT 03; HLT');
    issue('STEP');
    check(issue('STEP | SORT').error && flight.stanza===0, 'A malformed pipe cannot issue a device order');
    issue('STEP');
    check(flight.stanza===1,'An assembled program can send a poem through port 03');
    const step = t => {
        advance(flight,t);
        return reader.step(flight,t);
    };
    check(issue('TAPE 3 SCAN BUILD 5 SCAN').text.includes('5'), 'Compile a flight tape');
    check(issue('TAPE 9 SCAN').error && reader.code.length===5, 'Invalid replacement leaves the tape intact');
    issue('SAVE TOUR.TAP');
    issue('ERASE');
    issue('LOAD TOUR.TAP');
    check(reader.code.join(' ')==='3 SCAN BUILD 5 SCAN','Store flight tapes on the RAM disk');
    issue('PLAY');
    step(10);
    check(flight.ships[0].task?.to===2 && issue('ERASE').error,'Run the first flight and protect the reader');
    check(cpu.register(0)===0x404 && issue('POKE 0400 FF').error,'A tape uses CPU instructions and locks editing');
    issue('HOLD',100);
    step(10000);
    check(!flight.stamps && !flight.ships[0].task,'Hold lets a flight land without starting the next card');
    execute(flight,'SHIP 2',10001);
    issue('RESUME',10010);
    step(10100);
    check(readDisk(JSON.stringify(flight)).stamps===4 && flight.active===1,'Survey the original ship’s sector and retain its stamp');
    step(13000);
    check(flight.ships[0].task?.kind==='BUILD' && flight.jobs[2].stamped,'Reader files a permit before building');
    issue('STOP',14000);
    step(30000);
    check(!reader.running && flight.jobs[2].count===1 && !flight.ships[0].task,'Stop cancels queued orders and finishes existing work');
    issue('TAPE 6 SCAN');
    issue('SAVE TEST.TAP');
    issue('ERASE');
    issue('PLAY TEST.TAP',31000);
    step(31010);
    step(39500);
    step(43500);
    check(!reader.running && flight.stamps===36,'Play a handwritten file through the last card');
    check(issue('TAPE 1 2 3 4 5 6 1 2 3 4 5 6 1').error,'Bound tape length');
    check(issue('TAPE 3 EXIT').error && issue('PLAY WATCH.LOG').error,'Reject unsupported orders and non-tapes');
    check(issue('SAVE ../BAD.TAP').error && issue('SAVE WATCH.LOG').error, 'Keep saves on the tape disk');
    check(issue('ECHO TEST > TEST.TAP').error && operations.ram.get('TEST.TAP')==='6 SCAN','No file redirection outside DOS');
    check(issue('GO 3').error && !flight.ships[1].task, 'Instruments cannot dispatch arbitrary fleet orders');
    const state = createFleet();
    const cmd = line => execute(state, line, 1000);
    check(cmd('scope').page === 'SCOPE' && !state.ships[0].task, 'Open inspection without dispatch');
    const { models, heart, telemetry } = await import('../rockets.js');
    const { projector } = await import('../projection.js');
    const lens = projector();
    const plate = document.createElement('canvas');
    plate.width=360;
    plate.height=200;
    const ctx = plate.getContext('2d');
    for (const model of models) {
        const camera={yaw:.6,pitch:.48,split:0,zoom:1,selected:-1};
        const steps=[];
        for (let fitted=0;fitted<=4;fitted++) {
            const build=model.customize([],fitted);
            if (model.name==='Ring surveyor') {
                check(build.modules.some(m=>m.label==='Signal probe')===(fitted>=3),
                    'Fit the signal probe with the cockpit that supports it');
            }
            lens.render(ctx,build,camera,false,0,0);
            steps.push(plate.toDataURL());
            check(!!build.modules.length===(fitted>0) && !!build.engines.length===(fitted===4),
                model.name+' only has fitted hardware at step '+fitted);
        }
        check(new Set(steps).size===5,model.name+' adds visible hardware at each Fit');
        const complete=plate.toDataURL();
        lens.render(ctx,model,camera,false,0,0);
        check(complete===plate.toDataURL(),model.name+' launches with the exact assembled hull');
        for (let stage=0;stage<4;stage++) {
            const variants=new Set([complete]);
            for (const option of [1,2]) {
                const parts=[0,0,0,0];
                parts[stage]=option;
                lens.render(ctx,model.customize(parts,stage),camera,false,0,0);
                check(plate.toDataURL()===steps[stage],model.name+' hides choice '+option+' before Fit at step '+stage);
                lens.render(ctx,model.customize(parts,stage+1),camera,false,0,0);
                check(plate.toDataURL()!==steps[stage+1],model.name+' shows choice '+option+' after Fit at step '+stage);
                const custom=model.customize(parts);
                lens.render(ctx,custom,camera,false,0,0);
                variants.add(plate.toDataURL());
                check(custom.points.every(([x,y,z])=>[x,y,z].every(Number.isFinite)),model.name+' has a valid custom mesh');
            }
            check(variants.size===3,model.name+' has three visible designs for stage '+stage);
        }
    }
    function goldPixels(split,yaw) {
        lens.render(ctx,heart,{yaw,pitch:.3,split,zoom:1,selected:-1},true,0,0);
        const rgba = ctx.getImageData(0,0,plate.width,plate.height).data;
        let gold = 0;
        for (let p=0;p<rgba.length;p+=4) {
            if (rgba[p]>175 && rgba[p+1]>100 && rgba[p+2]<120) gold++;
        }
        return gold;
    }
    for (const yaw of [0,.6,Math.PI/2,Math.PI]) {
        check(!goldPixels(0,yaw) && goldPixels(1,yaw)>20,'Split reveals the hidden gold box at '+yaw);
    }
    const height = x => Math.max(...heart.points.filter(p=>Math.abs(p[0]-x)<1).map(p=>p[1]));
    check(height(-3)>height(3)+1 && Math.max(...heart.points.map(p=>Math.abs(p[2])))<2,
        'The shoe has a raised heel, a low toe and a narrow body');
    check(models.length === state.ships.length && new Set(models.map(m => m.faces.length)).size === 4,
        'Each registered ship has a distinct mesh');
    for (const model of [...models,heart]) {
        check(model.points.every(p => p.slice(0,3).every(Number.isFinite)) && model.engines.length,
            model.name + ' has finite geometry and engine mounts');
        for (const [x,,,,part] of model.engines) {
            const hardware = model.points.filter(p => p[3] === part);
            check(hardware.length && hardware.every(p => p[0] <= x + 1.01), model.name + ' keeps hull details off its engine');
        }
    }
    cmd('RIGHT');
    const bay = state.crane;
    cmd('DROP');
    check(readDisk(JSON.stringify(state)).bays[bay] === 1, 'Loaded crates persist');
    cmd('LEFT');
    cmd('DROP');
    cmd('RIGHT');
    for (let i = 0; i < 3; i++) cmd('DROP');
    check(state.bays[bay] === 0 && state.bays[bay-1] === 1 && state.mail[0].from === 'CARGO', 'Only the full load ships');
    for (let i = 0; i < 4; i++) cmd('LEFT');
    check(state.crane === 4, 'Crane wraps at the rail end');
    cmd('42 PRINT "TEST"');
    check(state.program[42] === 'PRINT "TEST"', 'BASIC accepts line 42');
    cmd('42');
    check(!state.program[42] && cmd('42').text.includes('ANSWER'), 'Delete line 42 before giving the answer');
    check(cmd('GO 99').error && !state.ships[0].task, 'Reject invalid sectors');
    check(cmd('BUILD').error, 'Paperwork comes first');
    cmd('STAMP');
    cmd('BUILD');
    check(state.ships[0].task?.kind === 'BUILD', 'Stamped job starts');
    check(cmd('go 3').error, 'A busy ship cannot depart');
    cmd('ship 2');
    check(state.active === 1, 'Switch ships');
    check(cmd('GO 3').page === 'SCOPE', 'Departure opens the flight camera');
    check(cmd('TEST').error, 'No engine tests while underway');
    const journey = state.ships[1].task;
    const mid = telemetry(journey, (journey.start + journey.end)/2);
    check(mid.progress === .5 && mid.power > 0, 'Flight instruments follow the ship clock');
    check(mid.phase === 'CRUISE' && telemetry(journey,journey.end-300).phase === 'DOCKING', 'Flight phases follow arrival time');
    check(telemetry(journey, journey.end).power === 0, 'Cut power on arrival');
    const restored = readDisk(JSON.stringify(state));
    check(restored.ships[1].task?.to === 2, 'Resume a journey from disk');
    advance(restored, 61000);
    check(restored.ships[1].at === 2 && !restored.ships[1].task, 'Arrive at destination');
    check(restored.jobs[0].count === 1 && !restored.jobs[0].stamped, 'Consume a permit once');
    const mail = restored.mail.length;
    advance(restored, 62000);
    check(mail > state.mail.length && restored.mail.length === mail, 'Post completion mail once');
    check(readDisk('{').ships.length === state.ships.length, 'Unreadable disk recovers');
    check(readDisk('').readOnly && readDisk('{').readOnly, 'Protect a blank or damaged disk');
    check(cmd('SEND').error, 'Require a poem before sending');
    cmd('COMPOSE');
    cmd('SEND');
    check(cmd('READ 1').text.includes('stanza 1') && state.mail[0].read, 'Council replies to the poet');
    check(readDisk('{"ships":[null]}').ships.length === state.ships.length, 'Reject invalid disk structure');
    check(runBasic({'10':'PRINT "TEA"', '20':'END'}).join('') === 'TEA', 'BASIC prints a line');
    check(runBasic({'10':'GOTO 10'}).join('').includes('LIMIT'), 'BASIC bounds an infinite loop');
    check(runBasic({'10':'ALERT(1)'}).join('').includes('SYNTAX'), 'BASIC rejects JavaScript');
}

window.addEventListener('load', async () => {
    try {
        await run();
        results.textContent = checks.length + ' passed\n' + checks.join('\n');
    } catch (error) {
        results.textContent = 'FAIL ' + error.message + '\n' + error.stack;
    }
});
