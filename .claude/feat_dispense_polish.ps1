$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)
$DOT = [string][char]0x00B7   # middle dot, substituted at runtime (keeps this .ps1 ASCII)

# ---- 1a) POS: add `dispensed` state ----
$s1o = '[disc,setDisc]=(0,oe.useState)(0),[showNP'
$s1n = '[disc,setDisc]=(0,oe.useState)(0),[dispensed,setDispensed]=(0,oe.useState)(null),[showNP'

# ---- 1b) POS: wire Complete dispense onClick (clear basket + log audit + toast) ----
$s2o = 'expBad.length?To:At,grad:x.length||b.length||majDDI.length||expBad.length?g.gHot:g.gPrimary,style:{width:"100%",marginTop:14},children:'
$s2n = 'expBad.length?To:At,onClick:()=>{if(x.length||b.length||majDDI.length||expBad.length)return;let txid="TX-"+Math.floor(9e4+Math.random()*9999),now=new Date().toLocaleTimeString("en-GB");$1.unshift({t:now,who:u?u.name:"Walk-in",role:"Dispensing",act:"Dispense",obj:"Rx "+txid+" @DOT@ "+c.length+" item"+(c.length!==1?"s":"")+" @DOT@ "+xt(total)+(disc>0?" @DOT@ "+Math.round(disc*100)+"% off":""),dev:"POS",risk:"ok"}),setDispensed({id:txid,total:total,n:c.length}),a([]),setDisc(0),setTimeout(()=>setDispensed(null),4200)},grad:x.length||b.length||majDDI.length||expBad.length?g.gHot:g.gPrimary,style:{width:"100%",marginTop:14},children:'

# ---- 1c) POS: success toast at top of the page wrapper ----
$toast = 'dispensed&&(0,f.jsxs)("div",{className:"pop-in",style:{position:"fixed",right:20,bottom:20,zIndex:90,background:g.bg2,border:"1px solid "+g.green,borderRadius:12,padding:"12px 16px",boxShadow:"0 0 30px -8px "+g.green,display:"flex",alignItems:"center",gap:10},children:[(0,f.jsx)(At,{size:18,style:{color:g.green}}),(0,f.jsxs)("div",{children:[(0,f.jsxs)("div",{style:{fontSize:13,fontWeight:700,color:g.head},children:["Dispensed @DOT@ ",dispensed.id]}),(0,f.jsxs)("div",{style:{fontSize:11,color:g.dim},children:[dispensed.n," item"+(dispensed.n!==1?"s":"")," @DOT@ ",xt(dispensed.total)," @DOT@ logged to audit"]})]})]}),'
$s3o = 'return(0,f.jsxs)(lr,{children:[(0,f.jsx)(de,{icon:Ta,kicker:"DISPENSING"'
$s3n = 'return(0,f.jsxs)(lr,{children:[' + $toast + '(0,f.jsx)(de,{icon:Ta,kicker:"DISPENSING"'

# ---- 2) Patients & CRM: pull CRM section up to remove doubled page padding ----
$s4o = 'patients:(0,f.jsxs)(f.Fragment,{children:[(0,f.jsx)(Nae,{}),(0,f.jsx)(zae,{})]}),'
$s4n = 'patients:(0,f.jsxs)(f.Fragment,{children:[(0,f.jsx)(Nae,{}),(0,f.jsx)("div",{style:{marginTop:-46},children:(0,f.jsx)(zae,{})})]}),'

# ---- 3) AI call: proxy-ready endpoint/key/model overrides + current model id ----
$s5o = 'let r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1e3,system:e,messages:[{role:"user",content:t}]})});'
$s5n = 'let ep=(typeof window!=="undefined"&&window.THERAPION_AI_ENDPOINT)||"https://api.anthropic.com/v1/messages",hd={"Content-Type":"application/json"};if(typeof window!=="undefined"&&window.THERAPION_AI_KEY){hd["x-api-key"]=window.THERAPION_AI_KEY,hd["anthropic-version"]="2023-06-01",hd["anthropic-dangerous-direct-browser-access"]="true"}let r=await fetch(ep,{method:"POST",headers:hd,body:JSON.stringify({model:(typeof window!=="undefined"&&window.THERAPION_AI_MODEL)||"claude-sonnet-4-6",max_tokens:1e3,system:e,messages:[{role:"user",content:t}]})});'

# substitute placeholder
$s2n = $s2n.Replace('@DOT@', $DOT)
$s3n = $s3n.Replace('@DOT@', $DOT)

function ReplaceOne($name, $old, $new) {
  $c=0;$i=0; while(($i=$script:t.IndexOf($old,$i,[StringComparison]::Ordinal)) -ge 0){$c++;$i++}
  if ($c -ne 1) { throw "$name expected 1 occurrence, found $c" }
  $script:t = $script:t.Replace($old,$new)
  Write-Output "$name applied"
}

ReplaceOne 'dispensed state' $s1o $s1n
ReplaceOne 'dispense onClick' $s2o $s2n
ReplaceOne 'dispense toast'  $s3o $s3n
ReplaceOne 'patients tighten' $s4o $s4n
ReplaceOne 'AI proxy refactor' $s5o $s5n

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))

function Bal($name,$a,$b){ $s=$t.IndexOf($a);$e=$t.IndexOf($b,$s+5);$seg=$t.Substring($s,$e-$s);$o=0;$cl=0;$po=0;$pc=0;$bo=0;$bc=0;foreach($ch in $seg.ToCharArray()){switch($ch){'{'{$o++}'}'{$cl++}'('{$po++}')'{$pc++}'['{$bo++}']'{$bc++}}}; "$name curly $($o-$cl) paren $($po-$pc) square $($bo-$bc)" }
Bal 'Dae' 'function Dae(' '}var gN={'
Bal 'Cae' 'async function Cae(' 'function '
$bad=0; foreach($ch in $t.ToCharArray()){ if([int]$ch -eq 0x00E2){$bad++} }
"stray U+00E2: $bad"
Write-Output "feat_dispense_polish: done."
