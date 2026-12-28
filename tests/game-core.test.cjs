const assert=require('node:assert/strict');
const C=require('../core.js');
assert.equal(C.DEMONS.length,8);
assert.equal(new Set(C.DEMONS.map(x=>x.body)).size,8);
let games=0, frames=0, monstersTested=0;
for(const rounds of [3,5,12,30]) for(const difficulty of ['easy','normal','hard']) for(const hints of [true,false]){
 for(let k=0;k<16;k++){
 const s=C.create({rounds,difficulty,lives:3,eyes:2,hints});
 assert.equal(s.settings.hints,hints);assert.equal(s.deck.length,rounds);assert(s.deck.some(x=>x.monster));assert(s.deck.some(x=>!x.monster));
 const monsters=s.deck.filter(x=>x.monster);
 assert.equal(new Set(monsters.slice(0,8).map(x=>x.truth.name)).size,Math.min(monsters.length,8));
 for(const n of s.deck){
   assert(n.mask&&n.truth&&n.clue&&n.plan);
   if(n.monster){assert(n.body);assert.equal(n.mask.sprite,n.truth.mask);if(difficulty==='easy')assert(n.shadow);if(n.mode==='body')assert(!n.shadow);if(n.mode==='shadow-first')assert(n.plan.shadowAt<n.plan.bodyAt);}
   else assert(!n.body&&!n.shadow&&n.mode==='none'&&n.mask===n.truth);
   const initial=C.sampleEncounter(n,s.settings,0);
   assert.equal(initial.distance,0);assert(!initial.rushing&&!initial.bodyVisible&&!initial.shadowVisible);
 }
 if(difficulty==='normal'&&monsters.length>=3)assert.equal(new Set(monsters.map(n=>n.mode)).size,3);
 assert(C.reveal(s));assert(!C.reveal(s));assert.equal(s.eyes,1);
 while(s.status==='playing'){const npc=C.current(s);assert(C.decide(s,npc.monster?'strike':'pass').correct);assert.equal(C.decide(s,'pass'),null);if(s.status==='playing')assert(C.advance(s))}
 assert.equal(s.status,'won');assert.equal(s.completed,rounds);assert.equal(s.correct,rounds);assert.equal(s.lives,3);games++;
 }}
// Simulate real movement frame-by-frame over all configured lengths and base speeds.
for(const time of [3,4,8,12,20]) for(const speed of ['slow','normal','fast']) for(const difficulty of ['easy','normal','hard']){
 const settings=C.normalize({time,speed,difficulty,rounds:30});
 const deck=C.buildDeck(settings);
 for(const n of deck){
  const total=time*1000;
  if(n.monster){
   monstersTested++;
   const p=n.plan;assert(p.bodyAt>0&&total-p.bodyAt>=Math.min(2400,total*.55)-.0001);
   assert(p.rushAt>0&&p.rushAt+p.rushSpan<total);
   assert(!C.sampleEncounter(n,settings,p.bodyAt-.01).bodyVisible);
   assert(C.sampleEncounter(n,settings,p.bodyAt).bodyVisible);
   assert(C.sampleEncounter(n,settings,p.rushAt+p.rushSpan*.5).rushing);
   assert(!C.sampleEncounter(n,settings,p.rushAt+p.rushSpan+.1).rushing);
   const boosted=C.sampleEncounter(n,settings,p.rushAt+p.rushSpan).distance;
   const t=(p.rushAt+p.rushSpan)/total;
   const normal=speed==='slow'?t**1.45:speed==='fast'?t**.7:t;
   assert(boosted-normal>.05,'surge must visibly move ahead of ordinary NPC');
   if(p.shadowAt!==null){assert(!C.sampleEncounter(n,settings,p.shadowAt-.01).shadowVisible);assert(C.sampleEncounter(n,settings,p.shadowAt).shadowVisible)}
  }
  let last=0;
  for(let k=0;k<=150;k++){
    const motion=C.sampleEncounter(n,settings,total*k/150);
    assert(motion.distance>=last-1e-9&&motion.distance<=1+1e-9);
    if(!n.monster)assert(!motion.rushing&&!motion.bodyVisible&&!motion.shadowVisible);
    last=motion.distance;frames++;
  }
  assert.equal(C.sampleEncounter(n,settings,total).distance,1);
 }
}
const s=C.create({rounds:5,lives:1,eyes:0});assert(!C.reveal(s));assert(!C.decide(s,C.current(s).monster?'pass':'strike').correct);assert.equal(s.status,'lost');
assert.deepEqual(C.normalize({rounds:100,difficulty:'evil',eyes:0,lives:-9,time:99,speed:'x'}),{rounds:30,difficulty:'normal',eyes:0,lives:1,time:20,speed:'normal',hints:true,music:true});
assert.equal(C.normalize({music:false}).music,false);assert.equal(C.normalize({}).music,true);assert.equal(C.normalize({hints:false}).hints,false);assert.equal(C.normalize({}).hints,true);
console.log('PASS: '+games+' complete games, '+monstersTested+' timed monsters, '+frames+' sampled motion frames; hidden initial clues, random reveal/rush timing, minimum reaction time, monotonic movement, all 3 difficulties, all speeds and hint settings.');
