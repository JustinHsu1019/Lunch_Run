// 在本機開啟原型：node 午餐幫帶原型/serve.js，然後打開 http://localhost:3300
const http=require('http'),fs=require('fs'),path=require('path');
const dir=__dirname, port=Number(process.env.PORT||3300);
http.createServer((req,res)=>{
  const f=path.join(dir, decodeURIComponent(req.url.split('?')[0])==='/'?'index.html':decodeURIComponent(req.url.split('?')[0]));
  if(!f.startsWith(dir)) return res.writeHead(403).end();
  fs.readFile(f,(e,b)=>{ if(e) return res.writeHead(404).end('not found');
    res.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'}).end(b) });
}).listen(port,()=>console.log('原型：http://localhost:'+port));
