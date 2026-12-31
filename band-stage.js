// ABOUTME: Bring Alien Band's stars down to four large touch pads.
// ABOUTME: Keep the six-player jam available between rounds and pause when leaving the app.
import {concert,keysFor,songs} from './band.js';
import {backing} from './band-audio.js';

const fingers=['Open','Index','Middle','Ring'];
const shortcuts='DFJK';
const colours=['#ff8499','#ffd357','#63edc3','#86caff'];
const clock=()=>performance.now()/1000;
const lesson=song=>song.pluck?'Pluck':song.string?song.string+' string':'Open strings';
// Left palm facing the player, with the thumb on the right.
const hand=`<svg viewBox="0 0 72 80" id="band-hand" aria-hidden="true">
    <path d="M9 46V28a5 5 0 0 1 10 0v10h3V14a5 5 0 0 1 10 0v22h3V8a5 5 0 0 1 10 0v28h3V15a5 5 0 0 1 10 0v32l6-7q7-5 6 4L58 65Q51 77 34 77Q9 76 9 46Z"/>
    <path data-finger="1" d="M53 15V40" stroke="${colours[1]}"/>
    <path data-finger="2" d="M40 8V38" stroke="${colours[2]}"/>
    <path data-finger="3" d="M27 14V39" stroke="${colours[3]}"/>
</svg>`;
const star='<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6 Q54 6 65 32 L92 36 Q99 38 94 45 L74 64 79 89 Q80 97 72 94 L50 81 27 94 Q20 97 21 89 L26 64 6 45 Q1 38 8 36 L35 32 Q46 6 50 6Z"/></svg>';

export function bandStage(toy,volume,stopChoir) {
    const choir=toy.querySelector('#choir');
    const stage=document.createElement('div');
    stage.id='band-stage';
    stage.innerHTML=`<header>
        <button id="band-jam" aria-label="Free play">♫</button>
        <button id="band-title" aria-label="Choose a song"></button>
        <button id="band-pause" aria-label="Pause">Ⅱ</button>
    </header>
    <div id="band-track"></div><span id="band-cue" role="status"></span>
    <div id="band-position" hidden>Set your hand position. Rest your violin on your collarbone, support the neck with your left hand, and anchor your right thumb gently on the corner of the fingerboard.</div>
    <footer><b>★ <output id="band-score"></output></b><div id="band-hint"></div><b id="band-streak"></b></footer>
    <div id="band-curtain" hidden></div>`;
    toy.append(stage);
    const get=id=>stage.querySelector('#band-'+id);
    const track=get('track'),curtain=get('curtain'),title=get('title'),jam=get('jam'),pause=get('pause');
    const sound=backing(volume);
    const events=new AbortController(),opts={signal:events.signal};
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let song,game,keys,lanes,frame,lastNote,selected=0;
    const buttons=()=>[...curtain.querySelectorAll('button')];

    function load(index) {
        cancelAnimationFrame(frame);
        clearTimeout(lastNote);
        sound.stop();
        stopChoir();
        choir.hidden=true;
        selected=index;
        song=songs[index];
        keys=keysFor(song);
        game=concert(song);
        curtain.hidden=true;
        track.inert=false;
        pause.disabled=false;
        title.innerHTML=`${song.string?hand:''}<span>${song.title} ▾<small>${lesson(song)}</small></span>`;
        title.ariaLabel=song.title+' • Choose a song';
        track.innerHTML=keys.map(({name},i)=>{
            const label=song.string?song.string+' string, '+fingers[i]+', '+name:name+' string';
            return `<button data-lane="${i}" aria-keyshortcuts="${shortcuts[i]}" aria-label="${label}" style="--ink:${colours[i]}">
                <img src="toys/singer${[5,0,2,4][i]}.webp" alt="">
                <span class="band-rail"><i class="band-target">${star}</i><em></em>
                    <i class="band-note">${star}</i><i class="band-note">${star}</i><i class="band-note">${star}</i>
                </span>
                <span class="band-key">${song.string?'<b>'+i+'</b> ':''}${name}</span>
            </button>`;
        }).join('');
        lanes=[...track.children].map(button=>({button,stars:button.querySelectorAll('.band-note')}));
        get('hint').innerHTML=song.string?
            `<div class="band-string">${keys.map((key,i)=>`<i style="left:${7+86*key.position/keys[3].position}%;--ink:${colours[i]}">${i}</i>`).join('')}</div><span></span>`:'';
        render(clock());
    }

    function render(now) {
        cancelAnimationFrame(frame);
        if(!curtain.hidden || !choir.hidden) return;
        game.advance(now);
        if(toy.dataset.mode!==game.state) toy.dataset.mode=game.state;
        if(get('score').value!==String(game.hits)) get('score').value=game.hits;
        if(get('streak').textContent!=='×'+game.streak) get('streak').textContent='×'+game.streak;
        if(game.state==='finished') return finish();
        const beat=game.beat(now),target=game.notes[game.index];
        const waiting=game.state==='waiting';
        get('position').hidden=!(song.pluck && waiting && game.index===0);
        if(waiting) {
            sound.stop();
            get('cue').textContent='Tap '+lanes[target.lane].button.ariaLabel+' or press '+shortcuts[target.lane];
        } else {
            if(get('cue').textContent) get('cue').textContent='';
            sound.pulse(beat,song);
        }
        const ready=(target.beat-beat)*song.period<=.36;
        const hint=get('hint');
        if(song.string) {
            const label=hint.querySelector('span');
            const next=fingers[target.lane]+' · '+keys[target.lane].name;
            if(label.textContent!==next) {
                label.textContent=next;
                hint.querySelectorAll('i').forEach((dot,i)=>dot.classList.toggle('lit',i===target.lane));
                title.querySelectorAll('[data-finger]').forEach(finger=>
                    finger.classList.toggle('lit',Number(finger.dataset.finger)===target.lane));
            }
        } else {
            const text=target.phrase??(waiting?'Tap the star':game.hits+' / '+game.notes.length);
            if(hint.textContent!==text) hint.textContent=text;
        }
        lanes.forEach(({button,stars},lane)=>{
            button.classList.toggle('lit',target.lane===lane && ready);
            if(button.ariaCurrent!==String(target.lane===lane)) button.ariaCurrent=String(target.lane===lane);
            let count=0;
            for(let n=game.index;n<game.notes.length;n++) {
                const note=game.notes[n],distance=note.beat-beat;
                if(distance>2.6 || reduced.matches && n>game.index) break;
                if(note.lane!==lane) continue;
                const token=stars[count++];
                if(token.hidden) token.hidden=false;
                token.style.bottom=reduced.matches?'0%':Math.max(0,distance*32)+'%';
                token.style.opacity=n===game.index?'1':'.56';
            }
            for(;count<stars.length;count++) if(!stars[count].hidden) stars[count].hidden=true;
        });
        if(!waiting) frame=requestAnimationFrame(()=>render(clock()));
    }

    function hit(lane) {
        if(!curtain.hidden || !choir.hidden) return;
        const now=clock(),result=game.tap(lane,now);
        const pad=lanes[lane].button;
        if(result) {
            sound.play(keys[lane].hz,song);
            if(!reduced.matches) {
                pad.querySelector('img').animate([
                    {transform:'translateY(-16%) rotate(-8deg)'},{transform:'translateY(0)'}
                ],{duration:320,easing:'ease-out'});
                const burst=pad.querySelector('em');
                burst.textContent=result==='perfect'?'✦ ★ ✦':'★';
                burst.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-125%)'}],
                    {duration:440,easing:'ease-out'});
            }
            pad.querySelector('.band-key').animate([{background:'#fff'},{background:colours[lane]}],{duration:270});
        }
        render(now);
    }
    function reveal(mode,html) {
        cancelAnimationFrame(frame);
        game.pause(clock());
        if(mode!=='finished') sound.stop();
        track.inert=true;
        toy.dataset.mode=mode;
        curtain.innerHTML=html;
        curtain.hidden=false;
        buttons()[0].focus({preventScroll:true});
    }
    function resume() {
        curtain.hidden=true;
        track.inert=false;
        game.resume(clock());
        if(game.state==='playing') sound.start();
        render(clock());
        pause.focus({preventScroll:true});
    }
    function rest() {
        if(!curtain.hidden || !choir.hidden) return;
        reveal('paused',`<div><strong>${song.title}</strong><button id="band-resume" aria-label="Resume">▶</button></div>`);
        get('resume').onclick=resume;
    }
    function finish() {
        // Let the last bowed note ring before giving up media playback.
        pause.disabled=true;
        clearTimeout(lastNote);
        lastNote=setTimeout(sound.stop,600);
        reveal('finished',`<div><strong>★ ${game.hits} / ${game.notes.length}</strong>
            <p>Best streak · ${game.best}</p>
            <button id="band-repeat" aria-label="Play again">↻</button>
            <button id="band-next" aria-label="Next song">▶▶</button></div>`);
        get('repeat').onclick=()=>load(selected);
        get('next').onclick=()=>load((selected+1)%songs.length);
    }
    function choose() {
        reveal('songs',`<div class="band-songs">${songs.map((item,i)=>
            `<button data-song="${i}"><img src="toys/singer${i%6}.webp" alt=""><span>${item.title}
            <small>${lesson(item)}</small></span></button>`).join('')}</div>`);
        buttons().forEach((key,i)=>key.onclick=()=>load(i));
    }
    jam.onclick=()=>{
        const free=choir.hidden;
        if(free) {
            cancelAnimationFrame(frame);
            clearTimeout(lastNote);
            sound.stop();
            game.pause(clock());
            curtain.hidden=true;
            toy.dataset.mode='jam';
        }
        choir.hidden=!free;
        track.hidden=get('hint').parentElement.hidden=free;
        title.hidden=pause.hidden=free;
        jam.ariaLabel=free?'Back to concert':'Free play';
        jam.textContent=free?'←':'♫';
        if(!free) {
            stopChoir();
            resume();
        }
    };
    title.onclick=()=>toy.dataset.mode==='songs'?resume():choose();
    pause.onclick=()=>curtain.hidden?rest():resume();
    track.onpointerdown=event=>{
        const button=event.target.closest('button');
        if(button && event.button===0) hit(Number(button.dataset.lane));
    };
    track.onclick=event=>{
        const button=event.target.closest('button');
        if(button && event.detail===0) hit(Number(button.dataset.lane));
    };
    document.addEventListener('keydown',event=>{
        if(event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.target===volume) return;
        const i=shortcuts.indexOf(event.key.toUpperCase());
        if(i>=0) hit(i);
    },opts);
    document.addEventListener('visibilitychange',()=>{
        if(document.hidden) {
            stopChoir();
            sound.stop();
            rest();
        }
    },opts);
    volume.addEventListener('input',sound.level,opts);
    volume.addEventListener('silence',sound.stop,opts);
    load(0);
    return ()=>{
        events.abort();
        clearTimeout(lastNote);
        cancelAnimationFrame(frame);
        stopChoir();
        sound.close();
        stage.remove();
        delete toy.dataset.mode;
    };
}
