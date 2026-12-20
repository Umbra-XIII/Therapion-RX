$ErrorActionPreference = 'Stop'
$path = "C:\Users\User\Claude\Projects\Therapion App for pharmacies\Therapion.html"
$t = [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)

$edits = @(
  # Dashboard removed from head of RX nav...
  @{
    old = 'items:[{id:"dashboard",label:"Dashboard",icon:Io},{id:"pos",label:"Point of Sale",icon:Ta}'
    new = 'items:[{id:"pos",label:"Point of Sale",icon:Ta}'
  },
  # ...and appended at the end
  @{
    old = '{id:"management",label:"Roles & Access",icon:fr},{id:"audit",label:"Audit & QA AI",icon:oa}]}'
    new = '{id:"management",label:"Roles & Access",icon:fr},{id:"audit",label:"Audit & QA AI",icon:oa},{id:"dashboard",label:"Dashboard",icon:Io}]}'
  },
  # collapsed state in sidebar
  @{
    old = 'onLogout:a,open:n,setOpen:o}){navList=navList||Pae;'
    new = 'onLogout:a,open:n,setOpen:o}){navList=navList||Pae;let[collapsed,setCollapsed]=(0,oe.useState)(!1);'
  },
  # aside hides when collapsed
  @{
    old = 'borderRight:`1px solid ${g.line}`,display:"flex",flexDirection:"column",height:"100vh",position:"sticky",top:0,zIndex:50}'
    new = 'borderRight:`1px solid ${g.line}`,display:collapsed?"none":"flex",flexDirection:"column",height:"100vh",position:"sticky",top:0,zIndex:50}'
  },
  # arrow toggle button fixed at left edge (desktop only)
  @{
    old = 'style:{color:g.dim}})]})})]})]})}function xg'
    new = 'style:{color:g.dim}})]})})]}),(0,f.jsx)("button",{className:"desk-only clk",onClick:()=>setCollapsed(!collapsed),title:collapsed?"Show menu":"Hide menu",style:{position:"fixed",left:collapsed?10:226,top:14,zIndex:60,width:30,height:30,borderRadius:9,border:"1px solid "+g.line,background:g.bg2,color:g.dim,display:"grid",placeItems:"center",cursor:"pointer",transition:"left .25s"},children:collapsed?(0,f.jsx)(So,{size:15}):(0,f.jsx)($a,{size:15})})]})}function xg'
  },
  # pregnancy chip only on RX routes
  @{
    old = 'i=Ku.filter(l=>l.pregnant).length;'
    new = 'i=["generator","exam","encyclopedia","mycases"].includes(e)?0:Ku.filter(l=>l.pregnant).length;'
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
Write-Output "feat_sidebar_nav: all edits written."
