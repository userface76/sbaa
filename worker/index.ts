import {seed,type Entry} from '../src/content.ts';
export interface Env {DB?:D1Database; BUCKET?:R2Bucket; ASSETS:Fetcher; ADMIN_PASSWORD?:string}
const privateKinds=new Set(['inquiry','registration','rsvp']);
const allowedKinds=new Set(['cohort','member','leader','notice','event','gallery','post',...privateKinds]);
const COOKIE='sbaa_session';
const SESSION_SECONDS=8*60*60;
const encoder=new TextEncoder();
const json=(value:unknown,status=200,extra:Record<string,string>={})=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...extra}});
class ApiError extends Error {constructor(public status:number,message:string){super(message)}}
async function hash(s:string){const bytes=await crypto.subtle.digest('SHA-256',encoder.encode(s));return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')}
async function passwordEqual(a:string,b:string){const x=await hash(a),y=await hash(b);let diff=0;for(let i=0;i<x.length;i++)diff|=x.charCodeAt(i)^y.charCodeAt(i);return diff===0}
const validPassword=(env:Env)=>typeof env.ADMIN_PASSWORD==='string'&&env.ADMIN_PASSWORD.length>=16;
function tokenFrom(request:Request){return request.headers.get('Cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||''}
async function admin(request:Request,env:Env){if(!env.DB||!validPassword(env))return false;const token=tokenFrom(request);if(!/^[a-f0-9]{64}$/.test(token))return false;const row=await env.DB.prepare('SELECT expires_at, credential_version FROM sessions WHERE token_hash=?').bind(await hash(token)).first<{expires_at:number;credential_version:string}>();return !!row&&row.expires_at>Date.now()&&row.credential_version===await hash(env.ADMIN_PASSWORD!)}
function cookie(request:Request,value:string,maxAge:number){return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${new URL(request.url).protocol==='https:'?'; Secure':''}`}
async function readLimit(request:Request,max:number){const len=Number(request.headers.get('Content-Length')||0);if(len>max)throw new ApiError(413,'입력 또는 파일 용량이 너무 큽니다.');if(!request.body)throw new ApiError(400,'입력 내용이 없습니다.');const reader=request.body.getReader();let size=0;const chunks:Uint8Array[]=[];while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>max){await reader.cancel();throw new ApiError(413,'입력 또는 파일 용량이 너무 큽니다.')}chunks.push(part.value)}const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}return bytes}
async function bodyJson(request:Request){if(!request.headers.get('Content-Type')?.includes('application/json'))throw new ApiError(415,'JSON 형식으로 요청해 주세요.');try{return JSON.parse(new TextDecoder().decode(await readLimit(request,40000)))}catch(e){if(e instanceof ApiError)throw e;throw new ApiError(400,'입력 형식을 확인해 주세요.')}}
function sameOrigin(request:Request){const origin=request.headers.get('Origin');if(request.headers.get('Sec-Fetch-Site')==='cross-site'||(origin&&origin!==new URL(request.url).origin))throw new ApiError(403,'허용되지 않은 요청입니다.')}
async function limit(request:Request,env:Env,scope:string,max:number,seconds:number){const ip=request.headers.get('CF-Connecting-IP')||'local';const key=await hash((env.ADMIN_PASSWORD||'sbaa')+':'+scope+':'+ip);await env.DB!.prepare('INSERT INTO rate_limits(key,count,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<? THEN 1 ELSE count+1 END, reset_at=CASE WHEN reset_at<? THEN excluded.reset_at ELSE reset_at END').bind(key,Date.now()+seconds*1000,Date.now(),Date.now()).run();const row=await env.DB!.prepare('SELECT count FROM rate_limits WHERE key=?').bind(key).first<{count:number}>();if(row&&row.count>max)throw new ApiError(429,'요청이 많습니다. 잠시 후 다시 시도해 주세요.')}
function text(value:unknown,max=200,required=false){if(value===undefined||value===null)value='';if(typeof value!=='string'||value.length>max||(required&&!value.trim()))throw new ApiError(400,'필수 항목과 글자 수를 확인해 주세요.');return (value as string).trim()}
function imageUrl(value:unknown){const s=text(value,2000);if(!s)return '';if(/^\/api\/media\/[a-f0-9-]{36}$/.test(s)||/^\/assets\/[a-zA-Z0-9._-]+$/.test(s))return s;try{const u=new URL(s);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}throw new ApiError(400,'이미지·영상은 HTTPS 주소를 사용해 주세요.')}
function validate(kind:string,raw:any,isAdmin:boolean){if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new ApiError(400,'입력 형식을 확인해 주세요.');const data:Record<string,unknown>={example:false};
 for(const field of ['title','name','role','period','category','location','author','contact','eventId','time'])if(raw[field]!==undefined)data[field]=text(raw[field],field==='contact'?320:200);
 for(const field of ['body','description','intro'])if(raw[field]!==undefined)data[field]=text(raw[field],10000);
 if(raw.cohort!==undefined){const c=Number(raw.cohort);if(!Number.isInteger(c)||c<1||c>38)throw new ApiError(400,'기수는 1~38기 중에서 선택해 주세요.');data.cohort=c}
 if(raw.date!==undefined){const s=text(raw.date,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||Number.isNaN(Date.parse(s)))throw new ApiError(400,'날짜를 확인해 주세요.');data.date=s}
 if(['member','leader','inquiry','registration','rsvp'].includes(kind))data.name=text(raw.name,100,true);
 if(['cohort','notice','event','gallery','post','rsvp'].includes(kind))data.title=text(raw.title,200,true);
 if(['member','leader'].includes(kind)&&raw.cohort===undefined)throw new ApiError(400,'소속 기수를 선택해 주세요.');
 if(['member','leader',...privateKinds].includes(kind)){if(raw.consent!==true)throw new ApiError(400,'정보 수집 또는 공개 동의를 확인해 주세요.');data.consent=true}
 if(privateKinds.has(kind)){data.contact=text(raw.contact,320,true);data.status=isAdmin?text(raw.status||'접수',20):'접수'}
 if(kind==='post'){data.author=text(raw.author,100,true);data.status=isAdmin?text(raw.status||'게시',20):'승인 대기';data.date=isAdmin&&raw.date?data.date:new Date().toISOString().slice(0,10)}
 if(kind==='leader'){data.role=text(raw.role,100,true);data.period=text(raw.period,100,true);data.status=['현직','역대'].includes(raw.status)?raw.status:'현직'}
 if(kind==='notice')data.pinned=raw.pinned===true;
 if(kind==='gallery'&&!['사진','영상'].includes(raw.category))throw new ApiError(400,'사진 또는 영상을 선택해 주세요.');
 for(const k of ['image','video'])if(raw[k])data[k]=imageUrl(raw[k]);
 return data;
}
async function readRecords(env:Env){const result=await env.DB!.prepare('SELECT id,kind,data FROM records ORDER BY updated_at DESC').all<{id:string;kind:string;data:string}>();const map=new Map(seed.map(x=>[x.id,x]));for(const row of result.results){if(row.kind==='deleted')map.delete(row.id);else map.set(row.id,{id:row.id,kind:row.kind,data:JSON.parse(row.data)})}return Array.from(map.values())}
export default {
 async fetch(request:Request,env:Env):Promise<Response>{const url=new URL(request.url);if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(request);
 try{
 if(!['GET','HEAD','POST','DELETE'].includes(request.method))return json({error:'허용되지 않은 요청입니다.'},405);
 if(request.method!=='GET'&&request.method!=='HEAD')sameOrigin(request);
 if(url.pathname==='/api/records'&&request.method==='GET'){
  let isAdmin=false,ready=false,records:Entry[]=seed;
  if(env.DB){try{isAdmin=await admin(request,env);records=await readRecords(env);ready=true}catch{ready=false}}
  const visible=isAdmin?records:records.filter(x=>!privateKinds.has(x.kind)&&(x.kind!=='member'||x.data.consent===true)&&(x.kind!=='post'||x.data.example||x.data.status==='게시')).map(x=>{if(x.kind==='member'||x.kind==='leader'){const {contact,...data}=x.data;return {...x,data}}return x});
  return json({records:visible,admin:isAdmin,storageReady:ready,uploadsReady:!!env.BUCKET,adminConfigured:validPassword(env)});
 }
 if(!env.DB)throw new ApiError(503,'저장소 연결을 준비 중입니다. 운영자에게 문의해 주세요.');
 if(url.pathname==='/api/session'){
  if(request.method==='GET')return json({admin:await admin(request,env),configured:validPassword(env)});
  if(request.method==='DELETE'){const token=tokenFrom(request);if(token)await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await hash(token)).run();return json({ok:true},200,{'Set-Cookie':cookie(request,'',0)})}
  if(request.method==='POST'){
   if(!validPassword(env))throw new ApiError(503,'관리자 로그인을 준비 중입니다. Cloudflare에 ADMIN_PASSWORD Secret을 설정해 주세요.');
   await limit(request,env,'login',5,600);const body=await bodyJson(request);const pass=text(body.password,500,true);
   if(!await passwordEqual(pass,env.ADMIN_PASSWORD!))throw new ApiError(401,'로그인 정보를 확인해 주세요.');
   const bytes=crypto.getRandomValues(new Uint8Array(32));const token=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
   await env.DB.prepare('INSERT INTO sessions(token_hash,expires_at,credential_version) VALUES(?,?,?)').bind(await hash(token),Date.now()+SESSION_SECONDS*1000,await hash(env.ADMIN_PASSWORD!)).run();
   await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE expires_at<?').bind(Date.now()),env.DB.prepare('DELETE FROM rate_limits WHERE reset_at<?').bind(Date.now())]);
   return json({admin:true},200,{'Set-Cookie':cookie(request,token,SESSION_SECONDS)});
  }
 }
 const isAdmin=await admin(request,env);
 if(url.pathname==='/api/records'&&request.method==='POST'){
  const body=await bodyJson(request),kind=text(body.kind,30,true);if(!allowedKinds.has(kind))throw new ApiError(400,'항목 종류를 확인해 주세요.');
  if(!isAdmin&&!privateKinds.has(kind)&&kind!=='post')throw new ApiError(401,'운영자 로그인 후 수정할 수 있습니다.');
  if(!isAdmin){if(body.id)throw new ApiError(403,'기존 자료는 운영자만 수정할 수 있습니다.');await limit(request,env,'submission',8,3600)}
  const data=validate(kind,body.data,isAdmin);let id=crypto.randomUUID() as string;
  if(isAdmin&&body.id!==undefined){id=text(body.id,100,true);if(!/^[a-zA-Z0-9-]+$/.test(id))throw new ApiError(400,'항목을 확인해 주세요.')}
  if(kind==='cohort')id='cohort-'+data.cohort;
  await env.DB.prepare('INSERT INTO records(id,kind,data,updated_at) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind,data=excluded.data,updated_at=excluded.updated_at').bind(id,kind,JSON.stringify(data),Date.now()).run();
  return json({id,kind,data,pending:!isAdmin&&kind==='post'});
 }
 if(url.pathname==='/api/records'&&request.method==='DELETE'){
  if(!isAdmin)throw new ApiError(401,'운영자 로그인 후 삭제할 수 있습니다.');const body=await bodyJson(request),id=text(body.id,100,true);
  if(!/^[a-zA-Z0-9-]+$/.test(id))throw new ApiError(400,'항목을 확인해 주세요.');
  if(id.startsWith('cohort-'))throw new ApiError(400,'기수 안내는 삭제 대신 내용을 수정해 주세요.');
  await env.DB.prepare('INSERT INTO records(id,kind,data,updated_at) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind,data=excluded.data,updated_at=excluded.updated_at').bind(id,'deleted','{}',Date.now()).run();return json({ok:true});
 }
 if(url.pathname==='/api/upload'&&request.method==='POST'){
  if(!isAdmin)throw new ApiError(401,'사진·영상은 운영자 로그인 후 등록할 수 있습니다.');if(!env.BUCKET)throw new ApiError(503,'사진 저장소 연결을 준비 중입니다. 이미지 주소로 먼저 등록할 수 있습니다.');
  if(!request.headers.get('Content-Type')?.includes('multipart/form-data'))throw new ApiError(415,'파일 업로드 형식을 확인해 주세요.');const bytes=await readLimit(request,11*1024*1024);const form=await new Response(bytes,{headers:{'Content-Type':request.headers.get('Content-Type')||''}}).formData();const f=form.get('file');
  if(!(f instanceof File)||!['image/jpeg','image/png','image/webp','video/mp4'].includes(f.type))throw new ApiError(400,'JPG·PNG·WebP 또는 MP4 파일을 선택해 주세요.');if(f.size>10*1024*1024)throw new ApiError(413,'파일은 10MB 이하로 올려 주세요.');
  const head=new Uint8Array(await f.slice(0,12).arrayBuffer());const s=new TextDecoder().decode(head);
  if(!(f.type==='image/jpeg'&&head[0]===255&&head[1]===216||f.type==='image/png'&&head[0]===137&&s.slice(1,4)==='PNG'||f.type==='image/webp'&&s.startsWith('RIFF')&&s.slice(8)==='WEBP'||f.type==='video/mp4'&&s.slice(4,8)==='ftyp'))throw new ApiError(400,'파일 형식이 확장자와 일치하지 않습니다.');
  const id=crypto.randomUUID();await env.BUCKET.put(id,await f.arrayBuffer(),{httpMetadata:{contentType:f.type}});return json({url:'/api/media/'+id});
 }
 if(url.pathname.startsWith('/api/media/')&&request.method==='GET'){
  const id=url.pathname.slice('/api/media/'.length);if(!env.BUCKET||!/^[a-f0-9-]{36}$/.test(id))return new Response('찾을 수 없습니다.',{status:404});const object=await env.BUCKET.get(id);if(!object)return new Response('찾을 수 없습니다.',{status:404});return new Response(object.body,{headers:{'Content-Type':object.httpMetadata?.contentType||'application/octet-stream','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
 }
 return json({error:'찾을 수 없습니다.'},404);
 }catch(e){if(e instanceof ApiError)return json({error:e.message},e.status);console.error('SBAA request failed',url.pathname,e instanceof Error?e.message:'unknown');return json({error:'요청을 처리하지 못했습니다. 저장소 연결과 입력 내용을 확인해 주세요.'},503)}
 }
};
