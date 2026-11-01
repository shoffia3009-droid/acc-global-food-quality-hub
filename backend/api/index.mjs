import handler from '../server.mjs';

// Preserve the original route across Vercel's catch-all function rewrite.
// Authentication and record permissions remain in the handler.
export default async function api(req,res){
  const url=new URL(req.url,'http://localhost');
  const path=url.searchParams.get('__acsa_path') ?? (typeof req.query?.__acsa_path==='string' ? req.query.__acsa_path : null);
  console.info('ACSA route diagnostic',JSON.stringify({pathname:url.pathname,queryKeys:[...url.searchParams.keys()],adapterQueryKeys:Object.keys(req.query||{}),route:path,invokePath:req.headers['x-invoke-path'],matchedPath:req.headers['x-matched-path']}));
  for(const [key,value] of Object.entries(req.query||{})){if(key!=='__acsa_path'&&typeof value==='string'&&!url.searchParams.has(key))url.searchParams.set(key,value);}
  if(path!==null){
    if(!/^\/[a-zA-Z0-9/_-]*$/.test(path)){
      res.writeHead(400,{'content-type':'application/json','cache-control':'no-store'});
      return res.end(JSON.stringify({error:'Invalid API path'}));
    }
    url.searchParams.delete('__acsa_path');
    req.url=path+(url.searchParams.size?'?'+url.searchParams.toString():'');
  }
  return handler(req,res);
}
