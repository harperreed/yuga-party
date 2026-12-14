// ABOUTME: Feed DOS mouse, joystick and keyboard input from the glass and a gamepad.
// ABOUTME: Play the guest mixer through the same volume and mute controls as the toys.

export function speaker(adapter) {
    let audio, gain, next=0;
    function enable() {
        if (!window.AudioContext) return;
        if (!audio) {
            audio=new AudioContext();
            gain=audio.createGain();
            gain.connect(audio.destination);
        }
        if (audio.state==='suspended') audio.resume().catch(()=>{});
    }
    window.addEventListener('pointerdown',enable);
    window.addEventListener('keydown',enable);
    window.addEventListener('pagehide',()=>audio?.close());
    function play(samples,rate) {
        if (audio?.state!=='running' || !rate) return;
        const volume=adapter?.ownerDocument.getElementById('volume');
        gain.gain.value=volume?Number(volume.value)/100:0;
        if (!gain.gain.value || next>audio.currentTime+.22 || !samples.some(v=>v)) return;
        const buffer=audio.createBuffer(1,samples.length,rate);
        buffer.copyToChannel(samples,0);
        const source=audio.createBufferSource();
        source.buffer=buffer;
        source.connect(gain);
        next=Math.max(next,audio.currentTime+.025);
        source.start(next);
        next+=buffer.duration;
    }
    return {play};
}

const keys={ArrowUp:265,ArrowDown:264,ArrowLeft:263,ArrowRight:262,Space:32,ControlLeft:341,Enter:257,Escape:256};
export function directions(pad) {
    const pressed=i=>pad.buttons[i]?.pressed;
    return {
        ArrowLeft:pressed(14) || pad.axes[0]<-.45, ArrowRight:pressed(15) || pad.axes[0]>.45,
        ArrowUp:pressed(12) || pad.axes[1]<-.45, ArrowDown:pressed(13) || pad.axes[1]>.45,
        Space:pressed(0),ControlLeft:pressed(1),Enter:pressed(9),Escape:pressed(8)
    };
}

export function controls(canvas,current,joystick) {
    const held=new Set();
    const releases=[];
    const pressedAt=[];
    function mouseButton(index,down) {
        clearTimeout(releases[index]);
        const guest=current();
        if (!guest) return;
        // The BIOS polls button state. Keep quick taps visible for at least one game tick.
        if (down) pressedAt[index]=performance.now();
        const delay=joystick() && !down ? pressedAt[index]+80-performance.now() : 0;
        if (delay>0) releases[index]=setTimeout(()=>guest.sendMouseButton(index,false),delay);
        else guest.sendMouseButton(index,down);
    }
    function stick(key,down) {
        if (['Space','ControlLeft'].includes(key)) {
            mouseButton(key==='Space'?0:1,down);
        } else if (key.startsWith('Arrow')) {
            if (down) held.add(key);
            else held.delete(key);
            const axis=(a,b)=>.5+.49*(Number(held.has(a))-Number(held.has(b)));
            current()?.sendMouseMotion(axis('ArrowRight','ArrowLeft'),axis('ArrowDown','ArrowUp'));
        } else return false;
        return true;
    }
    function press(key,down) {
        if (!joystick() || !stick(key,down)) current()?.sendKeyEvent(keys[key],down);
    }
    const touches=new Map();
    function move(event) {
        const rect=canvas.getBoundingClientRect();
        const unit=n=>Math.min(1,Math.max(0,n));
        current()?.sendMouseMotion(unit((event.clientX-rect.x)/rect.width),unit((event.clientY-rect.y)/rect.height));
    }
    canvas.oncontextmenu=event=>event.preventDefault();
    canvas.onpointermove=move;
    canvas.onpointerdown=event=>{
        canvas.setPointerCapture(event.pointerId);
        canvas.focus();
        move(event);
        const button=event.button===2?1:0;
        mouseButton(button,true);
        touches.set(event.pointerId,()=>mouseButton(button,false));
    };
    for (const button of document.querySelectorAll('#pad button')) {
        button.onpointerdown=event=>{
            button.setPointerCapture(event.pointerId);
            press(button.dataset.key,true);
            touches.set(event.pointerId,()=>press(button.dataset.key,false));
        };
    }
    function end(event) {
        touches.get(event.pointerId)?.();
        touches.delete(event.pointerId);
    }
    window.addEventListener('pointerup',end);
    window.addEventListener('lostpointercapture',end);
    window.addEventListener('pointercancel',end);
    let previous={};
    function release() {
        for (const up of touches.values()) up();
        touches.clear();
        for (const key in previous) if (previous[key]) press(key,false);
        previous={};
        held.clear();
        releases.forEach(clearTimeout);
        if (joystick()) {
            current()?.sendMouseMotion(.5,.5);
            current()?.sendMouseButton(0,false);
            current()?.sendMouseButton(1,false);
        }
    }
    window.addEventListener('blur',release);
    document.querySelector('#disks').addEventListener('click',release);
    function poll() {
        if (!navigator.getGamepads) return;
        if (current() && !document.querySelector('dialog').open && document.hasFocus()) {
            let pad;
            try { pad=Array.from(navigator.getGamepads()).find(Boolean); }
            catch { return; }
            const next=pad?directions(pad):{};
            for (const key in keys) if (!!previous[key]!==!!next[key]) press(key,!!next[key]);
            previous=next;
        }
        requestAnimationFrame(poll);
    }
    poll();
    return {stick,release};
}
