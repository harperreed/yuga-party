// ABOUTME: Play the installed Guide recordings with the computer's volume control.
// ABOUTME: Cancel pending downloads and decodes whenever the reader leaves a page.

import {localReader} from './reader.js';

export function narrator(key,volume,signal) {
    let context,gain,source,request,fallback,previous;
    const session=navigator.audioSession;
    const options={signal};
    function level() {
        if(gain) gain.gain.value=Number(volume.value)/100;
    }
    function stop() {
        request?.abort();
        request=null;
        if(source) source.onended=null;
        source?.stop();
        source=null;
        fallback?.quiet();
        if(previous && session.type==='playback') session.type=previous;
        previous=null;
        key.ariaPressed='false';
        key.ariaLabel='Read aloud';
    }
    async function read(url,text,clip) {
        stop();
        if(!Number(volume.value) || document.hidden || signal.aborted) return;
        const pending=request=new AbortController();
        function finished() {
            if(request!==pending) return;
            source=null;
            stop();
        }
        try {
            // Safari's automatic Web Audio route can fall silent with the ringer off.
            if(session?.type==='auto') {
                previous=session.type;
                session.type='playback';
            }
            if(!context) {
                context=new AudioContext();
                gain=context.createGain();
                gain.connect(context.destination);
            }
            level();
            // Resume in the tap handler. Decode a complete cached file without a media range request.
            const [,response]=await Promise.all([context.resume(),fetch(url,{signal:pending.signal})]);
            if(!response.ok) throw Error('Missing narration');
            const bytes=await response.arrayBuffer();
            if(pending.signal.aborted) return;
            const buffer=await context.decodeAudioData(clip?bytes.slice(...clip):bytes);
            if(pending.signal.aborted) return;
            source=context.createBufferSource();
            source.buffer=buffer;
            source.connect(gain);
            source.onended=finished;
            source.start();
        } catch {
            if(pending.signal.aborted) return;
            fallback??=localReader(volume,null,options);
            if(!fallback.speak(text,finished)) return finished();
        }
        key.ariaPressed='true';
        key.ariaLabel='Stop reading';
    }
    volume.addEventListener('input',level,options);
    volume.addEventListener('silence',stop,options);
    document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); },options);
    signal.addEventListener('abort',()=>{
        stop();
        context?.close();
    },{once:true});
    stop();
    return {read,stop};
}
