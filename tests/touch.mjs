// ABOUTME: Run a phone check in a fresh browser with touch input.
// ABOUTME: Share one serial connection to Chromium and close it on failures.
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';

export async function withTouch(site,check) {
    const url=new URL('/',site).href;
    const session='touch-'+randomUUID();
    const browser=(...args)=>execFileSync('agent-browser',['--session',session,...args],{encoding:'utf8'}).trim();
    const read=expression=>JSON.parse(browser('eval',expression));
    const click=selector=>browser('click',selector);

    let socket;
    try {
        browser('open',url);
        socket=new WebSocket(browser('get','cdp-url'));
        await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject});
        let serial=0,sessionId;
        function send(method,params={}) {
            const id=++serial;
            return new Promise((resolve,reject)=>{
                socket.onmessage=({data})=>{
                    const message=JSON.parse(data);
                    if (message.id!==id) return;
                    if (message.error) reject(Error(message.error.message));
                    else resolve(message.result);
                };
                socket.send(JSON.stringify({id,method,params,sessionId}));
            });
        }

        const {targetInfos}=await send('Target.getTargets');
        const {targetId}=targetInfos.find(t=>t.type==='page' && t.url===url);
        ({sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}));
        await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
        await check({send,browser,read,click});
    } finally {
        socket?.close();
        browser('close');
    }
}
