import {profiles,labels,people,supervisors,users,roles,branches,farms,items,lots,vouchers,requests,origin,record,finish,write,login,fields,tx,contract} from './fixture.mjs'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const tokens={}
const hits={}
async function call(who,path,body,method=body?'POST':'GET'){
 const response=await fetch(origin+'/api/v1/'+path,{method,headers:{'Content-Type':'application/json','X-SST':'1','X-Client':'android','Idempotency-Key':randomUUID(),...(tokens[who]?{Authorization:'Bearer '+tokens[who]}:{})},body:body?JSON.stringify(body):undefined})
 const {data,error}=await response.json()
 const key=method+' /'+path.split('?')[0].replace(/[a-f0-9-]{36}/gi,'{id}')
 hits[key]??={}
 hits[key][response.status]=(hits[key][response.status]||0)+1
 assert.notEqual(response.status,429)
 return {code:response.status,data,error}
}
async function status(who,path,expected,description,body,method){
 const {code,data}=await call(who,path,body,method)
 const wanted=Array.isArray(expected)?expected:[expected]
 record(who,path.split('/')[0],description,wanted.join(' or '),'HTTP '+code,wanted.includes(code))
 return data}
async function read(who,path,expected,description,extract=d=>d.length){
 const {data,code}=await call(who,path)
 const actual=code===200?extract(data):'HTTP '+code
 record(who,path.split('?')[0].split('/')[0],description,expected,actual,actual===expected)
}
const create=(n,t,b,a)=>status(n,t,200,a,b)
const deny=(n,t,a,b)=>status(n,t,[403,404],a,b)
const list=(n,t,a='Read register')=>status(n,t,200,a)
const count=d=>d.reduce((s,x)=>s+x.n,0)
try{
 write('profiles.json',Object.fromEntries(people.map(n=>[labels[n],profiles[n]])))
 write('contract.json',Object.entries(contract.paths).flatMap(([p,obj])=>Object.keys(obj).map(m=>m.toUpperCase()+' '+p)))
 await status('Anonymous','farms',401,'Read without session')
 tokens.Invalid='test-session-without-an-account'
 await status('Invalid','me',401,'Invalid session')
 await status('Anonymous','finance',401,'Financial view without session')
 await status('Anonymous','activities',401,'Post without session',{})
 for(const name of people){
 const result=await login(name,async b=>(await call(null,'auth/login',b)).data)
 assert.ok(result.access)
 tokens[name]=result.access
 }
 for(const t of Object.keys(fields))await list('Admin',t)
 await read('Admin','users',13,'All temporary accounts')
 await read('Admin','farms',4,'All four farm assignments')
 await read('Admin','finance',2,'Both branch vouchers',x=>x.vouchers.length)
 await create('Admin','settings',{name:'demonstration',value:'test'},'Configure setting')
 await create('Admin','roles',{name:'Test reader',scope:'assigned',permissions:'farms.view'},'Define scoped role')
 await create('Admin','users/'+users.PRO+'/edit',{version:1,phone:'000'},'Manage PRO contact')
 await create('Admin','users/'+users.Regional+'/edit',{version:1,phone:'000'},'Manage regional contact')
 for(const t of ['finance','vehicles','drivers','trips','orders','items','lots','ledger','requests','expenses','exports'])await list('PRO',t)
 for(const t of ['farms','roles','users','settings','history'])await deny('PRO',t,'Restricted full register')
 await deny('PRO','branches','Create a branch',{code:'Test',name:'Test',address:'Test',phone:'000'})
 await deny('PRO','users/'+users.Regional+'/edit','Manage regional contact',{version:2,phone:'123'})
 await deny('PRO','users/'+users.D1+'/edit','Manage supervisor',{version:1,phone:'123'})
 await read('Regional','branches','D','Assigned branch only',x=>x.map(r=>r.code).join())
 await read('Regional','dashboard',1,'Branch summary count',x=>count(x.branches))
 await create('Regional','branches/'+branches.D+'/edit',{version:1,phone:'123'},'Update assigned contact')
 await deny('Regional','branches/'+branches.M+'/edit','Update unassigned contact',{version:1,phone:'123'})
 for(const t of ['users','roles','finance','settings','items','trips'])await deny('Regional',t,'Restricted register')
 await deny('Regional','farms/'+farms.D1+'/edit','Edit a farm',{version:1,phone:'123'})
 for(const b of ['D','M']){
 const n=b+'Manager',other=b==='D'?'M':'D'
 await read(n,'branches',b,'Own branch only',x=>x.map(r=>r.code).join())
 await read(n,'users',2,'List own supervisors only')
 await status(n,'users/'+users[b+'2']+'/edit',200,'Edit own supervisor contact',{phone:'123',version:1})
 await deny(n,'users/'+users[other+'2']+'/edit','Other branch supervisor contact',{phone:'123',version:1})
 for(const t of ['finance','roles','settings'])await deny(n,t,'Restricted register')
 await deny(n,'farms/'+farms[b+'1']+'/edit','Direct farm edits',{phone:'123',version:1})
 await deny(n,'users/'+users.PRO+'/edit','Manage PRO',{phone:'123',version:2})
 }
 const activity=farm=>({farm,day:'2026-04-02',observations:'Routine check'})
 for(const n of ['PRO','Regional','DManager','MManager','D1','D2','M1','M2'])await deny(n,'users','Create staff account',{employee:'Temporary'+n,username:'Temporary'+n,role:roles.Supervisor,branch:branches.D,password:randomUUID()})
 for(const n of supervisors){
 const b=n[0],other=b==='D'?'M1':'D1',peer=b+(n[1]==='1'?2:1)
 await read(n,'farms',n+' Orchard','Exact assigned farm',d=>d.map(r=>r.name).join())
 await read(n,'farms?search='+peer,0,'Search excludes peer farm')
 await read(n,'farms?branch='+branches[other[0]],0,'Other branch filter')
 await read(n,'farms?supervisor='+users[peer],0,'Peer supervisor filter')
 await read(n,'dashboard',1,'Scoped farm count',d=>count(d.farms))
 await read(n,'farms/'+farms[peer],0,'No peer object returned')
 await read(n,'farms/'+farms[other],0,'No other branch object returned')
 await status(n,'farms/'+farms[other],[403,404],'Out-of-scope detail HTTP contract')
 const saved=await create(n,'activities',activity(farms[n]),'Log assigned visit activity')
 await create(n,'activities/'+saved.id+'/submit',{version:1},'Finalize activity')
 await deny(n,'activities','Peer farm activity',activity(farms[peer]))
 for(const kind of ['Feed','Medicine'])requests[n+kind]=await create(n,'requests',{farm:farms[n],quantity:'2',item:items[kind]},'Request '+kind)
 await read(n,'requests',2,'Only own farm requests',d=>d.filter(x=>x.farm===farms[n]).length)
 await read(n,'requests',2,'No unrelated requests')
 await deny(n,'requests/'+requests[n+'Feed'].id+'/approve','Approve own request',{quantity:'2',version:1})
 await deny(n,'lots/'+lots[b+'Feed']+'/inward','Direct stock update',{quantity:'1',version:1})
 await deny(n,'branches/'+branches[b]+'/edit','Edit own branch',{version:1,phone:'000'})
 for(const t of ['finance','roles','users','settings'])await deny(n,t,'Restricted register')
 }
 for(const kind of ['Feed','Medicine']){
 for(const t of ['items','lots','orders','requests','ledger']){
 const {code,data}=await call(kind,t)
 const match=code===200?data.filter(row=>t==='items'?row.kind===kind:t==='ledger'?[lots['D'+kind],lots['M'+kind]].includes(row.lot):row.item===items[kind]).length:0
 const wanted={items:1,lots:2,orders:2,requests:4,ledger:2}[t]
 record(kind,t,'Own department entries',wanted,match,match===wanted)
 record(kind,t,'Exclude other department','0 unrelated',code===200?(data.length-match)+' unrelated':'HTTP '+code,code===200&&data.length===match)
 }
 await read(kind,'dashboard',2,'Department batch count',d=>count(d.lots))
 for(const t of ['finance','vehicles','roles','users'])await deny(kind,t,'Other department or admin register')
 }
 for(const n of supervisors){
 let r=requests[n+'Feed']
 for(const a of ['approve','prepare','dispatch'])r=await create('Feed','requests/'+r.id+'/'+a,{version:r.version,quantity:'2'},a+' '+n+' Feed')
 await create(n,'requests/'+r.id+'/deliver',{version:r.version,quantity:'2'},'Confirm assigned delivery')
 }
 await create('Medicine','requests/'+requests.D1Medicine.id+'/approve',{version:1,quantity:'2'},'Approve Medicine')
 await read('Regional','branches?search=Madathukulam',0,'Unassigned name search')
 await tx(q=>q("insert into visits(id,ref,status,actor,farm,day,observations) select 'test'||i,'test'||i,'Active',$1,case when i%2=0 then $2 else $3 end,'2026-01-03','fixture' from generate_series(1,206) i",users.Admin,farms.D1,farms.M1))
 for(const n of ['D1','M1']){
 for(const page of [0,1])await read(n,'visits?page='+page,page===0?100:3,'Page '+(page+1)+' exact count and assignment',x=>x.every(y=>y.farm===farms[n])?x.length:'Out of scope')
 await read(n,'dashboard',103,'Visit count across both pages',x=>count(x.visits))
 }
 await deny('D1','finance/file','No finance file permission',{id:vouchers.D})
 await deny('Transport','finance/export','No finance export permission',{id:vouchers.D})
 await deny('DManager','finance/create','No financial transaction permission',{branch:branches.D})
 await deny('Regional','users/'+users.D1+'/edit','Manage assigned supervisor directly',{version:1,phone:'123'})
 await deny('Regional','users/'+users.D1+'/delete','Delete assigned supervisor',{version:1})
 await deny('Regional','requests/'+requests.D2Medicine.id+'/approve','Department approval',{version:1,quantity:'2'})
 await deny('PRO','settings','Configure organization',{name:'example',value:'test'})
 await deny('PRO','roles','Configure role',{name:'Local reader',scope:'assigned',permissions:'farms.view'})
 for(const t of ['vehicles','drivers','trips'])await list('Transport',t)
 await create('Transport','vehicles',{registration:'TEST02'},'Register vehicle')
 for(const t of ['finance','users','items','lots','expenses','farms'])await deny('Transport',t,'Other department or admin register')
 await read('Accounts','finance','D','Only assigned vouchers',x=>x.vouchers.map(v=>v.number).join())
 await read('Accounts','finance',2,'Scoped farm options',x=>x.farms.length)
 await read('Accounts','finance',1,'Scoped operational expense sources',x=>x.sources.length)
 await deny('Accounts','finance?branch='+branches.M,'Other branch financial filter')
 await create('Accounts','finance/file',{id:vouchers.D},'Read authorized voucher file')
 await deny('Accounts','finance/file','Other branch voucher file',{id:vouchers.M})
 await deny('Accounts','finance/export','Other branch voucher export',{id:vouchers.M})
 await deny('Accounts','finance/period','Global financial setup',{name:'New FY',starts:'2027-01-01',ends:'2027-12-31'})
 const voucher={branch:branches.D,number:'Demo',kind:'Journal',day:'2026-03-01',period:'FY',amount:'2',debit:'DR',credit:'CR',narration:'Demo'}
 await create('Accounts','finance/create',voucher,'Create draft for assigned branch')
 await deny('Accounts','finance/create','Create outside branch',{...voucher,branch:branches.M,number:'Other'})
 for(const t of ['vehicles','items','roles','users'])await deny('Accounts',t,'Unrelated or admin register')
 for(const m of ['PUT','PATCH','DELETE'])await status('D1','farms/'+farms.D1,[403,404,405],m+' unsupported method status',{},m)
 await tx(async q=>{await q('update users set branch=$1 where id=$2',branches.M,users.Regional)})
 await read('Regional','branches','M','Changed branch reflected in active session',d=>d.map(r=>r.code).join())
 await tx(async q=>{await q('update users set role=$1 where id=$2',roles.Supervisor,users.Regional)})
 await deny('Regional','branches','Permission removed on role change')
 await tx(async q=>{await q("update users set status='Inactive' where id=$1",users.M1);await q('update "Session" set expires=now() where account=$1',users.M2)})
 await status('M1','me',401,'Inactive account')
 await status('M2','me',401,'Expired session')
 await create('D2','auth/logout',{},'Sign out')
 await status('D2','me',401,'Session after logout')
 console.log('Completed API test plan')
}finally{write('coverage.json',hits);finish('api')}
