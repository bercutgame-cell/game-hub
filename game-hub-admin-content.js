(async()=>{
try{
 const r=await fetch('/api/content',{cache:'no-store'});if(!r.ok)return;const s=await r.json();
 const q=x=>document.querySelector(x),qa=x=>[...document.querySelectorAll(x)];
 const logo=q('.logo');if(logo){const a=logo.querySelector('em');if(a)a.textContent=s.branding?.logoAccent||'HUB';const first=logo.firstChild;if(first&&first.nodeType===3)first.textContent=(s.branding?.logoPrefix||'GAME')+' '}
 const hero=q('.hero');if(hero){const h=hero.querySelector('h1'),p=hero.querySelector('p'),b=hero.querySelector('button');if(h){h.replaceChildren(document.createTextNode((s.branding?.logoPrefix||'GAME')+' '));const span=document.createElement('span');span.textContent=s.branding?.logoAccent||'HUB';h.append(span)}if(p)p.textContent=s.hero?.subtitle||'';if(b)b.textContent=s.hero?.button||'▶ PLAY NOW';if(s.hero?.image_url){hero.style.backgroundImage='linear-gradient(90deg,rgba(5,9,30,.82),rgba(5,9,30,.15)),url("'+s.hero.image_url+'")';hero.style.backgroundSize='cover';hero.style.backgroundPosition='center'}}
 const title=q('.section-title');if(title){const sm=title.querySelector('small');[...title.childNodes].filter(n=>n!==sm).forEach(n=>n.remove());title.insertBefore(document.createTextNode(s.gamesTitle||'🎮 Популярные игры '),sm||null)}
 const grid=q('.games');if(grid){
 const known={aviator:['pink','art-aviator'],falling:['blue','art-pickaxe'],tower:['gold','art-tower'],avia:['cyan','art-avia'],subway:['subway','art-subway']};
 const existing=new Map();qa('.games .game-card').forEach(card=>{const b=card.querySelector('[data-open]');if(b)existing.set(b.dataset.open,card)});
 const activeIds=new Set();
 (s.games||[]).slice().sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)).forEach(g=>{
  let card=existing.get(g.id);if(g.active===false){if(card)card.hidden=true;return}activeIds.add(g.id);
  if(!card){card=document.createElement('article');card.className='game-card '+(g.theme||'cyan');const art=document.createElement('div');art.className='game-art';const img=document.createElement('img');art.append(img);const cap=document.createElement('div');cap.className='game-caption';cap.innerHTML='<h3></h3><p></p><button class="play-card"><span>▶</span> Играть</button>';card.append(art,cap);grid.append(card)}
  card.hidden=false;const h=card.querySelector('h3'),p=card.querySelector('p'),btn=card.querySelector('[data-open]')||card.querySelector('.play-card'),art=card.querySelector('.game-art'),img=art?.querySelector('img');
  if(h)h.textContent=g.title||'';if(p)p.textContent=g.description||'';
  if(art&&g.image_url){let displayImg=img;if(!displayImg){displayImg=document.createElement('img');displayImg.loading='eager';displayImg.decoding='async';art.appendChild(displayImg)}displayImg.src=g.image_url;displayImg.alt=g.title||'';displayImg.style.cssText='position:absolute;inset:0;z-index:2;display:block;width:100%;height:100%;object-fit:cover;object-position:center';art.style.setProperty('background-image','none','important');art.style.setProperty('background-color','#082044','important')}else if(img&&!g.image_url&&g.id!=='subway'){img.removeAttribute('src')}
  if(art&&g.image_url&&g.id==='subway'){art.style.backgroundImage='none';art.style.backgroundColor='#082044'}
  if(btn){btn.dataset.open=g.id;btn.onclick=null;btn.replaceWith(btn.cloneNode(true));const live=card.querySelector('.play-card');if(g.target_url){live.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();location.href=g.target_url})}else{live.removeAttribute('onclick');}}
  const [theme,artClass]=known[g.id]||[g.theme||'cyan',''];card.classList.remove('pink','blue','gold','cyan');card.classList.add(theme);if(art&&artClass&&!art.classList.contains(artClass))art.classList.add(artClass);
 });
 }
 const sports=q('.sports');if(sports){sports.style.display=s.sports?.active===false?'none':'';const a=sports.querySelector('.sports-banner-link'),im=sports.querySelector('.sports-banner-image');if(a&&im){if(s.sports?.target_url)a.href=s.sports.target_url;if(s.sports?.image_url)im.src=s.sports.image_url;im.alt=s.sports?.title||'Спортивные события'}}
 const profile=q('#profile');if(profile){const h=profile.querySelector('h2'),p=profile.querySelector('p');if(h)h.textContent=s.profile?.title||'Профиль';if(p)p.textContent=s.profile?.description||''}
 const warning=q('.warning');if(warning&&s.footer?.text)warning.textContent=s.footer.text;
 (s.navigation||[]).forEach(n=>{qa('.nav button,[data-nav-target="'+n.id+'"]').forEach(b=>{b.textContent=n.label})});
 const translations=s.translations||{};window.setLang=function(l){const t=translations[l];if(!t)return;qa('[data-lang]').forEach(b=>b.classList.toggle('active',b.dataset.lang===l));const p=q('#heroText');if(p)p.textContent=t.hero;const st=q('.section-title');if(st){const sm=st.querySelector('small');[...st.childNodes].filter(n=>n!==sm).forEach(n=>n.remove());st.insertBefore(document.createTextNode(t.games+' '),sm||null)}qa('.play-card').forEach(b=>{const sp=b.querySelector('span');if(sp){sp.textContent='▶';b.lastChild.textContent=' '+t.play}else b.textContent='▶ '+t.play})};
 qa('[data-lang]').forEach(b=>b.addEventListener('click',()=>window.setLang(b.dataset.lang)));
}catch(e){console.warn('GAME HUB CMS render:',e)}
})();