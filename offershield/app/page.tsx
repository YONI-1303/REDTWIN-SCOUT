"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownToLine, ArrowRight, BadgeCheck, Bell, BriefcaseBusiness, Building2,
  Check, CheckCircle2, ChevronDown, ChevronRight, CircleAlert, ClipboardCheck, Copy,
  Download, ExternalLink, FileText, Fingerprint, GraduationCap, HandCoins, History,
  Info, Link2, LockKeyhole, Mail, Menu, MessageSquareText, Radar, ScanSearch, Search,
  Shield, ShieldAlert, ShieldCheck, Sparkles, Upload, WalletCards, X, Zap
} from "lucide-react";

type Category = "Auto detect" | "Jobs & internships" | "Scholarships & education" | "Hackathons & competitions" | "Grants & funding" | "Events & communities" | "Courses & certificates" | "Deals & marketplaces" | "Housing & services" | "Account & security alerts" | "Other";
type Scan = { id:number; title:string; category:string; score:number; band:string; host:string; date:string; text:string; reasons:string[]; positives:string[]; url:string; checks:string[]; modelScore:number; };
type FeatureKey = "fee"|"urgency"|"guaranteed"|"sensitive"|"private_chat"|"free_email"|"shortener"|"unrealistic_reward"|"vague_agent"|"no_official"|"credential"|"professional_detail"|"eligibility"|"official_org"|"no_fee"|"crypto_giftcard"|"secrecy"|"high_salary"|"interview"|"clear_terms";
const FEATURE_KEYS:FeatureKey[]=["fee","urgency","guaranteed","sensitive","private_chat","free_email","shortener","unrealistic_reward","vague_agent","no_official","credential","professional_detail","eligibility","official_org","no_fee","crypto_giftcard","secrecy","high_salary","interview","clear_terms"];
const MODEL_WEIGHTS=[0.9605,2.7653,1.8667,1.901,0.9019,0,0.0068,2.0288,-0.0348,3.16,1.3994,-0.626,-1.1945,-0.7285,-0.1177,2.2704,2.0304,1.2671,0.2339,-1.2733];
const MODEL_BIAS=-1.4722;
const CATEGORIES:Category[]=["Auto detect","Jobs & internships","Scholarships & education","Hackathons & competitions","Grants & funding","Events & communities","Courses & certificates","Deals & marketplaces","Housing & services","Account & security alerts","Other"];
const PATTERNS:Record<FeatureKey,RegExp[]> = {
 fee:[/\bpay\b.{0,28}\b(fee|deposit|charge|processing|registration|transfer)\b/i,/\b(application|registration|processing|placement)\s+fee\b/i,/\bdeposit\s+(now|today|to secure|to activate)\b/i,/የምዝገባ ክፍያ|ይክፈሉ/i],
 urgency:[/\b(urgent|immediately|today|within\s+\d+\s+hours?|right now|last chance|final notice|limited time|only\s+\d+\s+seats?)\b/i,/አሁኑኑ/i],
 guaranteed:[/\b(guaranteed|guarantee|pre-approved|selected without|automatic approval|no interview needed)\b/i],
 sensitive:[/\b(passport|bank details|banking details|identity document|national id|card number|account number)\b/i],
 private_chat:[/\b(whatsapp|telegram|signal app|private chat|message us privately|move to whatsapp)\b/i],
 free_email:[/@(?:gmail|yahoo|outlook|hotmail)\.(?:com|co\.[a-z]{2})\b/i],
 shortener:[/\b(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|is\.gd)\b/i],
 unrealistic_reward:[/\$\s?\d{4,}|\b(free laptop|earn thousands|no experience.{0,25}(salary|income)|double your money)\b/i],
 vague_agent:[/\b(agent|representative|recruitment team)\b.{0,35}\b(private|chat|telegram|whatsapp)\b/i],
 no_official:[/\b(no official website|refuses to share|do not contact the official|no eligibility|cannot disclose the organizer)\b/i],
 credential:[/\b(password|one.time password|otp|verification code|banking login|recovery code)\b/i],
 professional_detail:[/\b(job description|curriculum|agenda|syllabus|selection panel|privacy policy|terms and conditions|refund policy)\b/i],
 eligibility:[/\b(eligible|eligibility|aged\s+\d+|current students|requirements include|applicants must)\b/i],
 official_org:[/\b(university|government department|official website|official domain|organizer website|registered company)\b/i],
 no_fee:[/\b(no application fee|no fee is required|free to apply|no payment is needed)\b/i],
 crypto_giftcard:[/\b(cryptocurrency|crypto|gift cards?|bitcoin|USDT)\b/i],
 secrecy:[/\b(keep this confidential|keep this secret|do not tell anyone|don't tell anyone|secret opportunity)\b/i],
 high_salary:[/\bhuge salary\b|\$\s?\d{4,}\s*(per month|\/month|monthly)/i],
 interview:[/\binterviews?\b/i],
 clear_terms:[/\b(terms|refund|return policy|privacy policy|published rules|eligibility guide)\b/i]
};
const RISK_COPY:Record<FeatureKey,string> = {
 fee:"The message appears to ask for an upfront fee or deposit.", urgency:"It uses time pressure that could push someone to act before checking.", guaranteed:"It promises a guaranteed result or selection.", sensitive:"It asks for identity or financial information before trust is established.", private_chat:"It pushes the conversation to a private messaging app.", free_email:"A personal email provider appears in the contact details.", shortener:"A shortened link hides the final destination.", unrealistic_reward:"The reward or income claim may be unusually attractive.", vague_agent:"The contact is described vaguely rather than clearly identified.", no_official:"The message discourages or avoids independent verification.", credential:"It asks for a password, one-time code or recovery credential.", professional_detail:"It includes some useful programme or service details.", eligibility:"It states eligibility or applicant requirements.", official_org:"It names an institution or organizer, which still needs verification.", no_fee:"It clearly says no application fee is required.", crypto_giftcard:"It asks for cryptocurrency or gift cards, which are difficult to reverse.", secrecy:"It asks the recipient to keep the offer secret.", high_salary:"It advertises unusually high income.", interview:"It describes an interview or selection step.", clear_terms:"It references terms, policies, rules or refund information."
};
const RISK_SET:FeatureKey[]=["fee","urgency","guaranteed","sensitive","private_chat","free_email","shortener","unrealistic_reward","vague_agent","no_official","credential","crypto_giftcard","secrecy","high_salary"];
const POSITIVE_SET:FeatureKey[]=["professional_detail","eligibility","official_org","no_fee","interview","clear_terms"];
const RISK_WEIGHTS:Record<FeatureKey,number>={fee:13,urgency:9,guaranteed:9,sensitive:13,private_chat:6,free_email:3,shortener:6,unrealistic_reward:8,vague_agent:3,no_official:9,credential:18,professional_detail:0,eligibility:0,official_org:0,no_fee:0,crypto_giftcard:16,secrecy:10,high_salary:6,interview:0,clear_terms:0};
const POSITIVE_WEIGHTS:Record<FeatureKey,number>={fee:0,urgency:0,guaranteed:0,sensitive:0,private_chat:0,free_email:0,shortener:0,unrealistic_reward:0,vague_agent:0,no_official:0,credential:0,professional_detail:2,eligibility:3,official_org:2,no_fee:6,crypto_giftcard:0,secrecy:0,high_salary:0,interview:2,clear_terms:3};
const SAMPLES=[
 {name:"Remote job message",category:"Jobs & internships" as Category,text:"Congratulations! You have been selected for a remote job with a $7,500 monthly salary and no experience needed. Your position is guaranteed. Pay a $35 registration fee today and send your passport details. Contact our recruiter on Telegram."},
 {name:"Student hackathon invitation",category:"Hackathons & competitions" as Category,text:"Applications are open for a free student hackathon. Teams of 1–4 students can submit a project by the published deadline. Eligibility, judging criteria, prizes and organizer contacts are listed on the event website. No payment is needed to apply."},
 {name:"Course certificate offer",category:"Courses & certificates" as Category,text:"Your certificate is ready. Click bit.ly/claim-now and enter your account password and one-time verification code immediately to unlock it."},
 {name:"Apartment rental message",category:"Housing & services" as Category,text:"The apartment is yours without a viewing. Send a refundable deposit today to reserve it. I am travelling, so transfer the money through a gift card and keep the arrangement private."},
 {name:"Scholarship announcement",category:"Scholarships & education" as Category,text:"The university scholarship programme is accepting applications. Applicants must meet the published age and academic requirements. Awards are reviewed by a committee. The official website lists the application timeline, selection rules and contact details. No application fee."}
];
const URL_SHORTENERS=["bit.ly","tinyurl.com","t.co","cutt.ly","rb.gy","is.gd","ow.ly"];
const FREE_EMAILS=["gmail.com","yahoo.com","outlook.com","hotmail.com","proton.me"];
const RISKY_TLDS=[".click",".top",".zip",".mov",".work"];
const clamp=(n:number,min=0,max=100)=>Math.min(max,Math.max(min,n));
const sigmoid=(n:number)=>1/(1+Math.exp(-n));
function findUrls(text:string){return text.match(/https?:\/\/[^\s<>()"'\]]+/gi)||[];}
function inferCategory(text:string):Category{
 const t=text.toLowerCase();
 if(/scholarship|university admission|tuition|fellowship|student award/.test(t))return "Scholarships & education";
 if(/job|recruit|salary|employment|career|vacancy|hiring/.test(t))return "Jobs & internships";
 if(/hackathon|competition|contest|challenge|prize/.test(t))return "Hackathons & competitions";
 if(/grant|funding|fellowship|stipend|award/.test(t))return "Grants & funding";
 if(/course|certificate|training|workshop|class/.test(t))return "Courses & certificates";
 if(/event|conference|meetup|summit|webinar/.test(t))return "Events & communities";
 if(/rent|apartment|house|deposit|landlord/.test(t))return "Housing & services";
 if(/sale|discount|deal|marketplace|delivery|order/.test(t))return "Deals & marketplaces";
 if(/password|account|verification code|otp|locked account/.test(t))return "Account & security alerts";
 return "Other";
}
function inspectUrl(raw:string){
 const result={host:"",display:"No URL detected",signals:[] as string[],extra:0,href:""};
 const match=findUrls(raw)[0] || (/(https?:\/\/|www\.)/i.test(raw.trim())?raw.trim().split(/\s/)[0]:"");
 if(!match)return result;
 let href=match.replace(/[),.;!?]+$/,"");
 if(href.startsWith("www."))href="https://"+href;
 try{
  const u=new URL(href);
  if(u.protocol!=="http:"&&u.protocol!=="https:")return result;
  const host=u.hostname.toLowerCase().replace(/^www\./,"");
  result.host=host;result.href=u.href;result.display=host;
  if(u.protocol==="http:"){result.signals.push("This link does not use HTTPS.");result.extra+=5;}
  if(host.startsWith("xn--")||host.includes(".xn--")){result.signals.push("The domain uses internationalized/punycode characters; inspect it carefully.");result.extra+=16;}
  if(URL_SHORTENERS.some(x=>host===x||host.endsWith("."+x))){result.signals.push("A URL shortener hides the final destination.");result.extra+=18;}
  if(FREE_EMAILS.includes(host)){result.signals.push("The link points to a personal email provider, not an organization website.");result.extra+=9;}
  if(RISKY_TLDS.some(x=>host.endsWith(x))){result.signals.push("This domain ending is less commonly used by established organizations; verify it independently.");result.extra+=6;}
  if(/^\d{1,3}(\.\d{1,3}){3}$/.test(host)){result.signals.push("The link uses a raw IP address instead of a recognizable domain.");result.extra+=19;}
  if(u.username||u.password){result.signals.push("The URL contains embedded login information.");result.extra+=20;}
  const brandMatches=[{name:"google",domains:["google.com","google.org"]},{name:"microsoft",domains:["microsoft.com","live.com"]},{name:"apple",domains:["apple.com"]},{name:"amazon",domains:["amazon.com","amazon.co.uk"]},{name:"unicef",domains:["unicef.org"]},{name:"united nations",domains:["un.org"]}];
  const t=raw.toLowerCase();
  for(const b of brandMatches){if(t.includes(b.name)&&!b.domains.some(d=>host===d||host.endsWith("."+d))){result.signals.push("The message mentions "+b.name+" but the supplied domain is not one of its common official domains.");result.extra+=14;break;}}
 }catch{}
 return result;
}
function analyse(raw:string,chosen:Category):Scan{
 const text=raw.trim();
 const url=inspectUrl(text);
 const matched:FeatureKey[]=[];
 const features={} as Record<FeatureKey,number>;
 for(const k of FEATURE_KEYS){
  let yes=PATTERNS[k].some(p=>p.test(text));
  if(k==="high_salary"&&/no experience/.test(text.toLowerCase())&&/salary|income|earn/.test(text.toLowerCase()))yes=true;
  features[k]=yes?1:0;
  if(yes)matched.push(k);
 }
 const modelLinear=MODEL_BIAS+MODEL_WEIGHTS.reduce((sum,w,i)=>sum+w*features[FEATURE_KEYS[i]],0);
 const modelScore=Math.round(sigmoid(modelLinear)*100);
 const ruleRisk=matched.filter(k=>RISK_SET.includes(k)).reduce((s,k)=>s+RISK_WEIGHTS[k],0);
 const hardCritical=features.credential?15:0;
 const positiveOffset=matched.filter(k=>POSITIVE_SET.includes(k)).reduce((s,k)=>s+POSITIVE_WEIGHTS[k],0);
 const score=clamp(Math.round(modelScore*.62+clamp(ruleRisk+url.extra+hardCritical,0,100)*.38-positiveOffset));
 const band=score>=75?"Critical red flags":score>=50?"High-risk signals":score>=25?"Check before acting":"Few warning signs found";
 const level=score>=75?"critical":score>=50?"high":score>=25?"review":"low";
 const riskReasons=matched.filter(k=>RISK_SET.includes(k)).map(k=>RISK_COPY[k]);
 const positives=matched.filter(k=>POSITIVE_SET.includes(k)).map(k=>RISK_COPY[k]);
 const reasons=[...riskReasons,...url.signals];
 if(!reasons.length)reasons.push("The text did not match many of the warning patterns in the current experimental model.");
 const category=chosen==="Auto detect"?inferCategory(text):chosen;
 const host=url.host||"No domain supplied";
 const title=(text.split(/[.!?\n]/)[0]||"Untitled submission").slice(0,72);
 const checks=[
  "Find the organization’s official website independently; do not rely only on the link in the message.",
  "Compare the sender’s domain and contact details with the official website.",
  "Check the opportunity’s rules, eligibility, fees, deadlines and selection process.",
  "Do not send passwords, one-time codes, bank logins or payment until independently verified."
 ];
 return {id:Date.now(),title,category,score,band,host,date:new Date().toISOString(),text,reasons,positives,url:url.href,checks,modelScore};
}
function downloadReport(scan:Scan){
 const body=["OFFERSHIELD INVESTIGATION NOTE","",scan.title,"Category: "+scan.category,"Signal index: "+scan.score+"/100","Assessment: "+scan.band,"Domain: "+scan.host,"","Risk indicators:",...scan.reasons.map(x=>"- "+x),"","Context indicators:",...(scan.positives.length?scan.positives.map(x=>"- "+x):["- None detected"]),"","Recommended checks:",...scan.checks.map((x,i)=>(i+1)+". "+x),"","IMPORTANT: This is an experimental signal analysis, not a guarantee, certification, legal opinion or definitive scam determination. A low score does not prove an offer is safe.","","Privacy: The text is analyzed in your browser and is not uploaded by this demo."].join("\n");
 const a=document.createElement("a");const url=URL.createObjectURL(new Blob([body],{type:"text/plain"}));a.href=url;a.download="OfferShield-report.txt";a.click();URL.revokeObjectURL(url);
}
function Pill({children,tone="muted"}:{children:React.ReactNode;tone?:string}){return <span className={"pill "+tone}>{children}</span>}
function IconTile({children,tone="mint"}:{children:React.ReactNode;tone?:string}){return <span className={"icon-tile "+tone}>{children}</span>}
function ScoreRing({score,level}:{score:number;level:string}){return <div className={"score-ring "+level} style={{"--score":score+"%"} as React.CSSProperties}><div className="score-inner"><strong>{score}</strong><span> / 100</span></div></div>}
export default function Home(){
 const [input,setInput]=useState("");
 const [category,setCategory]=useState<Category>("Auto detect");
 const [mode,setMode]=useState<"message"|"link">("message");
 const [scan,setScan]=useState<Scan|null>(null);
 const [history,setHistory]=useState<Scan[]>([]);
 const [fileName,setFileName]=useState("");
 const [mobileMenu,setMobileMenu]=useState(false);
 const [copied,setCopied]=useState(false);
 useEffect(()=>{try{const h=JSON.parse(localStorage.getItem("offershield-history")||"[]");if(Array.isArray(h))setHistory(h.slice(0,8));}catch{}},[]);
 const samples=useMemo(()=>SAMPLES,[ ]);
 function runScan(value=input,cat=category){
  if(!value.trim())return;
  const prepared=mode==="link"&&!/https?:\\/\\//i.test(value)&&/^[a-z0-9.-]+\\.[a-z]{2,}(?:\\/[^\\s]*)?$/i.test(value.trim())?"https://"+value.trim():value;
  const next=analyse(prepared,cat);setScan(next);setHistory(prev=>{const updated=[next,...prev.filter(x=>x.id!==next.id)].slice(0,8);try{localStorage.setItem("offershield-history",JSON.stringify(updated));}catch{}return updated;});
 }
 async function onFile(file?:File){
  if(!file)return;
  if(file.size>500000){setFileName("");setInput("File is too large. Choose a text file under 500 KB.");return;}
  const allowed=/\.(txt|md|csv|eml|html)$/i.test(file.name)||file.type.startsWith("text/");
  if(!allowed){setFileName("");setInput("This prototype reads text files only (.txt, .md, .csv, .eml, .html). Copy text from a PDF or screenshot and paste it here.");return;}
  const text=await file.text();setInput(text);setFileName(file.name);setMode("message");setScan(null);
 }
 function chooseSample(s:typeof SAMPLES[number]){setInput(s.text);setCategory(s.category);setMode("message");setScan(null);setFileName("");}
 function openHistory(s:Scan){setScan(s);setInput(s.text);setCategory(s.category as Category);setMode("message");}
 async function copySummary(){if(!scan)return;const txt="OfferShield: "+scan.band+" ("+scan.score+"/100)\n"+scan.reasons.join("\n");try{await navigator.clipboard.writeText(txt);setCopied(true);setTimeout(()=>setCopied(false),1400);}catch{}}
 const level=scan?(scan.score>=75?"critical":scan.score>=50?"high":scan.score>=25?"review":"low"):"low";
 return <main className="shell">
  <aside className={"sidebar "+(mobileMenu?"open":"")}>
   <div className="brand"><div className="brand-logo"><ShieldCheck size={22}/></div><div><strong>OfferShield</strong><span>TRUST, WITH EVIDENCE</span></div><button className="close-menu" onClick={()=>setMobileMenu(false)}><X size={18}/></button></div>
   <div className="workspace-tag"><span className="pulse"/> PERSONAL SECURITY WORKSPACE</div>
   <div className="nav-label">WORKSPACE</div>
   <button className="nav-item active" onClick={()=>{setScan(null);setMobileMenu(false)}}><Radar size={17}/> <span>New investigation</span><ChevronRight size={15}/></button>
   <button className="nav-item" onClick={()=>{document.getElementById("history")?.scrollIntoView({behavior:"smooth"});setMobileMenu(false)}}><History size={17}/><span>Recent checks</span></button>
   <button className="nav-item" onClick={()=>{document.getElementById("how")?.scrollIntoView({behavior:"smooth"});setMobileMenu(false)}}><ClipboardCheck size={17}/><span>Safety checklist</span></button>
   <div className="sidebar-bottom"><div className="sidebar-orb"><div className="orb-core"/><div className="orb-ring one"/><div className="orb-ring two"/></div><div className="sidebar-note-title">Trust is earned.</div><p>Check the details before you share information, send money or commit.</p><div className="side-version">EXPERIMENTAL SECURITY TOOL · v1.0</div></div>
  </aside>
  {mobileMenu&&<button className="scrim" onClick={()=>setMobileMenu(false)} aria-label="Close menu"/>}
  <section className="main-area">
   <header className="topbar"><button className="mobile-menu" onClick={()=>setMobileMenu(true)}><Menu size={19}/></button><div className="breadcrumb">OFFER INTELLIGENCE <ChevronRight size={13}/><span>INVESTIGATE</span></div><div className="top-right"><span className="status-pip"/> LOCAL ANALYSIS <span className="top-sep"/> <span>NO ACCOUNT REQUIRED</span></div></header>
   <div className="content">
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><Sparkles size={13}/> AI-ASSISTED TRUST & SAFETY</div><h1>Before you say <em>yes.</em><br/>Know what you're saying yes to.</h1><p>Check opportunities, jobs, internships, scholarships, competitions, courses, grants, events, deals, messages and suspicious links. Get clear warning signs—not a blind yes or no.</p><div className="hero-pills"><span><ShieldCheck size={14}/> Explainable signals</span><span><Fingerprint size={14}/> Privacy-first</span><span><Zap size={14}/> Fast checks</span></div></div><div className="hero-art"><div className="hero-orbit orbit-a"/><div className="hero-orbit orbit-b"/><div className="hero-shield"><ShieldCheck size={64} strokeWidth={1.15}/></div><div className="orbit-dot dot-a"/><div className="orbit-dot dot-b"/><div className="art-caption">VERIFY / BEFORE / TRUST</div></div><div className="hero-number">01 <span>/ 03</span></div></section>
    <div className="privacy-banner"><div className="privacy-icon"><LockKeyhole size={17}/></div><div><strong>Your text stays on this device.</strong><p>This demo analyzes pasted content in your browser. It does not upload your message or store documents on a server.</p></div><Pill tone="mint">LOCAL-FIRST</Pill></div>
    <div className="section-heading"><div><div className="eyebrow">01 / START HERE</div><h2>What would you like to check?</h2><p>Paste a message, inspect a link, or load a text file. You choose what to analyze.</p></div><Pill>11 CATEGORIES</Pill></div>
    <div className="category-strip">{CATEGORIES.filter(x=>x!=="Auto detect").map((c,i)=><button key={c} onClick={()=>setCategory(c)} className={"category-chip "+(category===c?"chosen":"")}><span className="cat-dot">{["01","02","03","04","05","06","07","08","09","10"][i]}</span>{c}</button>)}</div>
    <div className="workspace-grid"><section className="panel scan-panel">
      <div className="panel-top"><div><div className="panel-kicker">INVESTIGATION INPUT</div><h3>Analyze an offer or message</h3></div><Pill tone="mint"><span className="tiny-pulse"/> READY</Pill></div>
      <div className="input-tabs"><button className={mode==="message"?"selected":""} onClick={()=>setMode("message")}><MessageSquareText size={15}/> Message / document</button><button className={mode==="link"?"selected":""} onClick={()=>setMode("link")}><Link2 size={15}/> Link inspection</button></div>
      <label className="field-label">CATEGORY <span>Choose one or let OfferShield detect it</span></label>
      <div className="select-wrap"><select value={category} onChange={e=>setCategory(e.target.value as Category)}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select><ChevronDown size={15}/></div>
      <label className="field-label">{mode==="link"?"PASTE THE LINK":"PASTE THE MESSAGE OR OFFER"} <span>{mode==="link"?"The destination domain will be inspected locally.":"Include the sender, claims, contact details and any links."}</span></label>
      <textarea value={input} onChange={e=>{setInput(e.target.value);setFileName("");setScan(null)}} placeholder={mode==="link"?"https://example.com/opportunity or paste a message containing a link...":"Paste the job post, scholarship announcement, internship DM, event invitation, deal, account alert or anything you want to check..."} maxLength={12000}/>
      <div className="input-footer"><span>{input.length.toLocaleString()} / 12,000 characters {fileName?" · "+fileName:""}</span><label className="upload-link"><Upload size={14}/> Add text file<input type="file" accept=".txt,.md,.csv,.eml,.html,text/*" onChange={e=>onFile(e.target.files?.[0])}/></label></div>
      <div className="scan-actions"><button className="scan-btn" disabled={!input.trim()||input.length>12000} onClick={()=>runScan()}><ScanSearch size={17}/> Analyze with OfferShield <ArrowRight size={16}/></button><button className="clear-btn" onClick={()=>{setInput("");setScan(null);setFileName("");}}>Clear</button></div>
      <div className="demo-area"><span className="demo-label">TRY A SAMPLE</span>{samples.map(s=><button key={s.name} onClick={()=>chooseSample(s)}>{s.name}<ArrowRight size={12}/></button>)}</div>
    </section>
    <section className="panel result-panel">
      {!scan?<div className="empty-state"><div className="empty-graphic"><div className="empty-ring"/><div className="empty-icon"><Shield size={32}/></div><span className="spark s1"/><span className="spark s2"/></div><div className="panel-kicker">YOUR ANALYSIS APPEARS HERE</div><h3>Clarity before commitment.</h3><p>Run a scan to see the signal score, matched warning signs, positive context and the checks worth doing next.</p><div className="empty-steps"><div><span>01</span> Submit a message or link</div><div><span>02</span> Review matched signals</div><div><span>03</span> Verify independently</div></div></div>:<div className="analysis-result">
       <div className="result-top"><div><div className="panel-kicker">INVESTIGATION COMPLETE</div><h3>Signal assessment</h3></div><button className="icon-btn" onClick={copySummary} title="Copy summary">{copied?<Check size={16}/>:<Copy size={16}/>}</button></div>
       <div className="score-row"><ScoreRing score={scan.score} level={level}/><div className="score-info"><Pill tone={level==="critical"?"red":level==="high"?"orange":level==="review"?"gold":"mint"}>{scan.band.toUpperCase()}</Pill><h4>{scan.title}</h4><p>{scan.category} <span>·</span> {scan.host}</p><div className="score-scale"><span>LOW SIGNAL</span><span>HIGH SIGNAL</span></div></div></div>
       <div className="disclaimer-mini"><Info size={14}/> This is a warning-signal index, not a probability that something is a scam. A low score does not prove an offer is safe.</div>
       <div className="result-section"><div className="section-mini-title"><span>DETECTED WARNING SIGNS</span><Pill>{scan.reasons.length} MATCHES</Pill></div>{scan.reasons.map((r,i)=><div className="signal-row risk" key={i}><span className="signal-icon"><CircleAlert size={14}/></span><span>{r}</span></div>)}</div>
       {scan.positives.length>0&&<div className="result-section"><div className="section-mini-title"><span>CONTEXTUAL DETAILS FOUND</span><Pill tone="mint">{scan.positives.length} SIGNALS</Pill></div>{scan.positives.map((r,i)=><div className="signal-row positive" key={i}><span className="signal-icon"><CheckCircle2 size={14}/></span><span>{r}</span></div>)}</div>}
       {scan.url&&<div className="domain-card"><div className="domain-title"><span><Link2 size={14}/> LINK / DOMAIN INSPECTION</span><Pill tone="muted">LOCAL CHECK</Pill></div><div className="domain-host">{scan.host}</div><a href={scan.url} target="_blank" rel="noreferrer">Open link separately <ExternalLink size={12}/></a><p>OfferShield has inspected the URL structure only. It has not certified the website, organization, ownership or page contents.</p></div>}
       <div className="next-checks"><div className="section-mini-title"><span>BEFORE YOU ACT</span><Pill tone="mint">NEXT STEPS</Pill></div>{scan.checks.map((c,i)=><div className="check-row" key={i}><span>{i+1}</span>{c}</div>)}</div>
       <div className="result-actions"><button className="export-btn" onClick={()=>downloadReport(scan)}><Download size={14}/> Export report</button><button className="new-btn" onClick={()=>{setScan(null);window.scrollTo({top:0,behavior:"smooth"})}}>New check <ArrowRight size={14}/></button></div>
      </div>}
    </section></div>
    <section className="sample-section" id="history"><div className="section-heading"><div><div className="eyebrow">02 / YOUR WORKSPACE</div><h2>Recent investigations</h2><p>Only saved in this browser. Clear your browser storage to remove them.</p></div><Pill>{history.length} SAVED</Pill></div>{history.length===0?<div className="history-empty"><History size={17}/> Your recent checks will appear here after your first scan.</div>:<div className="history-list">{history.map(h=><button className="history-card" key={h.id} onClick={()=>openHistory(h)}><span className={"history-status "+(h.score>=50?"flagged":"normal")}>{h.score>=50?<ShieldAlert size={16}/>:<ShieldCheck size={16}/>}</span><span className="history-main"><strong>{h.title}</strong><small>{h.category} · {h.host}</small></span><span className="history-score">{h.score}/100</span><ChevronRight size={15}/></button>)}</div>}</section>
    <section className="how-section" id="how"><div className="section-heading"><div><div className="eyebrow">03 / HOW TO USE IT</div><h2>Signals are clues, not verdicts.</h2><p>OfferShield helps you decide what to verify next. It never replaces your own checks.</p></div></div><div className="how-grid"><article className="how-card"><IconTile><Activity size={18}/></IconTile><strong>Language pattern model</strong><p>A small logistic-regression classifier scores patterns such as pressure, guaranteed outcomes, unusual payment requests and credential collection.</p></article><article className="how-card"><IconTile tone="blue"><Link2 size={18}/></IconTile><strong>URL structure checks</strong><p>Inspects link structure, shorteners, punycode, insecure HTTP and a few common impersonation patterns. It does not fetch or certify pages.</p></article><article className="how-card"><IconTile tone="gold"><ClipboardCheck size={18}/></IconTile><strong>Explainable rule layer</strong><p>Rules highlight high-impact signals and balance them with context such as eligibility, published terms and no-fee statements.</p></article></div></section>
    <section className="trust-footer"><div className="trust-mark"><ShieldCheck size={18}/></div><div><strong>OfferShield is an early research prototype.</strong><p>The model uses synthetic training examples and has not been validated on a representative real-world dataset. Never treat a low score as a safety guarantee. No organization is marked as verified by this demo.</p></div></section>
    <footer className="footer"><span>OFFERSHIELD <i>·</i> CHECK BEFORE YOU TRUST</span><span>AI + CYBERSECURITY RESEARCH PROTOTYPE <i>·</i> v1.0</span></footer>
   </div>
  </section>
 </main>;
}
