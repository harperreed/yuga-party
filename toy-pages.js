// ABOUTME: Turn the desktop's toy pages with picture keys, swipes or a keyboard.
// ABOUTME: Keep a swipe across a toy from launching it on release.

export function pageGesture(start, end) {
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    if (Math.hypot(dx, dy) < 12) return 'tap';
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return 'drag';
    return dx < 0 ? 'next' : 'previous';
}

export function toyPages(space) {
    const pages = [...space.querySelectorAll('.toy-page')];
    const dots = [...space.querySelectorAll('#toy-pages .dot')];
    function show(index) {
        pages.forEach((page, i) => {
            page.hidden = i !== index;
            dots[i].ariaCurrent = i === index ? 'page' : 'false';
        });
    }
    function turn(direction) {
        const index = pages.findIndex(page => !page.hidden);
        const step = direction === 'next' ? 1 : -1;
        show((index + step + pages.length) % pages.length);
    }

    dots.forEach((dot, index) => dot.onclick = () => show(index));
    space.querySelector('#next-toys').onclick = () => turn('next');
    space.querySelector('#previous-toys').onclick = () => turn('previous');
    space.onkeydown = event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const slot = [...space.querySelectorAll('.toy-page:not([hidden]) button')].indexOf(event.target);
        turn(event.key === 'ArrowRight' ? 'next' : 'previous');
        const toys = space.querySelectorAll('.toy-page:not([hidden]) button');
        if (slot >= 0) toys[Math.min(slot, toys.length - 1)].focus();
    };

    let start, dragged;
    space.onpointerdown = event => {
        if (!event.isPrimary || event.button !== 0) return;
        start = event;
        dragged = false;
        event.target.setPointerCapture(event.pointerId);
    };
    space.onpointermove = event => {
        if (start?.pointerId === event.pointerId && pageGesture(start, event) !== 'tap') dragged = true;
    };
    space.onpointercancel = event => {
        if (start?.pointerId === event.pointerId) start = null;
    };
    space.onpointerup = event => {
        if (start?.pointerId !== event.pointerId) return;
        const gesture = pageGesture(start, event);
        start = null;
        if (gesture !== 'tap') dragged = true;
        if (gesture === 'next' || gesture === 'previous') turn(gesture);
    };
    space.addEventListener('click', event => {
        if (dragged && event.detail) event.stopPropagation();
    }, true);

    return button => show(pages.indexOf(button.parentElement));
}
