(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.XiyouCore=api})(globalThis,function(){
'use strict';
const DEFAULTS=Object.freeze({rounds:5,difficulty:'normal',eyes:2,lives:3,time:8,speed:'normal',hints:true,music:true});
const DIFFICULTIES={easy:{label:'簡單',monsterRate:.45,hint:'較早露出破綻，短暫加速，適合低年級。'},normal:{label:'普通',monsterRate:.55,hint:'隨機時機變身、加速或先露出影子破綻。'},hard:{label:'困難',monsterRate:.65,hint:'較晚現形，突然加速更明顯。'}};
const HUMANS=[
 {name:'老婆婆',sprite:0,dialogue:'長老，請留步……',normal:'她的身形及影子都很自然。',hard:'竹籃裡的新鮮菜葉隨風晃動。'},
 {name:'漁夫',sprite:1,dialogue:'長老，要過河嗎？',normal:'漁夫的外表與影子均正常。',hard:'斗笠滴下水珠，魚簍有魚兒。'},
 {name:'書生',sprite:2,dialogue:'請問西天怎麼走？',normal:'書卷、身體與影子沒有異樣。',hard:'他手上的書卷寫着詩句。'},
 {name:'商販',sprite:3,dialogue:'快來看看我的貨物！',normal:'她的外表及影子沒有異常。',hard:'她的貨袋裡傳出銅錢聲。'}
];
// Each demon has a specific disguised version of one human, with distinct body tells.
const DEMONS=[
 {name:'白骨精',sprite:4,atlas:'original',body:0,mask:0,feature:'她的手竟變成了白骨！',subtle:'留意她握着竹籃的手。',shadow:'bone'},
 {name:'紅孩兒',sprite:5,atlas:'original',body:1,mask:1,feature:'漁夫身旁冒出奇異火焰！',subtle:'斗笠附近似乎不太尋常。',shadow:'flame'},
 {name:'牛魔王',sprite:6,atlas:'original',body:2,mask:2,feature:'書生頭上竟長出牛角！',subtle:'仔細看看書生的頭頂。',shadow:'horn'},
 {name:'蜘蛛精',sprite:7,atlas:'original',body:3,mask:3,feature:'商販身後露出了蜘蛛腳！',subtle:'留意她的肩膀和衣服兩旁。',shadow:'legs'},
 {name:'九尾狐',sprite:0,atlas:'demons',body:4,mask:0,feature:'老婆婆露出了狐狸耳朵或尾巴！',subtle:'衣袍的輪廓好像多了些東西。',shadow:'tail'},
 {name:'黃風怪',sprite:1,atlas:'demons',body:5,mask:1,feature:'漁夫身上長出了黃鼠狼的耳尾！',subtle:'仔細觀察斗笠及身後。',shadow:'tail'},
 {name:'金角大王',sprite:2,atlas:'demons',body:6,mask:2,feature:'書生額上長出一隻金角！',subtle:'留意書生的額頭。',shadow:'horn'},
 {name:'靈感大王',sprite:3,atlas:'demons',body:7,mask:3,feature:'商販身上竟出現魚鱗和魚鰭！',subtle:'她的臉頰和衣服兩旁不太尋常。',shadow:'fin'}
];
const safeEnum=(v,options,fallback)=>Object.keys(options).includes(v)?v:fallback;
const number=(v,min,max,fallback)=>{const n=Number(v);return v===''||v==null||!Number.isFinite(n)?fallback:Math.max(min,Math.min(max,Math.round(n)))};
function normalize(input={}){return {rounds:number(input.rounds,3,30,DEFAULTS.rounds),difficulty:safeEnum(input.difficulty,DIFFICULTIES,'normal'),eyes:number(input.eyes,0,30,DEFAULTS.eyes),lives:number(input.lives,1,8,DEFAULTS.lives),time:number(input.time,3,20,DEFAULTS.time),speed:['slow','normal','fast'].includes(input.speed)?input.speed:'normal',hints:typeof input.hints==='boolean'?input.hints:DEFAULTS.hints,music:typeof input.music==='boolean'?input.music:DEFAULTS.music}}
function shuffle(arr,random=Math.random){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function modesFor(count,difficulty,random){
 if(difficulty==='easy')return Array(count).fill('both');
 const pool=difficulty==='hard'?['body','shadow-first']:['body','shadow-first','both'];
 // Cycle through the shuffled styles so even a short session is varied.
 const modes=[];while(modes.length<count)modes.push(...shuffle(pool,random));
 if(count===1&&difficulty==='normal')return ['both'];
 return modes.slice(0,count);
}
// Timing is calculated once per NPC, in milliseconds. All NPCs begin with a
// normal appearance; monsters always reveal at least one timed body clue.
// A minimum observation/reaction window is maintained even at the 3s setting.
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
function encounterPlan(settings,mode,random=Math.random){
 const total=settings.time*1000, reaction=Math.min(2400,total*.55);
 const latest=total-reaction;
 if(mode==='none')return {bodyAt:null,shadowAt:null,rushAt:null,rushSpan:0,rushBoost:0,clearAt:latest};
 const diff=settings.difficulty;
 const range=diff==='easy'?[.16,.33]:diff==='hard'?[.38,.68]:[.27,.56];
 const start=Math.min(latest,range[0]*total),end=Math.min(latest,range[1]*total);
 const bodyAt=start+(end-start)*random();
 // Rush may precede or follow the first visual clue, so it cannot be memorized.
 const offset=(random()-.55)*Math.min(950,total*.19);
 const rushAt=clamp(bodyAt+offset,total*.10,latest);
 const shadowAt=mode==='body'?null:mode==='shadow-first'?Math.max(total*.09,bodyAt-Math.min(1300,total*.18)):bodyAt;
 const span=diff==='easy'?Math.min(900,total*.21):diff==='hard'?Math.min(500,total*.13):Math.min(700,total*.17);
 const intensity=diff==='easy'?.27:diff==='hard'?.55:.42;
 return {bodyAt,shadowAt,rushAt,rushSpan:span,rushBoost:intensity*(.83+.17*random()),clearAt:latest};
}
function sampleEncounter(n,settings,elapsed){
 const total=settings.time*1000, now=clamp(elapsed,0,total),t=now/total,plan=n.plan;
 const base=settings.speed==='slow'?Math.pow(t,1.45):settings.speed==='fast'?Math.pow(t,.7):t;
 const rushT=plan.rushAt===null?0:clamp((now-plan.rushAt)/plan.rushSpan);
 // A rapid ease-in/out surge advances the actor without changing the timer.
 // Blending remaining distance means it never jumps backwards and ends at 1.
 const accel=rushT*rushT*(3-2*rushT);
 return {distance:base+(1-base)*plan.rushBoost*accel,
   rushing:plan.rushAt!==null&&now>=plan.rushAt&&now<plan.rushAt+plan.rushSpan,
   rushed:plan.rushAt!==null&&now>=plan.rushAt,
   bodyVisible:plan.bodyAt!==null&&now>=plan.bodyAt,
   shadowVisible:plan.shadowAt!==null&&now>=plan.shadowAt,
   clear:now>=plan.clearAt};
}
function buildDeck(config,random=Math.random){
 const s=normalize(config),monsterCount=Math.max(1,Math.min(s.rounds-1,Math.round(s.rounds*DIFFICULTIES[s.difficulty].monsterRate))),
 types=shuffle([...Array(monsterCount).fill(true),...Array(s.rounds-monsterCount).fill(false)],random),deck=[];
 let hi=shuffle(HUMANS,random),di=shuffle(DEMONS,random),h=0,d=0,m=0;const modes=modesFor(monsterCount,s.difficulty,random);
 for(const monster of types){
  if(h===hi.length){hi=shuffle(HUMANS,random);h=0}
  if(d===di.length){di=shuffle(DEMONS,random);d=0}
  const truth=monster?di[d++]:hi[h++],mode=monster?modes[m++]:'none';
  const body=monster,shadow=monster&&mode!=='body';
  const mask=monster?HUMANS[truth.mask]:truth;
  let clue;
  if(!monster)clue=s.difficulty==='hard'?mask.hard:mask.normal;
  else if(s.difficulty==='easy')clue='妖氣出現！'+truth.feature;
  else if(s.difficulty==='hard')clue=truth.subtle;
  else clue=truth.feature;
  const plan=encounterPlan(s,mode,random);
  deck.push({mask,truth,monster,mode,body,shadow,clue,plan})
 }
 return deck
}
function create(config,random=Math.random){const settings=normalize(config);return {settings,deck:buildDeck(settings,random),index:0,lives:settings.lives,eyes:settings.eyes,correct:0,completed:0,revealed:false,resolved:false,status:'playing',history:[]}}
function current(state){return state.deck[state.index]}
function reveal(state){if(state.status!=='playing'||state.resolved||state.revealed||state.eyes<=0)return false;state.eyes--;state.revealed=true;return true}
function decide(state,action){if(state.status!=='playing'||state.resolved||!['strike','pass'].includes(action))return null;const npc=current(state),correct=(action==='strike')===npc.monster;state.resolved=true;state.completed++;if(correct)state.correct++;else state.lives--;const result={correct,monster:npc.monster,name:npc.truth.name,action};state.history.push(result);if(state.lives<=0)state.status='lost';else if(state.completed>=state.settings.rounds)state.status='won';return result}
function advance(state){if(state.status!=='playing'||!state.resolved)return false;state.index++;state.revealed=false;state.resolved=false;return true}
return {DEFAULTS,DIFFICULTIES,HUMANS,DEMONS,normalize,buildDeck,create,current,reveal,decide,advance,encounterPlan,sampleEncounter};
});
