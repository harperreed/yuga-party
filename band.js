// ABOUTME: Match four violin strings or first-position fingers to the concert clock.
// ABOUTME: Hold the next star for a beginner who needs time to catch up.

// Digits are pads from left to right. Dots leave space to listen.
export const songs=[
    {title:'Moon Hop',period:1.05,pattern:'1.2.112.2.1.221.'},
    {title:'Orbit',period:.93,pattern:'112.210.101.232.321.'},
    {title:'Star Skip',period:.82,pattern:'012.212.323.101.012.3210'},
    {title:'Fireflies',string:'D',period:1.08,pattern:'0.1.001.1.0.110.'},
    {title:'Sunbeam',string:'D',period:1,pattern:'012.210.112.020.1210'},
    {title:'Saturn Swing',string:'D',period:.92,pattern:'012.323.211.012.332.1210'},
    {title:'Comet Tail',string:'A',period:1,pattern:'010.120.212.323.210.'},
    {title:'Lift Off',string:'A',period:.8,pattern:'0123.212.321.010.112.332.210.'},
    {title:'Eggs',period:1,pattern:'333222111000',pluck:true,phrases:[
        'Eggs, eggs, eggs.',
        'Flying through the air, air, air.',
        'Landing in the dirt, dirt, dirt.',
        'Rolling on the ground, ground, ground.'
    ]}
];

export function keysFor(song) {
    const open=!song.string, d=song.string==='D';
    const labels=open?['G','D','A','E']:d?['D','E','F♯','G']:['A','B','C♯','D'];
    return labels.map((name,i)=>{
        const semitones=open?7*i-14:(d?-7:0)+[0,2,4,5][i];
        // Distance from the nut as a fraction of the full vibrating string.
        const position=open?0:1-2**(-[0,2,4,5][i]/12);
        return {name,hz:440*2**(semitones/12),position};
    });
}

export function concert(song) {
    const notes=[];
    [...song.pattern].forEach((pad,beat)=>{
        if(pad!=='.') notes.push({beat,lane:Number(pad),phrase:song.phrases?.[Math.floor(beat/3)]});
    });
    let start,pausedAt,misses=0;
    const game={
        notes,state:'waiting',index:0,hits:0,streak:0,best:0,
        beat(now) {
            if(this.state==='waiting') return notes[this.index].beat;
            return ((pausedAt??now)-start)/song.period;
        },
        advance(now) {
            if(this.state!=='playing') return;
            while((this.beat(now)-notes[this.index].beat)*song.period>.36) {
                this.streak=0;
                if(++this.index===notes.length) return this.state='finished';
                if(++misses===2) return this.state='waiting';
            }
        },
        tap(lane,now) {
            this.advance(now);
            if(this.state==='paused' || this.state==='finished') return;
            const target=notes[this.index];
            const offset=Math.abs(this.beat(now)-target.beat)*song.period;
            if(target.lane!==lane || offset>.36) return;
            if(this.state==='waiting') {
                start=now-target.beat*song.period;
                this.state='playing';
            }
            misses=0;
            this.hits++;
            this.best=Math.max(this.best,++this.streak);
            if(++this.index===notes.length) this.state='finished';
            return offset<.14?'perfect':'good';
        },
        pause(now) {
            if(this.state!=='playing') return;
            pausedAt=now;
            this.state='paused';
        },
        resume(now) {
            if(this.state!=='paused') return;
            start+=now-pausedAt;
            pausedAt=undefined;
            this.state='playing';
        }
    };
    return game;
}
