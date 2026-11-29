"use client";
import { useEffect, useState } from "react";

const T = {
  ar: { title:"حسابي", login:"تسجيل الدخول", signup:"إنشاء حساب", logout:"تسجيل الخروج", forgot:"نسيت كلمة المرور؟", email:"البريد الإلكتروني", password:"كلمة المرور", fullName:"الاسم الكامل", phone:"الهاتف", country:"الدولة", dob:"تاريخ الميلاد", details:"تفاصيل إضافية", save:"حفظ", sendReset:"إرسال رابط إعادة التعيين", resetSent:"إذا كان البريد موجودًا تم إرسال الرابط.", create:"إنشاء", myBookings:"حجوزاتي", noBookings:"لا توجد حجوزات بعد.", loading:"جارٍ التحميل...", profile:"الملف الشخصي", authNeeded:"سجّل الدخول لإدارة حسابك وحجوزاتك.", avatar:"الصورة الشخصية", passport:"صورة الجواز/الهوية", upload:"رفع", uploaded:"تم الرفع" },
  en: { title:"My Account", login:"Login", signup:"Create account", logout:"Logout", forgot:"Forgot password?", email:"Email", password:"Password", fullName:"Full name", phone:"Phone", country:"Country", dob:"Date of birth", details:"Additional details", save:"Save", sendReset:"Send reset link", resetSent:"If the email exists, a reset link was sent.", create:"Create", myBookings:"My bookings", noBookings:"No bookings yet.", loading:"Loading...", profile:"Profile", authNeeded:"Sign in to manage your account and bookings.", avatar:"Profile photo", passport:"Passport/ID image", upload:"Upload", uploaded:"Uploaded" },
};
function t(lang,k){ return (T[lang]||T.en)[k] || T.en[k] || k; }

export default function AccountClient({ lang }) {
  const tr = (k)=>t(lang,k);
  const [me,setMe]=useState(null);
  const [loading,setLoading]=useState(true);
  const [mode,setMode]=useState("login");
  const [msg,setMsg]=useState("");
  const [bookings,setBookings]=useState([]);
  const [claim,setClaim]=useState({reference:"",email:""});
  const [claimMsg,setClaimMsg]=useState("");
  const [form,setForm]=useState({email:"",password:"",fullName:"",phone:"",country:"",dateOfBirth:"",details:""});

  async function load(){
    setLoading(true);
    const r=await fetch("/api/auth/me",{cache:"no-store"}); const d=await r.json();
    setMe(d.customer||null);
    if(d.customer){
      setForm(f=>({...f,email:d.customer.email||"",fullName:d.customer.fullName||"",phone:d.customer.phone||"",country:d.customer.country||"",dateOfBirth:d.customer.dateOfBirth||"",details:d.customer.details||""}));
      const br=await fetch("/api/auth/bookings",{cache:"no-store"}); const bd=await br.json();
      setBookings(bd.bookings||[]);
    } else { setBookings([]); }
    setLoading(false);
  }
  useEffect(()=>{ load(); },[]);

  async function submit(e){
    e.preventDefault(); setMsg("");
    const url = mode==="signup"?"/api/auth/signup":mode==="forgot"?"/api/auth/forgot-password":"/api/auth/login";
    const payload = mode==="signup"?{email:form.email,password:form.password,fullName:form.fullName,phone:form.phone,country:form.country,dateOfBirth:form.dateOfBirth||null}
      : mode==="forgot"?{email:form.email,locale:lang}
      : {email:form.email,password:form.password};
    const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const d=await r.json().catch(()=>({}));
    if(!r.ok){ setMsg(d.error||"error"); return; }
    if(mode==="forgot"){ setMsg(tr("resetSent")); return; }
    if(d.needsEmailConfirmation){ setMsg("Check your email to confirm your account."); return; }
    await load();
  }

  async function saveProfile(e){
    e.preventDefault(); setMsg("");
    const r=await fetch("/api/auth/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({fullName:form.fullName,phone:form.phone,country:form.country,dateOfBirth:form.dateOfBirth||null,details:form.details})});
    const d=await r.json().catch(()=>({}));
    if(!r.ok){ setMsg(d.error||"error"); return; }
    setMe(d.customer); setMsg("Saved");
  }
  async function uploadFile(kind, file){
    if(!file) return;
    setMsg("");
    const fd = new FormData(); fd.append("file", file);
    const r = await fetch(kind==="avatar"?"/api/auth/profile/avatar":"/api/auth/profile/passport", { method:"POST", body: fd });
    const d = await r.json().catch(()=>({}));
    if(!r.ok){ setMsg(d.error||"upload_failed"); return; }
    setMe(d.customer); setMsg(tr("uploaded"));
  }
  async function logout(){ await fetch("/api/auth/logout",{method:"POST"}); await load(); }

  const box={maxWidth:920,margin:"40px auto",padding:"0 16px"};
  const card={background:"#fff",border:"1px solid #e5e7eb",borderRadius:16,padding:20,marginBottom:16};
  const input={width:"100%",padding:"10px 12px",border:"1px solid #d1d5db",borderRadius:10,marginTop:6,marginBottom:12};
  const btn={padding:"10px 14px",borderRadius:10,border:0,background:"#0f766e",color:"#fff",cursor:"pointer"};

  if(loading) return <main style={box}><div style={card}>{tr("loading")}</div></main>;
  return <main style={box} dir={lang==="ar"?"rtl":"ltr"}>
    <h1 style={{fontSize:32,marginBottom:16}}>{tr("title")}</h1>
    {!me ? <>
      <div style={card}>
        <p style={{marginBottom:16,color:"#475569"}}>{tr("authNeeded")}</p>
        <div style={{display:"flex",gap:8,marginBottom:16}}>
          {["login","signup","forgot"].map(m=><button key={m} onClick={()=>setMode(m)} style={{...btn,background:mode===m?"#0f766e":"#e2e8f0",color:mode===m?"#fff":"#0f172a"}}>{m==="login"?tr("login"):m==="signup"?tr("signup"):tr("forgot")}</button>)}
        </div>
        <form onSubmit={submit}>
          {mode==="signup" && <><label>{tr("fullName")}<input style={input} value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})} /></label>
          <label>{tr("phone")}<input style={input} value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} /></label>
          <label>{tr("country")}<input style={input} value={form.country} onChange={e=>setForm({...form,country:e.target.value})} /></label>
          <label>{tr("dob")}<input style={input} type="date" value={form.dateOfBirth||""} onChange={e=>setForm({...form,dateOfBirth:e.target.value})} /></label></>}
          <label>{tr("email")}<input style={input} type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} /></label>
          {mode!=="forgot" && <label>{tr("password")}<input style={input} type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} /></label>}
          {msg && <p style={{color:"#b91c1c"}}>{msg}</p>}
          <button style={btn} type="submit">{mode==="signup"?tr("create"):mode==="forgot"?tr("sendReset"):tr("login")}</button>
        </form>
      </div>
    </> : <>
      <div style={card}>
        <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center"}}>
          <div><strong>{me.fullName||me.email}</strong><div style={{color:"#64748b"}}>{me.email}</div></div>
          <button style={{...btn,background:"#334155"}} onClick={logout}>{tr("logout")}</button>
        </div>
      </div>
      <div style={card}>
        <h2 style={{fontSize:22,marginBottom:12}}>{tr("profile")}</h2>
        <div style={{display:"flex",gap:16,flexWrap:"wrap",marginBottom:16}}>
          <div style={{flex:"1 1 260px"}}>
            <div style={{fontWeight:600,marginBottom:6}}>{tr("avatar")}</div>
            {me.avatarUrl ? <img src={me.avatarUrl} alt="avatar" style={{width:88,height:88,objectFit:"cover",borderRadius:"50%",border:"1px solid #e2e8f0",marginBottom:8}}/> : null}
            <input type="file" accept="image/*" onChange={e=>uploadFile("avatar", e.target.files?.[0])} />
          </div>
          <div style={{flex:"1 1 260px"}}>
            <div style={{fontWeight:600,marginBottom:6}}>{tr("passport")}</div>
            <div style={{fontSize:13,color:"#64748b",marginBottom:8}}>{me.passportImageUrl ? "Uploaded" : "-"}</div>
            <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
              <input type="file" accept="image/*,application/pdf" onChange={e=>uploadFile("passport", e.target.files?.[0])} />
              {me.passportImageUrl ? <button type="button" style={{...btn,background:"#334155",padding:"8px 10px"}} onClick={async()=>{const r=await fetch('/api/auth/profile/passport',{cache:'no-store'});const d=await r.json().catch(()=>({})); if(r.ok&&d.signedUrl) window.open(d.signedUrl,'_blank','noopener'); else setMsg(d.error||'download_failed');}}>View</button> : null}
            </div>
          </div>
        </div>
        <form onSubmit={saveProfile}>
          <label>{tr("fullName")}<input style={input} value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})} /></label>
          <label>{tr("phone")}<input style={input} value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} /></label>
          <label>{tr("country")}<input style={input} value={form.country} onChange={e=>setForm({...form,country:e.target.value})} /></label>
          <label>{tr("dob")}<input style={input} type="date" value={form.dateOfBirth||""} onChange={e=>setForm({...form,dateOfBirth:e.target.value})} /></label>
          <label>{tr("details")}<textarea style={{...input,minHeight:90}} value={form.details} onChange={e=>setForm({...form,details:e.target.value})} /></label>
          {msg && <p style={{color:"#0f766e"}}>{msg}</p>}
          <button style={btn} type="submit">{tr("save")}</button>
        </form>
      </div>
      <div style={card}>
        <h2 style={{fontSize:22,marginBottom:12}}>{tr("myBookings")}</h2>
        <form onSubmit={async(e)=>{e.preventDefault(); setClaimMsg(""); const r=await fetch('/api/auth/bookings/claim',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(claim)}); const d=await r.json().catch(()=>({})); if(!r.ok){setClaimMsg(d.error||'error'); return;} setClaimMsg('Linked'); setClaim({reference:'',email:''}); await load();}} style={{display:'grid',gap:8,marginBottom:14}}>
          <div style={{fontWeight:600}}>Link existing booking</div>
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            <input style={{...input,margin:0,flex:'1 1 180px'}} placeholder="ZW-XXXXXX" value={claim.reference} onChange={e=>setClaim({...claim,reference:e.target.value})} />
            <input style={{...input,margin:0,flex:'1 1 220px'}} placeholder={tr("email")} value={claim.email} onChange={e=>setClaim({...claim,email:e.target.value})} />
            <button style={btn} type="submit">Link</button>
          </div>
          {claimMsg && <div style={{color:claimMsg==='Linked'?'#0f766e':'#b91c1c'}}>{claimMsg}</div>}
        </form>
        {bookings.length===0 ? <p>{tr("noBookings")}</p> : <div style={{display:"grid",gap:10}}>
          {bookings.map(b=><div key={b.reference} style={{border:"1px solid #e2e8f0",borderRadius:12,padding:12}}>
            <strong>{b.reference}</strong> — {b.status}<div style={{color:"#475569"}}>{b.slug}</div>
            <div style={{color:"#475569"}}>{b.checkIn||b.tripDate} {b.checkOut?`→ ${b.checkOut}`:""} · {b.total} {b.currency}</div>
          </div>)}
        </div>}
      </div>
    </>}
  </main>;
}
