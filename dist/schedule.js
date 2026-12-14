(function(){
'use strict';
const c=window.ConferenceCore,esc=window.HubCore.escapeHTML;
let records=[],ready=false,mountId=0;
function label(iso){return c.dateLabel(iso);}
function message(node,text,success=false){node.textContent=text;node.className=success?'success-text form-status':'error-text form-status';}
async function request(action,body){const response=await fetch('/api/hub'+(action?'?action='+action:''),body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});const data=await response.json().catch(()=>({error:'The service is unavailable. Please try again.'}));if(!response.ok)throw Error(data.error||'Please try again.');return data;}
function management(){try{return JSON.parse(localStorage.getItem('pccm-presentations')||'{}');}catch{return {};}}
function saveManagement(date,token){try{const values=management();if(token)values[date]=token;else delete values[date];localStorage.setItem('pccm-presentations',JSON.stringify(values));}catch{}}
function booked(date){return records.filter(r=>r.date===date);}
function row(date){
 const f=c.fixed[date],presenters=booked(date),open=c.openTo(presenters);
 const details=f?`<h3 class="schedule-topic">${esc(f.topic)}</h3><div class="schedule-meta">${esc(f.detail)}</div>`
  :presenters.length?presenters.map(r=>`<h3 class="schedule-topic">${esc(r.topic)}</h3><div class="schedule-meta">${esc(r.name)} · ${esc(r.kind)}</div>`).join('')+(open==='first-year'?'<div class="schedule-meta slot-open">One more spot open for a first-year fellow</div>':'')
  :`<h3 class="schedule-topic">Presenter Slot</h3><div class="schedule-meta slot-open">${ready?'Open for sign-up':'Sign-up not available yet'}</div>`;
 const cancelButton=!f&&presenters.length&&management()[date]?`<button class="text-button" data-cancel="${date}">Cancel my slot</button>`:'';
 const bookButton=!f&&ready&&open!=='none'?`<button class="button" data-book="${date}">${open==='first-year'?'First-year sign-up':'Sign up to present'}</button>`:'';
 return `<article class="schedule-row"><div class="schedule-date">${esc(new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}))}<small>Monday · noon CT</small></div><div>${details}</div><div class="schedule-actions">${cancelButton}${bookButton}<button class="text-button" data-calendar="${date}">Add to calendar</button></div></article>`;
}
function draw(){const target=document.getElementById('research-schedule');if(!target)return;let month='';target.innerHTML=c.dates().map(date=>{const key=date.slice(0,7);let heading='';if(key!==month){month=key;heading=`<h2 class="schedule-month">${esc(new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'}))}</h2>`;}return heading+row(date);}).join('');target.querySelectorAll('[data-book]').forEach(button=>button.addEventListener('click',()=>showForm(button.dataset.book)));target.querySelectorAll('[data-calendar]').forEach(button=>button.addEventListener('click',()=>calendar(button.dataset.calendar)));target.querySelectorAll('[data-cancel]').forEach(button=>button.addEventListener('click',()=>cancel(button.dataset.cancel)));}
function calendar(date){const timestamp=c.startTime(date).toISOString().replace(/[-:]/g,'').replace('.000','');const topics=c.fixed[date]?[c.fixed[date].topic]:booked(date).map(r=>r.topic);const text=(topics.length?'PCCM Research: '+topics.join(' / '):'PCCM research conference').replace(/[\\,;\n]/g,char=>'\\'+char);const file=new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//CTS Research Hub//Research Conference//EN\r\nBEGIN:VEVENT\r\nUID:pccm-'+date+'@ctsresearchhub.org\r\nDTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace('.000','')+'\r\nDTSTART:'+timestamp+'\r\nSUMMARY:'+text+'\r\nDESCRIPTION:Second and fourth Mondays at noon Central. Confirm location with the section.\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n'],{type:'text/calendar'});const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download='PCCM-research-'+date+'.ics';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);}
function showForm(date){const panel=document.getElementById('booking-panel'),shared=c.openTo(booked(date))==='first-year';const roleOptions=shared?`<option>${esc(c.roles[0])}</option>`:'<option value="">Choose one</option>'+c.roles.map(role=>`<option>${esc(role)}</option>`).join('');panel.innerHTML=`<form id="presenter-form" class="booking-form"><h2>Present on ${esc(label(date))}</h2><p>Noon Central · PCCM research conference</p><div class="form-pair"><label>Your name<input name="name" autocomplete="name" required maxlength="100"></label><label>LSU Health email<input name="email" type="email" autocomplete="email" placeholder="you@lsuhsc.edu" required maxlength="254" pattern="[^@\\s]+@lsuhsc\\.edu"></label></div><label>Who is presenting?<select name="role" required>${roleOptions}</select></label><p class="quiet-note">${shared?'One first-year fellow is already presenting. This second spot is for another first-year fellow.':'Two first-year fellows can share a date. Everyone else has the full session.'}</p><label>Presentation topic<input name="topic" required maxlength="200" placeholder="A short working title is fine"></label><label>Type of presentation<select name="kind"><option>Work in progress</option><option>New project or proposal</option><option>Research results</option><option>Manuscript discussion</option></select></label><div class="form-trap" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off" aria-label="Leave blank"></div><p class="quiet-note">Your name and topic will appear on this public schedule; your email will remain private. Please use your own @lsuhsc.edu address. Do not include patient information.</p><label class="check-label"><input type="checkbox" name="consent" required>I agree to display my name and presentation topic.</label><button class="button" type="submit">Reserve this date</button> <button class="text-button" type="button" id="close-booking">Close</button><p id="booking-status" role="status" tabindex="-1"></p></form>`;panel.scrollIntoView({behavior:'smooth',block:'start'});panel.querySelector('input[name="name"]').focus({preventScroll:true});document.getElementById('close-booking').onclick=()=>panel.innerHTML='';document.getElementById('presenter-form').onsubmit=async event=>{event.preventDefault();const form=event.target,status=document.getElementById('booking-status'),button=form.querySelector('button[type="submit"]'),values=Object.fromEntries(new FormData(form));if(!c.isEmail(values.email)){message(status,'Please use your @lsuhsc.edu email address.');return;}button.disabled=true;message(status,'Saving your presentation…',true);try{const result=await request('book',{...values,date});saveManagement(date,result.manageToken);records=result.bookings;draw();const manageLink=location.origin+'/#conferences?date='+date+'&manage='+encodeURIComponent(result.manageToken);status.className='success-text form-status';status.innerHTML=`Your presentation is reserved for ${esc(label(date))}. <a href="${esc(manageLink)}">Save this private link to cancel your booking</a>.`;form.reset();button.hidden=true;status.focus();}catch(error){message(status,error.message);button.disabled=false;}};}
async function cancel(date,token){const panel=document.getElementById('booking-panel');panel.innerHTML=`<div class="booking-form"><h2>Cancel Your Presentation?</h2><p>${esc(label(date))} · noon Central</p><button class="button" id="confirm-cancel">Cancel my presentation</button><p id="cancel-status" role="status"></p></div>`;panel.scrollIntoView({behavior:'smooth'});document.getElementById('confirm-cancel').onclick=async event=>{event.target.disabled=true;try{const result=await request('cancel',{date,manageToken:token||management()[date]});records=result.bookings;saveManagement(date,null);draw();message(document.getElementById('cancel-status'),'Your presentation has been canceled. Your spot is available again.',true);}catch(error){message(document.getElementById('cancel-status'),error.message);event.target.disabled=false;}};}
async function mount(params){const id=++mountId;ready=false;records=[];draw();try{const result=await request('schedule');if(id!==mountId||!document.getElementById('research-schedule'))return;ready=result.bookingEnabled;records=result.bookings||[];draw();if(params.get('manage')&&params.get('date'))cancel(params.get('date'),params.get('manage'));else if(params.get('date')&&c.dates().includes(params.get('date')))showForm(params.get('date'));}catch{if(id===mountId&&document.getElementById('research-schedule')){draw();document.getElementById('research-schedule').insertAdjacentHTML('afterbegin','<p class="quiet-note">The recurring dates are below. Online sign-up is being connected; reservations are not open yet.</p>');}}}
// FormSubmit's opaque destination alias is intended for public form code.
// Keep the reviewer's email address exclusively in private server settings.
const grantEndpoint='https://formsubmit.co/ajax/1799bc22492c82be57404fc6ec8faec9';
function sendGrantNotification(values,reference){
 // Use the ordinary HTML POST documented by FormSubmit and proven by the demo.
 // A top-level form submission does not depend on AJAX/CORS support.
 const notification=document.createElement('form');
 notification.method='POST';notification.action=grantEndpoint.replace('/ajax/','/');
 notification.hidden=true;
 const fields={_subject:'Lowenstein PCCM Micro-Grants application — '+reference,_template:'table',_next:'https://www.ctsresearchhub.org/#microgrants?receipt='+encodeURIComponent(reference),name:values.name,email:values.email,'Training level':values.level,'Project description':values.project,'Funding need':values.need,'Budget requested (USD)':Number(values.budget),'Application reference':reference,'Submitted at':new Date().toISOString()};
 for(const [name,value]of Object.entries(fields)){const input=document.createElement('input');input.type='hidden';input.name=name;input.value=String(value);notification.appendChild(input);}
 document.body.appendChild(notification);notification.submit();notification.remove();
}

function bindGrant(){
 const form=document.getElementById('microgrant-form'),button=document.getElementById('grant-submit'),status=document.getElementById('grant-status');
 let saved=null;
 const receipt=new URLSearchParams(location.hash.split('?')[1]||'').get('receipt');
 const receiptMessage=receipt&&/^LPMG-[0-9]{8}-[A-F0-9]{10}$/.test(receipt)?'Application saved. Reference: '+receipt+'. The email service has returned you to this page. Inbox delivery still requires confirmation.':'';
 button.disabled=true;status.textContent='Checking application availability…';
 request('status').then(state=>{button.disabled=!state.grantsEnabled;status.textContent=state.grantsEnabled?receiptMessage:'Online applications will open once submission processing is connected.';status.className='quiet-note form-status';}).catch(()=>{status.textContent='Online applications will open once submission processing is connected.';status.className='quiet-note form-status';});
 function notifySaved(){
  message(status,'Application saved. Reference: '+saved.reference+'. Continuing to the email service to complete the review notification…',true);
  button.type='button';button.textContent='Continue email notification';button.onclick=notifySaved;button.disabled=false;
  try{sendGrantNotification(saved.values,saved.reference);}
  catch{message(status,'Application saved. Reference: '+saved.reference+'. The email step could not open. Use Continue email notification to try again.');}
 }

 form.onsubmit=async event=>{
  event.preventDefault();if(saved)return notifySaved();
  const values=Object.fromEntries(new FormData(form));
  if(!c.isEmail(values.email)){message(status,'Please use your @lsuhsc.edu email address.');return;}
  button.disabled=true;message(status,'Saving your application…',true);
  try{
   const result=await request('microgrant',values);
   saved={reference:result.reference,values};form.reset();
   notifySaved();
  }catch(error){message(status,error.message);status.focus();button.disabled=false;}
 };
}

window.HubSchedule={mount,bindGrant};
})();
