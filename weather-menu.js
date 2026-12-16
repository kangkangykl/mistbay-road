/* MISTBAY • garage weather selector. The scene owns the final applied mode.
   Separate preference only: never touch a lap, a tour slot or a leaderboard key. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id), rail=$('weatherMenu');
 const buttons=Array.from(rail.querySelectorAll('button[data-weather]'));
 const modes=buttons.map(b=>b.dataset.weather), key='mistbay.weather.v1';
 let mode='day', busy=false;
 try{
  const saved=localStorage.getItem(key);
  if(modes.includes(saved))mode=saved;
 }catch{} // file: / restricted storage: keep the preference in memory.
 function paint(){
  rail.setAttribute('aria-busy',String(busy));
  for(const b of buttons){
   const selected=b.dataset.weather===mode;
   b.setAttribute('aria-pressed',String(selected));
   b.classList.toggle('active',selected);
  }
 }
 const available=()=>!busy&&document.body.dataset.phase==='menu'&&!$('shell').hidden&&
  !$('home').hidden&&$('keys').hidden&&$('load').hidden;
 function choose(next){
  if(!available()||next===mode||!modes.includes(next))return;
  mode=next;busy=true;paint();
  window.dispatchEvent(new CustomEvent('wb:weather',{detail:{mode}}));
 }
 // The visual bridge can fall back to daylight. Save what was actually mounted.
 window.addEventListener('wb:weather-status',e=>{
  const state=e.detail;
  if(!state||!modes.includes(state.mode))return;
  busy=!!state.busy;
  if(!busy){
   mode=state.mode;
   try{if(localStorage.getItem(key)!==mode)localStorage.setItem(key,mode)}catch{}
  }
  paint();
 });
 buttons.forEach((b,i)=>{
  b.addEventListener('click',()=>choose(b.dataset.weather));
  b.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||!available())return;
   // Within this row Space/Enter activate the focused button, arrows navigate.
   if(e.code==='Space'||e.code==='Enter'||e.code==='NumpadEnter'){
    e.stopPropagation();if(e.repeat)e.preventDefault();return;
   }
   const direction=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0;
   if(!direction&&e.code!=='Home'&&e.code!=='End')return;
   e.preventDefault();e.stopPropagation();if(e.repeat)return;
   const next=e.code==='Home'?0:e.code==='End'?modes.length-1:(i+direction+modes.length)%modes.length;
   buttons[next].focus();choose(modes[next]);
  });
 });
 document.addEventListener('keydown',e=>{
  if(e.code!=='KeyT'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||
   !available()||e.target?.closest?.('input,textarea,select,[contenteditable]'))return;
  e.preventDefault();
  document.activeElement?.blur?.();
  choose(modes[(modes.indexOf(mode)+1)%modes.length]);
 });
 window.WBWeatherMenu=Object.freeze({get value(){return mode}});
 paint();
})();
