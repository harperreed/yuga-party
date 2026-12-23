// ABOUTME: Fly three lanes of arithmetic meteors and catch stars between waves.
// ABOUTME: Advance the ship, shots and incoming targets on the same game clock.

function draw(pool) {
    return pool.splice(Math.floor(Math.random()*pool.length),1)[0];
}

function question(op,x,y) {
    let a=x,b=y,answer;
    switch (op) {
        case '+': answer=x+y; break;
        case '−': a=x+y; answer=x; break;
        case '×': answer=x*y; break;
        case '÷': a=x*y; answer=x; break;
    }
    const near=[-2,-1,1,2].map(d=>answer+d).filter(n=>n>=0 && n<=100);
    const targets=[draw(near),draw(near)];
    targets.splice(Math.floor(Math.random()*3),0,answer);
    return {a,b,answer,targets};
}

export function mission(op) {
    const questions=[];
    // Use each pair once. Save larger numbers for the second half.
    for (const start of [1,6]) {
        const pairs=[];
        for (let y=start;y<start+5;y++) {
            for (let x=1;x<=y;x++) pairs.push([x,y]);
        }
        for (let i=0;i<4;i++) questions.push(question(op,...draw(pairs)));
    }
    return {op,questions,phase:'ready',lane:1,x:1,progress:0,bolt:null,broken:[],
        lives:3,solved:0,stars:Math.random()<.5 ? [2,0,1] : [0,2,1],star:0,caught:0};
}

export function steer(run,direction) {
    if (run.phase==='ready') run.phase='wave';
    run.lane=Math.max(0,Math.min(2,run.lane+direction));
}

export function fire(run,lane=run.lane) {
    if (run.phase==='ready') run.phase='wave';
    if (run.phase!=='wave' || run.bolt || run.broken.includes(lane)) return;
    run.lane=lane;
    run.bolt={lane,y:1};
}

export function advance(run,dt) {
    if (['ready','won','lost'].includes(run.phase)) return;
    // Finish lining up before firing, even on a quick steer and shoot.
    const aim=run.bolt?.y===1 ? run.bolt.lane : run.lane;
    run.x+=Math.sign(aim-run.x)*Math.min(Math.abs(aim-run.x),dt*6);
    if (run.phase==='hit' || run.phase==='miss') {
        run.delay-=dt;
        if (run.delay>0) return;
        if (!run.lives) run.phase='lost';
        else if (run.solved===run.questions.length) run.phase='won';
        else {
            run.phase=run.phase==='hit' && run.solved===run.questions.length/2 ? 'bonus' : 'wave';
            run.progress=0;
            run.broken=[];
        }
        return;
    }
    if (run.phase==='bonus') {
        run.progress+=dt/1.65;
        if (run.progress<1) return;
        if (Math.abs(run.x-run.stars[run.star])<.45) {
            run.caught++;
            run.lives=Math.min(3,run.lives+1);
        }
        run.progress=0;
        if (++run.star===run.stars.length) run.phase='wave';
        return;
    }
    run.progress=Math.min(1,run.progress+dt/(14-run.solved*.8));
    if (run.bolt) {
        const shot=run.bolt;
        if (shot.y===1 && run.x!==shot.lane) return;
        shot.y-=dt*3.7;
        if (shot.y>run.progress) return;
        run.bolt=null;
        const q=run.questions[run.solved];
        if (q.targets[shot.lane]===q.answer) {
            run.phase='hit';
            run.solved++;
            run.delay=.78;
            return;
        }
        run.broken.push(shot.lane);
        if (--run.lives) {
            run.progress=Math.max(0,run.progress-.18);
            return;
        }
    } else if (run.progress===1) run.lives--;
    else return;
    run.phase='miss';
    run.delay=1.1;
}

export function starSums(toy,sound) {
    const get=selector=>toy.querySelector(selector);
    const rocks=[...toy.querySelectorAll('.rock')];
    const modes=[...toy.querySelectorAll('.sum-hud button')];
    const lives=get('#lives'), solved=get('#solved'), equation=get('#equation'), tip=get('#sum-tip');
    const pilot=get('img'), bolt=get('#bolt'), star=get('#bonus-star');
    const pause=get('#sum-pause'), again=get('#sum-again'), zap=get('#zap');
    const events=new AbortController();
    const options={signal:events.signal};
    let run,paused,frame,last;
    const lane=x=>(18+32*x)+'%';
    function position() {
        pilot.style.left=lane(run.x);
        tip.classList.toggle('high',run.progress>.14 && again.hidden);
        if (run.phase==='bonus') {
            star.style.left=lane(run.stars[run.star]);
            star.style.top=run.progress*100+'%';
        } else {
            for (const [i,rock] of rocks.entries()) {
                rock.style.top=run.progress*100+'%';
                rock.classList.toggle('aim',i===run.lane);
            }
        }
        bolt.hidden=!run.bolt || run.bolt.y===1;
        if (!bolt.hidden) {
            bolt.style.left=lane(run.bolt.lane);
            bolt.style.top=run.bolt.y*100+'%';
        }
    }
    function paint() {
        const {phase,op,broken}=run;
        const done=phase==='won' || phase==='lost';
        const bonus=phase==='bonus';
        const hit=phase==='hit';
        const q=run.questions[run.solved-Number(hit)];
        toy.dataset.phase=phase;
        toy.classList.toggle('paused',paused);
        pause.ariaPressed=String(paused);
        pause.ariaLabel=paused?'Resume':'Pause';
        pause.textContent=paused?'▶':'Ⅱ';
        pause.disabled=done || phase==='ready';
        for (const mode of modes) mode.ariaPressed=String(mode.textContent===op);
        again.hidden=!done;
        get('.sum-keys').hidden=done;
        zap.disabled=paused || bonus || phase==='miss' || hit;
        zap.textContent=bonus?'★ '+run.caught+'/'+run.stars.length:'Zap!';
        solved.textContent=run.solved+'/'+run.questions.length;
        lives.textContent='♥'.repeat(run.lives);
        lives.ariaLabel=run.lives+' hearts';
        star.hidden=!bonus;
        for (const [i,rock] of rocks.entries()) {
            rock.hidden=done || bonus || broken.includes(i);
            if (rock.hidden) continue;
            rock.disabled=zap.disabled;
            rock.textContent=q.targets[i];
            rock.classList.toggle('hit',hit && q.targets[i]===q.answer);
        }
        let prompt='';
        if (done) {
            equation.textContent=phase==='won'?'Mission complete!':'Out of hearts';
            prompt=run.solved+' solved · '+run.caught+' bonus '+(run.caught===1?'star':'stars');
            again.focus({preventScroll:true});
        } else if (bonus) {
            equation.textContent='Catch the stars!';
        } else {
            equation.textContent=q.a+' '+op+' '+q.b+' = '+(hit || phase==='miss'?q.answer:'?');
            if (phase==='ready') prompt='Tap an asteroid to zap it!';
            else if (phase==='miss') prompt='Try again!';
            else if (hit) prompt=run.solved===run.questions.length/2?'Star rush!':'Direct hit!';
            else if (broken.length) prompt=q.targets[broken.at(-1)]<q.answer?'Try a bigger number!':'Try a smaller number!';
        }
        tip.textContent=paused?'Paused':prompt;
        tip.hidden=!tip.textContent;
        position();
    }
    function tick(time) {
        const {phase,lives,star,caught}=run;
        advance(run,Math.max(0,Math.min(.05,(time-last)/1000)));
        last=time;
        if (phase!==run.phase || lives!==run.lives || star!==run.star) {
            if (lives>run.lives) sound('drum');
            else if (run.phase==='won') sound('launch');
            else if (run.phase==='hit') sound('pop');
            else if (run.caught>caught) sound('bell');
            paint();
        } else position();
        if (again.hidden) frame=requestAnimationFrame(tick);
    }
    function resume() {
        last=performance.now();
        frame=requestAnimationFrame(tick);
    }
    function start(op) {
        cancelAnimationFrame(frame);
        run=mission(op);
        paused=false;
        paint();
    }
    function togglePause() {
        if (pause.disabled) return;
        paused=!paused;
        if (paused) cancelAnimationFrame(frame);
        else resume();
        paint();
    }
    function action(direction,target=run.lane) {
        if (paused || !again.hidden) return;
        const ready=run.phase==='ready';
        if (direction) steer(run,direction);
        else if (!run.bolt) {
            fire(run,target);
            if (run.bolt) sound('snap');
        }
        if (ready) {
            paint();
            resume();
        }
    }
    for (const mode of modes) mode.addEventListener('click',()=>{
        if (mode.textContent!==run.op) start(mode.textContent);
    },options);
    for (const button of toy.querySelectorAll('[data-move]')) {
        button.addEventListener('click',()=>action(Number(button.dataset.move)),options);
    }
    for (const [i,rock] of rocks.entries()) {
        rock.addEventListener('click',()=>action(0,i),options);
    }
    zap.addEventListener('click',()=>action(0),options);
    pause.addEventListener('click',togglePause,options);
    again.addEventListener('click',()=>{
        start(run.op);
        zap.focus({preventScroll:true});
    },options);
    document.addEventListener('keydown',e=>{
        if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return;
        if (e.key==='p') togglePause();
        else if (e.key==='ArrowLeft' || e.key==='ArrowRight') action(e.key==='ArrowLeft'?-1:1);
        else if (e.key===' ' && again.hidden && !paused) {
            if (rocks.includes(e.target) && e.target.matches(':focus-visible')) return;
            action(0);
        }
        else return;
        e.preventDefault();
    },options);
    document.addEventListener('visibilitychange',()=>{
        if (document.hidden && !paused) togglePause();
    },options);
    start('+');
    return ()=>{
        events.abort();
        cancelAnimationFrame(frame);
    };
}
