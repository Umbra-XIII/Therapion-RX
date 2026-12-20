$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

# 1) module-permission defaults + reader, inserted before Hae
$permLib = 'var modDefault={Owner:["pos","drugs","patients","inventory","sales","payroll","management","audit","dashboard"],Pharmacist:["pos","drugs","patients","inventory","sales","audit","dashboard"],Assistant:["pos","drugs","patients","dashboard"],Accountant:["sales","payroll","dashboard"],Storekeeper:["inventory","dashboard"],Delivery:["pos","dashboard"],Auditor:["audit","inventory","drugs","dashboard"]},roleKey=function(r){return(r||"").split(" ")[0]||"Owner"},getPerms=function(){try{return Object.assign({},modDefault,JSON.parse(localStorage.getItem("thp_perms")||"{}"))}catch(e){return Object.assign({},modDefault)}};function Hae('
$cnt=0;$i=0; while(($i=$t.IndexOf('function Hae(',$i,[StringComparison]::Ordinal)) -ge 0){$cnt++;$i++}
if ($cnt -ne 1) { throw "Hae count before lib insert = $cnt" }
$t = $t.Replace('function Hae(', $permLib)

$edits = @(
  # 2) Hae state for module matrix
  @{ old = 'function Hae(){let[e,t]=(0,oe.useState)(fN.map(a=>a.v.slice())),r=(a,n)=>t(o=>o.map((i,l)=>l===a?i.map((u,s)=>s===n?u?0:1:u):i));'
     new = 'function Hae(){let[e,t]=(0,oe.useState)(fN.map(a=>a.v.slice())),r=(a,n)=>t(o=>o.map((i,l)=>l===a?i.map((u,s)=>s===n?u?0:1:u):i)),permRoles=[["Owner","Owner / Admin"],["Pharmacist","Pharmacist"],["Assistant","Assistant"],["Accountant","Accountant"],["Storekeeper","Storekeeper"],["Delivery","Delivery"],["Auditor","Auditor"]],permMods=[["pos","Point of Sale"],["drugs","Drug Intelligence"],["patients","Patients & CRM"],["inventory","Inventory & Procurement"],["sales","Sales & Analytics"],["payroll","Payroll"],["audit","Audit & QA"],["management","Roles & Access"],["dashboard","Dashboard"]],[mp,setMp]=(0,oe.useState)(getPerms()),[savedTick,setSavedTick]=(0,oe.useState)(!1),togMod=(rk,id)=>{if(rk==="Owner")return;setMp(P=>{let cur=(P[rk]||[]).slice();return{...P,[rk]:cur.includes(id)?cur.filter(x=>x!==id):[...cur,id]}})},saveMods=()=>{try{localStorage.setItem("thp_perms",JSON.stringify(mp)),setSavedTick(!0),setTimeout(()=>setSavedTick(!1),2200)}catch(q){}};' }

  # 3) module-access card injected right after the header de
  @{ old = 'children:"RBAC \xB7 granular permissions"})}),(0,f.jsx)("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12,marginBottom:16}'
     new = 'children:"RBAC \xB7 granular permissions"})}),(0,f.jsxs)(ie,{glow:!0,style:{marginBottom:16},children:[(0,f.jsx)(de,{icon:fr,title:"Module access (enforced)",kicker:"OWNER CONTROLS WHO SEES WHAT",right:(0,f.jsx)(be,{small:!0,icon:ls,onClick:saveMods,children:savedTick?"Saved ✓":"Save access"})}),(0,f.jsx)("div",{style:{fontSize:11.5,color:g.dim,marginBottom:10},children:"Tick a module to grant a role access to it. Owner always has full access; Roles & Access stays owner-only. Changes apply on each role’s next sign-in."}),(0,f.jsx)("div",{style:{overflowX:"auto"},children:(0,f.jsxs)("table",{style:{width:"100%",borderCollapse:"collapse",fontSize:12},children:[(0,f.jsx)("thead",{children:(0,f.jsxs)("tr",{children:[(0,f.jsx)("th",{style:{padding:"8px 10px",textAlign:"left",color:g.faint,fontWeight:700,borderBottom:"1px solid "+g.line,minWidth:170},children:"Module"}),permRoles.map(a=>(0,f.jsx)("th",{style:{padding:"8px 6px",color:g.faint,fontWeight:700,borderBottom:"1px solid "+g.line,fontSize:10.5,textAlign:"center"},children:a[1]},a[0]))]})}),(0,f.jsx)("tbody",{children:permMods.map(md=>(0,f.jsxs)("tr",{style:{borderBottom:"1px solid "+g.lineSoft},children:[(0,f.jsx)("td",{style:{padding:"9px 10px",color:g.head,fontWeight:600},children:md[1]}),permRoles.map(a=>{let rk=a[0],on=rk==="Owner"||md[0]==="management"&&rk==="Owner"||(mp[rk]||[]).includes(md[0]),lock=rk==="Owner"||md[0]==="management";return(0,f.jsx)("td",{style:{padding:"7px 6px",textAlign:"center"},children:(0,f.jsx)("div",{className:lock?"":"clk",onClick:()=>{lock||togMod(rk,md[0])},title:lock?"Locked":"Toggle",style:{width:26,height:26,margin:"0 auto",borderRadius:8,display:"grid",placeItems:"center",cursor:lock?"not-allowed":"pointer",opacity:lock?.55:1,background:on?g.gPrimary:g.fill,border:"1px solid "+(on?"transparent":g.line)},children:on?(0,f.jsx)(Ti,{size:14,color:"#0a0710",strokeWidth:3}):(0,f.jsx)(hs,{size:12,color:g.faint})})},rk)})]},md[0]))})]})})]}),(0,f.jsx)("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12,marginBottom:16}' }

  # 4) enforce in ene nav computation (RX branch)
  @{ old = ':[Pae[0]];let d={dashboard:'
     new = ':[{group:"Therapion RX",items:Pae[0].items.filter(q=>{let rk=roleKey(r),al=getPerms()[rk]||modDefault[rk]||["dashboard"];return q.id==="dashboard"||(q.id==="management"?rk==="Owner":rk==="Owner"||al.includes(q.id))})}];let d={dashboard:' }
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

# balance check on Hae
$s = $t.IndexOf('function Hae('); $e2 = $t.IndexOf('function Uae(')
$seg = $t.Substring($s, $e2-$s)
$o=0;$cl=0;$po=0;$pc=0;$bo=0;$bc=0
foreach ($ch in $seg.ToCharArray()) { switch ($ch) { '{' {$o++} '}' {$cl++} '(' {$po++} ')' {$pc++} '[' {$bo++} ']' {$bc++} } }
"Hae balance curly $($o-$cl) paren $($po-$pc) square $($bo-$bc)"
Write-Output "feat_roles: $i edits done."
