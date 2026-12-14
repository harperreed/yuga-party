// ABOUTME: Exercise game media, profile selection, disk saves and live DOS programs.
// ABOUTME: Use the real file input, desktop and worker on the test origin.
const results=document.querySelector('#results');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let checks=0;
function check(condition,label) {
    if (!condition) throw Error(label);
    results.textContent+='\nOK '+label;
    checks++;
}
async function until(predicate,label) {
    for (let i=0;i<220 && !predicate();i++) await sleep(50);
    check(predicate(),label);
}
async function checkSound(frame) {
    const {configuration}=await import('../pc/drives.js');
    const {directions}=await import('../pc/peripherals.js');
    const {supplied}=await import('../pc/cabinet.js');
    const input=directions({axes:[-.8,.75],buttons:[{pressed:true}]});
    check(input.ArrowLeft && input.ArrowDown && input.Space && !input.ArrowUp,'Map gamepad axes and button A');
    const program=await supplied('defender');
    const driver=await (await fetch('../pc/stick.com')).arrayBuffer();
    const engine=frame.contentWindow.emulators;
    const guest=await engine.dosboxWorker([configuration(program),...program.files,
        {path:'VCFSTK.COM',contents:new Uint8Array(driver)}]);
    try {
        let peak=0;
        guest.events().onSoundPush(samples=>{
            for (const value of samples) peak=Math.max(peak,Math.abs(value));
        });
        await sleep(550);
        guest.sendMouseMotion(.5,.5);
        guest.sendMouseButton(0,true);
        await sleep(155);
        guest.sendMouseButton(0,false);
        await until(()=>peak>0 && peak<=1 && guest.soundFrequency()===44100,'BIOS joystick starts 44.1 kHz guest audio');
    } finally { await guest.exit(); }
}
async function run() {
    const {readMedia,settings,programs}=await import('../pc/drives.js');
    const bytes=new Uint8Array([1,2,3]);
    const demo=new File([bytes],'DEMO.COM');
    const game=await readMedia([new File(['text'],'intro.txt'),demo,new File([bytes],'sierra.exe')]);
    check(programs(game.files)[0]==='SIERRA.EXE','Recommend the Sierra interpreter over other executables');
    check(game.files.length===3,'Retain support files');
    for (const invalid of [[demo,demo],[new File([bytes],'../BAD.EXE')],[new File([bytes],'BAD.ZIP')],
        [new File([bytes],'BAD.ISO')],[new File([bytes],'BAD.IMG')],[new File([bytes],'GO&DEL.BAT')]]) {
        let rejected=false;
        try { await readMedia(invalid); } catch { rejected=true; }
        check(rejected,'Reject '+invalid[0].name);
    }
    check(settings('classic').cycles<settings('fast').cycles,'Select cycles per disk');
    // The archive holds a DOS floppy, an ISO and a ZIP with the same START.BAT.
    const fixture=await (await fetch('media.zip')).blob();
    const media=await readMedia([new File([fixture],'media.zip')]);
    check(media.files.length===3,'Unpack real compressed disk fixtures');
    const long=await readMedia([new File([fixture],'My own backup of the DOS edition from a long time ago.zip')]);
    check(long.files.length===3,'Read media extensions beyond the display title');
    const frame=document.querySelector('iframe');
    const host=id=>frame.contentDocument.getElementById(id);
    host('terminal').click();
    host('skip').click();
    host('shell').click();
    const pc=sel=>host('pc')?.contentDocument?.querySelector(sel);
    const click=sel=>pc(sel).click();
    const program=()=>pc('#running')?.textContent.trim();
    await until(()=>pc('body')?.dataset.mode==='dos','Boot the PC');
    await checkSound(host('pc'));
    click('#disks');
    check(pc('#cabinet').open && pc('#cabinet').scrollWidth<=pc('#cabinet').clientWidth,'Fit the cabinet on a phone');
    await until(()=>pc('#shelf').getAttribute('aria-busy')==='false','Read the published library');
    check(pc('#setup')?.ariaPressed==='false' && pc('#hint').textContent.includes('SAVE'),'Show the save reminder and default to one-tap launch');
    click('[data-disk="snake"]');
    check(pc('[data-disk="snake"]').disabled,'Block a repeated tap during launch');
    click('[data-tab="system"]');
    await sleep(300);
    check(pc('#cabinet').open && pc('#shelf').className==='system' && pc('#setup').hidden,'Cancel launch on navigation');
    click('[data-tab="games"]');
    click('#setup');
    check(pc('#setup').ariaPressed==='true','Arm setup for the next disk');
    click('[data-disk="snake"]');
    await until(()=>pc('#program')?.value==='AMAZON.EXE','Show the selected game in Setup');
    check(pc('#profile').value==='classic','Keep the game speed preset');
    click('[data-tab="games"]');
    check(pc('#setup').ariaPressed==='false','Reset Setup on return to Games');
    await until(()=>pc('#shelf').getAttribute('aria-busy')==='false','Reload the library');
    check(pc('[data-disk="fleet"]') && pc('[data-disk="snake"]'),'Offer built-in games with an empty library');
    for (const label of pc('#shelf').querySelectorAll('button')) {
        label.scrollIntoView({block:'center'});
        const rect=label.getBoundingClientRect();
        const icon=label.querySelector('.floppy').getBoundingClientRect();
        check(icon.top>=rect.top && label.scrollHeight<=label.clientHeight+1,'Fit the entire floppy and title for '+label.textContent);
    }
    pc('#shelf').scrollTop=0;
    const drop=new DataTransfer();
    drop.items.add(new File(['@echo HELLO'],'PLAY.BAT'));
    const event=new DragEvent('drop',{dataTransfer:drop,bubbles:true,cancelable:true});
    check(!pc('#cabinet').dispatchEvent(event),'Drop games without navigating away from DOS');
    await until(()=>pc('#program')?.value==='PLAY.BAT','Review a dropped file before boot');
    click('[data-tab="import"]');
    check(pc('#media') && !pc('#shelf a') && !pc('#shelf').textContent.includes('DOSBox'),'Keep credits out of disk import');
    click('[data-tab="system"]');
    check(pc('[data-tab="system"]').ariaPressed==='true' && pc('#shelf h2').textContent==='SYSTEM CREDITS','Show the system credits');
    const width=pc('#cabinet').clientWidth;
    frame.width=320;
    await until(()=>pc('#cabinet').clientWidth<width,'Size the cabinet for a narrow phone');
    check(pc('#cabinet').scrollWidth<=pc('#cabinet').clientWidth,'Keep the System tab and Close key inside a 320px phone');
    frame.width=390;
    const notices=pc('#shelf').querySelectorAll('a');
    check(notices.length===5 && !/dosbox/i.test(pc('#shelf').textContent),'Keep all five notices without emulator branding');
    for (const link of notices) {
        const notice=await fetch(link.href);
        const credit=link.getAttribute('href')==='vendor/NOTICE.txt'?'DOSBox':link.firstChild.textContent;
        check(link.target==='_blank' && link.relList.contains('noopener') && notice.ok &&
            (await notice.text()).includes(credit),'Open the notice for '+credit+' separately');
    }
    click('[data-tab="import"]');
    const choose=files=>{
        const transfer=new DataTransfer();
        files.forEach(f=>transfer.items.add(f));
        pc('#media').files=transfer.files;
        pc('#media').dispatchEvent(new Event('change'));
    };
    choose([new File([bytes],'BAD.ZIP')]);
    await until(()=>pc('#hint').textContent.includes('ZIP'),'Report a malformed archive');
    choose([new File(['@echo FROM DOS>POST.TXT\r\n'],'TEST.BAT'),new File([bytes],'VCFSTK.COM')]);
    await until(()=>pc('#program')?.value==='TEST.BAT','Choose a startup file');
    pc('#profile').value='classic';
    click('#start');
    await until(()=>pc('body').dataset.mode==='dos' && pc('#label').textContent.includes('TEST'),'Launch the batch file');
    await sleep(450);
    click('#send');
    await until(()=>pc('output').textContent.includes('POST.TXT'),'Send a file written by the imported program');
    click('#disks');
    click('[data-tab="saves"]');
    click('#save');
    check(pc('#close').disabled && pc('[data-tab="games"]').disabled,'Keep the disk mounted until Save completes');
    await until(()=>pc('#hint').textContent.includes('SAVED'),'Commit a disk to IndexedDB');
    click('#close');
    click('#back');
    host('shell').click();
    await until(()=>pc('body')?.dataset.mode==='dos','Power cycle');
    click('#disks');
    click('[data-tab="saves"]');
    await until(()=>pc('[data-save]'),'Find a disk after power cycle');
    click('[data-save]');
    await until(()=>pc('#program')?.value==='TEST.BAT','Restore the startup file');
    check(pc('#profile').value==='classic','Keep the saved profile');
    check(pc('#program option[value="VCFSTK.COM"]'),'Keep a guest file that shares the driver name');
    pc('#program').value='';
    click('#start');
    await until(()=>pc('body').dataset.mode==='dos' && pc('#label').textContent.includes('TEST'),'Restore without rerunning the batch');
    click('#send');
    await until(()=>pc('output').textContent.includes('POST1.TXT'),'Read the restored DOS file');
    for (const {path,contents} of media.files) {
        click('#disks');
        click('[data-tab="import"]');
        choose([new File([contents],path)]);
        await until(()=>pc('#program'),'Import '+path);
        click('#start');
        check(!pc('#cabinet').open || pc('#start').disabled,'Prevent duplicate disk starts');
        await until(()=>pc('body').dataset.mode==='dos' && pc('#label').textContent===path,'Boot '+path);
        await sleep(400);
        if (!path.endsWith('.ZIP')) {
            click('#type');
            for (const key of [...'START','Enter']) {
                click('#keys [data-key="'+key+'"]');
                await sleep(52);
            }
            click('#type');
            await sleep(300);
        }
        click('#send');
        await until(()=>pc('output').textContent.includes('SENT TO A:'),'Execute START.BAT from '+path);
    }
    for (const [id,name] of [['basic','BWBASIC'],['snake','AMAZON'],['defender','DOSDEF'],['eliza','ELIZA']]) {
        click('#disks');
        click('[data-disk="'+id+'"]');
        await until(()=>!pc('#cabinet').open || pc('#start'),'Load '+id);
        check(!pc('#start'),'Launch '+id+' with one tap');
        await until(()=>program()===name,'Run '+name+' on x86');
        const canvas=pc('canvas');
        const pixels=()=>canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        await until(()=>pixels().some((value,i)=>i%4!==3 && value>70),'Render '+name);
        if (id==='defender') {
            await until(()=>canvas.height===200 && pixels()[(60*canvas.width+60)*4+2]<100 &&
                pixels().some((v,i)=>i%4===0 && v>200),'Auto-calibrate both axes before play');
            const selection=()=>canvas.getContext('2d').getImageData(130,90,70,8).data.some((v,i)=>i%4===0 && v>220);
            await until(selection,'Show the one-player choice');
            canvas.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true}));
            canvas.dispatchEvent(new KeyboardEvent('keyup',{key:' ',bubbles:true}));
            await until(()=>!selection(),'A quick Space tap without a physical code starts one-player mode');
        }
    }
    host('home').click();
    check(!host('pc'),'Home removes the worker frame');
    results.textContent=checks+' passed'+results.textContent.slice(8);
}
window.addEventListener('load',()=>run().catch(e=>{results.textContent='FAIL '+e.stack+'\n'+results.textContent;}));
