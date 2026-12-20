$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

function RepOne($name,$old,$new){ $c=0;$i=0; while(($i=$script:t.IndexOf($old,$i,[StringComparison]::Ordinal)) -ge 0){$c++;$i++}; if($c -ne 1){throw "$name expected 1, found $c"}; $script:t=$script:t.Replace($old,$new); Write-Output "$name ok" }

# 1) Nae signature: add export + erasure handlers (Art. 15/17/20) with audit logging
$sigOld = 'function Nae(){let[e,t]=(0,oe.useState)(Ku[0]);return(0,f.jsxs)(lr,{children:['
$sigNew = 'function Nae(){let[e,t]=(0,oe.useState)(Ku[0]),[delConfirm,setDelConfirm]=(0,oe.useState)(null),exportPatient=p=>{try{let data=JSON.stringify(p,null,2),blob=new Blob([data],{type:"application/json"}),url=URL.createObjectURL(blob),a2=document.createElement("a");a2.href=url,a2.download="therapion-patient-"+p.id+".json",document.body.appendChild(a2),a2.click(),document.body.removeChild(a2),URL.revokeObjectURL(url),$1.unshift({t:new Date().toLocaleTimeString("en-GB"),who:"Data-subject request",role:"Privacy",act:"Data export (Art. 15/20)",obj:"Exported full record for "+p.name+" ("+p.id+")",dev:"WEB",risk:"ok"})}catch(q){}},erasePatient=p=>{let i=Ku.findIndex(z=>z.id===p.id);if(i>=0)Ku.splice(i,1);try{$1.unshift({t:new Date().toLocaleTimeString("en-GB"),who:"Data-subject request",role:"Privacy",act:"Erasure (Art. 17)",obj:"Erased record for "+p.name+" ("+p.id+")",dev:"WEB",risk:"warn"})}catch(q){}setDelConfirm(null),Ku[0]&&t(Ku[0])};return(0,f.jsxs)(lr,{children:['

# 2) inject a DATA RIGHTS action bar before the allergy/condition tag row
$bar = '(0,f.jsxs)("div",{style:{display:"flex",alignItems:"center",gap:8,marginTop:13,paddingTop:12,flexWrap:"wrap",borderTop:"1px solid "+g.lineSoft},children:[(0,f.jsx)("span",{style:{fontSize:10,letterSpacing:1,color:g.faint,fontWeight:800},children:"DATA RIGHTS"}),(0,f.jsx)(be,{small:!0,ghost:!0,icon:ji,onClick:()=>exportPatient(e),children:"Export data"}),(0,f.jsx)(be,{small:!0,ghost:!0,icon:cs,onClick:()=>{delConfirm===e.id?erasePatient(e):setDelConfirm(e.id)},children:delConfirm===e.id?"Confirm erase?":"Erase patient"}),delConfirm===e.id&&(0,f.jsx)("span",{style:{fontSize:11,color:g.red},children:"Permanently deletes this record."}),(0,f.jsx)("span",{style:{fontSize:10.5,color:g.faint,marginLeft:"auto"},children:"GDPR Art. 15 / 17 / 20"})]}),'
$barOld = '(0,f.jsxs)("div",{style:{display:"flex",flexWrap:"wrap",gap:7,marginTop:13},children:[e.pregnant&&'
$barNew = $bar + '(0,f.jsxs)("div",{style:{display:"flex",flexWrap:"wrap",gap:7,marginTop:13},children:[e.pregnant&&'

RepOne 'Nae-handlers' $sigOld $sigNew
RepOne 'data-rights-bar' $barOld $barNew

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))

function Bal($name,$a,$b){ $s=$t.IndexOf($a);$e=$t.IndexOf($b,$s+5);$seg=$t.Substring($s,$e-$s);$o=0;$cl=0;$po=0;$pc=0;$bo=0;$bc=0;foreach($ch in $seg.ToCharArray()){switch($ch){'{'{$o++}'}'{$cl++}'('{$po++}')'{$pc++}'['{$bo++}']'{$bc++}}}; "$name curly $($o-$cl) paren $($po-$pc) square $($bo-$bc)" }
Bal 'Nae' 'function Nae(' 'function zae('
$bad=0; foreach($ch in $t.ToCharArray()){ if([int]$ch -eq 0x00E2){$bad++} }
"stray U+00E2: $bad"
Write-Output "feat_privacy_rights done."
