$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)
$DOT = [string][char]0x00B7

# ===== Task 1: sidebar move-to-top + compact =====
$e1o = 'style:{padding:"18px 18px 14px",borderBottom'
$e1n = 'style:{padding:"12px 16px 9px",borderBottom'
$e2o = '(0,f.jsx)("nav",{style:{flex:1,overflowY:"auto",padding:"12px 12px 18px"}'
$e2n = '(0,f.jsx)("nav",{style:{flex:1,overflowY:"auto",padding:"4px 10px 14px"}'
$e3o = 'navList.map(i=>(0,f.jsxs)("div",{style:{marginBottom:14},children:[(0,f.jsx)("div",{style:{fontSize:9.5,letterSpacing:2,color:g.faint,fontWeight:700,padding:"6px 10px 7px"}'
$e3n = 'navList.map(i=>(0,f.jsxs)("div",{style:{marginBottom:6},children:[(0,f.jsx)("div",{style:{fontSize:9.5,letterSpacing:2,color:g.faint,fontWeight:700,padding:"0 10px 6px"}'

# ===== Task 2/4 state additions in Dae =====
$e4o = '[disc,setDisc]=(0,oe.useState)(0),[dispensed,setDispensed]=(0,oe.useState)(null),[showNP'
$e4n = '[disc,setDisc]=(0,oe.useState)(0),[dispensed,setDispensed]=(0,oe.useState)(null),[freqSel,setFreqSel]=(0,oe.useState)({}),[showOverride,setShowOverride]=(0,oe.useState)(!1),[justify,setJustify]=(0,oe.useState)(""),[showNP'

# ===== Task 3: manual discount input (insert after the % chips) =====
$manual = '(0,f.jsxs)("span",{style:{display:"inline-flex",alignItems:"center",gap:3},children:[(0,f.jsx)("input",{type:"number",min:"0",max:"100",value:disc?Math.round(disc*100):"",onChange:ev=>{let nv=parseFloat(ev.target.value);setDisc(isNaN(nv)||nv<=0?0:Math.min(nv,100)/100)},placeholder:"%",style:{...Pi,width:62,padding:"5px 8px",fontSize:11.5}}),(0,f.jsx)("span",{style:{fontSize:11.5,color:g.faint,fontWeight:800},children:"%"})]}),'
$e5o = 'children:Math.round(q*100)+"%"},q)),disc>0&&(0,f.jsx)("span",{className:"clk",onClick:()=>setDisc(0)'
$e5n = 'children:Math.round(q*100)+"%"},q)),' + $manual + 'disc>0&&(0,f.jsx)("span",{className:"clk",onClick:()=>setDisc(0)'

# ===== Task 2: Proceed-despite-alerts button (after Complete dispense) =====
$proceed = '(x.length||b.length||majDDI.length||expBad.length)&&(0,f.jsx)(be,{small:!0,ghost:!0,icon:fr,onClick:()=>setShowOverride(!0),style:{width:"100%",marginTop:8},children:"Proceed despite alerts"})'
$e6o = ':"Complete dispense"})'
$e6n = ':"Complete dispense"}),' + $proceed

# ===== Task 5: clearer side effects block =====
$e7o = '(0,f.jsx)("div",{style:{marginTop:8,display:"flex",flexWrap:"wrap",gap:6},children:m.sideEffects.slice(0,4).map(w=>(0,f.jsx)(ne,{tone:"neutral",soft:!0,children:w},w))})'
$e7n = '(0,f.jsxs)("div",{style:{marginTop:10},children:[(0,f.jsxs)("div",{style:{fontSize:10,letterSpacing:1.2,color:g.coral,fontWeight:800,marginBottom:5,display:"flex",alignItems:"center",gap:5},children:[(0,f.jsx)(cr,{size:12}),"SIDE EFFECTS"]}),(0,f.jsx)("div",{style:{display:"flex",flexWrap:"wrap",gap:6},children:m.sideEffects.map(w=>(0,f.jsx)("span",{style:{fontSize:11,fontWeight:600,color:g.coral,background:"rgba(255,107,107,.12)",border:"1px solid "+g.coral+"55",borderRadius:8,padding:"4px 9px"},children:w},w))})]})'

# ===== Task 2: override-justification modal (inject as a top-level child) =====
$overrideModal = 'showOverride&&(0,f.jsx)("div",{onClick:()=>setShowOverride(!1),style:{position:"fixed",inset:0,zIndex:85,background:"rgba(0,0,0,.6)",backdropFilter:"blur(4px)",display:"grid",placeItems:"center",padding:20},children:(0,f.jsxs)("div",{onClick:q=>q.stopPropagation(),className:"pop-in",style:{width:"min(520px,95vw)",background:g.bg2,border:"1px solid "+g.red+"66",borderRadius:16,padding:22},children:[(0,f.jsxs)("div",{style:{display:"flex",alignItems:"center",gap:10,marginBottom:10},children:[(0,f.jsx)(at,{icon:To,grad:g.gHot,size:38}),(0,f.jsxs)("div",{children:[(0,f.jsx)("div",{className:"orb",style:{fontSize:16,fontWeight:800,color:g.head},children:"Override safety block"}),(0,f.jsx)("div",{style:{fontSize:11.5,color:g.dim},children:"Active clinical alerts. A justification is required and is logged to QA audit."})]})]}),(0,f.jsx)("div",{style:{display:"grid",gap:5,marginBottom:12},children:[].concat(x.map(m=>"Pregnancy: "+m.brand)).concat(b.map(o=>"Allergy: "+o.d.brand+" / "+o.a)).concat(majDDI.map(o=>"Major DDI: "+o.pair[0]+" + "+o.pair[1])).concat(expBad.map(m=>"Expired stock: "+m.brand)).map((s,z)=>(0,f.jsxs)("div",{style:{fontSize:11.5,color:g.red,fontWeight:600},children:["! ",s]},z))}),(0,f.jsx)("div",{style:{fontSize:10.5,letterSpacing:1.2,color:g.faint,fontWeight:800,marginBottom:5},children:"JUSTIFICATION (required)"}),(0,f.jsx)("textarea",{value:justify,onChange:ev=>setJustify(ev.target.value),placeholder:"e.g. Prescriber confirmed; patient counselled; monitoring arranged.",rows:3,style:{...Pi,resize:"vertical",width:"100%"}}),(0,f.jsxs)("div",{style:{display:"flex",gap:8,marginTop:12},children:[(0,f.jsx)(be,{icon:At,grad:g.gHot,onClick:()=>{if(!justify.trim())return;let txid="TX-"+Math.floor(9e4+Math.random()*9999),now=new Date().toLocaleTimeString("en-GB"),al=[];x.length&&al.push("pregnancy"),b.length&&al.push("allergy"),majDDI.length&&al.push("major DDI"),expBad.length&&al.push("expired stock");$1.unshift({t:now,who:u?u.name:"Walk-in",role:"Override",act:"Override dispense",obj:"Rx "+txid+" @DOT@ overrode "+al.join(", ")+" @DOT@ reason: "+justify.trim(),dev:"POS",risk:"crit"}),setDispensed({id:txid,total:total,n:c.length,override:!0}),a([]),setDisc(0),setShowOverride(!1),setJustify(""),setTimeout(()=>setDispensed(null),4600)},children:"Dispense with override"}),(0,f.jsx)(be,{ghost:!0,onClick:()=>{setShowOverride(!1),setJustify("")},children:"Cancel"})]})]})})'
$e8o = '(0,f.jsx)(de,{icon:Ta,kicker:"DISPENSING",title:"Point of Sale + Rx AI"'
$e8n = $overrideModal + ',(0,f.jsx)(de,{icon:Ta,kicker:"DISPENSING",title:"Point of Sale + Rx AI"'

# substitute placeholder
$e8n = $e8n.Replace('@DOT@', $DOT)

function RepOne($name,$old,$new){ $c=0;$i=0; while(($i=$script:t.IndexOf($old,$i,[StringComparison]::Ordinal)) -ge 0){$c++;$i++}; if($c -ne 1){throw "$name expected 1, found $c"}; $script:t=$script:t.Replace($old,$new); Write-Output "$name ok" }

RepOne 'sb-header' $e1o $e1n
RepOne 'sb-nav' $e2o $e2n
RepOne 'sb-group' $e3o $e3n
RepOne 'pos-state' $e4o $e4n
RepOne 'manual-discount' $e5o $e5n
RepOne 'proceed-btn' $e6o $e6n
RepOne 'side-effects' $e7o $e7n
RepOne 'override-modal' $e8o $e8n

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))

function Bal($name,$a,$b){ $s=$t.IndexOf($a);$e=$t.IndexOf($b,$s+5);$seg=$t.Substring($s,$e-$s);$o=0;$cl=0;$po=0;$pc=0;$bo=0;$bc=0;foreach($ch in $seg.ToCharArray()){switch($ch){'{'{$o++}'}'{$cl++}'('{$po++}')'{$pc++}'['{$bo++}']'{$bc++}}}; "$name curly $($o-$cl) paren $($po-$pc) square $($bo-$bc)" }
Bal 'Dae' 'function Dae(' '}var gN={'
Bal 'Eae' 'function Eae(' 'function xg('
$bad=0; foreach($ch in $t.ToCharArray()){ if([int]$ch -eq 0x00E2){$bad++} }
"stray U+00E2: $bad"
Write-Output "feat_batch3a done."
