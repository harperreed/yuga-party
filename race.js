// ABOUTME: Run two laps of the orbital circuit in metres, seconds and road half-widths.
// ABOUTME: The camera and the wheel use the same bend and pickup positions.

export const lapLength=540;
function course(seed) {
    // Draw all choices up front so steering and rendering agree at every frame rate.
    function random() {
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        return seed/2**32;
    }
    const pairs=2+Math.floor(random()*3);
    const length=lapLength/pairs;
    const sections=Array.from({length:pairs},()=>({
        split:length*(.43+random()*.14),
        straight:5+random()*10,
        strength:(random()<.5?-1:1)*(.68+random()*.4)
    }));
    function bend(distance) {
        const d=(distance%lapLength+lapLength)%lapLength;
        const {split,straight,strength}=sections[Math.floor(d/length)];
        const x=d%length;
        const first=x<split;
        const offset=first?x:length-x;
        const span=first?split:length-split;
        // Enter and leave each turn with zero slope, including across the finish.
        if (offset<=straight) return 0;
        return (first?strength:-strength)*Math.sin(Math.PI*(offset-straight)/(span-straight))**2;
    }
    const items=[];
    for (let i=0;i<6;i++) {
        const at=30+i*90+Math.floor(random()*6);
        // Reward steering into the bend instead of drifting toward the outside rail.
        const x=(bend(at-20)<0?-1:1)*(.38+random()*.17);
        items.push({at,x,kind:'pad'});
        if (i===5) break;
        // Group stars in threes and leave room to switch lanes at full speed.
        const start=at+31+Math.floor(random()*5);
        const lane=(bend(start-14)<0?-1:1)*(.49+random()*.11);
        for (let j=0;j<3;j++) items.push({at:start+12*j,x:lane,kind:'star'});
    }
    return {bend,items};
}

export function race(seed=Math.floor(Math.random()*2**32)) {
    return {course:course(seed),distance:0,speed:0,x:0,turn:0,stars:0,boost:0,comet:0,place:4,done:false,
        rivals:[-.54,.48,-.12].map((x,i)=>({x,lane:x,distance:5+i*6,speed:0}))};
}

export function advance(s,dt,steer) {
    if (s.done) return;
    const before=s.distance;
    s.boost=Math.max(0,s.boost-dt);
    s.comet=Math.max(0,s.comet-dt);
    s.turn+=(steer-s.turn)*Math.min(1,dt*11);
    const target=s.comet ? 47 : s.boost ? 43 : 26;
    s.speed+=(target-s.speed)*dt*3;
    s.x+=(s.turn*1.84-s.course.bend(before)*.39-s.x*.33)*dt;
    if (Math.abs(s.x)>.94) {
        s.x=Math.sign(s.x)*.88;
        s.turn=0;
        s.speed=Math.max(10,s.speed*.77);
    }
    s.distance+=s.speed*dt;
    const lap=Math.floor(before/lapLength);
    let sound;
    for (const item of s.course.items) {
        const at=lap*lapLength+item.at;
        if (at<=before || at>s.distance) continue;
        if (item.kind==='pad' && Math.abs(s.x-item.x)<.34) {
            s.boost=1.45;
            sound='whistle';
        } else if (item.kind==='star' && Math.abs(s.x-item.x)<.255) {
            s.stars++;
            if (s.stars%3) {
                s.boost=Math.max(s.boost,.55);
                sound='pop';
            } else {
                s.comet=1.8;
                sound='launch';
            }
        }
    }
    s.place=1;
    for (const [i,k] of s.rivals.entries()) {
        // Keep the pack in sight without matching the player's boost speed.
        const gap=Math.max(-11,Math.min(6,(k.distance-before)*.09));
        const pace=27.2+i*2.6+2.1*Math.sin(k.distance*.044+i*2)-gap;
        k.speed+=(pace-k.speed)*dt*2.3;
        k.distance+=k.speed*dt;
        k.x=k.lane+.23*Math.sin(k.distance*.038+i*3);
        if (k.distance>s.distance) s.place++;
    }
    if (s.distance>=2*lapLength) s.done=true;
    return s.done ? 'launch' : lap<Math.floor(s.distance/lapLength) ? 'bell' : sound;
}
