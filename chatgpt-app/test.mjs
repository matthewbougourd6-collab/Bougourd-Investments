import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
import {readFileSync} from "node:fs";
const env=JSON.parse(readFileSync(new URL("wrangler.jsonc",import.meta.url))).vars;
const send=(method,params={},origin="https://chatgpt.com")=>worker.fetch(new Request(env.APP_ORIGIN+"/mcp",{
 method:"POST", headers:{"content-type":"application/json",accept:"application/json, text/event-stream",origin},
 body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})
}),env);
const rpc=async(...args)=>(await (await send(...args)).json()).result;
test("stateless initialization", async()=>{
 const r=await rpc("initialize",{protocolVersion:"2025-06-18",capabilities:{},clientInfo:{name:"test",version:"1"}});
 assert.equal(r.serverInfo.name,"bougourd-investments-preview");
});
test("only launcher, linked Investments resource and fullscreen request",async()=>{
 const {tools}=await rpc("tools/list");
 assert.deepEqual(tools.map(t=>t.name),["open_bougourd_investments"]);
 const uri=tools[0]._meta.ui.resourceUri;
 const {contents:[page]}=await rpc("resources/read",{uri});
 assert.equal(page.mimeType,"text/html;profile=mcp-app");
 assert.deepEqual(page._meta.ui.csp.frameDomains,["https://matthewbougourd6-collab.github.io"]);
 assert.ok(page.text.includes('src="'+page._meta.ui.csp.frameDomains[0]+'/Bougourd-Investments/"'));
 assert.match(page.text,/requestDisplayMode/);
 assert.ok((await rpc("tools/call",{name:tools[0].name,arguments:{}})).content.length);
});
test("deny foreign origin and unknown tool",async()=>{
 assert.equal((await send("tools/list",{},"https://invalid.example")).status,403);
 const res=await (await send("tools/call",{name:"update_record",arguments:{}})).json();
 assert.ok(res.error||res.result.isError);
});
test("preview host only and no event stream",async()=>{
 const req=url=>worker.fetch(new Request(url),env);
 assert.equal((await req("https://example.org/mcp")).status,403);
 assert.equal((await req(env.APP_ORIGIN+"/mcp")).status,405);
 assert.equal((await req(env.APP_ORIGIN+"/")).status,200);
});
import vm from "node:vm";
test("widget waits for the host and acknowledges before framing Investments",async()=>{
 const {tools:[tool]}=await rpc("tools/list");
 for(const uri of [tool._meta.ui.resourceUri]){
 const {contents:[page]}=await rpc("resources/read",{uri});
 const sent=[],frame={dataset:{src:"https://matthewbougourd6-collab.github.io/Bougourd-Investments/"}};
 let receive;
 const parent={postMessage:m=>sent.push(m.method)};
 vm.runInNewContext(page.text.split("<script>")[1].split("</script>")[0],{
 window:{parent,addEventListener:(_,f)=>receive=f,removeEventListener(){}},
 document:{querySelector:()=>frame,getElementById:()=>({addEventListener(){}})},setTimeout(){},clearTimeout(){}
 });
 assert.deepEqual(sent,["ui/initialize"]);
 const data={jsonrpc:"2.0",id:1,result:{}};
 receive({source:{},data});
 assert.equal(frame.src,undefined);
 receive({source:parent,data,origin:"https://chatgpt.com"});
 assert.deepEqual(sent,["ui/initialize","ui/notifications/initialized"]);
 assert.equal(frame.src,frame.dataset.src);
 }
});
test("launcher is pinned to the existing Investments site and returns no records",async()=>{
 const {tools:[tool]}=await rpc("tools/list");
 const {contents:[page]}=await rpc("resources/read",{uri:tool._meta.ui.resourceUri});
 assert.ok(page.text.includes('data-src="https://matthewbougourd6-collab.github.io/Bougourd-Investments/"'));
 assert.equal((page.text.match(/<iframe /g)||[]).length,1);
 assert.doesNotMatch(page.text,/supabase\.co|script\.google\.com|service_role|estate-crm/i);
 const result=await rpc("tools/call",{name:tool.name,arguments:{}});
 assert.equal(result.structuredContent,undefined);
 assert.equal(result.content.length,1);
 assert.equal(result.content[0].type,"text");
});
