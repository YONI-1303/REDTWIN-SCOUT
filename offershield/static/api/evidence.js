const https=require("node:https");
const dns=require("node:dns").promises;
const net=require("node:net");
const MAX_BYTES=1500000,MAX_CHARS=45000,MAX_PAGES=5,MAX_REDIRECTS=3,RATE_WINDOW=60000,RATE_LIMIT=30;
const hits=new Map();
function isPublicIp(ip){
 const family=net.isIP(ip);
 if(family===4){
  const p=ip.split(".").map(Number);if(p.length!==4||p.some(n=>!Number.isInteger(n)||n<0||n>255))return false;
  const a=p[0],b=p[1],c=p[2];
  if(a===0||a===10||a===127||a>=224)return false;
  if(a===100&&b>=64&&b<=127)return false;
  if(a===169&&b===254)return false;
  if(a===172&&b>=16&&b<=31)return false;
  if(a===192&&(b===168||(b===0&&c===0)||(b===0&&c===2)||(b===88&&c===99)))return false;
  if(a===198&&(b===18||b===19||(b===51&&c===100)))return false;
  if(a===203&&b===0&&c===113)return false;
  return true;
 }
 if(family===6){
  const x=ip.toLowerCase();
  if(x==="::"||x==="::1"||x.startsWith("::ffff:"))return false;
  if(x.startsWith("fc")||x.startsWith("fd")||/^fe[89ab]/.test(x)||x.startsWith("ff"))return false;
  if(x.startsWith("2001:db8:")||x.startsWith("2001:10:"))return false;
  return true;
 }
 return false;
}
async function validateTarget(url){
 if(url.protocol!=="https:")throw new Error("Only public HTTPS pages can be fetched.");
 if(url.username||url.password)throw new Error("URLs containing embedded login details are not allowed.");
 if(url.port&&url.port!=="443")throw new Error("Only the standard HTTPS port is allowed.");
 if(url.hostname.length>253||net.isIP(url.hostname))throw new Error("Use a public website domain name, not an IP address.");
 const host=url.hostname.toLowerCase().replace(/\.$/,"");
 if(!host.includes(".")||/(^|\.)((localhost)|local|internal|test|invalid|example)$/.test(host))throw new Error("That hostname is not a public website domain.");
 let addresses;try{addresses=await dns.lookup(host,{all:true,verbatim:true});}catch(_){throw new Error("The website domain could not be resolved.");}
 if(!addresses.length||addresses.some(x=>!isPublicIp(x.address)))throw new Error("The website resolved to a restricted network address and was blocked.");
 return addresses[0];
}
function requestOnce(url,address){
 return new Promise((resolve,reject)=>{
  const req=https.request({
   protocol:"https:",hostname:url.hostname,port:443,method:"GET",path:(url.pathname||"/")+url.search,
   headers:{"User-Agent":"OfferShield-Evidence-Checker/2.0","Accept":"text/html,application/xhtml+xml,text/plain,application/json;q=0.8,*/*;q=0.4","Accept-Language":"en-US,en;q=0.8"},
   lookup:function(_host,opts,cb){if(opts&&opts.all)return cb(null,[address]);return cb(null,address.address,address.family);},servername:url.hostname
  },res=>{
   const code=res.statusCode||0;
   if([301,302,303,307,308].includes(code)){const location=res.headers.location;res.resume();return resolve({redirect:location||null});}
   if(code<200||code>=300){res.resume();return reject(new Error("The page returned HTTP "+code+". It may block automated requests or require sign-in."));}
   const type=String(res.headers["content-type"]||"").toLowerCase();
   if(!(type.includes("text/html")||type.includes("application/xhtml+xml")||type.includes("text/plain")||type.includes("application/json"))){res.resume();return reject(new Error("This page did not return readable HTML or text. PDFs, images and downloads are not supported yet."));}
   if(Number(res.headers["content-length"]||0)>MAX_BYTES){res.destroy();return reject(new Error("The page exceeds the 1.5 MB safety limit."));}
   const chunks=[];let bytes=0;
   res.on("data",chunk=>{bytes+=chunk.length;if(bytes>MAX_BYTES){res.destroy(new Error("The page exceeded the 1.5 MB safety limit."));return;}chunks.push(chunk);});
   res.on("end",()=>resolve({body:Buffer.concat(chunks).toString("utf8"),contentType:type}));
   res.on("error",reject);
  });
  req.setTimeout(8000,()=>req.destroy(new Error("The website took too long to respond.")));
  req.on("error",reject);req.end();
 });
}
async function fetchPage(raw,redirects){
 let target;try{target=new URL(raw);}catch(_){throw new Error("Enter a valid public HTTPS URL.");}
 const address=await validateTarget(target),result=await requestOnce(target,address);
 if(result.redirect){
  if(redirects>=MAX_REDIRECTS)throw new Error("The page redirected too many times.");
  let next;try{next=new URL(result.redirect,target);}catch(_){throw new Error("The page returned an invalid redirect.");}
  return fetchPage(next.href,redirects+1);
 }
 return {...result,finalUrl:target.href};
}
function decodeEntities(v){
 return v.replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,"<").replace(/&gt;/gi,">")
 .replace(/&#(\d+);/g,(_,n)=>{try{return String.fromCodePoint(Number(n));}catch(_){return " ";}})
 .replace(/&#x([0-9a-f]+);/gi,(_,n)=>{try{return String.fromCodePoint(parseInt(n,16));}catch(_){return " ";}});
}
function toPageText(html){
 return decodeEntities(String(html).replace(/<!--[\s\S]*?-->/g," ")
 .replace(/<(script|style|noscript|svg|iframe|canvas|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi," ")
 .replace(/<(nav|footer)\b[^>]*>[\s\S]*?<\/\1\s*>/gi," ")
 .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section|\/article)\b[^>]*>/gi,"\n")
 .replace(/<[^>]+>/g," ")).replace(/[ \t\f\v]+/g," ").replace(/\n[ \t]+/g,"\n").replace(/\n{3,}/g,"\n\n").trim().slice(0,MAX_CHARS);
}
function clientKey(req){const real=String(req.headers["x-real-ip"]||"").trim();const forwarded=String(req.headers["x-forwarded-for"]||"").split(",")[0].trim();return real||forwarded||"unknown";}
module.exports=async function handler(req,res){
 res.setHeader("Cache-Control","no-store, max-age=0");res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Referrer-Policy","no-referrer");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({success:false,error:"Use POST to fetch public source pages."});}
 let body=req.body;if(typeof body==="string"){try{body=JSON.parse(body);}catch(_){body=null;}}
 let urls=body&&Array.isArray(body.urls)?body.urls:(body&&typeof body.url==="string"?[body.url]:[]);
 urls=Array.from(new Set(urls.filter(u=>typeof u==="string").map(u=>u.trim()).filter(Boolean)));
 if(!urls.length||urls.length>MAX_PAGES||urls.some(u=>u.length>2048))return res.status(400).json({success:false,error:"Provide between one and five public HTTPS page URLs, each under 2,048 characters."});
 const key=clientKey(req),now=Date.now(),recent=(hits.get(key)||[]).filter(t=>now-t<RATE_WINDOW);
 if(recent.length>=RATE_LIMIT){
  const retryAfterSeconds=Math.max(1,Math.ceil((recent[0]+RATE_WINDOW-now)/1000));
  res.setHeader("Retry-After",String(retryAfterSeconds));
  return res.status(429).json({success:false,error:"You've reached the temporary source-check limit.",retryAfterSeconds,limit:RATE_LIMIT,windowSeconds:60});
 }
 recent.push(now);hits.set(key,recent);
 if(hits.size>3000)for(const [k,v] of hits)if(!v.length||now-v[v.length-1]>RATE_WINDOW)hits.delete(k);
 const results=await Promise.all(urls.map(async raw=>{
  try{
   const page=await fetchPage(new URL(raw).href,0),titleMatch=page.body.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
   const title=titleMatch?decodeEntities(titleMatch[1].replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim()).slice(0,180):"";
   const text=toPageText(page.body);if(text.length<60)throw new Error("Too little readable text was returned. The page may be JavaScript-only or protected.");
   const host=new URL(page.finalUrl);
   return {source:{title,url:page.finalUrl,hostname:host.hostname,contentType:page.contentType,fetchedAt:new Date().toISOString(),characters:text.length,text}};
  }catch(error){return {error:{url:raw,error:error&&error.message?error.message:"The page could not be fetched."}};}
 }));
 const sources=results.filter(x=>x.source).map(x=>x.source),errors=results.filter(x=>x.error).map(x=>x.error);
 if(!sources.length)return res.status(502).json({success:false,error:"None of the supplied pages could be read.",errors});
 const totalCharacters=sources.reduce((n,s)=>n+s.characters,0);
 return res.status(200).json({success:true,sources,errors,totalCharacters});
};
