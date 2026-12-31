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
const opening=[[0,3.1],[-1.75,1.2],[1.8,1.55],[-3.1,5.5],[-1.1,-2.3],[1.35,-1.8]];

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
        this.populate();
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
    // The camera pulls back as the ball grows. Distances use local scene units.
    get diameter() { return 1+1.25*this.count/this.goal; }
    save() { return {level:this.level,count:this.count,worlds:this.worlds.slice(),art:this.stuck.map(p=>p.art)}; }
    canTake(item) {
        return item.planet?item.km<=sizes[this.count]:item.size<=this.diameter;
    }
    nearest() {
        let best,range=Infinity;
        for(const item of this.items) {
            if(!this.canTake(item)) continue;
            const d=Math.hypot(item.x,item.z);
            if(d<range) { best=item;range=d; }
        }
        return best;
    }
    populate() {
        this.items=[];
        if(this.space) {
            for(const [i,planet] of planets.entries()) {
                if(this.worlds.includes(planet.name)) continue;
                const [x,z]=[[0,3.2],[-3,5],[3,5],[1,8],[-5,-2],[5,-2],[-6,9],[7,9]][i];
                this.items.push({...planet,planet:true,x,z,size:.65+Math.sqrt(planet.km/20000)});
            }
            return;
        }
        for(let i=0;i<80;i++) {
            const item=this.makeItem(i%8===3?3:i%3);
            if(i<opening.length) [item.x,item.z]=opening[i];
            else this.place(item,false);
            this.items.push(item);
        }
    }
    makeItem(kind) {
        let art=this.level*4+kind;
        if(this.level===12) art=52+Math.floor(Math.random()*12);
        if(this.level===11 && Math.random()<.5) art+=4;
        const size=[.48,.69,.91,1.55][kind]*(.93+.14*Math.random());
        return {art,name:prizes[art],size};
    }
    place(item,edge) {
        for(let i=0;i<14;i++) {
            const angle=Math.random()*tau;
            const radius=edge?11.4:Math.sqrt(11+Math.random()*118);
            item.x=radius*Math.sin(angle);
            item.z=radius*Math.cos(angle);
            if(!this.items.some(p=>p!==item && Math.hypot(item.x-p.x,item.z-p.z)<.61*(p.size+item.size))) break;
        }
    }
    stop() { this.vx=this.vz=0; }
    step(dt,x,z) {
        if(this.finished) return;
        this.time+=dt;
        const ease=1-Math.exp(-10*dt);
        const speed=(3.7+this.diameter)/Math.max(1,Math.hypot(x,z));
        this.vx+=(x*speed-this.vx)*ease;
        this.vz+=(z*speed-this.vz)*ease;
        const dx=this.vx*dt,dz=this.vz*dt;
        this.x+=dx;
        this.z+=dz;
        tumble(this.axes,dx,dz,this.diameter/2);
        if(this.stuck.length) tumble(this.stuck,dx,dz,this.diameter/2);
        let picked;
        for(const item of this.items) {
            item.x-=dx;
            item.z-=dz;
            const distance=Math.hypot(item.x,item.z);
            if(distance>12) {
                if(item.planet) {
                    // Bring distant planets back ahead without losing any of the eight.
                    item.x*=-.75;
                    item.z*=-.75;
                } else this.place(item,true);
                continue;
            }
            if(distance>(item.size+this.diameter)*.48) continue;
            if(this.canTake(item)) {
                picked??=item;
            } else {
                const a=Math.atan2(item.z,item.x)+.64;
                const r=(item.size+this.diameter)*.5+.75;
                item.x=Math.cos(a)*r;
                item.z=Math.sin(a)*r;
                this.bump={item,time:this.time};
            }
        }
        if(!picked) return;
        const angle=Math.atan2(picked.z,picked.x);
        this.stuck.push({art:picked.art,x:.97*Math.cos(angle),z:.97*Math.sin(angle),y:-.24});
        if(this.stuck.length>24) this.stuck.shift();
        this.items.splice(this.items.indexOf(picked),1);
        if(picked.planet) this.worlds.push(picked.name);
        this.count++;
        if(this.finished) this.stop();
        else if(this.count===this.goal) {
            this.level++;
            this.count=0;
            this.stuck=this.stuck.slice(-5);
            this.bump=null;
            this.populate();
        } else if(!this.space) {
            const fresh=this.makeItem(Math.floor(Math.random()*4));
            this.place(fresh,true);
            this.items.push(fresh);
        }
        return picked;
    }
}
