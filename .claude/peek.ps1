param([string]$Pattern, [int]$Before = 200, [int]$After = 1200, [int]$Nth = 1)
$t = [IO.File]::ReadAllText("C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html")
$i = -1; $pos = 0
for ($k = 0; $k -lt $Nth; $k++) { $i = $t.IndexOf($Pattern, $pos, [StringComparison]::Ordinal); if ($i -lt 0) { break }; $pos = $i + 1 }
if ($i -lt 0) { Write-Output "NOT FOUND (occurrence $Nth): $Pattern"; exit 1 }
$count = 0; $p2 = 0
while (($p2 = $t.IndexOf($Pattern, $p2, [StringComparison]::Ordinal)) -ge 0) { $count++; $p2++ }
$start = [Math]::Max(0, $i - $Before)
$len = [Math]::Min($t.Length - $start, $Before + $After)
Write-Output "=== occurrence $Nth of $count, abs index $i ==="
Write-Output $t.Substring($start, $len)
