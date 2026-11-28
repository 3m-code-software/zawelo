"use client";
import { useState } from "react";
import { createClient } from "@supabase/supabase-js";

function getSb(){
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url || !key) return null;
  return createClient(url, key);
}

export default function ResetPasswordClient({ lang }) {
  const [password,setPassword]=useState("");
  const [msg,setMsg]=useState("");
  const [busy,setBusy]=useState(false);
  const ar = lang==="ar";
  async function submit(e){
    e.preventDefault(); setBusy(true); setMsg("");
    const r=await fetch("/api/auth/reset-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});
    const d=await r.json().catch(()=>({}));
    setBusy(false);
    if(!r.ok){ setMsg(d.error||"error"); return; }
    setMsg(ar?"تم تحديث كلمة المرور":"Password updated");
  }
  return <main style={{maxWidth:640,margin:"40px auto",padding:"0 16px"}} dir={ar?"rtl":"ltr"}>
    <div style={{background:"#fff",border:"1px solid #e5e7eb",borderRadius:16,padding:20}}>
      <h1 style={{fontSize:28,marginBottom:12}}>{ar?"إعادة تعيين كلمة المرور":"Reset password"}</h1>
      <p style={{color:"#475569",marginBottom:16}}>{ar?"افتح هذه الصفحة من رابط البريد الإلكتروني ثم أدخل كلمة مرور جديدة.":"Open this page from the email link, then enter a new password."}</p>
      <form onSubmit={submit}>
        <label>{ar?"كلمة المرور الجديدة":"New password"}<input type="password" value={password} onChange={e=>setPassword(e.target.value)} style={{width:"100%",padding:"10px 12px",border:"1px solid #d1d5db",borderRadius:10,marginTop:6,marginBottom:12}} /></label>
        {msg && <p>{msg}</p>}
        <button disabled={busy} style={{padding:"10px 14px",borderRadius:10,border:0,background:"#0f766e",color:"#fff"}}>{ar?"حفظ":"Save"}</button>
      </form>
    </div>
  </main>;
}
