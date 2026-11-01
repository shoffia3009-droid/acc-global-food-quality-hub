import handler from '../server.mjs';

// Preserve the original route across Vercel's catch-all function rewrite.
// Authentication and record permissions remain in the handler.
export default async function api(req,res){
  const url=new URL(req.url,'http://localhost');
  const path=url.searchParams.get('__acsa_path');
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
