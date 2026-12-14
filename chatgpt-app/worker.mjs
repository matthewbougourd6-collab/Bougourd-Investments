// Development prototype. No private-data tools, credentials or database access.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

const Investments="https://matthewbougourd6-collab.github.io";
const URI = "ui://bougourd-investments/preview-v1.html";
const MIME = "text/html;profile=mcp-app";

function originOf(env) {
  const u = new URL(env.APP_ORIGIN);
  if (u.protocol !== "https:" || u.username || u.password || u.href !== u.origin + "/") {
    throw new Error("APP_ORIGIN must be the exact HTTPS preview origin");
  }
  return u.origin;
}

function widget(origin) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{margin:0;font:14px system-ui,sans-serif;color:light-dark(#18232e,#e6edf5);color-scheme:light dark}
header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px;border-bottom:1px solid #8885}
button{font:inherit;padding:7px 12px;border:1px solid #8888;border-radius:8px;cursor:pointer}
iframe{display:block;width:100%;height:calc(100dvh - 68px);min-height:420px;border:0}
</style></head><body><header><strong><img width="32" height="32" style="vertical-align:middle;border-radius:7px;margin-right:8px" alt="" src="data:image/png;base64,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">Bougourd Investments · <span id="state">Connecting…</span></strong>
<button id="expand" type="button">Fullscreen</button></header>
<iframe data-src="${origin}/Bougourd-Investments/" title="Bougourd Investments" sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-popups" referrerpolicy="no-referrer"></iframe>
<script>
const state=document.getElementById("state");
const frame=document.querySelector("iframe");
const timer=setTimeout(()=>{state.textContent="ChatGPT connection delayed";},6000);
function receive(event){
  const msg=event.data;
  if(event.source!==window.parent || msg?.jsonrpc!=="2.0" || msg.id!==1 || msg.method) return;
  window.removeEventListener("message",receive);
  clearTimeout(timer);
  if(!msg.result || msg.error){state.textContent="ChatGPT connection failed";return;}
  window.parent.postMessage({jsonrpc:"2.0",method:"ui/notifications/initialized",params:{}},event.origin==="null"?"*":event.origin);
  state.textContent="Loading Investments…";
  frame.onload=()=>{state.textContent="Preview 1";};
  frame.src=frame.dataset.src;
}
window.addEventListener("message",receive);
window.parent.postMessage({jsonrpc:"2.0",id:1,method:"ui/initialize",params:{
 appInfo:{name:"bougourd-investments",version:"0.3.0"},appCapabilities:{},protocolVersion:"2026-01-26"
}},"*");
document.getElementById("expand").addEventListener("click",async()=>{
  try {
    if (!window.openai?.requestDisplayMode) throw Error();
    const result=await window.openai.requestDisplayMode({mode:"fullscreen"});
    if(result?.mode && result.mode!=="fullscreen") throw Error();
  } catch { document.getElementById("expand").textContent="Fullscreen unavailable"; }
});
</script></body></html>`;
}

function makeServer(origin) {
  const server = new McpServer({ name:"bougourd-investments-preview", version:"0.1.0" });
  for(const uri of [URI]) server.registerResource(uri, uri, {mimeType:MIME}, async()=>({
    contents:[{uri,mimeType:MIME,text:widget(Investments),_meta:{ui:{
      prefersBorder:true, csp:{frameDomains:[Investments]}
    }}}]
  }));
  server.registerTool("open_bougourd_investments", {
    title:"Open Bougourd Investments",
    description:"Display the existing Investments sign-in and interface. No database records are returned to the model. This is a development preview, not an authenticated Investments data API.",
    inputSchema:{},
    annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false},
    _meta:{ui:{resourceUri:URI},"openai/outputTemplate":URI,securitySchemes:[{type:"noauth"}]}
  },async()=>({content:[{type:"text",text:"Bougourd Investments preview 1 requested. Sign in within the existing Investments interface if supported by the host. No Investments data has been retrieved."}]}));
  return server;
}

export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname!=="/mcp") return new Response(url.pathname==="/"?"Bougourd Investments preview • MCP endpoint /mcp":"Not found",{status:url.pathname==="/"?200:404});
    let origin;
    try { origin=originOf(env); } catch { return new Response("Preview origin not configured",{status:503}); }
    if(url.origin!==origin) return new Response("Unexpected host",{status:403});
    const supplied=request.headers.get("Origin");
    if(supplied && ![origin,"https://chatgpt.com","https://chat.openai.com"].includes(supplied)) {
      return new Response("Origin not permitted",{status:403});
    }
    if(request.method!=="POST") return new Response(null,{status:405,headers:{Allow:"POST"}});
    // Fresh server and stateless transport for every HTTP request.
    const server=makeServer(origin);
    const transport=new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator:undefined,enableJsonResponse:true
    });
    await server.connect(transport);
    return transport.handleRequest(request);
  }
};
