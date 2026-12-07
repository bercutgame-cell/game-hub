const crypto=require('crypto');
const OWNER='bercutgame-cell',REPO='game-hub-content',BRANCH='main';
const API='https://api.github.com';
const RAW='https://raw.githubusercontent.com/'+OWNER+'/'+REPO+'/'+BRANCH+'/content.json';
const sessions=new Map();
const token=()=>process.env.GH_CONTENT_TOKEN||'';
function send(res,status,obj,headers={}){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers});res.end(JSON.stringify(obj))}
async function readBody(req){let s='';for await(const c of req){s+=c;if(s.length>9*1024*1024)throw new Error('Request too large')}return JSON.parse(s||'{}')}
function cookie(req){const m=(req.headers.cookie||'').match(/(?:^|; )gh_admin=([^;]+)/);return m?decodeURIComponent(m[1]):''}
function authed(req){const id=cookie(req),exp=sessions.get(id);if(!exp||exp<Date.now()){sessions.delete(id);return false}return true}
async function gh(path,opts={}){if(!token())throw new Error('GH_CONTENT_TOKEN is not configured');const r=await fetch(API+path,{...opts,headers:{'accept':'application/vnd.github+json','authorization':'Bearer '+token(),'x-github-api-version':'2022-11-28','content-type':'application/json',...(opts.headers||{})}});const data=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(data.message||('GitHub API '+r.status));e.status=r.status;throw e}return data}
async function readStore(){const r=await fetch(RAW+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('Cannot read GAME HUB content store');const data=await r.json();return {data,sha:null}}
async function readStoreForWrite(){const f=await gh('/repos/'+OWNER+'/'+REPO+'/contents/content.json?ref='+BRANCH);return {data:JSON.parse(Buffer.from(f.content,'base64').toString('utf8')),sha:f.sha}}
async function writeStore(store,sha,message){await gh('/repos/'+OWNER+'/'+REPO+'/contents/content.json',{method:'PUT',body:JSON.stringify({message,content:Buffer.from(JSON.stringify(store,null,2)+'\n').toString('base64'),sha,branch:BRANCH})})}
async function uploadImage(dataUri){if(!/^data:image\/(png|jpeg|webp);base64,/i.test(dataUri))throw new Error('Unsupported image format');const mime=dataUri.slice(5,dataUri.indexOf(';'));const ext={ 'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[mime];const b64=dataUri.slice(dataUri.indexOf(',')+1);const bytes=Buffer.from(b64,'base64');if(bytes.length>5*1024*1024)throw new Error('Image exceeds 5 MB');const path='uploads/'+Date.now()+'-'+crypto.randomBytes(4).toString('hex')+'.'+ext;const f=await gh('/repos/'+OWNER+'/'+REPO+'/contents/'+path,{method:'PUT',body:JSON.stringify({message:'Upload GAME HUB content image',content:bytes.toString('base64'),branch:BRANCH})});return f.content.download_url||('https://raw.githubusercontent.com/'+OWNER+'/'+REPO+'/'+BRANCH+'/'+path)}
async function handleAdminRequest(req,res,url){
 const p=url.pathname;
 if(p==='/admin'||p==='/admin.html'){if(req.method!=='GET')return send(res,405,{error:'Method not allowed'});const fs=require('fs'),path=require('path');try{res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex, nofollow'});res.end(fs.readFileSync(path.join(__dirname,'admin.html')))}catch(e){send(res,404,{error:'Admin UI missing'})}return true}
 if(p==='/api/content'&&req.method==='GET'){try{const {data}=await readStore();send(res,200,{items:Array.isArray(data.items)?data.items.filter(x=>x.active!==false):[]})}catch(e){console.error('GAME HUB public content:',e.message);send(res,503,{error:'Content storage unavailable'})}return true}
 if(!p.startsWith('/api/admin/'))return false;
 if(p==='/api/admin/login'&&req.method==='POST'){try{const v=await readBody(req);if(!process.env.ADMIN_PASSWORD||String(v.password||'')!==process.env.ADMIN_PASSWORD)return send(res,401,{error:'Неверный пароль'});const id=crypto.randomBytes(32).toString('hex');sessions.set(id,Date.now()+12*60*60*1000);return send(res,200,{ok:true},{'set-cookie':'gh_admin='+id+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200'})}catch(e){return send(res,400,{error:'Некорректный запрос'})}}
 if(p==='/api/admin/logout'&&req.method==='POST'){sessions.delete(cookie(req));return send(res,200,{ok:true},{'set-cookie':'gh_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'})}
 if(!authed(req))return send(res,401,{error:'Требуется вход'});
 try{
  if(p==='/api/admin/items'&&req.method==='GET'){const {data}=await readStore();return send(res,200,{items:data.items||[]})}
  if(p==='/api/admin/items'&&req.method==='POST'||/^\/api\/admin\/items\/[a-zA-Z0-9-]+$/.test(p)&&req.method==='PUT'){
   const v=await readBody(req);if(!['game','banner','tile'].includes(v.kind)||!String(v.title||'').trim())return send(res,400,{error:'Укажите тип и название'});
   const store=await readStoreForWrite();let image_url=String(v.image_url||'');
   if(v.image_data){image_url=await uploadImage(v.image_data)}
   const id=p.endsWith('/items')?crypto.randomUUID():p.split('/').pop();
   const item={id,kind:v.kind,title:String(v.title).trim(),description:v.description||'',image_url,target_url:v.target_url||'',category:v.category||'',sort_order:Number(v.sort_order)||0,active:v.active!==false,updated_at:new Date().toISOString()};
   if(p.endsWith('/items')){item.created_at=item.updated_at;store.data.items=store.data.items||[];store.data.items.push(item)}
   else {const idx=(store.data.items||[]).findIndex(x=>String(x.id)===id);if(idx<0)return send(res,404,{error:'Не найдено'});item.created_at=store.data.items[idx].created_at||item.updated_at;store.data.items[idx]=item}
   store.data.items.sort((a,b)=>(a.sort_order||0)-(b.sort_order||0));await writeStore(store.data,store.sha,p.endsWith('/items')?'Add GAME HUB content item':'Update GAME HUB content item');return send(res,p.endsWith('/items')?201:200,{item})
  }
  const m=p.match(/^\/api\/admin\/items\/([a-zA-Z0-9-]+)$/);
  if(m&&req.method==='DELETE'){const store=await readStoreForWrite(),before=(store.data.items||[]).length;store.data.items=store.data.items.filter(x=>String(x.id)!==m[1]);if(store.data.items.length===before)return send(res,404,{error:'Не найдено'});await writeStore(store.data,store.sha,'Delete GAME HUB content item');return send(res,200,{ok:true})}
  return send(res,404,{error:'Not found'});
 }catch(e){console.error('GAME HUB GitHub content API:',e.message);return send(res,e.status===409?409:503,{error:e.status===409?'Контент одновременно изменён. Обновите список и повторите.':e.message||'Ошибка хранилища'})}
}
module.exports={handleAdminRequest};
