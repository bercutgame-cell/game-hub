const http=require('http');const fs=require('fs');const path=require('path');
const PORT=process.env.PORT||3000,TOKEN=process.env.TELEGRAM_BOT_TOKEN,SECRET=process.env.WEBHOOK_SECRET||'';
const ROOT=__dirname,APP_URL=process.env.APP_URL||process.env.RENDER_EXTERNAL_URL||'https://game-hub-hhxl.onrender.com';
const sharp=require('sharp');
const api=async(method,body)=>{const r=await fetch('https://api.telegram.org/bot'+TOKEN+'/'+method,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!j.ok)throw new Error(j.description||'Telegram API error');return j.result};
const sendWelcome=async(chatId)=>{const keyboard={inline_keyboard:[[{text:'Открыть Game Hub',web_app:{url:APP_URL+'/'}}]]};return api('sendPhoto',{chat_id:chatId,photo:APP_URL+'/welcome.jpg?v=2',caption:'<b>Добро пожаловать в GAME HUB</b>\n\nТвой игровой центр в Telegram. Нажми кнопку ниже, чтобы открыть каталог.',parse_mode:'HTML',reply_markup:keyboard});return api('sendMessage',{chat_id:chatId,text:'<b>GAME HUB</b>\nТвой игровой центр в Telegram. Нажми кнопку ниже, чтобы открыть каталог.',parse_mode:'HTML',reply_markup:keyboard})};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&(url.pathname==='/'||url.pathname==='/index.html')){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-cache'});return res.end(fs.readFileSync(path.join(ROOT,'index.html')))}
 if(req.method==='GET'&&url.pathname==='/welcome.jpg'){try{const svg=fs.readFileSync(path.join(ROOT,'welcome.svg'));const jpg=await sharp(svg).jpeg({quality:88}).toBuffer();res.writeHead(200,{'content-type':'image/jpeg','cache-control':'public, max-age=86400'});return res.end(jpg)}catch(e){console.error('Welcome image error:',e.message);res.writeHead(500);return res.end('Image unavailable')}}
 if(req.method==='GET'&&url.pathname==='/health'){res.writeHead(200,{'content-type':'text/plain'});return res.end('GAME HUB OK')}
 if(url.pathname!=='/telegram-webhook'||req.method!=='POST'){res.writeHead(404);return res.end('Not found')}
 if(SECRET&&req.headers['x-telegram-bot-api-secret-token']!==SECRET){res.writeHead(403);return res.end('Forbidden')}
 let raw='';req.on('data',c=>raw+=c);req.on('end',async()=>{res.writeHead(200,{'content-type':'application/json'});res.end('{"ok":true}');try{const update=JSON.parse(raw);const msg=update.message;if(msg&&msg.text&&msg.text.split(' ')[0].startsWith('/start'))await sendWelcome(msg.chat.id)}catch(e){console.error('Webhook handler error:',e.message)}})
});
server.listen(PORT,'0.0.0.0',async()=>{console.log('GAME HUB listening on '+PORT);if(TOKEN){try{if(process.env.RENDER_EXTERNAL_URL){await api('setWebhook',{url:process.env.RENDER_EXTERNAL_URL+'/telegram-webhook',secret_token:SECRET||undefined,allowed_updates:['message']});console.log('Webhook configured')}await api('setChatMenuButton',{menu_button:{type:'web_app',text:'Открыть Game Hub',web_app:{url:APP_URL+'/'}}});console.log('Mini App menu button configured')}catch(e){console.error('Telegram setup failed:',e.message)}}});
