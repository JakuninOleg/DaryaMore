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
const up = $('.to-top');
up.hidden=false;
up.addEventListener('click',()=>{
  $('header .brand').focus({preventScroll:true});
  window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
});
if(preview) {
  all('a[data-doc]').forEach(link=>link.addEventListener('click',e=>{
    e.preventDefault();
    const modal=document.getElementById('preview-'+link.dataset.doc);
    modal.showModal();
    modal.scrollTop=0;
  }));
  all('.doc-modal').forEach(modal=>{
    $('.close',modal).onclick=()=>modal.close();
    modal.addEventListener('click',e=>{
      if(e.target!==modal)return;
      const r=modal.getBoundingClientRect();
      if(e.clientX<r.left || e.clientY<r.top || e.clientX>r.right || e.clientY>r.bottom)modal.close();
    });
  });
}

// Animate content as it enters the viewport. All content is visible without JS.
if (!reduced.matches && 'IntersectionObserver' in window) {
  const reveals = new IntersectionObserver(entries=>{
    for(const entry of entries) if(entry.isIntersecting) {
      const node=entry.target;
      if(entry.boundingClientRect.top>innerHeight*.25) node.classList.add('reveal');
      reveals.unobserve(node);
    }
  },{rootMargin:'0px 0px -3% 0px'});
  all('.formats h2,.format,.portrait,.bio,.faq-title,.invitation .wrap,.steps li,.story-main h2,.sidephoto,.paper-scene,.art-session img,.interview-intro,.preparation img,.ethos h2,.ethos p,.collage,.deck img,.thoughts,.next,.circle-next>div').forEach(node=>reveals.observe(node));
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
const formats={sound:'Индивидуальный сеанс с поющими чашами',circle:'Женский круг',help:'Вопрос Дарье'};
const bookingText={
  sound:'Оставь контакт, и я предложу свободные даты для сеанса с поющими чашами в Сочи.',
  gift:'Оставь контакт, и мы подберём дату первого сеанса по сертификату.',
  circle:'Я пришлю тему, программу и дату ближайшего женского круга в Сочи. Если вас двое, напиши об этом.',
  help:'Задай вопрос о сеансе или женском круге. Если пока выбираешь, я помогу определиться.'
};
function choose(value,withGift=false) {
  if(!form)return;
  if(!Object.hasOwn(formats,value))value='sound';
  form.elements.choice.value=value;
  form.elements.gift.checked=value==='sound'&&withGift;
  $('.gift').hidden=value!=='sound';
  $('.booking-intro').textContent=bookingText[form.elements.gift.checked?'gift':value];
  $('#message').placeholder=({sound:'В какие дни тебе удобно прийти?',circle:'Например, «Планируем прийти вдвоём»',help:'Что ты хочешь спросить у Дарьи?'})[value];
  $('.submit span',form).textContent=preview?'Проверить заявку':value==='help'?'Отправить вопрос':'Отправить заявку';
}
if(form) {
  const {contact,person,choice,message,gift,consent}=form.elements;
  const submit=$('.submit',form), label=$('span',submit), status=$('.status',form);
  let sending=false;
  submit.disabled=false;
  function updateChoice(){
    choose(choice.value,gift.checked);
    if(preview)history.replaceState(null,'','#booking/'+(gift.checked?'gift':choice.value));
    else {
      const url=new URL(location.href);
      url.searchParams.set('format',choice.value);
      if(gift.checked)url.searchParams.set('gift','1');else url.searchParams.delete('gift');
      history.replaceState(null,'',url);
    }
  }
  all('[name=choice],[name=gift]',form).forEach(input=>input.onchange=updateChoice);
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
      'Согласие на обработку персональных данных':consent.checked,
      'Редакция согласия':form.dataset.consentVersion,
      'Документ':$('#consent-link',form).href,
      'Время отправки с устройства (UTC)':new Date().toISOString()
    };
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),20000);
    const originalLabel=label.textContent;
    sending=true;
    status.textContent='';
    form.setAttribute('aria-busy','true');
    const controls=Array.from(form.elements).filter(el=>el.tagName!=='FIELDSET' && !el.classList.contains('privacy'));
    controls.forEach(el=>el.disabled=true);
    label.textContent='Отправляю…';
    try {
      const response=await fetch('https://jakuninoleg.dev/api/landing-lead',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
        signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'
      });
      const result=await response.json().catch(()=>null);
      if(response.ok && result?.ok===true){
        const question=choice.value==='help';
        form.hidden=true;
        form.reset();
        const done=$('#sent');
        if(question){
          $('h2',done).textContent='Спасибо! Вопрос отправлен.';
          $('p',done).textContent='Я отвечу тебе по указанному контакту.';
        }
        done.hidden=false;
        done.focus({preventScroll:true});
        done.scrollIntoView({block:'center'});
      }else{
        status.textContent=response.status===429?'Слишком много попыток. Попробуй ещё раз чуть позже.':'Заявку не удалось отправить. Попробуй ещё раз или напиши Дарье в Telegram.';
      }
    }catch{
      status.textContent='Не удалось получить ответ от сайта. Проверь подключение и попробуй ещё раз.';
    }finally{
      clearTimeout(timeout);
      controls.forEach(el=>el.disabled=false);
      form.removeAttribute('aria-busy');
      label.textContent=originalLabel;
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
  if (page.id==='booking') {
    const params=new URLSearchParams(location.search);
    choose(preview?(section==='gift'?'sound':section):params.get('format'),preview?section==='gift':params.get('gift')==='1');
  }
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
const panel=$('.art-cards');
if(panel) {
  const tabs=all('button',panel), items=all('#reading>div');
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
