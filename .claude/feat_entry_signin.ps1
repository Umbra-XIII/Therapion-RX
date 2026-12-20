$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)
$bs = [string][char]92
$em = $bs + 'u2014'   # literal — as it appears in the source

$edits = @(
  # E1: landing card 1 -> Therapion RX
  @{
    old = '{t:"Turn on the app",d:"Enter the pharmacy command center ' + $em + ' POS, Rx AI safety, inventory, academy.",icon:nn,grad:g.gPrimary,go:e,primary:!0}'
    new = '{t:"Therapion RX",d:"Pharmacy command center - POS with Rx AI safety, inventory and warehouse, sales, CRM and operations.",icon:nn,grad:g.gPrimary,go:()=>e("rx"),primary:!0}'
  },
  # E2: landing card 2 -> Therapion AI Academy
  @{
    old = '{t:"Get to know us",d:"The Therapion story ' + $em + ' what we built, why it matters, and where it goes next.",icon:ct,grad:g.gViolet,go:t}'
    new = '{t:"Therapion AI Academy",d:"The educational brain - AI case generator, exam engine, encyclopedia and student training.",icon:ct,grad:g.gViolet,go:()=>e("academy")}'
  },
  # E3: card footer link text
  @{
    old = 'children:[o.primary?"Launch":"Explore"," ",(0,f.jsx)(So,{size:15})]'
    new = 'children:["Enter"," ",(0,f.jsx)(So,{size:15})]'
  },
  # E4: keep Get to know us as a small link under the chips
  @{
    old = 'children:"Hash-chained audit"})]})]})]})}function bo'
    new = 'children:"Hash-chained audit"})]}),(0,f.jsx)("div",{style:{marginTop:20},children:(0,f.jsx)(be,{small:!0,ghost:!0,icon:ct,onClick:t,children:"Get to know us - the Therapion story"})})]})]})}function bo'
  },
  # E5: 7 RX roles with passwords
  @{
    old = 'mN=[{r:"Owner / Pharmacist-in-charge",who:"Dr. Joseph Joster",icon:fr,grad:g.gPrimary},{r:"Pharmacist",who:"Dr. Anas Nweiran",icon:Mo,grad:g.gViolet},{r:"Storekeeper",who:"King Kong",icon:_a,grad:g.gTeal},{r:"Auditor",who:"Hebah Beltaji",icon:oa,grad:g.gHot}]'
    new = 'mN=[{r:"Owner / Pharmacist-in-charge",who:"Dr. Joseph Joster",icon:fr,grad:g.gPrimary,pw:"1"},{r:"Pharmacist",who:"Dr. Anas Nweiran",icon:Mo,grad:g.gViolet,pw:"2"},{r:"Assistant",who:"Aseel Qasem",icon:Bn,grad:g.gTeal,pw:"3"},{r:"Accountant",who:"Omar Tahboub",icon:Dn,grad:g.gViolet,pw:"4"},{r:"Storekeeper",who:"King Kong",icon:_a,grad:g.gTeal,pw:"5"},{r:"Delivery",who:"Fadi Haddad",icon:So,grad:g.gPrimary,pw:"6"},{r:"Auditor",who:"Hebah Beltaji",icon:oa,grad:g.gHot,pw:"7"}]'
  },
  # E6: Lae state - error msg + sign-in history
  @{
    old = 'function Lae({onEnter:e,onBack:t,theme:r,setTheme:a}){let[n,o]=(0,oe.useState)(0),[i,l]=(0,oe.useState)(""),[u,s]=(0,oe.useState)(!1);'
    new = 'function Lae({onEnter:e,onBack:t,theme:r,setTheme:a}){let[n,o]=(0,oe.useState)(0),[i,l]=(0,oe.useState)(""),[u,s]=(0,oe.useState)(!1),[errMsg,setErrMsg]=(0,oe.useState)(""),signHist=(()=>{try{return JSON.parse(localStorage.getItem("thp_signins")||"[]")}catch(q){return[]}})();'
  },
  # E7: Lae enter button - password gate + record sign-in
  @{
    old = '(0,f.jsx)(be,{icon:So,onClick:()=>e(mN[n].r),style:{width:"100%"},children:"Enter Therapion"})'
    new = 'errMsg&&(0,f.jsx)("div",{style:{color:g.red,fontSize:12,fontWeight:700,marginBottom:10},children:errMsg}),(0,f.jsx)(be,{icon:So,onClick:()=>{if(i!==mN[n].pw){setErrMsg("Wrong passphrase for "+mN[n].r+".");return}let q={who:mN[n].who,role:mN[n].r,ts:Date.now()},Z=[q].concat(signHist).slice(0,4);try{localStorage.setItem("thp_signins",JSON.stringify(Z))}catch(w){}e(mN[n].r)},style:{width:"100%"},children:"Enter Therapion"})'
  },
  # E8: Lae last-4 sign-ins panel inside the card
  @{
    old = 'children:"Enter Therapion"})]}),(0,f.jsx)("div",{style:{textAlign:"center",marginTop:16,fontSize:11,color:g.faint}'
    new = 'children:"Enter Therapion"}),signHist.length>0&&(0,f.jsxs)("div",{style:{marginTop:14},children:[(0,f.jsx)("div",{style:{fontSize:10.5,letterSpacing:1.6,color:g.faint,fontWeight:700,marginBottom:4},children:"LAST 4 SIGN-INS"}),signHist.slice(0,4).map((q,Z)=>{let w=new Date(q.ts);return(0,f.jsxs)("div",{style:{display:"flex",justifyContent:"space-between",gap:8,fontSize:11.5,padding:"5px 0",borderBottom:Z<3?"1px solid "+g.lineSoft:"none"},children:[(0,f.jsx)("span",{style:{color:g.head,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",minWidth:0},children:q.who}),(0,f.jsx)("span",{style:{color:g.faint,flexShrink:0},children:w.toLocaleDateString("en-GB",{weekday:"short"})+" "+w.toLocaleDateString("en-GB")+" "+w.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})})]},Z)})]})]}),(0,f.jsx)("div",{style:{textAlign:"center",marginTop:16,fontSize:11,color:g.faint}'
  },
  # E9: Academy login component (Academic pw 1 / Student pw 2) inserted before app root
  @{
    old = 'function ene(){let[e,t]='
    new = 'function AcadLogin({onEnter:e,onBack:t,theme:r,setTheme:a}){let M=[{r:"Academic",who:"Faculty - case author & examiner",icon:Co,grad:g.gViolet,pw:"1"},{r:"Student",who:"Trainee pharmacist",icon:tn,grad:g.gTeal,pw:"2"}],[n,o]=(0,oe.useState)(0),[i,l]=(0,oe.useState)(""),[u,s]=(0,oe.useState)(!1),[errMsg,setErrMsg]=(0,oe.useState)(""),signHist=(()=>{try{return JSON.parse(localStorage.getItem("thp_signins_acad")||"[]")}catch(q){return[]}})();return(0,f.jsxs)("div",{className:"thp grid-bg "+(r==="light"?"theme-light":""),style:{minHeight:"100vh",background:"radial-gradient(1200px 600px at 50% -10%, rgba(39,224,255,.13), transparent 60%), "+g.bg,display:"grid",placeItems:"center",position:"relative",overflow:"hidden",padding:24},children:[(0,f.jsx)("div",{style:{position:"absolute",top:18,left:18,zIndex:6},children:(0,f.jsx)(be,{small:!0,ghost:!0,icon:$a,onClick:t,children:"Back"})}),(0,f.jsx)("div",{style:{position:"absolute",top:18,right:18,zIndex:6},children:(0,f.jsx)(xg,{theme:r,setTheme:a,compact:!0})}),(0,f.jsxs)("div",{className:"pop-in",style:{position:"relative",width:"min(440px, 94vw)"},children:[(0,f.jsxs)("div",{style:{textAlign:"center",marginBottom:26},children:[(0,f.jsx)("div",{className:"floaty",style:{display:"inline-block",animation:"floaty 6s ease-in-out infinite"},children:(0,f.jsx)(tb,{size:96})}),(0,f.jsx)("div",{className:"orb brandword",style:{fontSize:34,fontWeight:800,letterSpacing:5,color:g.head,marginTop:8},children:"AI ACADEMY"}),(0,f.jsx)("div",{style:{fontSize:12,letterSpacing:4,color:g.dim,fontWeight:500,marginTop:4},children:"CASES + EXAMS + ENCYCLOPEDIA"})]}),(0,f.jsxs)(ie,{glow:!0,style:{padding:22},children:[(0,f.jsx)("div",{style:{fontSize:12.5,color:g.dim,fontWeight:600,marginBottom:10},children:"Sign in as"}),(0,f.jsx)("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:16},children:M.map((d,c)=>{let p=n===c;return(0,f.jsxs)("div",{className:"clk hover-rise",onClick:()=>{o(c),setErrMsg("")},style:{padding:"11px 12px",borderRadius:13,cursor:"pointer",display:"flex",alignItems:"center",gap:10,background:p?"rgba(39,224,255,.10)":g.fill,border:"1px solid "+(p?g.cyan:g.line)},children:[(0,f.jsx)(at,{icon:d.icon,grad:d.grad,size:34,r:10}),(0,f.jsxs)("div",{style:{minWidth:0},children:[(0,f.jsx)("div",{style:{fontSize:12.5,fontWeight:700,color:g.head},children:d.r}),(0,f.jsx)("div",{style:{fontSize:11,color:g.faint},children:d.who})]})]},c)})}),(0,f.jsx)(Yu,{label:"Secure passphrase",icon:Tn,children:(0,f.jsxs)("div",{style:{position:"relative"},children:[(0,f.jsx)("input",{type:u?"text":"password",value:i,onChange:d=>{l(d.target.value),setErrMsg("")},placeholder:"password",style:{...Pi,paddingRight:40}}),(0,f.jsx)("span",{className:"clk",onClick:()=>s(!u),style:{position:"absolute",right:12,top:11,color:g.dim},children:u?(0,f.jsx)($u,{size:16}):(0,f.jsx)(Ni,{size:16})})]})}),errMsg&&(0,f.jsx)("div",{style:{color:g.red,fontSize:12,fontWeight:700,margin:"10px 0 0"},children:errMsg}),(0,f.jsx)(be,{icon:So,onClick:()=>{if(i!==M[n].pw){setErrMsg("Wrong passphrase for "+M[n].r+".");return}let q={who:M[n].who,role:M[n].r,ts:Date.now()},Z=[q].concat(signHist).slice(0,4);try{localStorage.setItem("thp_signins_acad",JSON.stringify(Z))}catch(w){}e(M[n].r)},style:{width:"100%",marginTop:14},children:"Enter Academy"}),signHist.length>0&&(0,f.jsxs)("div",{style:{marginTop:14},children:[(0,f.jsx)("div",{style:{fontSize:10.5,letterSpacing:1.6,color:g.faint,fontWeight:700,marginBottom:4},children:"LAST 4 SIGN-INS"}),signHist.slice(0,4).map((q,Z)=>{let w=new Date(q.ts);return(0,f.jsxs)("div",{style:{display:"flex",justifyContent:"space-between",gap:8,fontSize:11.5,padding:"5px 0",borderBottom:Z<3?"1px solid "+g.lineSoft:"none"},children:[(0,f.jsx)("span",{style:{color:g.head,fontWeight:600},children:q.who}),(0,f.jsx)("span",{style:{color:g.faint,flexShrink:0},children:w.toLocaleDateString("en-GB",{weekday:"short"})+" "+w.toLocaleDateString("en-GB")+" "+w.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})})]},Z)})]})]}),(0,f.jsx)("div",{style:{textAlign:"center",marginTop:16,fontSize:11,color:g.faint},children:"Prototype - demo data - Therapion AI Academy"})]})]})}function ene(){let[e,t]='
  },
  # E10: product state in app root
  @{
    old = '[u,s]=(0,oe.useState)("dark");if(e==="boot")'
    new = '[u,s]=(0,oe.useState)("dark"),[prodSel,setProdSel]=(0,oe.useState)("rx");if(e==="boot")'
  },
  # E11: landing passes product
  @{
    old = '(0,f.jsx)(Jae,{onStart:()=>t("login"),onAbout:()=>t("about"),theme:u,setTheme:s})'
    new = '(0,f.jsx)(Jae,{onStart:c=>{setProdSel(c),t("login")},onAbout:()=>t("about"),theme:u,setTheme:s})'
  },
  # E12: about page start defaults to RX
  @{
    old = '(0,f.jsx)($ae,{onBack:()=>t("landing"),onStart:()=>t("login"),theme:u,setTheme:s})'
    new = '(0,f.jsx)($ae,{onBack:()=>t("landing"),onStart:()=>{setProdSel("rx"),t("login")},theme:u,setTheme:s})'
  },
  # E13: login branches by product; sets start route
  @{
    old = '(0,f.jsx)(Lae,{onEnter:c=>{a(c),t("app")},onBack:()=>t("landing"),theme:u,setTheme:s})'
    new = 'prodSel==="academy"?(0,f.jsx)(AcadLogin,{onEnter:c=>{a(c),o(c==="Student"?"generator":"encyclopedia"),t("app")},onBack:()=>t("landing"),theme:u,setTheme:s}):(0,f.jsx)(Lae,{onEnter:c=>{a(c),o("dashboard"),t("app")},onBack:()=>t("landing"),theme:u,setTheme:s})'
  },
  # E14: nav groups split per product + student gating; pass to sidebar
  @{
    old = 'let d={dashboard:(0,f.jsx)(Mae,{go:o})'
    new = 'let navList=prodSel==="academy"?[{group:"Therapion AI Academy",items:Pae[1].items.filter(q=>r==="Student"?q.id!=="encyclopedia":!0)}]:[Pae[0]];let d={dashboard:(0,f.jsx)(Mae,{go:o})'
  },
  @{
    old = '(0,f.jsx)(Eae,{route:n,setRoute:o,role:r,onLogout:()=>{t("landing"),o("dashboard")},open:i,setOpen:l})'
    new = '(0,f.jsx)(Eae,{route:n,setRoute:o,role:r,nav:navList,onLogout:()=>{t("landing"),o("dashboard")},open:i,setOpen:l})'
  },
  # E15: sidebar renders provided nav groups
  @{
    old = 'function Eae({route:e,setRoute:t,role:r,onLogout:a,open:n,setOpen:o}){'
    new = 'function Eae({route:e,setRoute:t,role:r,nav:navList,onLogout:a,open:n,setOpen:o}){navList=navList||Pae;'
  },
  @{
    old = 'children:Pae.map(i=>(0,f.jsxs)("div",{style:{marginBottom:14}'
    new = 'children:navList.map(i=>(0,f.jsxs)("div",{style:{marginBottom:14}'
  }
)

$i = 0
foreach ($e in $edits) {
  $i++
  $count = 0; $pos = 0
  while (($pos = $t.IndexOf($e.old, $pos, [StringComparison]::Ordinal)) -ge 0) { $count++; $pos++ }
  if ($count -ne 1) { throw "Edit ${i}: expected 1 occurrence, found $count for: $($e.old.Substring(0,[Math]::Min(70,$e.old.Length)))" }
  $t = $t.Replace($e.old, $e.new)
  Write-Output "Edit ${i}: applied"
}

[IO.File]::WriteAllText($path, $t, (New-Object Text.UTF8Encoding($false)))
Write-Output "feat_entry_signin: all edits written."
