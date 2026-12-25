// ABOUTME: Defend the owl by matching initial letters, spelling pictures and reading words.
// ABOUTME: Give typing and taps the same three moving targets and shield rules.

const pictures={
    apple:'🍎', bear:'🐻', cat:'🐱', dog:'🐶', egg:'🥚', fish:'🐟', goat:'🐐', hat:'🎩', 'ice cream':'🍦',
    jeans:'👖', kite:'🪁', lion:'🦁', moon:'🌙', nest:'🪺', octopus:'🐙', pig:'🐷', queen:'👸',
    rabbit:'🐰', sun:'☀️', tiger:'🐯', umbrella:'☂️', violin:'🎻', whale:'🐳', 'x-ray':'🩻', yarn:'🧶', zebra:'🦓',
    bed:'🛏️', bus:'🚌', bat:'🦇', ant:'🐜', fox:'🦊', hen:'🐔', pen:'🖊️', pot:'🍲', rat:'🐀', log:'🪵'
};
const words=['cat','dog','sun','pig','bed','bus','bat','hat','ant','fox','hen','pen','pot','rat','log'];
const alphabet=Object.keys(pictures).slice(0,26);

function shuffle(items) {
    for (let i=items.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1));
        [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
}

export function lesson(mode,page=0) {
    const pool=mode==='abc' ? alphabet : words;
    const last=(page+1)*5>=pool.length-1;
    const items=shuffle(pool.slice(page*5,last ? pool.length : page*5+5));
    const game={mode,page,last,items,shields:3,score:0,typed:'',elapsed:0,duration:20-page*2};
    deal(game);
    return game;
}

function target(game) {
    const word=game.items[game.score];
    return game.mode==='read' ? word : word[game.typed.length];
}

function deal(game) {
    if (!game.items[game.score]) return;
    const match=target(game);
    const pool=game.mode==='read' ? words : [...'abcdefghijklmnopqrstuvwxyz'];
    const others=shuffle(pool.filter(key=>key!==match));
    game.keys=shuffle([match,others[0],others[1]]);
}

function miss(game) {
    game.shields--;
    game.elapsed=0;
}

export function advance(game,seconds) {
    if (!game.shields || !game.items[game.score]) return;
    game.elapsed+=seconds;
    if (game.elapsed>=game.duration) miss(game);
}

export function answer(game,input) {
    const word=game.items[game.score];
    if (!word || !game.shields) return false;
    const key=input.toLowerCase();
    const target=game.mode==='abc' ? word[0] : word;
    const attempt=key.length===1 ? game.typed+key : key;
    if (!target.startsWith(attempt)) {
        miss(game);
        return false;
    }
    game.elapsed=0;
    if (attempt===target) {
        game.score++;
        game.typed='';
    } else game.typed=attempt;
    if (!game.typed || game.mode==='spell') deal(game);
    return true;
}

export function letterPatrol(toy,sound,volume) {
    const get=id=>toy.querySelector('#'+id);
    const field=get('letter-field');
    const beams=new Map();
    const beamDuration=340;
    const comets=get('comets');
    const keys=[...comets.children];
    const modes=[...toy.querySelectorAll('[data-lesson]')];
    const pause=get('letter-pause');
    const next=get('letter-next');
    const listen=get('letter-listen');
    const help=get('letter-help');
    const tip=get('letter-tip');
    const spelling=get('letter-spelling');
    const speech=window.speechSynthesis;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const events=new AbortController();
    const options={signal:events.signal};
    let game,frame,lastTime,delay,voice,paused;

    function quiet() {
        if (voice) speech.cancel();
    }

    function speak(text) {
        if (!voice || !Number(volume.value) || document.hidden) return;
        quiet();
        const line=new SpeechSynthesisUtterance(text);
        line.voice=voice;
        line.lang=voice.lang;
        line.rate=.83;
        line.volume=Number(volume.value)/100;
        speech.speak(line);
    }

    function clue() {
        const word=game.items[game.score];
        if (word && !paused && !delay && next.hidden) speak(word);
    }

    function voices() {
        const available=speech?.getVoices().filter(v=>v.localService && /^en\b/i.test(v.lang)) || [];
        voice=available.find(v=>v.default) || available[0];
        listen.hidden=!voice;
        if (game && voice) clue();
    }

    function status() {
        get('shields').textContent='♥'.repeat(game.shields);
        get('letter-score').textContent=game.score+'/'+game.items.length;
        get('owl-shield').style.opacity=game.shields/3;
    }

    function controls(locked) {
        for (const button of [...keys,help,listen]) button.disabled=locked;
    }

    function showWord() {
        spelling.textContent=game.mode==='abc' ? '' : game.typed.padEnd(3,'_');
    }

    function wave() {
        delay=null;
        if (!game.shields || game.score===game.items.length) {
            comets.hidden=true;
            next.hidden=false;
            next.textContent=!game.shields ? 'Try again' : game.last ? 'Again!' : 'Next →';
            tip.textContent=game.shields ? 'Great flying!' : 'Recharge your shield!';
            pause.disabled=true;
            controls(true);
            sound(game.shields ? 'bell' : 'drum');
            return;
        }
        controls(false);
        pause.disabled=false;
        const word=game.items[game.score];
        get('letter-picture').textContent=pictures[word];
        get('letter-picture').ariaLabel=word;
        showWord();
        tip.textContent={abc:'First letter?',spell:'Spell it!',read:'Find the word!'}[game.mode];
        for (const [i,key] of keys.entries()) {
            key.textContent=game.keys[i];
            key.className='';
        }
        comets.hidden=false;
        if (!game.typed) clue();
        lastTime=performance.now();
        position();
    }

    function start(mode,page) {
        clearTimeout(delay);
        quiet();
        clearBeams();
        game=lesson(mode,page);
        paused=false;
        pause.ariaPressed='false';
        pause.ariaLabel='Pause';
        pause.textContent='Ⅱ';
        next.hidden=true;
        for (const button of modes) button.ariaPressed=String(button.dataset.lesson===mode);
        status();
        wave();
    }

    function position() {
        const progress=game.elapsed/game.duration;
        // The leading edge meets the shield at the same time on every screen.
        comets.style.top=(motion.matches ? 19 : 5+progress*63)+'%';
        comets.style.translate=motion.matches ? 'none' : '0 '+(-100*progress)+'%';
        get('owl-shield').classList.toggle('danger',progress>.75);
    }

    function damage() {
        status();
        position();
        sound('drum');
        tip.textContent='Try again!';
        if (!game.shields) wave();
    }

    // Reduced motion disables CSS animations, so a shot may never fire animationend.
    function clearBeams(now=Infinity) {
        for (const [beam,expires] of beams) {
            if (expires>now) continue;
            beam.remove();
            beams.delete(beam);
        }
    }

    function tick(now) {
        clearBeams(now);
        if (!paused && !delay && next.hidden) {
            const before=game.shields;
            advance(game,Math.max(0,now-lastTime)/1000);
            lastTime=now;
            if (before!==game.shields) damage();
            else position();
        }
        frame=requestAnimationFrame(tick);
    }

    function shoot(key) {
        const rect=field.getBoundingClientRect();
        const rock=key.getBoundingClientRect();
        const dx=rock.left+rock.width/2-rect.left-rect.width/2;
        const dy=rock.top+rock.height/2-rect.top-rect.height*.82;
        const beam=document.createElement('div');
        beam.className='beam';
        beam.style.width=Math.hypot(dx,dy)+'px';
        beam.style.rotate=Math.atan2(dy,dx)+'rad';
        beam.style.animationDuration=beamDuration+'ms';
        field.append(beam);
        beams.set(beam,performance.now()+beamDuration);
        sound('pop');
    }

    function fire(input) {
        if (delay || paused || !next.hidden) return;
        const word=game.items[game.score];
        const key=keys[game.keys.indexOf(target(game))];
        if (!answer(game,input)) return damage();
        if (game.typed && game.mode==='read') return showWord();
        shoot(key);
        if (game.typed) return wave();
        key.classList.add('hit');
        controls(true);
        pause.disabled=true;
        const initial=word[0].toUpperCase();
        spelling.textContent=game.mode==='abc' ? initial+word[0] : word;
        tip.textContent='★ '+word;
        status();
        speak(game.mode==='abc' ? initial+', '+word : word);
        delay=setTimeout(wave,game.mode==='abc' ? 1650 : 1250);
    }

    function togglePause() {
        if (pause.disabled) return;
        paused=!paused;
        pause.ariaPressed=String(paused);
        pause.ariaLabel=paused ? 'Resume' : 'Pause';
        pause.textContent=paused ? '▶' : 'Ⅱ';
        controls(paused);
        lastTime=performance.now();
        if (paused) quiet();
        else clue();
    }

    voices();
    speech?.addEventListener('voiceschanged',voices,options);
    volume.addEventListener('silence',quiet,options);
    listen.onclick=clue;
    help.onclick=()=>{
        const match=target(game);
        keys[game.keys.indexOf(match)].classList.add('hint');
        speak(match.length===1 ? match.toUpperCase() : match);
    };
    for (const key of keys) key.onclick=()=>fire(key.textContent);
    for (const button of modes) button.onclick=()=>start(button.dataset.lesson,0);
    pause.onclick=togglePause;
    next.onclick=()=>start(game.mode,!game.shields ? game.page : game.last ? 0 : game.page+1);
    document.addEventListener('keydown',event=>{
        if (!event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey && /^[a-z]$/i.test(event.key)) fire(event.key);
    },options);
    document.addEventListener('visibilitychange',()=>{
        if (document.hidden && !paused) togglePause();
    },options);
    start('abc',0);
    frame=requestAnimationFrame(tick);
    return ()=>{
        events.abort();
        cancelAnimationFrame(frame);
        clearTimeout(delay);
        clearBeams();
        quiet();
        for (const button of toy.querySelectorAll('button')) button.onclick=null;
    };
}
