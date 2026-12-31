// ABOUTME: Read aloud with an English voice installed on this device.
// ABOUTME: Let toys share the computer's volume and stop speaking on exit.

export function localReader(volume,listen,options,onReady) {
    const speech=window.speechSynthesis;
    let voice;
    function voices() {
        const available=speech?.getVoices().filter(v=>v.localService && /^en\b/i.test(v.lang)) || [];
        voice=available.find(v=>v.default) || available[0];
        listen.hidden=!voice;
    }
    function quiet() {
        if(voice) speech.cancel();
    }
    function speak(text) {
        if(!voice || !Number(volume.value) || document.hidden) return;
        quiet();
        const line=new SpeechSynthesisUtterance(text);
        line.voice=voice;
        line.lang=voice.lang;
        line.rate=.83;
        line.volume=Number(volume.value)/100;
        speech.speak(line);
    }
    voices();
    speech?.addEventListener('voiceschanged',()=>{
        voices();
        if(voice) onReady?.();
    },options);
    volume.addEventListener('silence',quiet,options);
    options.signal.addEventListener('abort',quiet,{once:true});
    return {quiet,speak};
}
