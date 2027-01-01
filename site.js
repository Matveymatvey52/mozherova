document.documentElement.classList.add('js');

// Фото не ждут прокрутки: как только загружен первый экран, подтягиваем в фоне всё остальное,
// сначала страницу, потом галереи в окнах. Иначе на медленной сети при листании видно пустые рамки.
window.addEventListener('load',function(){
  document.querySelectorAll('img[loading=lazy]').forEach(function(i){if(!i.closest('.sheet'))i.loading='eager'});
  setTimeout(function(){document.querySelectorAll('.sheet img[loading=lazy]').forEach(function(i){i.loading='eager'})},1200);
});
(function(){
  var els=document.querySelectorAll('.rv');
  if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});return}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px 12% 0px'});
  els.forEach(function(e){io.observe(e)});
})();
// Окна открываем без перехода по якорю: страница остаётся на месте, закрытие возвращает туда же.
// Без скриптов (просмотрщик Telegram) работает запасной вариант через :target.
(function(){
  var cur=null;
  function show(id){var s=document.getElementById(id);if(!s||!s.classList.contains('sheet'))return false;
    if(cur)cur.classList.remove('open');s.classList.add('open');cur=s;document.documentElement.style.overflow='hidden';
    var p=s.querySelector('.panel');if(p)p.scrollTop=0;return true}
  function hide(){if(!cur)return;cur.classList.remove('open');cur=null;document.documentElement.style.overflow=''}
  document.addEventListener('click',function(e){
    var a=e.target.closest('a[href^="#"]');if(!a)return;
    if(a.classList.contains('x')||a.classList.contains('bg')){e.preventDefault();hide();return}
    var id=a.getAttribute('href').slice(1);
    if(id&&show(id)){e.preventDefault();return}
    if(a.closest('.sheet'))hide();
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape')hide()});
  var f=document.querySelector('form.form');if(f)f.addEventListener('submit',function(e){e.preventDefault();
    // 15.12: раньше заявка никуда не уходила. Теперь собираем письмо на её почту.
    var v=function(n){var x=f.elements[n];return x?String(x.value).trim():''};
    var body='Экскурсия: '+v('tour')+'\nУдобная дата: '+(v('date')||'—')+'\nСколько человек: '+v('people')+'\nИмя: '+(v('name')||'—')+'\nКак связаться: '+(v('contact')||'—');
    window.location.href='mailto:gmozherova@yandex.ru?subject='+encodeURIComponent('Заявка на экскурсию: '+v('tour'))+'&body='+encodeURIComponent(body);
    show('sent')});
})();

(function(){
  const menu=document.querySelector('.menu');
  document.addEventListener('click',e=>{
    if(!menu.contains(e.target)||e.target.closest('a'))menu.open=false;
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}
  });
  menu.addEventListener('focusout',e=>{
    if(e.relatedTarget&&!menu.contains(e.relatedTarget))menu.open=false;
  });
  window.addEventListener('pageshow',()=>{menu.open=false});
  const select=document.querySelector('select[name="tour"]');
  if(select){
    function choose(id){
      if(!id)return;
      const option=Array.from(select.options).find(o=>o.dataset.tour===id);
      if(option)option.selected=true;
    }
    choose(new URLSearchParams(location.search).get('tour'));
    document.querySelectorAll('a[data-tour]').forEach(a=>a.addEventListener('click',()=>choose(a.dataset.tour)));
  }
  const gal=document.querySelector('.gal');
  if(!gal)return;
  const [prev,next]=document.querySelectorAll('.arrows button');
  function update(){
    prev.disabled=gal.scrollLeft<2;
    next.disabled=gal.scrollLeft+gal.clientWidth>=gal.scrollWidth-2;
    prev.parentNode.hidden=gal.scrollWidth<=gal.clientWidth;
  }
  function move(dir){
    const imgs=Array.from(gal.children);
    if(dir<0)imgs.reverse();
    const img=imgs.find(i=>dir*(i.offsetLeft-gal.firstElementChild.offsetLeft-gal.scrollLeft)>3);
    if(img)gal.scrollTo({left:img.offsetLeft-gal.firstElementChild.offsetLeft,
      behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  prev.onclick=()=>move(-1);
  next.onclick=()=>move(1);
  gal.addEventListener('scroll',update,{passive:true});
  gal.addEventListener('load',update,true);
  window.addEventListener('resize',update);
  update();
})();

if(document.getElementById("viewer")){

(function(){
 const doc=document, viewer=doc.querySelector('#viewer'), picture=viewer.querySelector('img');
 let group=[], current=0;
 function showPhoto(i){
   current=(i+group.length)%group.length;
   picture.src=group[current].href;
   picture.alt=group[current].querySelector('img').alt;
   viewer.querySelector('span').textContent=(current+1)+' / '+group.length;
   viewer.querySelector('div').hidden=group.length<2;
 }
 doc.addEventListener('click',e=>{
   const a=e.target.closest('a.zoom');
   if(!a||!viewer.showModal)return;
   e.preventDefault();group=Array.from(a.parentElement.querySelectorAll('a.zoom'));
   showPhoto(group.indexOf(a));viewer.showModal();
 });
 viewer.querySelector('.dismiss').onclick=()=>viewer.close();
 viewer.querySelector('div button').onclick=()=>showPhoto(current-1);
 viewer.querySelector('div button:last-child').onclick=()=>showPhoto(current+1);
 viewer.onkeydown=e=>{if(e.key==='ArrowLeft')showPhoto(current-1);if(e.key==='ArrowRight')showPhoto(current+1)};
 viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
 function add(parent,tag,value){
   const el=doc.createElement(tag); if(value)el.textContent=value; parent.append(el);return el;
 }
 if(location.protocol==='file:')return;
 fetch('journal.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).then(items=>{
  if(!Array.isArray(items))return;
  for(const item of items){
    if(!item||typeof item.title!=='string'||typeof item.body!=='string')continue;
    const review=item.kind==='review';
    if(!doc.querySelector(review?'#new-reviews':'#new-stories'))continue;
    const block=add(doc.querySelector(review?'#new-reviews':'#new-stories'),'article');
    block.className=review?'club':'story';
    const head=add(block,'div');
    if(!review && item.date)add(head,'time',new Date(item.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}));
    add(head,'h3',item.title);
    const body=review?add(block,'div'):head;
    for(const line of item.body.split(/\n+/))if(line.trim())add(body,review?'blockquote':'p',line);
    if(review)continue;
    const pics=(Array.isArray(item.images)?item.images:[]).filter(s=>typeof s==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s)).slice(0,4);
    if(!pics.length){block.classList.add('plain');continue}
    const album=add(block,'div');album.className='story-pics';
    pics.forEach((src,n)=>{const a=add(album,'a');a.href=src;a.className='zoom';
      const img=add(a,'img');img.alt=item.title+' · '+(n+1);img.loading='lazy';img.src=src});
  }
 }).catch(()=>{});
})();


}
