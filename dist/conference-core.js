(function(root){
'use strict';
const zone='America/Chicago';
// Second and fourth Mondays. Skipped dates have no conference; fixed sessions are shown but cannot be booked.
const skipped=['2026-12-28','2027-02-08'];
const fixed={'2026-12-14':{topic:'BE/NTM Cohort Studies',detail:'Jensen / MacRae'}};
function centralToday(now=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now);}
function dates(now=new Date(),count=12){const today=centralToday(now),[year,month]=today.split('-').map(Number),out=[];for(let offset=0;out.length<count&&offset<18;offset++){const first=new Date(Date.UTC(year,month-1+offset,1));const firstMon=1+(1-first.getUTCDay()+7)%7;for(const d of [firstMon+7,firstMon+21]){const iso=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),d)).toISOString().slice(0,10);if(iso>=today&&!skipped.includes(iso))out.push(iso);}}return out.slice(0,count);}
function bookable(now=new Date()){return dates(now).filter(date=>!fixed[date]);}
// Two first-year fellows may share a session; every other presenter takes the whole session.
const roles=['First-year fellow','Second- or third-year fellow','Faculty','Other'];
function openTo(bookings){if(!bookings.length)return 'anyone';return bookings.length===1&&bookings[0].firstYear===true?'first-year':'none';}
function dateLabel(iso){return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(iso+'T12:00:00Z'));}
function isEmail(email){return typeof email==='string'&&/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@lsuhsc\.edu$/i.test(email)&&email.length<=254;}
function startTime(iso){const noon=new Date(iso+'T12:00:00Z');const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,timeZoneName:'shortOffset'}).formatToParts(noon);const offset=Number(parts.find(p=>p.type==='timeZoneName').value.replace('GMT',''));return new Date(noon.getTime()-offset*3600000);}
const api={dates,bookable,roles,openTo,fixed,skipped,dateLabel,isEmail,startTime,centralToday,zone};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.ConferenceCore=api;
})(typeof window!=='undefined'?window:globalThis);
