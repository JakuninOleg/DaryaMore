'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const preview = location.protocol === 'file:' && all('main article').length > 1;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const nav = $('#nav'), menu = $('.menu');
const compact = matchMedia('(max-width: 1119px)');
function updateMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  nav.classList.toggle('show',open);
}
menu.hidden=false;
compact.addEventListener('change',()=>updateMenu(false));
document.addEventListener('focusin',event=>{
  if(nav.classList.contains('show') && !nav.contains(event.target) && event.target!==menu) updateMenu(false);
});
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
const up = $('.to-top');
up.hidden=false;
up.addEventListener('click',()=>{
  $('header .brand').focus({preventScroll:true});
  window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
});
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
      if(entry.boundingClientRect.top>innerHeight*.25) node.classList.add('reveal');
      reveals.unobserve(node);
    }
  },{rootMargin:'0px 0px -3% 0px'});
  all('.formats h2,.format,.portrait,.bio,.faq-title,.invitation .wrap,.steps li,.story-main h2,.sidephoto,.paper-scene,.art-session img,.interview-intro,.resonance img,.ethos h2,.ethos p,.collage,.deck img,.thoughts,.next,.circle-next>div').forEach(node=>reveals.observe(node));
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

const form=$('#request');
const formats={sound:'Личная сессия с поющими чашами',circle:'Женский круг',help:'Пока выбираю'};
function choose(value) {
  if(!form)return;
  if(!Object.hasOwn(formats,value))value='sound';
  form.elements.choice.value=value;
  $('.gift').hidden=value!=='sound';
  $('#message').placeholder=({sound:'В какие дни тебе удобно? Что хочешь уточнить?',circle:'Например, можно ли прийти вдвоём?',help:'Что ты хочешь узнать до записи?'})[value];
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
        status.textContent=response.status===429?'Слишком много попыток. Подожди минуту и попробуй снова.':'Заявка не ушла. Попробуй ещё раз через пару минут, поля заполнять заново не придётся.';
      }
    }catch{
      status.textContent='Не удалось получить ответ от сайта. Проверь подключение и попробуй ещё раз.';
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
  articles.forEach(p=>p.hidden=p!==page);
  document.body.dataset.page=page.id;
  if (preview) document.title=page.dataset.title;
  if (page.id==='booking') choose(preview?section:new URLSearchParams(location.search).get('format'));
  all('nav a,.header-button').forEach(a=>{
    const active=preview?a.hash==='#'+page.id
      :a.pathname===location.pathname.replace(/index\.html$/,'') && (!a.hash||a.hash===location.hash);
    if(active)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if(!preview)return;
  const target=section && ['about','formats','choose'].includes(section)?page.querySelector('#'+section):null;
  if(target)target.scrollIntoView({behavior:changed?'instant':'auto'});
  else window.scrollTo({top:0,behavior:'instant'});
}
if(preview)history.scrollRestoration='manual';
window.addEventListener('hashchange',navigate);
navigate();
for (const [controls,panels] of [['.art-cards','#reading>div'],['.tonal','.tone-text>p']]) {
  const panel=$(controls);
  if(!panel)continue;
  const tabs=all('button',panel), items=all(panels);
  const select=index=>{
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
    items.forEach((item,i)=>item.hidden=i!==index);
  };
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>select(i));
    tab.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      const next=(i+tabs.length+(e.key==='ArrowRight'?1:-1))%tabs.length;
      tabs[next].focus();
      select(next);
    });
  });
}
if(!preview && location.pathname==='/' && location.hash==='#darya')document.getElementById('about')?.scrollIntoView({behavior:'instant'});
