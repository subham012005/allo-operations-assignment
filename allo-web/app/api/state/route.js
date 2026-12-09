import {seed,tick,action} from '../../../engine.mjs';
import fs from 'node:fs';
import path from 'node:path';
export const runtime='nodejs';
const file=path.join(process.cwd(),'.demo-state.json');
function local(a){let s=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):seed();let now=a.now||new Date(Date.now()+19800000).toISOString().slice(0,16);if(a.type==='reset')s=seed();s=action(s,a,now);fs.writeFileSync(file,JSON.stringify(s));return s}
export async function POST(req){try{let a=await req.json();if(process.env.ALLO_SCRIPT_URL){if(a.type!=='tick')throw Error('Live edits must be made in Google Sheets');if(!process.env.ALLO_SECRET)throw Error('ALLO_SECRET is required for live mode');let r=await fetch(process.env.ALLO_SCRIPT_URL,{method:'POST',body:JSON.stringify({...a,secret:process.env.ALLO_SECRET}),redirect:'follow'});let data=await r.json();if(data.error)throw Error(data.error);return Response.json(data)}return Response.json({...local(a),mode:'demo'})}catch(e){return Response.json({error:e.message},{status:400})}}
