$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

function RepOne($name,$old,$new){ $c=0;$i=0; while(($i=$script:t.IndexOf($old,$i,[StringComparison]::Ordinal)) -ge 0){$c++;$i++}; if($c -ne 1){throw "$name expected 1, found $c"}; $script:t=$script:t.Replace($old,$new); Write-Output "$name ok" }

# A) Define PatCRM wrapper (shared re-render) + give Nae an onChange prop
$patcrm = 'function PatCRM(){let[pcv,setPcv]=(0,oe.useState)(0);return(0,f.jsxs)(f.Fragment,{children:[(0,f.jsx)(Nae,{onChange:()=>setPcv(x=>x+1)}),(0,f.jsx)("div",{style:{marginTop:-46},children:(0,f.jsx)(zae,{})})]})}'
RepOne 'Nae-prop+PatCRM' 'function Nae(){let[e,t]=(0,oe.useState)(Ku[0]),[delConfirm,setDelConfirm]=(0,oe.useState)(null),exportPatient=' ($patcrm + 'function Nae({onChange:onChange}={}){let[e,t]=(0,oe.useState)(Ku[0]),[delConfirm,setDelConfirm]=(0,oe.useState)(null),exportPatient=')

# B) erasePatient now also re-renders the CRM sibling (cascade)
RepOne 'cascade-rerender' 'setDelConfirm(null),Ku[0]&&t(Ku[0])}' 'setDelConfirm(null),Ku[0]&&t(Ku[0]),onChange&&onChange()}'

# C) route renders the wrapper
RepOne 'route' 'patients:(0,f.jsxs)(f.Fragment,{children:[(0,f.jsx)(Nae,{}),(0,f.jsx)("div",{style:{marginTop:-46},children:(0,f.jsx)(zae,{})})]})' 'patients:(0,f.jsx)(PatCRM,{})'

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))

function Bal($name,$a,$b){ $s=$t.IndexOf($a);$e=$t.IndexOf($b,$s+5);$seg=$t.Substring($s,$e-$s);$o=0;$cl=0;$po=0;$pc=0;$bo=0;$bc=0;foreach($ch in $seg.ToCharArray()){switch($ch){'{'{$o++}'}'{$cl++}'('{$po++}')'{$pc++}'['{$bo++}']'{$bc++}}}; "$name curly $($o-$cl) paren $($po-$pc) square $($bo-$bc)" }
Bal 'Nae+PatCRM' 'function PatCRM(' 'function zae('
$bad=0; foreach($ch in $t.ToCharArray()){ if([int]$ch -eq 0x00E2){$bad++} }
"stray U+00E2: $bad"
Write-Output "feat_cascade_erase done."
