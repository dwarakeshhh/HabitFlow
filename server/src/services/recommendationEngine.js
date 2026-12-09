// Deterministic, explainable habit recommendations. No external AI/API calls.
const shiftDate = (date, amount) => { const [y,m,d]=date.split('-').map(Number); return new Date(Date.UTC(y,m-1,d+amount)).toISOString().slice(0,10); };
const dateInZone = (zone='Asia/Kolkata') => new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const streakFor = (dates,today) => { const set=new Set(dates||[]); let cursor=set.has(today)?today:shiftDate(today,-1), n=0; while(set.has(cursor)){n++;cursor=shiftDate(cursor,-1);} return n; };
export function buildInsights(habits=[]) {
  const today=dateInZone(); const days=14; const start=shiftDate(today,-(days-1));
  const rows=habits.map(h=>{
    const dates=(h.completedDates||[]).filter(d=>d>=start&&d<=today);
    const rate=Math.round(dates.length/days*100);
    const missed=days-dates.length;
    const streak=streakFor(h.completedDates,today);
    const weekdayCounts={}; (h.completedDates||[]).forEach(d=>{const w=new Date(`${d}T12:00:00`).getDay();weekdayCounts[w]=(weekdayCounts[w]||0)+1;});
    const bestDay=Object.entries(weekdayCounts).sort((a,b)=>b[1]-a[1])[0];
    return {id:String(h._id),name:h.name,rate,completed14:dates.length,streak,missed14:missed,bestDay:bestDay?['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][Number(bestDay[0])]:'Not enough data',category:h.category||'Personal',priority:h.priority||'Medium'};
  });
  const recommendations=[];
  rows.forEach(r=>{
    if(r.completed14>=5&&r.rate>=35) recommendations.push({type:'positive',habitId:r.id,title:`You're building momentum with ${r.name}`,detail:`You completed it ${r.completed14} times in the last 14 days. Keep the current routine.`});
    else if(r.completed14<=2) recommendations.push({type:'recovery',habitId:r.id,title:`Make ${r.name} easier to restart`,detail:'Try a smaller two-minute version and choose a reminder time that fits your day.'});
    else if(r.rate<40) recommendations.push({type:'schedule',habitId:r.id,title:`Review the timing for ${r.name}`,detail:`Your recent completion rate is ${r.rate}%. Consider moving it to a more convenient time.`});
    if(r.streak>=7) recommendations.push({type:'milestone',habitId:r.id,title:`${r.streak}-day streak on ${r.name}!`,detail:'Recognize the consistency you have built. Keep the next goal realistic.'});
  });
  if(!habits.length) recommendations.push({type:'start',title:'Start with one small habit',detail:'Choose something achievable that takes less than ten minutes. Consistency comes before intensity.'});
  const total=rows.reduce((s,r)=>s+r.completed14,0), possible=habits.length*days;
  const overallRate=possible?Math.round(total/possible*100):0;
  const xp=habits.reduce((s,h)=>s+(h.completedDates||[]).length*10,0);
  const achievements=[];
  if(total>=1) achievements.push({name:'First step',description:'Completed your first habit',icon:'🌱'});
  if(total>=7) achievements.push({name:'One-week effort',description:'Seven completions recorded in this 14-day window',icon:'🌿'});
  rows.filter(r=>r.streak>=7).forEach(r=>achievements.push({name:'7-day streak',description:`A week of consistency with ${r.name}`,icon:'🔥'}));
  if(overallRate>=80&&habits.length) achievements.push({name:'Consistency champion',description:'At least 80% completion over the last 14 days',icon:'🏆'});
  const calendar=Array.from({length:days},(_,i)=>{const date=shiftDate(start,i);return {date,completed:habits.filter(h=>(h.completedDates||[]).includes(date)).length,total:habits.length};});
  return {today,period:{start,end:today,days},overallRate,totalCompletions:total,xp,level:Math.floor(xp/100)+1,habits:rows,recommendations,achievements,calendar};
}
