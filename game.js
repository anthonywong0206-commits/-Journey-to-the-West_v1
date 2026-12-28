(function(){
'use strict';
const Core=window.XiyouCore,$=id=>document.getElementById(id);
const defaults={...Core.DEFAULTS},KEY='xiyou-game-settings-v1';
const ui={game:$('game'),scene:$('landscape'),npc:$('npc'),sprite:$('npcSprite'),shadow:$('npcShadow'),staff:$('staff'),menu:$('menu'),encounter:$('encounter'),settings:$('settings'),pause:$('pauseMenu'),ending:$('ending'),banner:$('resultBanner'),clue:$('clue'),vision:$('visionBtn'),strike:$('strikeBtn'),pass:$('passBtn'),timer:$('timer'),speech:$('speech')};
let config={...defaults},state=null,phase='menu',frameId=0,lastTime=0,remain=0,phaseRemain=0,pausedPhase='',settingsFrom='menu',lastSecond=-1,lastBackground='',firstRun=true,assetReady=false,bodyShown=false,shadowShown=false,rushShown=false,clearShown=false;
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
try{const saved=localStorage.getItem(KEY);if(saved)config=Core.normalize(JSON.parse(saved))}catch{}
const bgm=$('bgm'),musicBtn=$('musicBtn'),musicSource='./assets/westward-road.mp3';
let musicBusy=false,musicFailed=false,musicAttempt=0;
// Only play as a result of start/resume/toggle gestures, not on page load.
// Keep the same music timeline between encounters and pause screens.
bgm.volume=.56;
bgm.src=musicSource;
function musicActive(){return config.music&&['travel','approach','feedback'].includes(phase)&&!document.hidden}
function syncMusicButton(){
 musicBtn.setAttribute('aria-pressed',String(config.music));
 musicBtn.title=musicFailed?'音樂暫時未能播放，請重新開啟':'背景音樂'+(config.music?'：開啟（點按關閉）':'：關閉（點按開啟）');
 musicBtn.classList.toggle('music-off',!config.music);
}
function syncMusic(){
 syncMusicButton();
 if(!musicActive()){musicAttempt++;musicBusy=false;bgm.pause();return}
 if(!bgm.paused||musicBusy||musicFailed)return;
 musicBusy=true;
 const attempt=++musicAttempt;
 const result=bgm.play();
 if(result&&typeof result.then==='function')result.then(()=>{if(attempt!==musicAttempt)return;musicBusy=false;if(!musicActive())bgm.pause()}).catch(error=>{
  if(attempt!==musicAttempt)return;musicBusy=false;if(error.name!=='AbortError'&&musicActive()){musicFailed=true;syncMusicButton();console.warn('背景音樂暫未能播放。',error)}
 });
 else musicBusy=false;
}
function toggleMusic(){
 config.music=!config.music;if(state)state.settings.music=config.music;
 musicFailed=false;
 try{localStorage.setItem(KEY,JSON.stringify(config))}catch{}
 syncMusic();announce('背景音樂'+(config.music?'已開啟':'已關閉'));
}
bgm.addEventListener('error',()=>{musicFailed=true;syncMusicButton()});
bgm.addEventListener('playing',()=>{musicFailed=false;syncMusicButton()});
musicBtn.addEventListener('click',toggleMusic);
const bgFiles={forest:'./assets/landscape.webp',river:'./assets/river.webp',temple:'./assets/temple.webp'};
const artSrc=['./assets/landscape.webp','./assets/npcs.webp','./assets/staff.webp','./assets/river.webp','./assets/temple.webp','./assets/body-clues.webp','./assets/demon-atlas.webp'];
const preparedAssets=new Map();const retainedImages=[];
function asset(src){return preparedAssets.get(src)||src}
function setBackground(name){if(lastBackground===name)return;const src=asset(bgFiles[name]||bgFiles.forest);ui.scene.style.backgroundImage='url("'+src+'")';lastBackground=name}
function show(el,visible){el.hidden=!visible}
function sprite(index,atlas='original'){
 ui.sprite.dataset.atlas=atlas;ui.sprite.style.setProperty('--sprite-left',-(index%4)*100+'%');
 ui.sprite.style.setProperty('--sprite-top',-(Math.floor(index/4))*100+'%')
}
function displayTruth(n){ui.sprite.classList.remove('body-shift');sprite(n.truth.sprite,n.truth.atlas||'original')}
function setShadow(n,visible=false){ui.shadow.classList.toggle('suspicious',visible);ui.shadow.dataset.kind=visible?n.truth.shadow:''}
function displayDisguise(n,showBody){ui.sprite.classList.remove('body-shift');if(showBody)sprite(n.truth.body,'body');else sprite(n.mask.sprite,'original')}
function setHint(text){if(state.settings.hints){$('clueText').textContent=text;announce(text)}}
function showBodyClue(n){
 bodyShown=true;displayDisguise(n,true);
 if(!reduceMotion){void ui.sprite.offsetWidth;ui.sprite.classList.add('body-shift')}
 setHint(n.clue);
}
function showShadowClue(n){
 shadowShown=true;setShadow(n,true);
 if(!bodyShown)setHint(state.settings.difficulty==='hard'?'地上的輪廓似乎不太自然。':'影子突然變形了！小心觀察。');
}
function stopRush(){ui.npc.classList.remove('rushing')}
function announce(text){$('srStatus').textContent=text}
function floatPetals(){const parent=$('petals');if(reduceMotion)return;for(let i=0;i<10;i++){const p=document.createElement('span');p.className='petal';p.style.left=(i*13%100)+'%';p.style.animationDelay=-(i*1.39)+'s';p.style.animationDuration=(8+i%4)+'s';parent.append(p)}}
function updateHUD(){const s=state?state.settings:config;const round=state?Math.min(state.index+1,s.rounds):1,lives=state?state.lives:s.lives,eyes=state?state.eyes:s.eyes;
 $('round').textContent=round;$('roundTotal').textContent=s.rounds;$('eyes').textContent=eyes;
 const hearts=$('hearts');hearts.setAttribute('aria-label','剩餘生命 '+lives+' / '+s.lives);hearts.innerHTML='';
 if(s.lives>5){const h=document.createElement('span');h.className='heart';h.textContent='♥';hearts.append(h,document.createTextNode(' '+lives+'/'+s.lives))}else for(let i=0;i<s.lives;i++){const h=document.createElement('span');h.className='heart'+(i<lives?'':' empty');h.textContent='♥';h.setAttribute('aria-hidden','true');hearts.append(h)}
 const dots=$('progressDots');dots.innerHTML='';dots.classList.toggle('many',s.rounds>12);dots.setAttribute('aria-label','已完成 '+(state?.completed||0)+' / '+s.rounds+' 關');if(s.rounds>12){const bar=document.createElement('div');bar.style.width=((state?.completed||0)/s.rounds*100)+'%';dots.append(bar)}else for(let i=0;i<s.rounds;i++){const d=document.createElement('span');d.className='progress-dot'+(i<(state?.completed||0)?' done':i===round-1?' current':'');dots.append(d)}
}
function buttons(){const active=phase==='approach'&&state&&!state.resolved;ui.strike.disabled=!active;ui.pass.disabled=!active;ui.vision.disabled=!active||state.eyes<=0||state.revealed;$('pauseBtn').disabled=!['approach','travel','feedback'].includes(phase);$('settingsBtn').disabled=phase==='settings';ui.vision.setAttribute('aria-label','火眼金睛，剩餘 '+(state?.eyes??config.eyes)+' 次')}
function menus(){ui.game.scrollTop=0;ui.game.scrollLeft=0;show(ui.menu,phase==='menu');show(ui.pause,phase==='paused'&&settingsFrom!=='settings');show(ui.settings,phase==='settings');show(ui.ending,phase==='ending');buttons();syncMusic()}
function menuScreen(){cancelAnimationFrame(frameId);state=null;phase='menu';settingsFrom='menu';show(ui.encounter,false);show(ui.banner,false);ui.staff.classList.add('idle');ui.staff.classList.remove('swing');show(ui.staff,true);setBackground('forest');ui.scene.style.transform='scale(1.01)';$('menuRounds').textContent=config.rounds;$('menuEyes').textContent=config.eyes;$('menuDifficulty').textContent=Core.DIFFICULTIES[config.difficulty].label;$('menuHints').textContent=config.hints?'開啟':'關閉';updateHUD();menus()}
function setPhase(p){phase=p;lastTime=performance.now();menus()}
function startGame(){if(!assetReady||!['menu','ending','paused'].includes(phase))return;cancelAnimationFrame(frameId);if(document.activeElement instanceof HTMLElement)document.activeElement.blur();ui.game.scrollTop=0;state=Core.create(config);try{bgm.currentTime=0}catch{};musicFailed=false;show(ui.staff,true);ui.staff.classList.add('idle');show(ui.banner,false);updateHUD();startTravel(true);lastTime=performance.now();frameId=requestAnimationFrame(loop)}
function travelBackground(){return Math.floor(state.index/3)%2===1?'river':'forest'}
function startTravel(first=false){setBackground(travelBackground());setPhase('travel');phaseRemain=first?900:850;show(ui.encounter,false);show(ui.banner,false);ui.scene.style.transform='scale(1.01)';updateHUD();announce('正在前往第 '+(state.index+1)+' 關')}
function startEncounter(){
 const n=Core.current(state);setPhase('approach');remain=state.settings.time*1000;lastSecond=-1;
 show(ui.encounter,true);show(ui.banner,false);show(ui.speech,true);show(ui.timer,true);show(ui.clue,state.settings.hints);
 ui.npc.classList.remove('revealed','rushing');bodyShown=false;shadowShown=false;rushShown=false;clearShown=false;setShadow(n,false);
 displayDisguise(n,false);ui.npc.setAttribute('aria-label',n.mask.name+' 正在走近');$('dialogue').textContent=n.mask.dialogue;
 // Both innocent and disguised characters receive exactly the same introductory
 // prompt and normal shadow. No clue identifying a monster is shown early.
 $('clueText').textContent='細心觀察，人物接近時可能有變化。';
 ui.npc.style.opacity='1';updateHUD();paintApproach();announce(n.mask.dialogue+(state.settings.hints?' '+$('clueText').textContent:''))
}
function paintApproach(){
 if(!state)return;
 const total=state.settings.time*1000,elapsed=total-remain,t=Math.max(0,Math.min(1,elapsed/total)),n=Core.current(state);
 const motion=Core.sampleEncounter(n,state.settings,elapsed);
 if(!state.revealed){
  if(motion.rushed&&!rushShown){rushShown=true;if(!bodyShown&&!shadowShown)setHint('走路速度突然加快了！');}
  if(motion.shadowVisible&&!shadowShown)showShadowClue(n);
  if(motion.bodyVisible&&!bodyShown)showBodyClue(n);
  if(!n.monster&&motion.clear&&!clearShown){clearShown=true;setHint(n.clue)}
 }
 ui.npc.classList.toggle('rushing',motion.rushing);
 // Increase the size and the on-screen forward movement during a real burst.
 // Even with reduced motion enabled the reveal and distance still work.
 const curve=motion.distance,scale=.49+.54*curve,foot=54+18*curve;
 const walkMs=elapsed+(motion.rushed?Math.min(n.plan.rushSpan,Math.max(0,elapsed-n.plan.rushAt))*1.6:0);
 const bob=reduceMotion?0:Math.sin(walkMs*.012)*(.48+(motion.rushing?.55:0));
 ui.npc.style.top=(foot+bob)+'%';
 ui.npc.style.transform='translate(-50%,-100%) scale('+scale.toFixed(3)+')';
 ui.scene.style.transform='scale('+(1.02+.045*curve).toFixed(4)+')';
 const sec=Math.max(0,Math.ceil(remain/1000));if(sec!==lastSecond){$('seconds').textContent=sec;ui.timer.classList.toggle('urgent',sec<=2);lastSecond=sec}
 $('timerBar').style.width=(remain/total*100)+'%'
}
function flash(){const el=$('flash');el.classList.remove('active');void el.offsetWidth;el.classList.add('active')}
function useVision(){if(phase!=='approach'||!Core.reveal(state))return;const n=Core.current(state);displayTruth(n);if(n.shadow)setShadow(n,true);show(ui.clue,true);ui.npc.classList.add('revealed');ui.npc.setAttribute('aria-label','已揭露 '+n.truth.name);$('clueText').textContent=n.monster?'火眼金睛：妖怪原形是 '+n.truth.name+'！':'火眼金睛：此人是普通'+n.truth.name+'。';$('dialogue').textContent=n.monster?'被你識破了！':'長老，我是好人呀！';flash();updateHUD();buttons();announce($('clueText').textContent)}
function choose(action,timedOut=false){if(phase!=='approach')return;const result=Core.decide(state,action);if(!result)return;const n=Core.current(state);setPhase('feedback');stopRush();phaseRemain=1250;show(ui.speech,false);show(ui.timer,false);show(ui.clue,false);displayTruth(n);if(n.monster)ui.npc.classList.add('revealed');if(action==='strike'){ui.staff.classList.remove('idle','swing');void ui.staff.offsetWidth;ui.staff.classList.add('swing');flash()}
 const title=result.correct?(action==='strike'?'降妖成功！':'安全通過！'):(action==='strike'?'誤會好人了！':'妖怪混過去了！');
 const detail=result.correct?(n.monster?'識破了 '+n.truth.name:'保護無辜，繼續取經'):'生命值 −1 · '+(n.monster?n.truth.name:'普通'+n.truth.name);
 ui.banner.dataset.good=String(result.correct);$('resultIcon').textContent=result.correct?'✦':'！';$('resultTitle').textContent=title;$('resultDesc').textContent=(timedOut?'時間到，自動放行 · ':'')+detail;show(ui.banner,true);updateHUD();buttons();announce(title+' '+detail)}
function finish(){setPhase('ending');show(ui.encounter,false);show(ui.banner,false);show(ui.staff,false);const won=state.status==='won';setBackground(won?'temple':travelBackground());ui.scene.style.transform='scale(1.01)';$('endingSymbol').textContent=won?'📜':'☁';$('endingTitle').textContent=won?'成功取得西經！':'取經之路，仍需努力！';$('endingText').textContent=won?'歷盡難關，師徒終於抵達西天！':'勇敢面對下一次挑戰，再踏取經路！';$('finalRounds').textContent=state.completed+'/'+state.settings.rounds;$('finalCorrect').textContent=state.correct;$('finalLives').textContent=state.lives;updateHUD();announce($('endingTitle').textContent);cancelAnimationFrame(frameId)}
function loop(now){if(!state)return;const dt=Math.min(200,Math.max(0,now-lastTime));lastTime=now;
 if(phase==='travel'){phaseRemain-=dt;ui.scene.style.transform='scale('+(1.01+.07*(1-Math.max(0,phaseRemain)/900)).toFixed(4)+')';if(phaseRemain<=0)startEncounter()}
 else if(phase==='approach'){remain=Math.max(0,remain-dt);paintApproach();if(remain<=0)choose('pass',true)}
 else if(phase==='feedback'){phaseRemain-=dt;if(phaseRemain<=0){ui.staff.classList.remove('swing');ui.staff.classList.add('idle');if(state.status!=='playing'){finish();return}else{Core.advance(state);startTravel()}}}
 if(!['menu','ending'].includes(phase))frameId=requestAnimationFrame(loop)
}
function pause(){if(!['travel','approach','feedback'].includes(phase))return;pausedPhase=phase;settingsFrom='paused';setPhase('paused');announce('遊戲已暫停')}
function resume(){if(phase!=='paused')return;settingsFrom='menu';setPhase(pausedPhase);lastTime=performance.now();announce('繼續遊戲')}
function fillSettings(values){$('cfgRounds').value=values.rounds;$('cfgDifficulty').value=values.difficulty;$('cfgEyes').value=values.eyes;$('cfgLives').value=values.lives;$('cfgTime').value=values.time;$('cfgSpeed').value=values.speed;$('cfgHints').checked=values.hints;$('cfgMusic').checked=values.music;updateDifficultyHint()}
function updateDifficultyHint(){$('difficultyHint').textContent=Core.DIFFICULTIES[$('cfgDifficulty').value]?.hint||''}
function openSettings(){if(phase==='settings')return;if(['travel','approach','feedback'].includes(phase))pause();settingsFrom=phase;fillSettings(config);setPhase('settings');$('cfgRounds').focus()}
function closeSettings(){if(phase!=='settings')return;const previous=settingsFrom;setPhase(previous);if(previous==='paused')settingsFrom='paused'}
function saveSettings(event){event.preventDefault();const previous=JSON.stringify(config);config=Core.normalize({rounds:$('cfgRounds').value,difficulty:$('cfgDifficulty').value,eyes:$('cfgEyes').value,lives:$('cfgLives').value,time:$('cfgTime').value,speed:$('cfgSpeed').value,hints:$('cfgHints').checked,music:$('cfgMusic').checked});try{localStorage.setItem(KEY,JSON.stringify(config))}catch{}if(settingsFrom==='paused'&&previous===JSON.stringify(config)){closeSettings();return}menuScreen();announce('已儲存遊戲設定，下一局生效')}
function keys(event){if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||event.target.matches('input,select,textarea'))return;const key=event.key.toLowerCase();if(key==='m'&&phase!=='settings'){event.preventDefault();toggleMusic();return}if(phase==='approach'){if(['a','s','d'].includes(key)){event.preventDefault();if(key==='a')choose('strike');else if(key==='s')useVision();else choose('pass')}else if(key==='escape'){event.preventDefault();pause()}}else if(key===' '&&['menu','ending','paused'].includes(phase)){event.preventDefault();if(phase==='paused')resume();else startGame()}else if(key==='escape'&&phase==='settings'){event.preventDefault();closeSettings()}else if(key==='escape'&&phase==='paused'){event.preventDefault();resume()}}
$('startBtn').addEventListener('click',startGame);$('replayBtn').addEventListener('click',startGame);$('homeBtn').addEventListener('click',menuScreen);$('quitBtn').addEventListener('click',menuScreen);$('pauseBtn').addEventListener('click',pause);$('resumeBtn').addEventListener('click',resume);
$('settingsBtn').addEventListener('click',openSettings);$('menuSettingsBtn').addEventListener('click',openSettings);$('closeSettings').addEventListener('click',closeSettings);$('cfgDifficulty').addEventListener('change',updateDifficultyHint);$('settingsForm').addEventListener('submit',saveSettings);$('resetSettings').addEventListener('click',()=>fillSettings(defaults));
ui.strike.addEventListener('click',()=>choose('strike'));ui.vision.addEventListener('click',useVision);ui.pass.addEventListener('click',()=>choose('pass'));document.addEventListener('keydown',keys);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['travel','approach','feedback'].includes(phase))pause()});
$('fullscreenBtn').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(ui.game.requestFullscreen)await ui.game.requestFullscreen();else announce('此瀏覽器不支援全螢幕，可以繼續遊戲。')}catch{announce('無法開啟全螢幕。')}});
if(!ui.game.requestFullscreen)$('fullscreenBtn').hidden=true;
document.addEventListener('fullscreenchange',()=>{$('fullscreenBtn').setAttribute('aria-label',document.fullscreenElement?'離開全螢幕':'全螢幕')});
async function prepareImage(src){
 let stable=src;
 // Retain decoded artwork and local blob URLs. Once loaded, even a temporary
 // preview going offline must not break characters or the next landscape.
 if(!src.startsWith('data:')&&(location.protocol==='http:'||location.protocol==='https:')){
   try{const response=await fetch(src,{cache:'force-cache'});if(!response.ok)throw Error('HTTP '+response.status);
       const blob=await response.blob();stable=URL.createObjectURL(blob)}catch(error){console.warn('本機快取未能建立，改用原始圖片。',error)}
 }
 const img=new Image();img.decoding='sync';
 await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('素材載入失敗：'+src.substring(0,100)));img.src=stable});
 if(img.decode)await img.decode();
 if(!img.naturalWidth)throw Error('圖片解碼失敗');
 preparedAssets.set(src,stable);retainedImages.push(img);
}
async function bindArtwork(){
 await Promise.all(artSrc.map(prepareImage));
 const bindings=[[$('npcAtlas'),artSrc[1]],[$('staffArt'),artSrc[2]],[$('bodyAtlas'),artSrc[5]],[$('demonAtlas'),artSrc[6]]];
 for(const [img,src] of bindings)img.src=asset(src);
 await Promise.all(bindings.map(([img])=>img.decode?img.decode():Promise.resolve()));
 lastBackground='';setBackground('forest');
}
floatPetals();menuScreen();
bindArtwork().then(()=>{assetReady=true;show($('loading'),false)}).catch(error=>{console.error(error);$('loading').querySelector('h2').textContent='遊戲素材未能載入';$('loading').querySelector('p').textContent='請確認 assets 資料夾完整後重新載入。'});
})();
