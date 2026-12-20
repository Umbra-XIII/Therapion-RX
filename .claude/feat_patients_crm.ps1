$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

$edits = @(
  @{ old = '{id:"patients",label:"Patients",icon:Bn},'; new = '{id:"patients",label:"Patients & CRM",icon:Bn},' },
  @{ old = '{id:"crm",label:"CRM & Loyalty",icon:zi},'; new = '' },
  @{ old = 'patients:{title:"Patient Profiles",kicker:"RX AI"}'; new = 'patients:{title:"Patients & CRM",kicker:"RX AI + RELATIONSHIPS"}' },
  @{ old = 'patients:(0,f.jsx)(Nae,{}),'; new = 'patients:(0,f.jsxs)(f.Fragment,{children:[(0,f.jsx)(Nae,{}),(0,f.jsx)(zae,{})]}),' }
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
Write-Output "feat_patients_crm: $i edits done."
