$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

function RepOne($name,$old,$new){ $c=0;$i=0; while(($i=$script:t.IndexOf($old,$i,[StringComparison]::Ordinal)) -ge 0){$c++;$i++}; if($c -ne 1){throw "$name expected 1, found $c"}; $script:t=$script:t.Replace($old,$new); Write-Output "$name ok" }

# scrubPII: redacts real patient identifiers (names, IDs, phones from the Ku roster) using
# split/join string replace (NO regex -> no backslashes -> no JSON/encoding risk). Also exposes
# window.THERAPION_AI_SCRUBS counter so the guard is demonstrable/auditable.
$scrub = 'function scrubPII(s){if(!s||typeof s!=="string")return s;var out=s;try{(typeof Ku!=="undefined"?Ku:[]).forEach(function(p){if(!p)return;if(p.name&&p.name.length>1)out=out.split(p.name).join("the patient");if(p.id)out=out.split(p.id).join("[patient-id]");if(p.phone&&p.phone.length>3)out=out.split(p.phone).join("[phone]")})}catch(q){}if(out!==s&&typeof window!=="undefined")window.THERAPION_AI_SCRUBS=(window.THERAPION_AI_SCRUBS||0)+1;return out}'

$old = 'async function Cae(e,t){let ep='
$new = $scrub + 'async function Cae(e,t){e=scrubPII(e),t=scrubPII(t);let ep='
RepOne 'ai-guard' $old $new

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))

# balance check around the Cae region
$s=$t.IndexOf('function scrubPII('); $e=$t.IndexOf('async function Cae(',$s)+400
$seg=$t.Substring($s,$e-$s);$o=0;$cl=0;$po=0;$pc=0;$bo=0;$bc=0;foreach($ch in $seg.ToCharArray()){switch($ch){'{'{$o++}'}'{$cl++}'('{$po++}')'{$pc++}'['{$bo++}']'{$bc++}}}
"scrub+Cae-head delta curly $($o-$cl) paren $($po-$pc) square $($bo-$bc) (non-zero ok - partial slice)"
$bad=0; foreach($ch in $t.ToCharArray()){ if([int]$ch -eq 0x00E2){$bad++} }
"stray U+00E2: $bad"
Write-Output "feat_ai_guard done."
