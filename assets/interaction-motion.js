/* Native, bounded motion; default document content is always visible.
   No recurring timers, scroll handlers or animation dependencies. */
(() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const easing = 'cubic-bezier(.16, 1, .3, 1)';
  const running = new Map();
  const enabled = () => !preference.matches && typeof Element.prototype.animate === 'function';
  function animate(element, frames, options = {}) {
    running.get(element)?.cancel();
    if (!enabled() || !element.isConnected) return null;
    const animation = element.animate(frames, { duration: 260, easing, ...options });
    running.set(element, animation);
    animation.finished.then(() => { if(running.get(element)===animation)running.delete(element); }).catch(() => {});
    return animation;
  }
  preference.addEventListener('change', () => { if(preference.matches){running.forEach(animation=>animation.cancel());running.clear();} });
  window.itecomMotion = {
    measure(container) {
      if(!enabled())return null;
      return new Map([...container.querySelectorAll('[data-product]:not([hidden])')].map(card=>[card,card.getBoundingClientRect()]));
    },
    catalog(container, before) {
      if(!before || !enabled())return;
      const visible=[...container.querySelectorAll('[data-product]:not([hidden])')];
      const after=visible.map(card=>[card,card.getBoundingClientRect()]);
      after.forEach(([card,rect],index)=>{
        if(!rect.width)return;
        const previous=before.get(card);
        if(previous){
          const x=previous.left-rect.left, y=previous.top-rect.top;
          if(Math.abs(x)+Math.abs(y)>1)animate(card,[{transform:`translate(${x}px,${y}px)`},{transform:'translate(0,0)'}],{duration:300});
        }else{
          animate(card,[{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:260,delay:Math.min(index*25,75)});
        }
      });
    }
  };

  /* Hero slider: crossfading slides that advance on their own and loop.
     Timing comes from a CSS animation on [data-slide-timer], so reduced motion
     (animations off) means no auto-advance. Clicking an arrow or swiping pauses
     auto-advance; after IDLE_MS without interaction it resumes. */
  const slider = document.querySelector('[data-hero-slider]');
  if(!slider)return;
  const slides=[...slider.querySelectorAll('[data-slide]')];
  const status=slider.querySelector('[data-slide-status]');
  const timer=slider.querySelector('[data-slide-timer]');
  const prev=slider.querySelector('[data-slide-prev]');
  const next=slider.querySelector('[data-slide-next]');
  if(slides.length<2)return;
  const IDLE_MS=4000;
  prev.hidden=false; next.hidden=false;
  let index=0, idle=null;
  const holds=new Set();
  const warm=i=>{const image=slides[(i+slides.length)%slides.length].querySelector('img');if(image&&image.loading==='lazy')image.loading='eager';};
  const syncPause=()=>slider.classList.toggle('is-paused',holds.size>0);
  const restartTimer=()=>{timer.classList.remove('is-running');void timer.offsetWidth;timer.classList.add('is-running');};
  function show(target,announce=false){
    target=(target+slides.length)%slides.length;
    if(target===index)return;
    warm(target);
    slides[index].classList.remove('is-active');slides[index].setAttribute('aria-hidden','true');
    index=target;
    slides[index].classList.add('is-active');slides[index].removeAttribute('aria-hidden');
    if(announce)status.textContent=`Ảnh ${index+1}/${slides.length}: ${slides[index].dataset.caption}`;
    warm(index+1);
    restartTimer();
  }
  // Manual navigation pauses auto-advance until the visitor has been idle for IDLE_MS.
  function userNavigate(step){
    show(index+step,true);
    holds.add('user');syncPause();
    clearTimeout(idle);
    idle=setTimeout(()=>{holds.delete('user');syncPause();},IDLE_MS);
  }
  prev.addEventListener('click',()=>userNavigate(-1));
  next.addEventListener('click',()=>userNavigate(1));
  timer.addEventListener('animationend',()=>show(index+1));
  // Keyboard users: hold while focus sits on an arrow. Hidden tab: hold.
  [prev,next].forEach(button=>{
    button.addEventListener('focus',()=>{if(button.matches(':focus-visible')){holds.add('focus');syncPause();}});
    button.addEventListener('blur',()=>{holds.delete('focus');syncPause();});
  });
  document.addEventListener('visibilitychange',()=>{document.hidden?holds.add('hidden'):holds.delete('hidden');syncPause();});
  // Touch swipe.
  let startX=null,startY=0;
  slider.addEventListener('pointerdown',event=>{if(event.pointerType!=='mouse'&&!event.target.closest('a,button')){startX=event.clientX;startY=event.clientY;}},{passive:true});
  slider.addEventListener('pointerup',event=>{
    if(startX===null)return;
    const dx=event.clientX-startX, dy=event.clientY-startY; startX=null;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)userNavigate(dx<0?1:-1);
  },{passive:true});
  slider.addEventListener('pointercancel',()=>{startX=null;});
  (window.requestIdleCallback||setTimeout)(()=>warm(1));
  restartTimer();
})();
