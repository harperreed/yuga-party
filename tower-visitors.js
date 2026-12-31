// ABOUTME: Draw a different flying toy for each floor on the way to space.
// ABOUTME: Remix the cast with colours, satellites and tricks on later planets.

const ink='#25204b', gold='#ffdb39', pink='#ff6288', aqua='#63f4ff', green='#80ed69', white='#fff9ed';
const visitors = {
    Bumblebee(d) {
        d.dot(-9,-14,11,15,white); d.dot(10,-14,11,15,white);
        d.dot(0,4,26,18,gold); d.rect(-9,-12,7,32,ink); d.face(10,4);
    },
    Kite(d) {
        d.path('M0 16Q20 24 4 34',pink,4);
        d.path('M0 -30L23 -9L0 23L-23 -9Z',gold);
        d.path('M0 -30L23 -9H0V23L-23 -9H0Z',pink); d.face(0,-6);
    },
    Duck(d) {
        d.dot(0,10,27,15,gold); d.dot(8,-9,16,17,gold);
        d.dot(21,-6,10,5,'#ff792a'); d.dot(11,-13,3,3,ink); d.dot(-9,9,13,7,'#ffaa21');
    },
    'Paper jet'(d) {
        d.path('M-31 -5L32 -23L-2 28L-9 9Z',white);
        d.path('M-9 9L32 -23L-2 16L-15 22Z','#6492ff'); d.face(3,-5);
    },
    'Flying turtle'(d) {
        d.rect(-3,-22,5,16,ink); d.dot(0,-23,25,4,gold);
        for(const x of [-13,10]) d.dot(x,14,7,9,green);
        d.dot(-5,3,23,17,'#039f74'); d.dot(-5,0,12,9,green);
        d.dot(18,3,13,13,green); d.face(18,2);
    },
    'Rainbow cloud'(d) {
        for (const [i,c] of [pink,gold,green,aqua].entries()) d.path('M-25 7Q0 -43 25 7',c,20-i*5);
        d.dot(-17,10,17,13,white); d.dot(19,12,15,10,white); d.face(-17,10);
    },
    'Balloon bear'(d) {
        d.path('M-10 12L-19 -10H19L10 12Z',ink,2); d.dot(0,-15,24,18,pink); d.dot(0,-15,10,18,gold);
        for (const x of [-11,11]) d.dot(x,10,6,6,'#dd8046');
        d.dot(0,18,15,13,'#ffa967'); d.face(0,17);
    },
    'Winged pig'(d) {
        d.path('M-12 5Q-42 -34 -30 0L0 17L30 0Q42 -34 12 5',white);
        d.path('M-20 0V-23L0 -10L20 -23V0',pink); d.dot(0,3,21,19,'#ffafc3');
        d.dot(0,9,12,8,pink); for(const x of [-1,1]) {d.dot(x*9,-3,3,3,ink);d.dot(x*5,9,2,3,ink);}
    },
    'Sky train'(d) {
        d.rect(-29,-17,53,34,pink); d.rect(-25,-13,19,17,aqua); d.rect(0,-13,20,17,aqua);
        d.face(10,-6); d.rect(-34,9,66,6,gold);
        for (const x of [-16,14]) d.dot(x,18,7,7,ink);
    },
    'Rocket penguin'(d) {
        d.flame(); d.path('M0 -20L-31 16L0 4L31 16Z',ink);
        d.dot(0,-5,20,27,ink); d.dot(0,1,15,19,white); d.face(0,-5);
        d.path('M-6 -2H6L0 5Z',gold);
    },
    'Turbo toaster'(d) {
        d.flame(); d.rect(-16,-30,32,22,'#ef9356'); d.rect(-12,-27,24,18,'#ffda85');
        d.rect(-26,-15,52,34,aqua); d.face(0,0); d.rect(22,-5,10,7,pink);
    },
    'Sleepy moon'(d) {
        d.path('M14 -28A30 30 0 1 0 26 15Q-14 14 14 -28',gold);
        d.face(-10,5); d.star(18,-7,9,white);
    },
    Satellite(d) {
        d.rect(-35,-11,70,22,'#6153ca');
        for(let x=-30;x<35;x+=10) d.rect(x,-11,2,22,aqua);
        d.rect(-13,-18,26,36,white); d.dot(0,-22,6,6,pink); d.face(0,0);
    },
    Fishnaut(d) {
        d.dot(1,0,28,28,white); d.dot(1,0,24,24,'#44c7fc');
        d.path('M0 0L-28 -12V12Z',gold); d.dot(5,0,17,13,'#ff9c29'); d.face(8,0);
        d.dot(-6,-16,6,3,white);
    },
    'Candy comet'(d) {
        d.path('M-24 1L-34 -29L19 -2L24 18Z',pink); d.path('M-5 12L-34 -11L5 -7Z',gold);
        d.dot(8,7,20,20,aqua); d.face(8,6);
    },
    'Cosmic pizza'(d) {
        d.path('M-30 -17Q0 -29 30 -17L0 31Z',gold);
        d.path('M-30 -17Q0 -29 30 -17','#df7643',9);
        d.dot(12,-12,6,6,pink); d.dot(-6,10,4,4,pink); d.face(-2,-5);
    },
    'Disco robot'(d) {
        d.rect(-3,-24,6,10,white); d.dot(0,-25,6,6,pink);
        d.rect(-31,-8,62,19,gold); d.rect(-24,-16,48,36,aqua);
        d.rect(-18,-10,36,19,ink); d.dot(-8,-1,4,6,green); d.dot(8,-1,4,6,green);
    },
    'Alien flower'(d) {
        for(let i=0;i<7;i++) d.dot(18*Math.cos(i*.9),18*Math.sin(i*.9),11,11,pink);
        d.dot(0,0,15,15,green); d.face(0,0);
    },
    'Jelly spaceship'(d) {
        for(let x=-16;x<=16;x+=8) d.path('M'+x+' 0q-8 8 0 16t0 14',aqua,5);
        d.path('M-26 6A26 30 0 0 1 26 6Z','#df79ff'); d.face(0,-7);
    },
    Astronaut(d) {
        d.rect(-12,3,24,23,white); d.path('M-27 20L0 5L27 -8',white,10);
        d.dot(0,-8,22,21,white); d.dot(0,-9,18,14,'#3ca5fe'); d.face(0,-10); d.rect(-7,15,14,6,pink);
    },
    'Star whale'(d) {
        d.path('M-12 10Q-39 11 -35 -20L-25 -12L-15 -21Q-12 -13 -22 -8Z',aqua);
        d.dot(6,3,25,19,'#529bff'); d.dot(9,13,19,8,aqua); d.face(11,1); d.star(0,-24,8,gold);
    },
    'Lime cyclops'(d) {
        d.path('M-22 0L-27 -27L0 -12L27 -27L22 0',green); d.dot(0,2,25,24,green);
        d.dot(0,-2,14,14,white); d.dot(0,-2,8,9,ink); d.dot(4,-5,3,3,white);
    },
    'Cat planet'(d) {
        d.path('M-23 0V-29L0 -13L23 -29V0',gold); d.dot(0,0,24,23,gold);
        d.path('M-32 -3Q-31 20 33 5',pink,6); d.face(0,-5);
    },
    'Pea pilot'(d) {
        d.dot(0,-5,19,20,aqua); d.dot(0,-6,14,14,green); d.face(0,-7);
        d.dot(0,10,33,11,'#b47cff'); for(let x=-20;x<=20;x+=10)d.dot(x,11,3,3,gold);
    },
    'Sugar eclipse'(d) {
        d.dot(0,0,28,28,'#f6a356'); d.dot(0,-4,26,24,pink); d.dot(0,0,11,11,ink);
        for(let i=0;i<9;i++) d.rect(19*Math.cos(i*.7)-3,18*Math.sin(i*.7)-3,6,3,i%2?white:aqua);
    },
    'Dino shuttle'(d) {
        d.path('M-14 -1L-25 -29L-9 -21L-2 -34L8 -15Z',pink);
        d.path('M-32 0Q-24 19 -15 -3L6 -7V23Q-28 28 -32 0',green);
        d.rect(-16,-21,45,29,green); d.face(3,-9); d.rect(14,5,6,9,white);
    },
    'Star wizard'(d) {
        d.star(0,5,29,gold); d.face(0,5);
        d.path('M-17 -7L5 -34L16 -7Z','#a973ff'); d.rect(-21,-10,42,6,pink); d.star(5,-27,5,white);
    },
    'Nebula dragon'(d) {
        d.path('M0 5L-29 -27L-35 11L-22 4L-15 19L0 7L15 19L22 4L35 11L29 -27Z',pink);
        d.path('M-12 -3L-19 -28L0 -10L19 -28L12 -3',gold);
        d.dot(0,0,18,20,'#aa79ff'); d.face(0,0); d.flame();
    },
    'Octopus DJ'(d) {
        for(let x=-21;x<=21;x+=6)d.path('M0 0Q'+x+' 30 '+x*1.4+' 12',pink,6);
        d.dot(0,-6,21,21,pink); d.rect(-28,-12,56,16,aqua); d.rect(-18,-15,36,19,ink);
        d.rect(-13,-10,9,6,white); d.rect(4,-10,9,6,white);
    },
    'Solar monarch'(d) {
        d.star(0,5,33,'#ff8735',10); d.dot(0,5,22,22,gold); d.face(0,6);
        d.path('M-15 -11L-21 -29L-7 -21L0 -34L7 -21L21 -29L15 -11Z',pink); d.dot(0,-19,5,5,aqua);
    }
};

const cast = Object.keys(visitors);
function guest(n) {
    return cast[(n-1+7*Math.floor((n-1)/cast.length))%cast.length];
}
export function visitorName(n) {
    if(n>0) return n<=cast.length ? guest(n) : guest(n)+' · '+Math.ceil(n/cast.length);
}
export function visitorSpot(w,h,n,time,trick,reduced) {
    const unit=Math.max(24,Math.min(w*.106,h*.13,75));
    const wave=Math.sin(time*2+n);
    const jump=reduced ? 0 : Math.sin(trick*Math.PI);
    return {x:w*.14,y:h*.46-unit*(wave*.11+jump*.4),radius:unit*(1+jump*.19),
        angle:wave*.09+(reduced ? 0 : trick*Math.PI*2)};
}

export function drawVisitor(g,w,h,n,time,trick,reduced) {
    if(!n) return;
    const {x,y,radius,angle} = visitorSpot(w,h,n,time,trick,reduced);
    g.save();
    g.translate(x,y);
    const size=radius/39;
    g.scale(size,size);
    g.rotate(angle);
    g.lineJoin=g.lineCap='round';
    const tint = Math.floor((n-1)/cast.length);
    const d={
        path(data,c,stroke) {
            const path=new Path2D(data);
            if(stroke) {
                g.strokeStyle=c; g.lineWidth=stroke; g.stroke(path);
            } else { g.fillStyle=c; g.fill(path); }
        },
        dot(x,y,w,h,c) {
            g.fillStyle=c; g.beginPath(); g.ellipse(x,y,w,h,0,0,Math.PI*2); g.fill();
        },
        rect(x,y,w,h,c) {
            g.fillStyle=c; g.beginPath(); g.roundRect(x,y,w,h,Math.min(5,w/3)); g.fill();
        },
        face(x,y) {
            for(const s of [-1,1]) this.dot(x+s*6,y-1,2.3,3.4,ink);
            this.dot(x,y+4,3.2,trick?4:1.6,ink);
        },
        flame() { this.path('M-10 14L0 35L10 14Z','#ff762e'); this.dot(0,18,5,8,gold); },
        star(x,y,r,c,tips=5) {
            g.beginPath();
            for(let i=0;i<tips*2;i++) {
                const a=i*Math.PI/tips, s=i%2?r*.52:r;
                g.lineTo(x+s*Math.sin(a),y-s*Math.cos(a));
            }
            g.fillStyle=c; g.fill();
        }
    };
    d.dot(0,3,36,36,'#20205440');
    d.dot(0,0,36,36,white);
    d.dot(0,0,33,33,'hsl('+(n*137%360)+' 73% 76%)');
    visitors[guest(n)](d);
    if(trick || tint) {
        const total=trick?10:1+tint%5;
        for(let i=0;i<total;i++) {
            const a=i*Math.PI*2/total+time;
            const r=trick?43:35;
            d.star(r*Math.cos(a),r*Math.sin(a),trick?8:6,i%2?gold:white);
        }
    }
    g.restore();
}
