import assert from 'node:assert/strict';
import { createPriceCollector, quotaDelay } from '../lib/price-collector.ts';
const url=new URL('https://fixture.invalid/matrix?month=2027-01-01');
const ok=(data)=>new Response(JSON.stringify({success:true,data}));
const fixture=(outputs, opts={})=>{let time=0;const starts=[];let n=0;const collect=createPriceCollector({now:()=>time,wait:async ms=>{await new Promise(setImmediate);time+=ms;},fetcher:async()=>{starts.push(time);let r=outputs[Math.min(n++,outputs.length-1)];if(r instanceof Error)throw r;return r;},...opts});return {collect,starts};};
const single=async(response)=>{let f=fixture([response]);return (await f.collect(url,'fixture')).kind;};
assert.equal(await single(ok([])),'empty');
assert.equal(await single(new Response('{bad json')),'invalid-json');
assert.equal(await single(new Response(JSON.stringify({success:false,data:[]}))),'invalid-payload');
assert.equal(await single(new Response('{}')),'invalid-payload');
assert.equal(await single(ok([null,{value:0}])),'invalid-offers');
const unusable=[{value:123},{value:100,depart_date:'2027-01-32'},{value:100,depart_date:'2027-02-01'},{value:100,depart_date:'2027-1-01'}]; assert.equal(await single(ok(unusable)),'invalid-offers');
let invalidThenValid=fixture([ok(unusable),ok([{value:99,depart_date:'2027-01-28',return_date:'2027-02-04'}])]); assert.equal((await invalidThenValid.collect(url,'fixture')).kind,'invalid-offers'); assert.equal((await invalidThenValid.collect(url,'fixture')).kind,'data'); assert.equal(invalidThenValid.starts.length,2);
let f=fixture([ok([null,{value:0},{value:123,depart_date:'2027-01-10',return_date:'2027-01-17'}])]);assert.deepEqual(await f.collect(url,'fixture'),{kind:'data',offers:[{value:123,depart_date:'2027-01-10',return_date:'2027-01-17'}],rejectedTripType:0});
// Realistic 200 response may omit return_date even with one_way=false.
const validTrip={value:123,depart_date:'2027-01-10',return_date:'2027-01-17'};
const badReturns=[undefined,'',null,20270117,'2027-01-10','2027-01-09','2027-01-32','2027-02-29','2027-01-17T00:00:00Z'];
const wrongType=badReturns.map(return_date=>({value:1,depart_date:'2027-01-10',return_date}));
f=fixture([ok(wrongType),ok([validTrip])]);
assert.deepEqual(await f.collect(url,'fixture'),{kind:'invalid-trip-type',offers:[],rejectedTripType:badReturns.length});
assert.deepEqual(await f.collect(url,'fixture'),{kind:'data',offers:[validTrip],rejectedTripType:0});
assert.equal(f.starts.length,2);
f=fixture([ok([...wrongType,validTrip,{value:0}])]);
assert.deepEqual(await f.collect(url,'fixture'),{kind:'data',offers:[validTrip],rejectedTripType:badReturns.length});
f=fixture([new Response('',{status:401})]);assert.equal((await f.collect(url,'fixture')).kind,'http-401');assert.equal(f.starts.length,1);
// One rejected credential must not generate hundreds of upstream calls. A new token is not blocked.
f=fixture([new Response('',{status:401}),ok([])]);const rejected=await Promise.all(Array.from({length:20},()=>f.collect(url,'fixture')));assert.ok(rejected.every(x=>x.kind==='http-401'));assert.equal(f.starts.length,1);assert.equal((await f.collect(url,'replacement')).kind,'empty');assert.equal(f.starts.length,2);
f=fixture([new Response('',{status:503}),new Response('',{status:503})]);assert.equal((await f.collect(url,'fixture')).kind,'http-503');assert.deepEqual(f.starts,[0,1000]);
f=fixture([new Error('fixture'),ok([])]);assert.equal((await f.collect(url,'fixture')).kind,'empty');assert.deepEqual(f.starts,[0,1000]);
f=fixture([new Response('',{status:429,headers:{'retry-after':'1','x-rate-limit-reset':'2'}}),ok([])]);assert.equal((await f.collect(url,'fixture')).kind,'empty');assert.deepEqual(f.starts,[0,3000]);
f=fixture([new Response('',{status:429,headers:{'retry-after':'120'}}),ok([])],{maxWaitMs:90000});assert.equal((await f.collect(url,'fixture')).kind,'http-429');assert.deepEqual(f.starts,[0]);
f=fixture([ok([]),ok([]),ok([])]);await Promise.all([f.collect(url,'fixture'),f.collect(url,'fixture'),f.collect(url,'fixture')]);assert.deepEqual(f.starts,[0,250,500]);
// Cold Paris departure hub: 92 routes x 6 months. No silent deadline truncation.
f=fixture(Array.from({length:552},()=>ok([])));const hub=await Promise.all(Array.from({length:552},()=>f.collect(url,'fixture')));assert.equal(hub.length,552);assert.ok(hub.every(x=>x.kind==='empty'));assert.equal(f.starts.at(-1),551*250);
// Two provider quota pauses during the biggest cold hub. The former 240 s
// budget expires requests before their first send. Test that exact regression
// and that the default bounded budget completes all 552 observations.
const quotaHub = async (opts={}, pauseIndices=[0,240]) => {
  const outputs = Array.from({length:552+pauseIndices.length},(_,i)=> pauseIndices.includes(i)
    ? new Response('',{status:429}) : ok([]));
  const f=fixture(outputs,opts);
  const responses=await Promise.all(Array.from({length:552},()=>f.collect(url,'fixture')));
  return {responses,starts:f.starts};
};
const truncatedHub=await quotaHub({maxWaitMs:240_000});
assert.ok(truncatedHub.responses.some(x=>x.kind==='deadline'));
const pausedHub=await quotaHub();
assert.ok(pausedHub.responses.every(x=>x.kind==='empty'));
assert.equal(pausedHub.starts.length,554);
assert.ok(pausedHub.starts.every((start,i)=>i===0||start-pausedHub.starts[i-1]>=250));
assert.ok(pausedHub.starts[1]-pausedHub.starts[0]>=61_000);
assert.ok(pausedHub.starts[241]-pausedHub.starts[240]>=61_000);
assert.ok(pausedHub.starts.at(-1)>240_000 && pausedHub.starts.at(-1)<330_000);
const threePauses=await quotaHub({},[0,180,360]);
assert.ok(threePauses.responses.every(x=>x.kind==='empty'));
assert.equal(threePauses.starts.length,555);
assert.ok(threePauses.starts.at(-1)<330_000);
const exhaustedHub=await quotaHub({},[0,120,240,360]);
assert.ok(exhaustedHub.responses.some(x=>x.kind==='deadline'));
assert.ok(exhaustedHub.starts.at(-1)<330_000);
// Repeated throttles never increase the per-month three-attempt cap.
f=fixture(Array.from({length:4},()=>new Response('',{status:429})));
assert.equal((await f.collect(url,'fixture')).kind,'http-429');
assert.equal(f.starts.length,3);
console.log('Hub fixture:', {formerDeadline:truncatedHub.responses.filter(x=>x.kind==='deadline').length,
  twoPausesStarts:pausedHub.starts.length,twoPausesLastMs:pausedHub.starts.at(-1),
  threePausesStarts:threePauses.starts.length,threePausesLastMs:threePauses.starts.at(-1),
  fourPausesDeadline:exhaustedHub.responses.filter(x=>x.kind==='deadline').length});
f=fixture([new Response(JSON.stringify({data:[]}),{headers:{'x-rate-limit-remaining':'0','retry-after':'1'}}),ok([])]);await f.collect(url,'fixture');await f.collect(url,'fixture');assert.deepEqual(f.starts,[0,2000]);
assert.equal(quotaDelay(new Headers({'retry-after':new Date(3000).toUTCString()}),0),4000);assert.equal(quotaDelay(new Headers(),0),61000);
console.log('OK : price-collector (observations, retries, quota, pacing)');
