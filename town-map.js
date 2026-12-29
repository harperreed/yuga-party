// ABOUTME: Navigate Tiny Town without painting lots or recording edits.
// ABOUTME: Anchor zoom to the fingers and keep the city inside the glass.

const middle={x:.5,y:.5};
const full={...middle,zoom:1};

// Coordinates are fractions of the viewport. Preserve the world point under "from".
export function moveMap(view,from,to,scale) {
    const zoom=Math.max(1,Math.min(4,scale));
    const edge=.5/zoom;
    function axis(key) {
        const point=view[key]+(from[key]-.5)/view.zoom-(to[key]-.5)/zoom;
        return Math.max(edge,Math.min(1-edge,point));
    }
    return {x:axis('x'),y:axis('y'),zoom};
}

export function mapControls(board,bar,focus,visit,explore) {
    const world=board.querySelector('#town-world');
    const plus=bar.querySelector('#map-in'),minus=bar.querySelector('#map-out');
    const fingers=new Map();
    let camera=full,dragged=false,pressed,anchor;

    function show(view) {
        camera=view;
        const {x,y,zoom}=view;
        world.style.transform=`translate(${(0.5-x*zoom)*100}%,${(0.5-y*zoom)*100}%) scale(${zoom})`;
        world.style.setProperty('--pin-scale',1/Math.sqrt(zoom));
        plus.disabled=zoom===4;
        minus.disabled=zoom===1;
        if (zoom>1) focus(view);
    }
    function point(e) {
        const r=board.getBoundingClientRect();
        return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
    }
    function gesture() {
        const [a,b]=fingers.values();
        if (!b) return {point:point(a),span:0};
        return {
            point:point({clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2}),
            span:Math.max(1,Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY))
        };
    }
    function cancel() {
        fingers.clear();
        board.classList.remove('dragging');
    }
    function capture(e) {
        fingers.set(e.pointerId,e);
        board.setPointerCapture(e.pointerId);
    }
    function down(e) {
        if (e.button!==0 || fingers.size>=2) return;
        if (!fingers.size) {
            dragged=false;
            pressed=e.target.closest('[data-lot]')?.dataset.lot;
            anchor=e;
        } else dragged=true;
        capture(e);
    }
    function move(e) {
        if (!fingers.has(e.pointerId)) return;
        if (!dragged && Math.hypot(e.clientX-anchor.clientX,e.clientY-anchor.clientY)<7) return;
        const before=gesture();
        dragged=true;
        board.classList.add('dragging');
        fingers.set(e.pointerId,e);
        const after=gesture();
        if (!after.span && camera.zoom===1) {
            // When everything fits, slide the gold selection instead of the paper.
            focus(after.point);
        } else {
            const scale=after.span?camera.zoom*after.span/before.span:camera.zoom;
            show(moveMap(camera,before.point,after.point,scale));
        }
    }
    function up(e) {
        if (e.type==='lostpointercapture' && e.target!==board) return;
        if (!fingers.has(e.pointerId)) return;
        if (e.type!=='pointerup') dragged=true;
        else if (!dragged) move(e);
        fingers.delete(e.pointerId);
        if (fingers.size) return;
        cancel();
        if (!dragged && pressed!==undefined) visit(Number(pressed));
    }
    function zoom(scale) {
        cancel();
        const center=camera.zoom===1?{...focus(),zoom:1}:camera;
        show(moveMap(center,middle,middle,scale));
    }
    plus.onclick=()=>zoom(camera.zoom*2);
    minus.onclick=()=>zoom(camera.zoom/2);
    bar.querySelector('#map-center').onclick=()=>{
        cancel();
        show({...middle,zoom:2});
    };
    board.addEventListener('wheel',e=>{
        if (!e.deltaY || (bar.hidden && !e.ctrlKey)) return;
        e.preventDefault();
        // Trackpads send a pinch as a wheel event with Control held.
        if (bar.hidden) show(explore());
        cancel();
        const at=point(e);
        const delta=e.deltaY*(e.deltaMode===0?1:32);
        show(moveMap(camera,at,at,camera.zoom*Math.pow(2,-delta/240)));
    },{passive:false});
    board.onpointermove=move;
    board.onpointerup=board.onpointercancel=board.onlostpointercapture=up;
    function pinch(first,second) {
        show(explore());
        dragged=true;
        capture(first);
        capture(second);
    }
    return {down,cancel,pinch,reset(){
        cancel();
        show(full);
    }};
}
