// ABOUTME: Project the constructor fleet into a phosphor framebuffer with depth testing.
// ABOUTME: Keep the visible face at each pixel for hidden lines and exact touch selection.

import { heart } from './rockets.js';

function phosphor(color) {
    const amber = color==='amber';
    const palette = new Uint32Array(256);
    const bytes = new Uint8ClampedArray(palette.buffer);
    for (let i=0;i<256;i++) {
        const r = amber ? i*1.34 : i*.62;
        const light=Math.min(255,i*1.1);
        bytes.set(color==='white' ? [light,light+8,light+25,255] :
            [r+Math.max(0,i-186)*1.4,i,amber?i*.34+Math.max(0,i-180)*1.6:i*.71+Math.max(0,i-180),255],4*i);
    }
    return palette;
}
const green = phosphor('green'), yellow = phosphor('amber'), porcelain = phosphor('white');

function buffer(ctx, w, h) {
    const image = ctx.createImageData(w,h);
    return {image, pixels:new Uint32Array(image.data.buffer),
        depth:new Float32Array(w*h), ids:new Uint16Array(w*h)};
}

// Barycentric coordinates interpolate depth even when panels cross.
function triangle(frame, id, ink, a,b,c) {
    const {image:{width:w,height:h},depth,pixels,ids} = frame;
    const x0 = Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])));
    const x1 = Math.min(w-1,Math.floor(Math.max(a[0],b[0],c[0])));
    const y0 = Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));
    const y1 = Math.min(h-1,Math.floor(Math.max(a[1],b[1],c[1])));
    const bx=b[0]-a[0], by=b[1]-a[1], cx=c[0]-a[0], cy=c[1]-a[1];
    const det=bx*cy-by*cx;
    if (Math.abs(det)<.001) return;
    const du=cy/det, dv=-by/det;
    for (let y=y0;y<=y1;y++) {
        let u=((x0-a[0])*cy-(y-a[1])*cx)/det;
        let v=((y-a[1])*bx-(x0-a[0])*by)/det;
        for (let x=x0;x<=x1;x++,u+=du,v+=dv) {
            if (u < -1e-6 || v < -1e-6 || u+v>1.000001) continue;
            const z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);
            const i=y*w+x;
            if (z<=depth[i]) continue;
            depth[i]=z;
            ids[i]=id;
            pixels[i]=ink;
        }
    }
}

function shade(a,b,c,tone) {
    if (tone>1.4) return 255;
    const u=b[0]-a[0], v=b[1]-a[1], t=b[2]-a[2];
    const j=c[0]-a[0], k=c[1]-a[1], l=c[2]-a[2];
    const x=v*l-t*k, y=t*j-u*l, z=u*k-v*j;
    const length = Math.hypot(x,y,z) * (z<0?-1:1) || 1;
    const diffuse = Math.max(0,(-.38*x-.81*y+.45*z)/length);
    const glint = Math.max(0,(-.23*x-.49*y+.84*z)/length)**22;
    const rim = (1-z/length)**3;
    return Math.min(255,Math.round(10+tone*(46+155*diffuse)+80*glint+64*rim));
}

export function projector() {
    let frame;
    function render(ctx, model, camera, amber, power, time) {
        const {width:w,height:h}=ctx.canvas;
        if (!frame || frame.image.width!==w || frame.image.height!==h) frame=buffer(ctx,w,h);
        const {pixels,depth,ids,image}=frame;
        pixels.fill(0);
        depth.fill(-Infinity);
        ids.fill(0);
        const palette=model===heart ? porcelain : amber?yellow:green;
        const {yaw, pitch, split, zoom, wire, selected, fitted}=camera;
        // Classify faces once so each visible pixel can use its face ID.
        const pending = fitted===undefined ? null : model.faces.map(([,vertex])=>{
            const part=model.points[vertex][3];
            return model.modules[part].stage-fitted;
        });
        const cos=Math.cos(yaw), sin=Math.sin(yaw);
        const up=Math.cos(pitch), tilt=Math.sin(pitch);
        const spin = model.modules.map(({spin}) => spin && [Math.cos(spin*time/1750),Math.sin(spin*time/1750)]);
        function rotate([x,y,z,part]) {
            const offset=model.modules[part].offset;
            if (spin[part]) {
                const [c,s]=spin[part];
                [y,z]=[y*c-z*s,y*s+z*c];
            }
            x+=offset[0]*split;
            y+=offset[1]*split;
            z+=offset[2]*split;
            const d=z*cos-x*sin;
            return [x*cos+z*sin,d*tilt-y*up,d*up+y*tilt];
        }
        // Fit the assembled silhouette, including the room needed by active drives.
        const vertices=model.points.map(rotate);
        let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
        let focusX=0,focusY=0,count=0;
        function measure([x,y]) {
            left=Math.min(left,x);
            right=Math.max(right,x);
            top=Math.min(top,y);
            bottom=Math.max(bottom,y);
        }
        vertices.forEach((v,i)=>{
            measure(v);
            if (model.points[i][3]===selected) {
                focusX+=v[0];
                focusY+=v[1];
                count++;
            }
        });
        for (const [x,y,z,,part] of model.engines) measure(rotate([x-power*3.8,y,z,part]));
        const scale=Math.min(w*.86/Math.max(7,right-left),h*.8/Math.max(4.8,bottom-top))*zoom;
        const centerX=zoom>1 && count?focusX/count:(left+right)/2;
        const centerY=zoom>1 && count?focusY/count:(top+bottom)/2;
        function plot(v) {
            v[0]=w/2+scale*(v[0]-centerX);
            v[1]=h/2+scale*(v[1]-centerY);
            v[2]*=scale;
            return v;
        }
        vertices.forEach(plot);
        for (let i=0;i<model.faces.length;i++) {
            const f=model.faces[i];
            const a=vertices[f[1]], b=vertices[f[2]], c=vertices[f[3]];
            const part=model.points[f[1]][3];
            const focused=part===selected;
            let level=shade(a,b,c,f[0]);
            const gold=model.modules[part].gold;
            if (gold) level=Math.round(134+level*.42);
            else if (model===heart && f[0]>=.8) level=Math.round(117+level*.54);
            if (selected>=0) level=focused ? Math.min(255,level+60) : Math.round(level*.54);
            const finish=gold ? yellow : palette;
            if (pending?.[i]===0) level=Math.round(24+level*.58);
            const ink=finish[pending?.[i]>0 ? 14 : wire ? (focused?80:17) : level];
            for (let j=3;j<f.length;j++) triangle(frame,i+1,ink,a,vertices[f[j-1]],vertices[f[j]]);
        }
        // Trace only visible seams. Internal triangles share a face ID.
        for (let y=1;y<h-1;y++) {
            for (let i=y*w+1;i<(y+1)*w-1;i++) {
                if (!ids[i]) continue;
                if (pending?.[ids[i]-1]>=0) {
                    if (ids[i]!==ids[i+1] || ids[i]!==ids[i+w]) pixels[i]=palette[pending[ids[i]-1] ? 78 : 194];
                } else if (!ids[i-1] || !ids[i+1] || !ids[i-w] || !ids[i+w]) pixels[i]=palette[210];
                else if (wire && (ids[i]!==ids[i+1] || ids[i]!==ids[i+w])) pixels[i]=palette[173];
                else if (!wire && (depth[i]-depth[i-1]>scale*.24 || depth[i]-depth[i-w]>scale*.24)) pixels[i]=palette[116];
            }
        }
        ctx.putImageData(image,0,0);
        ctx.save();
        ctx.globalCompositeOperation='destination-over';
        for (const [x,y,z,r,part] of model.engines) {
            if (!power) continue;
            const [sx,sy]=plot(rotate([x,y,z,part]));
            const [ex,ey]=plot(rotate([x-1,y,z,part]));
            ctx.save();
            ctx.translate(sx,sy);
            ctx.rotate(Math.atan2(ey-sy,ex-sx));
            const flame=power*(.92+.08*Math.sin(time*.041+part));
            const length=scale*(.22+flame*3.7)*Math.hypot(cos,sin*tilt);
            const size=r*scale*(.45+flame*.32);
            const plume=ctx.createLinearGradient(0,0,length,0);
            plume.addColorStop(0,'#fff');
            plume.addColorStop(.27,amber?'#ffe5a8':'#adffca');
            plume.addColorStop(1,amber?'#f90a':'#00ff8855');
            ctx.fillStyle=plume;
            ctx.beginPath();
            ctx.moveTo(0,-size);
            ctx.quadraticCurveTo(length*.35,-size*.82,length,0);
            ctx.quadraticCurveTo(length*.35,size*.82,0,size);
            ctx.fill();
            ctx.fillStyle=amber?'#ffc15a99':'#94ffac99';
            for(let j=1;j<=10;j++) {
                const travel=(time/630+j*.397)%1;
                ctx.fillRect(travel*length,Math.sin(j*24)*size*(1+travel*.5),length*.08,1);
            }
            ctx.restore();
        }
        ctx.restore();
        if (count) {
            const [x,y]=plot([focusX/count,focusY/count,0]);
            ctx.save();
            ctx.strokeStyle=amber?'#ffcd65':'#85ff99';
            ctx.beginPath();
            ctx.moveTo(w*.04,h*.16);
            ctx.lineTo(x*.65,h*.16);
            ctx.lineTo(x,y);
            ctx.stroke();
            ctx.strokeRect(x-4,y-4,8,8);
            ctx.restore();
        }
    }
    function pick(model,x,y) {
        const id=frame.ids[Math.floor(y)*frame.image.width+Math.floor(x)];
        return id ? model.points[model.faces[id-1][1]][3] : -1;
    }
    return {render,pick};
}
