/* Buildless interactions. All content and navigation remain available without JS. */
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
function closeMenu(){nav?.classList.remove('is-open');toggle?.setAttribute('aria-expanded','false');toggle?.setAttribute('aria-label','Mở trình đơn');document.body.classList.remove('menu-open');}
toggle?.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Đóng trình đơn':'Mở trình đơn');nav.classList.toggle('is-open',open);document.body.classList.toggle('menu-open',open);});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&toggle?.getAttribute('aria-expanded')==='true'){closeMenu();toggle.focus();}});
nav?.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
matchMedia('(min-width: 1024px)').addEventListener('change',event=>{if(event.matches)closeMenu();});

const catalog=document.querySelector('[data-catalog]');
if(catalog){
  let category=new URLSearchParams(location.search).get('category')||'all';
  const tabs=[...document.querySelectorAll('[data-category]')];
  if(!tabs.some(tab=>tab.dataset.category===category))category='all';
  const search=document.querySelector('[data-product-search]');
  const normalize=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
  const cards=[...catalog.querySelectorAll('[data-product]')];
  const update=(withMotion=false)=>{
    const previous=withMotion?window.itecomMotion?.measure(catalog):null;
    const query=normalize(search?.value||'');let shown=0;
    tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.category===category)));
    cards.forEach(card=>{const match=(category==='all'||card.dataset.group===category)&&normalize(card.dataset.search).includes(query);const max=Number(catalog.dataset.limit||999);card.hidden=!match||shown>=max;if(match&&shown<max)shown++;});
    const count=document.querySelector('[data-catalog-count]');if(count)count.textContent=`${shown} sản phẩm`;
    const empty=document.querySelector('[data-empty]');if(empty)empty.hidden=shown!==0;
    const more=document.querySelector('[data-catalog-more]');if(more)more.href=`san-pham.html${category==='all'?'':`?category=${encodeURIComponent(category)}`}`;
    if(previous)window.itecomMotion?.catalog(catalog,previous);
  };
  tabs.forEach(tab=>tab.addEventListener('click',()=>{category=tab.dataset.category;update(true);if(!catalog.dataset.limit){const url=new URL(location.href);if(category==='all')url.searchParams.delete('category');else url.searchParams.set('category',category);history.replaceState(null,'',url);}}));
  search?.addEventListener('input',()=>update());update();
}

const dialog=document.querySelector('#product-dialog');
if(dialog){
  let opener=null;
  document.querySelectorAll('[data-open-product]').forEach(button=>button.addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||typeof dialog.showModal!=='function')return;
    const template=document.getElementById(`detail-${button.dataset.openProduct}`);if(!template)return;
    event.preventDefault();opener=button;dialog.querySelector('[data-dialog-content]').replaceChildren(template.content.cloneNode(true));dialog.showModal();document.documentElement.style.overflow='hidden';
  }));
  dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog){const bounds=dialog.getBoundingClientRect();if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)dialog.close();}});
  dialog.addEventListener('close',()=>{document.documentElement.style.overflow='';opener?.focus();});
  const key=location.hash.slice(1);if(key){const anchor=document.getElementById(key);if(anchor)anchor.scrollIntoView({block:'center'});}
}

const form=document.querySelector('[data-contact-form]');
if(form){
  const topic=new URLSearchParams(location.search).get('sp');
  const topicOption=[...form.elements.Hang_muc.options].find(option=>option.dataset.key===topic);if(topicOption)topicOption.selected=true;
  const fields=[...form.querySelectorAll('[required]')];
  const validate=field=>{let valid=field.validity.valid&&field.value.trim().length>0;if(field.type==='tel')valid=valid&&/^[+\d][\d\s().-]{7,18}$/.test(field.value.trim());field.setAttribute('aria-invalid',String(!valid));const error=document.getElementById(field.getAttribute('aria-describedby'));if(error)error.hidden=valid;return valid;};
  fields.forEach(field=>field.addEventListener('input',()=>{if(field.getAttribute('aria-invalid')==='true')validate(field);}));
  form.addEventListener('submit',event=>{event.preventDefault();const invalid=fields.filter(field=>!validate(field));if(invalid.length){invalid[0].focus();return;}
    const data=new FormData(form);const lines=['YÊU CẦU TƯ VẤN ITECOM','',...Array.from(data,([key,value])=>`${({Ho_va_ten:'Họ và tên',Email:'Email',Dien_thoai:'Điện thoại',Hang_muc:'Hạng mục',Noi_dung:'Nội dung'})[key]||key}: ${value}`)];
    const mailto=`mailto:Sales@itecomcorp.vn?subject=${encodeURIComponent('Yêu cầu tư vấn: '+data.get('Hang_muc'))}&body=${encodeURIComponent(lines.join('\n'))}`;
    const status=form.querySelector('[data-form-status]');status.textContent='Yêu cầu đã được chuẩn bị. Vui lòng kiểm tra và gửi trong ứng dụng email của bạn.';
    const fallback=form.querySelector('[data-mail-fallback]');fallback.href=mailto;fallback.hidden=false;location.href=mailto;
  });
}

// News category filter.
const newsGrid=document.querySelector('[data-news-grid]');
if(newsGrid){
  const buttons=[...document.querySelectorAll('[data-news-filter]')];
  const cards=[...newsGrid.querySelectorAll('[data-news-cat]')];
  buttons.forEach(button=>button.addEventListener('click',()=>{
    const cat=button.dataset.newsFilter;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    cards.forEach(card=>{card.hidden=cat!=='all'&&card.dataset.newsCat!==cat;});
  }));
}

// Services page: vertical tabs (all panels stay visible without JS).
const svcTabs=document.querySelector('[data-svc-tabs]');
if(svcTabs){
  const tabs=[...svcTabs.querySelectorAll('[data-svc-tab]')];
  const panels=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
  svcTabs.classList.add('is-enhanced');
  const select=(index,focus=false)=>{
    tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;panels[i].hidden=i!==index;});
    if(focus)tabs[index].focus();
  };
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>{select(i);history.replaceState(null,'',`#${panels[i].id}`);});
    tab.addEventListener('keydown',event=>{
      const last=tabs.length-1;
      const next={ArrowDown:i===last?0:i+1,ArrowRight:i===last?0:i+1,ArrowUp:i===0?last:i-1,ArrowLeft:i===0?last:i-1,Home:0,End:last}[event.key];
      if(next!==undefined){event.preventDefault();select(next,true);}
    });
  });
  // Old and new links (#scada, #bao-tri, #iot, #nang-luc...) open the tab that contains the target.
  const fromHash=()=>{
    const target=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const panel=target&&target.closest('[role=tabpanel]');
    if(!panel)return false;
    select(panels.indexOf(panel));
    requestAnimationFrame(()=>svcTabs.scrollIntoView({block:'start'}));
    return true;
  };
  if(!fromHash())select(0);
  window.addEventListener('hashchange',fromHash);
}
