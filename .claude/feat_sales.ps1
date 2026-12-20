$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

$newCard = '(0,f.jsxs)(ie,{style:{marginBottom:16},children:[(0,f.jsx)(de,{icon:Di,title:"Procurement spend by supplier",kicker:"MTD - PURCHASE ORDERS"}),[["Amman Pharma Distribution",8420],["Jordan Drug Store Co.",6110],["Petra Medical Supplies",5240],["Levant Health Logistics",3980],["Al-Hikma Distribution",2870]].map(function(s2){return(0,f.jsxs)("div",{style:{display:"flex",alignItems:"center",gap:11,padding:"8px 0",borderBottom:"1px solid "+g.lineSoft},children:[(0,f.jsx)("span",{style:{flex:1,fontSize:13,fontWeight:600,color:g.head},children:s2[0]}),(0,f.jsx)("div",{style:{width:160,height:7,borderRadius:5,background:g.track,overflow:"hidden"},children:(0,f.jsx)("div",{style:{height:"100%",width:s2[1]/8420*100+"%",background:g.gViolet}})}),(0,f.jsx)("span",{style:{width:80,textAlign:"right",fontSize:12.5,fontWeight:700,color:g.teal},children:xt(s2[1])})]},s2[0])}),(0,f.jsx)("div",{style:{marginTop:10,fontSize:11.5,color:g.dim},children:"Discounts given this month: JD 1,240 (3.1% of revenue). Net margin after discounts holds at 34.8%."})]}),'

$edits = @(
  # add Discounts KPI after Gross margin card
  @{ old = 'spark:[32,33,33,34,34,35,35],sparkColor:g.violet})]})'
     new = 'spark:[32,33,33,34,34,35,35],sparkColor:g.violet}),(0,f.jsx)(We,{icon:ji,label:"Discounts given (MTD)",value:"JD 1,240",unit:"3.1% of rev",delta:"watch",tone:"down",grad:g.gHot,spark:[40,55,48,70,62,80,75],sparkColor:g.coral})]})' }

  # insert supplier-spend card before the charts row
  @{ old = ',(0,f.jsxs)("div",{style:{display:"grid",gridTemplateColumns:"1.5fr 1fr",gap:14,marginBottom:16},className:"dash-row",children:[(0,f.jsxs)(ie,{children:[(0,f.jsx)(de,{icon:Io,title:"Revenue & scripts"'
     new = ',' + $newCard + '(0,f.jsxs)("div",{style:{display:"grid",gridTemplateColumns:"1.5fr 1fr",gap:14,marginBottom:16},className:"dash-row",children:[(0,f.jsxs)(ie,{children:[(0,f.jsx)(de,{icon:Io,title:"Revenue & scripts"' }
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
# balance check on Fae
$s = $t.IndexOf('function Fae('); $e2 = $t.IndexOf('function zae(')
$seg = $t.Substring($s, $e2-$s)
$o=0;$cl=0;$po=0;$pc=0;$bo=0;$bc=0
foreach ($ch in $seg.ToCharArray()) { switch ($ch) { '{' {$o++} '}' {$cl++} '(' {$po++} ')' {$pc++} '[' {$bo++} ']' {$bc++} } }
"Fae balance curly $($o-$cl) paren $($po-$pc) square $($bo-$bc)"
Write-Output "feat_sales: $i edits done."
