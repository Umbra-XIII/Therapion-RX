$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)
$bs = [string][char]92

$sup = @(
  @('origin:"Germany",shelf:"A-12"', 'Amman Pharma Distribution'),
  @('origin:"UK",shelf:"A-03"', 'Jordan Drug Store Co.'),
  @('origin:"UK",shelf:"C-21 (Controlled-adjacent)"', 'Petra Medical Supplies'),
  @('origin:"Jordan",shelf:"B-07"', 'Al-Hikma Distribution'),
  @('origin:"Italy",shelf:"A-09"', 'Levant Health Logistics'),
  @('origin:"Ireland",shelf:"B-14"', 'Amman Pharma Distribution'),
  @('origin:"France",shelf:"B-02"', 'Jordan Drug Store Co.'),
  @('origin:"UK",shelf:"B-05"', 'Petra Medical Supplies'),
  @('origin:"Germany",shelf:"B-11"', 'Levant Health Logistics'),
  @('origin:"Sweden",shelf:"B-09"', 'Al-Hikma Distribution'),
  @('origin:"USA",shelf:"A-06"', 'Amman Pharma Distribution'),
  @('origin:"USA",shelf:"B-04"', 'Petra Medical Supplies'),
  @('origin:"Jordan",shelf:"B-01"', 'Al-Hikma Distribution'),
  @('origin:"UK",shelf:"D-02"', 'Jordan Drug Store Co.')
)

$edits = @()
foreach ($p in $sup) {
  $parts = $p[0] -split ',shelf:'
  $edits += @{ old = $p[0]; new = ($parts[0] + ',supplier:"' + $p[1] + '",shelf:' + $parts[1]) }
}

# display tile in Drug Intelligence detail (after Origin tile)
$oldOrigin = 'v:`${r.mfr} ' + $bs + 'xB7 ${r.origin}`})]})'
$edits += @{ old = $oldOrigin; new = 'v:`${r.mfr} ' + $bs + 'xB7 ${r.origin}`}),(0,f.jsx)(Ao,{label:"Supplier (local)",v:r.supplier||"-"})]})' }

# fix hardcoded expiry-red tone while in this view
$edits += @{ old = 'tone:["2026-02","2026-05"].includes(r.expiry)?g.red:g.text'; new = 'tone:r.expiry<new Date().toISOString().slice(0,7)?g.red:g.text' }

$i = 0
foreach ($e in $edits) {
  $i++
  $count = 0; $pos = 0
  while (($pos = $t.IndexOf($e.old, $pos, [StringComparison]::Ordinal)) -ge 0) { $count++; $pos++ }
  if ($count -ne 1) { throw "Edit ${i}: expected 1, found $count for: $($e.old.Substring(0,[Math]::Min(70,$e.old.Length)))" }
  $t = $t.Replace($e.old, $e.new)
}
Write-Output "$i edits applied"
[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))
Write-Output "feat_supplier: done."
