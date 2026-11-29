'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const page=fs.readFileSync(path.join(__dirname,'voice-test.html'));
const key=process.env.OPENAI_API_KEY||'', secret=process.env.VOICE_TEST_PASSWORD||'';
const provider=process.env.VOICE_PROVIDER||'openai';
const configured=provider==='openai'&&!!key&&secret.length>=16;
let day='',count=0,inflight=0,recent=[];
function authorized(req){const a=Buffer.from(String(req.headers['x-voice-test-password']||'')),b=Buffer.from(secret);return configured&&a.length===b.length&&crypto.timingSafeEqual(a,b)}
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))}
async function recognizeOpenAI(audio,lang){const data=new FormData();data.append('file',new Blob([audio],{type:'audio/wav'}),'command.wav');data.append('model',process.env.OPENAI_TRANSCRIBE_MODEL||'gpt-transcribe');data.append('language',lang);data.append('prompt',lang==='ko'?'한국어 코딩 게임. 오른쪽, 왼쪽, 위로, 아래로, 한 칸, 두 칸, 세 칸, 점프, 반복, 힌트, 다시 시작. 실제 발화만 전사.':'Coding game. Right, left, up, down, steps, jump, repeat, hint, restart. Transcribe only spoken words.');const response=await fetch('https://api.openai.com/v1/audio/transcriptions',{method:'POST',headers:{Authorization:'Bearer '+key},body:data,signal:AbortSignal.timeout(25000)});if(!response.ok)throw Error('AI provider '+response.status);const result=await response.json();return String(result.text||'').slice(0,1000)}
const providers={openai:recognizeOpenAI}; // Future vendor adapters must implement (audio, language) => transcript.
http.createServer(async(req,res)=>{
 let u;try{u=new URL(req.url,'http://localhost')}catch{return json(res,400,{error:'Invalid URL'})}
 if(u.pathname==='/api/voice/status'){if(req.method!=='GET')return json(res,405,{error:'Method not allowed'});return json(res,200,{configured,authorized:authorized(req),provider:configured?'openai':null});}
 if(u.pathname==='/api/voice/transcribe'){
  if(req.method!=='POST')return json(res,405,{error:'Method not allowed'});
  if(!configured)return json(res,503,{error:'보호자 AI 테스트가 아직 설정되지 않았습니다.'});
  if(!authorized(req))return json(res,401,{error:'보호자 테스트 비밀번호를 확인하세요.'});
  if(req.headers['x-adult-test']!=='yes')return json(res,403,{error:'성인 테스트 동의가 필요합니다.'});
  if(!String(req.headers['content-type']||'').startsWith('audio/wav'))return json(res,415,{error:'WAV audio required'});
  const now=Date.now(),today=new Date(now).toISOString().slice(0,10);if(day!==today){day=today;count=0}recent=recent.filter(t=>now-t<60000);
  if(count>=200||recent.length>=12||inflight>=2)return json(res,429,{error:'테스트 사용량 한도에 도달했습니다.'});
  count++;recent.push(now);inflight++;
  try{let size=0,chunks=[];for await(const chunk of req){size+=chunk.length;if(size>420000){json(res,413,{error:'Audio too large'});return}chunks.push(chunk)}const audio=Buffer.concat(chunks);if(audio.length<44||audio.toString('ascii',0,4)!=='RIFF'||audio.toString('ascii',8,12)!=='WAVE')return json(res,400,{error:'Invalid audio'});
  const text=await providers[provider](audio,u.searchParams.get('lang')==='en'?'en':'ko');return json(res,200,{text});}catch(e){return json(res,502,{error:'AI 음성 인식 실패. API 설정 또는 연결 상태를 확인하세요.'})}finally{inflight--}
 }
 if(!['GET','HEAD'].includes(req.method))return json(res,405,{error:'Method not allowed'});
 if(u.pathname==='/health'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end(req.method==='HEAD'?undefined:'ok')}
 if(u.pathname==='/favicon.ico'){res.writeHead(204);return res.end()}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Permissions-Policy':'microphone=(self), on-device-speech-recognition=(self)','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(req.method==='HEAD'?undefined:page);
}).listen(Number(process.env.PORT)||3000,'0.0.0.0');
