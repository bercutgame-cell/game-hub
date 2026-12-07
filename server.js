const http=require('http');const fs=require('fs');const path=require('path');const crypto=require('crypto');const {Pool}=require('pg');
const PORT=process.env.PORT||3000,TOKEN=process.env.TELEGRAM_BOT_TOKEN,SECRET=process.env.WEBHOOK_SECRET||'';
const ROOT=__dirname,APP_URL=process.env.APP_URL||process.env.RENDER_EXTERNAL_URL||'https://game-hub-hhxl.onrender.com';
const pool=process.env.DATABASE_URL?new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false},max:5}):null;
const partnerUrls={aviator:'https://r1wqqtz.com/v3/aviator-fire?p=r0cm',falling:'https://r1wqqtz.com/v3/landing-page/casino?p=evxw',tower:'https://r1wqqtz.com/v3/5768/tower-rush?p=jl1a',avia:'https://r1wqqtz.com/v3/5651/landing-aviamasters-demo?p=lmrj',sports:'https://r1wqqtz.com/v3/landing-page/casino?p=evxw'};
const timingSafe=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)};
const sign=value=>crypto.createHmac('sha256',TOKEN||'').update(value).digest('hex');
async function readJson(req){let raw='';for await(const chunk of req)raw+=chunk;return JSON.parse(raw||'{}')}
function verifyWebAppData(initData){if(!TOKEN||!initData)return null;const p=new URLSearchParams(initData),hash=p.get('hash');if(!hash)return null;p.delete('hash');const check=[...p.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n');const secret=crypto.createHmac('sha256',TOKEN).update('WebAppData').digest();const expected=crypto.createHmac('sha256',secret).update(check).digest('hex');if(!timingSafe(hash,expected))return null;const authDate=Number(p.get('auth_date')||0);if(!authDate||Date.now()/1000-authDate>86400)return null;try{return JSON.parse(p.get('user')||'null')}catch{return null}}
function makeClickToken(id){const ts=Date.now();const body=id+'.'+ts;return Buffer.from(body+'.'+sign(body)).toString('base64url')}
function readClickToken(token){try{const raw=Buffer.from(token,'base64url').toString();const parts=raw.split('.');if(parts.length!==3)return null;const [id,ts,sig]=parts,body=id+'.'+ts;if(!/^\d+$/.test(id)||Date.now()-Number(ts)>7*86400000||Number(ts)>Date.now()+60000||!timingSafe(sig,sign(body)))return null;return id}catch{return null}}
async function upsertUser(user){if(!pool||!user?.id)return;await pool.query('INSERT INTO gh_users(telegram_id,username,first_name,last_name,last_seen_at) VALUES($1,$2,$3,$4,now()) ON CONFLICT(telegram_id) DO UPDATE SET username=EXCLUDED.username,first_name=EXCLUDED.first_name,last_name=EXCLUDED.last_name,last_seen_at=now()',[String(user.id),user.username||null,user.first_name||null,user.last_name||null])}
async function adminAuth(req,res){const h=req.headers.authorization||'';const raw=h.startsWith('Basic ')?Buffer.from(h.slice(6),'base64').toString():'';const pass=raw.slice(raw.indexOf(':')+1);if(!process.env.ADMIN_PASSWORD||!timingSafe(pass,process.env.ADMIN_PASSWORD)){res.writeHead(401,{'www-authenticate':'Basic realm="GAME HUB Analytics"','cache-control':'no-store'});res.end('Authentication required');return false}return true}

const api=async(method,body)=>{const r=await fetch('https://api.telegram.org/bot'+TOKEN+'/'+method,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!j.ok)throw new Error(j.description||'Telegram API error');return j.result};
const sendWelcome=async(chatId)=>{const keyboard={inline_keyboard:[[{text:'Открыть Game Hub',web_app:{url:APP_URL+'/'}}]]};try{const image=fs.readFileSync(path.join(ROOT,'welcome-game-hub.png'));const form=new FormData();form.append('chat_id',String(chatId));form.append('photo',new Blob([image],{type:'image/png'}),'welcome-game-hub.png');form.append('caption','<b>Добро пожаловать в GAME HUB</b>\n\nТвой игровой центр в Telegram. Нажми кнопку ниже, чтобы открыть каталог.');form.append('parse_mode','HTML');form.append('reply_markup',JSON.stringify(keyboard));const response=await fetch('https://api.telegram.org/bot'+TOKEN+'/sendPhoto',{method:'POST',body:form});const result=await response.json();if(!result.ok)throw new Error(result.description||'Telegram sendPhoto failed');return result.result}catch(photoError){console.error('Welcome photo failed, sending text fallback:',photoError.message);return api('sendMessage',{chat_id:chatId,text:'<b>Добро пожаловать в GAME HUB</b>\n\nТвой игровой центр в Telegram. Нажми кнопку ниже, чтобы открыть каталог.',parse_mode:'HTML',reply_markup:keyboard})}}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&url.pathname.startsWith('/go/')){
  const key=url.pathname.slice(4),target=partnerUrls[key],uid=readClickToken(url.searchParams.get('t')||'');
  if(!target){res.writeHead(404);return res.end('Unknown partner link')}
  try{if(pool)await pool.query('INSERT INTO gh_events(telegram_id,event_type,partner_key) VALUES($1,\'partner_click\',$2)',[uid,key])}catch(e){console.error('Partner click tracking failed:',e.message)}
  res.writeHead(302,{'location':target,'cache-control':'no-store'});return res.end();
 }
 if(req.method==='POST'&&url.pathname==='/api/track/open'){
  try{const body=await readJson(req),user=verifyWebAppData(body.initData);if(!user?.id){console.error('Analytics open rejected: initData missing or signature invalid; length='+String(body.initData||'').length);res.writeHead(401,{'content-type':'application/json'});return res.end(JSON.stringify({ok:false,error:'invalid_telegram_session'}))}
   await upsertUser(user);if(pool)await pool.query("INSERT INTO gh_events(telegram_id,event_type) VALUES($1,'app_open')",[String(user.id)]);
   res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify({ok:true,token:makeClickToken(user.id)}));
  }catch(e){console.error('App tracking failed:',e.message);res.writeHead(503,{'content-type':'application/json'});return res.end(JSON.stringify({ok:false}))}
 }
 if(req.method==='GET'&&url.pathname==='/admin'){
  if(!await adminAuth(req,res))return;
  res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});
  return res.end(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GAME HUB Analytics</title><style>body{margin:0;padding:24px;background:#080d20;color:#f5f7ff;font:15px system-ui}main{max-width:980px;margin:auto}h1{font-size:26px}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.card{padding:18px;border:1px solid #2c437c;border-radius:16px;background:#101a38}.num{font-size:32px;font-weight:800}.muted{color:#9eafd0;font-size:12px}table{width:100%;border-collapse:collapse;margin-top:16px}td,th{text-align:left;padding:12px;border-bottom:1px solid #26365e}section{margin-top:24px}@media(min-width:700px){.grid{grid-template-columns:repeat(4,1fr)}}</style><main><h1>GAME HUB · Аналитика</h1><p class="muted" id="updated">Загрузка…</p><div class="grid"><div class="card"><div class="muted">Пользователи бота</div><div class="num" id="users">—</div></div><div class="card"><div class="muted">Открытия Mini App</div><div class="num" id="opens">—</div></div><div class="card"><div class="muted">Переходы к партнёрам</div><div class="num" id="clicks">—</div></div><div class="card"><div class="muted">Уникальные переходы</div><div class="num" id="unique">—</div></div></div><section class="card"><h2>Переходы по ссылкам</h2><table><thead><tr><th>Источник</th><th>Клики</th><th>Уникальные</th></tr></thead><tbody id="partners"></tbody></table></section><section class="card"><h2>Последние 14 дней</h2><table><thead><tr><th>Дата</th><th>Новые пользователи</th><th>Открытия</th><th>Клики</th></tr></thead><tbody id="days"></tbody></table></section></main><script>fetch('/admin/api/stats').then(r=>{if(!r.ok)throw Error('Не удалось загрузить статистику');return r.json()}).then(d=>{users.textContent=d.users;opens.textContent=d.opens;clicks.textContent=d.clicks;unique.textContent=d.uniqueClicks;updated.textContent='Обновлено: '+new Date().toLocaleString('ru-RU');partners.innerHTML=d.partners.map(x=>'<tr><td>'+x.partner_key+'</td><td>'+x.clicks+'</td><td>'+x.unique_clicks+'</td></tr>').join('');days.innerHTML=d.days.map(x=>'<tr><td>'+x.day+'</td><td>'+x.users+'</td><td>'+x.opens+'</td><td>'+x.clicks+'</td></tr>').join('')}).catch(e=>{updated.textContent=e.message})</script></html>`);
 }
 if(req.method==='GET'&&url.pathname==='/admin/api/stats'){
  if(!await adminAuth(req,res))return;
  try{const [u,o,c,uniq,partners,days]=await Promise.all([
   pool.query('SELECT count(*)::int AS n FROM gh_users'),
   pool.query("SELECT count(*)::int AS n FROM gh_events WHERE event_type='app_open'"),
   pool.query("SELECT count(*)::int AS n FROM gh_events WHERE event_type='partner_click'"),
   pool.query("SELECT count(DISTINCT telegram_id)::int AS n FROM gh_events WHERE event_type='partner_click' AND telegram_id IS NOT NULL"),
   pool.query("SELECT partner_key,count(*)::int AS clicks,count(DISTINCT telegram_id)::int AS unique_clicks FROM gh_events WHERE event_type='partner_click' GROUP BY partner_key ORDER BY clicks DESC"),
   pool.query("SELECT gs.calendar_date::date::text AS day,coalesce(n.user_count,0)::int AS users,coalesce(o.open_count,0)::int AS opens,coalesce(c.click_count,0)::int AS clicks FROM generate_series(current_date-13,current_date,interval '1 day') AS gs(calendar_date) LEFT JOIN (SELECT first_seen_at::date AS event_date,count(*) AS user_count FROM gh_users WHERE first_seen_at>=current_date-13 GROUP BY 1) AS n ON n.event_date=gs.calendar_date::date LEFT JOIN (SELECT created_at::date AS event_date,count(*) AS open_count FROM gh_events WHERE event_type='app_open' AND created_at>=current_date-13 GROUP BY 1) AS o ON o.event_date=gs.calendar_date::date LEFT JOIN (SELECT created_at::date AS event_date,count(*) AS click_count FROM gh_events WHERE event_type='partner_click' AND created_at>=current_date-13 GROUP BY 1) AS c ON c.event_date=gs.calendar_date::date ORDER BY gs.calendar_date")
  ]);res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});return res.end(JSON.stringify({users:u.rows[0].n,opens:o.rows[0].n,clicks:c.rows[0].n,uniqueClicks:uniq.rows[0].n,partners:partners.rows,days:days.rows}));
  }catch(e){console.error('Admin stats failed:',e.message);res.writeHead(503,{'content-type':'application/json'});return res.end(JSON.stringify({error:'analytics_unavailable'}))}
 }

 const localAssetPaths=new Set(['/','/index.html','/game-hub-enhancements.css','/game-hub-enhancements.js','/assets/hero-banner.webp','/assets/hero-previous.webp','/assets/sports-banner.webp','/64536265-CF44-4427-815D-CF81D2346666.png','/E90F3C8E-5CD0-42DF-B859-7AFCAABC95B0.png','/4050E577-1462-49C1-AE1B-7F39E2A042AF.png','/7DC1EFC9-273A-4CBB-B5F5-6EA64064C98D.png','/6C8BC42B-9072-4DB2-926A-9C387455FD7A.png','/4A86C68E-92E4-408C-937D-2E3E3F9BE2D5.png']);
 if(req.method==='GET'&&!['/health','/welcome.png'].includes(url.pathname)&&!localAssetPaths.has(url.pathname)){
  const target=new URL(url.pathname+url.search,APP_URL.endsWith('/')?APP_URL:APP_URL+'/');
  res.writeHead(302,{'location':target.toString(),'cache-control':'no-store'});
  return res.end();
 }
 if(req.method==='GET'&&(url.pathname==='/'||url.pathname==='/index.html')){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-cache'});return res.end(fs.readFileSync(path.join(ROOT,'index.html')))}
 if(req.method==='GET'&&url.pathname==='/welcome.png'){try{const png=fs.readFileSync(path.join(ROOT,'welcome-game-hub.png'));res.writeHead(200,{'content-type':'image/png','content-length':png.length,'cache-control':'no-store, max-age=0'});return res.end(png)}catch(e){console.error('Welcome image error:',e.message);res.writeHead(500);return res.end('Image unavailable')}}
 const gameArtFiles=new Set([
  '/4050E577-1462-49C1-AE1B-7F39E2A042AF.png',
  '/7DC1EFC9-273A-4CBB-B5F5-6EA64064C98D.png',
  '/6C8BC42B-9072-4DB2-926A-9C387455FD7A.png',
  '/4A86C68E-92E4-408C-937D-2E3E3F9BE2D5.png'
 ]);
 if(req.method==='GET'&&gameArtFiles.has(url.pathname)){
  try{
   const image=fs.readFileSync(path.join(ROOT,path.basename(url.pathname)));
   res.writeHead(200,{'content-type':'image/png','content-length':image.length,'cache-control':'public, max-age=31536000, immutable'});
   return res.end(image);
  }catch(e){
   console.error('Game artwork error:',url.pathname,e.message);
   res.writeHead(404,{'content-type':'text/plain'});
   return res.end('Game artwork not found');
  }
 }
 if(req.method==='GET'&&url.pathname==='/game-hub-3d-sprite.webp'){
  try{
   const image=fs.readFileSync(path.join(ROOT,'game-hub-3d-sprite.webp'));
   res.writeHead(200,{'content-type':'image/webp','content-length':image.length,'cache-control':'public, max-age=31536000, immutable'});
   return res.end(image);
  }catch(e){
   console.error('Game sprite error:',e.message);
   res.writeHead(404,{'content-type':'text/plain'});
   return res.end('Game sprite not found');
  }
 }
 const publicFiles=new Map([
  ['/assets/hero-banner.webp',{file:'dist/assets/hero-banner.webp',type:'image/webp',cache:'public, max-age=31536000, immutable'}],
  ['/assets/hero-previous.webp',{file:'dist/assets/hero-previous.webp',type:'image/webp',cache:'public, max-age=31536000, immutable'}],
  ['/assets/sports-banner.webp',{file:'dist/assets/sports-banner.webp',type:'image/webp',cache:'public, max-age=31536000, immutable'}],
  ['/game-hub-enhancements.css',{file:'game-hub-enhancements.css',type:'text/css; charset=utf-8',cache:'no-cache'}],
  ['/game-hub-enhancements.js',{file:'game-hub-enhancements.js',type:'application/javascript; charset=utf-8',cache:'no-cache'}],
  ['/64536265-CF44-4427-815D-CF81D2346666.png',{file:'64536265-CF44-4427-815D-CF81D2346666.png',type:'image/png',cache:'public, max-age=31536000, immutable'}],
  ['/E90F3C8E-5CD0-42DF-B859-7AFCAABC95B0.png',{file:'E90F3C8E-5CD0-42DF-B859-7AFCAABC95B0.png',type:'image/png',cache:'public, max-age=31536000, immutable'}]
 ]);
 const publicFile=publicFiles.get(url.pathname);
 if(req.method==='GET'&&publicFile){
  try{
   const asset=fs.readFileSync(path.join(ROOT,publicFile.file));
   res.writeHead(200,{'content-type':publicFile.type,'content-length':asset.length,'cache-control':publicFile.cache});
   return res.end(asset);
  }catch(e){
   console.error('Static asset error:',url.pathname,e.message);
   res.writeHead(404,{'content-type':'text/plain; charset=utf-8','cache-control':'no-store'});
   return res.end('Asset not found');
  }
 }
 if(req.method==='GET'&&url.pathname==='/health'){res.writeHead(200,{'content-type':'text/plain'});return res.end('GAME HUB OK')}
 if(url.pathname!=='/telegram-webhook'||req.method!=='POST'){res.writeHead(404);return res.end('Not found')}
 if(SECRET&&req.headers['x-telegram-bot-api-secret-token']!==SECRET){res.writeHead(403);return res.end('Forbidden')}
 let raw='';req.on('data',c=>raw+=c);req.on('end',async()=>{res.writeHead(200,{'content-type':'application/json'});res.end('{"ok":true}');try{const update=JSON.parse(raw);const msg=update.message;if(msg&&msg.text&&msg.text.split(' ')[0].startsWith('/start')){await upsertUser(msg.from);await sendWelcome(msg.chat.id)}}catch(e){console.error('Webhook handler error:',e.message)}})
});
server.listen(PORT,'0.0.0.0',async()=>{console.log('GAME HUB listening on '+PORT);if(TOKEN){try{if(process.env.RENDER_EXTERNAL_URL){await api('setWebhook',{url:process.env.RENDER_EXTERNAL_URL+'/telegram-webhook',secret_token:SECRET||undefined,allowed_updates:['message']});console.log('Webhook configured')}await api('setChatMenuButton',{menu_button:{type:'web_app',text:'Открыть Game Hub',web_app:{url:APP_URL+'/'}}});console.log('Mini App menu button configured')}catch(e){console.error('Telegram setup failed:',e.message)}}});