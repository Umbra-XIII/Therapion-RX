$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

# Windows PowerShell 5.1 read my earlier .ps1 scripts as ANSI, corrupting literal
# non-ASCII chars into 3-char mojibake. Match the mojibake by char code, replace with
# the correct single char (also built from char code so this script stays pure ASCII).
$map = @(
  @{ from=@(0x00E2,0x0153,0x201C); toCode=0x2713; name='check-mark' },      # Saved check
  @{ from=@(0x00E2,0x02C6,0x2019); toCode=0x2212; name='minus-sign' },      # qty minus button
  @{ from=@(0x00E2,0x2020,0x201D); toCode=0x2194; name='lr-arrow' },        # DDI A <-> B
  @{ from=@(0x00E2,0x20AC,0x201C); toCode=0x2013; name='en-dash' },         # Drug-drug
  @{ from=@(0x00E2,0x20AC,0x201D); toCode=0x2014; name='em-dash' },         # Override blocked
  @{ from=@(0x00E2,0x20AC,0x2122); toCode=0x2019; name='right-quote' }      # role's
)

$total = 0
foreach ($m in $map) {
  $src = -join ($m.from | ForEach-Object { [char]$_ })
  $dst = [string][char]$m.toCode
  $cnt = 0; $i = 0
  while (($i = $t.IndexOf($src, $i, [StringComparison]::Ordinal)) -ge 0) { $cnt++; $i++ }
  if ($cnt -gt 0) { $t = $t.Replace($src, $dst); $total += $cnt }
  Write-Output ("{0,-12} U+{1:X4}   replaced {2}" -f $m.name, $m.toCode, $cnt)
}

$leftover = 0
foreach ($ch in $t.ToCharArray()) { if ([int]$ch -eq 0x00E2) { $leftover++ } }
Write-Output "remaining U+00E2 (should be 0): $leftover"

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))
Write-Output "fix_mojibake: total $total replacements written."
