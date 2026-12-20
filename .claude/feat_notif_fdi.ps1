$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

# Special glyphs are written as ASCII placeholder tokens here, then substituted with the
# real Unicode char (built from char code) right before insertion. Keeps this .ps1 pure
# ASCII so PowerShell 5.1 (ANSI read) cannot corrupt anything.
$DOT = [string][char]0x00B7   # middle dot
$ND  = [string][char]0x2013   # en dash
$ARR = [string][char]0x2194   # left-right arrow

# ---- 1) Tae signature: add setRoute prop + notification state ----
$sigOld = 'function Tae({route:e,role:t,onMenu:r,theme:a,setTheme:n}){let o=Oae[e]||{title:"Therapion",kicker:""},i=["generator","exam","encyclopedia","mycases"].includes(e)?0:Ku.filter(l=>l.pregnant).length;'
$sigNew = 'function Tae({route:e,role:t,onMenu:r,theme:a,setTheme:n,setRoute:setRt}){let o=Oae[e]||{title:"Therapion",kicker:""},i=["generator","exam","encyclopedia","mycases"].includes(e)?0:Ku.filter(l=>l.pregnant).length,[notifOpen,setNotif]=(0,oe.useState)(!1),signIns=(()=>{try{return JSON.parse(localStorage.getItem("thp_signins")||"[]")}catch(q){return[]}})(),canAudit=t&&(roleKey(t)==="Owner"||(getPerms()[roleKey(t)]||[]).includes("audit"));'

# ---- 2) bell -> clickable notification button + dropdown (spliced) ----
$newBell = '(0,f.jsxs)("div",{style:{position:"relative"},children:[(0,f.jsxs)("button",{onClick:()=>setNotif(v=>!v),className:"clk",title:"Notifications",style:{background:"transparent",border:"none",cursor:"pointer",position:"relative",padding:4,color:g.dim,display:"grid",placeItems:"center"},children:[(0,f.jsx)(Ei,{size:19,style:{color:g.dim}}),(0,f.jsx)("span",{style:{position:"absolute",top:0,right:0,width:8,height:8,borderRadius:"50%",background:g.magenta,boxShadow:"0 0 8px "+g.magenta},className:"blink"})]}),notifOpen&&(0,f.jsx)("div",{onClick:()=>setNotif(!1),style:{position:"fixed",inset:0,zIndex:70}}),notifOpen&&(0,f.jsxs)("div",{className:"pop-in",style:{position:"absolute",right:0,top:36,width:340,maxHeight:"72vh",overflowY:"auto",zIndex:71,background:g.bg2,border:"1px solid "+g.line,borderRadius:14,boxShadow:"0 24px 50px -20px rgba(0,0,0,.7)",padding:14},children:[(0,f.jsxs)("div",{style:{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10},children:[(0,f.jsx)("div",{className:"orb",style:{fontSize:14,fontWeight:800,color:g.head},children:"Activity & QA audit"}),(0,f.jsxs)(ne,{tone:"violet",soft:!0,children:[$1.length," events"]})]}),(0,f.jsx)("div",{style:{fontSize:10,letterSpacing:1.4,color:g.faint,fontWeight:700,marginBottom:6},children:"QA AUDIT TRAIL"}),$1.slice(0,7).map((q,z)=>(0,f.jsxs)("div",{style:{display:"flex",gap:9,padding:"8px 0",borderBottom:"1px solid "+g.lineSoft},children:[(0,f.jsx)("span",{style:{marginTop:5,flexShrink:0,width:8,height:8,borderRadius:"50%",background:q.risk==="crit"?g.red:q.risk==="warn"?g.amber:g.green}}),(0,f.jsxs)("div",{style:{minWidth:0,flex:1},children:[(0,f.jsxs)("div",{style:{fontSize:12,fontWeight:700,color:g.head},children:[q.act,q.risk==="crit"&&(0,f.jsx)("span",{style:{color:g.red,fontWeight:800},children:" @DOT@ flagged"})]}),(0,f.jsx)("div",{style:{fontSize:11,color:g.dim,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:q.obj}),(0,f.jsxs)("div",{style:{fontSize:10,color:g.faint},children:[q.who," @DOT@ ",q.role," @DOT@ ",q.t]})]})]},z)),signIns.length>0&&(0,f.jsx)("div",{style:{fontSize:10,letterSpacing:1.4,color:g.faint,fontWeight:700,margin:"12px 0 6px"},children:"RECENT SIGN-INS"}),signIns.slice(0,3).map((q,z)=>{let w=new Date(q.ts);return(0,f.jsxs)("div",{style:{display:"flex",justifyContent:"space-between",gap:8,fontSize:11,padding:"5px 0",borderBottom:"1px solid "+g.lineSoft},children:[(0,f.jsx)("span",{style:{color:g.head,fontWeight:600},children:q.who}),(0,f.jsx)("span",{style:{color:g.faint,flexShrink:0},children:w.toLocaleDateString("en-GB")+" "+w.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})})]},z)}),canAudit&&(0,f.jsx)(be,{small:!0,ghost:!0,icon:oa,onClick:()=>{setNotif(!1),setRt&&setRt("audit")},style:{marginTop:10,width:"100%"},children:"Open full audit trail"})]})]})'

# ---- 3) pass setRoute into Tae ----
$invOld = '(0,f.jsx)(Tae,{route:n,role:r,onMenu:()=>l(!0),theme:u,setTheme:s})'
$invNew = '(0,f.jsx)(Tae,{route:n,role:r,onMenu:()=>l(!0),theme:u,setTheme:s,setRoute:o})'

# ---- 4) POS: compute foodFlags ----
$ffOld = 'b=c.map(m=>({d:m,a:Bae(u,m)})).filter(m=>m.a)'
$ffNew = 'b=c.map(m=>({d:m,a:Bae(u,m)})).filter(m=>m.a),foodFlags=c.filter(m=>m.food&&m.food.level&&m.food.level!=="any")'

# ---- 5) POS: insert Food-drug interaction card after the DDI card ----
$fdiCard = '(0,f.jsxs)(ie,{style:{marginBottom:14},children:[(0,f.jsx)(de,{icon:Wi,title:"Food@ND@drug interactions",kicker:"FDI ENGINE",right:(0,f.jsxs)(ne,{tone:foodFlags.some(m=>m.food.level==="avoid")?"danger":foodFlags.length?"warn":"safe",soft:!0,children:[foodFlags.length," to counsel"]})}),foodFlags.length===0&&(0,f.jsx)("div",{style:{color:g.faint,fontSize:13},children:"No special food timing for basket items."}),(0,f.jsx)("div",{style:{display:"grid",gap:8},children:foodFlags.map((m,w)=>{let lv=m.food.level,tone=lv==="avoid"?"danger":lv==="with"?"info":"warn",lab=lv==="avoid"?"Separate / avoid":lv==="empty"?"Empty stomach":lv==="before"?"Before food":lv==="with"?"With food":lv==="caution"?"Caution":lv;return(0,f.jsxs)("div",{style:{padding:"10px 12px",borderRadius:11,background:g.fill,border:"1px solid "+g.line},children:[(0,f.jsxs)("div",{style:{display:"flex",alignItems:"center",gap:8,marginBottom:4},children:[(0,f.jsx)(ne,{tone:tone,soft:!1,children:lab}),(0,f.jsxs)("span",{style:{fontSize:12.5,fontWeight:700,color:g.head},children:[m.brand," @ARR@ food"]})]}),(0,f.jsx)("div",{style:{fontSize:12,color:g.dim},children:m.food.text})]},w)})})]}),'
$fdiOld = '"Manage:"})," ",m.mgmt]})]},w))})]}),c.map(m=>(0,f.jsxs)(ie,{style:{marginBottom:12}'

# substitute placeholder tokens with the real glyphs (built from char codes)
$newBell = $newBell.Replace('@DOT@', $DOT)
$fdiCard = $fdiCard.Replace('@ND@', $ND).Replace('@ARR@', $ARR)
$fdiNew  = '"Manage:"})," ",m.mgmt]})]},w))})]}),' + $fdiCard + 'c.map(m=>(0,f.jsxs)(ie,{style:{marginBottom:12}'

function ReplaceOne($name, $old, $new) {
  $c=0;$i=0; while(($i=$script:t.IndexOf($old,$i,[StringComparison]::Ordinal)) -ge 0){$c++;$i++}
  if ($c -ne 1) { throw "$name expected 1 occurrence, found $c" }
  $script:t = $script:t.Replace($old,$new)
  Write-Output "$name applied"
}

# splice the bell first
$S = $t.IndexOf('(0,f.jsxs)("div",{style:{position:"relative"},children:[(0,f.jsx)(Ei,', [StringComparison]::Ordinal)
$E = $t.IndexOf('(0,f.jsx)(xg,{theme:a,setTheme:n})', [Math]::Max(0,$S), [StringComparison]::Ordinal)
if ($S -lt 0 -or $E -lt 0 -or $E -le $S) { throw "bell splice anchors bad S=$S E=$E" }
$bellOld = $t.Substring($S, $E-$S)
if (-not $bellOld.TrimEnd().EndsWith('),')) { throw "bell old end unexpected: " + $bellOld.Substring([Math]::Max(0,$bellOld.Length-16)) }
$t = $t.Substring(0,$S) + $newBell + ',' + $t.Substring($E)
Write-Output "bell spliced (old len $($bellOld.Length))"

ReplaceOne 'Tae signature' $sigOld $sigNew
ReplaceOne 'Tae invocation' $invOld $invNew
ReplaceOne 'foodFlags var' $ffOld $ffNew
ReplaceOne 'FDI card' $fdiOld $fdiNew

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))

function Bal($name,$a,$b){ $s=$t.IndexOf($a);$e=$t.IndexOf($b,$s+5);$seg=$t.Substring($s,$e-$s);$o=0;$cl=0;$po=0;$pc=0;$bo=0;$bc=0;foreach($ch in $seg.ToCharArray()){switch($ch){'{'{$o++}'}'{$cl++}'('{$po++}')'{$pc++}'['{$bo++}']'{$bc++}}}; "$name curly $($o-$cl) paren $($po-$pc) square $($bo-$bc)" }
Bal 'Tae' 'function Tae(' 'function lr('
Bal 'Dae' 'function Dae(' '}var gN={'
$bad=0; foreach($ch in $t.ToCharArray()){ if([int]$ch -eq 0x00E2){$bad++} }
"stray U+00E2 (mojibake marker): $bad"
Write-Output "feat_notif_fdi: done."
