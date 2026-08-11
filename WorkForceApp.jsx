import { useState, useMemo, useRef, useCallback } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const FONT = "'Plus Jakarta Sans', sans-serif";
const C = {
  navy:"#1d4ed8", navyD:"#1e40af", navyL:"#eff6ff",
  green:"#059669", greenL:"#f0fdf4",
  red:"#dc2626",   redL:"#fef2f2",
  amber:"#d97706", amberL:"#fffbeb",
  purple:"#7c3aed",purpleL:"#f5f3ff",
  slate:"#64748b", slateL:"#f8fafc",
  border:"#e2e8f0", text:"#0f172a", textS:"#475569", textXS:"#94a3b8",
  white:"#fff",    bg:"#f1f5f9",
};

const LEAVE_TYPES = [
  { id:"AL", label:"Annual Leave",        short:"Annual",    icon:"🌴", color:C.navy,   bg:C.navyL   },
  { id:"SL", label:"Sick Leave",          short:"Sick",      icon:"🩺", color:C.green,  bg:C.greenL  },
  { id:"ML", label:"Maternity/Paternity", short:"Mat/Pat",   icon:"👶", color:C.purple, bg:C.purpleL },
  { id:"EL", label:"Emergency Leave",     short:"Emergency", icon:"🚨", color:C.red,    bg:C.redL    },
  { id:"UL", label:"Unpaid Leave",        short:"Unpaid",    icon:"📋", color:C.slate,  bg:C.slateL  },
  { id:"PH", label:"Public Holiday",      short:"Public Hol",icon:"🎉", color:C.amber,  bg:C.amberL  },
];

const ACCRUAL_LABEL = { monthly:"Monthly", annually:"Annual Lump Sum", hours:"Per Hour Worked", manual:"As Needed" };
const CONTRACT_COLORS = [C.navy,"#0891b2",C.purple,C.red,C.amber,C.green,"#0d9488","#9333ea","#c2410c"];

// ─── SEED DATA ────────────────────────────────────────────────────────────────
const initContracts = {
  SEIU:{ id:"SEIU", name:"SEIU",           fullName:"Service Employees International Union", color:C.navy,   autoAccrue:true  },
  C2:  { id:"C2",   name:"Part-Time",      fullName:"Part-Time Contract (20h/week)",         color:"#0891b2",autoAccrue:true  },
  C3:  { id:"C3",   name:"Fixed-Term",     fullName:"Contract / Fixed-Term",                 color:C.purple, autoAccrue:false },
  C4:  { id:"C4",   name:"Probationary",   fullName:"Probationary Contract",                 color:C.red,    autoAccrue:false },
  C5:  { id:"C5",   name:"Casual",         fullName:"Casual / On-Call Contract",             color:C.amber,  autoAccrue:true  },
  C6:  { id:"C6",   name:"Senior Exec",    fullName:"Senior Executive Contract",             color:C.green,  autoAccrue:true  },
};

const makeDefaultBank = () => ({
  AL:{ accrualType:"monthly",  rate:1.75, balance:14, used:0, max:21  },
  SL:{ accrualType:"annually", rate:14,   balance:14, used:0, max:14  },
  ML:{ accrualType:"annually", rate:90,   balance:90, used:0, max:90  },
  EL:{ accrualType:"annually", rate:5,    balance:5,  used:0, max:5   },
  UL:{ accrualType:"manual",   rate:0,    balance:0,  used:0, max:null},
  PH:{ accrualType:"annually", rate:13,   balance:13, used:0, max:13  },
});

const initBanks = {
  SEIU:{ AL:{accrualType:"monthly", rate:1.75,balance:14,used:3,max:21},SL:{accrualType:"annually",rate:14,balance:10,used:4,max:14},ML:{accrualType:"annually",rate:90,balance:90,used:0,max:90},EL:{accrualType:"annually",rate:5,balance:5,used:0,max:5},UL:{accrualType:"manual",rate:0,balance:0,used:0,max:null},PH:{accrualType:"annually",rate:13,balance:13,used:2,max:13}},
  C2:  { AL:{accrualType:"hours",   rate:0.5, balance:8, used:2,max:14},SL:{accrualType:"annually",rate:7, balance:6, used:1,max:7 },ML:{accrualType:"annually",rate:60,balance:60,used:0,max:60},EL:{accrualType:"annually",rate:3,balance:3,used:0,max:3},UL:{accrualType:"manual",rate:0,balance:0,used:0,max:null},PH:{accrualType:"annually",rate:13,balance:11,used:0,max:13}},
  C3:  { AL:{accrualType:"monthly", rate:1.25,balance:7.5,used:1,max:15},SL:{accrualType:"annually",rate:10,balance:8,used:2,max:10},ML:{accrualType:"annually",rate:30,balance:30,used:0,max:30},EL:{accrualType:"annually",rate:3,balance:2,used:1,max:3},UL:{accrualType:"manual",rate:0,balance:0,used:0,max:null},PH:{accrualType:"annually",rate:13,balance:9,used:0,max:13}},
  C4:  { AL:{accrualType:"monthly", rate:0.75,balance:4.5,used:0,max:9 },SL:{accrualType:"annually",rate:7, balance:5, used:2,max:7 },ML:{accrualType:"annually",rate:14,balance:14,used:0,max:14},EL:{accrualType:"annually",rate:2,balance:2,used:0,max:2},UL:{accrualType:"manual",rate:0,balance:0,used:0,max:null},PH:{accrualType:"annually",rate:13,balance:13,used:0,max:13}},
  C5:  { AL:{accrualType:"hours",   rate:0.2, balance:3.5,used:0,max:10},SL:{accrualType:"annually",rate:5, balance:4, used:1,max:5 },ML:{accrualType:"annually",rate:14,balance:14,used:0,max:14},EL:{accrualType:"annually",rate:2,balance:2,used:0,max:2},UL:{accrualType:"manual",rate:0,balance:0,used:0,max:null},PH:{accrualType:"annually",rate:13,balance:13,used:0,max:13}},
  C6:  { AL:{accrualType:"monthly", rate:2.5, balance:22, used:8,max:30},SL:{accrualType:"annually",rate:21,balance:18,used:3,max:21},ML:{accrualType:"annually",rate:120,balance:120,used:0,max:120},EL:{accrualType:"annually",rate:7,balance:7,used:0,max:7},UL:{accrualType:"manual",rate:0,balance:0,used:0,max:null},PH:{accrualType:"annually",rate:13,balance:11,used:0,max:13}},
};

const initEmployees = [
  { id:"EMP-0042", name:"Aisha Reyes",    dept:"Operations", role:"Senior Associate",  contractId:"SEIU", email:"a.reyes@company.com",   startDate:"2021-03-12", status:"Active",   initials:"AR", hoursPerPeriod:80 },
  { id:"EMP-0043", name:"James Nakamura", dept:"Engineering",role:"Software Engineer", contractId:"C2",   email:"j.nakamura@company.com", startDate:"2022-07-01", status:"Active",   initials:"JN", hoursPerPeriod:40 },
  { id:"EMP-0044", name:"Sofia Mendes",   dept:"HR",         role:"HR Coordinator",    contractId:"C6",   email:"s.mendes@company.com",   startDate:"2019-11-15", status:"Active",   initials:"SM", hoursPerPeriod:80 },
  { id:"EMP-0045", name:"David Okafor",   dept:"Finance",    role:"Analyst",           contractId:"C3",   email:"d.okafor@company.com",   startDate:"2023-02-20", status:"Inactive", initials:"DO", hoursPerPeriod:80 },
];

// First pay period start date (Monday)
const FIRST_PAY_PERIOD = new Date("2026-01-12");

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const fmt    = n => typeof n==="number" ? n.toFixed(2) : n;
const fmtD   = n => typeof n==="number" ? +n.toFixed(2) : 0;
const genId  = () => "EMP-" + String(Math.floor(1000+Math.random()*9000));
const initials = name => name.split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2);

function getPayPeriodLabel(n) {
  const start = new Date(FIRST_PAY_PERIOD);
  start.setDate(start.getDate() + (n-1)*14);
  const end = new Date(start); end.setDate(end.getDate()+13);
  const opts = { month:"short", day:"numeric" };
  return `PP${n}: ${start.toLocaleDateString("en-US",opts)} – ${end.toLocaleDateString("en-US",opts)}, ${end.getFullYear()}`;
}

function getCurrentPayPeriod() {
  const now = new Date();
  const diff = Math.floor((now - FIRST_PAY_PERIOD) / (14*24*3600*1000));
  return Math.max(1, diff+1);
}

// Bi-weekly accrual rate from monthly/annual rate
function biweeklyAccrual(b) {
  if (b.accrualType === "monthly")  return fmtD(b.rate * 12 / 26);
  if (b.accrualType === "annually") return fmtD(b.rate / 26);
  if (b.accrualType === "hours")    return null; // hours-based uses hours per period
  return 0;
}

// ─── SHARED UI PRIMITIVES ─────────────────────────────────────────────────────
function Avatar({ name, initials:ini, size=32, color=C.navy }) {
  return (
    <div style={{ width:size, height:size, borderRadius:"50%", background:`linear-gradient(135deg,${color},${color}99)`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:size*.35, fontWeight:700, color:"#fff", flexShrink:0 }}>
      {ini || initials(name||"?")}
    </div>
  );
}

function Btn({ children, onClick, variant="primary", size="md", disabled=false, type="button", style:sx={} }) {
  const v = { primary:{bg:C.navy,color:"#fff",border:"none"}, secondary:{bg:"#f1f5f9",color:C.textS,border:`1px solid ${C.border}`}, danger:{bg:C.redL,color:C.red,border:`1px solid #fecaca`}, success:{bg:C.greenL,color:C.green,border:`1px solid #bbf7d0`}, warning:{bg:C.amberL,color:C.amber,border:`1px solid #fde68a`} }[variant];
  const p = { sm:"5px 12px", md:"9px 18px", lg:"11px 26px" }[size];
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      style={{ background:v.bg, color:v.color, border:v.border, borderRadius:8, padding:p, fontSize:13, fontWeight:700, fontFamily:FONT, cursor:disabled?"not-allowed":"pointer", opacity:disabled?.5:1, transition:"all .15s", ...sx }}>
      {children}
    </button>
  );
}

function Badge({ label, color, bg }) {
  return <span style={{ background:bg||`${color}18`, color, border:`1px solid ${color}30`, borderRadius:20, padding:"2px 10px", fontSize:11, fontWeight:700 }}>{label}</span>;
}

function StatusBadge({ s }) {
  return s==="Active"
    ? <Badge label="● Active"   color={C.green} bg={C.greenL} />
    : <Badge label="○ Inactive" color={C.slate} bg="#f1f5f9"  />;
}

function Pill({ children, color=C.navy }) {
  return <span style={{ background:`${color}14`, color, border:`1px solid ${color}30`, borderRadius:6, padding:"3px 9px", fontSize:11, fontWeight:700 }}>{children}</span>;
}

function Input({ label, value, onChange, type="text", placeholder="", required=false, hint="" }) {
  return (
    <div style={{ marginBottom:14 }}>
      {label && <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>{label}{required&&<span style={{color:C.red}}> *</span>}</label>}
      <input type={type} value={value} onChange={onChange} placeholder={placeholder}
        style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text, background:C.white }} />
      {hint && <div style={{ fontSize:11, color:C.textXS, marginTop:4 }}>{hint}</div>}
    </div>
  );
}

function Select({ label, value, onChange, options, required=false }) {
  return (
    <div style={{ marginBottom:14 }}>
      {label && <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>{label}{required&&<span style={{color:C.red}}> *</span>}</label>}
      <select value={value} onChange={onChange}
        style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text, background:C.white }}>
        {options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function Modal({ title, subtitle, onClose, children, width=580 }) {
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(15,23,42,.5)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}
      onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div style={{ background:C.white, borderRadius:14, width:"100%", maxWidth:width, maxHeight:"92vh", overflowY:"auto", boxShadow:"0 24px 64px rgba(0,0,0,.2)", animation:"modalIn .2s ease" }}>
        <div style={{ padding:"20px 24px 16px", borderBottom:`1px solid ${C.border}`, display:"flex", justifyContent:"space-between", alignItems:"flex-start", position:"sticky", top:0, background:C.white, zIndex:1 }}>
          <div>
            <div style={{ fontSize:17, fontWeight:800, color:C.text, letterSpacing:-.3 }}>{title}</div>
            {subtitle && <div style={{ fontSize:12, color:C.slate, marginTop:3 }}>{subtitle}</div>}
          </div>
          <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", fontSize:18, color:C.textXS, padding:"0 4px" }}>✕</button>
        </div>
        <div style={{ padding:"20px 24px 24px" }}>{children}</div>
      </div>
    </div>
  );
}

function Alert({ type="info", children }) {
  const map = { success:{bg:C.greenL,color:C.green,border:"#bbf7d0",icon:"✓"}, error:{bg:C.redL,color:C.red,border:"#fecaca",icon:"⚠"}, info:{bg:C.navyL,color:C.navy,border:"#bfdbfe",icon:"ℹ"}, warning:{bg:C.amberL,color:C.amber,border:"#fde68a",icon:"⚠"} };
  const s = map[type]||map.info;
  return (
    <div style={{ background:s.bg, border:`1px solid ${s.border}`, borderRadius:8, padding:"10px 14px", color:s.color, fontSize:13, display:"flex", gap:8, alignItems:"flex-start", marginBottom:14 }}>
      <span>{s.icon}</span><span>{children}</span>
    </div>
  );
}

// ─── TOP NAV ──────────────────────────────────────────────────────────────────
function TopNav({ role, setRole, user }) {
  return (
    <div style={{ background:C.white, borderBottom:`1px solid ${C.border}`, height:56, display:"flex", alignItems:"center", padding:"0 24px", gap:16, position:"sticky", top:0, zIndex:200, boxShadow:"0 1px 0 #e2e8f0" }}>
      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
        <div style={{ width:30, height:30, borderRadius:8, background:"linear-gradient(135deg,#1d4ed8,#3b82f6)", display:"flex", alignItems:"center", justifyContent:"center" }}>
          <span style={{ color:"#fff", fontSize:14, fontWeight:800 }}>W</span>
        </div>
        <span style={{ fontWeight:800, fontSize:15, color:C.text, letterSpacing:-.4 }}>WorkForce</span>
        <span style={{ background:C.navyL, color:C.navy, fontSize:9, fontWeight:700, borderRadius:4, padding:"2px 6px", letterSpacing:.5 }}>HCM</span>
      </div>
      <div style={{ flex:1 }} />
      <div style={{ display:"flex", background:"#f1f5f9", borderRadius:8, padding:3, gap:2 }}>
        {["Admin","Employee"].map(r=>(
          <button key={r} onClick={()=>setRole(r)}
            style={{ background:role===r?C.white:"transparent", border:role===r?`1px solid ${C.border}`:"none", borderRadius:6, padding:"5px 14px", fontSize:12, fontWeight:700, color:role===r?C.navy:C.slate, cursor:"pointer", fontFamily:FONT, boxShadow:role===r?"0 1px 3px rgba(0,0,0,.08)":"none" }}>
            {r==="Admin"?"🛡 Admin":"👤 Employee"}
          </button>
        ))}
      </div>
      <div style={{ width:1, height:24, background:C.border }} />
      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
        <Avatar name={user.name} initials={user.initials} size={32} color={role==="Admin"?C.navy:C.green} />
        <div>
          <div style={{ fontSize:12, fontWeight:700, color:C.text }}>{user.name}</div>
          <div style={{ fontSize:10, color:C.textXS }}>{role==="Admin"?"HR Administrator":user.dept}</div>
        </div>
      </div>
    </div>
  );
}

// ─── ADMIN SIDEBAR ────────────────────────────────────────────────────────────
const ADMIN_NAV = [
  { id:"overview",  icon:"⊟",  label:"Overview"           },
  { id:"import",    icon:"⬆",  label:"Import Employees",  badge:"new" },
  { id:"employees", icon:"👥", label:"Employees"          },
  { id:"payperiod", icon:"💰", label:"Pay Period",        badge:"run" },
  { id:"export",    icon:"⬇",  label:"Export Reports"     },
  { id:"cases",     icon:"📁", label:"Long Leave Cases"   },
  { id:"loa",       icon:"🏥", label:"Leave of Absence"  },
  { id:"contracts", icon:"📄", label:"Contracts"          },
  { id:"banks",     icon:"🏦", label:"Leave Banks"        },
  { id:"assign",    icon:"🔗", label:"Assign Banks"       },
];


// ─── LONG LEAVE CASES ────────────────────────────────────────────────────────

const CASE_CATEGORIES = [
  { id:"medical",   label:"Medical Leave",         icon:"🏥", color:"#dc2626", bg:"#fef2f2"  },
  { id:"maternity", label:"Maternity/Paternity",   icon:"👶", color:"#7c3aed", bg:"#f5f3ff"  },
  { id:"fmla",      label:"FMLA",                  icon:"⚕️", color:"#0891b2", bg:"#ecfeff"  },
  { id:"injury",    label:"Work Injury",           icon:"🦺", color:"#d97706", bg:"#fffbeb"  },
  { id:"mental",    label:"Mental Health",         icon:"🧠", color:"#059669", bg:"#f0fdf4"  },
  { id:"personal",  label:"Extended Personal",     icon:"👤", color:"#64748b", bg:"#f8fafc"  },
  { id:"military",  label:"Military Duty",         icon:"🎖️", color:"#92400e", bg:"#fef3c7"  },
  { id:"other",     label:"Other",                 icon:"📋", color:"#475569", bg:"#f1f5f9"  },
];

const CASE_PRIORITY = [
  { id:"urgent",  label:"Urgent",  color:"#dc2626", bg:"#fef2f2" },
  { id:"high",    label:"High",    color:"#d97706", bg:"#fffbeb" },
  { id:"normal",  label:"Normal",  color:"#1d4ed8", bg:"#eff6ff" },
  { id:"low",     label:"Low",     color:"#64748b", bg:"#f8fafc" },
];

const NOTE_TYPES = [
  { id:"update",   label:"Status Update",  icon:"📝" },
  { id:"medical",  label:"Medical Note",   icon:"🩺" },
  { id:"hr",       label:"HR Note",        icon:"💼" },
  { id:"legal",    label:"Legal/Compliance",icon:"⚖️" },
  { id:"contact",  label:"Employee Contact",icon:"📞" },
];

function genCaseId() {
  return "CASE-" + String(Math.floor(10000 + Math.random()*90000));
}

function CasesPage({ employees, contracts, caseRecords, setCaseRecords }) {
  const [cases, setCases] = [caseRecords, setCaseRecords];

  const [tab,          setTab]         = useState("open");     // open | closed | all
  const [showModal,    setShowModal]   = useState(false);
  const [editCase,     setEditCase]    = useState(null);
  const [activeCase,   setActiveCase]  = useState(null);       // detail view
  const [noteModal,    setNoteModal]   = useState(false);
  const [closeModal,   setCloseModal]  = useState(false);
  const [filterCat,    setFilterCat]   = useState("all");
  const [search,       setSearch]      = useState("");

  const emptyForm = {
    empId:"", category:"medical", priority:"normal", title:"",
    description:"", startDate:"", expectedReturn:"", assignedTo:[],
  };
  const [form,   setForm]   = useState(emptyForm);
  const [formErr,setFormErr]= useState("");

  const emptyNote = { type:"update", text:"" };
  const [noteForm, setNoteForm] = useState(emptyNote);

  const emptyClose = { actualReturn:"", resolution:"" };
  const [closeForm, setCloseForm] = useState(emptyClose);

  // ── Computed lists ──
  const filtered = cases.filter(c => {
    if (tab === "open"   && c.status !== "open")   return false;
    if (tab === "closed" && c.status !== "closed") return false;
    if (filterCat !== "all" && c.category !== filterCat) return false;
    if (search && !c.title.toLowerCase().includes(search.toLowerCase()) &&
        !c.id.toLowerCase().includes(search.toLowerCase()) &&
        !(employees.find(e=>e.id===c.empId)?.name||"").toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

  const openCount   = cases.filter(c=>c.status==="open").length;
  const closedCount = cases.filter(c=>c.status==="closed").length;

  // ── Handlers ──
  function openNew() {
    setEditCase(null); setForm(emptyForm); setFormErr(""); setShowModal(true);
  }
  function openEdit(c) {
    setEditCase(c);
    setForm({ empId:c.empId, category:c.category, priority:c.priority, title:c.title,
      description:c.description, startDate:c.startDate, expectedReturn:c.expectedReturn||"", assignedTo:[...c.assignedTo] });
    setFormErr(""); setShowModal(true);
  }

  function handleSave() {
    if (!form.empId)    return setFormErr("Select an employee.");
    if (!form.title.trim()) return setFormErr("Case title is required.");
    if (!form.startDate)    return setFormErr("Start date is required.");
    if (editCase) {
      setCases(prev => prev.map(c => c.id===editCase.id ? { ...c, ...form } : c));
      if (activeCase?.id === editCase.id) setActiveCase(prev => ({ ...prev, ...form }));
    } else {
      const newCase = { id:genCaseId(), ...form, status:"open", notes:[],
        createdAt:new Date().toISOString().split("T")[0], createdBy:"Sofia Mendes", actualReturn:"" };
      setCases(prev => [newCase, ...prev]);
    }
    setShowModal(false);
  }

  function handleAddNote() {
    if (!noteForm.text.trim()) return;
    const note = { id:Date.now(), type:noteForm.type, author:"Sofia Mendes",
      date:new Date().toISOString().split("T")[0], text:noteForm.text };
    setCases(prev => prev.map(c => c.id===activeCase.id ? { ...c, notes:[...c.notes, note] } : c));
    setActiveCase(prev => ({ ...prev, notes:[...prev.notes, note] }));
    setNoteForm(emptyNote); setNoteModal(false);
  }

  function handleCloseCase() {
    const updated = { status:"closed", actualReturn:closeForm.actualReturn };
    if (closeForm.resolution.trim()) {
      const note = { id:Date.now(), type:"update", author:"Sofia Mendes",
        date:new Date().toISOString().split("T")[0], text:"Case closed. " + closeForm.resolution };
      setCases(prev => prev.map(c => c.id===activeCase.id ? { ...c, ...updated, notes:[...c.notes, note] } : c));
      setActiveCase(prev => ({ ...prev, ...updated, notes:[...prev.notes, note] }));
    } else {
      setCases(prev => prev.map(c => c.id===activeCase.id ? { ...c, ...updated } : c));
      setActiveCase(prev => ({ ...prev, ...updated }));
    }
    setCloseForm(emptyClose); setCloseModal(false);
  }

  function handleReopenCase(id) {
    setCases(prev => prev.map(c => c.id===id ? { ...c, status:"open", actualReturn:"" } : c));
    if (activeCase?.id === id) setActiveCase(prev => ({ ...prev, status:"open", actualReturn:"" }));
  }

  function handleDeleteCase(id) {
    setCases(prev => prev.filter(c => c.id !== id));
    if (activeCase?.id === id) setActiveCase(null);
  }

  function toggleAssignee(empId) {
    setForm(prev => ({
      ...prev,
      assignedTo: prev.assignedTo.includes(empId)
        ? prev.assignedTo.filter(id => id !== empId)
        : [...prev.assignedTo, empId],
    }));
  }

  const fForm = v => e => setForm(p => ({ ...p, ...v(e.target.value) }));
  const hrStaff = employees.filter(e => e.status==="Active");

  // Live case for detail (sync from cases array)
  const liveActive = activeCase ? cases.find(c=>c.id===activeCase.id) : null;

  return (
    <div style={{ animation:"slideIn .25s ease" }}>

      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:18 }}>
        <div>
          <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>Long Leave Cases</div>
          <div style={{ fontSize:13, color:C.slate }}>Track, manage and assign staff to extended leave cases</div>
        </div>
        <Btn onClick={openNew}>+ New Case</Btn>
      </div>

      {/* KPI strip */}
      <div style={{ display:"flex", gap:12, marginBottom:18 }}>
        {[
          { label:"Open Cases",   val:openCount,   color:C.navy,  bg:C.navyL  },
          { label:"Closed Cases", val:closedCount, color:C.green, bg:C.greenL },
          { label:"Total",        val:cases.length,color:C.slate, bg:"#f1f5f9"},
          { label:"Urgent / High",val:cases.filter(c=>c.status==="open"&&(c.priority==="urgent"||c.priority==="high")).length, color:"#dc2626", bg:"#fef2f2"},
        ].map(k=>(
          <div key={k.label} style={{ background:k.bg, border:`1px solid ${k.color}25`, borderRadius:10, padding:"10px 18px", display:"flex", gap:12, alignItems:"center" }}>
            <div style={{ fontSize:22, fontWeight:800, color:k.color }}>{k.val}</div>
            <div style={{ fontSize:11, color:k.color, fontWeight:600 }}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs + filters */}
      <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap", alignItems:"center" }}>
        {[{id:"open",label:`Open (${openCount})`},{id:"closed",label:`Closed (${closedCount})`},{id:"all",label:`All (${cases.length})`}].map(t=>(
          <div key={t.id} onClick={()=>setTab(t.id)}
            style={{ padding:"7px 18px", borderRadius:8, cursor:"pointer", fontSize:13, fontWeight:700,
              background:tab===t.id?C.navy:C.white, color:tab===t.id?"#fff":C.textS,
              border:`1.5px solid ${tab===t.id?C.navy:C.border}`, transition:"all .15s" }}>
            {t.label}
          </div>
        ))}
        <div style={{ width:1, height:24, background:C.border, margin:"0 4px" }} />
        <select value={filterCat} onChange={e=>setFilterCat(e.target.value)}
          style={{ border:`1.5px solid ${C.border}`, borderRadius:8, padding:"7px 12px", fontSize:12, fontFamily:FONT, color:C.text, background:C.white }}>
          <option value="all">All Categories</option>
          {CASE_CATEGORIES.map(c=><option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
        </select>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search cases…"
          style={{ border:`1.5px solid ${C.border}`, borderRadius:8, padding:"7px 12px", fontSize:12, fontFamily:FONT, color:C.text, background:C.white, width:200 }} />
      </div>

      {/* Main layout: list + detail panel */}
      <div style={{ display:"grid", gridTemplateColumns:liveActive?"1fr 400px":"1fr", gap:16 }}>

        {/* ── Case list ── */}
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {filtered.length===0 && (
            <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"40px", textAlign:"center", color:C.textXS }}>
              No cases found.
            </div>
          )}
          {filtered.map(c=>{
            const emp  = employees.find(e=>e.id===c.empId);
            const ct   = emp ? contracts[emp.contractId] : null;
            const cat  = CASE_CATEGORIES.find(x=>x.id===c.category);
            const pri  = CASE_PRIORITY.find(x=>x.id===c.priority);
            const isSelected = liveActive?.id===c.id;
            const daysOpen = Math.round((new Date()-new Date(c.startDate))/86400000);
            return (
              <div key={c.id} onClick={()=>setActiveCase(cases.find(x=>x.id===c.id))}
                style={{ background:C.white, border:`2px solid ${isSelected?C.navy:C.border}`, borderRadius:12, padding:"16px 18px", cursor:"pointer", transition:"all .15s", boxShadow:isSelected?"0 0 0 3px "+C.navy+"18":"0 1px 3px rgba(0,0,0,.04)" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10, flex:1, minWidth:0 }}>
                    <Avatar name={emp?.name||"?"} initials={emp?.initials||"?"} size={36} color={ct?.color||C.slate} />
                    <div style={{ minWidth:0, flex:1 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:3 }}>
                        <span style={{ fontSize:14, fontWeight:800, color:C.text }}>{c.title}</span>
                        {c.status==="closed" && (
                          <span style={{ background:C.greenL, color:C.green, border:`1px solid #bbf7d0`, borderRadius:20, fontSize:10, fontWeight:700, padding:"1px 8px" }}>✓ Closed</span>
                        )}
                      </div>
                      <div style={{ display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" }}>
                        <span style={{ fontFamily:"monospace", fontSize:10, color:C.textXS }}>{c.id}</span>
                        <span style={{ background:cat?.bg, color:cat?.color, borderRadius:6, fontSize:10, fontWeight:700, padding:"1px 7px" }}>{cat?.icon} {cat?.label}</span>
                        <span style={{ background:pri?.bg, color:pri?.color, borderRadius:6, fontSize:10, fontWeight:700, padding:"1px 7px" }}>{pri?.label}</span>
                        <span style={{ fontSize:10, color:C.textXS }}>{emp?.name} · {emp?.dept}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ flexShrink:0, textAlign:"right" }}>
                    <div style={{ fontSize:11, color:C.textXS, marginBottom:4 }}>
                      {c.status==="open" ? `${daysOpen}d open` : `Closed ${c.actualReturn||""}`}
                    </div>
                    {/* Assignees avatars */}
                    <div style={{ display:"flex", gap:-4, justifyContent:"flex-end" }}>
                      {c.assignedTo.slice(0,3).map(aid=>{
                        const a = employees.find(e=>e.id===aid);
                        return a ? (
                          <div key={aid} title={a.name} style={{ width:24, height:24, borderRadius:"50%", background:`linear-gradient(135deg,${ct?.color||C.navy},${ct?.color||C.navy}88)`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:9, fontWeight:700, color:"#fff", border:"2px solid #fff", marginLeft:-4 }}>
                            {a.initials}
                          </div>
                        ) : null;
                      })}
                      {c.assignedTo.length===0 && <span style={{ fontSize:10, color:C.textXS }}>Unassigned</span>}
                    </div>
                  </div>
                </div>
                {/* Progress / dates */}
                <div style={{ marginTop:12, display:"flex", gap:16, fontSize:11, color:C.slate }}>
                  <span>📅 Start: <strong>{c.startDate}</strong></span>
                  {c.expectedReturn && <span>↩ Expected: <strong>{c.expectedReturn}</strong></span>}
                  {c.status==="open" && c.notes.length>0 && <span>💬 {c.notes.length} note{c.notes.length!==1?"s":""}</span>}
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Case Detail Panel ── */}
        {liveActive && (()=>{
          const c   = liveActive;
          const emp = employees.find(e=>e.id===c.empId);
          const ct  = emp ? contracts[emp.contractId] : null;
          const cat = CASE_CATEGORIES.find(x=>x.id===c.category);
          const pri = CASE_PRIORITY.find(x=>x.id===c.priority);
          const daysOpen = Math.round((new Date()-new Date(c.startDate))/86400000);
          return (
            <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden", boxShadow:"0 2px 8px rgba(0,0,0,.07)", alignSelf:"start", position:"sticky", top:24, maxHeight:"calc(100vh - 120px)", display:"flex", flexDirection:"column" }}>
              {/* Panel header */}
              <div style={{ padding:"16px 18px", borderBottom:`1px solid ${C.border}`, display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexShrink:0 }}>
                <div>
                  <div style={{ fontSize:13, fontWeight:800, color:C.text, marginBottom:4, lineHeight:1.3 }}>{c.title}</div>
                  <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                    <span style={{ fontFamily:"monospace", fontSize:10, color:C.textXS }}>{c.id}</span>
                    <span style={{ background:cat?.bg, color:cat?.color, borderRadius:6, fontSize:10, fontWeight:700, padding:"1px 7px" }}>{cat?.icon} {cat?.label}</span>
                    <span style={{ background:pri?.bg, color:pri?.color, borderRadius:6, fontSize:10, fontWeight:700, padding:"1px 7px" }}>{pri?.label}</span>
                  </div>
                </div>
                <button onClick={()=>setActiveCase(null)} style={{ background:"none", border:"none", cursor:"pointer", color:C.textXS, fontSize:16 }}>✕</button>
              </div>

              <div style={{ overflowY:"auto", flex:1 }}>
                <div style={{ padding:"16px 18px" }}>
                  {/* Employee */}
                  <div style={{ display:"flex", alignItems:"center", gap:10, background:"#f8fafc", borderRadius:10, padding:"10px 12px", marginBottom:14 }}>
                    <Avatar name={emp?.name||"?"} initials={emp?.initials||"?"} size={34} color={ct?.color||C.slate} />
                    <div>
                      <div style={{ fontSize:13, fontWeight:700, color:C.text }}>{emp?.name}</div>
                      <div style={{ fontSize:11, color:C.slate }}>{emp?.role} · {emp?.dept}</div>
                    </div>
                    {c.status==="open"
                      ? <span style={{ marginLeft:"auto", background:C.navyL, color:C.navy, borderRadius:20, fontSize:10, fontWeight:700, padding:"2px 9px" }}>▶ Open · {daysOpen}d</span>
                      : <span style={{ marginLeft:"auto", background:C.greenL, color:C.green, borderRadius:20, fontSize:10, fontWeight:700, padding:"2px 9px" }}>✓ Closed</span>}
                  </div>

                  {/* Dates */}
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:14 }}>
                    {[
                      ["Leave Start",    c.startDate],
                      ["Expected Return",c.expectedReturn||"Not set"],
                      ["Actual Return",  c.actualReturn||"—"],
                      ["Case Opened",    c.createdAt],
                    ].map(([l,v])=>(
                      <div key={l} style={{ background:"#f8fafc", borderRadius:8, padding:"9px 10px" }}>
                        <div style={{ fontSize:9, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, marginBottom:3 }}>{l}</div>
                        <div style={{ fontSize:12, fontWeight:600, color:C.text }}>{v}</div>
                      </div>
                    ))}
                  </div>

                  {/* Description */}
                  {c.description && (
                    <div style={{ background:"#f8fafc", borderRadius:8, padding:"10px 12px", marginBottom:14 }}>
                      <div style={{ fontSize:9, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, marginBottom:4 }}>Description</div>
                      <div style={{ fontSize:12, color:C.textS, lineHeight:1.6 }}>{c.description}</div>
                    </div>
                  )}

                  {/* Assigned staff */}
                  <div style={{ marginBottom:14 }}>
                    <div style={{ fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, marginBottom:8 }}>Assigned Staff</div>
                    {c.assignedTo.length===0 ? (
                      <div style={{ fontSize:12, color:C.textXS, fontStyle:"italic" }}>No staff assigned yet</div>
                    ) : (
                      <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                        {c.assignedTo.map(aid=>{
                          const a = employees.find(e=>e.id===aid);
                          if (!a) return null;
                          const act = contracts[a.contractId];
                          return (
                            <div key={aid} style={{ display:"flex", alignItems:"center", gap:8, background:"#f8fafc", borderRadius:8, padding:"7px 10px" }}>
                              <Avatar name={a.name} initials={a.initials} size={26} color={act?.color||C.navy} />
                              <div>
                                <div style={{ fontSize:12, fontWeight:600, color:C.text }}>{a.name}</div>
                                <div style={{ fontSize:10, color:C.textXS }}>{a.role}</div>
                              </div>
                              {c.status==="open" && (
                                <button onClick={()=>{
                                  setCases(prev=>prev.map(x=>x.id===c.id?{...x,assignedTo:x.assignedTo.filter(id=>id!==aid)}:x));
                                  setActiveCase(prev=>({...prev,assignedTo:prev.assignedTo.filter(id=>id!==aid)}));
                                }} style={{ marginLeft:"auto", background:"none", border:"none", cursor:"pointer", color:C.textXS, fontSize:12 }}>✕</button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {/* Quick-add assignee */}
                    {c.status==="open" && (
                      <div style={{ marginTop:8 }}>
                        <select defaultValue="" onChange={e=>{
                          if (!e.target.value) return;
                          const newId = e.target.value;
                          if (c.assignedTo.includes(newId)) return;
                          setCases(prev=>prev.map(x=>x.id===c.id?{...x,assignedTo:[...x.assignedTo,newId]}:x));
                          setActiveCase(prev=>({...prev,assignedTo:[...prev.assignedTo,newId]}));
                          e.target.value="";
                        }} style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"7px 10px", fontSize:12, fontFamily:FONT, color:C.textS }}>
                          <option value="">+ Assign staff member…</option>
                          {hrStaff.filter(e=>!c.assignedTo.includes(e.id)).map(e=>(
                            <option key={e.id} value={e.id}>{e.name} — {e.role}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Notes timeline */}
                  <div style={{ marginBottom:14 }}>
                    <div style={{ fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, marginBottom:10, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <span>Case Notes ({c.notes.length})</span>
                      {c.status==="open" && <button onClick={()=>{setNoteForm(emptyNote);setNoteModal(true);}} style={{ background:C.navyL, color:C.navy, border:"none", borderRadius:6, padding:"3px 10px", fontSize:10, fontWeight:700, cursor:"pointer", fontFamily:FONT }}>+ Add Note</button>}
                    </div>
                    {c.notes.length===0 && <div style={{ fontSize:12, color:C.textXS, fontStyle:"italic" }}>No notes yet.</div>}
                    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                      {[...c.notes].reverse().map(n=>{
                        const nt = NOTE_TYPES.find(x=>x.id===n.type);
                        return (
                          <div key={n.id} style={{ background:"#f8fafc", borderRadius:8, padding:"10px 12px", borderLeft:`3px solid ${C.navy}` }}>
                            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                                <span style={{ fontSize:12 }}>{nt?.icon}</span>
                                <span style={{ fontSize:11, fontWeight:700, color:C.text }}>{n.author}</span>
                                <span style={{ background:C.navyL, color:C.navy, borderRadius:6, fontSize:9, fontWeight:700, padding:"1px 6px" }}>{nt?.label}</span>
                              </div>
                              <span style={{ fontSize:10, color:C.textXS }}>{n.date}</span>
                            </div>
                            <div style={{ fontSize:12, color:C.textS, lineHeight:1.6 }}>{n.text}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Panel action footer */}
              <div style={{ padding:"12px 18px", borderTop:`1px solid ${C.border}`, display:"flex", gap:8, flexWrap:"wrap", flexShrink:0, background:C.white }}>
                <Btn size="sm" variant="secondary" onClick={()=>openEdit(c)}>✎ Edit</Btn>
                {c.status==="open" ? (
                  <Btn size="sm" variant="success" onClick={()=>{setCloseForm(emptyClose);setCloseModal(true);}}>✓ Close Case</Btn>
                ) : (
                  <Btn size="sm" variant="warning" onClick={()=>handleReopenCase(c.id)}>↺ Reopen</Btn>
                )}
                <Btn size="sm" variant="danger" onClick={()=>handleDeleteCase(c.id)}>Delete</Btn>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ── CREATE / EDIT MODAL ── */}
      {showModal && (
        <Modal title={editCase?"Edit Case":"New Long Leave Case"} subtitle={editCase?"Update case details":"Open a new case for extended employee leave"} onClose={()=>setShowModal(false)} width={640}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0 16px" }}>
            {/* Employee */}
            <div style={{ gridColumn:"span 2", marginBottom:14 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Employee <span style={{ color:C.red }}>*</span></label>
              <select value={form.empId} onChange={fForm(v=>({empId:v}))}
                style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:form.empId?C.text:C.textXS }}>
                <option value="">— Select employee —</option>
                {employees.map(e=><option key={e.id} value={e.id}>{e.name} ({e.id}) · {e.dept}</option>)}
              </select>
            </div>

            {/* Title */}
            <div style={{ gridColumn:"span 2", marginBottom:14 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Case Title <span style={{ color:C.red }}>*</span></label>
              <input value={form.title} onChange={fForm(v=>({title:v}))} placeholder="e.g. Extended Medical Recovery — Jane Smith"
                style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text }} />
            </div>

            {/* Category */}
            <div style={{ gridColumn:"span 2", marginBottom:16 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:8 }}>Category</label>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:7 }}>
                {CASE_CATEGORIES.map(cat=>(
                  <div key={cat.id} onClick={()=>setForm(p=>({...p,category:cat.id}))}
                    style={{ border:`2px solid ${form.category===cat.id?cat.color:C.border}`, background:form.category===cat.id?cat.bg:C.white, borderRadius:9, padding:"9px 8px", cursor:"pointer", textAlign:"center", transition:"all .15s" }}>
                    <div style={{ fontSize:18, marginBottom:3 }}>{cat.icon}</div>
                    <div style={{ fontSize:10, fontWeight:700, color:form.category===cat.id?cat.color:C.textS, lineHeight:1.2 }}>{cat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Priority */}
            <div style={{ marginBottom:14 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:7 }}>Priority</label>
              <div style={{ display:"flex", gap:6 }}>
                {CASE_PRIORITY.map(p=>(
                  <div key={p.id} onClick={()=>setForm(x=>({...x,priority:p.id}))}
                    style={{ flex:1, border:`2px solid ${form.priority===p.id?p.color:C.border}`, background:form.priority===p.id?p.bg:C.white, borderRadius:8, padding:"7px 6px", cursor:"pointer", textAlign:"center", transition:"all .15s" }}>
                    <div style={{ fontSize:11, fontWeight:700, color:form.priority===p.id?p.color:C.textS }}>{p.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dates */}
            <div style={{ marginBottom:14 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Leave Start Date <span style={{ color:C.red }}>*</span></label>
              <input type="date" value={form.startDate} onChange={fForm(v=>({startDate:v}))}
                style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text }} />
            </div>
            <div style={{ gridColumn:"span 2", marginBottom:14 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Expected Return Date</label>
              <input type="date" value={form.expectedReturn} onChange={fForm(v=>({expectedReturn:v}))}
                style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text }} />
            </div>

            {/* Description */}
            <div style={{ gridColumn:"span 2", marginBottom:14 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Description / Background</label>
              <textarea value={form.description} onChange={fForm(v=>({description:v}))} rows={3}
                placeholder="Background details, medical context, relevant history…"
                style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, resize:"vertical", color:C.text }} />
            </div>

            {/* Assign staff */}
            <div style={{ gridColumn:"span 2", marginBottom:4 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:8 }}>Assign Staff</label>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:7 }}>
                {hrStaff.map(e=>{
                  const sel = form.assignedTo.includes(e.id);
                  const act = contracts[e.contractId];
                  return (
                    <div key={e.id} onClick={()=>toggleAssignee(e.id)}
                      style={{ display:"flex", alignItems:"center", gap:8, border:`2px solid ${sel?C.navy:C.border}`, background:sel?C.navyL:C.white, borderRadius:9, padding:"8px 10px", cursor:"pointer", transition:"all .15s" }}>
                      <Avatar name={e.name} initials={e.initials} size={26} color={act?.color||C.navy} />
                      <div>
                        <div style={{ fontSize:12, fontWeight:700, color:sel?C.navy:C.text }}>{e.name}</div>
                        <div style={{ fontSize:10, color:C.textXS }}>{e.role}</div>
                      </div>
                      {sel && <span style={{ marginLeft:"auto", color:C.navy, fontWeight:700, fontSize:13 }}>✓</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          {formErr && <Alert type="error">{formErr}</Alert>}
          <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:8 }}>
            <Btn variant="secondary" onClick={()=>setShowModal(false)}>Cancel</Btn>
            <Btn onClick={handleSave}>{editCase?"Save Changes":"Open Case"}</Btn>
          </div>
        </Modal>
      )}

      {/* ── ADD NOTE MODAL ── */}
      {noteModal && (
        <Modal title="Add Case Note" subtitle={liveActive?.title} onClose={()=>setNoteModal(false)} width={500}>
          <div style={{ marginBottom:14 }}>
            <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:8 }}>Note Type</label>
            <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
              {NOTE_TYPES.map(nt=>(
                <div key={nt.id} onClick={()=>setNoteForm(p=>({...p,type:nt.id}))}
                  style={{ border:`2px solid ${noteForm.type===nt.id?C.navy:C.border}`, background:noteForm.type===nt.id?C.navyL:C.white, borderRadius:8, padding:"7px 12px", cursor:"pointer", fontSize:12, fontWeight:700, color:noteForm.type===nt.id?C.navy:C.textS, display:"flex", alignItems:"center", gap:5 }}>
                  <span>{nt.icon}</span><span>{nt.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ marginBottom:16 }}>
            <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Note <span style={{ color:C.red }}>*</span></label>
            <textarea value={noteForm.text} onChange={e=>setNoteForm(p=>({...p,text:e.target.value}))} rows={5}
              placeholder="Enter note details, observations, actions taken…"
              style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, resize:"vertical", color:C.text }} />
          </div>
          <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
            <Btn variant="secondary" onClick={()=>setNoteModal(false)}>Cancel</Btn>
            <Btn onClick={handleAddNote} disabled={!noteForm.text.trim()}>Add Note</Btn>
          </div>
        </Modal>
      )}

      {/* ── CLOSE CASE MODAL ── */}
      {closeModal && (
        <Modal title="Close Case" subtitle={liveActive?.title} onClose={()=>setCloseModal(false)} width={460}>
          <Alert type="info">Closing this case will mark it as resolved. You can reopen it at any time.</Alert>
          <div style={{ marginBottom:14 }}>
            <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Actual Return Date</label>
            <input type="date" value={closeForm.actualReturn} onChange={e=>setCloseForm(p=>({...p,actualReturn:e.target.value}))}
              style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text }} />
          </div>
          <div style={{ marginBottom:16 }}>
            <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Resolution Notes <span style={{ fontSize:10, color:C.textXS, fontWeight:400, textTransform:"none" }}>(optional)</span></label>
            <textarea value={closeForm.resolution} onChange={e=>setCloseForm(p=>({...p,resolution:e.target.value}))} rows={3}
              placeholder="Describe how the case was resolved, outcome, any follow-up actions…"
              style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, resize:"vertical", color:C.text }} />
          </div>
          <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
            <Btn variant="secondary" onClick={()=>setCloseModal(false)}>Cancel</Btn>
            <Btn variant="success" onClick={handleCloseCase}>✓ Close Case</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── EXPORT HELPERS ───────────────────────────────────────────────────────────
function escapeCSV(v) {
  const s = String(v ?? "");
  return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s.replace(/"/g,'""')}"` : s;
}

function downloadCSV(filename, rows) {
  const csv = rows.map(r => r.map(escapeCSV).join(",")).join("\n");
  const blob = new Blob([csv], { type:"text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function downloadHTML(filename, html) {
  const blob = new Blob([html], { type:"text/html;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function buildPayPeriodCSV(pp, employees, contracts) {
  const header = [
    "Pay Period","Period Label","Employee ID","Employee Name","Department",
    "Contract","Leave Type","Leave Type ID","Accrual (days)",
    "Balance Before","Balance After","Capped","Processed At","Method"
  ];
  const rows = [header];
  pp.summary.forEach(s => {
    const emp = employees.find(e => e.id === s.empId);
    const ct  = emp ? contracts[emp.contractId] : null;
    s.lineItems.forEach(li => {
      rows.push([
        "PP" + pp.period,
        pp.label,
        s.empId,
        s.empName,
        emp?.dept || "",
        ct?.name || "",
        li.ltLabel,
        li.ltId,
        li.accrual.toFixed(2),
        li.currentBal.toFixed(2),
        li.newBal.toFixed(2),
        li.capped ? "Yes" : "No",
        pp.ranAt,
        pp.isManual ? "Manual Confirm" : "Auto-Processed",
      ]);
    });
  });
  return rows;
}

function buildAllPeriodsCSV(payHistory, employees, contracts) {
  const header = [
    "Pay Period","Period Label","Employee ID","Employee Name","Department",
    "Contract","Leave Type","Leave Type ID","Accrual (days)",
    "Balance Before","Balance After","Capped","Processed At","Method"
  ];
  const rows = [header];
  payHistory.forEach(pp => {
    pp.summary.forEach(s => {
      const emp = employees.find(e => e.id === s.empId);
      const ct  = emp ? contracts[emp.contractId] : null;
      s.lineItems.forEach(li => {
        rows.push([
          "PP" + pp.period, pp.label,
          s.empId, s.empName, emp?.dept || "", ct?.name || "",
          li.ltLabel, li.ltId,
          li.accrual.toFixed(2), li.currentBal.toFixed(2), li.newBal.toFixed(2),
          li.capped ? "Yes" : "No", pp.ranAt,
          pp.isManual ? "Manual Confirm" : "Auto-Processed",
        ]);
      });
    });
  });
  return rows;
}

function buildSummaryCSV(payHistory, employees, contracts) {
  const header = ["Pay Period","Period Label","Employees","Total Accrual Days","Auto/Manual","Processed At"];
  const rows   = [header];
  payHistory.forEach(pp => {
    const totalAccrual = pp.summary.reduce((s, e) => s + e.lineItems.reduce((a, l) => a + l.accrual, 0), 0);
    rows.push([
      "PP" + pp.period, pp.label, pp.summary.length,
      totalAccrual.toFixed(2),
      pp.isManual ? "Manual" : "Auto",
      pp.ranAt,
    ]);
  });
  return rows;
}

function buildPayPeriodHTML(pp, employees, contracts) {
  const emp_rows = pp.summary.map(s => {
    const emp = employees.find(e => e.id === s.empId);
    const ct  = emp ? contracts[emp.contractId] : null;
    const liRows = s.lineItems.map(li =>
      `<tr>
        <td>${li.ltLabel}</td>
        <td style="color:#059669;font-weight:700">+${li.accrual.toFixed(2)}</td>
        <td>${li.currentBal.toFixed(2)}</td>
        <td style="font-weight:700">${li.newBal.toFixed(2)}</td>
        <td>${li.capped ? '<span style="color:#d97706">&#9888; Capped</span>' : '&mdash;'}</td>
      </tr>`
    ).join("");
    return `
      <div class="emp-block">
        <div class="emp-header">
          <span class="emp-name">${s.empName}</span>
          <span class="emp-id">${s.empId}</span>
          <span class="emp-dept">${emp ? emp.dept : ""}</span>
          <span class="contract-pill" style="background:${ct ? ct.color : "#1d4ed8"}22;color:${ct ? ct.color : "#1d4ed8"}">${ct ? ct.name : ""}</span>
        </div>
        <table class="li-table">
          <thead><tr><th>Leave Type</th><th>Accrual</th><th>Prior Balance</th><th>New Balance</th><th>Note</th></tr></thead>
          <tbody>${liRows}</tbody>
        </table>
      </div>`;
  }).join("");

  const totalDays    = pp.summary.reduce((s,e)=>s+e.lineItems.reduce((a,l)=>a+l.accrual,0),0).toFixed(2);
  const totalLI      = pp.summary.reduce((s,e)=>s+e.lineItems.length,0);
  const totalCapped  = pp.summary.reduce((s,e)=>s+e.lineItems.filter(l=>l.capped).length,0);
  const genDate      = new Date().toLocaleString();

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${pp.label} &mdash; Accrual Report</title>
<style>
  * { box-sizing:border-box; margin:0; padding:0; }
  body { font-family:'Segoe UI',sans-serif; background:#f1f5f9; color:#0f172a; padding:32px; }
  .page { max-width:900px; margin:0 auto; }
  .header { background:#1d4ed8; color:#fff; border-radius:12px; padding:24px 28px; margin-bottom:24px; }
  .header h1 { font-size:22px; font-weight:800; margin-bottom:6px; }
  .header .meta { font-size:13px; opacity:.8; display:flex; gap:24px; flex-wrap:wrap; margin-top:8px; }
  .kpi-row { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin-bottom:24px; }
  .kpi { background:#fff; border:1px solid #e2e8f0; border-radius:10px; padding:14px 16px; text-align:center; }
  .kpi .val { font-size:24px; font-weight:800; color:#1d4ed8; }
  .kpi .lbl { font-size:11px; color:#94a3b8; text-transform:uppercase; letter-spacing:.5px; margin-top:4px; }
  .emp-block { background:#fff; border:1px solid #e2e8f0; border-radius:10px; padding:16px 18px; margin-bottom:14px; }
  .emp-header { display:flex; align-items:center; gap:10px; margin-bottom:12px; flex-wrap:wrap; }
  .emp-name { font-size:14px; font-weight:700; }
  .emp-id { font-size:11px; color:#94a3b8; font-family:monospace; }
  .emp-dept { font-size:11px; color:#64748b; }
  .contract-pill { font-size:11px; font-weight:700; border-radius:6px; padding:2px 8px; }
  .li-table { width:100%; border-collapse:collapse; font-size:12px; }
  .li-table th { text-align:left; padding:7px 10px; font-size:10px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:.5px; border-bottom:1px solid #f1f5f9; }
  .li-table td { padding:8px 10px; border-bottom:1px solid #f8fafc; }
  .footer { margin-top:24px; font-size:11px; color:#94a3b8; text-align:center; padding:16px; }
  @media print { body { background:#fff; padding:0; } .page { max-width:100%; } }
</style>
</head>
<body>
<div class="page">
  <div class="header">
    <h1>${pp.label}</h1>
    <div class="meta">
      <span>Processed: ${pp.ranAt}</span>
      <span>Method: ${pp.isManual ? "Manual Confirmation" : "Auto-Processed"}</span>
      <span>Employees: ${pp.summary.length}</span>
    </div>
  </div>
  <div class="kpi-row">
    <div class="kpi"><div class="val">${pp.summary.length}</div><div class="lbl">Employees</div></div>
    <div class="kpi"><div class="val">${totalLI}</div><div class="lbl">Leave Types Processed</div></div>
    <div class="kpi"><div class="val">${totalDays}</div><div class="lbl">Total Days Accrued</div></div>
    <div class="kpi"><div class="val">${totalCapped}</div><div class="lbl">Capped Entries</div></div>
  </div>
  ${emp_rows}
  <div class="footer">Generated by WorkForce HCM &middot; ${genDate}</div>
</div>
</body>
</html>`;
}

// ─── EXPORT REPORTS PAGE ──────────────────────────────────────────────────────
function ExportPage({ payHistory, employees, contracts, banks }) {
  const [selectedPP,  setSelectedPP]  = useState(payHistory.length > 0 ? payHistory[payHistory.length-1].period : null);
  const [exportFmt,   setExportFmt]   = useState("csv");
  const [toast,       setToast]       = useState("");

  function showToast(msg) { setToast(msg); setTimeout(()=>setToast(""), 3000); }

  // Per-period export
  function handleExportPeriod() {
    const pp = payHistory.find(h => h.period === selectedPP);
    if (!pp) return;
    const safe = pp.label.replace(/[^a-z0-9]/gi,"_").toLowerCase();
    if (exportFmt === "csv") {
      downloadCSV(`workforce_${safe}.csv`, buildPayPeriodCSV(pp, employees, contracts));
      showToast(`✓ ${pp.label} CSV downloaded`);
    } else {
      downloadHTML(`workforce_${safe}.html`, buildPayPeriodHTML(pp, employees, contracts));
      showToast(`✓ ${pp.label} HTML report downloaded`);
    }
  }

  // All periods export
  function handleExportAll() {
    if (payHistory.length === 0) return;
    downloadCSV("workforce_all_pay_periods.csv", buildAllPeriodsCSV(payHistory, employees, contracts));
    showToast("✓ All pay periods CSV downloaded");
  }

  // Summary export
  function handleExportSummary() {
    if (payHistory.length === 0) return;
    downloadCSV("workforce_pay_period_summary.csv", buildSummaryCSV(payHistory, employees, contracts));
    showToast("✓ Summary CSV downloaded");
  }

  // Current balances snapshot
  function handleExportBalances() {
    const header = ["Employee ID","Employee Name","Department","Contract","Leave Type","Leave Type ID","Balance (days)","Used (days)","Max (days)","Accrual Method","Rate"];
    const rows   = [header];
    employees.forEach(e => {
      const ct   = contracts[e.contractId];
      const bank = banks[e.contractId];
      if (!bank) return;
      LEAVE_TYPES.forEach(lt => {
        const b = bank[lt.id];
        if (!b) return;
        rows.push([
          e.id, e.name, e.dept, ct?.name || "", lt.label, lt.id,
          b.balance.toFixed(2), b.used.toFixed(2),
          b.max != null ? b.max : "Unlimited",
          ACCRUAL_LABEL[b.accrualType], b.rate,
        ]);
      });
    });
    downloadCSV("workforce_leave_balances.csv", rows);
    showToast("✓ Leave balances snapshot downloaded");
  }

  const pp = payHistory.find(h => h.period === selectedPP);
  const totalAccrual = pp ? pp.summary.reduce((s,e)=>s+e.lineItems.reduce((a,l)=>a+l.accrual,0),0) : 0;
  const cappedCount  = pp ? pp.summary.reduce((s,e)=>s+e.lineItems.filter(l=>l.capped).length,0) : 0;

  return (
    <div style={{ animation:"slideIn .25s ease" }}>
      {/* Toast */}
      {toast && (
        <div style={{ position:"fixed", top:70, right:24, background:C.green, color:"#fff", borderRadius:10, padding:"12px 20px", fontSize:13, fontWeight:700, zIndex:500, boxShadow:"0 4px 16px rgba(0,0,0,.15)", animation:"slideIn .2s ease" }}>
          {toast}
        </div>
      )}

      <div style={{ marginBottom:22 }}>
        <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>Export Reports</div>
        <div style={{ fontSize:13, color:C.slate }}>Download pay period accrual data as CSV or printable HTML reports</div>
      </div>

      {payHistory.length === 0 ? (
        <div style={{ background:C.white, border:`2px dashed ${C.border}`, borderRadius:12, padding:"48px 32px", textAlign:"center" }}>
          <div style={{ fontSize:40, marginBottom:12 }}>📭</div>
          <div style={{ fontSize:15, fontWeight:700, color:C.text, marginBottom:8 }}>No Pay Periods Processed Yet</div>
          <div style={{ fontSize:13, color:C.slate }}>Run at least one pay period from the Pay Period page to generate export data.</div>
        </div>
      ) : (
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:18 }}>

          {/* ── LEFT: Per-Period Export ── */}
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"20px 22px", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
              <div style={{ fontSize:14, fontWeight:800, color:C.text, marginBottom:4 }}>📄 Single Pay Period Export</div>
              <div style={{ fontSize:12, color:C.slate, marginBottom:18 }}>Export detailed accrual data for one specific pay period</div>

              {/* Period selector */}
              <div style={{ marginBottom:14 }}>
                <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:7 }}>Select Pay Period</label>
                <select value={selectedPP||""} onChange={e=>setSelectedPP(+e.target.value)}
                  style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text }}>
                  {[...payHistory].reverse().map(h=>(
                    <option key={h.period} value={h.period}>{h.label} · {h.summary.length} emp</option>
                  ))}
                </select>
              </div>

              {/* Format toggle */}
              <div style={{ marginBottom:18 }}>
                <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:7 }}>Export Format</label>
                <div style={{ display:"flex", gap:8 }}>
                  {[{v:"csv",label:"📊 CSV Spreadsheet",desc:"Import into Excel, Sheets"},{v:"html",label:"🖨 HTML Report",desc:"Printable, shareable report"}].map(o=>(
                    <div key={o.v} onClick={()=>setExportFmt(o.v)}
                      style={{ flex:1, border:`2px solid ${exportFmt===o.v?C.navy:C.border}`, background:exportFmt===o.v?C.navyL:C.white, borderRadius:9, padding:"11px 12px", cursor:"pointer", transition:"all .15s" }}>
                      <div style={{ fontSize:13, fontWeight:700, color:exportFmt===o.v?C.navy:C.text }}>{o.label}</div>
                      <div style={{ fontSize:11, color:C.slate, marginTop:2 }}>{o.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Preview card for selected PP */}
              {pp && (
                <div style={{ background:"#f8fafc", borderRadius:10, padding:"14px 16px", marginBottom:18, display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10 }}>
                  {[
                    {label:"Period",    val:"PP"+pp.period,                                      color:C.navy  },
                    {label:"Employees", val:pp.summary.length,                                   color:C.text  },
                    {label:"Days Earned",val:totalAccrual.toFixed(2)+"d",                        color:C.green },
                    {label:"Capped",    val:cappedCount>0?cappedCount+" items":"None",           color:cappedCount>0?C.amber:C.slate},
                  ].map(k=>(
                    <div key={k.label} style={{ textAlign:"center" }}>
                      <div style={{ fontSize:16, fontWeight:800, color:k.color }}>{k.val}</div>
                      <div style={{ fontSize:10, color:C.textXS, marginTop:2 }}>{k.label}</div>
                    </div>
                  ))}
                </div>
              )}

              <Btn onClick={handleExportPeriod} disabled={!selectedPP} style={{ width:"100%", justifyContent:"center", textAlign:"center" }}>
                ⬇ Export {exportFmt.toUpperCase()} — {pp ? pp.label : ""}
              </Btn>
            </div>

            {/* Per-period breakdown table */}
            {pp && (
              <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
                <div style={{ padding:"14px 18px", borderBottom:`1px solid #f1f5f9`, fontSize:13, fontWeight:700, color:C.text }}>
                  Preview — {pp.label}
                </div>
                <div style={{ overflowX:"auto" }}>
                  <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
                    <thead>
                      <tr style={{ background:"#f8fafc" }}>
                        {["Employee","Dept","Contract","Leave Type","Accrual","Prior Bal","New Bal","Capped"].map(h=>
                          <th key={h} style={{ textAlign:"left", padding:"9px 14px", fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.4, borderBottom:`1px solid ${C.border}`, whiteSpace:"nowrap" }}>{h}</th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {pp.summary.flatMap(s => {
                        const emp = employees.find(e=>e.id===s.empId);
                        const ct  = emp ? contracts[emp.contractId] : null;
                        return s.lineItems.map((li,j)=>(
                          <tr key={s.empId+li.ltId} style={{ borderBottom:`1px solid #f8fafc`, background:li.capped?"#fffbeb":"transparent" }}>
                            {j===0 ? (
                              <td style={{ padding:"10px 14px", verticalAlign:"top" }} rowSpan={s.lineItems.length}>
                                <div style={{ fontWeight:600, color:C.text }}>{s.empName}</div>
                                <div style={{ fontSize:10, color:C.textXS, fontFamily:"monospace" }}>{s.empId}</div>
                              </td>
                            ) : null}
                            {j===0 ? <td style={{ padding:"10px 14px", color:C.textS, verticalAlign:"top" }} rowSpan={s.lineItems.length}>{emp?.dept||"—"}</td> : null}
                            {j===0 ? <td style={{ padding:"10px 14px", verticalAlign:"top" }} rowSpan={s.lineItems.length}>{ct?<span style={{background:`${ct.color}14`,color:ct.color,borderRadius:6,padding:"2px 7px",fontSize:10,fontWeight:700}}>{ct.name}</span>:"—"}</td> : null}
                            <td style={{ padding:"10px 14px" }}>
                              <span style={{ fontSize:11 }}>{LEAVE_TYPES.find(l=>l.id===li.ltId)?.icon} {li.ltLabel}</span>
                            </td>
                            <td style={{ padding:"10px 14px", color:C.green, fontWeight:700 }}>+{li.accrual.toFixed(2)}d</td>
                            <td style={{ padding:"10px 14px", color:C.textS }}>{li.currentBal.toFixed(2)}d</td>
                            <td style={{ padding:"10px 14px", fontWeight:700, color:C.navy }}>{li.newBal.toFixed(2)}d</td>
                            <td style={{ padding:"10px 14px" }}>{li.capped?<span style={{color:C.amber,fontWeight:700,fontSize:11}}>⚠ Yes</span>:"—"}</td>
                          </tr>
                        ));
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* ── RIGHT: Bulk Exports ── */}
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>

            {/* All periods summary */}
            <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"20px 22px", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
              <div style={{ fontSize:14, fontWeight:800, color:C.text, marginBottom:4 }}>📊 Bulk & Summary Exports</div>
              <div style={{ fontSize:12, color:C.slate, marginBottom:20 }}>Download data across all processed pay periods</div>

              {/* Summary stats */}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:20 }}>
                {[
                  {label:"Pay Periods",     val:payHistory.length,          color:C.navy   },
                  {label:"Employees Total", val:employees.length,           color:C.text   },
                  {label:"Total Days Earned",val:payHistory.reduce((s,h)=>s+h.summary.reduce((a,e)=>a+e.lineItems.reduce((x,l)=>x+l.accrual,0),0),0).toFixed(1)+"d", color:C.green },
                ].map(k=>(
                  <div key={k.label} style={{ background:"#f8fafc", borderRadius:8, padding:"12px 10px", textAlign:"center" }}>
                    <div style={{ fontSize:20, fontWeight:800, color:k.color }}>{k.val}</div>
                    <div style={{ fontSize:10, color:C.textXS, marginTop:3 }}>{k.label}</div>
                  </div>
                ))}
              </div>

              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {[
                  { label:"⬇ All Pay Periods — Full Detail CSV", desc:"Every employee, every leave type, all periods", onClick:handleExportAll, variant:"primary" },
                  { label:"⬇ Pay Period Summary CSV",             desc:"One row per period: totals, employee count, method", onClick:handleExportSummary, variant:"secondary" },
                  { label:"⬇ Current Leave Balances Snapshot",    desc:"All employees' current balances across all leave types", onClick:handleExportBalances, variant:"secondary" },
                ].map(b=>(
                  <div key={b.label} style={{ border:`1px solid ${C.border}`, borderRadius:10, padding:"14px 16px", display:"flex", justifyContent:"space-between", alignItems:"center", gap:12 }}>
                    <div>
                      <div style={{ fontSize:13, fontWeight:700, color:C.text }}>{b.label}</div>
                      <div style={{ fontSize:11, color:C.slate, marginTop:2 }}>{b.desc}</div>
                    </div>
                    <Btn variant={b.variant} size="sm" onClick={b.onClick}>Export</Btn>
                  </div>
                ))}
              </div>
            </div>

            {/* History list */}
            <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
              <div style={{ padding:"14px 18px", borderBottom:`1px solid #f1f5f9`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div style={{ fontSize:13, fontWeight:700, color:C.text }}>Pay Period History</div>
                <div style={{ fontSize:11, color:C.textXS }}>{payHistory.length} periods processed</div>
              </div>
              <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
                <thead>
                  <tr style={{ background:"#f8fafc" }}>
                    {["Period","Date Range","Employees","Days","Method",""].map(h=>
                      <th key={h} style={{ textAlign:"left", padding:"8px 14px", fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.4, borderBottom:`1px solid ${C.border}` }}>{h}</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {[...payHistory].reverse().map((h,i)=>{
                    const days = h.summary.reduce((s,e)=>s+e.lineItems.reduce((a,l)=>a+l.accrual,0),0);
                    return (
                      <tr key={i} style={{ borderBottom:`1px solid #f8fafc`, cursor:"pointer", background:selectedPP===h.period?C.navyL:"transparent" }}
                        onClick={()=>setSelectedPP(h.period)}>
                        <td style={{ padding:"10px 14px", fontWeight:700, color:C.navy }}>PP{h.period}</td>
                        <td style={{ padding:"10px 14px", color:C.textS, fontSize:11 }}>{h.label.replace(/^PP\d+: /,"")}</td>
                        <td style={{ padding:"10px 14px", color:C.textS }}>{h.summary.length}</td>
                        <td style={{ padding:"10px 14px", color:C.green, fontWeight:700 }}>+{days.toFixed(1)}d</td>
                        <td style={{ padding:"10px 14px" }}>
                          {h.isManual
                            ? <span style={{background:C.amberL,color:C.amber,borderRadius:20,padding:"2px 8px",fontSize:10,fontWeight:700}}>Manual</span>
                            : <span style={{background:C.greenL,color:C.green,borderRadius:20,padding:"2px 8px",fontSize:10,fontWeight:700}}>Auto</span>}
                        </td>
                        <td style={{ padding:"10px 14px" }}>
                          <div style={{ display:"flex", gap:5 }}>
                            <Btn size="sm" variant="secondary" onClick={e=>{e.stopPropagation();setSelectedPP(h.period);setExportFmt("csv");setTimeout(()=>{ const btn=document.querySelector("[data-export-btn]"); btn&&btn.click(); },50);}}>CSV</Btn>
                            <Btn size="sm" variant="secondary" onClick={e=>{e.stopPropagation();downloadHTML(`workforce_pp${h.period}.html`,buildPayPeriodHTML(h,employees,contracts));showToast("✓ HTML report downloaded");}}>HTML</Btn>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── LOA TYPES & STATUS ───────────────────────────────────────────────────────
const LOA_TYPES = [
  { id:"FMLA",    label:"FMLA",                        icon:"⚕️",  color:"#0891b2", bg:"#ecfeff"  },
  { id:"medical", label:"Medical / Health",             icon:"🏥",  color:C.red,    bg:C.redL     },
  { id:"personal",label:"Personal",                     icon:"👤",  color:C.slate,  bg:C.slateL   },
  { id:"military",label:"Military",                     icon:"🎖️",  color:"#92400e",bg:"#fef3c7"  },
  { id:"parental",label:"Parental / Bonding",           icon:"👶",  color:C.purple, bg:C.purpleL  },
  { id:"workers", label:"Workers' Compensation",        icon:"🦺",  color:C.amber,  bg:C.amberL   },
  { id:"edu",     label:"Educational",                  icon:"🎓",  color:C.navy,   bg:C.navyL    },
  { id:"other",   label:"Other",                        icon:"📋",  color:C.slate,  bg:"#f8fafc"  },
];

const LOA_STATUS_MAP = {
  scheduled: { label:"Scheduled",  color:"#0891b2", bg:"#ecfeff",  border:"#a5f3fc", icon:"🗓" },
  active:    { label:"Active",     color:C.amber,   bg:C.amberL,   border:"#fde68a", icon:"▶" },
  completed: { label:"Completed",  color:C.green,   bg:C.greenL,   border:"#bbf7d0", icon:"✓" },
  cancelled: { label:"Cancelled",  color:C.slate,   bg:"#f1f5f9",  border:C.border,  icon:"✕" },
};

function loaStatus(loa) {
  if (loa.status === "cancelled") return "cancelled";
  const today = new Date(); today.setHours(0,0,0,0);
  const start = new Date(loa.startDate);
  const end   = loa.endDate ? new Date(loa.endDate) : null;
  if (start > today) return "scheduled";
  if (!end || end >= today) return "active";
  return "completed";
}

function daysBetweenDates(a, b) {
  const d1 = new Date(a), d2 = new Date(b);
  return Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
}

// ─── LEAVE OF ABSENCE PAGE ────────────────────────────────────────────────────
function LeaveOfAbsencePage({ employees, contracts, loaRecords, setLoaRecords }) {

  const [showModal,   setShowModal]   = useState(false);
  const [editLoa,     setEditLoa]     = useState(null);
  const [filterStatus,setFilterStatus]= useState("all");
  const [filterEmp,   setFilterEmp]   = useState("all");
  const [viewLoa,     setViewLoa]     = useState(null); // detail panel

  const emptyForm = { empId:"", type:"medical", startDate:"", endDate:"", returnDate:"", note:"", status:"active" };
  const [form, setForm] = useState(emptyForm);
  const [err,  setErr]  = useState("");

  function openNew() { setEditLoa(null); setForm(emptyForm); setErr(""); setShowModal(true); }
  function openEdit(r) { setEditLoa(r); setForm({ empId:r.empId, type:r.type, startDate:r.startDate, endDate:r.endDate||"", returnDate:r.returnDate||"", note:r.note||"", status:r.status }); setErr(""); setShowModal(true); }

  function handleSave() {
    if (!form.empId)      return setErr("Select an employee.");
    if (!form.startDate)  return setErr("Start date is required.");
    if (form.endDate && form.endDate < form.startDate) return setErr("End date cannot be before start date.");
    if (editLoa) {
      setLoaRecords(prev => prev.map(r => r.id === editLoa.id ? { ...r, ...form } : r));
    } else {
      setLoaRecords(prev => [...prev, { id: Date.now(), ...form, createdAt: new Date().toISOString().split("T")[0], createdBy:"Sofia Mendes" }]);
    }
    setShowModal(false);
  }

  function handleCancel(id) {
    setLoaRecords(prev => prev.map(r => r.id === id ? { ...r, status:"cancelled" } : r));
    if (viewLoa?.id === id) setViewLoa(prev => ({ ...prev, status:"cancelled" }));
  }

  function handleDelete(id) {
    setLoaRecords(prev => prev.filter(r => r.id !== id));
    if (viewLoa?.id === id) setViewLoa(null);
  }

  const f = v => e => setForm(p => ({ ...p, ...v(e.target.value) }));

  // Filtered + computed status
  const computed = loaRecords.map(r => ({ ...r, _status: r.status === "cancelled" ? "cancelled" : loaStatus(r) }));
  const filtered = computed
    .filter(r => filterStatus === "all" || r._status === filterStatus)
    .filter(r => filterEmp   === "all" || r.empId   === filterEmp)
    .sort((a, b) => new Date(b.startDate) - new Date(a.startDate));

  const counts = { all: computed.length, scheduled: 0, active: 0, completed: 0, cancelled: 0 };
  computed.forEach(r => counts[r._status] = (counts[r._status]||0) + 1);

  // Calendar view — next 90 days
  const calStart = new Date(); calStart.setHours(0,0,0,0);
  const calDays  = Array.from({ length: 90 }, (_, i) => { const d = new Date(calStart); d.setDate(d.getDate() + i); return d; });

  const activeAndScheduled = computed.filter(r => r._status === "active" || r._status === "scheduled");

  return (
    <div style={{ animation:"slideIn .25s ease" }}>
      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:22 }}>
        <div>
          <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>Leave of Absence</div>
          <div style={{ fontSize:13, color:C.slate }}>Schedule, track, and manage employee LOA records — backdating supported</div>
        </div>
        <Btn onClick={openNew}>+ New LOA Record</Btn>
      </div>

      {/* Status filter chips */}
      <div style={{ display:"flex", gap:8, marginBottom:20, flexWrap:"wrap" }}>
        {Object.entries({ all:"All Records", scheduled:"Scheduled", active:"Active", completed:"Completed", cancelled:"Cancelled" }).map(([key, lbl]) => {
          const st = LOA_STATUS_MAP[key];
          const isActive = filterStatus === key;
          return (
            <div key={key} onClick={() => setFilterStatus(key)}
              style={{ padding:"6px 14px", borderRadius:20, cursor:"pointer", fontSize:12, fontWeight:700,
                background: isActive ? (st?.bg || C.navyL) : C.white,
                color:      isActive ? (st?.color || C.navy) : C.textS,
                border:     `1.5px solid ${isActive ? (st?.border || C.navy+"40") : C.border}`,
                transition: "all .15s" }}>
              {st?.icon || "≡"} {lbl} <span style={{ opacity:.7 }}>({counts[key]||0})</span>
            </div>
          );
        })}
        <div style={{ marginLeft:"auto" }}>
          <select value={filterEmp} onChange={e => setFilterEmp(e.target.value)}
            style={{ border:`1.5px solid ${C.border}`, borderRadius:8, padding:"7px 12px", fontSize:12, fontFamily:FONT, color:C.text, background:C.white }}>
            <option value="all">All Employees</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns: viewLoa ? "1fr 360px" : "1fr", gap:16 }}>
        {/* Main list */}
        <div>
          {/* LOA Table */}
          <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,.04)", marginBottom:20 }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
              <thead>
                <tr style={{ background:"#f8fafc" }}>
                  {["Employee","LOA Type","Start Date","End Date","Return Date","Duration","Status","Actions"].map(h =>
                    <th key={h} style={{ textAlign:"left", padding:"10px 16px", fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, borderBottom:`1px solid ${C.border}` }}>{h}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding:"36px", textAlign:"center", color:C.textXS, fontSize:13 }}>No LOA records found.</td></tr>
                ) : filtered.map(r => {
                  const emp    = employees.find(e => e.id === r.empId);
                  const ct     = emp ? contracts[emp.contractId] : null;
                  const lt     = LOA_TYPES.find(l => l.id === r.type);
                  const st     = LOA_STATUS_MAP[r._status];
                  const days   = r.endDate ? daysBetweenDates(r.startDate, r.endDate) : null;
                  const isBack = new Date(r.startDate) < new Date();
                  return (
                    <tr key={r.id} onClick={() => setViewLoa(r)} style={{ borderBottom:`1px solid #f8fafc`, cursor:"pointer", background: viewLoa?.id === r.id ? C.navyL : "transparent" }}>
                      <td style={{ padding:"12px 16px" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:9 }}>
                          <Avatar name={emp?.name||"?"} initials={emp?.initials||"?"} size={28} color={ct?.color||C.slate} />
                          <div>
                            <div style={{ fontWeight:600, color:C.text, fontSize:13 }}>{emp?.name||r.empId}</div>
                            <div style={{ fontSize:10, color:C.textXS }}>{emp?.dept}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding:"12px 16px" }}>
                        <span style={{ background:lt?.bg, color:lt?.color, border:`1px solid ${lt?.color}25`, borderRadius:6, padding:"3px 9px", fontSize:11, fontWeight:700 }}>
                          {lt?.icon} {lt?.label}
                        </span>
                      </td>
                      <td style={{ padding:"12px 16px" }}>
                        <div style={{ fontSize:13, color:C.text, fontWeight:500 }}>{r.startDate}</div>
                        {isBack && r.startDate < new Date().toISOString().split("T")[0] && (
                          <div style={{ fontSize:9, color:C.amber, fontWeight:700, marginTop:1 }}>↩ BACKDATED</div>
                        )}
                      </td>
                      <td style={{ padding:"12px 16px", color:C.textS }}>{r.endDate || <span style={{ color:C.textXS }}>Open</span>}</td>
                      <td style={{ padding:"12px 16px", color:C.textS }}>{r.returnDate || "—"}</td>
                      <td style={{ padding:"12px 16px" }}>
                        {days ? <span style={{ fontWeight:700, color:C.navy }}>{days}d</span> : <span style={{ color:C.textXS }}>—</span>}
                      </td>
                      <td style={{ padding:"12px 16px" }}>
                        <span style={{ background:st?.bg, color:st?.color, border:`1px solid ${st?.border}`, borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700 }}>
                          {st?.icon} {st?.label}
                        </span>
                      </td>
                      <td style={{ padding:"12px 16px" }}>
                        <div style={{ display:"flex", gap:5 }} onClick={e => e.stopPropagation()}>
                          <Btn size="sm" variant="secondary" onClick={() => openEdit(r)}>Edit</Btn>
                          {r.status !== "cancelled" && <Btn size="sm" variant="warning" onClick={() => handleCancel(r.id)}>Cancel</Btn>}
                          <Btn size="sm" variant="danger" onClick={() => handleDelete(r.id)}>✕</Btn>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Timeline / Schedule — next 90 days */}
          {activeAndScheduled.length > 0 && (
            <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"18px 20px", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
              <div style={{ fontSize:14, fontWeight:700, color:C.text, marginBottom:4 }}>📅 LOA Schedule — Next 90 Days</div>
              <div style={{ fontSize:12, color:C.slate, marginBottom:16 }}>Active and upcoming absences</div>
              <div style={{ overflowX:"auto" }}>
                {activeAndScheduled.map(r => {
                  const emp  = employees.find(e => e.id === r.empId);
                  const ct   = emp ? contracts[emp.contractId] : null;
                  const lt   = LOA_TYPES.find(l => l.id === r.type);
                  const st   = LOA_STATUS_MAP[r._status];
                  const rStart = new Date(r.startDate); rStart.setHours(0,0,0,0);
                  const rEnd   = r.endDate ? new Date(r.endDate) : new Date(calStart.getTime() + 89*86400000);
                  rEnd.setHours(23,59,59,999);

                  const startIdx = Math.max(0, Math.round((rStart - calStart) / 86400000));
                  const endIdx   = Math.min(89, Math.round((rEnd - calStart) / 86400000));
                  const leftPct  = (startIdx / 90) * 100;
                  const widthPct = Math.max(1, ((endIdx - startIdx + 1) / 90) * 100);

                  return (
                    <div key={r.id} style={{ marginBottom:10 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:4 }}>
                        <Avatar name={emp?.name||"?"} initials={emp?.initials||"?"} size={24} color={ct?.color||C.slate} />
                        <span style={{ fontSize:12, fontWeight:600, color:C.text, minWidth:120 }}>{emp?.name||r.empId}</span>
                        <span style={{ background:lt?.bg, color:lt?.color, borderRadius:6, fontSize:10, fontWeight:700, padding:"1px 7px" }}>{lt?.icon} {lt?.label}</span>
                        <span style={{ background:st?.bg, color:st?.color, borderRadius:20, fontSize:10, fontWeight:700, padding:"1px 7px" }}>{st?.label}</span>
                      </div>
                      <div style={{ position:"relative", height:20, background:"#f1f5f9", borderRadius:10, overflow:"hidden" }}>
                        {/* month markers */}
                        {[0,30,60].map(d => (
                          <div key={d} style={{ position:"absolute", left:`${(d/90)*100}%`, top:0, bottom:0, borderLeft:"1px dashed #e2e8f0", pointerEvents:"none" }} />
                        ))}
                        <div style={{
                          position:"absolute",
                          left:`${leftPct}%`,
                          width:`${widthPct}%`,
                          top:2, bottom:2,
                          background:`${lt?.color}cc`,
                          borderRadius:8,
                          display:"flex", alignItems:"center", justifyContent:"center",
                          fontSize:9, fontWeight:700, color:"#fff",
                          overflow:"hidden", whiteSpace:"nowrap",
                        }}>
                          {r.startDate} → {r.endDate||"Open"}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {/* Month labels */}
                <div style={{ display:"flex", marginTop:6 }}>
                  {[0,30,60].map(d => {
                    const labelDate = new Date(calStart); labelDate.setDate(labelDate.getDate() + d);
                    return (
                      <div key={d} style={{ flex:"0 0 33.33%", fontSize:10, color:C.textXS }}>
                        {labelDate.toLocaleDateString("en-US", { month:"short", day:"numeric" })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Detail Panel */}
        {viewLoa && (() => {
          const r   = computed.find(x => x.id === viewLoa.id) || viewLoa;
          const emp = employees.find(e => e.id === r.empId);
          const ct  = emp ? contracts[emp.contractId] : null;
          const lt  = LOA_TYPES.find(l => l.id === r.type);
          const st  = LOA_STATUS_MAP[r._status];
          const days = r.endDate ? daysBetweenDates(r.startDate, r.endDate) : null;
          const isBack = r.startDate < new Date().toISOString().split("T")[0] && r.createdAt > r.startDate;
          return (
            <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"20px", boxShadow:"0 1px 4px rgba(0,0,0,.06)", alignSelf:"start", position:"sticky", top:24 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
                <div style={{ fontSize:14, fontWeight:800, color:C.text }}>LOA Details</div>
                <button onClick={() => setViewLoa(null)} style={{ background:"none", border:"none", cursor:"pointer", color:C.textXS, fontSize:16 }}>✕</button>
              </div>

              {/* Employee */}
              <div style={{ display:"flex", alignItems:"center", gap:10, padding:"12px", background:"#f8fafc", borderRadius:10, marginBottom:14 }}>
                <Avatar name={emp?.name||"?"} initials={emp?.initials||"?"} size={36} color={ct?.color||C.slate} />
                <div>
                  <div style={{ fontSize:14, fontWeight:700, color:C.text }}>{emp?.name||r.empId}</div>
                  <div style={{ fontSize:11, color:C.slate }}>{emp?.role} · {emp?.dept}</div>
                  {ct && <div style={{ marginTop:4 }}><span style={{ background:`${ct.color}14`, color:ct.color, borderRadius:6, fontSize:10, fontWeight:700, padding:"2px 7px" }}>{ct.name}</span></div>}
                </div>
              </div>

              {/* LOA type + status */}
              <div style={{ display:"flex", gap:8, marginBottom:14 }}>
                <span style={{ background:lt?.bg, color:lt?.color, border:`1px solid ${lt?.color}25`, borderRadius:8, padding:"5px 12px", fontSize:12, fontWeight:700 }}>{lt?.icon} {lt?.label}</span>
                <span style={{ background:st?.bg, color:st?.color, border:`1px solid ${st?.border}`, borderRadius:8, padding:"5px 12px", fontSize:12, fontWeight:700 }}>{st?.icon} {st?.label}</span>
              </div>

              {/* Dates */}
              {[
                ["Start Date",   r.startDate, isBack ? "↩ Backdated entry" : ""],
                ["End Date",     r.endDate || "Open-ended", ""],
                ["Return Date",  r.returnDate || "Not set", ""],
                ["Duration",     days ? `${days} calendar days` : "Ongoing", ""],
              ].map(([lbl, val, sub]) => (
                <div key={lbl} style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", padding:"8px 0", borderBottom:`1px solid #f1f5f9` }}>
                  <span style={{ fontSize:12, color:C.textXS }}>{lbl}</span>
                  <div style={{ textAlign:"right" }}>
                    <span style={{ fontSize:13, fontWeight:600, color:C.text }}>{val}</span>
                    {sub && <div style={{ fontSize:9, color:C.amber, fontWeight:700 }}>{sub}</div>}
                  </div>
                </div>
              ))}

              {/* Note */}
              {r.note && (
                <div style={{ marginTop:12, background:"#f8fafc", borderRadius:8, padding:"10px 12px" }}>
                  <div style={{ fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, marginBottom:5 }}>HR Notes</div>
                  <div style={{ fontSize:13, color:C.textS, lineHeight:1.5 }}>{r.note}</div>
                </div>
              )}

              {/* Meta */}
              <div style={{ marginTop:12, fontSize:11, color:C.textXS }}>
                Created {r.createdAt} by {r.createdBy}
              </div>

              {/* Actions */}
              <div style={{ display:"flex", gap:8, marginTop:14, flexWrap:"wrap" }}>
                <Btn size="sm" variant="secondary" onClick={() => openEdit(r)}>✎ Edit</Btn>
                {r.status !== "cancelled" && <Btn size="sm" variant="warning" onClick={() => handleCancel(r.id)}>Cancel LOA</Btn>}
                <Btn size="sm" variant="danger" onClick={() => handleDelete(r.id)}>Delete</Btn>
              </div>
            </div>
          );
        })()}
      </div>

      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <Modal title={editLoa ? "Edit LOA Record" : "New Leave of Absence"} subtitle={editLoa ? "Update record — backdating is permitted" : "Schedule a new LOA — past start dates are allowed"} onClose={() => setShowModal(false)} width={620}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0 16px" }}>
            {/* Employee */}
            <div style={{ gridColumn:"span 2", marginBottom:14 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Employee <span style={{ color:C.red }}>*</span></label>
              <select value={form.empId} onChange={f(v => ({ empId:v }))}
                style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:form.empId?C.text:C.textXS }}>
                <option value="">— Select employee —</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.id}) — {e.dept}</option>)}
              </select>
            </div>

            {/* LOA Type */}
            <div style={{ gridColumn:"span 2", marginBottom:16 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:8 }}>LOA Type <span style={{ color:C.red }}>*</span></label>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:7 }}>
                {LOA_TYPES.map(lt => (
                  <div key={lt.id} onClick={() => setForm(p => ({ ...p, type:lt.id }))}
                    style={{ border:`2px solid ${form.type===lt.id?lt.color:C.border}`, background:form.type===lt.id?lt.bg:C.white, borderRadius:9, padding:"9px 8px", cursor:"pointer", textAlign:"center", transition:"all .15s" }}>
                    <div style={{ fontSize:18, marginBottom:3 }}>{lt.icon}</div>
                    <div style={{ fontSize:10, fontWeight:700, color:form.type===lt.id?lt.color:C.textS, lineHeight:1.2 }}>{lt.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dates */}
            <div style={{ marginBottom:14 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>
                Start Date <span style={{ color:C.red }}>*</span>
                <span style={{ fontSize:9, color:C.amber, fontWeight:700, marginLeft:6 }}>← backdating allowed</span>
              </label>
              <input type="date" value={form.startDate} onChange={f(v => ({ startDate:v }))}
                style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text }} />
            </div>
            <div style={{ marginBottom:14 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>End Date <span style={{ fontSize:10, color:C.textXS, fontWeight:400 }}>(optional)</span></label>
              <input type="date" value={form.endDate} onChange={f(v => ({ endDate:v }))}
                style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text }} />
            </div>
            <div style={{ marginBottom:14 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Expected Return Date <span style={{ fontSize:10, color:C.textXS, fontWeight:400 }}>(optional)</span></label>
              <input type="date" value={form.returnDate} onChange={f(v => ({ returnDate:v }))}
                style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text }} />
            </div>

            {/* Duration preview */}
            {form.startDate && form.endDate && form.endDate >= form.startDate && (
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:C.navyL, border:`1px solid #bfdbfe`, borderRadius:8, padding:"9px 14px", marginBottom:14, gridColumn:"span 2" }}>
                <span style={{ fontSize:13, color:"#1e40af" }}>📅 Duration</span>
                <span style={{ fontSize:14, fontWeight:800, color:C.navy }}>{daysBetweenDates(form.startDate, form.endDate)} calendar days</span>
              </div>
            )}

            {/* Backdated notice */}
            {form.startDate && form.startDate < new Date().toISOString().split("T")[0] && (
              <div style={{ gridColumn:"span 2" }}>
                <Alert type="warning">⚠ Start date is in the past — this LOA will be recorded as backdated.</Alert>
              </div>
            )}

            {/* Notes */}
            <div style={{ gridColumn:"span 2", marginBottom:4 }}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>HR Notes / Reason</label>
              <textarea value={form.note} onChange={f(v => ({ note:v }))} placeholder="Enter reason, medical details, approval reference, or any relevant notes…"
                style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, resize:"vertical", minHeight:90, color:C.text }} />
            </div>
          </div>

          {err && <Alert type="error">{err}</Alert>}

          <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:4 }}>
            <Btn variant="secondary" onClick={() => setShowModal(false)}>Cancel</Btn>
            <Btn onClick={handleSave}>{editLoa ? "Save Changes" : "Create LOA Record"}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

function AdminSidebar({ page, setPage, employees, contracts, pendingAccruals, activeLoa, openCases }) {
  return (
    <div style={{ width:214, background:C.white, borderRight:`1px solid ${C.border}`, display:"flex", flexDirection:"column", padding:"14px 0", flexShrink:0 }}>
      <div style={{ padding:"0 12px 14px", borderBottom:`1px solid #f1f5f9`, marginBottom:8 }}>
        <div style={{ display:"flex", gap:8 }}>
          <div style={{ background:C.navyL, borderRadius:8, padding:"8px 10px", flex:1, textAlign:"center" }}>
            <div style={{ fontSize:18, fontWeight:800, color:C.navy }}>{employees.length}</div>
            <div style={{ fontSize:10, color:C.slate }}>Employees</div>
          </div>
          <div style={{ background:C.greenL, borderRadius:8, padding:"8px 10px", flex:1, textAlign:"center" }}>
            <div style={{ fontSize:18, fontWeight:800, color:C.green }}>{Object.keys(contracts).length}</div>
            <div style={{ fontSize:10, color:C.slate }}>Contracts</div>
          </div>
        </div>
      </div>
      <div style={{ padding:"0 10px", flex:1 }}>
        <div style={{ fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.8, padding:"0 8px", marginBottom:6 }}>Management</div>
        {ADMIN_NAV.map(n=>{
          const active = page===n.id;
          const hasPending = n.id==="payperiod" && pendingAccruals>0;
          const hasLoa     = n.id==="loa"        && activeLoa>0;
          const hasCases   = n.id==="cases"      && openCases>0;
          return (
            <div key={n.id} onClick={()=>setPage(n.id)}
              style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 10px", borderRadius:8, cursor:"pointer", marginBottom:2, background:active?C.navyL:"transparent", transition:"all .15s" }}>
              <span style={{ fontSize:13, color:active?C.navy:C.textXS, width:18, textAlign:"center" }}>{n.icon}</span>
              <span style={{ fontSize:13, fontWeight:active?700:500, color:active?C.navy:C.textS, flex:1 }}>{n.label}</span>
              {hasPending && <span style={{ background:C.amber,  color:"#fff", borderRadius:10, fontSize:9, fontWeight:700, padding:"1px 6px" }}>{pendingAccruals}</span>}
              {hasLoa     && <span style={{ background:C.red,    color:"#fff", borderRadius:10, fontSize:9, fontWeight:700, padding:"1px 6px" }}>{activeLoa}</span>}
              {hasCases   && <span style={{ background:C.purple, color:"#fff", borderRadius:10, fontSize:9, fontWeight:700, padding:"1px 6px" }}>{openCases}</span>}
              {n.badge==="new" && !active && !hasLoa && !hasCases && <span style={{ background:C.navyL, color:C.navy, borderRadius:10, fontSize:8, fontWeight:700, padding:"1px 5px" }}>NEW</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── IMPORT PAGE ──────────────────────────────────────────────────────────────
function ImportPage({ employees, setEmployees, contracts, banks, setBanks }) {
  const fileRef = useRef();
  const [stage,    setStage]    = useState("upload"); // upload | preview | done
  const [parsed,   setParsed]   = useState([]);
  const [errors,   setErrors]   = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState("");

  const REQUIRED_COLS = ["employee_id","status","department","start_date","contract_type"];
  const OPTIONAL_COLS = ["full_name","email","role","hours_per_period"];
  const ALL_COLS = [...REQUIRED_COLS, ...OPTIONAL_COLS];

  function parseCSV(text) {
    const lines = text.trim().split(/\r?\n/);
    const headers = lines[0].toLowerCase().split(",").map(h=>h.trim().replace(/[^a-z_]/g,"_").replace(/__+/g,"_").replace(/^_|_$/g,""));
    const rows = [];
    for (let i=1;i<lines.length;i++) {
      if (!lines[i].trim()) continue;
      const vals = lines[i].split(",").map(v=>v.trim().replace(/^"|"$/g,""));
      const row = {};
      headers.forEach((h,j)=>{ row[h]=vals[j]||""; });
      rows.push(row);
    }
    return { headers, rows };
  }

  function validateAndPreview({ headers, rows }) {
    const errs=[], warns=[], preview=[];
    const missing = REQUIRED_COLS.filter(c=>!headers.includes(c));
    if (missing.length) { setErrors([`Missing required columns: ${missing.join(", ")}`]); setWarnings([]); setParsed([]); return; }

    const existingIds = new Set(employees.map(e=>e.id));
    const contractIds = Object.keys(contracts);

    rows.forEach((row,i)=>{
      const line = i+2;
      const rec = { ...row, _line:line, _status:"ok", _action:"new", _issues:[] };

      if (!row.employee_id) { rec._status="error"; rec._issues.push("Missing employee_id"); }
      if (!row.start_date||!/^\d{4}-\d{2}-\d{2}$/.test(row.start_date)) { rec._status="error"; rec._issues.push("start_date must be YYYY-MM-DD"); }
      if (!["Active","Inactive"].includes(row.status)) { rec._status=rec._status||"warn"; rec._issues.push(`status "${row.status}" defaulted to Active`); rec.status="Active"; }
      if (!contractIds.includes(row.contract_type)) { rec._status="error"; rec._issues.push(`Unknown contract_type "${row.contract_type}". Valid: ${contractIds.join(", ")}`); }

      if (existingIds.has(row.employee_id)) {
        rec._action = "update";
        if (rec._status==="ok") rec._status = "update";
        rec._issues.push("Will update existing employee");
      }
      if (rec._status==="error") errs.push(`Row ${line}: ${rec._issues.join("; ")}`);
      else if (rec._status==="warn") warns.push(`Row ${line}: ${rec._issues.join("; ")}`);
      preview.push(rec);
    });

    setErrors(errs); setWarnings(warns); setParsed(preview); setStage("preview");
  }

  async function processFile(file) {
    setFileName(file.name);
    const isExcel = file.name.endsWith(".xlsx")||file.name.endsWith(".xls");
    if (isExcel) {
      // Parse Excel by reading as binary and extracting CSV-like structure
      // We'll use a simple approach: read as text and detect if SheetJS-like
      try {
        const text = await file.text();
        // For xlsx demo: if it has commas, treat as CSV (real xlsx needs SheetJS)
        if (text.includes(",")) { validateAndPreview(parseCSV(text)); }
        else { setErrors(["For .xlsx files, please ensure the file is saved as CSV-compatible or use CSV format instead."]); setWarnings([]); }
      } catch { setErrors(["Could not read Excel file. Try saving as CSV."]); }
    } else {
      const text = await file.text();
      validateAndPreview(parseCSV(text));
    }
  }

  function handleDrop(e) {
    e.preventDefault(); setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  function handleFileInput(e) {
    const file = e.target.files[0];
    if (file) processFile(file);
  }

  function handleImport() {
    const toImport = parsed.filter(r=>r._status!=="error");
    const newEmps = [], updatedEmps = [];
    toImport.forEach(r=>{
      const emp = {
        id:          r.employee_id,
        name:        r.full_name || r.employee_id,
        email:       r.email || "",
        dept:        r.department || "",
        role:        r.role || "",
        contractId:  r.contract_type,
        startDate:   r.start_date,
        status:      r.status || "Active",
        initials:    initials(r.full_name||r.employee_id),
        hoursPerPeriod: parseFloat(r.hours_per_period)||80,
      };
      if (r._action==="update") updatedEmps.push(emp);
      else newEmps.push(emp);
    });
    setEmployees(prev => {
      const updated = prev.map(e=>{ const u=updatedEmps.find(u=>u.id===e.id); return u?{...e,...u}:e; });
      return [...updated, ...newEmps];
    });
    // Ensure each new employee's contract has a bank
    setBanks(prev=>{
      const next={...prev};
      newEmps.forEach(e=>{ if (!next[e.contractId]) next[e.contractId]=makeDefaultBank(); });
      return next;
    });
    setStage("done");
  }

  function downloadTemplate() {
    const header = ALL_COLS.join(",");
    const sample = [
      "EMP-1001,Active,Engineering,2026-01-15,SEIU,Jane Smith,jane@co.com,Engineer,80",
      "EMP-1002,Active,HR,2026-02-01,C2,Bob Lee,bob@co.com,HR Analyst,40",
    ].join("\n");
    const blob = new Blob([header+"\n"+sample], { type:"text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download="workforce_import_template.csv"; a.click();
  }

  const good    = parsed.filter(r=>r._status!=="error").length;
  const errRows = parsed.filter(r=>r._status==="error").length;

  return (
    <div style={{ animation:"slideIn .25s ease" }}>
      <div style={{ marginBottom:22 }}>
        <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>Import Employees</div>
        <div style={{ fontSize:13, color:C.slate }}>Bulk-add or update employees from a CSV or Excel file</div>
      </div>

      {stage==="done" ? (
        <div style={{ maxWidth:540 }}>
          <Alert type="success">{good} employee{good!==1?"s":""} imported/updated successfully.</Alert>
          <div style={{ display:"flex", gap:10, marginTop:8 }}>
            <Btn onClick={()=>{ setStage("upload"); setParsed([]); setErrors([]); setWarnings([]); setFileName(""); }}>Import Another File</Btn>
            <Btn variant="secondary" onClick={downloadTemplate}>⬇ Download Template</Btn>
          </div>
        </div>
      ) : stage==="upload" ? (
        <div style={{ maxWidth:600 }}>
          {/* Drop zone */}
          <div
            onDragOver={e=>{e.preventDefault();setDragging(true);}}
            onDragLeave={()=>setDragging(false)}
            onDrop={handleDrop}
            onClick={()=>fileRef.current.click()}
            style={{ border:`2px dashed ${dragging?C.navy:C.border}`, borderRadius:14, padding:"48px 32px", textAlign:"center", cursor:"pointer", background:dragging?C.navyL:"#fafafa", transition:"all .2s", marginBottom:20 }}>
            <div style={{ fontSize:40, marginBottom:12 }}>📂</div>
            <div style={{ fontSize:15, fontWeight:700, color:C.text, marginBottom:6 }}>Drop your file here or click to browse</div>
            <div style={{ fontSize:13, color:C.slate, marginBottom:12 }}>Supports CSV (.csv) and Excel (.xlsx) files</div>
            <Btn variant="secondary" onClick={e=>{e.stopPropagation();fileRef.current.click();}}>Browse Files</Btn>
            <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" style={{ display:"none" }} onChange={handleFileInput} />
          </div>

          {errors.length>0 && errors.map((e,i)=><Alert key={i} type="error">{e}</Alert>)}

          {/* Column reference */}
          <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"18px 20px", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
            <div style={{ fontSize:13, fontWeight:700, color:C.text, marginBottom:12, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span>Expected Column Format</span>
              <Btn size="sm" variant="secondary" onClick={downloadTemplate}>⬇ Download Template</Btn>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6 }}>
              {ALL_COLS.map(col=>{
                const req = REQUIRED_COLS.includes(col);
                return (
                  <div key={col} style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 10px", borderRadius:7, background:req?C.navyL:"#f8fafc", border:`1px solid ${req?C.navy+"25":C.border}` }}>
                    <span style={{ fontSize:11, fontWeight:700, color:req?C.navy:C.slate, fontFamily:"monospace" }}>{col}</span>
                    {req ? <span style={{ fontSize:9, fontWeight:700, color:C.navy, background:C.navy+"18", borderRadius:4, padding:"1px 5px" }}>REQUIRED</span>
                          : <span style={{ fontSize:9, color:C.textXS }}>optional</span>}
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop:12, fontSize:11, color:C.textXS }}>
              Valid contract_type values: <strong>{Object.keys(initContracts).join(", ")}</strong><br/>
              start_date format: <strong>YYYY-MM-DD</strong> &nbsp;·&nbsp; status: <strong>Active</strong> or <strong>Inactive</strong>
            </div>
          </div>
        </div>
      ) : (
        /* PREVIEW STAGE */
        <div>
          <div style={{ display:"flex", gap:12, marginBottom:18, flexWrap:"wrap" }}>
            <div style={{ background:C.greenL, border:`1px solid #bbf7d0`, borderRadius:10, padding:"10px 16px", display:"flex", gap:10, alignItems:"center" }}>
              <span style={{ fontSize:20, fontWeight:800, color:C.green }}>{good}</span>
              <span style={{ fontSize:12, color:C.green }}>Ready to import</span>
            </div>
            {errRows>0 && <div style={{ background:C.redL, border:`1px solid #fecaca`, borderRadius:10, padding:"10px 16px", display:"flex", gap:10, alignItems:"center" }}>
              <span style={{ fontSize:20, fontWeight:800, color:C.red }}>{errRows}</span>
              <span style={{ fontSize:12, color:C.red }}>Rows with errors (skipped)</span>
            </div>}
            {warnings.length>0 && <div style={{ background:C.amberL, border:`1px solid #fde68a`, borderRadius:10, padding:"10px 16px", display:"flex", gap:10, alignItems:"center" }}>
              <span style={{ fontSize:20, fontWeight:800, color:C.amber }}>{warnings.length}</span>
              <span style={{ fontSize:12, color:C.amber }}>Warnings</span>
            </div>}
            <div style={{ marginLeft:"auto", display:"flex", gap:8 }}>
              <Btn variant="secondary" onClick={()=>setStage("upload")}>← Back</Btn>
              <Btn onClick={handleImport} disabled={good===0}>Import {good} Employee{good!==1?"s":""}</Btn>
            </div>
          </div>

          {errors.length>0 && <div style={{ marginBottom:14 }}>{errors.map((e,i)=><Alert key={i} type="error">{e}</Alert>)}</div>}
          {warnings.length>0 && <div style={{ marginBottom:14 }}>{warnings.map((w,i)=><Alert key={i} type="warning">{w}</Alert>)}</div>}

          <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
            <div style={{ padding:"12px 18px", borderBottom:`1px solid #f1f5f9`, fontSize:13, fontWeight:700, color:C.text }}>
              Preview — {fileName}
            </div>
            <div style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
                <thead>
                  <tr style={{ background:"#f8fafc" }}>
                    {["","Row","ID","Name","Department","Contract","Start Date","Status","Hours/PP","Action","Issues"].map(h=>
                      <th key={h} style={{ textAlign:"left", padding:"9px 14px", fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, borderBottom:`1px solid ${C.border}`, whiteSpace:"nowrap" }}>{h}</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {parsed.map((r,i)=>{
                    const ct = contracts[r.contract_type];
                    const statusColor = { ok:C.green, update:C.amber, warn:C.amber, error:C.red }[r._status]||C.slate;
                    const statusIcon  = { ok:"✓", update:"↻", warn:"⚠", error:"✕" }[r._status]||"?";
                    return (
                      <tr key={i} style={{ borderBottom:`1px solid #f8fafc`, background:r._status==="error"?"#fff5f5":r._status==="update"?C.amberL:"transparent" }}>
                        <td style={{ padding:"10px 14px" }}>
                          <span style={{ fontSize:14, color:statusColor }}>{statusIcon}</span>
                        </td>
                        <td style={{ padding:"10px 14px", color:C.textXS, fontSize:11 }}>{r._line}</td>
                        <td style={{ padding:"10px 14px", fontWeight:600, color:C.text, fontFamily:"monospace", fontSize:11 }}>{r.employee_id||"—"}</td>
                        <td style={{ padding:"10px 14px", color:C.textS }}>{r.full_name||<span style={{color:C.textXS}}>—</span>}</td>
                        <td style={{ padding:"10px 14px", color:C.textS }}>{r.department||"—"}</td>
                        <td style={{ padding:"10px 14px" }}>{ct?<Pill color={ct.color}>{ct.name}</Pill>:<span style={{color:C.red,fontSize:11}}>{r.contract_type||"—"}</span>}</td>
                        <td style={{ padding:"10px 14px", color:C.textS }}>{r.start_date||"—"}</td>
                        <td style={{ padding:"10px 14px" }}><StatusBadge s={r.status==="Active"?"Active":"Inactive"} /></td>
                        <td style={{ padding:"10px 14px", color:C.textS }}>{r.hours_per_period||"80"}</td>
                        <td style={{ padding:"10px 14px" }}>
                          <span style={{ background:r._action==="update"?C.amberL:C.greenL, color:r._action==="update"?C.amber:C.green, border:`1px solid ${r._action==="update"?"#fde68a":"#bbf7d0"}`, borderRadius:20, padding:"2px 8px", fontSize:10, fontWeight:700 }}>
                            {r._action==="update"?"UPDATE":"NEW"}
                          </span>
                        </td>
                        <td style={{ padding:"10px 14px", color:r._status==="error"?C.red:C.slate, fontSize:11, maxWidth:200 }}>
                          {r._issues.length>0?r._issues.join("; "):"—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── PAY PERIOD PAGE ──────────────────────────────────────────────────────────
function PayPeriodPage({ employees, contracts, banks, setBanks, payHistory, setPayHistory }) {
  const currentPP     = getCurrentPayPeriod();
  const lastRun       = payHistory.length>0 ? payHistory[payHistory.length-1].period : 0;
  const nextPP        = lastRun+1;
  const [selected,    setSelected]    = useState(nextPP);
  const [preview,     setPreview]     = useState(null);  // computed accruals
  const [pending,     setPending]     = useState([]);    // manual-confirm list
  const [confirming,  setConfirming]  = useState(false);

  function computeAccruals(ppNum) {
    const results = [];
    employees.filter(e=>e.status==="Active").forEach(e=>{
      const ct   = contracts[e.contractId];
      const bank = banks[e.contractId];
      if (!ct||!bank) return;
      const lineItems = [];
      LEAVE_TYPES.forEach(lt=>{
        const b = bank[lt.id];
        if (!b||b.accrualType==="manual") return;
        let accrual = 0;
        if (b.accrualType==="monthly"||b.accrualType==="annually") {
          accrual = biweeklyAccrual(b);
        } else if (b.accrualType==="hours") {
          accrual = fmtD(b.rate*(e.hoursPerPeriod||80));
        }
        if (accrual<=0) return;
        const newBal = b.max!=null ? Math.min(b.max, fmtD((b.balance||0)+accrual)) : fmtD((b.balance||0)+accrual);
        const capped  = newBal < fmtD((b.balance||0)+accrual);
        lineItems.push({ ltId:lt.id, ltLabel:lt.label, ltIcon:lt.icon, ltColor:lt.color, ltBg:lt.bg, accrual, currentBal:b.balance||0, newBal, capped });
      });
      if (lineItems.length>0) {
        results.push({ empId:e.id, empName:e.name, empInitials:e.initials, contractId:e.contractId, contractName:ct.name, contractColor:ct.color, autoAccrue:ct.autoAccrue, lineItems });
      }
    });
    return results;
  }

  function handlePreview() {
    const res = computeAccruals(selected);
    setPreview(res);
    setPending(res.filter(r=>!r.autoAccrue).map(r=>r.empId));
  }

  function handleRunAuto() {
    if (!preview) return;
    const toRun = preview.filter(r=>r.autoAccrue);
    applyAccruals(toRun, selected);
  }

  function handleConfirmManual(empId) {
    const toRun = preview.filter(r=>r.empId===empId);
    applyAccruals(toRun, selected, true);
    setPending(prev=>prev.filter(id=>id!==empId));
  }

  function handleRunAll() {
    if (!preview) return;
    applyAccruals(preview, selected);
    setPending([]);
  }

  function applyAccruals(rows, ppNum, isManual=false) {
    setBanks(prev=>{
      const next = { ...prev };
      rows.forEach(r=>{
        const bankCopy = { ...next[r.contractId] };
        r.lineItems.forEach(li=>{
          bankCopy[li.ltId] = { ...bankCopy[li.ltId], balance: li.newBal };
        });
        next[r.contractId] = bankCopy;
      });
      return next;
    });
    setPayHistory(prev=>[...prev, {
      period:ppNum, label:getPayPeriodLabel(ppNum), ranAt:new Date().toLocaleString(), isManual,
      summary: rows.map(r=>({ empId:r.empId, empName:r.empName, lineItems:r.lineItems })),
    }]);
    if (!isManual) { setPreview(null); }
  }

  const autoRows    = preview?.filter(r=>r.autoAccrue)   || [];
  const manualRows  = preview?.filter(r=>!r.autoAccrue)  || [];
  const stillPending = manualRows.filter(r=>pending.includes(r.empId));

  return (
    <div style={{ animation:"slideIn .25s ease" }}>
      <div style={{ marginBottom:22 }}>
        <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>Pay Period Accrual</div>
        <div style={{ fontSize:13, color:C.slate }}>Bi-weekly accrual processor — every 14 days. Current system pay period: <strong>PP{currentPP}</strong></div>
      </div>

      {/* Period selector */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:14, marginBottom:22 }}>
        <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"16px 18px", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
          <div style={{ fontSize:11, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, marginBottom:8 }}>Select Pay Period</div>
          <select value={selected} onChange={e=>{ setSelected(+e.target.value); setPreview(null); }}
            style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text }}>
            {Array.from({length:Math.max(currentPP,lastRun+2)},(_,i)=>i+1).map(n=>(
              <option key={n} value={n}>{getPayPeriodLabel(n)}{n<=lastRun?" (processed)":n===nextPP?" ← next":"" }</option>
            ))}
          </select>
        </div>
        <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"16px 18px", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
          <div style={{ fontSize:11, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Last Processed</div>
          {lastRun>0 ? <>
            <div style={{ fontSize:14, fontWeight:700, color:C.text }}>PP{lastRun}</div>
            <div style={{ fontSize:11, color:C.slate }}>{payHistory[payHistory.length-1]?.ranAt}</div>
          </> : <div style={{ fontSize:13, color:C.textXS }}>No pay periods run yet</div>}
        </div>
        <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"16px 18px", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
          <div style={{ fontSize:11, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Eligible Employees</div>
          <div style={{ fontSize:22, fontWeight:800, color:C.navy }}>{employees.filter(e=>e.status==="Active").length}</div>
          <div style={{ fontSize:11, color:C.slate }}>active employees</div>
        </div>
      </div>

      {selected<=lastRun && (
        <Alert type="warning">Pay Period {selected} has already been processed. Re-running may double-accrue balances.</Alert>
      )}

      {!preview && (
        <div style={{ display:"flex", gap:10, marginBottom:22 }}>
          <Btn onClick={handlePreview}>🔍 Preview Accruals for {getPayPeriodLabel(selected)}</Btn>
        </div>
      )}

      {preview && (
        <>
          <div style={{ display:"flex", gap:10, marginBottom:18, flexWrap:"wrap", alignItems:"center" }}>
            <div style={{ fontSize:14, fontWeight:700, color:C.text, flex:1 }}>
              Accrual Preview — {getPayPeriodLabel(selected)}
            </div>
            {autoRows.length>0 && <Btn variant="success" onClick={handleRunAuto}>▶ Auto-Accrue {autoRows.length} Employee{autoRows.length!==1?"s":""}</Btn>}
            {stillPending.length>0 && <Btn variant="warning" onClick={handleRunAll}>⚡ Confirm All Pending ({stillPending.length})</Btn>}
            <Btn variant="secondary" onClick={()=>setPreview(null)}>✕ Cancel</Btn>
          </div>

          {/* Auto-accrue section */}
          {autoRows.length>0 && (
            <div style={{ marginBottom:20 }}>
              <div style={{ fontSize:12, fontWeight:700, color:C.green, textTransform:"uppercase", letterSpacing:.5, marginBottom:10, display:"flex", alignItems:"center", gap:6 }}>
                <span style={{ background:C.greenL, borderRadius:6, padding:"2px 8px" }}>⚡ Auto-Accrue — {autoRows.length} employee{autoRows.length!==1?"s":""}</span>
                <span style={{ fontSize:11, color:C.textXS, fontWeight:400, textTransform:"none" }}>These contracts accrue automatically</span>
              </div>
              <div style={{ display:"grid", gap:10 }}>
                {autoRows.map(r=><AccrualCard key={r.empId} row={r} />)}
              </div>
            </div>
          )}

          {/* Manual-confirm section */}
          {manualRows.length>0 && (
            <div>
              <div style={{ fontSize:12, fontWeight:700, color:C.amber, textTransform:"uppercase", letterSpacing:.5, marginBottom:10, display:"flex", alignItems:"center", gap:6 }}>
                <span style={{ background:C.amberL, borderRadius:6, padding:"2px 8px" }}>⏸ Pending Confirmation — {stillPending.length} remaining</span>
                <span style={{ fontSize:11, color:C.textXS, fontWeight:400, textTransform:"none" }}>HR must confirm each manually</span>
              </div>
              <div style={{ display:"grid", gap:10 }}>
                {manualRows.map(r=>(
                  <AccrualCard key={r.empId} row={r}
                    confirmed={!pending.includes(r.empId)}
                    onConfirm={()=>handleConfirmManual(r.empId)} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* History */}
      {payHistory.length>0 && (
        <div style={{ marginTop:32 }}>
          <div style={{ fontSize:14, fontWeight:700, color:C.text, marginBottom:14 }}>Pay Period History</div>
          <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
              <thead>
                <tr style={{ background:"#f8fafc" }}>
                  {["Period","Date Range","Processed At","Employees","Type"].map(h=>
                    <th key={h} style={{ textAlign:"left", padding:"9px 16px", fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, borderBottom:`1px solid ${C.border}` }}>{h}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {[...payHistory].reverse().map((h,i)=>(
                  <tr key={i} style={{ borderBottom:`1px solid #f8fafc` }}>
                    <td style={{ padding:"11px 16px" }}><span style={{ fontWeight:700, color:C.navy }}>PP{h.period}</span></td>
                    <td style={{ padding:"11px 16px", color:C.textS, fontSize:12 }}>{h.label.replace(/^PP\d+: /,"")}</td>
                    <td style={{ padding:"11px 16px", color:C.slate, fontSize:12 }}>{h.ranAt}</td>
                    <td style={{ padding:"11px 16px", color:C.textS }}>{h.summary.length} employee{h.summary.length!==1?"s":""}</td>
                    <td style={{ padding:"11px 16px" }}>
                      {h.isManual
                        ? <Badge label="Manual Confirm" color={C.amber} />
                        : <Badge label="Auto-Processed" color={C.green} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function AccrualCard({ row, confirmed=false, onConfirm }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ background:C.white, border:`1px solid ${confirmed?"#bbf7d0":C.border}`, borderRadius:12, overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,.04)", transition:"border .2s" }}>
      <div style={{ padding:"14px 18px", display:"flex", alignItems:"center", gap:14, cursor:"pointer", background:confirmed?C.greenL:C.white }} onClick={()=>setOpen(o=>!o)}>
        <Avatar name={row.empName} initials={row.empInitials} size={34} color={row.contractColor} />
        <div style={{ flex:1 }}>
          <div style={{ fontSize:13, fontWeight:700, color:C.text }}>{row.empName}</div>
          <div style={{ fontSize:11, color:C.slate }}><Pill color={row.contractColor}>{row.contractName}</Pill></div>
        </div>
        <div style={{ display:"flex", gap:6, alignItems:"center" }}>
          {row.lineItems.slice(0,3).map(li=>(
            <span key={li.ltId} style={{ background:li.ltBg, color:li.ltColor, borderRadius:6, fontSize:10, fontWeight:700, padding:"3px 8px", border:`1px solid ${li.ltColor}20` }}>
              {li.ltIcon} +{fmt(li.accrual)}d
            </span>
          ))}
          {row.lineItems.length>3 && <span style={{ fontSize:11, color:C.textXS }}>+{row.lineItems.length-3} more</span>}
        </div>
        {confirmed
          ? <span style={{ color:C.green, fontSize:13, fontWeight:700 }}>✓ Confirmed</span>
          : onConfirm
            ? <Btn size="sm" variant="success" onClick={e=>{e.stopPropagation();onConfirm();}}>✓ Confirm</Btn>
            : null}
        <span style={{ color:C.textXS, fontSize:12 }}>{open?"▲":"▼"}</span>
      </div>
      {open && (
        <div style={{ borderTop:`1px solid #f1f5f9`, padding:"14px 18px" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
            <thead>
              <tr style={{ borderBottom:`1px solid #f1f5f9` }}>
                {["Leave Type","Accrual","Current Balance","New Balance",""].map(h=>
                  <th key={h} style={{ textAlign:"left", padding:"5px 8px", fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.4 }}>{h}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {row.lineItems.map(li=>(
                <tr key={li.ltId}>
                  <td style={{ padding:"8px 8px" }}><span style={{ fontSize:13 }}>{li.ltIcon}</span> {li.ltLabel}</td>
                  <td style={{ padding:"8px 8px", color:C.green, fontWeight:700 }}>+{fmt(li.accrual)}d</td>
                  <td style={{ padding:"8px 8px", color:C.textS }}>{fmt(li.currentBal)}d</td>
                  <td style={{ padding:"8px 8px", fontWeight:700, color:li.ltColor }}>{fmt(li.newBal)}d {li.capped && <span style={{ fontSize:10, color:C.amber }}>(capped at max)</span>}</td>
                  <td style={{ padding:"8px 8px" }}>
                    <div style={{ width:80, height:4, background:"#f1f5f9", borderRadius:4, overflow:"hidden" }}>
                      <div style={{ width:`${Math.min(100,(li.newBal/(li.newBal+1))*100)}%`, height:"100%", background:li.ltColor }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── EMPLOYEES PAGE ───────────────────────────────────────────────────────────
function EmployeesPage({ employees, setEmployees, contracts }) {
  const [showModal, setShowModal] = useState(false);
  const [editEmp,   setEditEmp]   = useState(null);
  const [search,    setSearch]    = useState("");
  const [form,      setForm]      = useState({ name:"", dept:"", role:"", contractId:"SEIU", email:"", startDate:"", status:"Active", hoursPerPeriod:"80" });
  const [err,       setErr]       = useState("");

  const filtered = employees.filter(e=>
    e.name.toLowerCase().includes(search.toLowerCase())||
    e.id.toLowerCase().includes(search.toLowerCase())||
    e.dept.toLowerCase().includes(search.toLowerCase())
  );

  function openNew() { setEditEmp(null); setForm({ name:"", dept:"", role:"", contractId:Object.keys(contracts)[0]||"SEIU", email:"", startDate:"", status:"Active", hoursPerPeriod:"80" }); setErr(""); setShowModal(true); }
  function openEdit(e) { setEditEmp(e); setForm({ name:e.name, dept:e.dept, role:e.role, contractId:e.contractId, email:e.email, startDate:e.startDate, status:e.status, hoursPerPeriod:String(e.hoursPerPeriod||80) }); setErr(""); setShowModal(true); }
  function handleDelete(id) { setEmployees(prev=>prev.filter(e=>e.id!==id)); }

  function handleSave() {
    if (!form.name.trim()) return setErr("Full name is required.");
    if (!form.email.trim()) return setErr("Email is required.");
    if (!form.startDate)    return setErr("Start date is required.");
    if (editEmp) {
      setEmployees(prev=>prev.map(e=>e.id===editEmp.id?{...e,...form,initials:initials(form.name),hoursPerPeriod:parseFloat(form.hoursPerPeriod)||80}:e));
    } else {
      setEmployees(prev=>[...prev,{id:genId(),...form,initials:initials(form.name),hoursPerPeriod:parseFloat(form.hoursPerPeriod)||80}]);
    }
    setShowModal(false);
  }

  const f = v => e => setForm(p=>({...p,...v(e.target.value)}));

  return (
    <div style={{ animation:"slideIn .25s ease" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:22 }}>
        <div>
          <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>Employees</div>
          <div style={{ fontSize:13, color:C.slate }}>{employees.length} total · {employees.filter(e=>e.status==="Active").length} active</div>
        </div>
        <div style={{ display:"flex", gap:10 }}>
          <Btn variant="secondary" onClick={()=>{}}>⬇ Export CSV</Btn>
          <Btn onClick={openNew}>+ New Employee</Btn>
        </div>
      </div>

      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, ID, department…"
        style={{ width:"100%", maxWidth:340, border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 14px", fontSize:13, fontFamily:FONT, color:C.text, marginBottom:16 }} />

      <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
        <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
          <thead>
            <tr style={{ background:"#f8fafc" }}>
              {["Employee","Email","Contract","Department","Role","Hrs/PP","Status","Start","Actions"].map(h=>
                <th key={h} style={{ textAlign:"left", padding:"10px 14px", fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, borderBottom:`1px solid ${C.border}` }}>{h}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {filtered.map(e=>{
              const ct=contracts[e.contractId];
              return (
                <tr key={e.id} style={{ borderBottom:`1px solid #f8fafc` }}>
                  <td style={{ padding:"12px 14px" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:9 }}>
                      <Avatar name={e.name} initials={e.initials} size={30} color={ct?.color||C.navy} />
                      <div><div style={{ fontWeight:600, color:C.text }}>{e.name}</div><div style={{ fontSize:10, color:C.textXS }}>{e.id}</div></div>
                    </div>
                  </td>
                  <td style={{ padding:"12px 14px", color:C.slate, fontSize:12 }}>{e.email||"—"}</td>
                  <td style={{ padding:"12px 14px" }}>{ct?<Pill color={ct.color}>{ct.name}</Pill>:"—"}</td>
                  <td style={{ padding:"12px 14px", color:C.textS }}>{e.dept}</td>
                  <td style={{ padding:"12px 14px", color:C.textS, fontSize:12 }}>{e.role}</td>
                  <td style={{ padding:"12px 14px", color:C.textS, fontSize:12 }}>{e.hoursPerPeriod||80}h</td>
                  <td style={{ padding:"12px 14px" }}><StatusBadge s={e.status} /></td>
                  <td style={{ padding:"12px 14px", color:C.slate, fontSize:12 }}>{e.startDate}</td>
                  <td style={{ padding:"12px 14px" }}>
                    <div style={{ display:"flex", gap:6 }}>
                      <Btn size="sm" variant="secondary" onClick={()=>openEdit(e)}>Edit</Btn>
                      <Btn size="sm" variant="danger" onClick={()=>handleDelete(e.id)}>✕</Btn>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length===0 && <tr><td colSpan={9} style={{ padding:"32px", textAlign:"center", color:C.textXS }}>No employees found.</td></tr>}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal title={editEmp?"Edit Employee":"New Employee"} subtitle={editEmp?`Editing ${editEmp.name}`:"Add a new employee manually"} onClose={()=>setShowModal(false)}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0 16px" }}>
            <Input label="Full Name" value={form.name} onChange={f(v=>({name:v}))} required placeholder="Jane Smith" />
            <Input label="Email" type="email" value={form.email} onChange={f(v=>({email:v}))} required placeholder="jane@company.com" />
            <Input label="Department" value={form.dept} onChange={f(v=>({dept:v}))} placeholder="Engineering" />
            <Input label="Role / Title" value={form.role} onChange={f(v=>({role:v}))} placeholder="Senior Engineer" />
            <Input label="Start Date" type="date" value={form.startDate} onChange={f(v=>({startDate:v}))} required />
            <Input label="Hours Per Pay Period" type="number" value={form.hoursPerPeriod} onChange={f(v=>({hoursPerPeriod:v}))} hint="Used for hours-based accrual contracts" />
            <Select label="Status" value={form.status} onChange={f(v=>({status:v}))} options={[{value:"Active",label:"Active"},{value:"Inactive",label:"Inactive"}]} />
            <Select label="Contract" value={form.contractId} onChange={f(v=>({contractId:v}))} required options={Object.values(contracts).map(c=>({value:c.id,label:`${c.id} — ${c.name}`}))} />
          </div>
          {err && <Alert type="error">{err}</Alert>}
          <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
            <Btn variant="secondary" onClick={()=>setShowModal(false)}>Cancel</Btn>
            <Btn onClick={handleSave}>{editEmp?"Save Changes":"Create Employee"}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── CONTRACTS PAGE ───────────────────────────────────────────────────────────
function ContractsPage({ contracts, setContracts, banks, setBanks }) {
  const [showModal, setShowModal] = useState(false);
  const [editC,     setEditC]     = useState(null);
  const [form,      setForm]      = useState({ name:"", fullName:"", color:C.navy, autoAccrue:true });
  const [err,       setErr]       = useState("");

  function openNew() { setEditC(null); setForm({ name:"", fullName:"", color:C.navy, autoAccrue:true }); setErr(""); setShowModal(true); }
  function openEdit(c) { setEditC(c); setForm({ name:c.name, fullName:c.fullName, color:c.color, autoAccrue:c.autoAccrue }); setErr(""); setShowModal(true); }
  function handleSave() {
    if (!form.name.trim()) return setErr("Contract name is required.");
    if (!form.fullName.trim()) return setErr("Full name is required.");
    if (editC) {
      setContracts(prev=>({...prev,[editC.id]:{...prev[editC.id],...form}}));
    } else {
      const id=(form.name.replace(/\s+/g,"").toUpperCase().slice(0,6))+Math.floor(10+Math.random()*90);
      setContracts(prev=>({...prev,[id]:{id,...form}}));
      setBanks(prev=>({...prev,[id]:makeDefaultBank()}));
    }
    setShowModal(false);
  }
  function handleDelete(id) {
    setContracts(prev=>{const n={...prev};delete n[id];return n;});
    setBanks(prev=>{const n={...prev};delete n[id];return n;});
  }

  const f = v => e => setForm(p=>({...p,...v(e.target.value)}));

  return (
    <div style={{ animation:"slideIn .25s ease" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:22 }}>
        <div>
          <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>Contracts</div>
          <div style={{ fontSize:13, color:C.slate }}>{Object.keys(contracts).length} contract types</div>
        </div>
        <Btn onClick={openNew}>+ New Contract</Btn>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:14 }}>
        {Object.values(contracts).map(c=>{
          const bank=banks[c.id];
          const totalBal=bank?Object.values(bank).reduce((s,b)=>s+b.balance,0):0;
          return (
            <div key={c.id} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"18px 20px", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ width:38, height:38, borderRadius:10, background:`${c.color}14`, border:`1.5px solid ${c.color}30`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                    <span style={{ fontSize:13, fontWeight:800, color:c.color }}>{c.id.slice(0,2)}</span>
                  </div>
                  <div>
                    <div style={{ fontSize:14, fontWeight:700, color:C.text }}>{c.name}</div>
                    <div style={{ fontSize:11, color:C.textXS }}>{c.id}</div>
                  </div>
                </div>
                <div style={{ display:"flex", gap:6 }}>
                  <Btn size="sm" variant="secondary" onClick={()=>openEdit(c)}>Edit</Btn>
                  <Btn size="sm" variant="danger" onClick={()=>handleDelete(c.id)}>✕</Btn>
                </div>
              </div>
              <div style={{ fontSize:12, color:C.slate, marginBottom:10 }}>{c.fullName}</div>
              <div style={{ marginBottom:10 }}>
                {c.autoAccrue
                  ? <Badge label="⚡ Auto-Accrue" color={C.green} bg={C.greenL} />
                  : <Badge label="⏸ Manual Confirm" color={C.amber} bg={C.amberL} />}
              </div>
              {bank && <div style={{ display:"flex", gap:5, flexWrap:"wrap", marginBottom:10 }}>
                {LEAVE_TYPES.map(lt=>{ const b=bank[lt.id]; return b?<span key={lt.id} style={{ background:lt.bg,color:lt.color,border:`1px solid ${lt.color}25`,borderRadius:6,fontSize:10,fontWeight:600,padding:"2px 7px" }}>{lt.short}: {fmt(b.balance)}d</span>:null; })}
              </div>}
              <div style={{ paddingTop:10, borderTop:`1px solid #f1f5f9`, display:"flex", justifyContent:"space-between", fontSize:12 }}>
                <span style={{ color:C.textXS }}>Total available</span>
                <span style={{ fontWeight:700, color:c.color }}>{fmt(totalBal)} days</span>
              </div>
            </div>
          );
        })}
      </div>

      {showModal && (
        <Modal title={editC?"Edit Contract":"New Contract"} subtitle="A default leave bank will be auto-created for new contracts" onClose={()=>setShowModal(false)}>
          <Input label="Short Name" value={form.name} onChange={f(v=>({name:v}))} required placeholder="e.g. SEIU, Full-Time" />
          <Input label="Full Contract Name" value={form.fullName} onChange={f(v=>({fullName:v}))} required placeholder="e.g. Service Employees International Union" />
          <div style={{ marginBottom:14 }}>
            <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:8 }}>Contract Colour</label>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:8 }}>
              {CONTRACT_COLORS.map(col=>(
                <div key={col} onClick={()=>setForm(p=>({...p,color:col}))}
                  style={{ width:28, height:28, borderRadius:"50%", background:col, cursor:"pointer", border:`3px solid ${form.color===col?"#0f172a":"transparent"}` }} />
              ))}
            </div>
            <input type="color" value={form.color} onChange={f(v=>({color:v}))} style={{ width:36, height:30, border:"none", borderRadius:6, cursor:"pointer" }} />
          </div>
          <div style={{ marginBottom:16 }}>
            <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:8 }}>Pay Period Accrual Mode</label>
            <div style={{ display:"flex", gap:10 }}>
              {[{v:true,label:"⚡ Auto-Accrue",sub:"Balances update automatically each pay period",c:C.green},{v:false,label:"⏸ Manual Confirm",sub:"HR must approve each accrual run",c:C.amber}].map(o=>(
                <div key={String(o.v)} onClick={()=>setForm(p=>({...p,autoAccrue:o.v}))}
                  style={{ flex:1, border:`2px solid ${form.autoAccrue===o.v?o.c:C.border}`, background:form.autoAccrue===o.v?`${o.c}10`:C.white, borderRadius:10, padding:"12px 14px", cursor:"pointer", transition:"all .15s" }}>
                  <div style={{ fontSize:13, fontWeight:700, color:form.autoAccrue===o.v?o.c:C.text }}>{o.label}</div>
                  <div style={{ fontSize:11, color:C.slate, marginTop:3 }}>{o.sub}</div>
                </div>
              ))}
            </div>
          </div>
          {err && <Alert type="error">{err}</Alert>}
          <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
            <Btn variant="secondary" onClick={()=>setShowModal(false)}>Cancel</Btn>
            <Btn onClick={handleSave}>{editC?"Save Changes":"Create Contract"}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── LEAVE BANKS PAGE ─────────────────────────────────────────────────────────
function BanksPage({ banks, setBanks, contracts }) {
  const [sel,      setSel]      = useState(Object.keys(contracts)[0]||"SEIU");
  const [editModal,setEditModal]= useState(null);
  const [form,     setForm]     = useState({});
  const [success,  setSuccess]  = useState("");
  const bank=banks[sel]||{}; const ct=contracts[sel];
  const ACCRUAL_TYPES=["monthly","annually","hours","manual"];

  function openEdit(ltId) {
    const b=bank[ltId];
    setForm({ accrualType:b?.accrualType||"monthly", rate:String(b?.rate||0), balance:String(b?.balance||0), used:String(b?.used||0), max:b?.max!=null?String(b.max):"" });
    setEditModal(ltId); setSuccess("");
  }
  function handleSave() {
    setBanks(prev=>({
      ...prev,
      [sel]:{...prev[sel],[editModal]:{ accrualType:form.accrualType, rate:parseFloat(form.rate)||0, balance:parseFloat(form.balance)||0, used:parseFloat(form.used)||0, max:form.max!==""?parseFloat(form.max):null }}
    }));
    setSuccess(`✓ ${LEAVE_TYPES.find(l=>l.id===editModal)?.label} updated.`);
    setEditModal(null);
  }
  const f = v => e => setForm(p=>({...p,...v(e.target.value)}));
  const missingTypes=LEAVE_TYPES.filter(lt=>!bank[lt.id]);

  return (
    <div style={{ animation:"slideIn .25s ease" }}>
      <div style={{ marginBottom:22 }}>
        <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>Leave Banks</div>
        <div style={{ fontSize:13, color:C.slate }}>Configure entitlements and accrual rates per contract</div>
      </div>
      <div style={{ display:"flex", gap:8, marginBottom:20, flexWrap:"wrap" }}>
        {Object.values(contracts).map(c=>(
          <div key={c.id} onClick={()=>setSel(c.id)}
            style={{ padding:"7px 16px", borderRadius:8, cursor:"pointer", fontSize:13, fontWeight:700, border:`1.5px solid ${sel===c.id?c.color:C.border}`, background:sel===c.id?`${c.color}12`:C.white, color:sel===c.id?c.color:C.textS, transition:"all .15s" }}>
            {c.name}
          </div>
        ))}
      </div>
      {success && <Alert type="success">{success}</Alert>}
      {ct && (
        <>
          <div style={{ background:`${ct.color}08`, border:`1px solid ${ct.color}20`, borderRadius:10, padding:"12px 16px", marginBottom:16, display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:36, height:36, borderRadius:9, background:`${ct.color}18`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, fontWeight:800, color:ct.color }}>{ct.id.slice(0,2)}</div>
            <div>
              <div style={{ fontSize:14, fontWeight:700, color:C.text }}>{ct.name}</div>
              <div style={{ fontSize:11, color:C.slate }}>{ct.fullName}</div>
            </div>
            <div style={{ marginLeft:"auto" }}>
              {ct.autoAccrue?<Badge label="⚡ Auto-Accrue" color={C.green} bg={C.greenL}/>:<Badge label="⏸ Manual Confirm" color={C.amber} bg={C.amberL}/>}
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:18, fontWeight:800, color:ct.color }}>{fmt(Object.values(bank).reduce((s,b)=>s+b.balance,0))}</div>
              <div style={{ fontSize:10, color:C.textXS }}>days available</div>
            </div>
          </div>
          <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
              <thead>
                <tr style={{ background:"#f8fafc" }}>
                  {["Leave Type","Accrual","Rate","Bi-Weekly Earn","Balance","Used","Max",""].map(h=>
                    <th key={h} style={{ textAlign:"left", padding:"10px 16px", fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, borderBottom:`1px solid ${C.border}` }}>{h}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {LEAVE_TYPES.map(lt=>{
                  const b=bank[lt.id]; if(!b) return null;
                  const rateStr=b.accrualType==="hours"?`${b.rate}d/hr`:b.accrualType==="monthly"?`${b.rate}d/mo`:b.accrualType==="annually"?`${b.rate}d/yr`:"—";
                  const bwEarn=biweeklyAccrual(b);
                  return (
                    <tr key={lt.id} style={{ borderBottom:`1px solid #f8fafc` }}>
                      <td style={{ padding:"12px 16px" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                          <div style={{ width:28, height:28, borderRadius:7, background:lt.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:13 }}>{lt.icon}</div>
                          <span style={{ fontWeight:600, color:C.text }}>{lt.label}</span>
                        </div>
                      </td>
                      <td style={{ padding:"12px 16px" }}><span style={{ background:lt.bg, color:lt.color, border:`1px solid ${lt.color}25`, borderRadius:6, padding:"3px 8px", fontSize:11, fontWeight:600 }}>{ACCRUAL_LABEL[b.accrualType]}</span></td>
                      <td style={{ padding:"12px 16px", fontWeight:600, color:C.text }}>{rateStr}</td>
                      <td style={{ padding:"12px 16px" }}>
                        {bwEarn!=null ? <span style={{ background:C.greenL, color:C.green, borderRadius:6, padding:"3px 8px", fontSize:11, fontWeight:700 }}>+{fmt(bwEarn)}d</span>
                          : b.accrualType==="hours" ? <span style={{ color:C.textXS, fontSize:11 }}>by hours</span>
                          : <span style={{ color:C.textXS, fontSize:11 }}>—</span>}
                      </td>
                      <td style={{ padding:"12px 16px" }}><span style={{ fontSize:14, fontWeight:700, color:lt.color }}>{fmt(b.balance)}d</span></td>
                      <td style={{ padding:"12px 16px" }}><span style={{ fontWeight:600, color:C.red }}>{fmt(b.used)}d</span></td>
                      <td style={{ padding:"12px 16px", color:C.slate }}>{b.max!=null?`${b.max}d`:"—"}</td>
                      <td style={{ padding:"12px 16px" }}><Btn size="sm" variant="secondary" onClick={()=>openEdit(lt.id)}>✎ Edit</Btn></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {missingTypes.length>0 && (
            <div style={{ marginTop:12, background:"#f8fafc", border:`1px dashed ${C.border}`, borderRadius:10, padding:"14px 18px" }}>
              <div style={{ fontSize:12, fontWeight:700, color:C.textXS, marginBottom:10, textTransform:"uppercase", letterSpacing:.5 }}>Add Leave Type</div>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                {missingTypes.map(lt=>(
                  <button key={lt.id} onClick={()=>setBanks(prev=>({...prev,[sel]:{...prev[sel],[lt.id]:{accrualType:"annually",rate:0,balance:0,used:0,max:null}}}))}
                    style={{ background:lt.bg, color:lt.color, border:`1px solid ${lt.color}30`, borderRadius:8, padding:"6px 12px", fontSize:12, fontWeight:700, cursor:"pointer", fontFamily:FONT }}>
                    + {lt.icon} {lt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      {editModal && (
        <Modal title={`Edit — ${LEAVE_TYPES.find(l=>l.id===editModal)?.label}`} subtitle={`Contract: ${ct?.name}`} onClose={()=>setEditModal(null)}>
          <Select label="Accrual Method" value={form.accrualType} onChange={f(v=>({accrualType:v}))} options={ACCRUAL_TYPES.map(t=>({value:t,label:ACCRUAL_LABEL[t]}))} />
          {form.accrualType!=="manual" && (
            <Input label={`Rate (days per ${form.accrualType==="hours"?"hour":form.accrualType==="monthly"?"month":"year"})`} type="number" value={form.rate} onChange={f(v=>({rate:v}))} hint={`Bi-weekly earn: ${form.accrualType==="monthly"?fmt(parseFloat(form.rate||0)*12/26):form.accrualType==="annually"?fmt(parseFloat(form.rate||0)/26):"depends on hours"}d per pay period`} />
          )}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 }}>
            <Input label="Opening Balance" type="number" value={form.balance} onChange={f(v=>({balance:v}))} />
            <Input label="Used to Date" type="number" value={form.used} onChange={f(v=>({used:v}))} />
            <Input label="Annual Max (blank=∞)" type="number" value={form.max} onChange={f(v=>({max:v}))} />
          </div>
          <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
            <Btn variant="secondary" onClick={()=>setEditModal(null)}>Cancel</Btn>
            <Btn onClick={handleSave}>Save</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── ASSIGN PAGE ──────────────────────────────────────────────────────────────
function AssignPage({ employees, setEmployees, contracts, banks }) {
  const [success, setSuccess] = useState("");
  function handleAssign(empId, contractId) {
    setEmployees(prev=>prev.map(e=>e.id===empId?{...e,contractId}:e));
    setSuccess("✓ Contract updated."); setTimeout(()=>setSuccess(""),3000);
  }
  return (
    <div style={{ animation:"slideIn .25s ease" }}>
      <div style={{ marginBottom:22 }}>
        <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>Assign Leave Banks</div>
        <div style={{ fontSize:13, color:C.slate }}>Assign or reassign employees to contracts and their leave entitlements</div>
      </div>
      {success && <Alert type="success">{success}</Alert>}
      <div style={{ display:"grid", gap:10 }}>
        {employees.map(e=>{
          const ct=contracts[e.contractId]; const bank=banks[e.contractId];
          const totalBal=bank?Object.values(bank).reduce((s,b)=>s+b.balance,0):0;
          return (
            <div key={e.id} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"16px 20px", display:"flex", alignItems:"center", gap:16, boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
              <Avatar name={e.name} initials={e.initials} size={38} color={ct?.color||C.navy} />
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, fontWeight:700, color:C.text }}>{e.name}</div>
                <div style={{ fontSize:11, color:C.slate }}>{e.id} · {e.dept}</div>
              </div>
              {bank && <div style={{ display:"flex", gap:5, flexWrap:"wrap", maxWidth:260 }}>
                {LEAVE_TYPES.slice(0,3).map(lt=>{ const b=bank[lt.id]; return b?<span key={lt.id} style={{ background:lt.bg,color:lt.color,borderRadius:6,fontSize:10,fontWeight:600,padding:"2px 7px",border:`1px solid ${lt.color}20` }}>{lt.short}: {fmt(b.balance)}d</span>:null; })}
              </div>}
              <div style={{ display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
                <select value={e.contractId} onChange={ev=>handleAssign(e.id,ev.target.value)}
                  style={{ border:`1.5px solid ${ct?.color||C.border}`, background:`${ct?.color||C.navy}10`, color:ct?.color||C.navy, borderRadius:8, padding:"7px 12px", fontSize:12, fontWeight:700, fontFamily:FONT, cursor:"pointer" }}>
                  {Object.values(contracts).map(c=><option key={c.id} value={c.id}>{c.id} — {c.name}</option>)}
                </select>
                <div style={{ textAlign:"center", minWidth:50 }}>
                  <div style={{ fontSize:17, fontWeight:800, color:ct?.color||C.navy }}>{fmt(totalBal)}</div>
                  <div style={{ fontSize:9, color:C.textXS }}>days avail.</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── OVERVIEW ─────────────────────────────────────────────────────────────────
function Overview({ employees, contracts, banks, setPage, pendingAccruals }) {
  const active=employees.filter(e=>e.status==="Active").length;
  return (
    <div style={{ animation:"slideIn .25s ease" }}>
      <div style={{ marginBottom:22 }}>
        <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>Admin Overview</div>
        <div style={{ fontSize:13, color:C.slate }}>Workforce summary — employees, contracts, leave banks</div>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14, marginBottom:24 }}>
        {[
          { label:"Total Employees",  value:employees.length, sub:`${active} active`,             color:C.navy,   bg:C.navyL,   icon:"👥" },
          { label:"Active Contracts", value:Object.keys(contracts).length, sub:"contract types",  color:C.purple, bg:C.purpleL, icon:"📄" },
          { label:"Leave Banks",      value:Object.keys(banks).length,     sub:"configured",      color:C.green,  bg:C.greenL,  icon:"🏦" },
          { label:"Pending Accruals", value:pendingAccruals, sub:"awaiting confirmation",         color:C.amber,  bg:C.amberL,  icon:"⏸",  onClick:()=>setPage("payperiod") },
        ].map(k=>(
          <div key={k.label} onClick={k.onClick} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"16px 18px", boxShadow:"0 1px 3px rgba(0,0,0,.04)", cursor:k.onClick?"pointer":"default" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
              <div style={{ fontSize:11, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5 }}>{k.label}</div>
              <div style={{ width:28, height:28, borderRadius:8, background:k.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:13 }}>{k.icon}</div>
            </div>
            <div style={{ fontSize:26, fontWeight:800, color:k.color, letterSpacing:-.5 }}>{k.value}</div>
            <div style={{ fontSize:11, color:C.textXS, marginTop:2 }}>{k.sub}</div>
          </div>
        ))}
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"3fr 2fr", gap:16 }}>
        {/* Employee table */}
        <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
          <div style={{ padding:"14px 20px", borderBottom:`1px solid #f1f5f9`, display:"flex", justifyContent:"space-between" }}>
            <div style={{ fontSize:14, fontWeight:700, color:C.text }}>Employees</div>
            <span onClick={()=>setPage("employees")} style={{ fontSize:12, color:C.navy, cursor:"pointer", fontWeight:600 }}>View all →</span>
          </div>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
            <thead><tr style={{ background:"#f8fafc" }}>
              {["Employee","Contract","Status"].map(h=><th key={h} style={{ textAlign:"left", padding:"9px 18px", fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, borderBottom:`1px solid ${C.border}` }}>{h}</th>)}
            </tr></thead>
            <tbody>
              {employees.slice(0,6).map(e=>{
                const ct=contracts[e.contractId];
                return (
                  <tr key={e.id} style={{ borderBottom:`1px solid #f8fafc` }}>
                    <td style={{ padding:"11px 18px" }}>
                      <div style={{ display:"flex", alignItems:"center", gap:9 }}>
                        <Avatar name={e.name} initials={e.initials} size={28} color={ct?.color||C.navy} />
                        <div><div style={{ fontWeight:600, color:C.text, fontSize:13 }}>{e.name}</div><div style={{ fontSize:10, color:C.textXS }}>{e.id}</div></div>
                      </div>
                    </td>
                    <td style={{ padding:"11px 18px" }}>{ct?<Pill color={ct.color}>{ct.name}</Pill>:"—"}</td>
                    <td style={{ padding:"11px 18px" }}><StatusBadge s={e.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {/* Quick actions */}
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {[
            { icon:"⬆", title:"Import Employees", desc:"Upload CSV or Excel to bulk-add employees", page:"import", color:C.navy },
            { icon:"💰", title:"Run Pay Period",   desc:"Process bi-weekly accruals for all active staff", page:"payperiod", color:C.green },
            { icon:"🏦", title:"Manage Leave Banks",desc:"Edit accrual rates and entitlements per contract", page:"banks", color:C.purple },
          ].map(a=>(
            <div key={a.title} onClick={()=>setPage(a.page)}
              style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"16px 18px", cursor:"pointer", boxShadow:"0 1px 3px rgba(0,0,0,.04)", display:"flex", gap:14, alignItems:"center", transition:"box-shadow .15s" }}>
              <div style={{ width:40, height:40, borderRadius:10, background:`${a.color}14`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>{a.icon}</div>
              <div>
                <div style={{ fontSize:13, fontWeight:700, color:C.text }}>{a.title}</div>
                <div style={{ fontSize:11, color:C.slate }}>{a.desc}</div>
              </div>
              <span style={{ marginLeft:"auto", color:C.textXS }}>→</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── EMPLOYEE SELF-SERVICE ────────────────────────────────────────────────────
function EmployeeSelfService({ employee, contracts, banks, setBanks, allRequests, setAllRequests }) {
  const [page,setPage]=useState("request");
  const [form,setForm]=useState({ type:"AL", from:"", to:"", note:"" });
  const [err,setErr]=useState(""); const [ok,setOk]=useState("");
  const ct=contracts[employee.contractId]; const bank=banks[employee.contractId]||{};
  const leaveDays=useMemo(()=>{
    if(!form.from||!form.to||new Date(form.to)<new Date(form.from)) return 0;
    const a=new Date(form.from),b=new Date(form.to);
    return Math.max(1,Math.round((b-a)/86400000)+1);
  },[form.from,form.to]);

  function handleReq() {
    setErr(""); setOk("");
    if(!form.from||!form.to) return setErr("Select dates.");
    if(new Date(form.to)<new Date(form.from)) return setErr("End must be after start.");
    const entry=bank[form.type];
    if(form.type!=="UL"&&(!entry||entry.balance<leaveDays)) return setErr(`Only ${fmt(entry?.balance||0)} days available.`);
    setBanks(prev=>({...prev,[employee.contractId]:{...prev[employee.contractId],[form.type]:{...prev[employee.contractId][form.type],balance:Math.max(0,(entry.balance||0)-leaveDays),used:(entry.used||0)+leaveDays}}}));
    const lt=LEAVE_TYPES.find(l=>l.id===form.type);
    setAllRequests(prev=>[{id:Date.now(),empId:employee.id,type:form.type,from:form.from,to:form.to,days:leaveDays,status:"Approved",note:form.note||"—",contractId:employee.contractId,submitted:new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})},...prev]);
    setOk(`✓ ${lt?.label} for ${leaveDays} day${leaveDays>1?"s":""} auto-approved.`);
    setForm({type:"AL",from:"",to:"",note:""});
  }

  const myReqs=allRequests.filter(r=>r.empId===employee.id);
  const EMP_NAV=[{id:"request",icon:"＋",label:"New Request"},{id:"balance",icon:"◫",label:"My Balance"},{id:"history",icon:"≡",label:"My Requests"}];

  return (
    <div style={{ display:"flex", flex:1 }}>
      <div style={{ width:210, background:C.white, borderRight:`1px solid ${C.border}`, display:"flex", flexDirection:"column", padding:"14px 0" }}>
        <div style={{ padding:"0 12px 14px", borderBottom:`1px solid #f1f5f9`, marginBottom:8 }}>
          <div style={{ background:"#f8fafc", borderRadius:10, padding:12 }}>
            <Avatar name={employee.name} initials={employee.initials} size={36} color={ct?.color||C.navy} />
            <div style={{ marginTop:8 }}>
              <div style={{ fontSize:13, fontWeight:700, color:C.text }}>{employee.name}</div>
              <div style={{ fontSize:11, color:C.slate }}>{employee.role}</div>
              <div style={{ marginTop:8, display:"flex", gap:5, flexWrap:"wrap" }}>
                {ct&&<Pill color={ct.color}>{ct.name}</Pill>}
                <span style={{ background:"#f1f5f9", color:C.slate, borderRadius:6, fontSize:10, fontWeight:600, padding:"2px 7px" }}>{employee.id}</span>
              </div>
            </div>
          </div>
        </div>
        <div style={{ padding:"0 10px", flex:1 }}>
          {EMP_NAV.map(n=>{
            const active=page===n.id;
            return (
              <div key={n.id} onClick={()=>setPage(n.id)}
                style={{ display:"flex", alignItems:"center", gap:10, padding:"9px 10px", borderRadius:8, cursor:"pointer", marginBottom:2, background:active?C.greenL:"transparent" }}>
                <span style={{ fontSize:13, color:active?C.green:C.textXS, width:18, textAlign:"center" }}>{n.icon}</span>
                <span style={{ fontSize:13, fontWeight:active?700:500, color:active?C.green:C.textS, flex:1 }}>{n.label}</span>
                {n.id==="history"&&myReqs.length>0&&<span style={{ background:C.green, color:"#fff", borderRadius:10, fontSize:9, fontWeight:700, padding:"1px 6px" }}>{myReqs.length}</span>}
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ flex:1, padding:"24px 28px", overflowY:"auto" }}>
        {page==="request" && (
          <div style={{ animation:"slideIn .25s ease", maxWidth:780 }}>
            <div style={{ marginBottom:20 }}>
              <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>New Leave Request</div>
              <div style={{ fontSize:13, color:C.slate }}>Under <strong style={{color:ct?.color}}>{ct?.name} — {ct?.fullName}</strong></div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 280px", gap:18 }}>
              <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:24, boxShadow:"0 1px 4px rgba(0,0,0,.05)" }}>
                <div>
                  <div style={{ marginBottom:18 }}>
                    <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:8 }}>Leave Type</label>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                      {LEAVE_TYPES.map(lt=>{
                        const b=bank[lt.id]; const active=form.type===lt.id;
                        return (
                          <div key={lt.id} onClick={()=>setForm(f=>({...f,type:lt.id}))}
                            style={{ border:`2px solid ${active?lt.color:C.border}`, background:active?lt.bg:C.white, borderRadius:8, padding:"10px 12px", cursor:"pointer", display:"flex", alignItems:"center", gap:8 }}>
                            <span style={{ fontSize:16 }}>{lt.icon}</span>
                            <div>
                              <div style={{ fontSize:12, fontWeight:700, color:active?lt.color:C.text }}>{lt.label}</div>
                              <div style={{ fontSize:10, fontWeight:600, color:b&&b.balance>0?C.green:C.red }}>{fmt(b?.balance||0)} days available</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:18 }}>
                    {[["from","Start Date"],["to","End Date"]].map(([key,lbl])=>(
                      <div key={key}>
                        <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>{lbl}</label>
                        <input type="date" value={form[key]} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))}
                          style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, color:C.text }} />
                      </div>
                    ))}
                  </div>
                  {leaveDays>0 && <div style={{ background:C.navyL, border:`1px solid #bfdbfe`, borderRadius:8, padding:"10px 14px", marginBottom:18, display:"flex", justifyContent:"space-between" }}>
                    <span style={{ fontSize:13, color:"#1e40af" }}>📅 Duration</span>
                    <span style={{ fontSize:14, fontWeight:800, color:C.navy }}>{leaveDays} calendar day{leaveDays>1?"s":""}</span>
                  </div>}
                  <div style={{ marginBottom:20 }}>
                    <label style={{ display:"block", fontSize:11, fontWeight:700, color:C.textS, textTransform:"uppercase", letterSpacing:.5, marginBottom:6 }}>Notes</label>
                    <textarea value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))} placeholder="Reason for leave…"
                      style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:8, padding:"9px 12px", fontSize:13, fontFamily:FONT, resize:"vertical", minHeight:72 }} />
                  </div>
                  {err&&<Alert type="error">{err}</Alert>}{ok&&<Alert type="success">{ok}</Alert>}
                  <button type="button" onClick={handleReq} style={{ background:C.green, color:"#fff", border:"none", borderRadius:8, padding:"11px 24px", fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:FONT }}>Submit Request</button>
                </div>
              </div>
              <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,.05)", alignSelf:"start" }}>
                <div style={{ fontSize:11, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.6, marginBottom:14 }}>My Balance</div>
                {LEAVE_TYPES.map(lt=>{ const b=bank[lt.id]; const pct=b?.max?Math.round((b.balance/b.max)*100):100;
                  return (
                    <div key={lt.id} style={{ marginBottom:12 }}>
                      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                        <span style={{ fontSize:12, color:C.textS }}>{lt.icon} {lt.short}</span>
                        <span style={{ fontSize:12, fontWeight:700, color:b&&b.balance>0?lt.color:C.red }}>{fmt(b?.balance||0)}d</span>
                      </div>
                      <div style={{ height:4, background:"#f1f5f9", borderRadius:4, overflow:"hidden" }}>
                        <div style={{ width:`${Math.max(2,pct)}%`, height:"100%", background:b&&b.balance>0?lt.color:"#fca5a5", borderRadius:4 }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {page==="balance" && (
          <div style={{ animation:"slideIn .25s ease" }}>
            <div style={{ marginBottom:20 }}>
              <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>My Leave Balance</div>
              <div style={{ fontSize:13, color:C.slate }}>{ct?.name} · FY 2026</div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:14 }}>
              {LEAVE_TYPES.map(lt=>{ const b=bank[lt.id]; if(!b) return null;
                const pct=b.max?Math.round(((b.balance+b.used)/b.max)*100):0;
                const bwEarn=biweeklyAccrual(b);
                return (
                  <div key={lt.id} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, padding:"18px 20px", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
                      <div style={{ width:36, height:36, borderRadius:10, background:lt.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>{lt.icon}</div>
                      <div>
                        <div style={{ fontSize:13, fontWeight:700, color:C.text }}>{lt.label}</div>
                        <div style={{ fontSize:10, color:C.textXS }}>{ACCRUAL_LABEL[b.accrualType]}</div>
                      </div>
                      {bwEarn!=null&&<span style={{ marginLeft:"auto", background:C.greenL, color:C.green, borderRadius:6, fontSize:10, fontWeight:700, padding:"2px 7px" }}>+{fmt(bwEarn)}d/pp</span>}
                    </div>
                    <div style={{ display:"flex", gap:12, marginBottom:12 }}>
                      <div><div style={{ fontSize:22, fontWeight:800, color:lt.color }}>{fmt(b.balance)}</div><div style={{ fontSize:10, color:C.textXS }}>Available</div></div>
                      <div style={{ width:1, background:"#f1f5f9" }} />
                      <div><div style={{ fontSize:22, fontWeight:800, color:C.red }}>{fmt(b.used)}</div><div style={{ fontSize:10, color:C.textXS }}>Used</div></div>
                      {b.max&&<><div style={{ width:1, background:"#f1f5f9" }} /><div><div style={{ fontSize:22, fontWeight:800, color:C.slate }}>{b.max}</div><div style={{ fontSize:10, color:C.textXS }}>Max</div></div></>}
                    </div>
                    {b.max&&<><div style={{ height:5, background:"#f1f5f9", borderRadius:4, overflow:"hidden" }}><div style={{ width:`${pct}%`, height:"100%", background:lt.color }} /></div><div style={{ fontSize:10, color:C.textXS, marginTop:3 }}>{pct}% of entitlement</div></>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {page==="history" && (
          <div style={{ animation:"slideIn .25s ease" }}>
            <div style={{ marginBottom:20, display:"flex", justifyContent:"space-between", alignItems:"flex-end" }}>
              <div>
                <div style={{ fontSize:20, fontWeight:800, color:C.text, letterSpacing:-.4, marginBottom:4 }}>My Requests</div>
                <div style={{ fontSize:13, color:C.slate }}>{myReqs.length} request{myReqs.length!==1?"s":""}</div>
              </div>
              <button onClick={()=>setPage("request")} style={{ background:C.green, color:"#fff", border:"none", borderRadius:8, padding:"9px 18px", fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:FONT }}>+ New Request</button>
            </div>
            <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:12, overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,.04)" }}>
              <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
                <thead><tr style={{ background:"#f8fafc" }}>
                  {["Leave Type","From","To","Days","Submitted","Notes","Status"].map(h=>
                    <th key={h} style={{ textAlign:"left", padding:"10px 14px", fontSize:10, fontWeight:700, color:C.textXS, textTransform:"uppercase", letterSpacing:.5, borderBottom:`1px solid ${C.border}` }}>{h}</th>
                  )}
                </tr></thead>
                <tbody>
                  {myReqs.length===0?<tr><td colSpan={7} style={{ padding:"36px", textAlign:"center", color:C.textXS }}>No requests yet.</td></tr>
                    :myReqs.map(r=>{ const lt=LEAVE_TYPES.find(l=>l.id===r.type);
                      return (
                        <tr key={r.id} style={{ borderBottom:`1px solid #f8fafc` }}>
                          <td style={{ padding:"12px 14px" }}><div style={{ display:"flex", alignItems:"center", gap:8 }}><div style={{ width:26, height:26, borderRadius:7, background:lt?.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12 }}>{lt?.icon}</div><span style={{ fontWeight:600, color:C.text }}>{lt?.label}</span></div></td>
                          <td style={{ padding:"12px 14px", color:C.textS }}>{r.from}</td>
                          <td style={{ padding:"12px 14px", color:C.textS }}>{r.to}</td>
                          <td style={{ padding:"12px 14px" }}><span style={{ background:"#f1f5f9", borderRadius:6, padding:"2px 8px", fontSize:12, fontWeight:700, color:C.navy }}>{r.days}d</span></td>
                          <td style={{ padding:"12px 14px", color:C.slate, fontSize:12 }}>{r.submitted}</td>
                          <td style={{ padding:"12px 14px", color:C.slate, fontSize:12, maxWidth:160 }}>{r.note}</td>
                          <td style={{ padding:"12px 14px" }}><span style={{ background:C.greenL, color:C.green, border:`1px solid #bbf7d0`, borderRadius:20, padding:"2px 10px", fontSize:11, fontWeight:700 }}>✓ {r.status}</span></td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function WorkForceApp() {
  const [role,        setRole]        = useState("Admin");
  const [employees,   setEmployees]   = useState(initEmployees);
  const [contracts,   setContracts]   = useState(initContracts);
  const [banks,       setBanks]       = useState(initBanks);
  const [allRequests, setAllRequests] = useState([
    { id:1,empId:"EMP-0042",type:"AL",from:"2025-12-23",to:"2025-12-26",days:4,status:"Approved",note:"Year-end holiday",contractId:"SEIU",submitted:"Dec 10, 2025"},
    { id:2,empId:"EMP-0042",type:"SL",from:"2026-01-14",to:"2026-01-14",days:1,status:"Approved",note:"Doctor's appointment",contractId:"SEIU",submitted:"Jan 13, 2026"},
    { id:3,empId:"EMP-0043",type:"AL",from:"2026-01-20",to:"2026-01-24",days:5,status:"Approved",note:"Personal holiday",contractId:"C2",submitted:"Jan 15, 2026"},
  ]);
  const [payHistory,  setPayHistory]  = useState([]);
  const [adminPage,   setAdminPage]   = useState("overview");
  const [viewingEmpId,setViewingEmpId]= useState("EMP-0042");

  const viewingEmp = employees.find(e=>e.id===viewingEmpId)||employees[0];
  const adminUser  = { name:"Sofia Mendes", initials:"SM", dept:"HR" };
  const currentUser = role==="Admin" ? adminUser : viewingEmp;

  // Count pending manual accruals (contracts with autoAccrue=false)
  const pendingAccruals = useMemo(()=>
    employees.filter(e=>e.status==="Active"&&contracts[e.contractId]&&!contracts[e.contractId].autoAccrue).length
  ,[employees,contracts]);

  // LOA state — lifted to root so sidebar badge can count active LOAs
  const [loaRecords, setLoaRecords] = useState([
    { id:1, empId:"EMP-0042", type:"FMLA",    startDate:"2026-01-05", endDate:"2026-01-19", returnDate:"2026-01-20", note:"Post-surgery recovery. Approved by Dr. Chen.", status:"active",    createdAt:"2025-12-20", createdBy:"Sofia Mendes" },
    { id:2, empId:"EMP-0044", type:"parental",startDate:"2026-03-01", endDate:"2026-05-31", returnDate:"2026-06-01", note:"Maternity bonding leave — approved under company policy.", status:"active", createdAt:"2026-01-10", createdBy:"Sofia Mendes" },
    { id:3, empId:"EMP-0043", type:"personal",startDate:"2026-04-15", endDate:"2026-04-25", returnDate:"2026-04-28", note:"Extended personal leave for family relocation.", status:"active",    createdAt:"2026-02-01", createdBy:"Sofia Mendes" },
  ]);

  const activeLoa = useMemo(()=>
    loaRecords.filter(r => {
      if (r.status === "cancelled") return false;
      const today = new Date(); today.setHours(0,0,0,0);
      const start = new Date(r.startDate);
      const end   = r.endDate ? new Date(r.endDate) : null;
      return start <= today && (!end || end >= today);
    }).length
  ,[loaRecords]);

  // Cases state — lifted to root for sidebar badge
  const [caseRecords, setCaseRecords] = useState([
    {
      id:"CASE-10042", empId:"EMP-0042", category:"medical", priority:"high",
      title:"Extended Medical Recovery — Aisha Reyes",
      description:"Employee underwent knee surgery on Jan 5 and requires extended recovery. Estimated 8-12 weeks off work.",
      startDate:"2026-01-05", expectedReturn:"2026-03-01", actualReturn:"",
      status:"open", assignedTo:["EMP-0044"],
      notes:[
        { id:1, type:"medical", author:"Sofia Mendes", date:"2026-01-06", text:"Received medical certificate from Dr. Chen. Surgery confirmed successful. Recovery period 8-12 weeks." },
        { id:2, type:"contact", author:"Sofia Mendes", date:"2026-01-15", text:"Called employee — recovering well, expects to return around March 1. Will provide updated certificate mid-February." },
      ],
      createdAt:"2026-01-06", createdBy:"Sofia Mendes",
    },
    {
      id:"CASE-10043", empId:"EMP-0044", category:"maternity", priority:"normal",
      title:"Maternity Leave — Sofia Mendes",
      description:"Employee on approved maternity leave from March 1. Baby born Feb 28. All paperwork complete.",
      startDate:"2026-03-01", expectedReturn:"2026-06-01", actualReturn:"",
      status:"open", assignedTo:["EMP-0043"],
      notes:[
        { id:1, type:"hr", author:"James Nakamura", date:"2026-03-01", text:"Case opened. Maternity leave commenced. All leave bank adjustments confirmed." },
      ],
      createdAt:"2026-02-15", createdBy:"James Nakamura",
    },
    {
      id:"CASE-10001", empId:"EMP-0045", category:"injury", priority:"normal",
      title:"Workplace Injury Follow-up — David Okafor",
      description:"Minor back injury from Dec 2025. Employee cleared to return. Case closed after full recovery confirmed.",
      startDate:"2025-12-10", expectedReturn:"2026-01-10", actualReturn:"2026-01-12",
      status:"closed", assignedTo:["EMP-0044"],
      notes:[
        { id:1, type:"medical", author:"Sofia Mendes", date:"2025-12-11", text:"Employee reported back pain from lifting. Referred to occupational health." },
        { id:2, type:"update",  author:"Sofia Mendes", date:"2026-01-12", text:"Employee returned to work. GP clearance received. Closing case." },
      ],
      createdAt:"2025-12-11", createdBy:"Sofia Mendes",
    },
  ]);

  const openCasesCount = useMemo(() => caseRecords.filter(c => c.status === "open").length, [caseRecords]);


  return (
    <div style={{ fontFamily:FONT, background:C.bg, minHeight:"100vh", display:"flex", flexDirection:"column" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        @keyframes slideIn { from{opacity:0;transform:translateY(8px);} to{opacity:1;transform:translateY(0);} }
        @keyframes modalIn { from{opacity:0;transform:scale(.96);} to{opacity:1;transform:scale(1);} }
        input:focus,select:focus,textarea:focus { outline:2px solid #3b82f6 !important; border-color:#3b82f6 !important; }
        ::-webkit-scrollbar{width:5px;} ::-webkit-scrollbar-track{background:#f1f5f9;} ::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:4px;}
        button { transition: opacity .15s; } button:hover { opacity:.88; }
        tr:hover { background:#fafafa; }
      `}</style>

      <TopNav role={role} setRole={setRole} user={currentUser} />

      <div style={{ display:"flex", flex:1, overflow:"hidden" }}>
        {role==="Admin" ? (
          <>
            <AdminSidebar page={adminPage} setPage={setAdminPage} employees={employees} contracts={contracts} pendingAccruals={pendingAccruals} activeLoa={activeLoa} openCases={openCasesCount} />
            <div style={{ flex:1, padding:"24px 28px", overflowY:"auto" }}>
              {adminPage==="overview"  && <Overview employees={employees} contracts={contracts} banks={banks} setPage={setAdminPage} pendingAccruals={pendingAccruals} />}
              {adminPage==="import"    && <ImportPage employees={employees} setEmployees={setEmployees} contracts={contracts} banks={banks} setBanks={setBanks} />}
              {adminPage==="employees" && <EmployeesPage employees={employees} setEmployees={setEmployees} contracts={contracts} />}
              {adminPage==="payperiod" && <PayPeriodPage employees={employees} contracts={contracts} banks={banks} setBanks={setBanks} payHistory={payHistory} setPayHistory={setPayHistory} />}
              {adminPage==="contracts" && <ContractsPage contracts={contracts} setContracts={setContracts} banks={banks} setBanks={setBanks} />}
              {adminPage==="banks"     && <BanksPage banks={banks} setBanks={setBanks} contracts={contracts} />}
              {adminPage==="export"    && <ExportPage payHistory={payHistory} employees={employees} contracts={contracts} banks={banks} />}
              {adminPage==="cases"     && <CasesPage employees={employees} contracts={contracts} caseRecords={caseRecords} setCaseRecords={setCaseRecords} />}
              {adminPage==="loa"       && <LeaveOfAbsencePage employees={employees} contracts={contracts} loaRecords={loaRecords} setLoaRecords={setLoaRecords} />}
              {adminPage==="assign"    && <AssignPage employees={employees} setEmployees={setEmployees} contracts={contracts} banks={banks} />}
            </div>
          </>
        ) : (
          <>
            {/* Employee switcher (demo) */}
            <div style={{ position:"absolute", top:64, left:224, zIndex:50 }}>
              <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:8, padding:"5px 10px", display:"flex", gap:6, alignItems:"center", boxShadow:"0 2px 8px rgba(0,0,0,.07)" }}>
                <span style={{ fontSize:9, color:C.textXS, fontWeight:700, textTransform:"uppercase", letterSpacing:.5 }}>View as:</span>
                {employees.filter(e=>e.status==="Active").map(e=>{
                  const ct=contracts[e.contractId];
                  return (
                    <div key={e.id} onClick={()=>setViewingEmpId(e.id)}
                      style={{ padding:"4px 10px", borderRadius:6, cursor:"pointer", fontSize:12, fontWeight:700, background:viewingEmpId===e.id?C.greenL:"transparent", color:viewingEmpId===e.id?C.green:C.textS, border:`1px solid ${viewingEmpId===e.id?"#bbf7d0":C.border}` }}>
                      {e.initials} · {e.name.split(" ")[0]}
                    </div>
                  );
                })}
              </div>
            </div>
            {viewingEmp && <EmployeeSelfService employee={viewingEmp} contracts={contracts} banks={banks} setBanks={setBanks} allRequests={allRequests} setAllRequests={setAllRequests} />}
          </>
        )}
      </div>
    </div>
  );
}
