// ABOUTME: Make the story sounds locally with short Web Audio envelopes.
// ABOUTME: Each voice stops itself so overlapping taps can ring out together.

export function play(audio, sound) {
    const now = audio.currentTime;
    function note(type, pitch, endPitch, delay, length, volume) {
        const voice = audio.createOscillator();
        const level = audio.createGain();
        const start = now + delay;
        voice.type = type;
        voice.frequency.setValueAtTime(pitch, start);
        voice.frequency.exponentialRampToValueAtTime(endPitch, start + length);
        level.gain.setValueAtTime(0, start);
        level.gain.linearRampToValueAtTime(volume, start + 0.012);
        level.gain.exponentialRampToValueAtTime(0.0001, start + length);
        voice.connect(level).connect(audio.destination);
        voice.start(start);
        voice.stop(start + length);
    }

    if (sound === 'bell') {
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
