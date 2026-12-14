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
    const open = app => tap('[data-app="' + app + '"]');
    const home = () => tap('#home');
    check(all('[data-app]').length === 6, 'Desktop offers six toys');
    check(all('[data-app]').every(el => el.offsetWidth >= 44 && el.offsetHeight >= 44), 'Large phone targets');
    tap('#mute');
    check(get('#volume').value === '0', 'Mute turns the knob down');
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
    for (const part of ['nose', 'cabin', 'engine']) {
        const button = get('#' + part);
        const first = button.querySelector('img').src;
        const images = new Set();
        for (let i = 0; i < 3; i++) {
            tap('#' + part);
            images.add(button.querySelector('img').src);
        }
        check(images.size === 3 && button.querySelector('img').src === first, part + ' has three interchangeable pieces');
    }
    tap('#cabin');
    const pilot = get('#cabin img').src;
    tap('#launch');
    check(get('#flight').offsetWidth && get('#flight img.cabin').src === pilot, 'Fly the assembled rocket');
    const star = get('#flight .star');
    check(star?.offsetWidth, 'Fly toward a star');
    star.click();
    check(!star.isConnected, 'Collect a star');
    home();
    check(!get('#flight .star'), 'Landing clears the stars');
    open('rocket');
    check(!get('#flight').offsetWidth && get('#cabin img').src === pilot, 'Home lands the rocket and keeps the pilot');
    tap('#close');
    open('blocks');
    const cell = get('#board button');
    tap('#board button');
    check(cell.ariaPressed === 'true', 'Place a brick');
    tap('#undo');
    check(cell.ariaPressed === 'false', 'Undo the brick');
    tap('#board button');
    home();
    open('blocks');
    check(cell.ariaPressed === 'true', 'Construction survives app switching');
    home();
    open('band');
    check(all('#choir button').length === 6, 'Six alien instruments');
    tap('#choir button');
    check(get('#choir button').ariaPressed === 'true', 'Start a singer');
    home();
    check(get('#choir button').ariaPressed === 'false', 'Home silences the band');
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
