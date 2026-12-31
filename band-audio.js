// ABOUTME: Give the player's violin a bowed attack over a soft drum and bass pulse.
// ABOUTME: Schedule each pulse from the same beat used for the falling stars.

function tone(bus,hz,start,length,level,end=hz,plucked=false) {
    const audio=bus.context,osc=audio.createOscillator(),gain=audio.createGain();
    osc.frequency.setValueAtTime(hz,start);
    if(end!==hz) osc.frequency.exponentialRampToValueAtTime(end,start+length);
    gain.gain.setValueAtTime(0,start);
    const attack=plucked ? .003 : Math.min(.035,length/8);
    gain.gain.linearRampToValueAtTime(level,start+attack);
    if(!plucked) gain.gain.exponentialRampToValueAtTime(level*.6,start+length*.6);
    gain.gain.exponentialRampToValueAtTime(.0001,start+length);
    osc.connect(gain).connect(bus);
    osc.start(start);
    osc.stop(start+length);
}

export function bow(bus,hz) {
    const now=bus.context.currentTime;
    [.19,.11,.065,.038,.031,.014,.008].forEach((level,i)=>tone(bus,hz*(i+1),now,.56-i*.018,level));
}

export function pluck(bus,hz) {
    const now=bus.context.currentTime;
    // Higher harmonics fade first as the string rings out.
    [.42,.19,.1,.06,.035].forEach((level,i)=>{
        const pitch=hz*(i+1);
        tone(bus,pitch,now,.39-i*.056,level,pitch,true);
    });
}

export function backing(volume) {
    let audio,bus,next=0,session;
    function level() {
        if(bus) bus.gain.value=Number(volume.value)/100;
    }
    function stop() {
        bus?.disconnect();
        bus=null;
        next=0;
        if(session?.type==='playback') session.type='auto';
        session=null;
    }
    function start() {
        if(!Number(volume.value)) return;
        try {
            if(navigator.audioSession?.type==='auto') {
                session=navigator.audioSession;
                session.type='playback';
            }
            audio??=new AudioContext();
            if(audio.state!=='running') audio.resume().catch(()=>{ if(audio.state!=='running') stop(); });
            if(!bus) {
                bus=audio.createGain();
                level();
                bus.connect(audio.destination);
            }
        } catch {
            // The visual game still works when a device cannot open its speakers.
            stop();
        }
    }
    function play(hz,song) {
        start();
        if(bus) (song.pluck?pluck:bow)(bus,hz);
    }
    function pulse(beat,song) {
        if(!bus || song.pluck) return;
        // Skip beats lost to a slow frame. Schedule the next subdivision just ahead.
        next=Math.max(next,Math.ceil(2*(beat-.08)));
        while((next/2-beat)*song.period<.10) {
            const time=audio.currentTime+Math.max(0,(next/2-beat)*song.period);
            const root=song.string==='A'?110:146.83;
            if(next%2===0) {
                tone(bus,116,time,.15,.18,43);
                tone(bus,root*(next%8===4?1.5:1),time,.31,.092);
            } else {
                tone(bus,940,time,.055,.038,470);
            }
            next++;
        }
    }
    return {start,play,pulse,level,stop,close(){ stop();audio?.close(); }};
}
