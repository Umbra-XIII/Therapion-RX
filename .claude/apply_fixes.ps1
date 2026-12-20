$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

$edits = @(
  # E1: fold patient home meds into DDI scan; compute major-DDI and expired-batch lists
  @{
    old = 'A=c.map(m=>m.generic),v=yae(A),S=Ht.filter'
    new = 'A=c.map(m=>m.generic),homeMeds=u&&u.meds?u.meds.map(q=>AN(q)).filter(q=>q&&!c.some(w=>w.id===q.id)):[],v=yae(A.concat(homeMeds.map(q=>q.generic))).map(q=>({...q,home:q.pair.find(w=>!A.includes(w))})).filter(q=>q.pair.some(w=>A.includes(w))),majDDI=v.filter(q=>q.sev==="Major"),expBad=c.filter(q=>q.expiry&&q.expiry<new Date().toISOString().slice(0,7)),S=Ht.filter'
  },
  # E2: badge interactions that involve a home med
  @{
    old = ',m.pair[1]]})]})'
    new = ',m.pair[1]]}),m.home&&(0,f.jsx)(ne,{tone:"info",soft:!0,children:"home med: "+m.home})]})'
  },
  # E3: empty-state text now that home meds are scanned
  @{
    old = 'No interactions detected between basket items.'
    new = 'No interactions detected across basket and patient home meds.'
  },
  # E4: expired-stock alert panel before the DDI card
  @{
    old = 'allergy."]},m.id))}),(0,f.jsxs)(ie,{style:{marginBottom:14},children:[(0,f.jsx)(de,{icon:Rn'
    new = 'allergy."]},m.id))}),expBad.length>0&&(0,f.jsx)(gg,{tone:"danger",icon:na,title:"EXPIRED STOCK",children:expBad.map(m=>(0,f.jsxs)("div",{style:{fontSize:12.5,marginTop:4},children:[(0,f.jsx)("b",{style:{color:g.head},children:m.brand})," batch ",m.batch," expired ",m.expiry," - remove from basket and quarantine the stock."]},m.id))}),(0,f.jsxs)(ie,{style:{marginBottom:14},children:[(0,f.jsx)(de,{icon:Rn'
  },
  # E5a/b/c: gate checkout on major DDIs and expired batches too
  @{
    old = 'icon:x.length||b.length?To:At'
    new = 'icon:x.length||b.length||majDDI.length||expBad.length?To:At'
  },
  @{
    old = 'grad:x.length||b.length?g.gHot:g.gPrimary'
    new = 'grad:x.length||b.length||majDDI.length||expBad.length?g.gHot:g.gPrimary'
  },
  @{
    old = 'children:x.length||b.length?"Override blocked'
    new = 'children:x.length||b.length||majDDI.length||expBad.length?"Override blocked'
  },
  # E6: dashboard expiring-stock tile computed from today's date instead of hardcoded months
  @{
    old = 'r=Ht.filter(a=>["2026-02","2026-05"].includes(a.expiry))'
    new = 'r=Ht.filter(a=>{let n=new Date;return n.setMonth(n.getMonth()+2),a.expiry<=n.toISOString().slice(0,7)})'
  }
)

$i = 0
foreach ($e in $edits) {
  $i++
  $count = 0; $pos = 0
  while (($pos = $t.IndexOf($e.old, $pos, [StringComparison]::Ordinal)) -ge 0) { $count++; $pos++ }
  if ($count -ne 1) { throw "Edit ${i}: expected 1 occurrence, found $count for: $($e.old.Substring(0,[Math]::Min(60,$e.old.Length)))" }
  $t = $t.Replace($e.old, $e.new)
  Write-Output "Edit ${i}: applied"
}

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))
Write-Output "All edits written."
