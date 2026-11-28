'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const page=fs.readFileSync(path.join(__dirname,'voice-test.html'));
http.createServer((req,res)=>{
  let pathname;
  try { pathname=new URL(req.url,'http://localhost').pathname; } catch {res.writeHead(400);return res.end('Bad request');}
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end();}
  if(pathname==='/health'){res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});return res.end(req.method==='HEAD'?undefined:'ok');}
  if(pathname==='/favicon.ico'){res.writeHead(204);return res.end();}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Permissions-Policy':'microphone=(self), on-device-speech-recognition=(self)','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
  res.end(req.method==='HEAD'?undefined:page);
}).listen(Number(process.env.PORT)||3000,'0.0.0.0');
