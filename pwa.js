// ABOUTME: Register offline support from each Vogon entry page.
// ABOUTME: Keep the site usable if the browser cannot install the worker.

export function updateAction({controlled,home,played,painting}) {
    if(!controlled) return 'current';
    return home && !played && !painting ? 'reload' : 'offer';
}

const workers=globalThis.navigator?.serviceWorker;
const register=()=>workers.register(new URL('./sw.js',import.meta.url),{updateViaCache:'none'});
if(workers) {
    const key=document.getElementById('update');
    if(key) desktopUpdates(key);
    else register().catch(error=>console.warn('Vogon offline setup failed:',error));
}

function desktopUpdates(key) {
    const desktop=document.getElementById('desktop');
    const status=document.getElementById('update-state');
    const painting=()=>!!document.querySelector('#paint canvas');
    let controlled=!!workers.controller,played=false,ready=false,checking=false,reset;
    let registration;

    function show(message='',temporary=false) {
        clearTimeout(reset);
        status.textContent=message;
        key.ariaLabel=message || 'Check for updates';
        key.classList.toggle('ready',ready);
        if(temporary) reset=setTimeout(()=>show(),4000);
    }
    // Keep toys, page choices and radio playback intact until the player asks to reload.
    function activity(event) {
        if(!key.contains(event.target)) played=true;
    }
    for(const event of ['pointerdown','keydown','click']) document.addEventListener(event,activity,true);
    workers.addEventListener('controllerchange',()=>{
        if(!workers.controller) return;
        const action=updateAction({controlled,home:!desktop.hidden,played,painting:painting()});
        controlled=true;
        if(action==='reload') return location.reload();
        ready=action==='offer';
        show(ready?'Reload':'');
    });
    function watchInstall(target) {
        const worker=target.installing;
        if(!worker || ready) return;
        show('Updating…');
        worker.addEventListener('statechange',()=>{
            if(worker.state!=='redundant' || ready || target.installing) return;
            if(!target.active) registration=null;
            show('Retry');
        });
    }
    async function check(manual=false) {
        if(ready || checking || registration?.installing) return;
        if(!navigator.onLine) {
            if(manual) show('Offline',true);
            return;
        }
        checking=true;
        if(manual) show('Checking…');
        try {
            if(!registration) {
                registration=await register();
                registration.addEventListener('updatefound',event=>watchInstall(event.target));
                if(registration.installing) return watchInstall(registration);
            }
            await registration.update();
            if(!ready && !registration.installing && manual) show('Current',true);
        } catch {
            if(!ready && (manual || !controlled)) show('Offline',true);
        } finally {
            checking=false;
        }
    }
    key.disabled=false;
    key.onclick=()=>{
        if(!ready) return check(true);
        if(!painting() || confirm('Reload the toys? This clears your Paint picture. Cancel to save it first.')) location.reload();
    };
    const resume=()=>{ if(!document.hidden) check(); };
    window.addEventListener('online',resume);
    document.addEventListener('visibilitychange',resume);
    window.addEventListener('pageshow',event=>{ if(event.persisted) resume(); });
    setInterval(resume,5*60*1000);
    check();
}
