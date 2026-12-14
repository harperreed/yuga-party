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
    const track=get('#kart canvas');
    const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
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
    tap('#surprise');
    check(get('#window').offsetWidth, 'The dice opens a toy');
    tap('#power');
    check(!get('#desktop').offsetWidth && !get('#window').offsetWidth, 'Sleep closes the active app');
    tap('#power');
    check(get('#desktop').offsetWidth && get('#volume').value === '0', 'Wake without changing the volume');
    tap('#mute');
    check(Number(get('#volume').value) > 0, 'Restore volume');
    const {race,advance,lapLength,items} = await import('../race.js');
    const run = (s,n,steer=0) => { for(let i=0;i<n;i++) advance(s,1/60,steer); };
    const left=race(),right=race();
    run(left,20,-1);
    run(right,20,1);
    check(left.x<0 && right.x>0 && right.distance>0,'Auto acceleration and steering in both directions');
    run(left,180,-1);
    check(left.x>=-1 && left.speed>0,'The rail keeps the kart moving on the track');
    for (const item of items.slice(0,2)) {
        const hit=race(),miss=race();
        Object.assign(hit,{distance:item.at-.1,x:item.x,speed:25});
        Object.assign(miss,{distance:item.at-.1,x:item.x>0?-.7:.7,speed:25});
        run(hit,7);
        run(miss,7);
        check(hit.speed>miss.speed && hit.boost>0 && !miss.boost,'Steer onto a '+item.kind+' for a burst');
        check(hit.stars===(item.kind==='star'?1:0) && !miss.stars,'Count a pickup once');
    }
    const triple=race();
    const pickup=items.find(item=>item.kind==='star');
    Object.assign(triple,{distance:pickup.at-.1,x:pickup.x,speed:25,stars:2});
    run(triple,1);
    check(triple.stars===3 && triple.comet>1.7,'Every third star lights the comet trail');
    run(triple,120);
    check(!triple.comet,'The comet trail burns out');
    const driver=race();
    run(driver,60*60);
    check(driver.distance>=lapLength*2 && driver.done && driver.place>1 && driver.place<=4,'Coasting finishes two laps but steering wins');
    const final=JSON.stringify(driver);
    run(driver,30,1);
    check(JSON.stringify(driver)===final,'Keep the result until a new race');
    const leader=race();
    for (let i=0;i<60*60 && !leader.done;i++) {
        const next=items.find(item=>item.at>leader.distance%lapLength);
        const delta=(next?.x??0)-leader.x;
        advance(leader,1/60,Math.abs(delta)<.16?0:Math.sign(delta));
    }
    check(leader.done && leader.place===1 && leader.stars>driver.stars && !race().stars,
        'Steer for boosts, cross first and start a clean race');
}

window.addEventListener('load', async () => {
    try {
        await run();
        results.textContent = checks.length + ' passed\n' + checks.join('\n');
    } catch (error) {
        results.textContent = 'FAIL ' + error.message + '\n' + error.stack;
    }
});
