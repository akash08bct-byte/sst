import fs from 'node:fs'
process.chdir(new URL('.',import.meta.url).pathname.replace(/^\/(.:)/,'$1'))
const read=k=>JSON.parse(fs.readFileSync(k+'.json','utf8').replace(/^\uFEFF/,''))
const out=(k,data)=>fs.writeFileSync(k,data)
const api=read('api'),web=read('chrome'),profiles=read('profiles')
const specs=read('contract'),hits=read('coverage')
if(web.length<70||api.length!==272)throw Error('Incomplete run')
const review=[
['SST Admin','Administration','Exclusivity of full permissions','One designated admin role','Wildcard grant is not bound to a unique protected role','FAIL'],
['SST Admin','Role assignments','Manage existing permission sets','Change grants on existing role','Only role name is editable','FAIL'],
['SST Admin','Assignments','Reassign existing staff and farms','Manage links with history','User edit only phone, farm edit excludes assignment fields','FAIL'],
['PRO Manager','Departments','Represent assigned department membership','Database assignments','No department membership relation','FAIL'],
['Regional Commercial Manager','Branches','Represent a subset of multiple branches','One manager to many branches','One branch or global scope only','FAIL'],
['Regional Commercial Manager','Dashboard','Branch performance without farm CRUD','Branch-level monitoring','Branch view alone supplies a branch count, no dedicated performance summary','FAIL'],
['Branch Manager','Supervisor delegation','Target own supervisors by role and branch','Scoped staff management','No delegated supervisor capability','FAIL'],
['Supervisor','Farm assignments','Validate branch and supervisor role at assignment','Consistent role and branch','Farm foreign key points to a user, no same-branch supervisor constraint','FAIL'],
['Supervisor','Material requests','Ensure maker and approver differ','Independent of combined grants','No maker check in material state transition','FAIL'],
['Accounts User','Vouchers','Independent approval','Different maker and checker','Stage, maker and checker conditions in finance.ts and migration 002','PASS'],
['All users','Authentication','Recheck current role and account','Server DB lookup','Protected session query joins user and role on each request','PASS'],
['All users','Record forms','Allowlist create and edit fields','Server-side allowlists','Generic create and edit iterate declared keys only','PASS'],
['All users','Schema','Configured sample branch names do not drive scope','Database IDs','Scope compares account and branch IDs','PASS'],
['All users','Reports','Server permission for generating financial report files','Separate export control','Excel and print generated locally from visible data, no server export decision','FAIL'],
['All users','API documentation','Document session requirement for /me','Protected operation','Contract lists no security, implementation requires session','FAIL']
].map(x=>[...x,'Source review'])
const pending=[
['All roles','Deployment','Actual configured grants and membership','No production accounts or data accessed'],
['All roles','PostgreSQL','Standalone production service grants and RLS behavior','Embedded PostgreSQL used'],
['All roles','Android','Native application navigation and device storage','No Android client in this workspace'],
['All roles','Notifications','Notification and read-state scopes','No notification workflow exposed'],
['All roles','Profile','Profile settings and self-service authorization','No dedicated profile page'],
['All roles','Navigation','Per-page direct URL guards','Pages use internal tab state, no distinct page URLs'],
['Regional Commercial Manager','Branches','Multiple assigned branches with another excluded','Assignment model lacks a branch set'],
['PRO Manager','Departments','Reduce to fewer than four departments dynamically','No department assignment model'],
['All roles','Input integrity','Active role ID, permission and hidden-field tampering tests','Field allowlists reviewed only'],
['All roles','Security testing','Adversarial privilege escalation and bypass attempts','Excluded from functional conformance review'],
['Accounts User','Tally','Live workstation and company boundary','External Tally disabled'],
['All roles','API','All operation by role combinations and concurrent permission changes','Sampled role checks and static route inventory only'],
['All roles','Attachments','Non-voucher attachment isolation','No general attachment route'],
['All roles','Reports','Unauthorized local spreadsheet and print generation','No server report-download endpoint'],
['All roles','Sessions','Full refresh, recovery, MFA and device-revocation matrix','Login, active session, expiry and logout sampled only']
].map(([r,m,a,x])=>[r,m,a,'Verify',x,'NOT RUN','Scope'])
const all=[...api,...web,...review,...pending]
const headings=['Role','Module','Action','Expected result','Actual result','Status','Evidence']
const csv=rows=>rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
out('permission-matrix.csv','\uFEFF'+csv([headings,...all]))
const matrix=(head,rows)=>[head,head.map(()=> '---'),...rows].map(row=>'| '+row.map(x=>String(x).replaceAll('|','/')).join(' | ')+' |').join('\n')
const count=list=>[list.length,...['PASS','FAIL','NOT RUN'].map(status=>list.filter(r=>r[5]===status).length)]
const summary=[['Android API',...count(api)],['Chrome UI',...count(web)],['Runtime only',...count([...api,...web])],['Static design checks',...count(review)],['Unexecuted groups',...count(pending)],['Total',...count(all)]]
const roles=Object.keys(profiles).concat(['Anonymous','Invalid']).map(role=>[role,...count([...api,...web].filter(r=>r[0]===role)).slice(0,3)])
console.log(summary)
const table=matrix(['Evidence','Checks','Pass','Fail','Not run'],summary)
out('summary.md',table+'\n\n'+matrix(['Role or session','Runtime checks','Pass','Fail'],roles))
out('matrix.md','# SST permission checks\n\n'+table+'\n\nEach row is one assertion. A Chrome pass establishes UI behavior only. All role configurations are test fixtures. HTTP 200 on an out-of-scope detail is a status failure even when the response contains no records.\n\n'+matrix(headings,all))
const routes=[...specs,'GET /dashboard','POST /finance/connector','GET /openapi.json']
const inventory=routes.map(op=>{
 const [method,p]=op.split(' '),[,t,id,a]=p.split('/')
 let gate
 if(t==='auth')gate={login:'Credentials, MFA if enabled',logout:'Current session',refresh:'Refresh credential',recover:'Recovery token'}[id]
 else if(t==='finance'){
 const policy=!id?'view':id==='connector'?'connector token + enable flag':['company','period','lock','account','centre','map','register','revoke'].includes(id)?'manage + global':id==='masters'?'export + global':['submit','create'].includes(id)?'create':id==='reverse'?'reverse':['approve','reject'].includes(id)?'approve':['clear','confirm','reconcile','fail'].includes(id)?'reconcile':['export','queue'].includes(id)?'export':id==='retry'?'export + reconcile':'view'
 gate=id==='connector'?policy:'finance.view + global/branch scope, '+policy}
 else if(t==='openapi.json')gate='Public schema'
 else if(t==='tutorial'||t==='me')gate='Current account'
 else if(t==='dashboard')gate='Visible modules and record scope'
 else gate=(['users','settings','history','roles'].includes(t)?'Wildcard only':t+'.'+(method==='GET'?'view':a||'create'))+' / '+(method==='GET'||id?'row scope':'create validation')
 return [op,gate,specs.includes(op)?'Yes':'No',hits[op]?Object.entries(hits[op]).map(([k,v])=>k+' x '+v).join(', '):'Source only']
})
out('routes.md','# Route review\n\nPaths relative to /api/v1. Static gate mapping for '+routes.length+' operations. '+inventory.filter(r=>r[3]!=='Source only').length+' were called by the dedicated API suite. Status counts include setup calls. They exclude browser traffic and baseline regression. Gate labels describe implemented checks, not proof of complete isolation. Every generic permission admits the wildcard. Scope is not uniformly applied to referenced objects.\n\n'+matrix(['Operation','Gate','In contract','API suite HTTP counts'],inventory))
out('roles.md','# Temporary role definitions\n\nD means Dharapuram. M means Madathukulam. Supervisor and admin grants mirror the seed. All remaining grants are explicit test assumptions. The wildcard and all-scope combination was assigned only to the fixture admin.\n\n'+matrix(['Account','Scope','Branch','Grant string'],Object.entries(profiles).map(([n,[s,p,b]])=>[n,s,b||'None',p==='*'?'Wildcard':p])))
