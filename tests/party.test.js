// ABOUTME: Test the story, sound synthesis and replay in a real browser.
// ABOUTME: Render audio offline so the tests can check samples without speakers.

const frame = document.querySelector('iframe');
const results = document.querySelector('#results');
const checks = [];
function check(value, label) {
    if (!value) throw new Error(label);
    checks.push(label);
}

async function run() {
    const doc = frame.contentDocument;
    const find = selector => doc.querySelector(selector);
    const tap = selector => find(selector).click();
    const lastLine = 'おやすみ、Universe。 またあしたね。';
    check(find('#start')?.offsetWidth, 'Cover offers a launch button');
    tap('#sound');
    check(find('#sound').ariaPressed === 'false', 'Sound turns off');
    tap('#start');
    for (const sound of ['bell', 'moo', 'crunch']) {
        check(find('[data-play]')?.dataset.play === sound, 'Discover ' + sound);
        tap('[data-play]');
        check(find('#echo').textContent, 'Muted ' + sound + ' still gives visual feedback');
        tap('#next');
    }
    check(doc.querySelectorAll('[data-play]').length === 3, 'The party combines all three sounds');
    check(find('#playback')?.disabled, 'An empty song cannot play');
    tap('[data-play="bell"]');
    tap('[data-play="moo"]');
    tap('#playback');
    check(find('#echo').textContent === 'カンカン！', 'Playback starts on the bell');
    await new Promise(resolve => setTimeout(resolve, 520));
    check(find('#echo').textContent === 'モ〜ウ！', 'Playback follows the recorded order');
    tap('#clear');
    check(find('#playback').disabled && !find('#echo').textContent, 'Clear stops playback');
    tap('[data-play="moo"]');
    for (let i = 0; i < 8; i++) tap('[data-play="crunch"]');
    tap('#playback');
    check(find('#echo').textContent === 'パリッ！', 'Only the latest eight taps play');
    tap('#back');
    await new Promise(resolve => setTimeout(resolve, 520));
    check(!find('#echo').textContent, 'Leaving the party stops playback');
    check(find('[data-play]').dataset.play === 'crunch', 'Back returns to Kōfu');
    tap('#next');
    tap('#next');
    check(find('#story').textContent.trim().endsWith(lastLine), 'Yuga whispers the exact ending');
    tap('#replay');
    check(find('#start').offsetWidth && find('#sound').ariaPressed === 'false', 'Replay preserves mute');
    check(doc.documentElement.scrollWidth === frame.clientWidth, 'Phone cover fits');
    const { play } = await import('../music.js');
    for (const sound of ['bell', 'moo', 'crunch', 'launch', 'harp', 'drum', 'whistle', 'mallet', 'accordion', 'horn', 'snap', 'pop', 'drive', 'beep', 'ignition',
        'stamp','radio0','radio1','radio2','radio3','radio4','radio5']) {
        const audio = new OfflineAudioContext(1, 44100 * 2, 44100);
        play(audio, sound);
        const samples = (await audio.startRendering()).getChannelData(0);
        check(samples.some(x => Math.abs(x) > 0.01), sound + ' makes sound');
        check(samples.every(x => Math.abs(x) < 1), sound + ' stays in range');
        check(samples.slice(-4410).every(x => x === 0), sound + ' stops');
    }
}

window.addEventListener('load', async () => {
    try {
        await run();
        results.textContent = checks.length + ' passed\n' + checks.join('\n');
    } catch (error) {
        results.textContent = 'FAIL ' + error.message + '\n' + error.stack;
    }
});
