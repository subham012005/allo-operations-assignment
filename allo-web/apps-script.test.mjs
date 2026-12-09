import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

// Runs the actual Apps Script source against a small in-memory Google service
// adapter. These tests never send email or use network access.
function fixture(){
 const owner='subham2001sh@gmail.com', sent=[], triggers=[];
 const cells={
  Settings:[['Key','Value'],['TIMEZONE','Asia/Kolkata'],['DEADLINE','17:00'],['MANAGER_ALERT','17:15'],['ACK_DEADLINE','19:00'],['LEADERSHIP_TIME','10:00'],['MANAGER_EMAIL',owner],['LEADERSHIP_EMAIL',owner],['MAIL_ENABLED',false],['WORKING_DAYS','1,2,3,4,5'],['TEST_NOW','2026-12-07T09:00:00+05:30'],['OWNER_DEMO',true],['APPROVED_RECIPIENT',owner]],
  Tasks:[['id','name','employee','email','days','due','proof','active'],...[[ 'D1','Daily','A',1,'WhatsApp confirmation'],['P7','Portal A','B',7,'Ticket ID'],['P15','Portal B','C',15,'Ticket ID'],['P30','Portal C','D',30,'Ticket ID']].map(([id,n,e,d,p])=>[id,n,e,owner,d,'2026-12-07',p,true])],
  Pending:[Array(11).fill('header')],Manager:[Array(10).fill('header')],History:[Array(7).fill('header')],Alerts:[Array(7).fill('header')],Tests:[Array(5).fill('header')]
 };
 const sheets={};
 for(const name of Object.keys(cells))sheets[name]={
  getName:()=>name,
  getLastRow:()=>cells[name].length,
  appendRow:r=>cells[name].push([...r]),
  getDataRange:()=>({getValues:()=>cells[name].map(r=>[...r]),getDisplayValues:()=>cells[name].map(r=>r.map(v=>typeof v==='boolean'?String(v).toUpperCase():String(v??'')))}),
  getRange:(row,col,height=1,width=1)=>{
   const range={getSheet:()=>sheets[name],getRow:()=>row,getColumn:()=>col,getNumRows:()=>height,getNumColumns:()=>width,
    getValues:()=>Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>cells[name][row+y-1]?.[col+x-1]??'')),
    getValue:()=>cells[name][row-1]?.[col-1]??'',
    setValues:vals=>{for(let y=0;y<vals.length;y++){cells[name][row+y-1]??=[];for(let x=0;x<vals[y].length;x++)cells[name][row+y-1][col+x-1]=vals[y][x];}return range;},
    setValue:v=>range.setValues([[v]]),clearContent:()=>range.setValue(''),setNumberFormat:()=>range,insertCheckboxes:()=>range};
   return range;
  }
 };
 const book={getSheetByName:n=>sheets[n],getUrl:()=> 'https://example.test/sheet'};
 const dateFormat=(d,tz,p)=>{const z=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(p=>[p.type,p.value]));return p==='HH:mm'?`${z.hour}:${z.minute}`:`${z.year}-${z.month}-${z.day}`;};
 const context=vm.createContext({Date,console:{log(){}},SpreadsheetApp:{openById:()=>book,flush(){}},PropertiesService:{getScriptProperties:()=>({getProperty:k=>k==='WEB_SECRET'?'local-test-secret':'sheet-id'})},Utilities:{formatDate:dateFormat},Session:{getEffectiveUser:()=>({getEmail:()=>owner})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},MailApp:{sendEmail:(to,subject,body)=>sent.push({to,subject,body})},ContentService:{MimeType:{JSON:'application/json'},createTextOutput:body=>({body,setMimeType(){return this;}})},ScriptApp:{getProjectTriggers:()=>triggers,deleteTrigger:t=>triggers.splice(triggers.indexOf(t),1),newTrigger:handler=>{const obj={timeBased(){return obj;},everyMinutes(n){obj.minutes=n;return obj;},forSpreadsheet(){return obj;},onEdit(){obj.edit=true;return obj;},create(){const t={...obj,getHandlerFunction:()=>handler};triggers.push(t);return t;}};return obj;}}});
 vm.runInContext(readFileSync(new URL('./Code.gs',import.meta.url),'utf8'),context);
 const edit=(id,proof,user=owner)=>{const i=cells.Pending.findIndex(r=>r[0]===id);const range=sheets.Pending.getRange(i+1,8);range.setValue(proof);context.handleEdit({range,user:{getEmail:()=>user}});};
 return {c:context,cells,sent,triggers,edit,sheets};
}

test('actual Apps Script: all eight acceptance scenarios, three mail calls and restored clock',()=>{
 const f=fixture();f.c.runAutomation();f.c.runAcceptance();
 assert.equal(f.cells.Tests.length,9);assert(f.cells.Tests.slice(1).every(r=>r[3]==='PASS'));
 assert.equal(f.sent.length,3);assert(f.sent.every(r=>r.to==='subham2001sh@gmail.com'));
 assert.equal(f.c.cfg().TEST_NOW,'2026-12-07T09:00:00+05:30');
 assert.equal(f.cells.Pending.find(r=>r[0]==='D1@2026-12-08')[8],'Scheduled');
});
test('actual Apps Script: rejects invalid ticket, unknown actor and stale future status',()=>{
 const f=fixture();f.c.runAutomation();f.edit('P7@2026-12-07','bad proof!');assert.equal(f.cells.History.length,1);
 f.c.setting('OWNER_DEMO','FALSE');f.edit('P7@2026-12-07','OK-1','stranger@example.test');assert.equal(f.cells.History.length,1);
 f.edit('P7@2026-12-07','OK-2');const future=f.cells.Pending.find(r=>r[0]==='P7@2026-12-14');future[8]='Pending';f.edit(future[0],'EARLY-1');assert.equal(f.cells.History.length,2);assert.equal(future[7],'');
});
test('actual Apps Script: duplicate completion restores original proof without another record',()=>{
 const f=fixture();f.c.runAutomation();f.edit('P7@2026-12-07','OK-1');f.edit('P7@2026-12-07','REPLACE-2');
 assert.equal(f.cells.History.length,2);assert.equal(f.cells.Pending.find(r=>r[0]==='P7@2026-12-07')[7],'OK-1');assert.equal(f.cells.Pending.length,6);
});
test('actual Apps Script: mail allowlist and ambiguous failure prevent unintended retries',()=>{
 const f=fixture();f.c.enableApprovedMail();assert.throws(()=>f.c.notify('x','MANAGER','other@example.test','body',new Date()),/not approved/);
 f.c.MailApp.sendEmail=()=>{throw Error('Transport failed');};assert.throws(()=>f.c.notify('x','MANAGER','subham2001sh@gmail.com','body',new Date()),/Transport/);
 assert.equal(f.cells.Alerts[1][4],'REVIEW_REQUIRED');assert.equal(f.c.notify('x','MANAGER','subham2001sh@gmail.com','body',new Date()),null);assert.equal(f.cells.Alerts.length,2);
});
test('actual Apps Script: trigger installation is idempotent and preserves unrelated triggers',()=>{
 const f=fixture();f.triggers.push({getHandlerFunction:()=> 'unrelated'});f.c.installTriggers();f.c.installTriggers();
 assert.equal(f.triggers.length,3);assert.equal(f.triggers.filter(t=>t.getHandlerFunction()==='runAutomation').length,1);assert.equal(f.triggers.find(t=>t.minutes).minutes,5);
 f.c.removeTriggers();assert.equal(f.triggers.length,1);
});
test('actual Apps Script: bridge requires secret, blocks mutations, and never sends mail on read',()=>{
 const f=fixture();f.c.runAutomation();const call=a=>JSON.parse(f.c.doPost({postData:{contents:JSON.stringify(a)}}).body);
 assert.match(call({type:'tick'}).error,/Unauthorized/);assert.match(call({type:'complete',secret:'local-test-secret'}).error,/Google Sheets/);
 const data=call({type:'tick',secret:'local-test-secret'});assert.equal(data.mode,'live');assert.equal(data.cycles.length,4);assert.equal(f.sent.length,0);
});
