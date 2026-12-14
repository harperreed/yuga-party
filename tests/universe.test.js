// ABOUTME: Check navigation, play, interrupted actions and sound on the real computer.
// ABOUTME: All interactions use production controls and browser events.

const frame = document.querySelector('iframe');
const results = document.querySelector('#results');
const checks = [];
function check(value, label) {
    if (!value) throw new Error(label);
    checks.push(label);
}

async function run() {
    const doc = frame.contentDocument;
    const get = selector => doc.querySelector(selector);
    const all = selector => [...doc.querySelectorAll(selector)];
    function tap(selector) {
        const button = get(selector);
        if (!button?.offsetWidth) throw new Error('Control not visible: ' + selector);
        button.click();
    }
    const open = app => tap('[data-app="' + app + '"]');
    const home = () => tap('#home');
    check(all('[data-app]').length === 5, 'Desktop offers five toys');
    check(all('[data-app]').every(el => el.offsetWidth >= 44 && el.offsetHeight >= 44), 'Large phone targets');
    tap('#mute');
    check(get('#volume').value === '0', 'Mute turns the knob down');
    open('rocket');
    for (const part of ['nose', 'cabin', 'engine']) {
        const button = get('#' + part);
        const first = button.querySelector('img').src;
        const images = new Set();
        for (let i = 0; i < 3; i++) {
            tap('#' + part);
            images.add(button.querySelector('img').src);
        }
        check(images.size === 3 && button.querySelector('img').src === first, part + ' has three interchangeable pieces');
    }
    tap('#cabin');
    const pilot = get('#cabin img').src;
    tap('#launch');
    check(get('#flight').offsetWidth && get('#flight img.cabin').src === pilot, 'Fly the assembled rocket');
    const star = get('#flight .star');
    check(star?.offsetWidth, 'Fly toward a star');
    star.click();
    check(!star.isConnected, 'Collect a star');
    home();
    check(!get('#flight .star'), 'Landing clears the stars');
    open('rocket');
    check(!get('#flight').offsetWidth && get('#cabin img').src === pilot, 'Home lands the rocket and keeps the pilot');
    tap('#close');
    open('blocks');
    const cell = get('#board button');
    tap('#board button');
    check(cell.ariaPressed === 'true', 'Place a brick');
    tap('#undo');
    check(cell.ariaPressed === 'false', 'Undo the brick');
    tap('#board button');
    home();
    open('blocks');
    check(cell.ariaPressed === 'true', 'Construction survives app switching');
    home();
    open('band');
    check(all('#choir button').length === 6, 'Six alien instruments');
    tap('#choir button');
    check(get('#choir button').ariaPressed === 'true', 'Start a singer');
    home();
    check(get('#choir button').ariaPressed === 'false', 'Home silences the band');
    open('whale');
    tap('#whale');
    const bubbles = all('.bubble').length;
    check(bubbles > 1, 'The whale blows bubbles');
    tap('.bubble');
    check(all('.bubble').length < bubbles, 'Pop a bubble');
    home();
    check(!get('.bubble'), 'Home clears the bubbles');
    open('story');
    await new Promise(resolve => get('#book').addEventListener('load', resolve, { once: true }));
    check(get('#book').contentDocument.querySelector('#start').offsetWidth, 'Open the bedtime book');
    const story = get('#book').contentDocument;
    check(!story.querySelector('#sound').offsetWidth, 'One volume control in Story Time');
    story.querySelector('#start').click();
    story.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape'}));
    check(get('#desktop').offsetWidth, 'Escape returns from the story');
    tap('#surprise');
    check(get('#window').offsetWidth, 'The dice opens a toy');
    tap('#power');
    check(!get('#desktop').offsetWidth && !get('#window').offsetWidth, 'Sleep closes the active app');
    tap('#power');
    check(get('#desktop').offsetWidth && get('#volume').value === '0', 'Wake without changing the volume');
    tap('#mute');
    check(Number(get('#volume').value) > 0, 'Restore volume');
}

window.addEventListener('load', async () => {
    try {
        await run();
        results.textContent = checks.length + ' passed\n' + checks.join('\n');
    } catch (error) {
        results.textContent = 'FAIL ' + error.message + '\n' + error.stack;
    }
});
