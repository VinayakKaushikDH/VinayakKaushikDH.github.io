import http from 'node:http'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'

const files = new Map([['/', ['index.html','text/html']], ['/lab.js',['lab.js','text/javascript']], ['/style.css',['style.css','text/css']]])
files.set('/journey',['journey.html','text/html'])
files.set('/story',['../site/looper/index.html','text/html'])
export const server = http.createServer(async (req,res)=>{
  try {
    const file=files.get(req.url.split('?')[0])
    if(file && req.method==='GET'){
      const data=await readFile(file[0])
      res.writeHead(200,{'Content-Type':file[1]+'; charset=utf-8','Cache-Control':'no-store'})
      return res.end(data)
    }
    if(req.url==='/feedback' && req.method==='POST' &&
       req.headers.origin==='http://127.0.0.1:'+server.address().port &&
       req.headers['content-type']==='application/json'){
      let body=''
      req.setEncoding('utf8')
      for await(const chunk of req){
        body+=chunk
        if(body.length>24000000) throw Error()
      }
      const {image,...record}=JSON.parse(body)
      const id=new Date().toISOString().replaceAll(':','-')+'-'+randomUUID().slice(0,6)
      const path='captures/feedback/'+id
      await mkdir('captures/feedback',{recursive:true})
      await writeFile(path+'.png',Buffer.from(image.split(',')[1],'base64'))
      await writeFile(path+'.json',JSON.stringify(record,null,2))
      return res.end(id)
    }
    res.writeHead(404).end()
  }catch{res.writeHead(400).end()}
})
server.listen(Number(process.env.PORT??4173),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port))
