'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const preview = location.protocol === 'file:' && all('main article').length > 1;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const nav = $('#nav'), menu = $('.menu');
function updateMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  nav.classList.toggle('show',open);
}
menu.addEventListener('click',()=>updateMenu(!nav.classList.contains('show')));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('show')) {
    updateMenu(false);
    menu.focus();
  }
});
document.addEventListener('click',e=>{
  if (!menu.contains(e.target)) updateMenu(false);
  if (preview && e.target.closest('a')?.hash===location.hash && location.hash) {
    e.preventDefault();
    navigate();
  }
});
const privacy = $('#privacy');
all('.privacy').forEach(button => button.addEventListener('click',()=>privacy.showModal()));
$('.close', privacy).onclick = () => privacy.close();
privacy.addEventListener('click', e=>{
  if(e.target!==privacy)return;
  const r=privacy.getBoundingClientRect();
  if (e.clientX<r.left || e.clientY<r.top || e.clientX>r.right || e.clientY>r.bottom) privacy.close();
});

// Animate content as it enters the viewport. All content is visible without JS.
if (!reduced.matches && 'IntersectionObserver' in window) {
  const reveals = new IntersectionObserver(entries=>{
    for(const entry of entries) if(entry.isIntersecting) {
      const node=entry.target;
      if(entry.boundingClientRect.top>0) node.classList.add('reveal');
      reveals.unobserve(node);
    }
  },{rootMargin:'0px 0px -3% 0px'});
  all('.formats h2,.format,.portrait,.bio,.faq>div,.invitation .wrap,.steps li,.story-main h2,.sidephoto,.prep-image,.prep-text,.soundtrack,.ethos h2,.ethos p,.collage,.deck img,.thoughts,.next,.circle-next>div').forEach(node=>reveals.observe(node));
}
const deck=$('.deck');
if(deck){
  const cards=all('.cards>div',deck);
  let current=0;
  function showCard(delta){
    current=(current+delta+cards.length)%cards.length;
    cards.forEach((card,i)=>card.hidden=i!==current);
    $('.deck-controls span',deck).textContent=[current+1,cards.length].map(n=>String(n).padStart(2,'0')).join(' / ');
  }
  all('.deck-controls button',deck).forEach((btn,i)=>btn.onclick=()=>showCard(i?1:-1));
  deck.onkeydown=e=>{
    if (['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault(); showCard(e.key==='ArrowRight'?1:-1); }
  };
  let touch;
  deck.addEventListener('touchstart', e=>touch=e.touches[0],{passive:true});
  deck.addEventListener('touchend', e=>{
    if(!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.6)showCard(dx<0?1:-1);
    touch=null;
  },{passive:true});
}

// One minute of synthesized surf and gently detuned, decaying bowl partials.
// Created only on a user gesture. Suspending the clock also pauses the score.
function score(ctx) {
  const master=ctx.createGain(), start=ctx.currentTime;
  master.connect(ctx.destination);
  master.gain.setValueAtTime(0,start);
  master.gain.linearRampToValueAtTime(.48,start+1.4);
  master.gain.setValueAtTime(.48,start+54);
  master.gain.linearRampToValueAtTime(0,start+59.95);
  const noise=ctx.createBuffer(2,ctx.sampleRate*6,ctx.sampleRate);
  for(let ch=0;ch<2;ch++){
    const data=noise.getChannelData(ch);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  [420,1250].forEach((cutoff,idx)=>{
    const wave=ctx.createBufferSource(), tone=ctx.createBiquadFilter(), level=ctx.createGain();
    wave.buffer=noise;
    wave.loop=true;
    wave.playbackRate.value=idx ? .82 : 1;
    tone.type='lowpass';
    tone.frequency.value=cutoff;
    tone.Q.value=-3;
    wave.connect(tone).connect(level).connect(master);
    const volume=idx ? .048 : .26;
    level.gain.setValueAtTime(volume*.25,start);
    for(let t=0;t<60;t+=8.65){
      level.gain.linearRampToValueAtTime(volume,start+t+2.7+idx*.9);
      level.gain.linearRampToValueAtTime(volume*.26,start+t+8.5);
    }
    wave.start(start); wave.stop(start+60);
  });
  [[1.6,261.63],[15.2,392],[28,329.63],[41.4,261.63]].forEach(([t,hz])=>{
    [[1,.25,15],[1.0025,.102,14],[2.708,.039,6.8],[5.16,.009,3.8],[8.2,.003,1.8]].forEach(([ratio,amp,duration])=>{
      const osc=ctx.createOscillator(), env=ctx.createGain(), at=start+t;
      osc.frequency.value=hz*ratio;
      env.gain.setValueAtTime(0,at);
      env.gain.linearRampToValueAtTime(amp,at+(ratio>2 ? .035 : .14));
      env.gain.exponentialRampToValueAtTime(.00005,at+duration);
      osc.connect(env).connect(master);
      osc.start(at); osc.stop(at+duration+.01);
    });
  });
  return start;
}
let activePlayer;
all('.soundtrack').forEach(box=>{
  const button=$('.listen',box), track=$('.track',box), time=$('.time',box), direction=$('.direction',box);
  const cues=[
    'Прислушайся к первой ноте. Заметь, что слышно за ней, пока она затихает.',
    'Попробуй различить в шуме прибоя одну волну. Где она начинается и когда уходит?',
    'Теперь послушай звуки вокруг себя. Какой из них ближе всего к тебе?',
    'Ещё немного побудь в тишине. Когда захочешь, возвращайся к своим делам.'
  ];
  const bars=Array.from({length:64},(_,i)=>{
    const bar=document.createElement('i');
    const size=8+Math.pow(Math.sin(i*.22+.26),2)*62+Math.sin(i*12.97)**2*27;
    bar.style.setProperty('--bar',size+'%');
    return track.appendChild(bar);
  });
  let ctx, start, timer, busy=false;
  function state(playing,label) {
    button.classList.toggle('playing',playing);
    button.setAttribute('aria-label',label);
    clearInterval(timer);
    if(playing)timer=setInterval(tick,220);
  }
  function tick(){
    if(!ctx)return;
    const seconds=Math.max(0,ctx.currentTime-start);
    const rest=Math.ceil(60-seconds);
    const cue=cues[seconds<15?0:seconds<30?1:seconds<49?2:3];
    if(direction.textContent!==cue)direction.textContent=cue;
    if(rest<=0){
      ctx.close().catch(()=>{});
      ctx=null;
      activePlayer=null;
      state(false,'Повторить практику');
      direction.textContent='Минута закончилась. Что сейчас слышно вокруг тебя?';
      time.textContent='1:00';
      bars.forEach(b=>b.classList.remove('filled'));
      return;
    }
    time.textContent=rest===60?'1:00':'0:'+String(rest).padStart(2,'0');
    bars.forEach((bar,i)=>bar.classList.toggle('filled',i<seconds/60*bars.length));
  }
  async function pause(){
    state(false,'Продолжить практику');
    if(ctx && ctx.state==='running')await ctx.suspend();
  }
  button.onclick=async()=>{
    if(busy)return;
    busy=true;
    try{
      if(button.classList.contains('playing')){await pause();return;}
      if(activePlayer && activePlayer!==pause) await activePlayer();
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        start=score(ctx);
      }
      activePlayer=pause;
      await ctx.resume();
      state(true,'Поставить на паузу');
      tick();
    }catch{
      if(ctx)ctx.close().catch(()=>{});
      ctx=null;
      state(false,'Повторить');
      direction.textContent='Не удалось включить звук. Попробуй открыть страницу в другом браузере.';
    }finally{busy=false;}
  };
});
window.addEventListener('pagehide',()=>activePlayer?.());

const form=$('#request');
const formats={sound:'Личная сессия с поющими чашами',circle:'Женский круг',help:'Пока выбираю'};
function choose(value) {
  if(!form)return;
  if(!Object.hasOwn(formats,value))value='sound';
  form.elements.choice.value=value;
  $('.gift').hidden=value!=='sound';
  $('#message').placeholder=({sound:'Удобные даты или вопрос о сессии',circle:'Что хочешь узнать о ближайшем круге?',help:'Как бы тебе хотелось провести встречу?'})[value];
}
if(form) {
  const {contact,person,choice,message,gift,consent}=form.elements;
  const submit=$('.submit',form), label=$('span',submit), status=$('.status',form);
  let sending=false;
  submit.disabled=false;
  if(preview)label.textContent='Проверить заявку';
  all('[name=choice]',form).forEach(input=>input.onchange=()=>{
    choose(choice.value);
    history.replaceState(null,'',preview?'#booking/'+choice.value:'?format='+choice.value);
  });
  form.addEventListener('input',e=>{
    if(e.target.setCustomValidity)e.target.setCustomValidity('');
    status.textContent='';
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(sending)return;
    const who=person.value.trim(), address=contact.value.trim();
    const validContact=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ||
      /^@[a-zA-Z][a-zA-Z0-9_]{3,31}$/.test(address) ||
      (/^\+?[\d ()-]+$/.test(address) && /^\d{7,15}$/.test(address.replace(/\D/g,'')));
    person.setCustomValidity(who?'':'Укажи своё имя.');
    contact.setCustomValidity(validContact?'':'Укажи электронную почту, телефон с кодом или имя в Telegram с @.');
    if(!form.reportValidity()||!consent.checked)return;
    if(preview || location.origin!=='https://daryamore.ru') {
      status.textContent='Всё заполнено. Это предварительный просмотр, данные не отправлены. Отправить заявку можно на daryamore.ru.';
      return;
    }
    const payload={
      'Контакт':address,'Имя':who,'Формат':formats[choice.value],
      ...(choice.value==='sound'?{'Есть сертификат':gift.checked}:{}),
      'Комментарий':message.value.trim(),
      'Согласие на обработку данных для ответа':true
    };
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),20000);
    sending=true;
    status.textContent='';
    form.setAttribute('aria-busy','true');
    const controls=Array.from(form.elements).filter(el=>el.tagName!=='FIELDSET' && !el.classList.contains('privacy'));
    controls.forEach(el=>el.disabled=true);
    label.textContent='Отправляю…';
    try {
      const response=await fetch('https://jakuninoleg.dev/api/landing-lead',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
        signal:controller.signal,credentials:'omit',referrerPolicy:'origin'
      });
      const result=await response.json().catch(()=>null);
      if(response.ok && result?.ok===true){
        form.hidden=true;
        form.reset();
        const done=$('#sent');
        done.hidden=false;
        done.focus({preventScroll:true});
        done.scrollIntoView({block:'center'});
      }else{
        status.textContent=response.status===429?'Слишком много попыток. Подожди минуту и попробуй снова.':'Не удалось отправить заявку. Данные остались в форме. Попробуй ещё раз чуть позже.';
      }
    }catch{
      status.textContent='Связь прервалась. Подтверждение отправки не получено. Проверь подключение и попробуй ещё раз.';
    }finally{
      clearTimeout(timeout);
      controls.forEach(el=>el.disabled=false);
      form.removeAttribute('aria-busy');
      label.textContent='Отправить заявку';
      sending=false;
    }
  });
}
function navigate() {
  const [route,section]=location.hash.slice(1).split('/');
  const articles=all('main article');
  const page=preview?articles.find(p=>p.id===route)||articles[0]:articles[0];
  const changed=page.id!==document.body.dataset.page;
  if(changed)activePlayer?.();
  articles.forEach(p=>p.hidden=p!==page);
  document.body.dataset.page=page.id;
  if (preview) document.title=page.dataset.title;
  if (page.id==='booking') choose(preview?section:new URLSearchParams(location.search).get('format'));
  all('nav a,.header-button').forEach(a=>{
    const active=preview?a.hash==='#'+page.id || (section&&a.hash===location.hash)
      :a.pathname===location.pathname && (!a.hash||a.hash===location.hash);
    if(active)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if(!preview)return;
  const target=page.id==='home' && ['darya','formats','listen'].includes(section)?document.getElementById(section):null;
  if(target)target.scrollIntoView({behavior:changed?'instant':'auto'});
  else window.scrollTo({top:0,behavior:'instant'});
}
if(preview)history.scrollRestoration='manual';
window.addEventListener('hashchange',navigate);
navigate();
