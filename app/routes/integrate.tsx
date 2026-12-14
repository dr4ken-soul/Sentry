import { useState } from "react";
import { Link } from "react-router";

const example = "curl https://your-host/api/v1/evaluate -H \"Authorization: Bearer REDACTED\" -H \"Content-Type: application/json\" -d {\"mode\":\"agent\",\"policyId\":\"your-policy-id\",\"intent\":{...}}";
export default function Integrate(){
 const [label,setLabel]=useState("");const [credential,setCredential]=useState("");const [agents,setAgents]=useState<Array<{id:string;label:string;revokedAt?:string}>>([]);const [message,setMessage]=useState("");const [testResult,setTestResult]=useState("");
 async function load(){const r=await fetch("/api/agents");if(r.status===401){setMessage("Sign in with Google to manage agents.");return;}if(r.ok){const d=await r.json();setAgents(d.agents);}}
 async function create(e:React.FormEvent){e.preventDefault();setMessage("");const r=await fetch("/api/agents",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({label})});const d=await r.json();if(!r.ok){setMessage(d.error??"Could not create agent");return;}setCredential(d.credential);setLabel("");await load();}
 async function revoke(id:string){if(!confirm("Revoke this agent credential?"))return;const r=await fetch("/api/agents",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"revoke",agentId:id})});const d=await r.json();if(!r.ok){setMessage(d.error??"Could not revoke credential");return;}setMessage("Credential revoked. Further requests will be rejected.");await load();}
 async function runTest(){
   if(!credential){ setTestResult("Create or paste a credential before running the test."); return; }
   try {
     const response=await fetch("/api/v1/evaluate",{method:"POST",headers:{authorization:"Bearer "+credential,"content-type":"application/json"},body:JSON.stringify({mode:"agent",intent:{schema:"FIX.4.4:NewOrderSingle@JSONv1",header:{MsgType:"D"},ClOrdID:"protocol-test",Symbol:"BTC/USD",Side:"1",TransactTime:new Date().toISOString(),OrderQty:"0.5",OrdType:"2",Price:"60000",TimeInForce:"0"}})});
     const data=await response.json();
     if(response.ok) setTestResult("Assessment complete: "+data.verdict);
     else setTestResult(data.error || "Test failed ("+response.status+")");
   } catch { setTestResult("Test failed. Confirm the credential and policy configuration."); }
 }
 return <div className="container">
  <div className="page-head"><span className="tag">PROTOCOL BENCH</span><h1>Connect an agent</h1><p>Issue a per-agent credential, review the real request shape, and run a non-executing assessment test.</p></div>
  <div className="workbench">
   <section className="panel">
    <h2>1 · Create a named agent</h2><p>Google sign-in is required. The secret appears once; only its hash is stored.</p>
    <form onSubmit={create}><div className="field"><label htmlFor="agent-label">Agent label</label><input id="agent-label" required value={label} onChange={e=>setLabel(e.target.value)} /></div><button className="btn">Create agent</button><button type="button" className="btn secondary" onClick={load}>Refresh agents</button></form>
    {credential && <div className="notice" role="status"><strong>Copy this credential now</strong><pre>{credential}</pre></div>}
    <h2>2 · Manage credentials</h2><div className="row-list">{agents.map(a=><div className="row-item" key={a.id}><span>{a.label}</span><button className="btn secondary" onClick={()=>revoke(a.id)}>{a.revokedAt?"Revoked":"Revoke"}</button></div>)}</div>
    <h2>3 · Evaluate an intent</h2><pre>{example}</pre>
    <h2>4 · Non-executing test</h2><p>The endpoint evaluates inert intent only. It never submits, routes, or executes an order.</p><button type="button" className="btn" onClick={runTest}>Run test</button>{testResult && <div className="notice" role="status">{testResult}</div>}
   </section>
   <section className="panel"><h2>Advisory boundary</h2><p>Account onboarding begins when you create an agent. <Link to="/auth/sign-in/social/google">Sign in with Google</Link>.</p><div className="notice">Sentry provides informational, advisory assessments only. It is not investment advice and does not guarantee safety, suitability, accuracy, or outcomes. Sentry does not place, route, or execute orders and does not hold funds or assets. The calling agent/operator independently decides whether to act.</div>{message && <p role="alert">{message}</p>}</section>
  </div>
 </div>;
}
