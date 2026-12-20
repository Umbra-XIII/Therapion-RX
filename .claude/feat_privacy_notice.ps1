$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

function RepN($name,$old,$new,$expect){ $c=0;$i=0; while(($i=$script:t.IndexOf($old,$i,[StringComparison]::Ordinal)) -ge 0){$c++;$i++}; if($c -ne $expect){throw "$name expected $expect, found $c"}; $script:t=$script:t.Replace($old,$new); Write-Output "$name ok ($c)" }

# E1) add `informed` flag to npForm (appears in init state AND in addNewPatient reset = 2x)
RepN 'npForm-shape' ',trimester:"1st trimester",allergies:"",chronic:""}' ',trimester:"1st trimester",allergies:"",chronic:"",informed:!1}' 2

# E2) gate save on informed
RepN 'guard' 'addNewPatient=()=>{if(!npForm.name)return;' 'addNewPatient=()=>{if(!npForm.name||!npForm.informed)return;' 1

# E3) stamp the privacy-notice event into the patient record
RepN 'notes' 'notes:["Created at POS - complete profile later."]' 'notes:["Created at POS - complete profile later.","Privacy notice given at intake (GDPR Art. 13) on "+new Date().toLocaleDateString("en-GB")+"."]' 1

# E4) insert the Art.13 privacy notice + informed checkbox before the Save/Cancel row
$notice = '(0,f.jsxs)("div",{style:{marginTop:11,padding:"10px 12px",borderRadius:10,background:g.fill,border:"1px solid "+g.line},children:[(0,f.jsxs)("div",{style:{fontSize:10,letterSpacing:1,color:g.violet,fontWeight:800,marginBottom:5,display:"flex",alignItems:"center",gap:5},children:[(0,f.jsx)(fr,{size:11}),"PRIVACY NOTICE (GDPR Art. 13)"]}),(0,f.jsx)("div",{style:{fontSize:11,color:g.dim,lineHeight:1.5},children:"Therapion processes this patient health data (medications, allergies, conditions, pregnancy status) to dispense safely, under Art. 9(2)(h) (provision of health care). Records are kept per pharmacy law (min. 10 years), never sold, and shared only with the patient insurer and staff on a need-to-know basis. The patient can request a copy or erasure of their data at any time via Data Rights in their profile."}),(0,f.jsxs)("label",{className:"clk",style:{display:"flex",alignItems:"center",gap:7,marginTop:8,fontSize:11.5,color:g.head,fontWeight:600,cursor:"pointer"},children:[(0,f.jsx)("input",{type:"checkbox",checked:npForm.informed,onChange:m=>setNpForm({...npForm,informed:m.target.checked})}),"Patient has been shown / told this privacy notice"]})]}),'
$rowOld = '(0,f.jsxs)("div",{style:{display:"flex",gap:8,marginTop:10},children:[(0,f.jsx)(be,{small:!0,icon:At,onClick:addNewPatient,children:"Save patient"})'
$rowNew = $notice + '(0,f.jsxs)("div",{style:{display:"flex",gap:8,marginTop:10},children:[(0,f.jsx)(be,{small:!0,icon:At,onClick:addNewPatient,disabled:!npForm.name||!npForm.informed,children:"Save patient"})'
RepN 'notice+save-gate' $rowOld $rowNew 1

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))

function Bal($name,$a,$b){ $s=$t.IndexOf($a);$e=$t.IndexOf($b,$s+5);$seg=$t.Substring($s,$e-$s);$o=0;$cl=0;$po=0;$pc=0;$bo=0;$bc=0;foreach($ch in $seg.ToCharArray()){switch($ch){'{'{$o++}'}'{$cl++}'('{$po++}')'{$pc++}'['{$bo++}']'{$bc++}}}; "$name curly $($o-$cl) paren $($po-$pc) square $($bo-$bc)" }
Bal 'Dae' 'function Dae(' '}var gN={'
$bad=0; foreach($ch in $t.ToCharArray()){ if([int]$ch -eq 0x00E2){$bad++} }
"stray U+00E2: $bad"
Write-Output "feat_privacy_notice done."
