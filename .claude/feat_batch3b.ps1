$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

function RepOne($name,$old,$new){ $c=0;$i=0; while(($i=$script:t.IndexOf($old,$i,[StringComparison]::Ordinal)) -ge 0){$c++;$i++}; if($c -ne 1){throw "$name expected 1, found $c"}; $script:t=$script:t.Replace($old,$new); Write-Output "$name ok" }

# A) 5 day-times incl Afternoon (drop PRN column)
RepOne 'hN' 'hN=["Morning","Noon","Evening","Night","PRN"]' 'hN=["Morning","Noon","Afternoon","Evening","Night"]'

# B) slotTimes + FREQMAP + defFreq
$bo = 'slotTimes={Morning:"08:00",Noon:"12:00",Evening:"18:00",Night:"22:00",PRN:"as needed"},schedAuto='
$bn = 'slotTimes={Morning:"08:00",Noon:"12:00",Afternoon:"16:00",Evening:"20:00",Night:"22:00"},FREQMAP={OD:["Morning"],BID:["Morning","Evening"],TID:["Morning","Noon","Evening"],QID:["Morning","Noon","Afternoon","Evening"]},defFreq=q=>{let n=q.timing.slots.filter(s=>s!=="PRN").length;return n>=4?"QID":n===3?"TID":n===2?"BID":"OD"},schedAuto='
RepOne 'slotTimes+freqmap' $bo $bn

# C) SS initialised from chosen frequency
RepOne 'SS-init' 'c.forEach(q=>{SS[q.id]=q.timing.slots.slice()})' 'c.forEach(q=>{SS[q.id]=FREQMAP[freqSel[q.id]||defFreq(q)].slice()})'

# D) grid first column: brand + frequency selector
$do = '(0,f.jsx)("div",{style:{color:g.head,fontWeight:600,fontSize:11.5,display:"flex",alignItems:"center"},children:m.brand})'
$dn = '(0,f.jsxs)("div",{style:{display:"flex",flexDirection:"column",justifyContent:"center",gap:3,minWidth:0},children:[(0,f.jsx)("div",{style:{color:g.head,fontWeight:600,fontSize:11.5,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},children:m.brand}),(0,f.jsx)("select",{value:freqSel[m.id]||defFreq(m),onChange:ev=>setFreqSel(q=>({...q,[m.id]:ev.target.value})),disabled:manualMode,title:"Doses per day",style:{fontSize:10,padding:"2px 4px",borderRadius:6,background:g.fill,color:g.dim,border:"1px solid "+g.line,maxWidth:80},children:[["OD","OD 1x/day"],["BID","BID 2x/day"],["TID","TID 3x/day"],["QID","QID 4x/day"]].map(o=>(0,f.jsx)("option",{value:o[0],children:o[1]},o[0]))})]})'
RepOne 'grid-col' $do $dn

# E) printPlan -> patient-friendly (splice)
$newPrint = 'printPlan=()=>{let fw={OD:"once a day",BID:"twice a day",TID:"3 times a day",QID:"4 times a day"},fsimple=lv=>lv==="avoid"?"Keep 2 hours apart from milk, antacids and iron tablets.":lv==="with"?"Take with food.":lv==="empty"?"Take on an empty stomach, 1 hour before eating.":lv==="before"?"Take 30 minutes before food.":lv==="caution"?"Ask your pharmacist about food and drinks.":"Can be taken with or without food.",rows=c.map(m=>{let sl=sched[m.id]||[],times=sl.map(s=>slotTimes[s]+" ("+s.toLowerCase()+")").join(", ");return "<div class=\"rx\"><div class=\"nm\">"+m.brand+" "+m.strength+"</div><div class=\"fq\">Take "+fw[freqSel[m.id]||defFreq(m)]+"</div><div class=\"tm\">When: "+(times||"as directed")+"</div><div class=\"fd\">"+fsimple(m.food.level)+"</div></div>"}).join(""),html="<html><head><title>Your medication plan</title><style>body{font-family:Arial,sans-serif;color:#111;padding:28px;max-width:620px}h2{margin:0 0 2px}.meta{font-size:13px;color:#444;margin-bottom:18px}.rx{border:2px solid #ddd;border-radius:12px;padding:13px 15px;margin-bottom:11px}.nm{font-size:18px;font-weight:bold}.fq{font-size:16px;color:#c1006a;font-weight:bold;margin-top:3px}.tm{font-size:14px;margin-top:3px}.fd{font-size:14px;color:#333;margin-top:3px}.sig{margin-top:22px;font-size:12px;color:#444}</style></head><body><h2>Your medication plan</h2><div class=\"meta\">"+(u?u.name:"Patient")+" &middot; "+new Date().toLocaleDateString("en-GB")+" &middot; Therapion pharmacy</div>"+rows+"<div class=\"sig\">Questions? Ask your pharmacist. Keep all medicines out of reach of children.</div></body></html>",w2=window.open("","_blank","width=720,height=900");w2&&(w2.document.write(html),w2.document.close(),w2.focus())};'
$S = $t.IndexOf('printPlan=()=>{', [StringComparison]::Ordinal)
$E = $t.IndexOf('return(0,f.jsxs)(lr,{children:[', $S, [StringComparison]::Ordinal)
if ($S -lt 0 -or $E -le $S) { throw "printPlan splice anchors bad S=$S E=$E" }
$old = $t.Substring($S, $E-$S)
if (-not $old.TrimEnd().EndsWith(';')) { throw "printPlan old end: " + $old.Substring([Math]::Max(0,$old.Length-20)) }
$t = $t.Substring(0,$S) + $newPrint + $t.Substring($E)
Write-Output "printPlan spliced (old len $($old.Length))"

# F) print modal -> patient-friendly (splice)
$newModal = 'showPrint&&(0,f.jsx)("div",{onClick:()=>setShowPrint(!1),style:{position:"fixed",inset:0,zIndex:80,background:"rgba(0,0,0,.55)",backdropFilter:"blur(4px)",display:"grid",placeItems:"center",padding:20},children:(0,f.jsxs)("div",{onClick:q=>q.stopPropagation(),className:"pop-in",style:{width:"min(620px,95vw)",maxHeight:"86vh",overflowY:"auto",background:"#ffffff",color:"#111",borderRadius:14,padding:26,fontFamily:"Arial, sans-serif"},children:[(0,f.jsx)("h2",{style:{margin:0,fontSize:21,color:"#111"},children:"Your medication plan"}),(0,f.jsxs)("div",{style:{fontSize:12.5,color:"#444",margin:"6px 0 16px"},children:[u?u.name:"Patient"," - ",new Date().toLocaleDateString("en-GB")," - Therapion pharmacy"]}),(0,f.jsx)("div",{children:c.map(m=>{let sl=sched[m.id]||[],times=sl.map(s=>slotTimes[s]+" ("+s.toLowerCase()+")").join(", "),fw=({OD:"once a day",BID:"twice a day",TID:"3 times a day",QID:"4 times a day"})[freqSel[m.id]||defFreq(m)],fs=(lv=>lv==="avoid"?"Keep 2 hours apart from milk, antacids and iron.":lv==="with"?"Take with food.":lv==="empty"?"Take on an empty stomach, 1 hour before eating.":lv==="before"?"Take 30 minutes before food.":lv==="caution"?"Ask your pharmacist about food and drinks.":"With or without food.")(m.food.level);return(0,f.jsxs)("div",{style:{border:"2px solid #e6e6e6",borderRadius:12,padding:"12px 14px",marginBottom:10},children:[(0,f.jsxs)("div",{style:{fontSize:17,fontWeight:800},children:[m.brand," ",m.strength]}),(0,f.jsxs)("div",{style:{fontSize:15,fontWeight:700,color:"#c1006a",marginTop:3},children:["Take ",fw]}),(0,f.jsxs)("div",{style:{fontSize:13.5,color:"#222",marginTop:3},children:["When: ",times||"as directed"]}),(0,f.jsx)("div",{style:{fontSize:13.5,color:"#444",marginTop:3},children:fs})]},m.id)})}),schedAuto.notes.length>0&&(0,f.jsxs)("div",{style:{fontSize:11.5,marginTop:6,color:"#555"},children:[(0,f.jsx)("b",{children:"Safety note: "}),"some doses were spaced apart to avoid interactions."]}),(0,f.jsx)("div",{style:{marginTop:18,fontSize:12,color:"#444"},children:"Questions? Ask your pharmacist."}),(0,f.jsxs)("div",{style:{display:"flex",gap:8,marginTop:16},children:[(0,f.jsx)("button",{className:"clk",onClick:printPlan,style:{padding:"9px 18px",borderRadius:9,border:"1px solid #333",background:"#111",color:"#fff",fontWeight:700,cursor:"pointer"},children:"Print now"}),(0,f.jsx)("button",{className:"clk",onClick:()=>setShowPrint(!1),style:{padding:"9px 18px",borderRadius:9,border:"1px solid #888",background:"#fff",color:"#111",fontWeight:700,cursor:"pointer"},children:"Close"})]})]})})'
$S2 = $t.IndexOf('showPrint&&(0,f.jsx)("div",{onClick:()=>setShowPrint(!1)', [StringComparison]::Ordinal)
$E2 = $t.IndexOf(']})}var gN={', $S2, [StringComparison]::Ordinal)
if ($S2 -lt 0 -or $E2 -le $S2) { throw "modal splice anchors bad S2=$S2 E2=$E2" }
$old2 = $t.Substring($S2, $E2-$S2)
$t = $t.Substring(0,$S2) + $newModal + $t.Substring($E2)
Write-Output "print modal spliced (old len $($old2.Length))"

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))

function Bal($name,$a,$b){ $s=$t.IndexOf($a);$e=$t.IndexOf($b,$s+5);$seg=$t.Substring($s,$e-$s);$o=0;$cl=0;$po=0;$pc=0;$bo3=0;$bc=0;foreach($ch in $seg.ToCharArray()){switch($ch){'{'{$o++}'}'{$cl++}'('{$po++}')'{$pc++}'['{$bo3++}']'{$bc++}}}; "$name curly $($o-$cl) paren $($po-$pc) square $($bo3-$bc)" }
Bal 'Dae' 'function Dae(' '}var gN={'
$bad=0; foreach($ch in $t.ToCharArray()){ if([int]$ch -eq 0x00E2){$bad++} }
"stray U+00E2: $bad"
Write-Output "feat_batch3b done."
