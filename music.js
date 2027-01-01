// ABOUTME: Make the story sounds locally with short Web Audio envelopes.
// ABOUTME: Each voice stops itself so overlapping taps can ring out together.

export function play(audio, sound, gain = 1) {
    const now = audio.currentTime;
    function note(type, pitch, endPitch, delay, length, volume) {
        const voice = audio.createOscillator();
        const level = audio.createGain();
        const start = now + delay;
        voice.type = type;
        voice.frequency.setValueAtTime(pitch, start);
        voice.frequency.exponentialRampToValueAtTime(endPitch, start + length);
        level.gain.setValueAtTime(0, start);
        level.gain.linearRampToValueAtTime(volume * gain, start + 0.012);
        level.gain.exponentialRampToValueAtTime(0.0001, start + length);
        voice.connect(level).connect(audio.destination);
        voice.start(start);
        voice.stop(start + length);
    }

    const voices = {
        drive: ['square', 140, 66, .09], beep: ['square', 880, 880, .12],
        harp: ['sine', 659, 659, .64], drum: ['sine', 160, 44, .35],
        whistle: ['sine', 780, 832, .35], mallet: ['triangle', 988, 988, .32],
        accordion: ['triangle', 330, 330, .68], horn: ['triangle', 392, 440, .41],
        snap: ['triangle', 800, 150, .09], pop: ['sine', 330, 1440, .18]
    };
    if (voices[sound]) {
        const [type, pitch, endPitch, length] = voices[sound];
        note(type, pitch, endPitch, 0, length, sound === 'drum' ? .29 : type === 'square' ? .035 : .135);
        if (sound === 'accordion') note(type, 494, 494, 0, length, .09);
        return;
    }
    if (sound === 'stamp') {
        note('square', 145, 38, 0, .14, .08);
        note('triangle', 980, 980, .12, .36, .14);
    } else if (/^pop[0-7]$/.test(sound)) {
        const pitches = [523, 587, 659, 784, 880, 1047, 1175, 1319];
        const hz = pitches[Number(sound.at(-1))];
        note('sine', hz * .76, hz * 1.18, 0, .15, .14);
        note('triangle', hz * 2, hz * 2.15, .02, .11, .035);
    } else if (/^radio[0-5]$/.test(sound)) {
        const station=Number(sound.at(-1));
        const motif=[[0,4,7,11,7,4],[0,7,12,9,7,4],[12,11,7,4,2,0],
            [0,0,7,0,12,0],[0,3,5,10,12,15],[12,7,0,2,7,12]][station];
        motif.forEach((step,i)=>{
            const hz=220*2**((step+station)/12);
            note('triangle',hz,hz,i*.19,.65,.15);
            note('sine',hz*2,hz*2,i*.19+.1,.49,.04);
        });
    } else if (sound === 'ignition') {
        note('square', 440, 880, 0, .14, .042);
        note('triangle', 76, 240, .09, 1.62, .17);
        note('sawtooth', 55, 124, .09, 1.23, .06);
        note('triangle', 110, 49, .32, 1.46, .11);
    } else if (sound === 'bell') {
        for (const delay of [0, .24]) {
            note('sine', 988, 988, delay, .68, .18);
            note('sine', 1983, 1983, delay, .32, .045);
        }
    } else if (sound === 'moo') {
        for (const harmonic of [1, 2, 3]) {
            note('triangle', 135 * harmonic, 208 * harmonic, 0, .52, .13 / harmonic);
            note('triangle', 180 * harmonic, 92 * harmonic, .16, 1.32, .19 / harmonic);
        }
    } else if (sound === 'crunch') {
        for (const delay of [0, .045, .17, .21]) {
            note('triangle', 620, 98, delay, .115, .2);
            note('sawtooth', 2500, 145, delay, .065, .065);
        }
    } else if (sound === 'launch') {
        [392, 494, 587, 784, 988].forEach((pitch, i) => {
            note('sine', pitch, pitch, i * .105, .7, .16);
        });
    }
}
