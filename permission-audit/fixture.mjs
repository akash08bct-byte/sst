import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {randomBytes,randomUUID} from 'node:crypto'
import {once} from 'node:events'
import fs from 'node:fs'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../sst-web/',import.meta.url)))
const require=createRequire(new URL('../sst-web/package.json',import.meta.url))
Object.assign(process.env,{NODE_ENV:'test',TEST_DB:'1',EMBEDDED:'1',KEY:randomBytes(32).toString('hex'),TALLY_ENABLED:'no',DOTENV_CONFIG_PATH:'../permission-audit/no-env',DATABASE_URL:'disabled'})
const {local,add,tx}=await import('../sst-web/dist/backend/src/db.js')
assert.ok(local)
const {default:app}=await import('../sst-web/dist/backend/src/api.js')
const {password}=await import('../sst-web/dist/backend/src/auth.js')
const {fields}=await import('../sst-web/dist/shared/catalog.js')
const {contract}=await import('../sst-web/dist/backend/src/contract.js')
const {authenticator}=require('otplib')
const supervisor=fs.readFileSync('backend/seed.ts','utf8').match(/"(farms.view categories.view [^"]+)"/)[1]
const inventory='items.view lots.view orders.view requests.view ledger.view requests.approve requests.reject requests.prepare requests.dispatch lots.inward'
const transport='vehicles.view vehicles.create drivers.view trips.view trips.create trips.depart trips.confirm'
const accounts='finance.view finance.create finance.export expenses.view payments.view exports.view'
const profiles={
Admin:['all','*'],PRO:['all',accounts+' finance.manage '+transport+' '+inventory],
Regional:['branch','branches.view branches.edit','D'],
DManager:['branch','branches.view users.view users.edit','D'],MManager:['branch','branches.view users.view users.edit','M'],
D1:['assigned',supervisor,'D'],D2:['assigned',supervisor,'D'],M1:['assigned',supervisor,'M'],M2:['assigned',supervisor,'M'],
Accounts:['branch',accounts,'D'],Transport:['all',transport],Feed:['all',inventory],Medicine:['all',inventory]}
const labels={Admin:'SST Admin',PRO:'PRO Manager',Regional:'Regional Commercial Manager',DManager:'Dharapuram Manager',MManager:'Madathukulam Manager',D1:'Dharapuram Supervisor 1',D2:'Dharapuram Supervisor 2',M1:'Madathukulam Supervisor 1',M2:'Madathukulam Supervisor 2',Accounts:'Accounts User',Transport:'Transport User',Feed:'Feed User',Medicine:'Medicine User'}
const people=Object.keys(profiles),supervisors=['D1','D2','M1','M2']
const users={},roles={},branches={},farms={},items={},lots={},vouchers={},requests={},pass=randomUUID()
const digest=await password(pass)
let supplier
await tx(async q=>{
const make=(t,d,s,ref)=>add(q,t,d,'fixture',s,ref)
for(const [code,name] of Object.entries({D:'Dharapuram',M:'Madathukulam'}))branches[code]=(await make('branches',{code,name,phone:'000',address:'Test'})).id
const category=(await make('categories',{name:'Demo category'})).id
for(const name of people){
const [scope,permissions,b]=profiles[name],title=supervisors.includes(name)?'Supervisor':name.endsWith('Manager')?'Branch Manager':labels[name]
roles[title]??=(await make('roles',{name:title,scope,permissions})).id
users[name]=(await make('users',{username:name,employee:name,role:roles[title],branch:branches[b]||null})).id
await q('insert into secrets(account,password,forced) values($1,$2,false)',users[name],digest)
}
for(const [i,n] of supervisors.entries())farms[n]=(await make('farms',{name:n+' Orchard',branch:branches[n[0]],supervisor:users[n],category,owner:'Test',phone:'000',location:n,registered:'2026-01-01',capacity:'50'},'Active','00'+(i+1))).id
supplier=(await make('suppliers',{name:'Fixture supplier',phone:'000'})).id
for(const kind of ['Feed','Medicine']){
items[kind]=(await make('items',{name:kind,kind,categoryName:kind,unit:'units',minimum:'1'})).id
for(const code of ['D','M']){
const line={branch:branches[code],supplier,item:items[kind]}
lots[code+kind]=(await make('lots',{...line,batch:code+kind,cost:'1',physical:'100',expiry:'2099-12-01',manufactured:'2026-01-01'})).id
await make('orders',{...line,quantity:1,amount:10},'Pending')
await make('ledger',{lot:lots[code+kind],movement:'inward',quantity:100})
}}
await make('vehicles',{registration:'TEST01'})
await make('drivers',{name:'Driver',phone:'000'})
await q("insert into books(name,tally) values('Fixture','Test')")
await q("insert into periods(id,name,starts,ends) values('FY','FY','2026-01-01','2026-12-31')")
await q("insert into accounts(id,name,kind,groupname,tally) values('DR','Cost','Expense','Test','Cost'),('CR','Bank','Bank','Test','Bank')")
for(const code of ['D','M']){
vouchers[code]=randomUUID()
await q("insert into vouchers(id,number,kind,day,period,branch,farm,debit,credit,amount,narration,maker,checker,stage) values($1,$2,'Journal','2026-02-01','FY',$3,$4,'DR','CR',10,'Demo',$5,$6,'Approved')",vouchers[code],code,branches[code],farms[code+'1'],users.Accounts,users.Admin)
await q('insert into voucher_files values($1,$2)',vouchers[code],'test document '+code)
await make('expenses',{branch:branches[code],farm:farms[code+'1'],supplier,invoice:code,categoryName:'Feed',amount:'10'},'Approved')
}
})
app.use(require('express').static('frontend/dist'))
const server=app.listen(0,'127.0.0.1');await once(server,'listening')
const origin=process.env.ORIGIN='http://127.0.0.1:'+server.address().port
const rows=[]
function record(who,module,action,expected,actual,ok,source='Android API'){
rows.push([labels[who]||who,module,action,expected,String(actual),ok?'PASS':'FAIL',source])
}
function write(file,object){fs.writeFileSync(new URL(file,import.meta.url),JSON.stringify(object,null,2))}
function finish(file){
write(file+'.json',rows)
console.log(file,rows.length,'cases', rows.filter(x=>x[5]==='FAIL').length,'failures')
server.close()
}
async function login(who,send){
const credentials={username:who,password:pass}
let data=await send(credentials)
if(data?.setup)data=await send({...credentials,setup:data.setup,code:authenticator.generate(data.secret)})
return data}
export {require,add,pass,profiles,labels,people,supervisors,users,roles,branches,farms,items,lots,vouchers,requests,supplier,origin,record,finish,write,login,fields,tx,contract,rows}
export {server,app}
