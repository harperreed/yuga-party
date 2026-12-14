// ABOUTME: Run two laps of the orbital circuit in metres, seconds and road half-widths.
// ABOUTME: The camera and the wheel use the same bend and pickup positions.

export const lapLength=540;
export const bend = d => .85*Math.sin(d*4*Math.PI/lapLength)+.32*Math.sin(d*6*Math.PI/lapLength);
export const items = [
    [34,.5,'pad'],[68,-.46],[81,-.46],[94,-.46],[128,.28,'pad'],
    [166,.58],[179,.58],[192,.58],[222,-.55,'pad'],[257,0],[270,0],[283,0],
    [310,.5,'pad'],[350,-.54],[363,-.54],[376,-.54],[408,.12,'pad'],
    [448,.6],[461,.6],[474,.6],[504,-.32,'pad']
].map(([at,x,kind='star'])=>({at,x,kind}));

export function race() {
    return {distance:0,speed:0,x:0,turn:0,stars:0,boost:0,comet:0,place:4,done:false,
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
    s.x+=(s.turn*1.84-bend(before)*.39-s.x*.33)*dt;
    if (Math.abs(s.x)>.94) {
        s.x=Math.sign(s.x)*.88;
        s.turn=0;
        s.speed=Math.max(10,s.speed*.77);
    }
    s.distance+=s.speed*dt;
    const lap=Math.floor(before/lapLength);
    let sound;
    for (const item of items) {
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
