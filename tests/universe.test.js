// ABOUTME: Check navigation, play, interrupted actions and sound on the real computer.
// ABOUTME: All interactions use production controls and browser events.

const frame = document.querySelector('iframe');
const results = document.querySelector('#results');
const checks = [];
function check(value, label) {
    if (!value) throw new Error(label);
    checks.push(label);
}

async function run() {
    const doc = frame.contentDocument;
    const get = selector => doc.querySelector(selector);
    const all = selector => [...doc.querySelectorAll(selector)];
    function tap(selector) {
        const button = get(selector);
        if (!button?.offsetWidth) throw new Error('Control not visible: ' + selector);
        button.click();
    }
    function open(app) {
        const selector = '[data-app="' + app + '"]';
        if (!get(selector).offsetWidth) {
            const page = all('.toy-page').indexOf(get(selector).parentElement) + 1;
            tap('#toy-pages button[aria-label="Page '+page+'"]');
        }
        tap(selector);
    }
    const home = () => tap('#home');
    check(all('[data-app]').length === 16, 'Desktop offers sixteen toys');
    const visible = () => all('[data-app]').filter(el => el.offsetWidth);
    const first = visible();
    check(first.length === 6 && first.includes(get('[data-app=town]')), 'Six toys including Tiny Town on the first page');
    tap('#next-toys');
    check(visible().length === 4 && visible().every(el => !first.includes(el)), 'Four toys on the second page');
    get('[data-app=kart]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
    check(visible().length === 6 && doc.activeElement===get('[data-app=wings]'), 'Keep focus in slot four on page three');
    tap('#previous-toys');
    tap('#previous-toys');
    check(visible()[0] === first[0], 'Previous returns to the first page');
    tap('#toy-pages button[aria-label="Page 2"]');
    open('band');
    home();
    check(get('[data-app=band]').offsetWidth && doc.activeElement === get('[data-app=band]'), 'Home returns to the chosen toy');
    get('[data-app=band]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));
    check(visible().includes(doc.activeElement) && first.includes(doc.activeElement), 'Keyboard paging keeps focus on a visible toy');
    tap('#mute');
    check(get('#volume').value === '0', 'Mute turns the knob down');
    open('tower');
    const height = () => get('#tower-height').value;
    check(height() === '0 / 30', 'Start on the ground');
    tap('#tower [data-room=garden]');
    tap('#tower-site');
    check(height() === '1 / 30', 'Add the garden');
    tap('#tower-drop');
    check(height() === '2 / 30', 'Fast taps count during a drop');
    const site = get('#tower-site');
    home();
    check(!site.isConnected, 'Home releases the crane');
    open('tower');
    check(height() === '2 / 30', 'Keep both gardens when leaving mid-drop');
    tap('#tower-view');
    tap('#tower-down');
    tap('#tower-site');
    check(height()==='1 / 2' && get('#tower-tools').hidden,'Visit a garden without placing a brick');
    tap('#tower-build');
    check(height()==='2 / 30','Return to the same roof');
    home();
    await sandLab(doc);
    open('paint');
    const paper=get('#paint canvas');
    const pixel=()=>paper.getContext('2d').getImageData(10,10,1,1).data.join();
    const blank=pixel();
    tap('#paint [data-color]');
    tap('[data-tool=fill]');
    const bounds=paper.getBoundingClientRect();
    paper.dispatchEvent(new PointerEvent('pointerdown',{isPrimary:true,clientX:bounds.left+10,clientY:bounds.top+10}));
    const ink=pixel();
    check(ink!==blank,'Fill the sheet');
    tap('[data-tool=clear]');
    check(pixel()===blank,'Clear the painting');
    tap('[data-tool=undo]');
    tap('#close');
    open('paint');
    check(pixel()===ink,'Undo Clear and keep the picture through Home');
    home();
    const {craft,advanceFlight,stations}=await import('../pilot.js');
    const flight=craft();
    flight.flying=true;
    advanceFlight(flight,.1,1,1);
    check(flight.x>0 && flight.y>0 && flight.z>0,'Steer the ship in three dimensions');
    for (const station of stations) {
        flight.target=station;
        flight.docked=null;
        flight.flying=true;
        for(let i=0;i<1200 && !flight.docked;i++) advanceFlight(flight,1/60,0,0);
        check(flight.docked===station && !flight.speed,'Brake and dock at '+station.name);
    }
    open('pilot');
    tap('#star-map');
    check(all('#places button').length===18,'Find all 18 places on the flight map');
    const pictures=all('#places canvas');
    for(let i=0;i<100 && pictures.some(c=>c.width<400);i++) await new Promise(r=>setTimeout(r,50));
    check(pictures.length===15 && pictures.every(c=>{
        const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        const colors=new Set(new Uint32Array(pixels.buffer));
        return c.width>=400 && colors.size>2000 && pixels[3]<30;
    }),'Render detailed cutouts for all planets, probes and space stops');
    tap('#places [aria-label="Dock at Moon"]');
    check(get('#places').hidden && get('#pilot output').textContent==='Moon','Pick the Moon and return to flight');
    tap('#star-map');
    tap('#star-map');
    check(get('#places').hidden && get('#pilot output').textContent==='Moon','Close the map without changing course');
    tap('#destinations button');
    check(get('#pilot-go').ariaPressed==='true','Tap a friend to start flying');
    tap('#pilot-go');
    check(get('#pilot-go').ariaPressed==='false','Stop guided flight');
    home();
    tap('#toy-pages button[aria-label="Page 3"]');
    open('wings');
    const wings=get('#wings');
    for(let i=0;i<100 && wings.dataset.mode!=='ready';i++) await new Promise(r=>setTimeout(r,50));
    check(wings.dataset.mode==='ready','Load the plane and drone art');
    check(get('#wings-wave').value==='1 / 21' && get('[data-route=fire]').disabled,'Begin on the island route');
    tap('#wings canvas');
    check(get('#wings-routes').hidden,'Leave the sky clear for steering');
    tap('#wings-pause');
    check(wings.dataset.mode==='paused','Pause Star Wings');
    home();
    check(!wings.children.length,'Release Star Wings through Home');
    open('guide');
    const session=doc.defaultView.navigator.audioSession;
    if(session) {
        const previous=session.type;
        if(!Number(get('#volume').value)) tap('#mute');
        tap('#guide-listen');
        check(session.type==='playback','Route Guide speech to media playback on Safari');
        tap('#mute');
        check(session.type===previous,'Mute restores the previous audio session');
    }
    const page=()=>get('#guide h3').textContent;
    const firstPage=page(), firstFact=get('#guide p').textContent;
    tap('#guide-picture');
    check(get('#guide p').textContent!==firstFact,'A picture tap explains one more thing');
    tap('#guide-links [data-topic=moon]');
    check(page()==='The Moon','Open a related picture');
    tap('#guide-return');
    check(page()===firstPage && get('#guide-picture').ariaPressed==='true','Return to the exact diagram');
    tap('#guide-index');
    check(all('#guide-atlas .visited').length===2,'The index shows both visited topics');
    tap('#guide-index');
    get('#guide-picture').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
    check(page()!==firstPage && get('#guide-picture').ariaPressed==='false','Turn to a fresh diagram');
    tap('#guide-back');
    check(page()===firstPage && get('#guide p').textContent===firstFact,'Read the first explanation again');
    tap('#guide-index');
    tap('#guide-back');
    tap('#guide-atlas [data-topic=radio]');
    check(page()==='Radio' && !get('#guide p [data-topic=waves]'),'Radio waves stay separate from ocean waves');
    tap('#guide-index');
    tap('#guide-back');
    tap('#guide-atlas [data-topic=springs]');
    tap('#guide-picture');
    check(page()==='Springs' && !get('#guide p [data-topic=wind]'),'Wind up toys stay separate from weather');
    tap('#guide-index');
    tap('#guide-books');
    tap('#guide-atlas [data-shelf="7"]');
    tap('#guide-atlas [data-topic=sanddunes]');
    check(get('#guide p [data-topic=wind]'),'Wind still links from sand dunes');
    home();
    check(!get('#guide').children.length,'Release the Guide through Home');
    open('roll');
    check(get('#roll-size').value==='1 µm','Begin smaller than a dust speck');
    tap('#roll-pause');
    check(get('#roll').dataset.mode==='paused','Stop the rolling world');
    tap('#roll-reset');
    tap('#roll-cancel');
    tap('#roll-resume');
    check(get('#roll').dataset.mode==='rolling','Return without starting over');
    home();
    check(!get('#roll canvas'),'Release Cosmic Roll on Home');
    await checkRollFace();
    await letterPatrol(doc);
    await starSums(doc);
    open('kart');
    home();
    await new Promise(resolve=>setTimeout(resolve,100));
    check(get('#kart canvas').hidden && !get('#count').textContent,'Home cancels loading before the countdown');
    open('kart');
    const track=get('#kart canvas');
    const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
    async function grid() {
        for (let i=0;i<100 && track.hidden;i++) await wait(50);
        check(!track.hidden && get('#count').textContent==='3','Start only with the drivers on the track');
    }
    function realDriver() {
        // The green placeholder has no gold number plate on its back.
        const {width:w,height:h}=track;
        const size=Math.min(.33*h,.41*w);
        const plate=track.getContext('2d').getImageData(w/2-size*.09,h*.84-size*.24,size*.18,size*.1);
        const pixels=plate.data;
        for(let i=0;i<pixels.length;i+=4) {
            if(pixels[i]>210 && pixels[i+1]>125 && pixels[i+2]<85) return true;
        }
        return false;
    }
    check(track.hidden || realDriver(),'Never show placeholder blobs on the starting grid');
    await grid();
    check(realDriver(),'The first frame shows the red kart with its gold plate');
    const key = (event,key) => doc.dispatchEvent(new KeyboardEvent(event,{key,bubbles:true}));
    for (const [w,h] of [[1280,900],[320,568],[390,844]]) {
        frame.width=w;
        frame.height=h;
        const bounds=get('#kart').getBoundingClientRect();
        const pads=all('#kart [data-steer]');
        check(pads.length===2 && pads.every(p=>{
            const rect=p.getBoundingClientRect();
            return rect.width>=44 && rect.height>=44 && rect.bottom<=bounds.bottom && rect.left>=bounds.left && rect.right<=bounds.right;
        }),'Both steering keys fit at '+w);
        const controls=all('#home,#surprise,#radio,#mute,#knob,#power').map(key=>key.getBoundingClientRect());
        check(controls.length===6 && controls.every((rect,i)=>rect.width>=44 && rect.left>=0 &&
            rect.right<=w && (!i || controls[i-1].right<=rect.left)),'Radio and physical keys fit at '+w);
    }
    check(track.width>0 && get('#place').textContent==='4th' && get('#lap').textContent==='1/2','Join the starting grid');
    key('keydown','ArrowRight');
    check(get('[data-steer="1"]').ariaPressed==='true','Keyboard lights the matching steering key');
    key('keyup','ArrowRight');
    check(!get('#kart [aria-pressed=true]'),'Release the wheel');
    await wait(2600);
    const trackRect=track.getBoundingClientRect();
    track.dispatchEvent(new MouseEvent('click',{clientX:trackRect.right-10,clientY:trackRect.top+80}));
    check(get('[data-steer="1"]').ariaPressed==='true','A quick click on the track turns the kart');
    await wait(350);
    check(!get('#kart [aria-pressed=true]'),'A quick click lets go of the wheel');
    const picture = () => track.toDataURL();
    const start = picture();
    tap('[data-steer="-1"]');
    await wait(180);
    check(picture()!==start && get('#again').hidden,'Start driving without a gas key');
    key('keydown','ArrowLeft');
    home();
    const stopped = picture();
    await wait(110);
    key('keydown','ArrowRight');
    check(!get('#kart [aria-pressed=true]') && picture()===stopped,'Home releases inputs and stops drawing');
    open('kart');
    await grid();
    check(get('#lap').textContent==='1/2' && get('#count').textContent==='3','Reopen at the starting lights');
    tap('#close');
    open('rocket');
    const pad=()=>get('#rocket canvas').ariaLabel;
    const kitKey=key=>get('#rocket canvas').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
    check(pad().includes('engine, pilot. Room for 1 more') && all('#kit-tray button').length===3,'Start with a small rocket and three parts');
    tap('#kit-tray [data-part=tank]');
    check(pad().includes('engine, fuel tank, pilot. Room for 0 more'),'Fit a tank above the engine');
    tap('#kit-tray [data-part=engine]');
    check(pad().includes('bottom: engine, fuel tank, pilot.'),'Keep the rocket inside the crane');
    kitKey('ArrowUp'); kitKey('ArrowUp'); kitKey('Enter');
    const fitted=()=>JSON.parse(frame.contentWindow.localStorage.getItem('vogon-rocket-kit-v1'));
    check(fitted().stack[1].art===1,'Change the picked part from the keyboard');
    tap('#kit-go');
    check(!get('#kit-tray').offsetWidth && get('#rocket canvas').offsetWidth,'Clear the pad for flight');
    for(let i=0;i<300 && !fitted().owned.length;i++) await new Promise(r=>setTimeout(r,50));
    check(fitted().owned[0]==='rocket','Catch the first bubble on the way up');
    home();
    check(!get('#rocket canvas') && fitted().best>=45,'Home ends the flight and keeps the height');
    open('rocket');
    check(pad().includes('engine, fuel tank, pilot') && get('#kit-tray [data-part=rocket]')?.offsetWidth,'Keep the rocket and the caught booster');
    tap('#kit-tray [data-part=rocket]');
    check(pad().includes('engine with booster'),'Strap on a pair of boosters');
    kitKey('ArrowUp'); kitKey('Delete');
    check(pad().includes('bottom: engine, fuel tank'),'Take the boosters off before the engine');
    kitKey('ArrowUp'); kitKey('Delete');
    tap('#kit-go');
    check(get('#kit-tray').offsetWidth,'Stay on the pad without an engine');
    tap('#close');
    open('blocks');
    check(get('#city-view')?.offsetWidth,'Open the 3D brick world');
    const {district,driveCar}=await import('../bricks.js');
    const town=district(42,0,0);
    check(town.some(p=>p.kind==='house') && town.some(p=>p.kind==='tree'),'Find houses and trees in town');
    check(JSON.stringify(town)===JSON.stringify(district(42,0,0)) &&
        JSON.stringify(town)!==JSON.stringify(district(42,1,0)),'Revisit the same town and explore different towns');
    const car={x:0,z:0,angle:0,speed:0,stars:0,boost:0};
    const street=Array.from({length:7},(_,i)=>district(42,0,i)).flat();
    let boosted=false;
    for (let i=0;i<600;i++) {
        driveCar(car,1/60,0,true,street);
        if (car.boost>0 && car.speed>13) boosted=true;
    }
    check(car.z>120 && car.x===0,'The road leads through more than one district');
    check(car.stars===street.filter(p=>p.kind==='star' && p.taken).length && car.stars>1 && boosted,
        'Count each road star once and ride over a speed pad');
    driveCar(car,.04,-1,true,town);
    check(car.x<0,'Steer left off the road');
    for (let i=0;i<60;i++) driveCar(car,1/60,0,false,town);
    check(car.speed===0,'Braking brings the car to rest');
    const view=get('#city-view');
    check(view.offsetWidth && get('#drive-go').ariaPressed==='false','Start parked in the brick world');
    tap('#drive-go');
    check(get('#drive-go').ariaPressed==='true','Drive with a tap');
    tap('#build-mode');
    check(get('#drive-go').ariaPressed==='false','Park to build');
    const cell = get('#board button');
    tap('#board button');
    check(cell.ariaPressed === 'true', 'Place a brick');
    tap('#undo');
    check(cell.ariaPressed === 'false', 'Undo the brick');
    tap('#board button');
    tap('#drive-mode');
    check(view.offsetWidth && get('#drive-go').ariaPressed==='false','Return to the street parked');
    home();
    open('blocks');
    tap('#build-mode');
    check(cell.ariaPressed === 'true', 'Construction survives app switching');
    home();
    check(frame.contentWindow.localStorage.getItem('vogon-town-v1')===null,'Use a fresh test origin for Tiny Town');
    open('town');
    const build=tool=>tap('[data-town-tool="'+tool+'"]');
    const lots=all('#town-grid button');
    check(lots.length===80,'Open Tiny Town with space to build');
    check(get('#town .town-train') && get('#town .town-car'),'Show a starter railway and street');
    const count=()=>Number(get('#town-population')?.textContent);
    check(count()===4,'Two families enjoy the starter park');
    const firstWalker=get('.town-walker');
    const firstRail=lots[10].firstChild;
    build('pond');
    check(firstWalker.isConnected && firstRail.isConnected,'Changing tools keeps journeys and streets in place');
    lots[49].click();
    check(lots[49].dataset.tile==='road bridge' && get('.town-car'),'Build a working bridge under a car');
    check(firstWalker.isConnected,'A bridge across town does not send a walker home');
    build('undo');
    check(lots[49].dataset.tile==='road','Undo restores the bank');
    build('redo');
    check(lots[49].dataset.tile==='road bridge','Redo restores the bridge');
    build('undo');
    build('road');
    lots[49].click();
    check(!get('[data-town-tool=redo]').disabled,'A no-op preserves Redo');
    const status=get('#town-status').getBoundingClientRect();
    check(all('#town-status svg').every(icon=>{
        const rect=icon.getBoundingClientRect();
        return rect.top>=status.top && rect.bottom<=status.bottom;
    }),'Keep the wish picture inside its bar');
    tap('#town-wish');
    check(get('[data-town-tool=bakery]').ariaPressed==='true','Ask for a bakery with a picture');
    check(lots[2].classList.contains('site') && !lots[79].classList.contains('site'),'Light up open lots along the railway');
    lots[2].click();
    check(count()===6 && lots[18].dataset.people==='3','Both homes grow when the train reaches the bakery');
    check(get('[data-town-tool=redo]').disabled,'Building after Undo starts a new path');
    check(!get('#town-grid .site'),'Put the gold plus signs away after building');
    check(get('.town-walker'),'Show neighbours making trips');
    build('school');
    lots[3].click();
    build('pond');
    lots[4].click();
    check(count()===10 && get('#town-wish').dataset.wish==='house','Happy homes invite a new family');
    tap('#town-sky');
    check(get('#town').classList.contains('night') && get('#town-sky').ariaPressed==='true','Turn the street lights on');
    tap('#town-sky');
    check(!get('#town').classList.contains('night'),'Bring the sun back');
    const prize=name=>get('[data-landmark="'+name+'"]');
    tap('#town-gift');
    check(!prize('wheel').disabled && prize('castle').disabled && prize('rocket').disabled,'Unlock just the wheel for ten residents');
    tap('[data-landmark=wheel]');
    lots[18].click();
    check(lots[18].dataset.tile==='house','A prize cannot flatten a home');
    lots[56].click();
    check(lots[56].dataset.tile==='wheel','Place a wheel');
    build('house');
    check(!get('#town-grid .site'),'Switching away from a prize clears every placement hint');
    lots[56].click();
    check(lots[56].dataset.tile==='wheel' && get('.town-show'),'Tap the wheel to play');
    lots[42].click();
    lots[41].click();
    check(count()===20,'Grow along the railway');
    for (const [type,i] of [['castle',57],['rocket',58]]) {
        tap('#town-gift');
        tap('[data-landmark="'+type+'"]');
        lots[i].click();
        lots[i].click();
        check(lots[i].dataset.tile===type && get('.town-show').dataset.show===type,'Play with the '+type);
    }
    if (!frame.contentWindow.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        check(get('.town-show .spaceship').getAnimations().length,'Lift the rocket off the pad');
    }
    build('erase');
    lots[58].click();
    check(!get('.town-show') && lots[58].dataset.tile==='grass','Erase a rocket during flight');
    build('undo');
    for(let i=0;i<5;i++) build('undo');
    check(count()===10 && !get('[data-tile=rocket]'),'Tap a prize without spending an undo step');
    tap('#town-gift');
    check(!prize('rocket').disabled,'Keep prizes after the town gets smaller');
    tap('#town-gift');
    build('house');
    lots[0].click();
    build('park');
    lots[1].click();
    check(lots[0].dataset.tile==='house' && lots[1].dataset.tile==='park','Place a house beside a park');
    build('erase');
    lots[1].click();
    check(lots[1].dataset.tile==='grass','Remove one building plot');
    build('undo');
    build('clear');
    check(lots.every(lot=>lot.dataset.tile==='grass'),'Clear the whole town');
    check(!count() && !get('.town-walker') && !get('.town-car'),'Empty streets stay quiet');
    build('undo');
    check(get('#town .town-train') && get('#town .town-car'),'Undo restores both routes');
    check(lots[1].dataset.tile==='park','Recover the whole town after Clear');
    build('redo');
    check(lots.every(lot=>lot.dataset.tile==='grass'),'Redo clears exactly once');
    build('undo');
    home();
    open('town');
    check(get('#town-grid button').dataset.tile==='house','Keep the town through Home');
    for(let i=0;i<5;i++) build('undo');
    check(count()===4 && !get('[data-tile=bakery]'),'Undo the five building steps after coming home');
    build('map');
    const cityLots=()=>all('#town-grid button');
    check(cityLots().length===720 && cityLots()[10*24+8+24+1].dataset.tile==='rail','Place the original town in the middle of 720 lots');
    check(get('#town-map-frame').offsetWidth>0,'Mark the building area on the map');
    const citySize=()=>get('#town-grid').getBoundingClientRect().width;
    const full=citySize();
    check(get('#town-grid .map-pin') && get('#map-out').disabled,'Show parks and fit the whole city');
    tap('#map-in');
    check(citySize()>full && cityLots().length===720,'Zoom without building');
    tap('#map-layers');
    check(!get('#town-grid .map-pin') && citySize()>full,'Changing map layers keeps the zoom');
    tap('#map-layers');
    tap('#map-center');
    const middle=get('#town-map-frame').getBoundingClientRect();
    const viewport=get('#town-board').getBoundingClientRect();
    check(Math.abs(middle.left+middle.width/2-viewport.left-viewport.width/2)<1,'Return to the middle of town');
    tap('#map-out');
    check(Math.abs(citySize()-full)<1,'Fit the city again');
    cityLots()[719].click();
    check(!get('#map-in').offsetWidth && get('#town-status').offsetWidth,'Return to building controls after a map tap');
    check(cityLots().length===80 && cityLots()[79].dataset.tile==='grass','Travel to the far corner without drawing');
    build('school');
    cityLots()[79].click();
    build('map');
    check(cityLots()[719].dataset.tile==='school','Find a faraway school on the city map');
    cityLots()[15*24+12].click();
    check(get('.town-train') && count()===4,'Revisit the starter railway');
    build('undo');
    check(cityLots()[79].dataset.lot==='719' && cityLots()[79].dataset.tile==='grass','Undo goes back to the edited corner');
    build('redo');
    check(cityLots()[79].dataset.tile==='school','Redo restores the faraway school');
    build('map');
    cityLots()[0].click();
    tap('#town-wish');
    check(get('#town-grid button.site'),'Find a place to grant a wish from an empty neighbourhood');
    home();
    open('band');
    check(all('#band [data-lane]').length===4,'Four violin strings');
    check(get('#band-track [aria-current="true"]')?.ariaLabel==='D string','Name the first waiting string');
    check(get('#band-track [aria-current="true"]').getAttribute('aria-keyshortcuts')==='F','Announce its key');
    const {bow,pluck}=await import('../band-audio.js');
    const recording=new OfflineAudioContext(1,24000,24000);
    bow(recording.destination,440);
    const samples=(await recording.startRendering()).getChannelData(0);
    const energy=hz=>Math.abs(samples.reduce((sum,v,i)=>sum+v*Math.sin(2*Math.PI*hz*i/24000),0));
    check(energy(440)>100 && energy(440)>energy(410)*10,'Play an audible concert A');
    check(samples.slice(-1000).every(n=>n===0),'Release the string after the note');
    const pizzicato=new OfflineAudioContext(1,24000,24000);
    pluck(pizzicato.destination,440);
    const short=(await pizzicato.startRendering()).getChannelData(0);
    check(short.slice(0,1200).some(n=>Math.abs(n)>.01) && short.slice(9600).every(n=>n===0),
        'Pluck a short note for Eggs');
    tap('#band [data-lane="1"]');
    check(get('#band-score').value==='1','Catch the first star');
    tap('#band-pause');
    check(get('#band').dataset.mode==='paused','Pause Alien Band');
    tap('#band-resume');
    tap('#band-title');
    tap('#band [data-song="3"]');
    check(get('#band [data-lane="2"]').ariaLabel.includes('F♯'),'D string teaches high second finger');
    check(!get('#band-hand .lit'),'Start on the open D with no fingers down');
    tap('#band [data-lane="0"]');
    check(get('#band-hand [data-finger="1"].lit'),'Point out the index finger for E');
    tap('#band-pause');
    check(get('#band-track').inert,'Paused pads reject stray taps and keyboard focus');
    tap('#band-title');
    tap('#band [data-song="8"]');
    check(get('#band-position').offsetHeight && get('#band-hint').textContent.includes('Eggs'),'Prepare to pluck Eggs');
    check(get('#band-track [aria-current="true"]').ariaLabel==='E string','Start on the highest string');
    tap('#band [data-lane="3"]');
    check(get('#band-score').value==='1','Score the first pluck');
    tap('#band-jam');
    check(all('#choir button').length === 6, 'Six alien instruments');
    tap('#choir button');
    check(get('#choir button').ariaPressed === 'true', 'Start a singer');
    home();
    check(get('#choir button').ariaPressed === 'false', 'Home silences the band');
    check(!get('#band-stage'),'Home releases the concert');
    open('whale');
    tap('#whale');
    const bubbles = all('.bubble').length;
    check(bubbles > 1, 'The whale blows bubbles');
    tap('.bubble');
    check(all('.bubble').length < bubbles, 'Pop a bubble');
    home();
    check(!get('.bubble'), 'Home clears the bubbles');
    open('story');
    await new Promise(resolve => get('#book').addEventListener('load', resolve, { once: true }));
    check(get('#book').contentDocument.querySelector('#start').offsetWidth, 'Open the bedtime book');
    const story = get('#book').contentDocument;
    check(!story.querySelector('#sound').offsetWidth, 'One volume control in Story Time');
    story.querySelector('#start').click();
    story.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape'}));
    check(get('#desktop').offsetWidth, 'Escape returns from the story');
    check(get('#radio').ariaPressed==='false' && !get('#audio audio'),'No radio connection until requested');
    tap('#radio');
    const stream=get('#audio audio');
    check(stream.muted && stream.src==='https://radio.yuga.party/radio.mp3','Play the station with the current mute setting');
    tap('#radio');
    check(!stream.isConnected && stream.paused && !stream.hasAttribute('src'),'Disconnect while the radio is starting');
    tap('#radio');
    tap('#surprise');
    check(get('#radio').ariaPressed==='true' && get('#audio audio')!==stream,'Another toy keeps the new radio session');
    check(get('#window').offsetWidth, 'The dice opens a toy');
    tap('#power');
    check(!get('#audio audio') && get('#radio').disabled,'Power off disconnects the feed');
    check(!get('#desktop').offsetWidth && !get('#window').offsetWidth, 'Sleep closes the active app');
    tap('#power');
    check(!get('#radio').disabled && get('#radio').ariaPressed==='false','Wake with the radio off');
    check(get('#desktop').offsetWidth && get('#volume').value === '0', 'Wake without changing the volume');
    tap('#mute');
    check(Number(get('#volume').value) > 0, 'Restore volume');
    const {race,advance,lapLength} = await import('../race.js');
    const example=race(42);
    check(example.course,'Each race owns a course');
    const {items,bend}=example.course;
    const shape = course => JSON.stringify(Array.from({length:lapLength/10},(_,i)=>course.bend(i*10)));
    const repeat=race(42).course;
    check(shape(repeat)===shape(example.course) && JSON.stringify(repeat.items)===JSON.stringify(items),
        'A seed recreates the same road and pickups');
    const seeds=Array.from({length:32},(_,i)=>Math.imul(i,2654435761));
    const roads=new Set(), pickups=new Set();
    for (const seed of seeds) {
        const course=race(seed).course;
        roads.add(shape(course));
        pickups.add(JSON.stringify(course.items));
        for(let m=0;m<lapLength;m++) {
            const curve=course.bend(m);
            if (!(Math.abs(curve)<=1.15 && Math.abs(curve-course.bend(m+1))<.09 &&
                Math.abs(curve-course.bend(m+lapLength))<1e-8)) throw Error('Unsafe bend on seed '+seed+' at '+m);
        }
        if (course.items.length!==21 || course.items.some((o,i)=>o.at<25 || o.at>lapLength-25 ||
            Math.abs(o.x)>.65 || (i && o.at-course.items[i-1].at<12))) throw Error('Unreachable pickup on seed '+seed);
    }
    check(roads.size===seeds.length && bend(0)===0 && bend(lapLength)===0,'Distinct routes join smoothly at the line');
    check(pickups.size===seeds.length,'Stars and boosts move with each route');
    const run = (s,n,steer=0) => { for(let i=0;i<n;i++) advance(s,1/60,steer); };
    const left=race(42),right=race(42);
    run(left,20,-1);
    run(right,20,1);
    check(left.x<0 && right.x>0 && right.distance>0,'Auto acceleration and steering in both directions');
    run(left,180,-1);
    check(left.x>=-1 && left.speed>0,'The rail keeps the kart moving on the track');
    for (const item of items.slice(0,2)) {
        const hit=race(42),miss=race(42);
        Object.assign(hit,{distance:item.at-.1,x:item.x,speed:25});
        Object.assign(miss,{distance:item.at-.1,x:item.x>0?-.7:.7,speed:25});
        run(hit,7);
        run(miss,7);
        check(hit.speed>miss.speed && hit.boost>0 && !miss.boost,'Steer onto a '+item.kind+' for a burst');
        check(hit.stars===(item.kind==='star'?1:0) && !miss.stars,'Count a pickup once');
    }
    const triple=race(42);
    // Use the last star so the kart cannot trigger another comet during cooldown.
    const pickup=items.findLast(item=>item.kind==='star');
    Object.assign(triple,{distance:lapLength+pickup.at-.1,x:pickup.x,speed:25,stars:2});
    run(triple,1);
    check(triple.stars===3 && triple.comet>1.7,'Every third star lights the comet trail');
    run(triple,120);
    check(!triple.comet,'The comet trail burns out');
    const driver=race(42);
    run(driver,60*60);
    check(driver.distance>=lapLength*2 && driver.done && driver.place>1 && driver.place<=4,'Coasting finishes two laps but steering wins');
    const final=JSON.stringify(driver);
    run(driver,30,1);
    check(JSON.stringify(driver)===final,'Keep the result until a new race');
    for (const seed of seeds) {
        const leader=race(seed);
        let pads=0;
        for (let i=0;i<60*60 && !leader.done;i++) {
            const next=leader.course.items.find(item=>item.at>leader.distance%lapLength);
            const delta=(next?.x??0)-leader.x;
            if (advance(leader,1/60,Math.abs(delta)<.16?0:Math.sign(delta))==='whistle') pads++;
        }
        check(leader.done && leader.place===1 && leader.stars===30 && pads===12,
            'Steer through every pickup and finish first on seed '+seed);
    }
    check(!race().stars,'Start a clean race');
}

async function starSums(doc) {
    const {mission,steer,fire,advance}=await import('../sums.js');
    const solve=(a,op,b)=>({'+':a+b,'−':a-b,'×':a*b,'÷':a/b})[op];
    for (const op of '+−×÷') {
        const run=mission(op);
        const seen=new Set();
        for (const {a,b,answer,targets} of run.questions) {
            seen.add(a+' '+b);
            check(Number.isInteger(answer) && answer>=0 && solve(a,op,b)===answer,'Whole answer for '+a+op+b);
            check(new Set(targets).size===3 && targets.includes(answer) && targets.every(n=>Number.isInteger(n) && n>=0),
                'Three distinct targets with one answer');
        }
        check(seen.size===8,'Eight different problems for '+op);
    }
    const fly=(run,seconds)=>{
        for(let i=0;i<seconds*60;i++) advance(run,1/60);
    };
    const aim=(run,lane)=>{
        while (run.lane!==lane) steer(run,Math.sign(lane-run.lane));
    };
    const run=mission('+');
    fly(run,30);
    check(run.lives===3 && !run.progress,'Wait for input before incoming rocks can hit');
    const first=run.questions[0];
    const aimed=mission('+');
    fire(aimed,0);
    fire(aimed,2);
    advance(aimed,.05);
    check(aimed.x>0 && aimed.x<1 && aimed.bolt.y===1 && aimed.bolt.lane===0,
        'Move toward the tapped lane before firing and ignore a second tap in transit');
    fly(aimed,.15);
    check(aimed.x===0 && aimed.bolt.y<1,'Launch the shot from the selected lane');
    const miss=first.targets.findIndex(n=>n!==first.answer);
    aim(run,miss);
    fire(run);
    fire(run);
    fly(run,1);
    check(run.lives===2 && !run.solved && run.broken.includes(miss),'A wrong shot costs one heart and removes the rock');
    fire(run);
    fly(run,1);
    check(run.lives===2,'A cleared lane cannot cost another heart');
    for(let i=0;i<8;i++) {
        const q=run.questions[i];
        aim(run,q.targets.indexOf(q.answer));
        fire(run);
        fly(run,1.5);
        check(run.solved===i+1,'A shot scores once after crossing the playfield');
        if(i===3) {
            check(run.phase==='bonus','Switch to a flying challenge halfway through');
            for(let j=0;j<3;j++) {
                aim(run,run.stars[j]);
                for(let k=0;k<180 && run.phase==='bonus' && run.star===j;k++) advance(run,1/60);
            }
            check(run.lives===3 && run.caught===3,'Catch bonus stars and refill a missing heart');
        }
    }
    check(run.phase==='won','Solve the last wave to win');
    const lost=mission('÷');
    steer(lost,-1);
    steer(lost,-1);
    fly(lost,1);
    check(lost.lane===0 && lost.progress>0,'Keep the ship on screen while targets descend');
    fly(lost,60);
    check(lost.phase==='lost' && lost.lives===0,'Three missed waves end the game');

    const get=q=>doc.querySelector(q);
    const click=q=>get(q).click();
    const key=key=>doc.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    const open='[data-app=sums]';
    for (const [w,h] of [[1280,900],[390,844],[320,568],[844,390],[568,320]]) {
        frame.width=w;
        frame.height=h;
        const screen=get('#screen').getBoundingClientRect();
        for (const page of [1,2,3]) {
            click('#toy-pages button[aria-label="Page '+page+'"]');
            const keys=[...doc.querySelectorAll('[data-app],#toy-pages button')].filter(el=>el.offsetWidth);
            const boxes=keys.map(key=>key.getBoundingClientRect());
            check(boxes.length===[11,9,11][page-1] && boxes.every((r,i)=>r.width>=44 && r.height>=44 &&
                r.top>=screen.top && r.bottom<=screen.bottom && r.left>=screen.left && r.right<=screen.right &&
                boxes.every((s,j)=>i===j || r.bottom<=s.top || r.top>=s.bottom || r.right<=s.left || r.left>=s.right)),
                'Separate and fit all toy and page keys on page '+page+' at '+w);
        }
        click(open);
        const bounds=get('#sums').getBoundingClientRect();
        check([...doc.querySelectorAll('#sums button:not([hidden])')].every(el=>{
            const r=el.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && r.left>=bounds.left-1 && r.right<=bounds.right+1 && r.bottom<=bounds.bottom+1;
        }),'Flight controls fit at '+w);
        const ship=get('#lanes img').getBoundingClientRect();
        check(ship.bottom<=get('#zap').getBoundingClientRect().top,'Keep the pilot above the fire key at '+w);
        click('#home');
    }
    frame.width=390;
    frame.height=844;
    click(open);
    click('#sums [aria-label="Division"]');
    const equation=get('#equation').textContent;
    const [a,b]=equation.match(/\d+/g).map(Number);
    const rocks=[...doc.querySelectorAll('#sums .rock')];
    const index=rocks.findIndex(rock=>Number(rock.textContent)===a/b);
    check(equation.includes('÷') && index>=0,'Choose a playable division round');
    const wrong=rocks.findIndex((_,i)=>i!==index && i!==1);
    rocks[wrong].click();
    for(let n=0;n<40 && !rocks[wrong].hidden;n++) await wait(50);
    check(rocks[wrong].hidden && get('#lives').textContent==='♥♥','Fly to a tapped wrong answer and lose one heart');
    click('#sum-pause');
    rocks[index].click();
    check(rocks[index].disabled && get('#solved').textContent==='0/8','Do not fire while paused');
    click('#sum-pause');
    rocks[index].click();
    for(let n=0;n<40 && get('#solved').textContent==='0/8';n++) await wait(50);
    check(get('#solved').textContent==='1/8' && rocks[index].classList.contains('aim'),
        'Fly to the tapped answer and score a direct hit');
    click('#sums [aria-label="Addition"]');
    const [x,y]=get('#equation').textContent.match(/\d+/g).map(Number);
    const target=rocks.findIndex(rock=>Number(rock.textContent)===x+y);
    if(target!==1) key(target===0?'ArrowLeft':'ArrowRight');
    key(' ');
    for(let n=0;n<40 && get('#solved').textContent==='0/8';n++) await wait(50);
    check(get('#solved').textContent==='1/8','Steer and fire with the keyboard');
    click('#sum-pause');
    // A CSS pause takes effect on the next animation frame.
    await Promise.all(rocks[0].getAnimations().map(animation=>animation.ready));
    const still=rocks[0].getBoundingClientRect().top;
    await wait(200);
    check(get('#sum-pause').ariaPressed==='true' && rocks[0].getBoundingClientRect().top===still,'Pause freezes the wave');
    click('#sum-pause');
    click('#sums [aria-label="Division"]');
    click('#sums [data-move="-1"]');
    click('#zap');
    click('#home');
    key(' ');
    await wait(450);
    check(!get('#sums').offsetWidth && get('#solved').textContent==='0/8','Home cancels shots and keyboard controls');
    click(open);
    check(get('#solved').textContent==='0/8' && get('#lives').textContent==='♥♥♥','Open a fresh round');
    key('Escape');
    check(get('#desktop').offsetWidth,'Exit the arcade with Escape');
}

async function sandLab(doc) {
    const {sandbox,materials:m,gravity,screenAngle}=await import('../sand.js');
    check(gravity(1,-2,0)===0 && gravity(null,20,0)===0,'Ignore small movements and missing readings');
    check(gravity(0,-30,0)<0 && gravity(0,30,0)>0,'Tip left or right in portrait');
    check(gravity(30,0,90)>0 && gravity(30,0,270)<0,'Rotate the tilt axis in landscape');
    check(gravity(-26,0,screenAngle(90,-90))>0 && gravity(-26,0,screenAngle(270,90))<0,
        'Follow the low edge when Safari reports the opposite screen angle');
    check(gravity(-26,0,screenAngle(270,-90))>0 && gravity(-26,0,screenAngle(90,90))<0,
        'Keep both landscape directions when the angles agree');
    check(screenAngle(90,undefined)===90 && screenAngle(undefined,-90)===-90 && screenAngle(0,0)===0,
        'Keep portrait and devices that report only one screen angle');
    const slope=sandbox(9,6);
    slope.stroke(m.sand,0,[4,1]);
    slope.stroke(m.water,0,[6,1]);
    slope.stroke(m.rock,0,[0,5]);
    slope.step(-1);
    check(slope.cells[21]===m.sand && slope.cells[23]===m.water && slope.cells[45]===m.rock,
        'Tilt steers falling sand and water but leaves rock in place');
    slope.step(1);
    check(slope.cells[31]===m.sand && slope.cells[33]===m.water,'Reverse tilt mid-flight');
    const pool=sandbox(32,16);
    pool.cells.fill(m.water,32*10);
    for (let i=0;i<60;i++) pool.step(1);
    const balance=pool.cells.reduce((sum,cell,i)=>cell===m.water ? sum+(i%32-15.5) : sum,0);
    check(balance>0 && pool.cells.filter(cell=>cell===m.water).length===192,
        'Even a full-width pool sloshes toward the low side without losing water');
    const board=sandbox(17,15);
    const {cells,stroke,step}=board;
    const at=(x,y)=>cells[y*17+x];
    const count=type=>cells.filter(cell=>cell===type).length;
    const run=n=>{for (let i=0;i<n;i++) step()};
    stroke(m.rock,0,[0,12],[16,12]);
    check(count(m.rock)===17,'Join distant pointer samples into a solid rock shelf');
    stroke(m.sand,3,[8,3]);
    const grains=count(m.sand);
    run(60);
    check(grains>20 && count(m.sand)===grains && at(8,11)===m.sand && at(8,10)===m.sand,
        'Sand piles up without losing grains');
    check(!cells.slice(13*17).some(Boolean),'A one-cell shelf holds back the pile');
    stroke(m.erase,1,[8,12]);
    run(25);
    check(cells.slice(14*17).includes(m.sand),'Erasing a hole releases sand');
    cells.fill(0);
    stroke(m.water,2,[0,2]);
    const drops=count(m.water);
    step();
    check(!at(16,3) && !at(16,2),'Water cannot wrap across the left wall');
    run(130);
    check(count(m.water)===drops && cells.slice(14*17).filter(cell=>cell===m.water).length===drops,
        'Water spreads along the floor and stays inside the tank');
    const tube=sandbox(1,4);
    tube.cells.set([m.sand,m.water,m.water,m.water]);
    for (let i=0;i<3;i++) tube.step();
    check(tube.cells[3]===m.sand && tube.cells[0]===m.water,'Sand sinks and pushes water up');
    tube.cells.set([m.water,m.lava,m.rock,m.rock]);
    tube.step();
    check(tube.cells[1]===m.rock && tube.cells[0]===m.steam,'Water cools lava into stone and steam');
    tube.cells.set([m.water,m.plant,m.rock,m.rock]);
    for (let i=0;i<30;i++) tube.step();
    check(tube.cells[0]===m.plant,'Plants grow when watered');
    const fire=sandbox(6,1);
    fire.cells.set([m.lava,m.plant,m.plant,m.rock,m.plant,0]);
    fire.step();
    check(fire.cells[1]!==m.plant && fire.cells[1]===m.fire,'Lava lights a plant on contact');
    fire.stroke(m.erase,0,[0,0]);
    for(let i=0;i<40;i++) fire.step();
    check(!fire.cells[1] && !fire.cells[2] && fire.cells[4]===m.plant,'Fire burns out and rock blocks its spread');
    tube.cells.set([m.water,m.oil,m.oil,m.rock]);
    for(let i=0;i<3;i++) tube.step();
    check(m.oil && tube.cells[0]===m.oil && tube.cells[1]===m.oil && tube.cells[2]===m.water,'Oil floats on water');
    tube.cells.set([m.sand,m.oil,m.rock,m.rock]);
    tube.step();
    check(tube.cells[0]===m.oil && tube.cells[1]===m.sand,'Sand falls through oil');
    tube.cells.set([m.oil,m.lava,m.rock,m.rock]);
    tube.step();
    check(tube.cells[0]===m.fire,'Lava lights oil');
    tube.cells.set([m.oil,m.lava,m.water,m.rock]);
    tube.step();
    check(tube.cells[0]===m.oil && tube.cells[1]===m.rock,'Cooling lava takes priority over lighting oil');
    cells.fill(0);
    stroke(m.rock,2,[0,0]);
    check(!at(16,0) && !at(0,14),'Clip the brush at both edges');

    const get=q=>doc.querySelector(q);
    const click=q=>get(q).click();
    const canvas=get('#sand canvas');
    const ctx=canvas.getContext('2d');
    const pixels=()=>ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const paint=()=>doc.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true}));
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    for (const [w,h] of [[1280,900],[390,844],[320,568],[844,390],[568,320]]) {
        frame.width=w;
        frame.height=h;
        click('[data-app=sand]');
        const bounds=get('#sand').getBoundingClientRect();
        const panel=canvas.getBoundingClientRect();
        const keys=[...doc.querySelectorAll('#sand button,#sand input')];
        check(panel.height>100 && keys.every(el=>{
            const r=el.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && r.top>=panel.bottom-1 && r.left>=bounds.left-1 &&
                r.bottom<=bounds.bottom+1 && r.right<=bounds.right+1 && el.scrollWidth<=el.clientWidth+1;
        }),'Sand Lab leaves space to draw above the tools at '+w);
        click('#home');
    }
    frame.width=390;
    frame.height=844;
    click('[data-app=sand]');
    await wait(400);
    click('#sand-pause');
    const island=pixels();
    check(island.some(Boolean),'Start with an island to dig into');
    const ground=ctx.getImageData(Math.floor(canvas.width*.23),Math.floor(canvas.height*.69),1,Math.floor(canvas.height*.3)).data;
    check(ground.every((value,i)=>i%4!==3 || value>0),'Keep the palm rooted after the island settles');
    check(get('#sand-tilt').ariaPressed==='false','Tilt starts off');
    click('#sand-tilt');
    check(get('#sand-tilt').ariaPressed==='true','Tilt switches on with a tap');
    click('#sand-clear');
    check(!pixels().some(Boolean),'Clear the island');
    click('#sand-clear');
    check(pixels().every((value,i)=>value===island[i]),'Undo restores the paused island');
    click('#sand-clear');
    click('[data-material=water]');
    canvas.focus();
    paint();
    const drop=pixels();
    check(drop.some(Boolean) && get('#sand-clear').textContent==='Clear','Drawing starts a fresh board after Clear');
    const waterCount=()=>pixels().filter((value,i)=>i%4===3 && value).length;
    const poured=waterCount();
    check(poured===13 && get('#sand-size').value==='2','Start with a five-grain wide brush');
    frame.width=844;
    frame.height=390;
    await wait(120);
    check(canvas.width>canvas.height && waterCount()===poured,'Turn a paused drawing without stretching or losing water');
    frame.width=390;
    frame.height=844;
    await wait(100);
    check(canvas.width<canvas.height && waterCount()===poured,'Return to portrait with the same water');
    const still=pixels();
    await wait(100);
    check(pixels().every((value,i)=>value===still[i]),'The brush works while gravity is paused');
    click('#sand-pause');
    await wait(200);
    check(pixels().some((value,i)=>value!==still[i]),'Resume releases the water');
    click('#home');
    const closed=pixels();
    paint();
    await wait(100);
    check(pixels().every((value,i)=>value===closed[i]),'Home stops gravity and releases the brush');
    click('[data-app=sand]');
    check(get('#sand-tilt').ariaPressed==='false','Return to normal gravity on each visit');
    click('#home');
}

async function checkRollFace() {
    const {Dustball}=await import('../roll.js');
    const {rollView}=await import('../roll-view.js');
    const ball=new Dustball(),canvas=document.createElement('canvas');
    ball.items=[];
    canvas.style.cssText='position:fixed;left:-500px;width:400px;height:400px';
    document.body.append(canvas);
    try {
        const view=rollView(canvas);
        view.resize();
        function hasFace() {
            view.draw(ball,0);
            const n=canvas.width;
            const pixels=canvas.getContext('2d').getImageData(n*.44,n*.51,n*.12,n*.12).data;
            return pixels.some((value,i)=>i%4===0 && value<90 && pixels[i+1]<50 && pixels[i+2]<90);
        }
        check(hasFace(),'Face the player at the start of Cosmic Roll');
        for(let i=0;i<16;i++) ball.step(1/60,0,1);
        check(!hasFace(),'Roll the face over the top before picking up a prize');
        for(let i=0;i<120 && ball.z<Math.PI*ball.diameter;i++) ball.step(1/60,0,1);
        check(hasFace(),'Bring the face back after one circumference');
        const covered=new Dustball({level:4,count:0,worlds:[],art:Array(24).fill(0)});
        covered.items=[];
        // Put an early souvenir in front of one eye and the others on the far side.
        covered.stuck.forEach(p=>Object.assign(p,{x:0,y:0,z:1}));
        Object.assign(covered.stuck[0],{x:.3,y:.55,z:-.78});
        view.draw(covered,3);
        const n=canvas.width;
        const region=canvas.getContext('2d').getImageData(n*.522,n*.55,n*.016,n*.02).data;
        check(region.some((v,i)=>i%4===0 && v<90 && region[i+1]<50 && region[i+2]<90),
            'An old prize shrinks enough to reveal the eye');
    } finally { canvas.remove(); }
}

async function letterPatrol(doc) {
    const {lesson,answer,advance}=await import('../letters.js');
    const alphabet=[];
    for (let page=0;page<5;page++) {
        const game=lesson('abc',page);
        for (const word of game.items) {
            const letter=word[0];
            alphabet.push(letter);
            check(game.keys.length===3 && new Set(game.keys).size===3 && game.keys.includes(letter),'Offer three comets for '+word);
            check(answer(game,letter.toUpperCase()),'Accept capitals for '+word);
        }
        check(game.score===game.items.length && !answer(game,'a'),'Finish the letter set once');
    }
    check(alphabet.sort().join('')==='abcdefghijklmnopqrstuvwxyz','Visit the whole alphabet');
    for (let page=0;page<3;page++) {
        const set=lesson('read',page);
        check(set.items.length===5 && set.last===(page===2),'Play three sets of five picture words');
        for (const item of set.items) {
            check(item.length===3 && set.keys.includes(item) && answer(set,item),'Find '+item+' in the picture set');
        }
    }
    const spell=lesson('spell',0);
    const word=spell.items[0];
    check(answer(spell,word[0]) && !answer(spell,'z') && spell.typed===word[0] && spell.shields===2,'Keep the start of a word on a miss');
    check(answer(spell,word[1]) && answer(spell,word[2]) && spell.score===1 && !spell.typed,'One star per whole word');
    const read=lesson('read',0);
    check(!answer(read,read.keys.find(word=>word!==read.items[0])) && !read.score,'Reject another picture word');
    check(answer(read,read.items[0]) && read.score===1,'Read a whole word by sight');
    for (const key of read.items[1]) check(answer(read,key),'Type the next picture word');
    check(read.score===2,'Accept a whole word from the keyboard');
    advance(read,read.duration-0.1);
    check(read.shields===2,'No damage before impact');
    advance(read,0.2);
    check(read.shields===1 && read.elapsed===0,'Impact takes one shield and resets the clock');
    advance(read,read.duration);
    check(read.shields===0 && !answer(read,read.items[2]),'Stop when the shield breaks');

    const get=q=>doc.querySelector(q);
    const click=q=>get(q).click();
    const key=(key,options)=>doc.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,...options}));
    const keys=()=>[...doc.querySelectorAll('#comets button')];
    const picture=()=>get('#letter-picture').ariaLabel;
    const score=()=>get('#letter-score').textContent;
    const shields=()=>get('#shields').textContent;
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    for (const [w,h] of [[1280,900],[390,844],[320,568],[844,390],[568,320]]) {
        frame.width=w;
        frame.height=h;
        click('[data-app=letters]');
        click('[data-lesson=read]');
        const bounds=get('#letters').getBoundingClientRect();
        const hud=get('#letter-hud').getBoundingClientRect();
        const clue=get('#letter-clue').getBoundingClientRect();
        check(hud.bottom<=clue.top+1,'Keep the picture clear of Pause at '+w);
        check([...doc.querySelectorAll('#letters button')].filter(el=>el.offsetWidth).every(el=>{
            const r=el.getBoundingClientRect();
            return r.width>=44 && r.height>=44 && r.left>=bounds.left-1 && r.right<=bounds.right+1 &&
                r.top>=bounds.top-1 && r.bottom<=bounds.bottom+1 && el.scrollWidth<=el.clientWidth+1;
        }),'Letter Patrol controls fit at '+w);
        click('#home');
    }
    frame.width=390;
    frame.height=844;
    click('[data-app=letters]');
    const first=picture()[0];
    check(get('#letter-spelling').textContent==='' && !get('#comets .hint'),'No written answer before the first shot');
    key(first,{repeat:true});
    key(first,{ctrlKey:true});
    keys().find(el=>el.textContent!==first).click();
    check(score()==='0/5' && shields()==='♥♥' && !get('#comets .hint'),'A miss costs one shield without revealing the answer');
    click('#letter-pause');
    key(first);
    check(score()==='0/5' && keys().every(el=>el.disabled),'Pause blocks typing and taps');
    click('#letter-pause');
    click('#letter-help');
    check(get('#comets .hint').textContent===first,'Offer help on request');
    key(first.toUpperCase());
    check(score()==='1/5' && get('#letter-field .beam'),'Fire from the owl for a correct letter');
    check(get('#letter-spelling').textContent===first.toUpperCase()+first && get('#letter-tip').textContent.includes(picture()),
        'Pair capitals and lowercase with the picture word only after a hit');
    await wait(550);
    check(!get('#letter-field .beam'),'Clear the shot while the answer is still visible');
    click('[data-lesson=spell]');
    const target=picture();
    key(target[0]);
    key(target[1]);
    check(get('#letter-spelling').textContent===target.slice(0,2)+'_' && score()==='0/5','Show only the letters already earned');
    click('#letter-pause');
    await wait(550);
    check(!get('#letter-field .beam'),'Clear rapid shots even while paused');
    click('#letter-pause');
    keys().find(el=>el.textContent===target[2]).click();
    check(score()==='1/5' && get('#letter-spelling').textContent===target,'Show the complete word before moving on');
    click('[data-lesson=read]');
    check(!get('#letter-field .beam'),'Switching lessons removes the last shot immediately');
    keys().find(el=>el.textContent===picture()).click();
    check(score()==='1/5','Tap a word to match a picture');
    click('#home');
    check(!get('#letter-field .beam'),'Home removes the last shot immediately');
    click('[data-app=letters]');
    const start=picture();
    await wait(1550);
    check(picture()===start && score()==='0/5' && shields()==='♥♥♥','Leave no delayed word or score after Home');
    for (let i=0;i<3;i++) key('z');
    check(get('#letter-next').offsetWidth && !shields(),'Offer another try after three misses');
    click('#letter-next');
    for (let i=0;i<5;i++) {
        key(picture()[0]);
        for (let j=0;j<40 && get('#comets button').disabled && !get('#letter-next').offsetWidth;j++) await wait(50);
    }
    check(get('#letter-next').offsetWidth && score()==='5/5','Celebrate a completed set');
    click('#letter-next');
    check('fghij'.includes(picture()[0]),'Continue into the next set');
    key('Escape');
    key(picture()[0]);
    check(get('#desktop').offsetWidth && score()==='0/5','Release the keyboard on exit');
}

// Chrome requires a real gesture before it accepts a live audio stream.
const live = document.querySelector('#check-radio');
live.onclick = async () => {
    const result = document.querySelector('#radio-result');
    const doc = frame.contentDocument;
    const radio = doc.querySelector('#radio');
    live.disabled = true;
    result.textContent = 'Connecting…';
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    try {
        radio.click();
        const player = doc.querySelector('#audio audio');
        for (let i=0; i<100 && player.isConnected && !player.currentTime; i++) await wait(100);
        if (!player.isConnected || !player.currentTime) throw new Error('No live playback');
        player.pause();
        for (let i=0; i<20 && player.isConnected; i++) await wait(50);
        if (player.isConnected || radio.ariaPressed!=='false' || radio.ariaLabel!=='Play Radio Free Home')
            throw new Error('Device pause left the radio on or reported a connection error');
        result.textContent = 'PASS Live playback and device pause';
    } catch (error) {
        result.textContent = 'FAIL ' + error.message;
    } finally {
        if (radio.ariaPressed==='true') radio.click();
        live.disabled = false;
    }
};

window.addEventListener('load', async () => {
    try {
        await run();
        live.disabled = false;
        results.textContent = checks.length + ' passed\n' + checks.join('\n');
    } catch (error) {
        results.textContent = 'FAIL ' + error.message + '\n' + error.stack;
    }
});
