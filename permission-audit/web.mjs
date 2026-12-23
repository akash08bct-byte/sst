import {require,profiles,people,origin,record,finish,login,fields,write,tx,farms,items,users,supervisors} from './fixture.mjs'
import assert from 'node:assert/strict'
const browser=await require('playwright-core').chromium.launch({channel:'chrome',headless:true})
const observations={}
await tx(async q=>{
 for(const n of supervisors) for(const k of ['Feed','Medicine'])await q("insert into requests(id,ref,status,actor,farm,item,quantity) values($1,$1,'Pending',$2,$3,$4,1)",n+k,users[n],farms[n],items[k])
})
try{
for(const n of people){
 if(n==='M1')await new Promise(resolve=>setTimeout(resolve,61000))
 const ctx=await browser.newContext()
 const page=await ctx.newPage()
 page.on('response',r=>{if(r.status()>=400)console.log(n,r.status(),new URL(r.url()).pathname)})
 page.setDefaultTimeout(45000)
 const send=async body=>{const r=await ctx.request.post(origin+'/api/v1/auth/login',{headers:{'X-SST':'1'},data:body});assert.equal(r.status(),200);return (await r.json()).data}
 await login(n,send)
 await page.goto(origin)
 const skip=page.getByRole('button',{name:'Skip Tutorial'})
 await skip.or(page.getByRole('alert')).first().waitFor()
 if(await skip.isVisible())await skip.click()
 const message=await page.getByRole('alert').allInnerTexts()
 record(n,'Overview','Dashboard data loading','No error',message.join()||'No error',message.length===0,'Chrome UI only')
 const values=(s,k)=>page.locator(s).evaluateAll((els,key)=>els.map(x=>x.getAttribute(key)),k)
 const nav=await values('[data-nav]','data-nav'),cards=await values('[data-card]','data-card')
 const checks=(m,a,exp,actual,ok)=>record(n,m,a,exp,actual,ok,'Chrome UI only')
 const can=p=>n==='Admin'||profiles[n][1].split(' ').includes(p)
 const wanted=Object.keys(fields).filter(t=>can(t+'.view'))
 const menu=['home',...(can('finance.view')?['finance']:[]),...wanted]
 observations[n]={nav,cards}
 if(nav.includes('requests')){
 await page.locator('[data-nav=requests]').click()
 await page.locator('tbody tr').first().waitFor()
 for(const a of ['approve','reject']){
 const visible=await page.locator('[data-action='+a+']').count()
 const target=supervisors.includes(n)?0:['Feed','Medicine'].includes(n)?4:8
 checks('Requests',a+' buttons on eligible pending requests',target,visible,visible===target)
 }
 }
 checks('Navigation','Sidebar vs configured views',menu.join(', '),nav.join(', '),menu.join()===nav.join())
 checks('Overview','Cards vs configured generic views',wanted.join(', '),cards.join(', '),wanted.join()===cards.join())
 if(n.endsWith('Manager')){
 await page.locator('[data-nav=users]').click()
 await page.waitForTimeout(500)
 const count=await page.locator('tbody tr').count()
 checks('Supervisors','Open supervisor list','2 own supervisors',count+' rows',count===2)
 }else if(n==='Regional'||n==='Admin'){
 await page.locator('[data-nav=branches]').click()
 const add=await page.locator('[data-guide=add]').count()
 checks('Branches','Add record',n==='Admin'?'Visible':'Hidden',add?'Visible':'Hidden',Boolean(add)===(n==='Admin'))
 const trigger=page.locator('td.sticky-actions>button').first()
 await trigger.click()
 const actual=await values('[role=menu]:popover-open button','data-manage')
 const expected=n==='Admin'?'edit,delete,archive':'edit'
 checks('Branches','Management menu',expected,actual.join(),expected===actual.join())
 }else if(['Feed','Medicine'].includes(n)){
 await page.locator('[data-nav=items]').click()
 const actual=await page.locator('tbody tr').count()
 checks('Items','Department-specific catalogue','1 own kind',actual+' items',actual===1)
 }else if(n==='Transport'){
 await page.locator('[data-nav=vehicles]').click()
 checks('Vehicles','Create button','Visible',await page.locator('[data-guide=add]').count()+' visible',await page.locator('[data-guide=add]').count()===1)
 }else if(n==='Accounts'||n==='PRO'){
 await page.locator('[data-nav=finance]').click()
 await page.locator('[data-panel=Reports]').click()
 await page.getByRole('button',{name:'Excel',exact:true}).waitFor()
 checks('Finance','Report buttons','Excel and PDF',await page.locator('.books').innerText().then(x=>x.includes('Print / PDF')?'Excel and PDF':'Excel'),await page.getByText('Print / PDF',{exact:true}).count()===1)
 const downloadPromise=page.waitForEvent('download')
 await page.getByRole('button',{name:'Excel',exact:true}).click()
 const download=await downloadPromise
 checks('Finance','Export approved Day Book','XLSX download',download.suggestedFilename(),!(await download.failure())&&download.suggestedFilename().endsWith('.xlsx'))
 }else{
 await page.locator('[data-nav=requests]').click()
 await page.locator('[data-guide=add]').click()
 const options=await page.locator('dialog select[name=farm] option').allTextContents()
 checks('Requests','Farm choices',n+' Orchard',options.slice(1).join(),options.slice(1).join()===n+' Orchard')
 await page.getByRole('button',{name:'Close',exact:true}).click()
 await page.locator('[data-nav=farms]').click()
 const count=await page.locator('[data-guide=add],td.sticky-actions>button').count()
 checks('Farms','Master controls','Hidden',count+' visible',count===0)
 }
 await ctx.close()
 console.log('Checked',n)
}
write('ui-observations.json',observations)
}finally{await browser.close();finish('chrome')}

