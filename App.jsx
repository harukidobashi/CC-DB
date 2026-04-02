import { useState, useEffect, useRef } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const fmt=n=>{if(!n&&n!==0)return"—";if(n>=100000000)return`¥${(n/100000000).toFixed(1)}億`;if(n>=10000)return`¥${(n/10000).toFixed(1)}万`;return`¥${n.toLocaleString()}`;};
const fmtN=n=>{if(!n&&n!==0)return"—";if(n>=10000)return`${(n/10000).toFixed(1)}万`;return n.toLocaleString();};

const PG1="linear-gradient(135deg,#FF2D78,#FF7EB3)";
const PG2="linear-gradient(135deg,#FF2D78 0%,#C8006B 100%)";
const BG="#0C0009",CARD="#160010",CARD2="#1E0016",CARD3="#260020";
const BORDER="rgba(255,45,120,0.18)",BORDH="rgba(255,45,120,0.45)";
const MUTE="#884466",DIM="#5A2240";
const pctColor=p=>p>=100?"#34D399":p>=70?"#FF2D78":p>=40?"#FBBF24":"#F87171";

const MONTHS=["2025年9月","2025年10月","2025年11月","2025年12月","2026年1月","2026年2月","2026年3月","2026年4月","2026年5月","2026年6月","2026年7月","2026年8月"];
const ML=["9月","10月","11月","12月","1月","2月","3月","4月","5月","6月","7月","8月"];
const QUARTERS=[{label:"1Q",idx:[0,1,2],sub:"9〜11月"},{label:"2Q",idx:[3,4,5],sub:"12〜2月"},{label:"3Q",idx:[6,7,8],sub:"3〜5月"},{label:"4Q",idx:[9,10,11],sub:"6〜8月"}];
const WEEKS=Array.from({length:52},(_,i)=>`W${i+1}`);
const W16=WEEKS.slice(0,16);
const SI=["for Business","キャスティング","イベント","インサイト","BPO","旧プロモーション","その他"];
const SC=["#FF2D78","#FF6FA8","#C8006B","#FF9EC4","#891448","#FFB3CE","#5C0033"];
const COST_CATS=["人件費","広告費","システム費","外注費","オフィス","その他経費"];
const CC=["#FF2D78","#FF6FA8","#FBBF24","#C084FC","#60A5FA","#94A3B8"];
const KPI_MAIN=["登録者数","MAU","利用企業数","月間ARPU"];
const KPI_SUB=["PR投稿","キャスティング","イベント","セルフバック"];
const ALL_KPI=[...KPI_MAIN,...KPI_SUB,"掲載案件数"];

const blankM=()=>MONTHS.reduce((a,m)=>{a[m]=0;return a},{});
const blankW=()=>WEEKS.reduce((a,w)=>{a[w]=0;return a},{});
const blankCC=()=>({budget:blankM(),actual:blankM()});
const INIT={
  kpi:ALL_KPI.reduce((a,k)=>{a[k]={target:0,actual:blankM()};return a},{}),
  weekly:{sales:SI.reduce((a,k)=>{a[k]=blankW();return a},{}),budget:SI.reduce((a,k)=>{a[k]=blankW();return a},{})},
  monthly:SI.reduce((a,k)=>{a[k]=blankM();return a},{}),
  cost:COST_CATS.reduce((a,k)=>{a[k]=blankCC();return a},{}),
};

// CSV helpers
function toCSV(rows){return rows.map(r=>r.map(c=>{const s=String(c);return s.includes(",")||s.includes('"')||s.includes("\n")?`"${s.replace(/"/g,'""')}"`  :s;}).join(",")).join("\n");}
function downloadCSV(filename,rows){const bom="\uFEFF";const blob=new Blob([bom+toCSV(rows)],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);}
function buildAllCSV(){
  const rows=[];
  rows.push(["# カラキャス経営ダッシュボード テンプレート"]);
  rows.push(["# 1列目のシート名は変更しないでください"]);
  rows.push([]);
  rows.push(["シート","カテゴリ",...ML]);
  SI.forEach(s=>rows.push(["月次売上",s,...Array(12).fill(0)]));
  rows.push([]);
  rows.push(["シート","指標","目標",...ML]);
  ALL_KPI.forEach(k=>rows.push(["KPI",k,0,...Array(12).fill(0)]));
  rows.push([]);
  rows.push(["シート","カテゴリ",...ML]);
  COST_CATS.forEach(c=>rows.push(["コスト実績",c,...Array(12).fill(0)]));
  rows.push([]);
  rows.push(["シート","カテゴリ",...ML]);
  COST_CATS.forEach(c=>rows.push(["コスト予算",c,...Array(12).fill(0)]));
  rows.push([]);
  rows.push(["シート","カテゴリ",...WEEKS]);
  SI.forEach(s=>rows.push(["週次実績",s,...Array(52).fill(0)]));
  rows.push([]);
  rows.push(["シート","カテゴリ",...WEEKS]);
  SI.forEach(s=>rows.push(["週次予算",s,...Array(52).fill(0)]));
  return rows;
}
function downloadTemplate(){downloadCSV("カラキャス_ダッシュボード_テンプレート.csv",buildAllCSV());}

const CSV_TYPES={"月次売上":"monthly","週次実績":"weekly_sales","週次予算":"weekly_budget","KPI":"kpi","コスト実績":"cost_actual","コスト予算":"cost_budget"};
function parseCSVText(text,cur){
  const nd=structuredClone(cur);
  const rows=text.replace(/\r\n/g,"\n").replace(/\r/g,"\n").split("\n").map(line=>{
    const cells=[];let s="",q=false;
    for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(q&&line[i+1]==='"'){s+='"';i++;}else q=!q;}else if(c===','&&!q){cells.push(s.trim());s="";}else s+=c;}
    cells.push(s.trim());return cells;
  });
  rows.forEach(row=>{
    if(!row[0]||row[0].startsWith("#")||row.every(c=>!c))return;
    const type=CSV_TYPES[row[0].trim()];
    if(!type)return;
    if(type==="monthly"){const cat=row[1]?.trim();if(SI.includes(cat))ML.forEach((l,i)=>{nd.monthly[cat][MONTHS[i]]=Number(row[i+2])||0;});}
    else if(type==="weekly_sales"){const cat=row[1]?.trim();if(SI.includes(cat))WEEKS.forEach((w,i)=>{nd.weekly.sales[cat][w]=Number(row[i+2])||0;});}
    else if(type==="weekly_budget"){const cat=row[1]?.trim();if(SI.includes(cat))WEEKS.forEach((w,i)=>{nd.weekly.budget[cat][w]=Number(row[i+2])||0;});}
    else if(type==="kpi"){const key=row[1]?.trim();if(ALL_KPI.includes(key)){nd.kpi[key].target=Number(row[2])||0;ML.forEach((l,i)=>{nd.kpi[key].actual[MONTHS[i]]=Number(row[i+3])||0;});}}
    else if(type==="cost_actual"){const cat=row[1]?.trim();if(COST_CATS.includes(cat))ML.forEach((l,i)=>{nd.cost[cat].actual[MONTHS[i]]=Number(row[i+2])||0;});}
    else if(type==="cost_budget"){const cat=row[1]?.trim();if(COST_CATS.includes(cat))ML.forEach((l,i)=>{nd.cost[cat].budget[MONTHS[i]]=Number(row[i+2])||0;});}
  });
  return nd;
}

// Components
function Modal({title,onClose,children}){
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",backdropFilter:"blur(12px)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:16}} onClick={onClose}>
      <div style={{background:"#120010",border:`1px solid ${BORDER}`,borderRadius:20,padding:24,width:"100%",maxWidth:460,maxHeight:"88vh",overflowY:"auto",boxShadow:"0 0 60px rgba(255,45,120,0.15)"}} onClick={e=>e.stopPropagation()}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <span style={{fontFamily:"'Noto Sans JP',sans-serif",fontWeight:700,fontSize:16,color:"#fff"}}>{title}</span>
          <button onClick={onClose} style={{background:"none",border:"none",color:DIM,fontSize:20,cursor:"pointer",padding:4}}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function NInput({label,value,onChange,prefix="¥",small}){
  return(
    <div style={{marginBottom:small?8:12}}>
      {label&&<label style={{color:MUTE,fontSize:11,display:"block",marginBottom:4,fontFamily:"'Noto Sans JP',sans-serif"}}>{label}</label>}
      <div style={{display:"flex",alignItems:"center",background:CARD2,border:`1px solid ${BORDER}`,borderRadius:10}}>
        {prefix&&<span style={{color:DIM,padding:"0 8px",fontSize:13}}>{prefix}</span>}
        <input type="number" value={value||""} onChange={e=>onChange(Number(e.target.value)||0)} style={{background:"none",border:"none",outline:"none",color:"#fff",fontSize:15,padding:"9px 10px",width:"100%",fontFamily:"'Noto Sans JP',sans-serif",fontWeight:500}}/>
      </div>
    </div>
  );
}
function SaveBtn({onClick,label="保存する"}){return <button onClick={onClick} style={{width:"100%",padding:12,background:PG2,border:"none",borderRadius:12,color:"#fff",fontFamily:"'Noto Sans JP',sans-serif",fontWeight:700,fontSize:14,cursor:"pointer",marginTop:8,boxShadow:"0 4px 20px rgba(255,45,120,0.35)",letterSpacing:"0.06em"}}>{label}</button>;}
function ST({children,right}){return(<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}><div style={{fontFamily:"'Noto Sans JP',sans-serif",fontWeight:700,fontSize:13,color:"#fff",letterSpacing:"0.04em"}}>{children}</div>{right&&<div style={{color:MUTE,fontSize:11}}>{right}</div>}</div>);}
function PR({label,actual,target,isYen}){
  const p=target>0?Math.min(actual/target*100,100):0,c=pctColor(p);
  return(<div style={{marginBottom:13}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{color:"#ccc",fontSize:12,fontFamily:"'Noto Sans JP',sans-serif"}}>{label}</span><span style={{fontSize:12,fontFamily:"'Noto Sans JP',sans-serif",fontWeight:600}}><span style={{color:c}}>{isYen?fmt(actual):fmtN(actual)}</span><span style={{color:DIM}}> / {isYen?fmt(target):fmtN(target)}</span><span style={{color:c,marginLeft:6}}>({p.toFixed(0)}%)</span></span></div><div style={{height:5,background:CARD3,borderRadius:99}}><div style={{height:"100%",borderRadius:99,background:c,width:`${p}%`,transition:"width 0.5s",boxShadow:p>=70?`0 0 8px ${c}88`:undefined}}/></div></div>);
}

function ImportModal({onClose,onImport}){
  const [status,setStatus]=useState("idle");
  const [msg,setMsg]=useState("");
  const fileRef=useRef();
  const handleFile=async(e)=>{
    const file=e.target.files?.[0];if(!file)return;
    setStatus("loading");setMsg("");
    try{const text=await file.text();onImport(text);setStatus("success");setMsg(`✅「${file.name}」を取り込みました！`);}
    catch(err){setStatus("error");setMsg(`❌ エラー: ${err.message}`);}
  };
  return(
    <Modal title="データインポート" onClose={onClose}>
      <div style={{background:CARD2,borderRadius:12,padding:16,marginBottom:14}}>
        <div style={{color:MUTE,fontSize:10,letterSpacing:"0.08em",marginBottom:8}}>STEP 1　CSVテンプレートをダウンロード</div>
        <p style={{color:"#bbb",fontSize:12,lineHeight:1.8,marginBottom:12,fontFamily:"'Noto Sans JP',sans-serif"}}>ExcelやNumbersでCSVを開いて数字を入力し、<br/><strong style={{color:"#FF6FA8"}}>CSV形式のまま保存</strong>してください。<br/><span style={{color:DIM,fontSize:11}}>※1列目の「シート」名は変更しないでください</span></p>
        <button onClick={downloadTemplate} style={{width:"100%",padding:"10px",background:"transparent",border:`1px solid ${BORDER}`,borderRadius:10,color:"#FF6FA8",fontFamily:"'Noto Sans JP',sans-serif",fontWeight:600,fontSize:13,cursor:"pointer"}}>📥　テンプレート CSV をダウンロード</button>
      </div>
      <div style={{background:CARD2,borderRadius:12,padding:16,marginBottom:14}}>
        <div style={{color:MUTE,fontSize:10,letterSpacing:"0.08em",marginBottom:8}}>STEP 2　入力済みCSVをアップロード</div>
        <div onClick={()=>fileRef.current?.click()} style={{border:`2px dashed ${BORDER}`,borderRadius:12,padding:"24px 16px",textAlign:"center",cursor:"pointer"}}
          onMouseEnter={e=>e.currentTarget.style.borderColor=BORDH} onMouseLeave={e=>e.currentTarget.style.borderColor=BORDER}
          onDragOver={e=>{e.preventDefault();e.currentTarget.style.borderColor=BORDH;}} onDrop={e=>{e.preventDefault();e.currentTarget.style.borderColor=BORDER;const f=e.dataTransfer.files[0];if(f)handleFile({target:{files:[f]}});}}>
          <div style={{fontSize:28,marginBottom:8}}>📄</div>
          <div style={{color:"#ccc",fontSize:13,fontFamily:"'Noto Sans JP',sans-serif",marginBottom:4}}>クリックまたはドラッグ＆ドロップ</div>
          <div style={{color:MUTE,fontSize:11}}>.csv 形式</div>
        </div>
        <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={handleFile} style={{display:"none"}}/>
      </div>
      {status==="loading"&&<div style={{textAlign:"center",padding:12,color:MUTE,fontSize:13}}>読み込み中…</div>}
      {msg&&<div style={{borderRadius:10,padding:"12px 14px",background:status==="success"?"rgba(52,211,153,0.08)":"rgba(248,113,113,0.08)",border:`1px solid ${status==="success"?"rgba(52,211,153,0.3)":"rgba(248,113,113,0.3)"}`,color:status==="success"?"#34D399":"#F87171",fontSize:13,fontFamily:"'Noto Sans JP',sans-serif"}}>{msg}</div>}
      {status==="success"&&<SaveBtn onClick={onClose} label="閉じる"/>}
    </Modal>
  );
}

export default function App(){
  const [data,setData]=useState(()=>{try{const s=localStorage.getItem("karakas_v3");if(s){const p=JSON.parse(s);if(!p.weekly?.budget)p.weekly={...p.weekly,budget:SI.reduce((a,k)=>{a[k]=blankW();return a},{})};if(!p.cost)p.cost=COST_CATS.reduce((a,k)=>{a[k]=blankCC();return a},{});return p;}}catch{}return INIT;});
  const [tab,setTab]=useState("summary");
  const [modal,setModal]=useState(null);
  const [buf,setBuf]=useState({});
  const [showImport,setShowImport]=useState(false);

  useEffect(()=>{try{localStorage.setItem("karakas_v3",JSON.stringify(data))}catch{}},[data]);

  const mTotal=item=>MONTHS.reduce((s,m)=>s+(data.monthly[item]?.[m]||0),0);
  const wActual=item=>WEEKS.reduce((s,w)=>s+(data.weekly.sales[item]?.[w]||0),0);
  const wBudget=item=>WEEKS.reduce((s,w)=>s+(data.weekly.budget[item]?.[w]||0),0);
  const grandM=SI.reduce((s,i)=>s+mTotal(i),0);
  const grandWA=SI.reduce((s,i)=>s+wActual(i),0);
  const grandWB=SI.reduce((s,i)=>s+wBudget(i),0);
  const qTotal=q=>SI.reduce((s,item)=>s+q.idx.reduce((ss,i)=>ss+(data.monthly[item]?.[MONTHS[i]]||0),0),0);
  const cumQ=n=>SI.reduce((s,item)=>s+QUARTERS.slice(0,n).flatMap(q=>q.idx).reduce((ss,i)=>ss+(data.monthly[item]?.[MONTHS[i]]||0),0),0);
  const catA=c=>MONTHS.reduce((s,m)=>s+(data.cost[c]?.actual[m]||0),0);
  const catB=c=>MONTHS.reduce((s,m)=>s+(data.cost[c]?.budget[m]||0),0);
  const totalA=()=>COST_CATS.reduce((s,c)=>s+catA(c),0);
  const totalB=()=>COST_CATS.reduce((s,c)=>s+catB(c),0);
  const latestKPI=key=>{const vs=MONTHS.map(m=>data.kpi[key]?.actual[m]||0).filter(v=>v>0);return vs.length?vs[vs.length-1]:0;};
  const kpiPct=key=>{const v=latestKPI(key),t=data.kpi[key]?.target||0;return t>0?Math.min(v/t*100,100):0;};
  const profit=grandM-totalA();

  const openKPI=key=>{setBuf({target:data.kpi[key].target,...data.kpi[key].actual});setModal({type:"kpi",key});};
  const saveKPI=()=>{const{target,...actual}=buf;setData(d=>{const nd=structuredClone(d);nd.kpi[modal.key]={target:target||0,actual};return nd;});setModal(null);};
  const openMS=item=>{setBuf({...data.monthly[item]});setModal({type:"ms",item});};
  const saveMS=()=>{setData(d=>{const nd=structuredClone(d);nd.monthly[modal.item]={...buf};return nd;});setModal(null);};
  const openWS=item=>{setBuf({sales:{...data.weekly.sales[item]},budget:{...data.weekly.budget[item]}});setModal({type:"ws",item});};
  const saveWS=()=>{setData(d=>{const nd=structuredClone(d);nd.weekly.sales[modal.item]={...buf.sales};nd.weekly.budget[modal.item]={...buf.budget};return nd;});setModal(null);};
  const openCost=cat=>{setBuf({budget:{...data.cost[cat].budget},actual:{...data.cost[cat].actual}});setModal({type:"cost",cat});};
  const saveCost=()=>{setData(d=>{const nd=structuredClone(d);nd.cost[modal.cat]={budget:{...buf.budget},actual:{...buf.actual}};return nd;});setModal(null);};

  const kpiChart=key=>MONTHS.map((m,i)=>({month:ML[i],actual:data.kpi[key]?.actual[m]||0,target:data.kpi[key]?.target||0}));
  const monthChart=MONTHS.map((m,i)=>({month:ML[i],...SI.reduce((a,item)=>{a[item]=data.monthly[item]?.[m]||0;return a},{})}));
  const weekChart=W16.map(w=>({week:w,実績:SI.reduce((s,item)=>s+(data.weekly.sales[item]?.[w]||0),0),予算:SI.reduce((s,item)=>s+(data.weekly.budget[item]?.[w]||0),0)}));
  const costChart=MONTHS.map((m,i)=>({month:ML[i],予算:COST_CATS.reduce((s,c)=>s+(data.cost[c]?.budget[m]||0),0),実績:COST_CATS.reduce((s,c)=>s+(data.cost[c]?.actual[m]||0),0)}));

  const TABS=[{k:"summary",l:"サマリ"},{k:"kpi",l:"KPI"},{k:"weekly",l:"週次"},{k:"monthly",l:"月次"},{k:"cost",l:"コスト"}];

  return(
    <div style={{minHeight:"100vh",background:BG,color:"#fff",fontFamily:"'Noto Sans JP',sans-serif"}}>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700;900&display=swap" rel="stylesheet"/>

      {/* Header */}
      <div style={{borderBottom:`1px solid ${BORDER}`,padding:"13px 18px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,background:"rgba(12,0,9,0.95)",backdropFilter:"blur(12px)",zIndex:100}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:32,height:32,borderRadius:10,background:PG1,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:900,color:"#fff",boxShadow:"0 4px 16px rgba(255,45,120,0.4)"}}>C</div>
          <div>
            <div style={{fontWeight:900,fontSize:15,letterSpacing:"0.04em",background:PG1,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>カラキャス</div>
            <div style={{color:DIM,fontSize:9,letterSpacing:"0.1em"}}>FY2025　2025.9 → 2026.8</div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{textAlign:"right"}}>
            <div style={{fontWeight:700,fontSize:13,color:"#FF2D78"}}>売上 {fmt(grandM)}</div>
            <div style={{fontSize:10,color:profit>=0?"#34D399":"#F87171",marginTop:1}}>利益 {fmt(profit)}</div>
          </div>
          <button onClick={()=>setShowImport(true)} style={{background:PG2,border:"none",borderRadius:9,padding:"7px 12px",color:"#fff",fontFamily:"'Noto Sans JP',sans-serif",fontWeight:700,fontSize:11,cursor:"pointer",whiteSpace:"nowrap",boxShadow:"0 2px 12px rgba(255,45,120,0.35)"}}>📥 取込</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{display:"flex",padding:"0 10px",background:BG,overflowX:"auto",borderBottom:`1px solid ${BORDER}`}}>
        {TABS.map(t=>(
          <button key={t.k} onClick={()=>setTab(t.k)} style={{padding:"11px 14px",border:"none",cursor:"pointer",whiteSpace:"nowrap",background:"transparent",color:tab===t.k?"#fff":DIM,fontFamily:"'Noto Sans JP',sans-serif",fontWeight:tab===t.k?700:500,fontSize:12,letterSpacing:"0.04em",borderBottom:tab===t.k?`2px solid #FF2D78`:"2px solid transparent",transition:"all 0.2s"}}>{t.l}</button>
        ))}
      </div>

      <div style={{maxWidth:860,margin:"0 auto",padding:14}}>

        {/* SUMMARY */}
        {tab==="summary"&&(<div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:14}}>
            {[{l:"通期売上",v:fmt(grandM),c:"#FF2D78"},{l:"通期コスト",v:fmt(totalA()),c:"#F87171"},{l:"利益",v:fmt(profit),c:profit>=0?"#34D399":"#F87171",s:profit>=0?"黒字 🎉":"赤字 ⚠️"}].map((r,i)=>(
              <div key={i} style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:14,padding:"15px 12px",position:"relative",overflow:"hidden"}}>
                {i===0&&<div style={{position:"absolute",top:-15,right:-15,width:70,height:70,background:"radial-gradient(circle,rgba(255,45,120,0.2),transparent 70%)",pointerEvents:"none"}}/>}
                <div style={{color:MUTE,fontSize:9,letterSpacing:"0.06em",marginBottom:5}}>{r.l}</div>
                <div style={{fontWeight:700,fontSize:18,color:r.c,letterSpacing:"-0.01em",lineHeight:1.2}}>{r.v}</div>
                {r.s&&<div style={{color:r.c,fontSize:10,marginTop:3}}>{r.s}</div>}
              </div>
            ))}
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:14,padding:16,marginBottom:14}}>
            <ST>目標達成率</ST>
            {KPI_MAIN.map(key=><PR key={key} label={key} actual={latestKPI(key)} target={data.kpi[key]?.target||0} isYen={key==="月間ARPU"}/>)}
            <div style={{borderTop:`1px solid ${BORDER}`,paddingTop:12,marginTop:4,display:"flex",justifyContent:"space-between"}}>
              <span style={{color:"#ccc",fontSize:12}}>売上累計</span>
              <span style={{color:"#FF2D78",fontWeight:700,fontSize:13}}>{fmt(grandM)}</span>
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:14}}>
            {[{l:"1Q",v:cumQ(1),sub:"〜11月末"},{l:"1〜2Q",v:cumQ(2),sub:"〜2月末"},{l:"1〜3Q",v:cumQ(3),sub:"〜5月末"},{l:"通期",v:grandM,sub:"〜8月末"}].map((r,i)=>(
              <div key={i} style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:"12px 14px"}}>
                <div style={{color:MUTE,fontSize:10,marginBottom:4}}>{r.l} 累計　{r.sub}</div>
                <div style={{fontWeight:700,fontSize:19,color:"#FF2D78",letterSpacing:"-0.01em"}}>{fmt(r.v)}</div>
              </div>
            ))}
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:14,padding:16}}>
            <ST>売上カテゴリ内訳</ST>
            {SI.map((item,i)=>{const total=mTotal(item),pct=grandM>0?total/grandM*100:0;return(<div key={item} style={{marginBottom:10}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{color:"#ccc",fontSize:12}}>{item}</span><span style={{color:"#fff",fontWeight:600,fontSize:12}}>{fmt(total)} <span style={{color:DIM,fontSize:10}}>({pct.toFixed(1)}%)</span></span></div><div style={{height:4,background:CARD3,borderRadius:99}}><div style={{height:"100%",borderRadius:99,background:SC[i],width:`${pct}%`,transition:"width 0.4s"}}/></div></div>);})}
          </div>
        </div>)}

        {/* KPI */}
        {tab==="kpi"&&(<div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
            {KPI_MAIN.map(key=>{const v=latestKPI(key),tgt=data.kpi[key]?.target||0,p=kpiPct(key),c=pctColor(p);return(
              <div key={key} onClick={()=>openKPI(key)} style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:13,padding:14,cursor:"pointer",position:"relative",overflow:"hidden",transition:"border-color 0.2s"}} onMouseEnter={e=>e.currentTarget.style.borderColor=BORDH} onMouseLeave={e=>e.currentTarget.style.borderColor=BORDER}>
                <div style={{position:"absolute",top:-10,right:-10,width:70,height:70,background:"radial-gradient(circle,rgba(255,45,120,0.15),transparent 70%)",pointerEvents:"none"}}/>
                <div style={{color:MUTE,fontSize:10,letterSpacing:"0.06em",marginBottom:5}}>{key}</div>
                <div style={{fontWeight:700,fontSize:22,letterSpacing:"-0.01em",marginBottom:6}}>{key==="月間ARPU"?fmt(v):fmtN(v)}</div>
                {tgt>0&&<><div style={{height:4,background:CARD3,borderRadius:99,marginBottom:4}}><div style={{height:"100%",borderRadius:99,background:c,width:`${p}%`,transition:"width 0.4s"}}/></div><div style={{color:c,fontSize:10}}>目標 {key==="月間ARPU"?fmt(tgt):fmtN(tgt)} — {p.toFixed(0)}%</div></>}
              </div>
            );})}
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:13,padding:14,marginBottom:14}}>
            <div style={{fontWeight:700,fontSize:13,marginBottom:10,color:"#FF6FA8",letterSpacing:"0.04em"}}>掲載案件数</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
              {KPI_SUB.map(key=>{const v=latestKPI(key),t=data.kpi[key]?.target||0,p=t>0?Math.min(v/t*100,100):0;return(
                <div key={key} onClick={()=>openKPI(key)} style={{background:CARD2,borderRadius:10,padding:12,cursor:"pointer",border:"1px solid transparent",transition:"border-color 0.2s"}} onMouseEnter={e=>e.currentTarget.style.borderColor=BORDH} onMouseLeave={e=>e.currentTarget.style.borderColor="transparent"}>
                  <div style={{color:MUTE,fontSize:10,marginBottom:3}}>L {key}</div>
                  <div style={{fontWeight:700,fontSize:19,letterSpacing:"-0.01em",marginBottom:t>0?4:0}}>{fmtN(v)}</div>
                  {t>0&&<div style={{color:pctColor(p),fontSize:10}}>目標 {fmtN(t)} ({p.toFixed(0)}%)</div>}
                </div>
              );})}
            </div>
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:13,padding:14}}>
            <ST>登録者数推移</ST>
            <ResponsiveContainer width="100%" height={140}>
              <LineChart data={kpiChart("登録者数")}>
                <XAxis dataKey="month" tick={{fill:DIM,fontSize:10}} axisLine={false} tickLine={false}/>
                <YAxis hide/>
                <Tooltip formatter={(v,n)=>[fmtN(v),n]} contentStyle={{background:CARD2,border:`1px solid ${BORDER}`,borderRadius:8,color:"#fff",fontSize:11}}/>
                <Line type="monotone" dataKey="actual" stroke="#FF2D78" strokeWidth={2.5} dot={{fill:"#FF2D78",r:3}} name="実績"/>
                <Line type="monotone" dataKey="target" stroke={DIM} strokeWidth={1.5} strokeDasharray="4 3" dot={false} name="目標"/>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>)}

        {/* WEEKLY */}
        {tab==="weekly"&&(<div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:14}}>
            {[{l:"実績累計",v:fmt(grandWA),c:"#FF2D78"},{l:"予算累計",v:fmt(grandWB),c:"#888"},{l:"予実差",v:fmt(grandWA-grandWB),c:grandWA-grandWB>=0?"#34D399":"#F87171"}].map((r,i)=>(
              <div key={i} style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:11,padding:"12px 10px",textAlign:"center"}}>
                <div style={{color:MUTE,fontSize:9,marginBottom:4,letterSpacing:"0.06em"}}>{r.l}</div>
                <div style={{fontWeight:700,fontSize:15,color:r.c,letterSpacing:"-0.01em"}}>{r.v}</div>
              </div>
            ))}
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:13,padding:14,marginBottom:14}}>
            <ST right="タップして手動入力">カテゴリ別 予実</ST>
            {SI.map((item,i)=>{const a=wActual(item),b=wBudget(item),diff=a-b,p=b>0?Math.min(a/b*100,100):0;return(
              <div key={item} onClick={()=>openWS(item)} style={{padding:"11px 12px",background:CARD2,borderRadius:10,marginBottom:6,cursor:"pointer",border:"1px solid transparent",transition:"border-color 0.2s"}} onMouseEnter={e=>e.currentTarget.style.borderColor=BORDH} onMouseLeave={e=>e.currentTarget.style.borderColor="transparent"}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:b>0?5:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:7}}><div style={{width:7,height:7,borderRadius:2,background:SC[i]}}/><span style={{color:"#ccc",fontSize:13}}>{item}</span></div>
                  <div><span style={{color:"#fff",fontWeight:700,fontSize:14}}>{fmt(a)}</span>{b>0&&<><span style={{color:DIM,fontSize:11,marginLeft:4}}>/ {fmt(b)}</span><span style={{color:diff>=0?"#34D399":"#F87171",fontSize:11,marginLeft:6}}>{diff>=0?"+":""}{fmt(diff)}</span></>}</div>
                </div>
                {b>0&&<div style={{height:3,background:CARD3,borderRadius:99}}><div style={{height:"100%",borderRadius:99,background:SC[i],width:`${p}%`}}/></div>}
              </div>
            );})}
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:13,padding:14}}>
            <ST>週次推移（直近16週）</ST>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={weekChart} barCategoryGap="30%">
                <XAxis dataKey="week" tick={{fill:DIM,fontSize:10}} axisLine={false} tickLine={false}/>
                <YAxis hide/>
                <Tooltip formatter={v=>fmt(v)} contentStyle={{background:CARD2,border:`1px solid ${BORDER}`,borderRadius:8,color:"#fff",fontSize:11}}/>
                <Bar dataKey="予算" fill={CARD3} radius={[3,3,0,0]}/>
                <Bar dataKey="実績" fill="#FF2D78" radius={[3,3,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>)}

        {/* MONTHLY */}
        {tab==="monthly"&&(<div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:14}}>
            {QUARTERS.map(q=>(
              <div key={q.label} style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:11,padding:"11px 14px"}}>
                <div style={{color:MUTE,fontSize:10,marginBottom:3}}>{q.label}　{q.sub}</div>
                <div style={{fontWeight:700,fontSize:18,color:"#FF2D78",letterSpacing:"-0.01em"}}>{fmt(qTotal(q))}</div>
              </div>
            ))}
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:13,padding:14,marginBottom:14}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <div style={{fontWeight:700,fontSize:13}}>月次売上 <span style={{color:MUTE,fontSize:11,fontWeight:400}}>タップして手動入力</span></div>
              <div style={{fontWeight:700,fontSize:17,color:"#FF2D78"}}>{fmt(grandM)}</div>
            </div>
            {SI.map((item,i)=>(
              <div key={item} onClick={()=>openMS(item)} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 12px",background:CARD2,borderRadius:10,marginBottom:6,cursor:"pointer",border:"1px solid transparent",transition:"border-color 0.2s"}} onMouseEnter={e=>e.currentTarget.style.borderColor=BORDH} onMouseLeave={e=>e.currentTarget.style.borderColor="transparent"}>
                <div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:7,height:7,borderRadius:2,background:SC[i]}}/><span style={{color:"#ccc",fontSize:13}}>{item}</span></div>
                <span style={{color:"#fff",fontWeight:700,fontSize:14}}>{fmt(mTotal(item))}</span>
              </div>
            ))}
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:13,padding:14}}>
            <ST>月次推移</ST>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={monthChart}>
                <XAxis dataKey="month" tick={{fill:DIM,fontSize:10}} axisLine={false} tickLine={false}/>
                <YAxis hide/>
                <Tooltip formatter={v=>fmt(v)} contentStyle={{background:CARD2,border:`1px solid ${BORDER}`,borderRadius:8,color:"#fff",fontSize:11}}/>
                {SI.map((item,i)=><Bar key={item} dataKey={item} stackId="a" fill={SC[i]} radius={i===SI.length-1?[3,3,0,0]:[0,0,0,0]}/>)}
              </BarChart>
            </ResponsiveContainer>
            <div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:10}}>
              {SI.map((item,i)=><div key={item} style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:7,height:7,borderRadius:2,background:SC[i]}}/><span style={{color:MUTE,fontSize:10}}>{item}</span></div>)}
            </div>
          </div>
        </div>)}

        {/* COST */}
        {tab==="cost"&&(<div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:14}}>
            {[{l:"予算合計",v:fmt(totalB()),c:"#888"},{l:"実績合計",v:fmt(totalA()),c:"#F87171"},{l:"予実差",v:fmt(totalA()-totalB()),c:totalA()-totalB()<=0?"#34D399":"#F87171"}].map((r,i)=>(
              <div key={i} style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:11,padding:"12px 10px",textAlign:"center"}}>
                <div style={{color:MUTE,fontSize:9,marginBottom:4,letterSpacing:"0.06em"}}>{r.l}</div>
                <div style={{fontWeight:700,fontSize:15,color:r.c,letterSpacing:"-0.01em"}}>{r.v}</div>
              </div>
            ))}
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:13,padding:14,marginBottom:14}}>
            <ST right="タップして手動入力">カテゴリ別コスト</ST>
            {COST_CATS.map((cat,i)=>{const a=catA(cat),b=catB(cat),over=b>0&&a>b,p=b>0?Math.min(a/b*100,100):0;return(
              <div key={cat} onClick={()=>openCost(cat)} style={{padding:"11px 12px",background:CARD2,borderRadius:10,marginBottom:6,cursor:"pointer",border:`1px solid ${over?"rgba(248,113,113,0.25)":"transparent"}`,transition:"border-color 0.2s"}} onMouseEnter={e=>e.currentTarget.style.borderColor=over?"rgba(248,113,113,0.5)":BORDH} onMouseLeave={e=>e.currentTarget.style.borderColor=over?"rgba(248,113,113,0.25)":"transparent"}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:b>0?5:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:7}}><div style={{width:7,height:7,borderRadius:2,background:CC[i]}}/><span style={{color:"#ccc",fontSize:13}}>{cat}</span>{over&&<span style={{fontSize:9,background:"rgba(248,113,113,0.12)",color:"#F87171",borderRadius:4,padding:"1px 5px"}}>超過</span>}</div>
                  <div><span style={{color:over?"#F87171":"#fff",fontWeight:700,fontSize:14}}>{fmt(a)}</span>{b>0&&<span style={{color:DIM,fontSize:11,marginLeft:4}}>/ {fmt(b)}</span>}</div>
                </div>
                {b>0&&<div style={{height:3,background:CARD3,borderRadius:99}}><div style={{height:"100%",borderRadius:99,background:over?"#EF4444":CC[i],width:`${p}%`,transition:"width 0.4s"}}/></div>}
              </div>
            );})}
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:13,padding:14}}>
            <ST>月次コスト推移</ST>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={costChart} barCategoryGap="30%">
                <XAxis dataKey="month" tick={{fill:DIM,fontSize:10}} axisLine={false} tickLine={false}/>
                <YAxis hide/>
                <Tooltip formatter={v=>fmt(v)} contentStyle={{background:CARD2,border:`1px solid ${BORDER}`,borderRadius:8,color:"#fff",fontSize:11}}/>
                <Bar dataKey="予算" fill={CARD3} radius={[3,3,0,0]}/>
                <Bar dataKey="実績" fill="#F87171" radius={[3,3,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>)}
      </div>

      {/* MODALS */}
      {modal?.type==="kpi"&&(<Modal title={`${modal.key} — 目標・実績入力`} onClose={()=>setModal(null)}>
        <NInput label="目標値" value={buf.target||0} onChange={v=>setBuf(b=>({...b,target:v}))} prefix=""/>
        <div style={{color:MUTE,fontSize:10,marginBottom:6,marginTop:12,letterSpacing:"0.06em"}}>月別実績</div>
        {MONTHS.map((m,i)=><NInput key={m} label={`${ML[i]}（${m}）`} value={buf[m]||0} onChange={v=>setBuf(b=>({...b,[m]:v}))} prefix=""/>)}
        <SaveBtn onClick={saveKPI}/>
      </Modal>)}
      {modal?.type==="ms"&&(<Modal title={`${modal.item} — 月次売上入力`} onClose={()=>setModal(null)}>
        {MONTHS.map((m,i)=><NInput key={m} label={`${ML[i]}（${m}）`} value={buf[m]||0} onChange={v=>setBuf(b=>({...b,[m]:v}))}/>)}
        <SaveBtn onClick={saveMS}/>
      </Modal>)}
      {modal?.type==="ws"&&(<Modal title={`${modal.item} — 週次 予実入力`} onClose={()=>setModal(null)}>
        {WEEKS.map(w=>(<div key={w} style={{marginBottom:12}}><div style={{color:MUTE,fontSize:10,marginBottom:4,letterSpacing:"0.06em"}}>{w}</div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}><NInput label="予算" value={buf.budget?.[w]||0} onChange={v=>setBuf(b=>({...b,budget:{...b.budget,[w]:v}}))} small/><NInput label="実績" value={buf.sales?.[w]||0} onChange={v=>setBuf(b=>({...b,sales:{...b.sales,[w]:v}}))} small/></div></div>))}
        <SaveBtn onClick={saveWS}/>
      </Modal>)}
      {modal?.type==="cost"&&(<Modal title={`${modal.cat} — コスト入力`} onClose={()=>setModal(null)}>
        {MONTHS.map((m,i)=>(<div key={m} style={{marginBottom:12}}><div style={{color:MUTE,fontSize:10,marginBottom:4,letterSpacing:"0.06em"}}>{ML[i]}（{m}）</div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}><NInput label="予算" value={buf.budget?.[m]||0} onChange={v=>setBuf(b=>({...b,budget:{...b.budget,[m]:v}}))} small/><NInput label="実績" value={buf.actual?.[m]||0} onChange={v=>setBuf(b=>({...b,actual:{...b.actual,[m]:v}}))} small/></div></div>))}
        <SaveBtn onClick={saveCost}/>
      </Modal>)}

      {showImport&&<ImportModal onClose={()=>setShowImport(false)} onImport={csvText=>{setData(parseCSVText(csvText,data));}}/>}
    </div>
  );
}
