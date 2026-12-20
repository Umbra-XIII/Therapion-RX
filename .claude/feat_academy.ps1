$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

# exam builder card (academic only)
$examCard = 'acad&&(0,f.jsxs)(ie,{style:{marginBottom:14},children:[(0,f.jsx)(de,{icon:fr,title:"Academic paper builder",kicker:"ASSIGN TO STUDENTS"}),(0,f.jsxs)("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12},className:"dash-row",children:[(0,f.jsx)(Yu,{label:"Clinical domain",icon:Co,children:(0,f.jsx)("select",{value:exDomain,onChange:m=>setExDomain(m.target.value),style:{...Pi,appearance:"none"},children:["Mixed","Cardiology","Endocrine / diabetes","Infectious disease","Respiratory","GI / hepatic","Anticoagulation"].map(d=>(0,f.jsx)("option",{children:d},d))})}),(0,f.jsxs)("div",{children:[(0,f.jsx)("div",{style:{fontSize:11,color:g.faint,fontWeight:700,marginBottom:6},children:"DIFFICULTY"}),(0,f.jsx)("div",{style:{display:"flex",gap:7,flexWrap:"wrap"},children:["Easy","Medium","Hard","Mixed"].map(d=>{let on=exDiff===d;return(0,f.jsx)("span",{className:"clk",onClick:()=>setExDiff(d),style:{padding:"8px 14px",borderRadius:10,fontSize:12.5,fontWeight:700,cursor:"pointer",color:on?"#0a0710":g.dim,background:on?g.gPrimary:"transparent",border:"1px solid "+(on?"transparent":g.line)},children:d},d)})})]})]}),(0,f.jsxs)("div",{style:{display:"flex",alignItems:"center",gap:10,marginTop:12,flexWrap:"wrap"},children:[(0,f.jsx)(be,{small:!0,icon:At,onClick:()=>{setAssigned(!0),setTimeout(()=>setAssigned(!1),2400)},children:"Assign paper to students"}),(0,f.jsxs)("span",{style:{fontSize:12,color:g.dim},children:[e==="mcq"?"MCQ":"OSCE"," - ",exDomain," - ",exDiff," difficulty"]}),assigned&&(0,f.jsx)(ne,{tone:"safe",soft:!0,icon:At,children:"Paper assigned to student cohort"})]})]}),'

# encyclopedia add-case card (academic only)
$encCard = 'acad&&(0,f.jsxs)(ie,{style:{marginBottom:14},children:[(0,f.jsx)(de,{icon:ct,title:"Add teaching case",kicker:"ACADEMIC"}),(0,f.jsx)("div",{style:{display:"flex",gap:7,marginBottom:12},children:[["manual","Manual / database"],["patient","From RX patient"]].map(tb2=>{let on=caseTab===tb2[0];return(0,f.jsx)("span",{className:"clk",onClick:()=>setCaseTab(tb2[0]),style:{padding:"7px 13px",borderRadius:9,fontSize:12,fontWeight:700,cursor:"pointer",color:on?g.head:g.dim,border:"1px solid "+(on?g.violet:g.line),background:on?"rgba(155,92,255,.12)":g.fill},children:tb2[1]},tb2[0])})}),caseTab==="manual"?(0,f.jsxs)("div",{style:{display:"grid",gap:8},children:[(0,f.jsx)("input",{value:cForm.title,onChange:m=>setCForm({...cForm,title:m.target.value}),placeholder:"Case title *",style:Pi}),(0,f.jsx)("select",{value:cForm.domain,onChange:m=>setCForm({...cForm,domain:m.target.value}),style:{...Pi,appearance:"none"},children:["Cardiology","Endocrine / diabetes","Infectious disease","Respiratory","GI / hepatic","Anticoagulation"].map(d=>(0,f.jsx)("option",{children:d},d))}),(0,f.jsx)("textarea",{value:cForm.summary,onChange:m=>setCForm({...cForm,summary:m.target.value}),placeholder:"Case summary / teaching points",rows:3,style:{...Pi,resize:"vertical"}}),(0,f.jsx)(be,{small:!0,icon:At,onClick:addManual,children:"Add case to library"})]}):(0,f.jsxs)("div",{style:{display:"flex",gap:8,flexWrap:"wrap",alignItems:"flex-end"},children:[(0,f.jsx)("div",{style:{flex:1,minWidth:200},children:(0,f.jsx)(Yu,{label:"Import from RX patient profile",icon:ps,children:(0,f.jsx)("select",{value:impPat,onChange:m=>setImpPat(m.target.value),style:{...Pi,appearance:"none"},children:Ku.map(pp=>(0,f.jsxs)("option",{value:pp.id,children:[pp.name," - ",pp.id]},pp.id))})})}),(0,f.jsx)(be,{small:!0,icon:ct,onClick:importPat,children:"Generate case from patient"})]}),cases.length>0&&(0,f.jsxs)("div",{style:{marginTop:14},children:[(0,f.jsxs)("div",{style:{fontSize:10.5,letterSpacing:1.6,color:g.faint,fontWeight:700,marginBottom:6},children:["CASE LIBRARY (",cases.length,")"]}),cases.map(cc=>(0,f.jsxs)("div",{style:{padding:"9px 12px",borderRadius:11,background:g.fill,border:"1px solid "+g.line,marginBottom:8},children:[(0,f.jsxs)("div",{style:{display:"flex",justifyContent:"space-between",gap:8},children:[(0,f.jsx)("span",{style:{fontSize:13,fontWeight:700,color:g.head},children:cc.title}),(0,f.jsx)(ne,{tone:"violet",soft:!0,children:cc.domain})]}),(0,f.jsx)("div",{style:{fontSize:11.5,color:g.dim,marginTop:4},children:cc.summary}),(0,f.jsxs)("div",{style:{fontSize:10,color:g.faint,marginTop:3},children:["Source: ",cc.src]})]},cc.id))]})]}),'

$edits = @(
  # pass acad prop
  @{ old = 'exam:(0,f.jsx)(Yae,{}),'; new = 'exam:(0,f.jsx)(Yae,{acad:r==="Academic"}),' },
  @{ old = 'encyclopedia:(0,f.jsx)(Kae,{}),'; new = 'encyclopedia:(0,f.jsx)(Kae,{acad:r==="Academic"}),' },

  # Yae signature + state
  @{ old = 'function Yae(){let[e,t]=(0,oe.useState)("mcq"),[r,a]=(0,oe.useState)(!1),[n,o]=(0,oe.useState)(0),[i,l]=(0,oe.useState)({}),[u,s]=(0,oe.useState)(!1),'
     new = 'function Yae({acad}){let[e,t]=(0,oe.useState)("mcq"),[r,a]=(0,oe.useState)(!1),[n,o]=(0,oe.useState)(0),[i,l]=(0,oe.useState)({}),[u,s]=(0,oe.useState)(!1),[exDomain,setExDomain]=(0,oe.useState)("Mixed"),[exDiff,setExDiff]=(0,oe.useState)("Mixed"),[assigned,setAssigned]=(0,oe.useState)(!1),' }

  # Yae: inject builder card before the KPI row
  @{ old = ',!r&&(0,f.jsxs)("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:14,marginBottom:14}'
     new = ',' + $examCard + '!r&&(0,f.jsxs)("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:14,marginBottom:14}' }

  # Kae signature + state + handlers
  @{ old = 'function Kae(){let{busy:e,run:t}=wN(),[r,a]=(0,oe.useState)("warfarin"),[n,o]=(0,oe.useState)("standard"),[i,l]=(0,oe.useState)(null),[u,s]=(0,oe.useState)(!1),'
     new = 'function Kae({acad}){let{busy:e,run:t}=wN(),[r,a]=(0,oe.useState)("warfarin"),[n,o]=(0,oe.useState)("standard"),[i,l]=(0,oe.useState)(null),[u,s]=(0,oe.useState)(!1),[cases,setCases]=(0,oe.useState)([]),[caseTab,setCaseTab]=(0,oe.useState)("manual"),[cForm,setCForm]=(0,oe.useState)({title:"",domain:"Cardiology",summary:""}),[impPat,setImpPat]=(0,oe.useState)("P-1042"),addManual=()=>{if(!cForm.title)return;setCases(z=>[{id:"C"+Date.now(),title:cForm.title,domain:cForm.domain,summary:cForm.summary,src:"Manual / database"},...z]),setCForm({title:"",domain:"Cardiology",summary:""})},importPat=()=>{let pp=Ku.find(z=>z.id===impPat);if(!pp)return;setCases(z=>[{id:"C"+Date.now(),title:pp.name+" - "+(pp.chronic[0]||(pp.pregnant?"Pregnancy care":"General")),domain:pp.chronic[0]||(pp.pregnant?"Obstetric":"General"),summary:pp.age+pp.sex[0]+" - chronic: "+(pp.chronic.join(", ")||"none")+" - allergies: "+(pp.allergies.join(", ")||"none")+" - meds: "+(pp.meds.map(mm=>{let dd=AN(mm);return dd?dd.brand:mm}).join(", ")||"none"),src:"RX patient "+pp.id},...z])},' }

  # Kae: inject add-case card before the search card
  @{ old = 'children:"Layered depth \xB7 RAG"})}),(0,f.jsx)(ie,{glow:!0,style:{marginBottom:14},children:(0,f.jsxs)("div",{style:{display:"flex",gap:10,flexWrap:"wrap",alignItems:"flex-end"}'
     new = 'children:"Layered depth \xB7 RAG"})}),' + $encCard + '(0,f.jsx)(ie,{glow:!0,style:{marginBottom:14},children:(0,f.jsxs)("div",{style:{display:"flex",gap:10,flexWrap:"wrap",alignItems:"flex-end"}' }
)

$i = 0
foreach ($e in $edits) {
  $i++
  $count = 0; $pos = 0
  while (($pos = $t.IndexOf($e.old, $pos, [StringComparison]::Ordinal)) -ge 0) { $count++; $pos++ }
  if ($count -ne 1) { throw "Edit ${i}: expected 1, found $count for: $($e.old.Substring(0,[Math]::Min(70,$e.old.Length)))" }
  $t = $t.Replace($e.old, $e.new)
}

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))

function Bal($name, $startPat, $endPat) {
  $s = $t.IndexOf($startPat); $en = $t.IndexOf($endPat, $s + 5)
  $seg = $t.Substring($s, $en - $s)
  $o=0;$cl=0;$po=0;$pc=0;$bo=0;$bc=0
  foreach ($ch in $seg.ToCharArray()) { switch ($ch) { '{' {$o++} '}' {$cl++} '(' {$po++} ')' {$pc++} '[' {$bo++} ']' {$bc++} } }
  "$name balance curly $($o-$cl) paren $($po-$pc) square $($bo-$bc)"
}
Bal 'Yae' 'function Yae(' 'function Kae('
Bal 'Kae' 'function Kae(' 'function Vae('
Write-Output "feat_academy: $i edits done."
