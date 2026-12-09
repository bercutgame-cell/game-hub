const http=require('http');const fs=require('fs');const path=require('path');const {handleAdminRequest}=require('./admin-api');
const PORT=process.env.PORT||3000,TOKEN=process.env.TELEGRAM_BOT_TOKEN,SECRET=process.env.WEBHOOK_SECRET||'';
const ROOT=__dirname,APP_URL=process.env.APP_URL||process.env.RENDER_EXTERNAL_URL||'https://game-hub-hhxl.onrender.com';
const APP_BUILD='202612071958';
const APP_ENTRY_URL=APP_URL+'/?build='+APP_BUILD;
const timingSafe=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)};
async function readJson(req){let raw='';for await(const chunk of req)raw+=chunk;return JSON.parse(raw||'{}')}

const api=async(method,body)=>{const r=await fetch('https://api.telegram.org/bot'+TOKEN+'/'+method,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!j.ok)throw new Error(j.description||'Telegram API error');return j.result};
const sendWelcome=async(chatId)=>{const keyboard={inline_keyboard:[[{text:'✈️ Aviator',url:'https://r1wqqtz.com/v3/aviator-fire?p=r0cm'},{text:'⛏ Falling Pickaxe',url:'https://r1wqqtz.com/v3/landing-page/casino?p=evxw'}],[{text:'🏰 Tower Rush',url:'https://r1wqqtz.com/v3/5768/tower-rush?p=jl1a'},{text:'🛩 Avia Masters 2',url:'https://r1wqqtz.com/v3/5651/landing-aviamasters-demo?p=lmrj'}],[{text:'Открыть Game Hub',web_app:{url:APP_ENTRY_URL}}]]};try{const image=fs.readFileSync(path.join(ROOT,'welcome-game-hub.png'));const form=new FormData();form.append('chat_id',String(chatId));form.append('photo',new Blob([image],{type:'image/png'}),'welcome-game-hub.png');form.append('caption','<b>Добро пожаловать в GAME HUB</b>\n\nТвой игровой центр в Telegram. Выбирай популярную игру прямо здесь или открывай каталог Game Hub.');form.append('parse_mode','HTML');form.append('reply_markup',JSON.stringify(keyboard));const response=await fetch('https://api.telegram.org/bot'+TOKEN+'/sendPhoto',{method:'POST',body:form});const result=await response.json();if(!result.ok)throw new Error(result.description||'Telegram sendPhoto failed');return result.result}catch(photoError){console.error('Welcome photo failed, sending text fallback:',photoError.message);return api('sendMessage',{chat_id:chatId,text:'<b>Добро пожаловать в GAME HUB</b>\n\nТвой игровой центр в Telegram. Нажми кнопку ниже, чтобы открыть каталог.',parse_mode:'HTML',reply_markup:keyboard})}}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(await handleAdminRequest(req,res,url))return;
 const localAssetPaths=new Set(['/','/index.html','/game-hub-enhancements.css','/game-hub-enhancements.js','/game-hub-admin-content.js','/assets/hero-banner.webp','/assets/hero-previous.webp','/assets/sports-banner.webp','/assets/game-aviator.jpg','/assets/game-falling-pickaxe.jpg','/assets/game-tower-rush.jpg','/assets/game-avia-masters-2.jpg','/assets/game-subway-surfers.jpg','/assets/IMG_0966.webp','/subway-surfers.webp','/64536265-CF44-4427-815D-CF81D2346666.png','/E90F3C8E-5CD0-42DF-B859-7AFCAABC95B0.png','/4050E577-1462-49C1-AE1B-7F39E2A042AF.png','/7DC1EFC9-273A-4CBB-B5F5-6EA64064C98D.png','/6C8BC42B-9072-4DB2-926A-9C387455FD7A.png','/4A86C68E-92E4-408C-937D-2E3E3F9BE2D5.png']);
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
 if(req.method==='GET'&&url.pathname==='/subway-surfers.webp'){
  try{
   const response=await fetch('https://raw.githubusercontent.com/bercutgame-cell/game-hub-content/main/uploads/1796671702924-6d2437df.webp',{cache:'no-store'});
   if(!response.ok)throw new Error('Image source returned HTTP '+response.status);
   const image=Buffer.from(await response.arrayBuffer());
   res.writeHead(200,{'content-type':'image/webp','content-length':image.length,'cache-control':'no-store, max-age=0'});
   return res.end(image);
  }catch(e){
   console.error('Subway image proxy error:',e.message);
   res.writeHead(502,{'content-type':'text/plain','cache-control':'no-store'});
   return res.end('Subway image unavailable');
  }
 }
 const publicFiles=new Map([
  ['/assets/hero-banner.webp',{file:'dist/assets/hero-banner.webp',type:'image/webp',cache:'public, max-age=31536000, immutable'}],
  ['/assets/hero-previous.webp',{file:'dist/assets/hero-previous.webp',type:'image/webp',cache:'public, max-age=31536000, immutable'}],
  ['/assets/sports-banner.webp',{file:'dist/assets/sports-banner.webp',type:'image/webp',cache:'public, max-age=31536000, immutable'}],
  ['/assets/game-aviator.jpg',{file:'dist/assets/game-aviator.jpg',type:'image/jpeg',cache:'public, max-age=31536000, immutable'}],
  ['/assets/game-falling-pickaxe.jpg',{file:'dist/assets/game-falling-pickaxe.jpg',type:'image/jpeg',cache:'public, max-age=31536000, immutable'}],
  ['/assets/game-tower-rush.jpg',{file:'dist/assets/game-tower-rush.jpg',type:'image/jpeg',cache:'public, max-age=31536000, immutable'}],
  ['/assets/game-avia-masters-2.jpg',{file:'dist/assets/game-avia-masters-2.jpg',type:'image/jpeg',cache:'public, max-age=31536000, immutable'}],
  ['/assets/game-subway-surfers.jpg',{file:'dist/assets/game-subway-surfers.jpg',type:'image/jpeg',cache:'public, max-age=31536000, immutable'}],
  ['/assets/subway-upload.webp',{file:'dist/assets/subway-upload.webp',type:'image/webp',cache:'public, max-age=31536000, immutable'}],
  ['/assets/IMG_0966.webp',{file:'dist/assets/IMG_0966.webp',type:'image/webp',cache:'public, max-age=31536000, immutable'}],
  ['/subway-surfers.webp',{file:'assets/IMG_0966.webp',type:'image/webp',cache:'no-cache'}],
  ['/game-hub-enhancements.css',{file:'game-hub-enhancements.css',type:'text/css; charset=utf-8',cache:'no-cache'}],
  ['/game-hub-enhancements.js',{file:'game-hub-enhancements.js',type:'application/javascript; charset=utf-8',cache:'no-cache'}],
  ['/game-hub-admin-content.js',{file:'game-hub-admin-content.js',type:'application/javascript; charset=utf-8',cache:'no-cache'}],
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
 let raw='';req.on('data',c=>raw+=c);req.on('end',async()=>{res.writeHead(200,{'content-type':'application/json'});res.end('{"ok":true}');try{const update=JSON.parse(raw);const msg=update.message;if(msg&&msg.text&&msg.text.split(' ')[0].startsWith('/start'))await sendWelcome(msg.chat.id)}catch(e){console.error('Webhook handler error:',e.message)}})
});
server.listen(PORT,'0.0.0.0',async()=>{console.log('GAME HUB listening on '+PORT);if(TOKEN){try{if(process.env.RENDER_EXTERNAL_URL){await api('setWebhook',{url:process.env.RENDER_EXTERNAL_URL+'/telegram-webhook',secret_token:SECRET||undefined,allowed_updates:['message']});console.log('Webhook configured')}await api('setChatMenuButton',{menu_button:{type:'web_app',text:'Открыть Game Hub',web_app:{url:APP_ENTRY_URL}}});console.log('Mini App menu button configured')}catch(e){console.error('Telegram setup failed:',e.message)}}});