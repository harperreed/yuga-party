// ABOUTME: Draw the road, studded bricks and car with one shared cube mesh.
// ABOUTME: Only rebuild the nearby streets when the car enters another district.

// Level each street across its width. Let it rise between intersections.
function elevation(x,z) {
    const slope=n=>Math.min(1,Math.max(0,(Math.abs(n-Math.round(n/32)*32)-4)/9));
    const a=slope(x),b=slope(z);
    return 1.35*(a*Math.sin(.16*x)+b*Math.sin(.145*z))+.7*a*b*Math.sin(.24*(x+z));
}

const vertex=`#version 300 es
layout(location=0) in vec3 center;
layout(location=1) in vec3 size;
layout(location=2) in vec4 paint;
uniform vec3 eye;
uniform vec2 heading;
uniform vec2 scale;
uniform bool vehicle;
out vec3 color;
out vec2 uv;
out vec2 span;
out float studs;
out float depth;
void main() {
    int face=gl_VertexID/6;
    int k=int[6](0,1,2,2,1,3)[gl_VertexID%6];
    vec2 corner=vec2(k%2,k/2)-0.5;
    float side=(face%2==0)?0.5:-0.5;
    vec3 p=face<2?vec3(corner.x,side,corner.y):face<4?vec3(corner,side):vec3(side,corner);
    span=face<2?size.xz:face<4?size.xy:size.yz;
    uv=corner*span;
    studs=face==0?paint.a:0.;
    color=paint.rgb*(face==0?1.0:face<4?0.80:0.66);
    vec3 local=center+p*size;
    if (!vehicle) {
        vec3 delta=local-eye;
        local=vec3(dot(delta.xz,vec2(heading.y,-heading.x)),delta.y,dot(delta.xz,heading));
    }
    float y=local.y-4.15;
    float z=local.z+6.4;
    depth=z*.936-y*.352;
    gl_Position=vec4(local.x*scale.x,(y*.936+z*.352)*scale.y,depth*1.005-.4,depth);
}`;

const fragment=`#version 300 es
precision highp float;
in vec3 color;
in vec2 uv;
in vec2 span;
in float studs;
in float depth;
out vec4 pixel;
void main() {
    vec3 ink=color;
    vec2 edge=span*.5-abs(uv);
    float seam=min(edge.x,edge.y);
    if (seam<.03) ink*=.83;
    if (studs>0. && depth<23.) {
        vec2 point=fract((uv+span*.5)/studs)-.5;
        float radius=length(point);
        float shade=radius<.24?1.1:radius<.31?1.-point.x*.5-point.y:radius<.345?.76:1.;
        ink*=mix(shade,1.,smoothstep(14.,23.,depth));
    }
    pixel=vec4(mix(ink,vec3(.70,.90,1.),smoothstep(17.,36.,depth)),1.);
}`;

function program(gl) {
    const pipeline=gl.createProgram();
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(pipeline,shader);
        gl.deleteShader(shader);
    }
    gl.linkProgram(pipeline);
    if (!gl.getProgramParameter(pipeline,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pipeline));
    gl.useProgram(pipeline);
    return name=>gl.getUniformLocation(pipeline,name);
}

const paint=[0xff5244,0xffc12b,0x3978ed,0xb06bef,0x35c498];
function box(list,x,y,z,w,h,d,rgb,studs=0) {
    list.push(x,y,z,w,h,d,(rgb>>16)/255,(rgb>>8&255)/255,(rgb&255)/255,studs);
}

function scenery(cx,cz,items,mosaic) {
    const blocks=[];
    const add=(...args)=>box(blocks,...args);
    for (let x=cx-47;x<cx+48;x+=2) {
        for (let z=cz-47;z<cz+48;z+=2) {
            const east=Math.abs(x-Math.round(x/32)*32)<4;
            const north=Math.abs(z-Math.round(z/32)*32)<4;
            const y=elevation(x,z);
            let color=y>1.2?0x8ecf43:0x70c553;
            if (east || north) color=0x555c7c;
            add(x,y-1,z,2,2,2,color,east||north?0:1);
            if (east===north) continue;
            const offset=(east?x:z)-Math.round((east?x:z)/32)*32;
            const edge=Math.abs(offset)===3;
            if (edge || Math.abs((east?z:x)-1)%4===0) {
                const shift=edge?Math.sign(offset)*.8:-offset*.86;
                add(east?x+shift:x,y+.016,east?z:z+shift,east?.18:1.98,.03,east?1.98:.18,edge?0xffdb60:0xe0ebfc);
            }
        }
    }
    for (const {kind,x,z,height,color} of items) {
        const y=elevation(x,z);
        if (kind==='house') {
            const roof=paint[color];
            for (let i=0;i<=height;i++) {
                add(x,y+i*1.25,z,4,1.25,4,0xffe3a5);
                for (const side of [-1,1]) {
                    for(const w of [-1,1]) {
                        add(x+w,y+i*1.25,z+side*2,.65,.83,.08,0x336493);
                        add(x+side*2,y+i*1.25,z+w,.08,.83,.65,0x336493);
                    }
                }
            }
            add(x,y+.65,z-2,1,1.5,.18,roof);
            for (let i=0;i<3;i++) add(x,y+height*1.25+1+i*.58,z,5-i*1.5,.62,5-i*1.5,roof,.5);
            add(x+1.35,y+height*1.25+2.25,z+.6,.62,1.55,.62,0xbd5044,.62);
        } else if (kind==='tree') {
            add(x,y+1,z,.65,3,.65,0x93482a);
            for(let i=0;i<3;i++) add(x,y+height*.56+i*.75,z,2.4-i*.6,.89,2.4-i*.6,i===0?0x127555:0x29ac65,.6);
        } else if (kind==='pad') {
            for (let i=0;i<3;i++) {
                const px=x%32===0?x:x+i*.55,pz=x%32===0?z+i*.55:z;
                add(px,elevation(px,pz)+.37,pz,x%32===0?3.7:.36,.2,x%32===0?.36:3.7,0x36f5ed);
            }
        }
    }
    // A roadside sign repeats the player's 8 by 8 brick picture in each town.
    const y=elevation(cx+5,cz+12);
    add(cx+5,y+1,cz+12,.4,3,.4,0x574769);
    add(cx+5,y+3.35,cz+12,3.4,3.4,.27,0xffbd25,.4);
    mosaic.forEach((color,i)=>{
        const ink=color && color!=='transparent'?parseInt(color.slice(1),16):0x238580;
        add(cx+5+(i%8-3.5)*.39,y+4.72-Math.floor(i/8)*.39,cz+11.8,.38,.38,.2,ink);
    });
    return blocks;
}

function buggy(boost) {
    const cubes=[];
    const add=(...args)=>box(cubes,...args);
    for (const x of [-.97,.97]) {
        for (const z of [-.96,.89]) {
            add(x,.36,z,.48,.8,.77,0x22223c);
            add(x,.36,z,.51,.46,.44,0x81899e);
        }
        add(x*.72,.66,-1.52,.42,.22,.08,0xffd528);
        if (boost) add(x*.6,.29,-2,.2,.22,1.45,0x62ffff);
    }
    add(0,.42,0,1.78,.45,3.1,0x303653);
    add(0,.72,0,1.94,.48,2.96,0xff4228,.49);
    add(0,1.12,-.05,1.56,.59,1.47,0x174578);
    add(0,1.47,-.05,1.72,.23,1.56,0xffce27,.4);
    add(0,.7,-1.52,.55,.22,.09,0xfffbdf);
    add(0,.99,-1.23,2.25,.16,.39,0xffc022,.38);
    return cubes;
}

export function cityView(canvas) {
    const gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
    if (!gl) return;
    const uniform=program(gl);
    const eye=uniform('eye'),heading=uniform('heading'),scale=uniform('scale'),vehicle=uniform('vehicle');
    function batch() {
        const layout=gl.createVertexArray(),buffer=gl.createBuffer();
        gl.bindVertexArray(layout);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        for (const i of [0,1,2]) {
            gl.enableVertexAttribArray(i);
            gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12);
            gl.vertexAttribDivisor(i,1);
        }
        return ()=>{
            gl.bindVertexArray(layout);
            gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        };
    }
    const streets=batch(),sprites=batch();
    gl.enable(gl.DEPTH_TEST);
    const car=buggy(false),fast=buggy(true);
    let count;
    function build(x,z,items,mosaic) {
        const blocks=scenery(x,z,items,mosaic);
        streets();
        count=blocks.length/10;
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(blocks),gl.STATIC_DRAW);
    }
    function draw(s,items) {
        const w=canvas.clientWidth,h=canvas.clientHeight;
        if (!w || !h) return;
        const ratio=Math.min(devicePixelRatio,1280/w,960/h);
        const width=Math.round(w*ratio),height=Math.round(h*ratio);
        if (canvas.width!==width || canvas.height!==height) {
            canvas.width=width;
            canvas.height=height;
        }
        gl.viewport(0,0,width,height);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        const y=elevation(s.x,s.z);
        gl.uniform3f(eye,s.x,y+.16,s.z);
        gl.uniform2f(heading,Math.sin(s.angle),Math.cos(s.angle));
        const lens=Math.min(1.75,1.82*w/h);
        gl.uniform2f(scale,lens*h/w,lens);
        gl.uniform1i(vehicle,0);
        streets();
        gl.drawArraysInstanced(gl.TRIANGLES,0,36,count);
        const moving=[];
        for(const item of items) {
            if (item.kind!=='star' || item.taken || Math.hypot(item.x-s.x,item.z-s.z)>36) continue;
            const {x,z}=item;
            const y=elevation(x,z)+1.3;
            const across=x%32===0;
            for (const [i,row] of ['...#...','..###..','#######','.#####.','..###..','.##.##.','.#...#.'].entries()) {
                for (let j=0;j<7;j++) {
                    if (row[j]!=='#') continue;
                    const shift=(j-3)*.25;
                    box(moving,x+(across?shift:0),y+(3-i)*.25,z+(across?0:shift),
                        .25,.25,.25,i<4?0xffed40:0xffb415);
                }
            }
        }
        sprites();
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(moving),gl.STREAM_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLES,0,36,moving.length/10);
        gl.uniform1i(vehicle,1);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        const parts=s.boost?fast:car;
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(parts),gl.STREAM_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLES,0,36,parts.length/10);
    }
    return {build,draw};
}
