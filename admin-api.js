const crypto=require('crypto');
const OWNER='bercutgame-cell',REPO='game-hub-content',BRANCH='main',API='https://api.github.com';
const RAW='https://raw.githubusercontent.com/'+OWNER+'/'+REPO+'/'+BRANCH+'/content.json';
const sessions=new Map(),token=()=>process.env.GH_CONTENT_TOKEN||'';
function send(res,status,obj,headers={}){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers});res.end(JSON.stringify(obj));return true}
async function readBody(req){let s='';for await(const c of req){s+=c;if(s.length>9*1024*1024)throw new Error('Request too large')}return JSON.parse(s||'{}')}
function cookie(req){const m=(req.headers.cookie||'').match(/(?:^|; )gh_admin=([^;]+)/);return m?decodeURIComponent(m[1]):''}
function authed(req){const id=cookie(req),exp=sessions.get(id);if(!exp||exp<Date.now()){sessions.delete(id);return false}return true}
async function gh(path,opts={}){if(!token())throw new Error('GH_CONTENT_TOKEN is not configured');const r=await fetch(API+path,{...opts,headers:{accept:'application/vnd.github+json',authorization:'Bearer '+token(),'x-github-api-version':'2022-11-28','content-type':'application/json',...(opts.headers||{})}});const d=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(d.message||('GitHub API '+r.status));e.status=r.status;throw e}return d}
async function publicSite(){const r=await fetch(RAW+'?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('Cannot read content.json');return await r.json()}
async function writableSite(){const f=await gh('/repos/'+OWNER+'/'+REPO+'/contents/content.json?ref='+BRANCH);return {data:JSON.parse(Buffer.from(f.content,'base64').toString('utf8')),sha:f.sha}}
async function saveSite(data,sha,message){await gh('/repos/'+OWNER+'/'+REPO+'/contents/content.json',{method:'PUT',body:JSON.stringify({message,content:Buffer.from(JSON.stringify(data,null,2)+'\n').toString('base64'),sha,branch:BRANCH})})}
async function uploadImage(dataUri){if(!/^data:image\/(png|jpeg|webp);base64,/i.test(dataUri))throw new Error('Поддерживаются PNG, JPG и WEBP');const mime=dataUri.slice(5,dataUri.indexOf(';')),ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[mime],bytes=Buffer.from(dataUri.slice(dataUri.indexOf(',')+1),'base64');if(bytes.length>5*1024*1024)throw new Error('Изображение больше 5 МБ');const path='uploads/'+Date.now()+'-'+crypto.randomBytes(4).toString('hex')+'.'+ext;const f=await gh('/repos/'+OWNER+'/'+REPO+'/contents/'+path,{method:'PUT',body:JSON.stringify({message:'Upload GAME HUB image',content:bytes.toString('base64'),branch:BRANCH})});return f.content.download_url||('https://raw.githubusercontent.com/'+OWNER+'/'+REPO+'/'+BRANCH+'/'+path)}
async function handleAdminRequest(req,res,url){
 const p=url.pathname;
 if((p==='/admin'||p==='/admin.html')&&req.method==='GET'){try{const fs=require('fs'),path=require('path');res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex, nofollow'});res.end(fs.readFileSync(path.join(__dirname,'admin.html')))}catch(e){send(res,404,{error:'Admin UI missing'})}return true}
 if(p==='/api/content'&&req.method==='GET'){try{send(res,200,await publicSite())}catch(e){console.error('GAME HUB public content:',e.message);send(res,503,{error:'Content storage unavailable'})}return true}
 if(!p.startsWith('/api/admin/'))return false;
 if(p==='/api/admin/login'&&req.method==='POST'){try{const v=await readBody(req);if(!process.env.ADMIN_PASSWORD||String(v.password||'')!==process.env.ADMIN_PASSWORD)return send(res,401,{error:'Неверный пароль'});const id=crypto.randomBytes(32).toString('hex');sessions.set(id,Date.now()+12*60*60*1000);return send(res,200,{ok:true},{'set-cookie':'gh_admin='+id+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200'})}catch(e){return send(res,400,{error:'Некорректный запрос'})}}
 if(p==='/api/admin/logout'&&req.method==='POST'){sessions.delete(cookie(req));return send(res,200,{ok:true},{'set-cookie':'gh_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'})}
 if(!authed(req))return send(res,401,{error:'Требуется вход'});
 try{
  if(p==='/api/admin/site'&&req.method==='GET'){const {data}=await writableSite();return send(res,200,{site:data})}
  if(p==='/api/admin/site'&&req.method==='PUT'){const v=await readBody(req);if(!v||!Array.isArray(v.games)||!v.hero||!v.branding) return send(res,400,{error:'Некорректная структура настроек'});const old=await writableSite();await saveSite(v,old.sha,'Update GAME HUB app content');return send(res,200,{ok:true,site:v})}
  if(p==='/api/admin/upload'&&req.method==='POST'){const v=await readBody(req);if(!v.image_data)return send(res,400,{error:'Выберите изображение'});const image_url=await uploadImage(v.image_data);return send(res,201,{image_url})}
  return send(res,404,{error:'Not found'});
 }catch(e){console.error('GAME HUB CMS:',e.message);return send(res,e.status===409?409:503,{error:e.status===409?'Контент изменён в другом окне. Обнови страницу.':e.message||'Ошибка хранилища'})}
}
module.exports={handleAdminRequest};
