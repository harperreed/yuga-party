// ABOUTME: Grow a speck into a planet collector in a moving patch of world.
// ABOUTME: Keep motion and size gates independent of the screen and drawing rate.

export const levels=[
    'Micro world','Dust cloud','Sugar bowl','Picnic','Snack time','Toy box',
    'Playground','Little town','City lights','High hills','Islands','Blue planet','Moon belt','Solar system'
];
const prizes=[
    'Molecule','Microbe','Crystal','Protein','Dust','Algae','Pollen','Spore',
    'Sugar','Seed','Thread','Dewdrop','Crumb','Sprinkles','Ladybug','Snail',
    'Cereal','Strawberry','Cookie','Button','Block','Toy car','Duck','Bear',
    'Beach ball','Tricycle','Chair','Arcade','Pine','Car','Truck','House',
    'Barn','Lighthouse','Jet','Tower','Stadium','Bridge','Grove','Castle',
    'Village','Peak','Lake','Volcano','Island','Glacier','Forest','City',
    'Desert','Hurricane','Asteroid','Continent','Rock','Meteor','Comet','Dwarf planet',
    'Moon','Sulphur moon','Ice moon','Red moon','Satellite','Star','Saucer','Rocket'
];
// The nine frames in Space Pilot include the Moon in slot three.
export const planets=[
    {name:'Mercury',art:64,km:4879},{name:'Mars',art:68,km:6779},
    {name:'Venus',art:65,km:12104},{name:'Earth',art:66,km:12742},
    {name:'Neptune',art:72,km:49244},{name:'Uranus',art:71,km:50724},
    {name:'Saturn',art:70,km:116460},{name:'Jupiter',art:69,km:139820}
];
const solar=levels.length-1;
const sizes=[10000,12500,18000,31000,52000,86000,128000,150000,200000];
const quota=i=>i===solar?planets.length:i<3?8:12;
const tau=2*Math.PI;
const opening=[[0,3.1,.55],[-1.75,1.2,.67],[1.8,1.55,.84],[0,5.8,1.54],[-1.1,-2.3,.7],[1.35,-1.8,1.28]];
const orbit=2**solar;

export function measure(m) {
    for(const [unit,factor] of [['km',1000],['m',1],['cm',.01],['mm',.001],['µm',.000001]]) {
        if(m>=factor) return Number((m/factor).toPrecision(3)).toLocaleString('en-US')+' '+unit;
    }
}

export function validTrip(save) {
    if(!save || !Number.isInteger(save.level) || save.level<0 || save.level>solar) return false;
    const {level,count,worlds}=save;
    if(!Number.isInteger(count) || count<0 || !Array.isArray(worlds)) return false;
    if(level!==solar) return count<quota(level) && !worlds.length;
    return count===worlds.length && new Set(worlds).size===count &&
        worlds.every((name,i)=>planets.some(p=>p.name===name && p.km<=sizes[i]));
}

// Rotate the body and its souvenirs about the axle perpendicular to travel.
function tumble(items,dx,dz,radius) {
    const distance=Math.hypot(dx,dz);
    if(!distance) return;
    const u=dx/distance,v=dz/distance;
    const c=Math.cos(distance/radius),s=Math.sin(distance/radius);
    for(const p of items) {
        const forward=p.x*u+p.z*v;
        const delta=(c-1)*forward+s*p.y;
        p.x+=delta*u;
        p.z+=delta*v;
        p.y=c*p.y-s*forward;
    }
}

export class Dustball {
    constructor(save) {
        this.level=this.count=this.x=this.z=this.vx=this.vz=this.time=0;
        this.worlds=[];
        this.axes=[{x:1,y:0,z:0},{x:0,y:1,z:0},{x:0,y:0,z:1}];
        if(validTrip(save)) {
            this.level=save.level;
            this.count=save.count;
            this.worlds=save.worlds.slice();
        }
        const art=save?.art;
        this.stuck=Array.isArray(art) && art.length<=Math.min(this.total,24) &&
            art.every(i=>Number.isInteger(i) && i>=0 && i<=72)?art.map((id,i)=>{
                // Spread the saved prizes back around the shell on a golden spiral.
                const y=(i+.5)*2/art.length-1,r=Math.sqrt(1-y*y);
                return {art:id,x:Math.cos(i*2.4)*r,y,z:Math.sin(i*2.4)*r};
            }):[];
        this.bump=null;
        this.items=[];
        if(!this.space) {
            for(const [x,z,size] of opening) {
                this.items.push({...this.makeItem(size),x:x*this.diameter,z:z*this.diameter});
            }
        }
        if(this.level>=solar-1) this.addPlanets();
        this.fill(true);
    }
    get space() { return this.level===solar; }
    get finished() { return this.space && this.count===planets.length; }
    get goal() { return quota(this.level); }
    get total() {
        let n=this.count;
        for(let i=0;i<this.level;i++) n+=quota(i);
        return n;
    }
    get metres() {
        return this.space?sizes[this.count]*1000:10**(this.level-6+this.count/this.goal);
    }
    // Compress each tenfold change to a doubling on the same continuous ground.
    get scale() { return this.level+this.count/this.goal; }
    get diameter() { return 2**this.scale; }
    get density() { return 58-this.level; }
    save() { return {level:this.level,count:this.count,worlds:this.worlds.slice(),art:this.stuck.map(p=>p.art)}; }
    canTake(item) {
        return item.planet?this.space && item.km<=sizes[this.count]:item.size<=this.diameter;
    }
    nearest() {
        let best,range=Infinity;
        for(const item of this.items) {
            if(!this.canTake(item) || (this.space && !item.planet)) continue;
            const d=Math.hypot(item.x,item.z);
            if(d>=range) continue;
            // Prefer an open line to a prize over one directly behind a wall.
            const blocked=d>0 && this.items.some(p=>{
                if(this.canTake(p)) return false;
                const along=(item.x*p.x+item.z*p.z)/d;
                const t=Math.min(1,along/d);
                return along>0 && Math.hypot(p.x-t*item.x,p.z-t*item.z)<(p.size+this.diameter)*.5;
            });
            const cost=d+(blocked?30*this.diameter:0);
            if(cost<range) { best=item;range=cost; }
        }
        return best;
    }
    addPlanets() {
        // See the planets while gathering moons. They stay put as the ball grows into orbit.
        for(const [i,planet] of planets.entries()) {
            if(this.worlds.includes(planet.name)) continue;
            const angle=i*Math.PI/4;
            const size=orbit*(.56+Math.sqrt(planet.km/72000));
            this.items.push({...planet,planet:true,x:6*orbit*Math.sin(angle),z:6*orbit*Math.cos(angle),size});
        }
    }
    makeItem(ratio) {
        const size=Math.min(orbit*.98,ratio*this.diameter);
        const band=Math.max(0,Math.log2(size)+1);
        const art=band>=13?52+Math.floor(Math.random()*12):Math.floor(band*4);
        return {art,name:prizes[art],size};
    }
    fill(initial=false) {
        if(this.space) return;
        const d=this.diameter;
        // Stream in a mix of sizes beyond the player. Leave room to steer around big ones.
        const target=this.density;
        for(let i=0;this.items.length<target && i<target*4;i++) {
            const large=Math.random()<.26+this.level*.009;
            const item=this.makeItem(large?1.12+Math.random()*1.05:.46+Math.random()*.51);
            const angle=Math.random()*tau;
            const radius=d*Math.sqrt((initial?13:49)+Math.random()*128);
            item.x=radius*Math.sin(angle);
            item.z=radius*Math.cos(angle);
            if(initial && Math.abs(item.x)<1.45*d && item.z>0 && item.z<6*d) continue;
            if(this.items.some(p=>Math.hypot(item.x-p.x,item.z-p.z)<
                .5*(p.size+item.size)+(p.size>d && large?1.35:.36)*d)) continue;
            this.items.push(item);
        }
    }
    stop() { this.vx=this.vz=0; }
    step(dt,x,z) {
        if(this.finished) return;
        this.time+=dt;
        const recoiling=this.bump && this.time-this.bump.time<.09;
        const ease=1-Math.exp(-(recoiling?3:10)*dt);
        const diameter=this.diameter;
        const speed=4.7*diameter/Math.max(1,Math.hypot(x,z));
        this.vx+=(x*speed-this.vx)*ease;
        this.vz+=(z*speed-this.vz)*ease;
        let dx=this.vx*dt,dz=this.vz*dt;
        // Resolve contact before moving the ground or spinning the ball.
        for(const item of this.items) {
            if(this.canTake(item)) continue;
            const radius=(diameter+item.size)/2;
            const nx=item.x-dx,nz=item.z-dz;
            const distance=Math.hypot(nx,nz);
            if(distance>=radius || !distance) continue;
            const u=nx/distance,v=nz/distance;
            dx-=(radius-distance)*u;
            dz-=(radius-distance)*v;
            const into=this.vx*u+this.vz*v;
            if(into<=0) continue;
            const impact=into>diameter;
            const bounce=impact?1.55:1;
            this.vx-=bounce*into*u;
            this.vz-=bounce*into*v;
            if(this.bump?.item!==item || (impact && this.time-this.bump.time>.55)) {
                this.bump={item,time:this.time};
            }
        }
        this.x+=dx;
        this.z+=dz;
        tumble(this.axes,dx,dz,diameter/2);
        if(this.stuck.length) tumble(this.stuck,dx,dz,diameter/2);
        let picked;
        for(let i=this.items.length-1;i>=0;i--) {
            const item=this.items[i];
            item.x-=dx;
            item.z-=dz;
            const distance=Math.hypot(item.x,item.z);
            if(!item.planet && (distance>15*diameter || item.size<.23*diameter)) {
                this.items.splice(i,1);
                continue;
            }
            if(distance<=(item.size+diameter)*.46 && this.canTake(item)) picked??=item;
        }
        if(this.items.length && this.items.length<this.density) this.fill();
        if(!picked) return;
        const angle=Math.atan2(picked.z,picked.x);
        this.stuck.push({art:picked.art,x:.97*Math.cos(angle),z:.97*Math.sin(angle),y:-.24});
        if(this.stuck.length>24) this.stuck.shift();
        this.items.splice(this.items.indexOf(picked),1);
        if(picked.planet) this.worlds.push(picked.name);
        else if(this.space) return picked;
        this.count++;
        if(this.finished) this.stop();
        else if(this.count===this.goal) {
            this.level++;
            this.count=0;
            if(this.level===solar-1) this.addPlanets();
        }
        return picked;
    }
}
