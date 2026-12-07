const {Pool}=require('pg');
const crypto=require('crypto');
const pool=process.env.GAME_HUB_DATABASE_URL?new Pool({connectionString:process.env.GAME_HUB_DATABASE_URL,ssl:process.env.GAME_HUB_DATABASE_URL.includes('localhost')?false:{rejectUnauthorized:false},max:3}):null;
const sessions=new Map();
let schemaReady=null;
async function ensureSchema(){
 if(!pool) throw new Error('GAME_HUB_DATABASE_URL is not configured');
 if(!schemaReady) schemaReady=pool.query(`
 CREATE SCHEMA IF NOT EXISTS game_hub;
 CREATE TABLE IF NOT EXISTS game_hub.content_items(
  id BIGSERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('game','banner','tile')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_data TEXT NOT NULL DEFAULT '',
  target_url TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 );
 CREATE INDEX IF NOT EXISTS game_hub_content_active_sort ON game_hub.content_items(active,sort_order);
 `);
 await schemaReady;
}
function send(res,status,obj,headers={}){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers});res.end(JSON.stringify(obj))}
async function body(req){let s='';for await(const c of req){s+=c;if(s.length>9*1024*1024)throw new Error('Request too large')}return JSON.parse(s||'{}')}
function cookie(req){const m=(req.headers.cookie||'').match(/(?:^|; )gh_admin=([^;]+)/);return m?decodeURIComponent(m[1]):''}
function authed(req){const id=cookie(req);const exp=sessions.get(id);if(!exp||exp<Date.now()){sessions.delete(id);return false}return true}
async function handleAdminRequest(req,res,url){
 const p=url.pathname;
 if(p==='/admin'||p==='/admin.html'){if(req.method!=='GET')return send(res,405,{error:'Method not allowed'});const fs=require('fs'),path=require('path');try{res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex, nofollow'});res.end(fs.readFileSync(path.join(__dirname,'admin.html')))}catch(e){send(res,404,{error:'Admin UI missing'})}return true}
 if(p==='/api/content'&&req.method==='GET'){try{await ensureSchema();const q=await pool.query("SELECT id,kind,title,description,image_data,target_url,category,sort_order FROM game_hub.content_items WHERE active=true ORDER BY sort_order,id");send(res,200,{items:q.rows})}catch(e){console.error('GAME HUB content read:',e.message);send(res,503,{error:'Content storage unavailable'})}return true}
 if(!p.startsWith('/api/admin/'))return false;
 if(p==='/api/admin/login'&&req.method==='POST'){try{const v=await body(req);if(!process.env.ADMIN_PASSWORD||String(v.password||'')!==process.env.ADMIN_PASSWORD)return send(res,401,{error:'Неверный пароль'});const id=crypto.randomBytes(32).toString('hex');sessions.set(id,Date.now()+12*60*60*1000);return send(res,200,{ok:true},{'set-cookie':'gh_admin='+id+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200'})}catch(e){return send(res,400,{error:'Некорректный запрос'})}}
 if(p==='/api/admin/logout'&&req.method==='POST'){sessions.delete(cookie(req));return send(res,200,{ok:true},{'set-cookie':'gh_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0'})}
 if(!authed(req))return send(res,401,{error:'Требуется вход'});
 try{
  await ensureSchema();
  if(p==='/api/admin/items'&&req.method==='GET'){const q=await pool.query('SELECT id,kind,title,description,image_data,target_url,category,sort_order,active,created_at,updated_at FROM game_hub.content_items ORDER BY sort_order,id');return send(res,200,{items:q.rows})}
  if(p==='/api/admin/items'&&req.method==='POST'){const v=await body(req);if(!['game','banner','tile'].includes(v.kind)||!String(v.title||'').trim())return send(res,400,{error:'Укажите тип и название'});if((v.image_data||'').length>7*1024*1024)return send(res,413,{error:'Изображение слишком большое'});const q=await pool.query('INSERT INTO game_hub.content_items(kind,title,description,image_data,target_url,category,sort_order,active) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',[v.kind,String(v.title).trim(),v.description||'',v.image_data||'',v.target_url||'',v.category||'',Number(v.sort_order)||0,v.active!==false]);return send(res,201,{item:q.rows[0]})}
  const m=p.match(/^\/api\/admin\/items\/(\d+)$/);
  if(m&&req.method==='PUT'){const v=await body(req);if(!['game','banner','tile'].includes(v.kind)||!String(v.title||'').trim())return send(res,400,{error:'Укажите тип и название'});if((v.image_data||'').length>7*1024*1024)return send(res,413,{error:'Изображение слишком большое'});const q=await pool.query('UPDATE game_hub.content_items SET kind=$1,title=$2,description=$3,image_data=$4,target_url=$5,category=$6,sort_order=$7,active=$8,updated_at=NOW() WHERE id=$9 RETURNING *',[v.kind,String(v.title).trim(),v.description||'',v.image_data||'',v.target_url||'',v.category||'',Number(v.sort_order)||0,v.active!==false,m[1]]);return q.rowCount?send(res,200,{item:q.rows[0]}):send(res,404,{error:'Не найдено'})}
  if(m&&req.method==='DELETE'){const q=await pool.query('DELETE FROM game_hub.content_items WHERE id=$1',[m[1]]);return send(res,q.rowCount?200:404,{ok:!!q.rowCount})}
  return send(res,404,{error:'Not found'});
 }catch(e){console.error('GAME HUB admin API:',e.message);return send(res,503,{error:'Ошибка хранилища. Проверьте GAME_HUB_DATABASE_URL и доступ базы.'})}
}
module.exports={handleAdminRequest};
