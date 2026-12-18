window.dataLayer = window.dataLayer || [];
const course = document.body.dataset.program;
const shortCourse = document.body.dataset.courseShort || course;
const slug = document.body.dataset.slug || 'ai-machine-learning';
const event = (name, extra = {}) => window.dataLayer.push({event: name, course, ...extra});
const mainForm = document.querySelector('#enquire');
const popup = document.querySelector('#enquiry-popup');
const started = Date.now();
const AUTO_DELAY = 15000;
const EXIT_DELAY = 45000;
const DISMISS_COOLDOWN = 20000;
const state = { timed: false, exit: false, submitted: false, lastDismissed: 0, activeType: '', previousFocus: null };
const sessionKey = name => 'scope:'+slug+':enquiry:' + name;
function seen(name){try{return sessionStorage.getItem(sessionKey(name)) === '1'}catch{return false}}
function remember(name){try{sessionStorage.setItem(sessionKey(name),'1')}catch{}}
function trackContact(root) {
 root.querySelectorAll('a[href^="tel:"],a[href^="https://wa.me/"]').forEach(a => a.addEventListener('click', () => event(a.href.startsWith('tel:') ? 'scope_call_click' : 'scope_whatsapp_click', {placement: a.closest('.enquiry-popup') ? 'popup' : a.closest('.mobilebar') ? 'mobile_bar' : a.closest('.lead') ? 'enquiry_form' : 'header_or_footer'})));
}
trackContact(document);
document.querySelectorAll('a[href="#enquire"]').forEach(a => a.addEventListener('click', () => event('scope_enquiry_cta_click')));
// Paste your Google Apps Script web-app URL here to save leads to the Google Sheet.
const LEADS_ENDPOINT = 'https://script.google.com/macros/s/AKfycbyCRC4OYmWa_l3r89rKtw-2BYEB78pFtjTb4FmI7_GG3ycC1-oG4Ncegjb8KBHGyYuXHQ/exec';
function saveLead(data, requestedCourse, placement){
 if(!LEADS_ENDPOINT) return;
 try{
  const body = new URLSearchParams({
   course: requestedCourse, name: data.get('name')||'', phone: data.get('phone')||'', email: data.get('email')||'',
   qualification: data.get('qualification')||'', mode: data.get('mode')||'', placement: placement||'',
   page: location.href
  });
  fetch(LEADS_ENDPOINT, {method:'POST', mode:'no-cors', body});
 }catch(err){}
}
function bindForm(form, placement) {
 form.addEventListener('submit', function(e) {
  e.preventDefault();
  const data = new FormData(form);
  const requestedCourse = data.get('interest') || course;
  const text = 'Hello SCOPE, I would like course details, fees and batch information for '+requestedCourse+'.\n\nName: '+data.get('name')+'\nMobile: '+data.get('phone')+'\nEmail: '+(data.get('email')||'Not provided')+'\nQualification: '+data.get('qualification')+'\nStudy mode: '+data.get('mode');
  const url = 'https://wa.me/918530388815?text='+encodeURIComponent(text);
  state.submitted = true;
  saveLead(data, requestedCourse, placement === 'popup' ? state.activeType : placement);
  remember('submitted');
  event('scope_enquiry_whatsapp_open', {placement: placement === 'popup' ? state.activeType : placement, program_interest: requestedCourse});
  form.querySelector('[role="status"]').textContent = 'Please send the prepared message in WhatsApp to complete your enquiry.';
  window.open(url,'_blank','noopener,noreferrer');
 });
}
if(mainForm) bindForm(mainForm,'hero');
let popupForm;
if(mainForm && popup && typeof popup.showModal === 'function'){
 popupForm = mainForm.cloneNode(true);
 popupForm.id = 'popup-lead';
 popupForm.querySelectorAll('[id]').forEach(el => {el.id='popup-'+el.id});
 popupForm.querySelectorAll('label[for]').forEach(el => el.htmlFor='popup-'+el.htmlFor);
 popupForm.querySelector('h2').id='popup-title';
 popupForm.querySelector('[role="status"]').textContent='';
 popup.querySelector('.popup-form-slot').append(popupForm);
 bindForm(popupForm,'popup');
 trackContact(popupForm);
 popup.querySelector('.popup-close').addEventListener('click',()=>popup.close());
 popup.addEventListener('click',e=>{if(e.target===popup){const rect=popup.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)popup.close()}});
 popup.addEventListener('close',()=>{
  document.body.classList.remove('popup-open');
  state.lastDismissed=Date.now();
  event('scope_enquiry_popup_close',{trigger:state.activeType});
  if(state.previousFocus instanceof HTMLElement && document.contains(state.previousFocus)) state.previousFocus.focus({preventScroll:true});
 });
}
function formInProgress(){
 if(!mainForm) return false;
 if(mainForm.contains(document.activeElement))return true;
 return [...mainForm.querySelectorAll('input:not([type="checkbox"]),select')].some(el => el.value.trim() !== '');
}
function canShow(type){
 return !!popupForm && !popup.open && !state[type] && !seen(type) && !state.submitted && !seen('submitted') && !document.hidden && !formInProgress() && Date.now()-state.lastDismissed >= DISMISS_COOLDOWN;
}
function showPopup(type){
 if(!canShow(type))return false;
 state.previousFocus=document.activeElement;
 state.activeType=type;
 popupForm.querySelector('h2').textContent=type==='exit'?'Before you go — get your '+shortCourse+' course details':'Interested in '+shortCourse+' training?';
 popupForm.querySelector('h2 + p').textContent=type==='exit'?'Request the syllabus, batch details and fees before you leave.':'Get the detailed syllabus, fees and a free counselling session.';
 popupForm.querySelector('[type="submit"]').textContent=type==='exit'?'Request Course Details':'Get Course Details';
 popup.showModal();
 document.body.classList.add('popup-open');
 state[type]=true;remember(type);
 event('scope_enquiry_popup_view',{trigger:type});
 return true;
}
function timedAttempt(){
 if(state.timed||seen('timed')||state.exit||seen('exit')||state.submitted||seen('submitted'))return;
 if(!showPopup('timed')) setTimeout(timedAttempt,5000);
}
setTimeout(timedAttempt,AUTO_DELAY);
// Desktop exit intent: allow time to browse before showing, without intercepting navigation or back.
document.addEventListener('mouseout',e=>{
 if(Date.now()-started<EXIT_DELAY||e.relatedTarget||e.clientY>8||!window.matchMedia('(hover: hover) and (pointer: fine)').matches)return;
 showPopup('exit');
});
