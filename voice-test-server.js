'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const page=fs.readFileSync(path.join(__dirname,'voice-test.html'));
http.createServer((req,res)=>{if(req.url==='/health'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('ok')}if(req.url!=='/'&&req.url!=='/voice-test.html'){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Permissions-Policy':'microphone=(self), on-device-speech-recognition=(self)','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(page)}).listen(Number(process.env.PORT)||3000,'0.0.0.0');
