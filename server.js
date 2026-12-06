const http=require('http');const fs=require('fs');const path=require('path');
const PORT=process.env.PORT||3000, TOKEN=process.env.TELEGRAM_BOT_TOKEN, SECRET=process.env.WEBHOOK_SECRET||'';
const HTML=fs.readFileSync(path.join(__dirname,'widget.html'),'utf8');
const api=(method,body)=>fetch('https://api.telegram.org/bot'+TOKEN+'/'+method,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(async r=>{const j=await r.json();if(!j.ok)throw new Error(j.description||'Telegram API error');return j.result});
const server=http.createServer(async(req,res)=>{if(req.url==='/health'){res.writeHead(200,{'content-type':'text/plain'});return res.end('GAME HUB OK')}
if(req.url!=='/telegram-webhook'||req.method!=='POST'){res.writeHead(404);return res.end('Not found')}
if(SECRET&&req.headers['x-telegram-bot-api-secret-token']!==SECRET){res.writeHead(403);return res.end('Forbidden')}
let raw='';req.on('data',c=>raw+=c);req.on('end',async()=>{res.writeHead(200,{'content-type':'application/json'});res.end('{"ok":true}');try{const update=JSON.parse(raw);const msg=update.message;if(msg&&msg.text&&msg.text.split(' ')[0]==='/start'){if(!TOKEN)throw new Error('TELEGRAM_BOT_TOKEN is not configured');await api('sendWidget',{chat_id:msg.chat.id,html:HTML,caption:'GAME HUB · Интерактивный каталог',allow_queries:false})}}catch(e){console.error(e.message)}})});
server.listen(PORT,'0.0.0.0',async()=>{console.log('GAME HUB listening on '+PORT);if(TOKEN&&process.env.RENDER_EXTERNAL_URL){try{await api('setWebhook',{url:process.env.RENDER_EXTERNAL_URL+'/telegram-webhook',secret_token:SECRET||undefined,allowed_updates:['message']});console.log('Webhook configured')}catch(e){console.error('Webhook setup failed:',e.message)}}});
