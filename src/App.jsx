import { useState, useMemo, useEffect } from "react";

// ─── STORAGE ─────────────────────────────────────────────────────────────────
const LS = {
  get: (k, fb=null) => { try { const v=localStorage.getItem(k); return v?JSON.parse(v):fb; } catch { return fb; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ─── DATA: cal/p/c/f ทั้งหมดเป็น "ต่อ 100g" · defaultGrams = กรัมแนะนำต่อมื้อ ────
const DIET_MODES = {
  balanced: { label:"🥗 สมดุล",      protein:0.30, carb:0.40, fat:0.30 },
  lowcarb:  { label:"🥩 Low-Carb",   protein:0.35, carb:0.25, fat:0.40 },
  keto:     { label:"⚡ Keto",        protein:0.25, carb:0.05, fat:0.70 },
  clean:    { label:"🌿 อาหารสะอาด", protein:0.30, carb:0.45, fat:0.25 },
};
const ACTIVITY_LEVELS = [
  { id:"sedentary", label:"นั่งทำงานเป็นหลัก",           factor:1.2 },
  { id:"light",     label:"เดินบ้างเล็กน้อย",             factor:1.375 },
  { id:"moderate",  label:"ออกกำลังกาย 3-4 วัน/สัปดาห์", factor:1.55 },
  { id:"active",    label:"ออกกำลังกายทุกวัน",            factor:1.725 },
];
const RESTRICTIONS = ["มังสวิรัติ","วีแกน","ไม่กินหมู","ไม่กินเนื้อวัว","แพ้นม","แพ้กลูเตน"];

// cal, p, c, f, sugar, fiber, sodium = ต่อ 100g  |  defaultGrams = กรัมแนะนำ
const BASE_FOOD_DB = {
  protein: [
    { id:"p1",  name:"อกไก่ต้ม",      cal:165, p:31,  c:0,   f:3.6, sugar:0,   fiber:0,   sodium:74,  defaultGrams:120, tags:["ทั่วไป","keto","lowcarb","clean"] },
    { id:"p2",  name:"ไข่ต้ม",         cal:147, p:13,  c:1.1, f:10,  sugar:0,   fiber:0,   sodium:124, defaultGrams:60,  tags:["ทั่วไป","keto","lowcarb","clean"] },
    { id:"p3",  name:"ปลาทูนึ่ง",      cal:144, p:25,  c:0,   f:4.5, sugar:0,   fiber:0,   sodium:90,  defaultGrams:100, tags:["ทั่วไป","keto","lowcarb","clean"] },
    { id:"p4",  name:"เต้าหู้แข็ง",    cal:76,  p:8,   c:2,   f:4,   sugar:0.5, fiber:0.3, sodium:7,   defaultGrams:150, tags:["มังสวิรัติ","วีแกน","keto","lowcarb"] },
    { id:"p5",  name:"กุ้งสดนึ่ง",     cal:99,  p:24,  c:0,   f:0.3, sugar:0,   fiber:0,   sodium:111, defaultGrams:100, tags:["ทั่วไป","keto","lowcarb"] },
    { id:"p6",  name:"อกไก่ย่าง",      cal:185, p:35,  c:0,   f:4,   sugar:0,   fiber:0,   sodium:85,  defaultGrams:120, tags:["ทั่วไป","keto","lowcarb","clean"] },
    { id:"p7",  name:"ปลาแซลมอนย่าง",  cal:208, p:28,  c:0,   f:10,  sugar:0,   fiber:0,   sodium:59,  defaultGrams:120, tags:["ทั่วไป","keto","lowcarb"] },
    { id:"p8",  name:"นมถั่วเหลือง",   cal:54,  p:3.3, c:6,   f:1.8, sugar:4,   fiber:0.5, sodium:51,  defaultGrams:250, tags:["มังสวิรัติ","วีแกน"] },
    { id:"p9",  name:"เนื้อหมูสันใน",  cal:143, p:26,  c:0,   f:3.5, sugar:0,   fiber:0,   sodium:53,  defaultGrams:120, tags:["ทั่วไป","keto","lowcarb","ไม่กินหมู_exclude"] },
    { id:"p10", name:"หมูสับผัดผัก",   cal:180, p:18,  c:3,   f:10,  sugar:1,   fiber:0.5, sodium:320, defaultGrams:120, tags:["ทั่วไป","ไม่กินหมู_exclude"] },
    { id:"p11", name:"เนื้อวัวย่าง",   cal:217, p:26,  c:0,   f:12,  sugar:0,   fiber:0,   sodium:66,  defaultGrams:120, tags:["ทั่วไป","keto","lowcarb","ไม่กินเนื้อวัว_exclude"] },
    { id:"p12", name:"เนื้อวัวสับ",    cal:215, p:24,  c:0,   f:13,  sugar:0,   fiber:0,   sodium:72,  defaultGrams:120, tags:["ทั่วไป","keto","lowcarb","ไม่กินเนื้อวัว_exclude"] },
  ],
  carb: [
    { id:"c1",  name:"ข้าวกล้องหุงสุก", cal:111, p:2.6, c:23,  f:0.9, sugar:0.4, fiber:1.8, sodium:5,   defaultGrams:150, tags:["ทั่วไป","clean"] },
    { id:"c2",  name:"มันเทศต้ม",       cal:86,  p:1.6, c:20,  f:0.1, sugar:4.2, fiber:3,   sodium:27,  defaultGrams:150, tags:["ทั่วไป","clean","lowcarb"] },
    { id:"c3",  name:"ข้าวโอ๊ต (ดิบ 50g→หุง~150g)", cal:389, p:17,  c:66,  f:7,   sugar:1,   fiber:10,  sodium:2,   defaultGrams:50,  tags:["ทั่วไป","clean"] },
    { id:"c4",  name:"ขนมปังโฮลวีต",   cal:247, p:13,  c:41,  f:4,   sugar:5,   fiber:7,   sodium:400, defaultGrams:60,  tags:["ทั่วไป","clean"] },
    { id:"c5",  name:"วุ้นเส้น (สุก)",  cal:82,  p:0,   c:21,  f:0,   sugar:0,   fiber:0.6, sodium:7,   defaultGrams:100, tags:["ทั่วไป","lowcarb","มังสวิรัติ","วีแกน"] },
    { id:"c6",  name:"ข้าวไรซ์เบอร์รี่",cal:110, p:2.5, c:23,  f:0.8, sugar:0.3, fiber:2.1, sodium:4,   defaultGrams:150, tags:["ทั่วไป","clean"] },
  ],
  fat: [
    { id:"f1",  name:"อโวคาโด",         cal:160, p:2,   c:9,   f:15,  sugar:0.7, fiber:7,   sodium:7,   defaultGrams:80,  tags:["ทั่วไป","keto","lowcarb","clean","มังสวิรัติ","วีแกน"] },
    { id:"f2",  name:"ถั่วอัลมอนด์",    cal:579, p:21,  c:22,  f:50,  sugar:4.4, fiber:12,  sodium:1,   defaultGrams:25,  tags:["ทั่วไป","keto","lowcarb","clean","มังสวิรัติ","วีแกน"] },
    { id:"f3",  name:"น้ำมันมะพร้าว",   cal:892, p:0,   c:0,   f:99,  sugar:0,   fiber:0,   sodium:0,   defaultGrams:10,  tags:["ทั่วไป","keto","วีแกน"] },
    { id:"f4",  name:"ไข่แดง (ดิบ)",      cal:353, p:16,  c:3.6, f:31,  sugar:0.6, fiber:0,   sodium:48,  defaultGrams:34,  tags:["ทั่วไป","keto","lowcarb"] },
    { id:"f5",  name:"เมล็ดเชีย",        cal:486, p:17,  c:42,  f:31,  sugar:0,   fiber:34,  sodium:16,  defaultGrams:20,  tags:["ทั่วไป","keto","lowcarb","มังสวิรัติ","วีแกน"] },
  ],
  veggie: [
    { id:"v1",  name:"บรอกโคลีนึ่ง",   cal:34,  p:2.8, c:7,   f:0.4, sugar:1.7, fiber:2.6, sodium:33,  defaultGrams:150, tags:["ทุกโหมด"] },
    { id:"v2",  name:"ผักโขมลวก",        cal:23,  p:2.9, c:3.6, f:0.4, sugar:0.4, fiber:2.4, sodium:79,  defaultGrams:100, tags:["ทุกโหมด"] },
    { id:"v3",  name:"แตงกวา",           cal:16,  p:0.7, c:3.6, f:0.1, sugar:1.7, fiber:0.5, sodium:2,   defaultGrams:100, tags:["ทุกโหมด"] },
    { id:"v4",  name:"ฟักทองต้ม",        cal:26,  p:1,   c:6.5, f:0.1, sugar:2.8, fiber:0.5, sodium:1,   defaultGrams:150, tags:["ทุกโหมด"] },
    { id:"v5",  name:"กะหล่ำปลีสด",     cal:25,  p:1.3, c:5.8, f:0.1, sugar:3.2, fiber:2.5, sodium:18,  defaultGrams:100, tags:["ทุกโหมด"] },
    { id:"v6",  name:"มะเขือเทศ",        cal:18,  p:0.9, c:3.9, f:0.2, sugar:2.6, fiber:1.2, sodium:5,   defaultGrams:100, tags:["ทุกโหมด"] },
    { id:"v7",  name:"ถั่วลันเตา",       cal:81,  p:5.4, c:14,  f:0.4, sugar:5.7, fiber:5.7, sodium:5,   defaultGrams:80,  tags:["ทุกโหมด"] },
  ],
  fruit: [
    { id:"fr1", name:"บลูเบอร์รี่",     cal:57,  p:0.7, c:14,  f:0.3, sugar:10,  fiber:2.4, sodium:1,  defaultGrams:100, tags:["ทั่วไป","clean","มังสวิรัติ","วีแกน"] },
    { id:"fr2", name:"สตรอว์เบอร์รี่",  cal:32,  p:0.7, c:7.7, f:0.3, sugar:4.9, fiber:2,   sodium:1,  defaultGrams:100, tags:["ทั่วไป","clean","มังสวิรัติ","วีแกน"] },
    { id:"fr3", name:"ราสพ์เบอร์รี่",   cal:52,  p:1.2, c:12,  f:0.7, sugar:4.4, fiber:6.5, sodium:1,  defaultGrams:80,  tags:["ทั่วไป","clean","lowcarb","มังสวิรัติ","วีแกน"] },
    { id:"fr4", name:"แบล็กเบอร์รี่",   cal:43,  p:1.4, c:10,  f:0.5, sugar:4.9, fiber:5.3, sodium:1,  defaultGrams:80,  tags:["ทั่วไป","clean","lowcarb","มังสวิรัติ","วีแกน"] },
    { id:"fr5", name:"กีวี",             cal:61,  p:1.1, c:15,  f:0.5, sugar:9,   fiber:3,   sodium:3,  defaultGrams:100, tags:["ทั่วไป","clean","มังสวิรัติ","วีแกน"] },
    { id:"fr6", name:"แอปเปิ้ล",        cal:52,  p:0.3, c:14,  f:0.2, sugar:10,  fiber:2.4, sodium:1,  defaultGrams:150, tags:["ทั่วไป","clean","มังสวิรัติ","วีแกน"] },
    { id:"fr7", name:"กล้วยหอม",         cal:89,  p:1.1, c:23,  f:0.3, sugar:12,  fiber:2.6, sodium:1,  defaultGrams:100, tags:["ทั่วไป","clean","มังสวิรัติ","วีแกน"] },
    { id:"fr8", name:"มะม่วงสุก",        cal:60,  p:0.8, c:15,  f:0.4, sugar:13,  fiber:1.6, sodium:1,  defaultGrams:100, tags:["ทั่วไป","clean","มังสวิรัติ","วีแกน"] },
    { id:"fr9", name:"แตงโม",            cal:30,  p:0.6, c:7.6, f:0.2, sugar:6.2, fiber:0.4, sodium:1,  defaultGrams:150, tags:["ทั่วไป","clean","มังสวิรัติ","วีแกน"] },
    { id:"fr10",name:"ส้ม",              cal:47,  p:0.9, c:12,  f:0.1, sugar:9.4, fiber:2.4, sodium:0,  defaultGrams:130, tags:["ทั่วไป","clean","มังสวิรัติ","วีแกน"] },
  ],
};
const PROTEIN_RATIO = { balanced:1.6, lowcarb:2.0, keto:1.8, clean:1.8 };

// สัดส่วนแคลอรี่ต่อ slot ต่อมื้อ (protein เป็นหลัก ที่เหลือแบ่งกัน)
const SLOT_CAL_SPLIT = {
  balanced: { protein:0.35, carb:0.35, fat:0.15, veggie:0.08, fruit:0.07 },
  lowcarb:  { protein:0.40, carb:0.22, fat:0.25, veggie:0.08, fruit:0.05 },
  keto:     { protein:0.35, carb:0,    fat:0.55, veggie:0.10, fruit:0    },
  clean:    { protein:0.35, carb:0.35, fat:0.13, veggie:0.10, fruit:0.07 },
};

// ปรับกรัมให้ได้แคลอรี่เป้าต่อ slot (clamp ไม่ต่ำกว่า/เกินขีดจำกัด)
const autoGramsForCal = (food, targetCal, min=20, max=500) => {
  if(!food || !food.cal) return food?.defaultGrams||100;
  return Math.max(min, Math.min(max, Math.round(targetCal / (food.cal/100))));
};

// ปรับโปรตีน slot ให้ได้โปรตีนตามเป้า (ใช้ cal เพื่อ cross-check ด้วย)
const autoGramsForProtein = (food, targetProtein) => {
  if(!food || !food.p) return food?.defaultGrams||100;
  return Math.max(50, Math.min(400, Math.round(targetProtein / (food.p/100))));
};

// คำนวณโภชนาการตามกรัมจริง
const scaled = (food, grams) => {
  const r = grams/100;
  const c   = Math.round(food.c     * r * 10)/10;
  const fib = Math.round((food.fiber||0) * r * 10)/10;
  return {
    cal:    Math.round(food.cal   * r),
    p:      Math.round(food.p     * r * 10)/10,
    c,
    f:      Math.round(food.f     * r * 10)/10,
    sugar:  Math.round((food.sugar||0)  * r * 10)/10,
    fiber:  fib,
    sodium: Math.round((food.sodium||0) * r),
    netcarb: Math.round(Math.max(0, c - fib) * 10)/10,
  };
};

// คำนวณสารอาหารรวมจาก extra slots
const calcExtraNutrition = (extras) => {
  let cal=0, p=0, c=0, f=0, sugar=0, fiber=0, sodium=0;
  (extras||[]).forEach(sl => {
    if(sl?.food) {
      const s = scaled(sl.food, sl.grams);
      cal+=s.cal; p+=s.p; c+=s.c; f+=s.f;
      sugar+=s.sugar; fiber+=s.fiber; sodium+=s.sodium;
    }
  });
  return { cal, p, c, f, sugar, fiber, sodium };
};

// คำนวณกรัมสำหรับทุก slot ใน 1 มื้อ
// Logic: รวม fixed + extra ต้องได้ครบตามเป้าทุก macro
const balanceMeal = (meal, perMealCal, proteinMealTarget, dietMode) => {
  const split = SLOT_CAL_SPLIT[dietMode] || SLOT_CAL_SPLIT.balanced;
  const extra = calcExtraNutrition(meal.extras);
  const result = {};

  // สิ่งที่ extra ให้มาแล้ว → fixed slots ต้องชดเชยส่วนที่ขาด
  // แต่ไม่ลดต่ำกว่า 30% ของเป้าเพื่อความปลอดภัย
  const needCal     = Math.max(perMealCal - extra.cal,     perMealCal * 0.3);
  const needProtein = Math.max(proteinMealTarget - extra.p, proteinMealTarget * 0.3);

  const cats = ["protein","carb","fat","veggie","fruit"];
  cats.forEach(k => {
    const slot = meal[k] ?? null;
    if(!slot?.food) { result[k] = null; return; }
    if((k === "carb" || k === "fruit") && dietMode === "keto") {
      result[k] = null; return;
    }
    if(k === "protein") {
      result[k] = { ...slot, grams: autoGramsForProtein(slot.food, needProtein) };
    } else {
      const targetCal = needCal * (split[k] || 0.07);
      const maxG = k==="fat" ? 80 : k==="veggie" ? 300 : k==="fruit" ? 200 : 300;
      result[k] = { ...slot, grams: autoGramsForCal(slot.food, targetCal, 20, maxG) };
    }
  });
  result.extras = meal.extras || [];
  return result;
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const calcBMR = (w,h,a,s) => s==="male" ? 10*w+6.25*h-5*a+5 : 10*w+6.25*h-5*a-161;
const calcBMI = (w,h) => w/((h/100)**2);
const bmiLabel = bmi => {
  if(bmi<18.5) return {text:"น้ำหนักน้อย", color:"#007aff"};
  if(bmi<23)   return {text:"ปกติ",         color:"#34c759"};
  if(bmi<25)   return {text:"ท้วม",          color:"#fbbf24"};
  if(bmi<30)   return {text:"อ้วน",          color:"#ff6b00"};
  return       {text:"อ้วนมาก",              color:"#ff3b30"};
};
const getMealName = (i,total) => {
  if(total===1) return "มื้อเดียว";
  if(total===2) return i===0?"มื้อเช้า-กลางวัน":"มื้อเย็น";
  return `มื้อ${["เช้า","กลางวัน","เย็น"][i]||i+1}`;
};
const fmtDate = d => new Date(d).toLocaleDateString("th-TH",{day:"numeric",month:"short",year:"2-digit",hour:"2-digit",minute:"2-digit"});
const uid = () => Math.random().toString(36).slice(2,9);

function filterFoods(list, dietMode, restrictions) {
  return list.filter(f => {
    if(dietMode==="keto"    && !f.tags.includes("keto")    && !f.tags.includes("ทุกโหมด")) return false;
    if(dietMode==="lowcarb" && !f.tags.includes("lowcarb") && !f.tags.includes("ทุกโหมด")) return false;
    // fruit หมวดนี้ไม่เหมาะ keto เลย — กรองออกทั้งหมด
    if(dietMode==="keto" && f.tags.includes && !f.tags.some(t=>["keto","lowcarb","ทุกโหมด","ทั่วไป"].includes(t)) ) return false;
    if(restrictions.includes("มังสวิรัติ")    && !f.tags.includes("มังสวิรัติ")   && !f.tags.includes("ทุกโหมด")) return false;
    if(restrictions.includes("วีแกน")          && !f.tags.includes("วีแกน")         && !f.tags.includes("ทุกโหมด")) return false;
    if(restrictions.includes("ไม่กินหมู")      && f.tags.includes("ไม่กินหมู_exclude")) return false;
    if(restrictions.includes("ไม่กินเนื้อวัว") && f.tags.includes("ไม่กินเนื้อวัว_exclude")) return false;
    return true;
  });
}

// ─── THEME ────────────────────────────────────────────────────────────────────
const THEMES = {
  light: {
    bg:"#f2f2f7", card:"#ffffff", border:"#e5e5ea",
    accent:"#ff6b00", accentDim:"rgba(255,107,0,0.10)",
    text:"#1c1c1e", muted:"#8e8e93", sub:"#636366",
    blue:"#007aff", green:"#34c759", red:"#ff3b30",
    surface:"#f9f9fb", overlay:"rgba(0,0,0,0.45)",
    shadow:"0 1px 3px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.06)",
  },
  dark: {
    bg:"#000000", card:"#1c1c1e", border:"#2c2c2e",
    accent:"#ff6b00", accentDim:"rgba(255,107,0,0.13)",
    text:"#ffffff", muted:"#636366", sub:"#8e8e93",
    blue:"#0a84ff", green:"#30d158", red:"#ff453a",
    surface:"#2c2c2e", overlay:"rgba(0,0,0,0.72)",
    shadow:"0 1px 3px rgba(0,0,0,0.3), 0 4px 16px rgba(0,0,0,0.2)",
  },
};

// C is set dynamically — components reference C which is reassigned per render
let C = THEMES.light;

const mkCard = (t,ex={}) => ({
  background:t.card, borderRadius:18, padding:20,
  border:`1px solid ${t.border}`,
  boxShadow:t.shadow, ...ex
});
const mkBtn = (t, active, color) => {
  const col = color||t.accent;
  return {
    padding:"10px 14px", borderRadius:12, cursor:"pointer", fontSize:13,
    background: active ? col+"18" : t.surface,
    border:`1.5px solid ${active ? col : t.border}`,
    color: active ? col : t.muted,
    fontWeight: active?700:400, transition:"all 0.18s",
  };
};
const mkInput = (t) => ({
  width:"100%", padding:"11px 14px", borderRadius:12,
  background:t.surface, border:`1.5px solid ${t.border}`,
  color:t.text, fontSize:15, outline:"none", boxSizing:"border-box",
  transition:"border-color 0.15s",
});

// Legacy aliases used throughout — will be set inside App via useMemo
const cardSt = (ex={}) => mkCard(C, ex);
const btnSt  = (active, color) => mkBtn(C, active, color);
const inputSt = mkInput(C);

// ─── MACRO BAR ────────────────────────────────────────────────────────────────
function MacroBar({p,c,f,cal}) {
  if(!cal) return null;
  const total = p*4+c*4+f*9;
  const pp=Math.round(p*4/total*100)||0, cp=Math.round(c*4/total*100)||0, fp=100-pp-cp;
  const orange=C.accent, green=C.green, blue=C.blue;
  return (
    <div style={{marginTop:10}}>
      <div style={{display:"flex",height:6,borderRadius:99,overflow:"hidden",gap:2}}>
        <div style={{width:`${pp}%`,background:orange,borderRadius:99}}/>
        <div style={{width:`${cp}%`,background:green,borderRadius:99}}/>
        <div style={{width:`${fp}%`,background:blue,borderRadius:99}}/>
      </div>
      <div style={{display:"flex",gap:12,marginTop:5,fontSize:11,color:C.muted,flexWrap:"wrap"}}>
        <span><span style={{color:orange}}>●</span> P {Math.round(p)}g ({pp}%)</span>
        <span><span style={{color:green}}>●</span> C {Math.round(c)}g ({cp}%)</span>
        <span><span style={{color:blue}}>●</span> F {Math.round(f)}g ({fp}%)</span>
      </div>
    </div>
  );
}

// ─── NUTRITION GRID ───────────────────────────────────────────────────────────
function NutritionGrid({n, isDay=false}) {
  const items = [
    { label:"น้ำตาล", val:n.sugar,   unit:"g",  warn: isDay?n.sugar>25:n.sugar>8,    warnColor:C.accent, ref: isDay?"<25g/วัน (WHO)":"<8g/มื้อ" },
    { label:"Fiber",  val:n.fiber,   unit:"g",  good: isDay?n.fiber>=25:n.fiber>=8,   ref: isDay?">25g/วัน":">8g/มื้อ" },
    { label:"โซเดียม",val:n.sodium,  unit:"mg", warn: isDay?n.sodium>2000:n.sodium>667, warnColor:C.red, ref: isDay?"<2000mg/วัน":"<667mg/มื้อ" },
    { label:"Net Carb",val:n.netcarb,unit:"g",  ref:"คาร์บ − fiber" },
  ];
  return (
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:10}}>
      {items.map(({label,val,unit,warn,good,warnColor,ref})=>{
        const col = warn?(warnColor||C.accent):good?C.green:C.sub;
        return (
          <div key={label} style={{
            background:C.surface, borderRadius:12, padding:"10px 12px",
            border:`1px solid ${warn?col+"44":good?col+"33":C.border}`,
          }}>
            <div style={{fontSize:10,color:C.muted,marginBottom:2,fontWeight:500,letterSpacing:"0.03em"}}>{label}</div>
            <div style={{display:"flex",alignItems:"baseline",gap:3}}>
              <span style={{fontSize:17,fontWeight:700,color:col,letterSpacing:"-0.02em"}}>{val}</span>
              <span style={{fontSize:11,color:C.muted}}>{unit}</span>
              {warn&&<span style={{fontSize:11}}>⚠️</span>}
              {good&&<span style={{fontSize:11}}>✅</span>}
            </div>
            <div style={{fontSize:10,color:C.muted,marginTop:1}}>{ref}</div>
          </div>
        );
      })}
    </div>
  );
}
function FoodPicker({selected, category, allFoods, dietMode, restrictions, onSelect, onClose}) {
  // extra slot แสดงทุกหมวด
  const allCats = category==="extra"
    ? Object.entries(allFoods).flatMap(([,foods])=>filterFoods(foods, dietMode, restrictions))
    : filterFoods(allFoods[category]||[], dietMode, restrictions);
  const options = allCats;
  const catLabel = {protein:"🥩 โปรตีน",carb:"🌾 คาร์บ",fat:"🥑 ไขมัน",veggie:"🥦 ผัก",fruit:"🍓 ผลไม้/เบอร์รี่",extra:"🍽️ เลือกวัตถุดิบ"}[category]||category;
  return (
    <div style={{position:"fixed",inset:0,background:C.overlay,zIndex:200,display:"flex",alignItems:"flex-end",justifyContent:"center"}}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{background:C.card,borderRadius:"24px 24px 0 0",padding:"0 0 32px",width:"100%",maxWidth:520,maxHeight:"80vh",overflowY:"auto",boxShadow:"0 -4px 40px rgba(0,0,0,0.15)"}}>
        {/* Handle */}
        <div style={{display:"flex",justifyContent:"center",padding:"12px 0 0"}}>
          <div style={{width:36,height:4,borderRadius:99,background:C.border}}/>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 20px 16px"}}>
          <span style={{color:C.text,fontWeight:700,fontSize:17}}>{catLabel}</span>
          <button onClick={onClose} style={{background:C.surface,border:"none",borderRadius:99,color:C.muted,cursor:"pointer",fontSize:13,fontWeight:600,padding:"6px 12px"}}>ปิด</button>
        </div>
        <div style={{padding:"0 16px"}}>
          {options.length===0&&<div style={{color:C.muted,fontSize:14,textAlign:"center",padding:32}}>ไม่มีวัตถุดิบที่ตรงเงื่อนไข</div>}
          {options.map(food=>{
            const defG=food.defaultGrams||100; const s=scaled(food,defG);
            const isSelected = selected?.id===food.id;
            return (
              <div key={food.id} onClick={()=>{onSelect(food);onClose();}} style={{
                padding:"14px 16px", borderRadius:14, cursor:"pointer", marginBottom:8,
                background: isSelected ? C.accent+"15" : C.surface,
                border:`1.5px solid ${isSelected?C.accent:C.border}`,
                transition:"all 0.15s",
              }}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    {isSelected&&<span style={{color:C.accent,fontSize:14}}>✓</span>}
                    <span style={{color:C.text,fontWeight:600,fontSize:15}}>{food.name}</span>
                  </div>
                  <span style={{color:C.accent,fontWeight:700,fontSize:14}}>{s.cal} kcal</span>
                </div>
                <div style={{fontSize:12,color:C.muted,marginTop:4}}>
                  {defG}g · P {s.p}g · C {s.c}g · F {s.f}g
                </div>
                <div style={{fontSize:11,color:C.muted,marginTop:2}}>
                  น้ำตาล {s.sugar}g · Fiber {s.fiber}g · Na {s.sodium}mg
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── ADD INGREDIENT MODAL ─────────────────────────────────────────────────────
function AddIngredientModal({onSave, onClose}) {
  const [form, setForm] = useState({name:"",category:"protein",cal:"",p:"",c:"",f:"",sugar:"0",fiber:"0",sodium:"0",defaultGrams:"100"});
  const set = k => e => setForm(prev=>({...prev,[k]:e.target.value}));
  const valid = form.name && form.cal && form.p!=="" && form.c!=="" && form.f!=="";
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{background:C.card,borderRadius:18,padding:24,width:"100%",maxWidth:400,maxHeight:"88vh",overflowY:"auto",border:`1px solid ${C.border}`}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:18}}>
          <span style={{color:C.text,fontWeight:700,fontSize:16}}>➕ เพิ่มวัตถุดิบ</span>
          <button onClick={onClose} style={{background:"none",border:"none",color:C.muted,cursor:"pointer",fontSize:20}}>✕</button>
        </div>
        <div style={{marginBottom:11}}>
          <label style={{color:C.sub,fontSize:12,display:"block",marginBottom:4}}>ชื่อวัตถุดิบ</label>
          <input style={inputSt} placeholder="เช่น ข้าวโพดต้ม" value={form.name} onChange={set("name")}/>
        </div>
        <div style={{marginBottom:11}}>
          <label style={{color:C.sub,fontSize:12,display:"block",marginBottom:4}}>หมวดหมู่</label>
          <select style={{...inputSt}} value={form.category} onChange={set("category")}>
            <option value="protein">🥩 โปรตีน</option>
            <option value="carb">🌾 คาร์บ</option>
            <option value="fat">🥑 ไขมัน</option>
            <option value="veggie">🥦 ผัก</option>
            <option value="fruit">🍓 ผลไม้/เบอร์รี่</option>
          </select>
        </div>
        <div style={{fontSize:11,color:C.muted,marginBottom:10,padding:"8px 12px",background:C.surface,borderRadius:8}}>
          ℹ️ ใส่ค่าโภชนาการ <strong style={{color:C.sub}}>ต่อ 100g</strong> และกรัมแนะนำต่อมื้อ
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
          {[["cal","แคลอรี่ (kcal/100g)"],["p","โปรตีน (g)"],["c","คาร์บ (g)"],["f","ไขมัน (g)"],["sugar","น้ำตาล (g)"],["fiber","Fiber (g)"],["sodium","โซเดียม (mg)"],["defaultGrams","กรัมแนะนำ/มื้อ"]].map(([k,l])=>(
            <div key={k} style={k==="defaultGrams"?{gridColumn:"1/-1"}:{}}>
              <label style={{color:C.sub,fontSize:12,display:"block",marginBottom:4}}>{l}</label>
              <input style={inputSt} type="number" min="0" placeholder="0" value={form[k]} onChange={set(k)}/>
            </div>
          ))}
        </div>
        {form.cal&&form.defaultGrams&&(
          <div style={{fontSize:12,color:C.sub,padding:"8px 12px",background:C.surface,borderRadius:8,marginBottom:12}}>
            ตัวอย่าง {form.defaultGrams}g = {Math.round(form.cal*form.defaultGrams/100)} kcal
          </div>
        )}
        <button onClick={()=>{
          if(!valid) return;
          onSave({id:"custom_"+uid(),name:form.name,cal:+form.cal,p:+form.p,c:+form.c,f:+form.f,
                  sugar:+(form.sugar||0),fiber:+(form.fiber||0),sodium:+(form.sodium||0),
                  defaultGrams:+(form.defaultGrams||100),tags:["ทั่วไป","keto","lowcarb","clean","ทุกโหมด"],category:form.category,custom:true});
          onClose();
        }} disabled={!valid} style={{
          width:"100%",padding:13,borderRadius:12,border:"none",cursor:valid?"pointer":"not-allowed",
          background:valid?C.accent:"#c7c7cc",
          color:"#fff",fontSize:15,fontWeight:700,
        }}>บันทึกวัตถุดิบ</button>
      </div>
    </div>
  );
}

// ─── EDIT INGREDIENT MODAL ────────────────────────────────────────────────────
function EditIngredientModal({food, onSave, onClose}) {
  const [form, setForm] = useState({
    name:food.name, category:food.category||"protein",
    cal:String(food.cal), p:String(food.p), c:String(food.c), f:String(food.f),
    sugar:String(food.sugar||0), fiber:String(food.fiber||0),
    sodium:String(food.sodium||0), defaultGrams:String(food.defaultGrams||100),
  });
  const set = k => e => setForm(prev=>({...prev,[k]:e.target.value}));
  const valid = form.name && form.cal && form.p!=="" && form.c!=="" && form.f!=="";
  return (
    <div style={{position:"fixed",inset:0,background:C.overlay,zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{background:C.card,borderRadius:20,padding:24,width:"100%",maxWidth:400,maxHeight:"88vh",overflowY:"auto",border:`1px solid ${C.border}`,boxShadow:C.shadow}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:18}}>
          <span style={{color:C.text,fontWeight:700,fontSize:16}}>✏️ แก้ไขวัตถุดิบ</span>
          <button onClick={onClose} style={{background:C.surface,border:"none",borderRadius:99,color:C.muted,cursor:"pointer",fontSize:13,fontWeight:600,padding:"4px 10px"}}>ปิด</button>
        </div>
        <div style={{marginBottom:11}}>
          <label style={{color:C.sub,fontSize:12,display:"block",marginBottom:4}}>ชื่อวัตถุดิบ</label>
          <input style={inputSt} value={form.name} onChange={set("name")}/>
        </div>
        <div style={{marginBottom:11}}>
          <label style={{color:C.sub,fontSize:12,display:"block",marginBottom:4}}>หมวดหมู่</label>
          <select style={{...inputSt}} value={form.category} onChange={set("category")}>
            <option value="protein">🥩 โปรตีน</option>
            <option value="carb">🌾 คาร์บ</option>
            <option value="fat">🥑 ไขมัน</option>
            <option value="veggie">🥦 ผัก</option>
            <option value="fruit">🍓 ผลไม้/เบอร์รี่</option>
          </select>
        </div>
        <div style={{fontSize:11,color:C.muted,marginBottom:10,padding:"8px 12px",background:C.surface,borderRadius:8}}>
          ℹ️ ค่าโภชนาการ <strong style={{color:C.sub}}>ต่อ 100g</strong>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
          {[["cal","แคลอรี่ (kcal/100g)"],["p","โปรตีน (g)"],["c","คาร์บ (g)"],["f","ไขมัน (g)"],["sugar","น้ำตาล (g)"],["fiber","Fiber (g)"],["sodium","โซเดียม (mg)"],["defaultGrams","กรัมแนะนำ/มื้อ"]].map(([k,l])=>(
            <div key={k} style={k==="defaultGrams"?{gridColumn:"1/-1"}:{}}>
              <label style={{color:C.sub,fontSize:12,display:"block",marginBottom:4}}>{l}</label>
              <input style={inputSt} type="number" min="0" value={form[k]} onChange={set(k)}/>
            </div>
          ))}
        </div>
        {form.cal&&form.defaultGrams&&(
          <div style={{fontSize:12,color:C.sub,padding:"8px 12px",background:C.surface,borderRadius:8,marginBottom:12}}>
            ตัวอย่าง {form.defaultGrams}g = {Math.round(+form.cal * +form.defaultGrams/100)} kcal
          </div>
        )}
        <button onClick={()=>{
          if(!valid) return;
          onSave({...food, name:form.name, category:form.category,
                  cal:+form.cal, p:+form.p, c:+form.c, f:+form.f,
                  sugar:+(form.sugar||0), fiber:+(form.fiber||0), sodium:+(form.sodium||0),
                  defaultGrams:+(form.defaultGrams||100)});
          onClose();
        }} disabled={!valid} style={{
          width:"100%",padding:13,borderRadius:12,border:"none",cursor:valid?"pointer":"not-allowed",
          background:valid?C.accent:"#c7c7cc",color:"#fff",fontSize:15,fontWeight:700,
        }}>บันทึกการแก้ไข</button>
      </div>
    </div>
  );
}
function GramEditor({grams, onChange}) {
  const steps = [50,80,100,120,150,200];
  return (
    <div style={{marginTop:8}}>
      {/* Stepper */}
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
        <div style={{display:"flex",alignItems:"center",background:C.surface,borderRadius:99,border:`1px solid ${C.border}`,overflow:"hidden"}}>
          <button onClick={()=>onChange(Math.max(10,grams-10))} style={{
            background:"none",border:"none",color:C.text,cursor:"pointer",
            fontSize:20,fontWeight:300,width:38,height:34,display:"flex",alignItems:"center",justifyContent:"center"
          }}>−</button>
          <div style={{width:1,height:18,background:C.border}}/>
          <input type="number" min="10" max="1000" value={grams}
            onChange={e=>onChange(Math.max(10,+e.target.value||10))}
            style={{width:52,border:"none",background:"none",color:C.accent,
                    fontSize:15,fontWeight:700,textAlign:"center",outline:"none"}}/>
          <span style={{fontSize:12,color:C.muted,paddingRight:4}}>g</span>
          <div style={{width:1,height:18,background:C.border}}/>
          <button onClick={()=>onChange(grams+10)} style={{
            background:"none",border:"none",color:C.text,cursor:"pointer",
            fontSize:20,fontWeight:300,width:38,height:34,display:"flex",alignItems:"center",justifyContent:"center"
          }}>+</button>
        </div>
      </div>
      {/* Preset pills */}
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        {steps.map(s=>(
          <button key={s} onClick={()=>onChange(s)} style={{
            padding:"4px 12px",borderRadius:99,fontSize:12,cursor:"pointer",fontWeight:500,
            background:grams===s?C.accent:C.surface,
            border:`1px solid ${grams===s?C.accent:C.border}`,
            color:grams===s?"#fff":C.muted,transition:"all 0.15s",
          }}>{s}g</button>
        ))}
      </div>
    </div>
  );
}

// ─── HISTORY CARD ─────────────────────────────────────────────────────────────
function HistoryCard({plan, onLoad, onDelete}) {
  return (
    <div style={{...cardSt({marginBottom:10})}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div>
          <div style={{fontSize:13,fontWeight:700,color:C.text}}>{DIET_MODES[plan.dietMode]?.label} · {plan.meals} มื้อ/วัน</div>
          <div style={{fontSize:11,color:C.muted,marginTop:2}}>{fmtDate(plan.savedAt)}</div>
          <div style={{fontSize:12,color:C.sub,marginTop:4}}>เป้า {plan.target} | จริง {plan.actualCal} kcal</div>
          <div style={{fontSize:11,color:C.muted}}>BMI {plan.bmi} · {plan.weight}kg {plan.height}cm</div>
        </div>
        <div style={{display:"flex",gap:6}}>
          <button onClick={()=>onLoad(plan)} style={{...btnSt(true,C.blue),padding:"6px 12px",fontSize:12}}>โหลด</button>
          <button onClick={()=>onDelete(plan.id)} style={{...btnSt(false),padding:"6px 10px",fontSize:12,color:C.red,borderColor:C.red}}>🗑</button>
        </div>
      </div>
    </div>
  );
}

// ─── WEEK PLANNER ─────────────────────────────────────────────────────────────
const DAY_NAMES = ["จันทร์","อังคาร","พุธ","พฤหัส","ศุกร์","เสาร์","อาทิตย์"];

function WeekPlanner({computed, allFoods, dietMode, restrictions, meals, balanceMeal, filterFoods}) {
  const [weekPlan, setWeekPlan] = useState(()=>LS.get("mp_week_plan", null));
  const [activeDay, setActiveDay] = useState(0);
  const [picker, setPicker] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(()=>{ if(weekPlan) LS.set("mp_week_plan", weekPlan); },[weekPlan]);

  const generateWeek = () => {
    if(!computed) return;
    const pOpts=filterFoods(allFoods.protein||[],dietMode,restrictions);
    const cOpts=filterFoods(allFoods.carb||[],dietMode,restrictions);
    const fOpts=filterFoods(allFoods.fat||[],dietMode,restrictions);
    const vOpts=filterFoods(allFoods.veggie||[],dietMode,restrictions);
    const frOpts=filterFoods(allFoods.fruit||[],dietMode,restrictions);

    const plan = Array.from({length:7}, (_,di) =>
      Array.from({length:meals}, (_,mi) => {
        const idx = (di * meals + mi);
        const pFood = pOpts[idx % Math.max(1,pOpts.length)]||null;
        const cFood = cOpts[idx % Math.max(1,cOpts.length)]||null;
        const fFood = fOpts[idx % Math.max(1,fOpts.length)]||null;
        const vFood = vOpts[idx % Math.max(1,vOpts.length)]||null;
        const frFood= frOpts[idx % Math.max(1,frOpts.length)]||null;
        const raw = {
          protein: pFood?{food:pFood,grams:pFood.defaultGrams||120}:null,
          carb:    dietMode==="keto"?null:(cFood?{food:cFood,grams:cFood.defaultGrams||150}:null),
          fat:     fFood?{food:fFood,grams:fFood.defaultGrams||30}:null,
          veggie:  vFood?{food:vFood,grams:vFood.defaultGrams||100}:null,
          fruit:   (dietMode==="keto"||!frFood)?null:{food:frFood,grams:frFood.defaultGrams||100},
        };
        return balanceMeal(raw, computed.perMeal, computed.proteinMealTarget, dietMode);
      })
    );
    setWeekPlan(plan);
  };

  const updateWeekFood = (di,mi,cat,food,extraIdx=null) => {
    setWeekPlan(prev=>prev.map((day,d)=>d!==di?day:day.map((meal,m)=>{
      if(m!==mi) return meal;
      if(extraIdx !== null) {
        const newExtras=(meal.extras||[]).map((sl,j)=>j!==extraIdx?sl:{food,grams:food.defaultGrams||100});
        return computed?balanceMeal({...meal,extras:newExtras},computed.perMeal,computed.proteinMealTarget,dietMode):{...meal,extras:newExtras};
      }
      const newMeal={...meal,[cat]:{food,grams:food.defaultGrams||100}};
      return computed?balanceMeal(newMeal,computed.perMeal,computed.proteinMealTarget,dietMode):newMeal;
    })));
  };
  const updateWeekGrams = (di,mi,cat,g,extraIdx=null) => {
    setWeekPlan(prev=>prev.map((day,d)=>d!==di?day:day.map((meal,m)=>{
      if(m!==mi) return meal;
      if(extraIdx !== null) {
        const newExtras=(meal.extras||[]).map((sl,j)=>j!==extraIdx?sl:{...sl,grams:g});
        return computed?balanceMeal({...meal,extras:newExtras},computed.perMeal,computed.proteinMealTarget,dietMode):{...meal,extras:newExtras};
      }
      return {...meal,[cat]:meal[cat]?{...meal[cat],grams:g}:meal[cat]};
    })));
  };
  const balanceDay = (di) => {
    if(!computed) return;
    setWeekPlan(prev=>prev.map((day,d)=>d!==di?day:day.map(meal=>balanceMeal(meal,computed.perMeal,computed.proteinMealTarget,dietMode))));
  };

  // สรุปรายสัปดาห์
  const weekSummary = useMemo(()=>{
    if(!weekPlan) return null;
    let cal=0,p=0,c=0,f=0,sugar=0,fiber=0,sodium=0;
    weekPlan.forEach(day=>day.forEach(meal=>{
      ["protein","carb","fat","veggie","fruit"].forEach(k=>{
        if(meal[k]?.food){const s=scaled(meal[k].food,meal[k].grams);cal+=s.cal;p+=s.p;c+=s.c;f+=s.f;sugar+=s.sugar;fiber+=s.fiber;sodium+=s.sodium;}
      });
      (meal.extras||[]).forEach(sl=>{
        if(sl?.food){const s=scaled(sl.food,sl.grams);cal+=s.cal;p+=s.p;c+=s.c;f+=s.f;sugar+=s.sugar;fiber+=s.fiber;sodium+=s.sodium;}
      });
    }));
    const rd=v=>Math.round(v*10)/10;
    return {cal:Math.round(cal),p:rd(p),c:rd(c),f:rd(f),sugar:rd(sugar),fiber:rd(fiber),sodium:Math.round(sodium),days:7};
  },[weekPlan]);

  const weekShop = useMemo(()=>{
    if(!weekPlan) return {};
    const map={};
    weekPlan.forEach(day=>day.forEach(meal=>{
      ["protein","carb","fat","veggie","fruit"].forEach(k=>{
        if(meal[k]?.food){map[meal[k].food.name]=(map[meal[k].food.name]||0)+meal[k].grams;}
      });
      (meal.extras||[]).forEach(sl=>{
        if(sl?.food){map[sl.food.name]=(map[sl.food.name]||0)+sl.grams;}
      });
    }));
    return map;
  },[weekPlan]);

  const exportWeek = () => {
    if(!weekPlan||!computed) return;
    const lines=["📅 แผนอาหาร 7 วัน",""];
    weekPlan.forEach((day,di)=>{
      lines.push(`── วัน${DAY_NAMES[di]} ──`);
      day.forEach((meal,mi)=>{
        const fixedItems=["protein","carb","fat","veggie","fruit"].map(k=>meal[k]?.food?`${meal[k].food.name} ${meal[k].grams}g`:null).filter(Boolean);
        const extraItems=(meal.extras||[]).map(sl=>sl?.food?`${sl.food.name} ${sl.grams}g`:null).filter(Boolean);
        const items=[...fixedItems,...extraItems];
        let cal=0;
        ["protein","carb","fat","veggie","fruit"].forEach(k=>{if(meal[k]?.food)cal+=scaled(meal[k].food,meal[k].grams).cal;});
        (meal.extras||[]).forEach(sl=>{if(sl?.food)cal+=scaled(sl.food,sl.grams).cal;});
        lines.push(`  ${getMealName(mi,meals)}: ${items.join(" + ")} (${Math.round(cal)} kcal)`);
      });
      lines.push("");
    });
    if(weekSummary){
      lines.push("📊 สรุปสัปดาห์:");
      lines.push(`รวมแคล: ${weekSummary.cal} kcal | เฉลี่ย/วัน: ${Math.round(weekSummary.cal/7)} kcal`);
      lines.push(`โปรตีน: ${weekSummary.p}g | น้ำตาล: ${weekSummary.sugar}g | Fiber: ${weekSummary.fiber}g`);
      lines.push("","🛒 ของที่ต้องซื้อ:");
      Object.entries(weekShop).forEach(([n,g])=>lines.push(`• ${n} — ${g}g`));
    }
    navigator.clipboard.writeText(lines.join("\n")).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2500);});
  };

  if(!computed) return (
    <div style={{paddingTop:30,textAlign:"center",color:C.muted,fontSize:14}}>
      กรุณากรอกข้อมูลส่วนตัวในแท็บ 🍱 ก่อนครับ
    </div>
  );

  return (
    <div style={{paddingTop:16}}>
      {/* Generate button */}
      <button onClick={generateWeek} style={{
        width:"100%",padding:14,borderRadius:12,border:`1px solid ${C.accent}`,
        background:C.accentDim,color:C.accent,cursor:"pointer",fontSize:14,fontWeight:700,marginBottom:14
      }}>🔄 {weekPlan?"สร้างแผนใหม่":"สร้างแผน 7 วัน"}</button>

      {weekPlan&&(
        <>
          {/* Weekly summary */}
          {weekSummary&&(
            <div style={{...cardSt({marginBottom:14}), border:`1px solid ${C.blue}`}}>
              <div style={{fontSize:13,color:C.blue,fontWeight:700,marginBottom:10}}>📊 สรุปรายสัปดาห์</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:10}}>
                {[
                  ["รวมแคล",`${weekSummary.cal.toLocaleString()}`,"kcal",C.accent],
                  ["เฉลี่ย/วัน",`${Math.round(weekSummary.cal/7)}`,"kcal",C.accent],
                  ["เป้า/วัน",`${computed.target}`,"kcal",C.green],
                ].map(([l,v,u,col])=>(
                  <div key={l} style={{background:C.surface,borderRadius:10,padding:"8px 10px",textAlign:"center"}}>
                    <div style={{fontSize:10,color:C.muted}}>{l}</div>
                    <div style={{fontSize:18,fontWeight:700,color:col,letterSpacing:"-0.02em"}}>{v}</div>
                    <div style={{fontSize:10,color:C.muted}}>{u}</div>
                  </div>
                ))}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                {[
                  ["โปรตีนรวม",`${weekSummary.p}g`,"เป้า "+Math.round(computed.proteinDayTarget*7)+"g",C.accent],
                  ["น้ำตาลรวม",`${weekSummary.sugar}g`,"เกณฑ์ <"+(25*7)+"g",C.red],
                  ["Fiber รวม",`${weekSummary.fiber}g`,"เกณฑ์ >"+(25*7)+"g",C.green],
                  ["โซเดียมรวม",`${weekSummary.sodium.toLocaleString()}mg`,"เกณฑ์ <"+(2000*7).toLocaleString()+"mg",C.blue],
                ].map(([l,v,ref,col])=>(
                  <div key={l} style={{background:C.surface,borderRadius:10,padding:"8px 10px"}}>
                    <div style={{fontSize:10,color:C.muted}}>{l}</div>
                    <div style={{fontSize:15,fontWeight:700,color:col}}>{v}</div>
                    <div style={{fontSize:10,color:C.muted}}>{ref}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Day selector */}
          <div style={{display:"flex",gap:5,marginBottom:14,overflowX:"auto",paddingBottom:4}}>
            {DAY_NAMES.map((name,di)=>{
              const dayTotal=weekPlan[di].reduce((acc,meal)=>{
                let cal=0;
                ["protein","carb","fat","veggie","fruit"].forEach(k=>{if(meal[k]?.food)cal+=scaled(meal[k].food,meal[k].grams).cal;});
                (meal.extras||[]).forEach(sl=>{if(sl?.food)cal+=scaled(sl.food,sl.grams).cal;});
                return acc+cal;
              },0);
              const pct=Math.round(dayTotal/computed.target*100);
              const ok=pct>=85&&pct<=115;
              return (
                <button key={di} onClick={()=>setActiveDay(di)} style={{
                  flexShrink:0,padding:"8px 10px",borderRadius:10,cursor:"pointer",textAlign:"center",minWidth:58,
                  background:activeDay===di?C.accentDim:C.surface,
                  border:`1px solid ${activeDay===di?C.accent:ok?C.border:C.red}`,
                  transition:"all 0.15s"
                }}>
                  <div style={{fontSize:11,fontWeight:700,color:activeDay===di?C.accent:C.text}}>{name}</div>
                  <div style={{fontSize:10,color:ok?C.green:C.red,marginTop:2}}>{pct}%</div>
                </button>
              );
            })}
          </div>

          {/* Active day meals */}
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
            <div style={{fontSize:15,fontWeight:800}}>วัน{DAY_NAMES[activeDay]}</div>
            <button onClick={()=>balanceDay(activeDay)} style={{
              padding:"6px 12px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:600,
              background:C.blue+"18",border:`1px solid ${C.blue}`,color:C.blue,
            }}>⚖️ ปรับทั้งวัน</button>
          </div>

          {weekPlan[activeDay].map((meal,mi)=>{
            let mc=0,mp=0,mcarb=0,mf=0,msugar=0,mfiber=0,msodium=0,mnetcarb=0;
            ["protein","carb","fat","veggie","fruit"].forEach(k=>{
              if(meal[k]?.food){const s=scaled(meal[k].food,meal[k].grams);mc+=s.cal;mp+=s.p;mcarb+=s.c;mf+=s.f;msugar+=s.sugar;mfiber+=s.fiber;msodium+=s.sodium;mnetcarb+=s.netcarb;}
            });
            (meal.extras||[]).forEach(sl=>{
              if(sl?.food){const s=scaled(sl.food,sl.grams);mc+=s.cal;mp+=s.p;mcarb+=s.c;mf+=s.f;msugar+=s.sugar;mfiber+=s.fiber;msodium+=s.sodium;mnetcarb+=s.netcarb;}
            });
            const mn={cal:Math.round(mc),p:Math.round(mp*10)/10,c:Math.round(mcarb*10)/10,f:Math.round(mf*10)/10,sugar:Math.round(msugar*10)/10,fiber:Math.round(mfiber*10)/10,sodium:Math.round(msodium),netcarb:Math.round(mnetcarb*10)/10};
            return (
              <div key={mi} style={{...cardSt({marginBottom:12})}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                  <div style={{fontSize:14,fontWeight:800}}>{getMealName(mi,meals)}</div>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <span style={{fontSize:18,fontWeight:700,color:C.accent}}>{mn.cal}</span>
                    <span style={{fontSize:11,color:C.muted}}>kcal</span>
                  </div>
                </div>

                {/* Fixed slots */}
                {[{key:"protein",label:"🥩"},{key:"carb",label:"🌾",hide:dietMode==="keto"},{key:"fat",label:"🥑"},{key:"veggie",label:"🥦"},{key:"fruit",label:"🍓",hide:dietMode==="keto"}]
                  .filter(x=>!x.hide).map(({key,label})=>{
                    const slot=meal[key]; const food=slot?.food; const grams=slot?.grams||100;
                    const s=food?scaled(food,grams):null;
                    return (
                      <div key={key} style={{marginBottom:8}}>
                        <div onClick={()=>setPicker({di:activeDay,mi,category:key})} style={{
                          display:"flex",justifyContent:"space-between",alignItems:"center",
                          padding:"8px 10px",borderRadius:8,cursor:"pointer",
                          background:C.surface,border:`1px solid ${C.border}`,transition:"border-color 0.15s"
                        }}
                          onMouseEnter={e=>e.currentTarget.style.borderColor=C.accent}
                          onMouseLeave={e=>e.currentTarget.style.borderColor=C.border}
                        >
                          <div>
                            <span style={{fontSize:12,color:C.muted,marginRight:6}}>{label}</span>
                            <span style={{fontSize:13,fontWeight:600,color:food?C.text:C.muted}}>{food?food.name:"กดเลือก"}</span>
                            {food&&<span style={{fontSize:11,color:C.muted,marginLeft:6}}>{grams}g</span>}
                          </div>
                          <div style={{display:"flex",alignItems:"center",gap:6}}>
                            {s&&<span style={{fontSize:12,fontWeight:700,color:C.accent}}>{s.cal} kcal</span>}
                            <span style={{color:C.accent,fontSize:13}}>⇄</span>
                          </div>
                        </div>
                        {food&&<GramEditor grams={grams} onChange={g=>updateWeekGrams(activeDay,mi,key,g)}/>}
                      </div>
                    );
                })}

                {/* Extra slots */}
                {(meal.extras||[]).map((slot,ei)=>{
                  const food=slot?.food; const grams=slot?.grams||100;
                  const s=food?scaled(food,grams):null;
                  return (
                    <div key={`wex_${mi}_${ei}`} style={{marginBottom:8}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
                        <div style={{fontSize:11,color:C.accent,fontWeight:600}}>➕ เพิ่มเติม {ei+1}</div>
                        <button onClick={()=>{
                          setWeekPlan(prev=>prev.map((day,d)=>d!==activeDay?day:day.map((m,i)=>{
                            if(i!==mi) return m;
                            const newExtras=(m.extras||[]).filter((_,j)=>j!==ei);
                            return computed?balanceMeal({...m,extras:newExtras},computed.perMeal,computed.proteinMealTarget,dietMode):{...m,extras:newExtras};
                          })));
                        }} style={{background:"none",border:"none",color:C.red,cursor:"pointer",fontSize:13,padding:"0 4px"}}>✕</button>
                      </div>
                      <div onClick={()=>setPicker({di:activeDay,mi,category:"extra",extraIdx:ei})} style={{
                        display:"flex",justifyContent:"space-between",alignItems:"center",
                        padding:"8px 10px",borderRadius:8,cursor:"pointer",
                        background:C.surface,border:`1.5px dashed ${food?C.border:C.accent}`,transition:"border-color 0.15s"
                      }}
                        onMouseEnter={e=>e.currentTarget.style.borderColor=C.accent}
                        onMouseLeave={e=>e.currentTarget.style.borderColor=food?C.border:C.accent}
                      >
                        <div>
                          <span style={{fontSize:13,fontWeight:600,color:food?C.text:C.accent}}>{food?food.name:"กดเพื่อเลือกวัตถุดิบ"}</span>
                          {food&&<span style={{fontSize:11,color:C.muted,marginLeft:6}}>{grams}g</span>}
                        </div>
                        <div style={{display:"flex",alignItems:"center",gap:6}}>
                          {s&&<span style={{fontSize:12,fontWeight:700,color:C.accent}}>{s.cal} kcal</span>}
                          <span style={{color:C.accent,fontSize:13}}>⇄</span>
                        </div>
                      </div>
                      {food&&<GramEditor grams={grams} onChange={g=>updateWeekGrams(activeDay,mi,"extra",g,ei)}/>}
                    </div>
                  );
                })}

                {/* ปุ่มเพิ่ม slot */}
                <button onClick={()=>{
                  if(!computed) return;
                  setWeekPlan(prev=>prev.map((day,d)=>d!==activeDay?day:day.map((m,i)=>{
                    if(i!==mi) return m;
                    const newExtras=[...(m.extras||[]),{food:null,grams:100}];
                    return balanceMeal({...m,extras:newExtras},computed.perMeal,computed.proteinMealTarget,dietMode);
                  })));
                }} style={{
                  width:"100%",padding:"8px",borderRadius:10,cursor:"pointer",marginBottom:6,
                  background:"none",border:`1.5px dashed ${C.accent}`,
                  color:C.accent,fontSize:12,fontWeight:600,
                }}>➕ เพิ่มวัตถุดิบในมื้อนี้</button>

                <MacroBar p={mn.p} c={mn.c} f={mn.f} cal={mn.cal}/>
                <NutritionGrid n={mn} isDay={false}/>
              </div>
            );
          })}

          {/* Weekly shopping list */}
          <div style={{...cardSt({marginBottom:12})}}>
            <div style={{fontSize:13,color:C.accent,fontWeight:700,marginBottom:10}}>🛒 ของที่ต้องซื้อทั้งสัปดาห์</div>
            {Object.entries(weekShop).map(([name,g])=>(
              <div key={name} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${C.border}`}}>
                <span style={{fontSize:13,color:C.sub}}><span style={{color:C.accent}}>✓</span> {name}</span>
                <span style={{fontSize:13,fontWeight:700,color:C.text}}>{g}g</span>
              </div>
            ))}
          </div>

          <button onClick={exportWeek} style={{
            width:"100%",padding:14,borderRadius:12,border:`1px solid ${C.green}`,
            background:C.green+"18",color:C.green,cursor:"pointer",fontSize:14,fontWeight:700,marginBottom:12,
          }}>{copied?"✅ คัดลอกแล้ว!":"📋 Copy แผน 7 วันเพื่อแชร์"}</button>
        </>
      )}

      {/* Disclaimer */}
      <div style={{fontSize:11,color:C.muted,padding:"12px 14px",background:C.card,borderRadius:10,border:`1px solid ${C.border}`,lineHeight:1.7}}>
        ⚕️ <strong style={{color:C.sub}}>ข้อควรทราบ:</strong> แอปนี้ใช้เป็นแนวทางประมาณการเท่านั้น ไม่ใช่คำแนะนำทางการแพทย์
        ควรปรึกษานักโภชนาการหรือแพทย์ก่อนเริ่มโปรแกรมลดน้ำหนัก
      </div>
      {picker&&(
        <FoodPicker
          selected={picker.extraIdx!=null ? weekPlan[picker.di][picker.mi]?.extras?.[picker.extraIdx]?.food : weekPlan[picker.di][picker.mi]?.[picker.category]?.food}
          category={picker.category}
          allFoods={allFoods}
          dietMode={dietMode}
          restrictions={restrictions}
          onSelect={food=>updateWeekFood(picker.di,picker.mi,picker.category,food,picker.extraIdx??null)}
          onClose={()=>setPicker(null)}
        />
      )}
    </div>
  );
}
// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function MealPlanner() {
  const [darkMode, setDarkMode] = useState(()=>LS.get("mp_dark", false));
  useEffect(()=>LS.set("mp_dark",darkMode),[darkMode]);
  // Reassign global C each render so all components pick up theme
  C = THEMES[darkMode?"dark":"light"];
  // dynamic aliases
  Object.assign(inputSt, mkInput(C));
  const [tab,  setTab]  = useState("plan");
  const [step, setStep] = useState(0);

  const [weight,       setWeight]       = useState(()=>LS.get("mp_weight",""));
  const [height,       setHeight]       = useState(()=>LS.get("mp_height",""));
  const [age,          setAge]          = useState(()=>LS.get("mp_age",""));
  const [sex,          setSex]          = useState(()=>LS.get("mp_sex","female"));
  const [activity,     setActivity]     = useState(()=>LS.get("mp_activity","light"));
  const [goalRate,     setGoalRate]     = useState(()=>LS.get("mp_goal","0.5"));
  const [meals,        setMeals]        = useState(()=>LS.get("mp_meals",3));
  const [dietMode,     setDietMode]     = useState(()=>LS.get("mp_diet","balanced"));
  const [restrictions, setRestrictions] = useState(()=>LS.get("mp_restrictions",[]));

  useEffect(()=>LS.set("mp_weight",weight),[weight]);
  useEffect(()=>LS.set("mp_height",height),[height]);
  useEffect(()=>LS.set("mp_age",age),[age]);
  useEffect(()=>LS.set("mp_sex",sex),[sex]);
  useEffect(()=>LS.set("mp_activity",activity),[activity]);
  useEffect(()=>LS.set("mp_goal",goalRate),[goalRate]);
  useEffect(()=>LS.set("mp_meals",meals),[meals]);
  useEffect(()=>LS.set("mp_diet",dietMode),[dietMode]);
  useEffect(()=>LS.set("mp_restrictions",restrictions),[restrictions]);

  const [customFoods, setCustomFoods] = useState(()=>LS.get("mp_custom_foods",[]));
  const [showAddModal, setShowAddModal] = useState(false);
  const [editFood, setEditFood] = useState(null);
  useEffect(()=>LS.set("mp_custom_foods",customFoods),[customFoods]);

  const allFoods = useMemo(()=>{
    const db = Object.fromEntries(Object.entries(BASE_FOOD_DB).map(([k,v])=>[k,[...v]]));
    customFoods.forEach(f=>{
      if(!db[f.category]) db[f.category]=[];
      if(!db[f.category].find(x=>x.id===f.id)) db[f.category].push(f);
    });
    return db;
  },[customFoods]);

  const [history, setHistory] = useState(()=>LS.get("mp_history",[]));
  useEffect(()=>LS.set("mp_history",history),[history]);

  // mealFoods: [{ protein:{food,grams}, carb:{food,grams}, fat:{food,grams}, veggie:{food,grams} }]
  const [mealFoods, setMealFoods] = useState([]);
  const [picker, setPicker]       = useState(null);
  const [copied, setCopied]       = useState(false);

  const toggleRestriction = r =>
    setRestrictions(prev=>prev.includes(r)?prev.filter(x=>x!==r):[...prev,r]);

  const computed = useMemo(()=>{
    const w=parseFloat(weight),h=parseFloat(height),a=parseInt(age);
    if(!w||!h||!a) return null;
    const bmr = calcBMR(w,h,a,sex);
    const factor = ACTIVITY_LEVELS.find(x=>x.id===activity)?.factor||1.2;
    const tdee = bmr*factor;
    const target = Math.max(1200, tdee - parseFloat(goalRate)*1100);
    const bmi = calcBMI(w,h);
    const proteinDayTarget = Math.round(w * (PROTEIN_RATIO[dietMode]||1.6));
    const proteinMealTarget = Math.round(proteinDayTarget / meals);
    const proteinRatio = PROTEIN_RATIO[dietMode]||1.6;
    return {
      bmr:Math.round(bmr), tdee:Math.round(tdee), target:Math.round(target),
      bmi:bmi.toFixed(1), perMeal:Math.round(target/meals),
      proteinDayTarget, proteinMealTarget, proteinRatio,
    };
  },[weight,height,age,sex,activity,goalRate,meals,dietMode]);

  const mealNutrition = useMemo(()=>{
    return mealFoods.map(meal=>{
      let cal=0,p=0,c=0,f=0,sugar=0,fiber=0,sodium=0,netcarb=0;
      ["protein","carb","fat","veggie","fruit"].forEach(k=>{
        const slot=meal[k];
        if(slot?.food){
          const s=scaled(slot.food,slot.grams);
          cal+=s.cal; p+=s.p; c+=s.c; f+=s.f;
          sugar+=s.sugar; fiber+=s.fiber; sodium+=s.sodium; netcarb+=s.netcarb;
        }
      });
      // extras
      (meal.extras||[]).forEach(slot=>{
        if(slot?.food){
          const s=scaled(slot.food,slot.grams);
          cal+=s.cal; p+=s.p; c+=s.c; f+=s.f;
          sugar+=s.sugar; fiber+=s.fiber; sodium+=s.sodium; netcarb+=s.netcarb;
        }
      });
      const rd = v => Math.round(v*10)/10;
      return {cal:Math.round(cal),p:rd(p),c:rd(c),f:rd(f),sugar:rd(sugar),fiber:rd(fiber),sodium:Math.round(sodium),netcarb:rd(netcarb)};
    });
  },[mealFoods]);

  const totalNutrition = useMemo(()=>{
    return mealNutrition.reduce((acc,m)=>({
      cal:acc.cal+m.cal, p:acc.p+m.p, c:acc.c+m.c, f:acc.f+m.f,
      sugar:Math.round((acc.sugar+m.sugar)*10)/10,
      fiber:Math.round((acc.fiber+m.fiber)*10)/10,
      sodium:acc.sodium+m.sodium,
      netcarb:Math.round((acc.netcarb+m.netcarb)*10)/10,
    }),{cal:0,p:0,c:0,f:0,sugar:0,fiber:0,sodium:0,netcarb:0});
  },[mealNutrition]);

  const handleGenerate = () => {
    if(!computed) return;
    const pOpts=filterFoods(allFoods.protein||[],dietMode,restrictions);
    const cOpts=filterFoods(allFoods.carb||[],dietMode,restrictions);
    const fOpts=filterFoods(allFoods.fat||[],dietMode,restrictions);
    const vOpts=filterFoods(allFoods.veggie||[],dietMode,restrictions);
    const frOpts=filterFoods(allFoods.fruit||[],dietMode,restrictions);
    const foods = Array.from({length:meals},(_,i)=>{
      const pFood = pOpts[i % Math.max(1,pOpts.length)] || null;
      const cFood = cOpts[i % Math.max(1,cOpts.length)] || null;
      const fFood = fOpts[i % Math.max(1,fOpts.length)] || null;
      const vFood = vOpts[i % Math.max(1,vOpts.length)] || null;
      const frFood= frOpts[i % Math.max(1,frOpts.length)] || null;
      const rawMeal = {
        protein: pFood ? {food:pFood, grams:pFood.defaultGrams||120} : null,
        carb:    dietMode==="keto" ? null : (cFood ? {food:cFood, grams:cFood.defaultGrams||150} : null),
        fat:     fFood ? {food:fFood, grams:fFood.defaultGrams||30}  : null,
        veggie:  vFood ? {food:vFood, grams:vFood.defaultGrams||100} : null,
        fruit:   (dietMode==="keto"||!frFood) ? null : {food:frFood, grams:frFood.defaultGrams||100},
      };
      return balanceMeal(rawMeal, computed.perMeal, computed.proteinMealTarget, dietMode);
    });
    setMealFoods(foods);
    setStep(1);
  };

  const updateGrams = (mealIdx, category, grams) => {
    setMealFoods(prev=>prev.map((m,i)=>i===mealIdx?{...m,[category]:m[category]?{...m[category],grams}:m[category]}:m));
  };
  const updateFood = (mealIdx, category, food, extraIdx=null) => {
    setMealFoods(prev=>prev.map((m,i)=>{
      if(i!==mealIdx) return m;
      if(extraIdx !== null) {
        const newExtras = (m.extras||[]).map((sl,j)=>j!==extraIdx?sl:{food, grams:food.defaultGrams||100});
        return computed
          ? balanceMeal({...m, extras:newExtras}, computed.perMeal, computed.proteinMealTarget, dietMode)
          : {...m, extras:newExtras};
      }
      const newMeal = {...m, [category]:{food, grams:food.defaultGrams||100}};
      return computed ? balanceMeal(newMeal, computed.perMeal, computed.proteinMealTarget, dietMode) : newMeal;
    }));
  };

  const balanceOneMeal = (mealIdx) => {
    if(!computed) return;
    setMealFoods(prev=>prev.map((m,i)=>
      i===mealIdx ? balanceMeal(m, computed.perMeal, computed.proteinMealTarget, dietMode) : m
    ));
  };

  const balanceAllMeals = () => {
    if(!computed) return;
    setMealFoods(prev=>prev.map(m=>balanceMeal(m, computed.perMeal, computed.proteinMealTarget, dietMode)));
  };

  const saveToHistory = () => {
    if(!computed) return;
    const plan = {id:uid(),savedAt:Date.now(),weight,height,age,sex,activity,goalRate,meals,dietMode,restrictions,
                  target:computed.target,bmi:computed.bmi,actualCal:totalNutrition.cal,mealFoods};
    setHistory(prev=>[plan,...prev].slice(0,20));
    alert("✅ บันทึกแผนแล้ว!");
  };
  const loadPlan = plan => {
    setWeight(plan.weight);setHeight(plan.height);setAge(plan.age);setSex(plan.sex);
    setActivity(plan.activity);setGoalRate(plan.goalRate);setMeals(plan.meals);
    setDietMode(plan.dietMode);setRestrictions(plan.restrictions);
    setMealFoods(plan.mealFoods);setStep(1);setTab("plan");
  };

  const exportPlan = () => {
    if(!computed) return;
    const lines = [
      "🍱 แผนมื้ออาหารลดน้ำหนัก",
      `โหมด: ${DIET_MODES[dietMode]?.label} | ${meals} มื้อ/วัน`,
      `เป้าหมาย: ${computed.target} kcal | จริง: ${totalNutrition.cal} kcal`,
      `Macro: P ${totalNutrition.p}g | C ${totalNutrition.c}g | F ${totalNutrition.f}g`,
      `น้ำตาล: ${totalNutrition.sugar}g | Fiber: ${totalNutrition.fiber}g | Net Carb: ${totalNutrition.netcarb}g | โซเดียม: ${totalNutrition.sodium}mg`,""
    ];
    mealFoods.forEach((m,i)=>{
      const fixedItems = ["protein","carb","fat","veggie","fruit"].map(k=>m[k]?.food?`${m[k].food.name} ${m[k].grams}g`:null).filter(Boolean);
      const extraItems = (m.extras||[]).map(sl=>sl?.food?`${sl.food.name} ${sl.grams}g`:null).filter(Boolean);
      const items = [...fixedItems, ...extraItems];
      const {cal}=mealNutrition[i];
      lines.push(`${getMealName(i,meals)}: ${items.join(" + ")} (${cal} kcal)`);
    });
    lines.push("","🛒 วัตถุดิบที่ต้องซื้อ:");
    const shopMap = {};
    mealFoods.forEach(m=>{
      ["protein","carb","fat","veggie","fruit"].forEach(k=>{
        if(m[k]?.food){shopMap[m[k].food.name]=(shopMap[m[k].food.name]||0)+m[k].grams;}
      });
      (m.extras||[]).forEach(sl=>{
        if(sl?.food){shopMap[sl.food.name]=(shopMap[sl.food.name]||0)+sl.grams;}
      });
    });
    Object.entries(shopMap).forEach(([n,g])=>lines.push(`• ${n} — รวม ${g}g`));
    lines.push("",`สร้างด้วย Meal Planner — ${new Date().toLocaleDateString("th-TH")}`);
    navigator.clipboard.writeText(lines.join("\n")).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2500);});
  };

  const isLowCal = computed && totalNutrition.cal>0 && totalNutrition.cal<1200;

  // ── RENDER ──────────────────────────────────────────────────────────────────
  return (
    <div style={{minHeight:"100vh", background:C.bg, fontFamily:"-apple-system,'SF Pro Display','SF Pro Text','Helvetica Neue',sans-serif", color:C.text, paddingBottom:80, transition:"background 0.25s, color 0.25s"}}>
      <link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>

      {/* Header — Apple navigation bar style */}
      <div style={{background:C.card+"ee", backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)", borderBottom:`1px solid ${C.border}`, padding:"14px 20px 0", position:"sticky", top:0, zIndex:50, boxShadow:"0 1px 0 "+C.border}}>
        <div style={{maxWidth:520, margin:"0 auto"}}>
          <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14}}>
            <div style={{display:"flex", alignItems:"center", gap:12}}>
              <img src="/logo.jpeg" alt="MMP" style={{width:44, height:44, borderRadius:12, objectFit:"cover", boxShadow:"0 2px 8px rgba(0,0,0,0.15)"}}/>
              <div>
                <div style={{fontSize:20, fontWeight:700, letterSpacing:"-0.03em", color:C.text}}>MEK MEAL PLANNER</div>
                <div style={{display:"flex", alignItems:"center", gap:6, marginTop:2}}>
                  <span style={{fontSize:11, fontWeight:700, color:C.accent, background:C.accent+"18", padding:"2px 8px", borderRadius:99, letterSpacing:"0.08em"}}>MMP</span>
                  <span style={{fontSize:12, color:C.muted}}>คำนวณมื้ออาหารลดน้ำหนัก</span>
                </div>
              </div>
            </div>
            <div style={{display:"flex", alignItems:"center", gap:10}}>
              {step===1&&tab==="plan"&&(
                <>
                  <button onClick={saveToHistory} style={{background:C.green+"18", border:`1px solid ${C.green}`, borderRadius:99, color:C.green, padding:"7px 14px", cursor:"pointer", fontSize:13, fontWeight:600}}>💾 บันทึก</button>
                  <button onClick={()=>setStep(0)} style={{background:C.surface, border:`1px solid ${C.border}`, borderRadius:99, color:C.muted, padding:"7px 14px", cursor:"pointer", fontSize:13}}>✏️</button>
                </>
              )}
              {/* Dark mode toggle */}
              <button onClick={()=>setDarkMode(d=>!d)} style={{
                background: darkMode ? "#fff2" : "#0001",
                border:`1px solid ${C.border}`, borderRadius:99,
                color:C.text, padding:"7px 12px", cursor:"pointer", fontSize:16,
              }}>{darkMode?"☀️":"🌙"}</button>
            </div>
          </div>
          {/* Tabs — segmented control */}
          <div style={{display:"flex", gap:0, background:C.surface, borderRadius:12, padding:3, marginBottom:0}}>
            {[["plan","แผนอาหาร"],["week","7 วัน"],["history","ประวัติ"],["ingredients","วัตถุดิบ"]].map(([t,l])=>(
              <button key={t} onClick={()=>setTab(t)} style={{
                flex:1, padding:"7px 0", borderRadius:10, border:"none", cursor:"pointer",
                background: tab===t ? C.card : "transparent",
                color: tab===t ? C.text : C.muted,
                fontSize:12, fontWeight: tab===t?600:400,
                boxShadow: tab===t ? "0 1px 4px rgba(0,0,0,0.10)" : "none",
                transition:"all 0.18s",
              }}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{maxWidth:520, margin:"0 auto", padding:"20px 16px 0"}}>

        {/* ══ WEEK TAB ══ */}
        {tab==="week"&&(
          <WeekPlanner
            computed={computed}
            allFoods={allFoods}
            dietMode={dietMode}
            restrictions={restrictions}
            meals={meals}
            balanceMeal={balanceMeal}
            filterFoods={filterFoods}
          />
        )}

        {/* ══ HISTORY TAB ══ */}
        {tab==="history"&&(
          <div style={{paddingTop:20}}>
            <div style={{fontSize:13,color:C.muted,marginBottom:14}}>แผนที่บันทึกไว้ ({history.length}/20)</div>
            {history.length===0&&<div style={{...cardSt(),textAlign:"center",color:C.muted,padding:40,fontSize:13}}>ยังไม่มีแผนบันทึก<br/><span style={{fontSize:12}}>สร้างแผนแล้วกด 💾</span></div>}
            {history.map(p=><HistoryCard key={p.id} plan={p} onLoad={loadPlan} onDelete={id=>setHistory(prev=>prev.filter(h=>h.id!==id))}/>)}
          </div>
        )}

        {/* ══ INGREDIENTS TAB ══ */}
        {tab==="ingredients"&&(
          <div style={{paddingTop:20}}>
            <button onClick={()=>setShowAddModal(true)} style={{
              width:"100%",padding:14,borderRadius:12,border:`1px solid ${C.accent}`,
              background:C.accentDim,color:C.accent,cursor:"pointer",fontSize:14,fontWeight:700,marginBottom:16
            }}>➕ เพิ่มวัตถุดิบของตัวเอง</button>
            {customFoods.length===0&&<div style={{...cardSt(),textAlign:"center",color:C.muted,padding:28,fontSize:13}}>ยังไม่มีวัตถุดิบที่เพิ่มเอง</div>}
            {customFoods.map(f=>(
              <div key={f.id} style={{...cardSt({marginBottom:10}),display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{flex:1}}>
                  <div style={{fontWeight:700,fontSize:13,color:C.accent}}>✦ {f.name}</div>
                  <div style={{fontSize:11,color:C.muted,marginTop:2}}>{f.defaultGrams}g/มื้อ · {Math.round(f.cal*f.defaultGrams/100)} kcal · P:{Math.round(f.p*f.defaultGrams/100)}g C:{Math.round(f.c*f.defaultGrams/100)}g F:{Math.round(f.f*f.defaultGrams/100)}g</div>
                  <div style={{fontSize:10,color:C.muted,marginTop:1}}>น้ำตาล:{Math.round((f.sugar||0)*f.defaultGrams/100)}g · Fiber:{Math.round((f.fiber||0)*f.defaultGrams/100)}g · Na:{Math.round((f.sodium||0)*f.defaultGrams/100)}mg</div>
                </div>
                <div style={{display:"flex",gap:6,marginLeft:8}}>
                  <button onClick={()=>setEditFood(f)} style={{background:C.blue+"18",border:`1px solid ${C.blue}`,borderRadius:10,color:C.blue,cursor:"pointer",padding:"6px 12px",fontSize:12,fontWeight:600}}>✏️</button>
                  <button onClick={()=>setCustomFoods(prev=>prev.filter(x=>x.id!==f.id))} style={{background:C.red+"18",border:`1px solid ${C.red}`,borderRadius:10,color:C.red,cursor:"pointer",padding:"6px 10px",fontSize:12}}>🗑</button>
                </div>
              </div>
            ))}
            <div style={{marginTop:18}}>
              <div style={{fontSize:12,color:C.muted,marginBottom:10,fontWeight:600}}>วัตถุดิบทั้งหมดในระบบ</div>
              {Object.entries(allFoods).map(([cat,foods])=>(
                <div key={cat} style={{marginBottom:14}}>
                  <div style={{fontSize:12,color:C.accent,fontWeight:700,marginBottom:6}}>
                    {{protein:"🥩 โปรตีน",carb:"🌾 คาร์บ",fat:"🥑 ไขมัน",veggie:"🥦 ผัก",fruit:"🍓 ผลไม้/เบอร์รี่"}[cat]||cat}
                    <span style={{color:C.muted,fontWeight:400}}> ({foods.length})</span>
                  </div>
                  {foods.map(f=>(
                    <div key={f.id} style={{fontSize:12,color:f.custom?C.accent:C.sub,padding:"5px 0",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between"}}>
                      <span>{f.custom?"✦ ":""}{f.name}</span>
                      <span style={{color:C.muted}}>{f.defaultGrams}g → {Math.round(f.cal*f.defaultGrams/100)} kcal</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══ PLAN TAB ══ */}
        {tab==="plan"&&(
          <>
          {/* STEP 0: FORM */}
          {step===0&&(
            <div style={{paddingTop:20}}>
              <div style={{...cardSt({marginBottom:14})}}>
                <div style={{fontSize:13,color:C.accent,fontWeight:700,marginBottom:14}}>👤 ข้อมูลส่วนตัว</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  {[["น้ำหนัก (กก.)","65",weight,setWeight],["ส่วนสูง (ซม.)","165",height,setHeight],["อายุ (ปี)","30",age,setAge]].map(([l,ph,v,sv])=>(
                    <div key={l}><label style={{color:C.sub,fontSize:12,display:"block",marginBottom:4}}>{l}</label>
                    <input style={inputSt} type="number" placeholder={ph} value={v} onChange={e=>sv(e.target.value)}/></div>
                  ))}
                  <div><label style={{color:C.sub,fontSize:12,display:"block",marginBottom:4}}>เพศ</label>
                    <div style={{display:"flex",gap:6}}>
                      {[["female","♀ หญิง"],["male","♂ ชาย"]].map(([v,l])=>(
                        <button key={v} onClick={()=>setSex(v)} style={{...btnSt(sex===v),flex:1,textAlign:"center"}}>{l}</button>
                      ))}
                    </div>
                  </div>
                </div>
                {computed&&(
                  <div style={{background:C.bg,borderRadius:12,padding:14,display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginTop:12}}>
                    {[["BMI",computed.bmi,bmiLabel(+computed.bmi).color,bmiLabel(+computed.bmi).text],
                      ["BMR",computed.bmr,"#60a5fa","kcal/วัน"],["TDEE",computed.tdee,"#a78bfa","kcal/วัน"]].map(([l,v,col,sub])=>(
                      <div key={l} style={{textAlign:"center"}}>
                        <div style={{fontSize:10,color:C.muted}}>{l}</div>
                        <div style={{fontSize:19,fontWeight:800,color:col}}>{v}</div>
                        <div style={{fontSize:10,color:col}}>{sub}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{...cardSt({marginBottom:14})}}>
                <div style={{fontSize:13,color:C.accent,fontWeight:700,marginBottom:10}}>🏃 ระดับกิจกรรม</div>
                {ACTIVITY_LEVELS.map(a=>(
                  <div key={a.id} onClick={()=>setActivity(a.id)}
                    style={{...btnSt(activity===a.id,C.blue),display:"block",width:"100%",textAlign:"left",marginBottom:6,padding:"10px 14px",boxSizing:"border-box"}}>
                    {a.label}
                  </div>
                ))}
              </div>

              <div style={{...cardSt({marginBottom:14})}}>
                <div style={{fontSize:13,color:C.accent,fontWeight:700,marginBottom:10}}>🎯 เป้าหมายลดน้ำหนัก</div>
                <div style={{display:"flex",gap:8}}>
                  {[["0.25","0.25 กก./สัปดาห์"],["0.5","0.5 กก."],["1","1 กก."]].map(([v,l])=>(
                    <button key={v} onClick={()=>setGoalRate(v)} style={{...btnSt(goalRate===v),flex:1,textAlign:"center",padding:"10px 4px",fontSize:12}}>{l}</button>
                  ))}
                </div>
                {computed&&(
                  <div style={{marginTop:10,padding:"10px 14px",background:C.bg,borderRadius:10,textAlign:"center"}}>
                    <span style={{fontSize:12,color:C.muted}}>เป้าหมาย: </span>
                    <span style={{fontSize:22,fontWeight:800,color:C.accent}}>{computed.target}</span>
                    <span style={{fontSize:12,color:C.muted}}> kcal/วัน</span>
                  </div>
                )}
              </div>

              <div style={{...cardSt({marginBottom:14})}}>
                <div style={{fontSize:13,color:C.accent,fontWeight:700,marginBottom:10}}>🍽️ จำนวนมื้อต่อวัน</div>
                <div style={{display:"flex",gap:8,marginBottom:18}}>
                  {[1,2,3].map(n=>(
                    <button key={n} onClick={()=>setMeals(n)} style={{
                      flex:1,padding:"14px 0",borderRadius:12,cursor:"pointer",
                      background:meals===n?C.accentDim:C.bg,border:`1px solid ${meals===n?C.accent:C.border}`,
                      color:meals===n?C.accent:C.muted,fontWeight:800,fontSize:20,transition:"all 0.15s"
                    }}>{n}<div style={{fontSize:11,fontWeight:400,marginTop:2}}>มื้อ</div></button>
                  ))}
                </div>
                <div style={{fontSize:13,color:C.accent,fontWeight:700,marginBottom:10}}>🥑 โหมดอาหาร</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  {Object.entries(DIET_MODES).map(([k,v])=>(
                    <button key={k} onClick={()=>setDietMode(k)} style={{...btnSt(dietMode===k),textAlign:"left",padding:"11px 12px"}}>
                      <div>{v.label}</div>
                      <div style={{fontSize:10,color:C.muted,marginTop:2}}>P:{Math.round(v.protein*100)}% C:{Math.round(v.carb*100)}% F:{Math.round(v.fat*100)}%</div>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{...cardSt({marginBottom:20})}}>
                <div style={{fontSize:13,color:C.accent,fontWeight:700,marginBottom:10}}>🚫 ข้อจำกัดอาหาร</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
                  {RESTRICTIONS.map(r=>(
                    <button key={r} onClick={()=>toggleRestriction(r)}
                      style={{...btnSt(restrictions.includes(r),C.red),padding:"7px 13px",borderRadius:20,fontSize:12}}>{r}</button>
                  ))}
                </div>
              </div>

              <button onClick={handleGenerate} disabled={!computed} style={{
                width:"100%", padding:"16px", borderRadius:14, border:"none",
                cursor:computed?"pointer":"not-allowed",
                background:computed?C.accent:"#c7c7cc",
                color:"#fff", fontSize:16, fontWeight:700, letterSpacing:"-0.01em",
                boxShadow:computed?`0 4px 20px ${C.accent}55`:"none",
                transition:"all 0.2s",
              }}>สร้างแผนมื้ออาหาร</button>
            </div>
          )}

          {/* STEP 1: RESULT */}
          {step===1&&computed&&(
            <div style={{paddingTop:16}}>
              {/* Summary */}
              <div style={{background:`linear-gradient(135deg,${C.accent},#ff9500)`, borderRadius:20, padding:20, marginBottom:16, boxShadow:`0 8px 32px ${C.accent}44`}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}>
                  <div>
                    <div style={{fontSize:12,color:"rgba(255,255,255,0.75)",marginBottom:2}}>แคลอรี่วันนี้</div>
                    <div style={{fontSize:32,fontWeight:700,color:"#fff",letterSpacing:"-0.03em",lineHeight:1}}>
                      {totalNutrition.cal}
                      <span style={{fontSize:14,color:"rgba(255,255,255,0.7)",fontWeight:400}}> / {computed.target}</span>
                    </div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontSize:12,color:"rgba(255,255,255,0.75)"}}>โหมด</div>
                    <div style={{fontSize:14,fontWeight:700,color:"#fff"}}>{DIET_MODES[dietMode]?.label}</div>
                    <div style={{fontSize:12,color:"rgba(255,255,255,0.7)"}}>{meals} มื้อ/วัน</div>
                  </div>
                </div>
                {/* Progress */}
                <div style={{background:"rgba(255,255,255,0.25)",borderRadius:99,height:6,overflow:"hidden",marginBottom:6}}>
                  <div style={{height:"100%",borderRadius:99,background:"#fff",transition:"width 0.4s",width:`${Math.min(100,(totalNutrition.cal/computed.target)*100)}%`}}/>
                </div>
                <MacroBar p={totalNutrition.p} c={totalNutrition.c} f={totalNutrition.f} cal={totalNutrition.cal}/>
                <NutritionGrid n={totalNutrition} isDay={true}/>
                {isLowCal&&(
                  <div style={{marginTop:10,padding:"10px 14px",background:"rgba(255,255,255,0.2)",borderRadius:12,fontSize:12,color:"#fff"}}>
                    ⚠️ แคลอรี่ต่ำกว่า 1,200 kcal อาจส่งผลเสียต่อสุขภาพ
                  </div>
                )}
              </div>

              {/* Protein Target Bar */}
              {computed&&(()=>{
                const pct = Math.round((totalNutrition.p / computed.proteinDayTarget)*100);
                const ok = pct>=90 && pct<=130;
                const over = pct>130;
                const barColor = over?"#f97316": ok?"#34d399":"#60a5fa";
                return (
                  <div style={{...cardSt({marginBottom:14}),background:"#0f1e2e",border:`1px solid ${barColor}33`}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:8}}>
                      <div>
                        <div style={{fontSize:11,color:C.muted,marginBottom:2}}>โปรตีนวันนี้</div>
                        <div style={{display:"flex",alignItems:"baseline",gap:6}}>
                          <span style={{fontSize:26,fontWeight:800,color:barColor}}>{Math.round(totalNutrition.p)}</span>
                          <span style={{fontSize:13,color:C.muted}}>/ {computed.proteinDayTarget} g</span>
                        </div>
                      </div>
                      <div style={{textAlign:"right"}}>
                        <div style={{fontSize:11,color:C.muted}}>อิงน้ำหนักตัว</div>
                        <div style={{fontSize:13,fontWeight:700,color:barColor}}>
                          {computed.proteinRatio} g/kg
                        </div>
                        <div style={{
                          fontSize:11,fontWeight:700,marginTop:3,padding:"2px 8px",borderRadius:20,
                          background:barColor+"22",color:barColor,display:"inline-block"
                        }}>
                          {over?"⚠️ มากไป":ok?"✅ เพียงพอ":"⬆️ ขาดอยู่"}
                        </div>
                      </div>
                    </div>
                    <div style={{background:C.bg,borderRadius:6,height:8,overflow:"hidden",marginBottom:6}}>
                      <div style={{height:"100%",borderRadius:6,transition:"width 0.4s",
                        width:`${Math.min(100,pct)}%`,background:`linear-gradient(90deg,${barColor},${barColor}bb)`}}/>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:C.muted}}>
                      <span>เป้าต่อมื้อ ~{computed.proteinMealTarget}g</span>
                      <span>{pct}% ของเป้าหมาย</span>
                    </div>
                    <div style={{marginTop:8,fontSize:11,color:"#475569",lineHeight:1.6}}>
                      💡 โหมด {DIET_MODES[dietMode]?.label} แนะนำ {computed.proteinRatio}g/kg·วัน
                      {" "}(ลดน้ำหนัก: 1.6–2.2g/kg) — ปรับกรัมเนื้อสัตว์เพื่อให้ได้ตามเป้า
                    </div>
                    <button onClick={balanceAllMeals} style={{
                      marginTop:12,width:"100%",padding:"10px",borderRadius:12,cursor:"pointer",
                      background:C.blue+"18", border:`1px solid ${C.blue}`,
                      color:C.blue,fontSize:13,fontWeight:600,
                    }}>⚖️ ปรับสมดุลทุกวัตถุดิบทุกมื้ออัตโนมัติ</button>
                  </div>
                );
              })()}

              {/* Meal cards */}
              {mealFoods.map((meal,mi)=>{
                const mn = mealNutrition[mi];
                return (
                  <div key={mi} style={{...cardSt({marginBottom:12})}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
                      <div>
                        <div style={{fontSize:15,fontWeight:800}}>{getMealName(mi,meals)}</div>
                        <div style={{fontSize:11,color:C.muted}}>เป้า ~{computed.perMeal} kcal</div>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <button onClick={()=>balanceOneMeal(mi)} style={{
                          padding:"5px 10px",borderRadius:99,cursor:"pointer",fontSize:11,fontWeight:600,
                          background:C.blue+"18",border:`1px solid ${C.blue}`,color:C.blue,
                        }}>⚖️ ปรับ</button>
                        {/* Protein badge */}
                        {(()=>{
                          const pSlot=meal.protein;
                          const pActual=pSlot?scaled(pSlot.food,pSlot.grams).p:0;
                          const pTarget=computed.proteinMealTarget;
                          const pct=Math.round(pActual/pTarget*100);
                          const ok=pct>=85&&pct<=130;
                          const over=pct>130;
                          const col=over?C.accent:ok?C.green:C.blue;
                          return (
                            <div style={{fontSize:11,fontWeight:700,padding:"3px 8px",borderRadius:20,
                              background:col+"22",color:col,whiteSpace:"nowrap"}}>
                              P {Math.round(pActual)}/{pTarget}g {over?"⚠️":ok?"✅":"↑"}
                            </div>
                          );
                        })()}
                        <div style={{textAlign:"right"}}>
                          <div style={{fontSize:20,fontWeight:700,color:C.accent}}>{mn.cal}</div>
                          <div style={{fontSize:11,color:C.muted}}>kcal</div>
                        </div>
                      </div>
                    </div>

                    {/* Fixed slots */}
                    {[{key:"protein",label:"🥩 โปรตีน"},{key:"carb",label:"🌾 คาร์บ",hide:dietMode==="keto"},{key:"fat",label:"🥑 ไขมัน"},{key:"veggie",label:"🥦 ผัก"},{key:"fruit",label:"🍓 ผลไม้/เบอร์รี่",hide:dietMode==="keto"}]
                      .filter(x=>!x.hide).map(({key,label})=>{
                        const slot=meal[key];
                        const food=slot?.food;
                        const grams=slot?.grams||100;
                        const s=food?scaled(food,grams):null;
                        return (
                          <div key={key} style={{marginBottom:10}}>
                            <div style={{fontSize:11,color:C.muted,marginBottom:3}}>{label}</div>
                            <div onClick={()=>setPicker({mealIdx:mi,category:key})} style={{
                              display:"flex",justifyContent:"space-between",alignItems:"center",
                              padding:"10px 12px",borderRadius:10,cursor:"pointer",
                              background:C.surface,border:`1px solid ${C.border}`,transition:"border-color 0.15s"
                            }}
                              onMouseEnter={e=>e.currentTarget.style.borderColor=C.accent}
                              onMouseLeave={e=>e.currentTarget.style.borderColor=C.border}
                            >
                              <div>
                                <div style={{fontSize:13,fontWeight:600,color:food?C.text:C.muted}}>{food?food.name:"กดเพื่อเลือก"}</div>
                                {s&&<div style={{fontSize:11,color:C.muted}}>P:{s.p}g · C:{s.c}g · F:{s.f}g · น้ำตาล:{s.sugar}g · Fiber:{s.fiber}g</div>}
                              </div>
                              <div style={{display:"flex",alignItems:"center",gap:8}}>
                                {s&&<span style={{fontSize:13,fontWeight:700,color:C.accent}}>{s.cal} kcal</span>}
                                <span style={{color:C.accent,fontSize:14}}>⇄</span>
                              </div>
                            </div>
                            {food&&<GramEditor grams={grams} onChange={g=>updateGrams(mi,key,g)}/>}
                          </div>
                        );
                    })}

                    {/* Extra slots — เพิ่มได้ไม่จำกัด */}
                    {(meal.extras||[]).map((slot,ei)=>{
                      const food=slot?.food;
                      const grams=slot?.grams||100;
                      const s=food?scaled(food,grams):null;
                      const extraKey=`extra_${mi}_${ei}`;
                      return (
                        <div key={extraKey} style={{marginBottom:10}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
                            <div style={{fontSize:11,color:C.accent,fontWeight:600}}>➕ เพิ่มเติม {ei+1}</div>
                            <button onClick={()=>{
                              setMealFoods(prev=>prev.map((m,i)=>{
                                if(i!==mi) return m;
                                const newExtras=(m.extras||[]).filter((_,j)=>j!==ei);
                                return computed
                                  ? balanceMeal({...m,extras:newExtras},computed.perMeal,computed.proteinMealTarget,dietMode)
                                  : {...m,extras:newExtras};
                              }));
                            }} style={{background:"none",border:"none",color:C.red,cursor:"pointer",fontSize:13,padding:"0 4px"}}>✕</button>
                          </div>
                          <div onClick={()=>setPicker({mealIdx:mi,category:"extra",extraIdx:ei})} style={{
                            display:"flex",justifyContent:"space-between",alignItems:"center",
                            padding:"10px 12px",borderRadius:10,cursor:"pointer",
                            background:C.surface,border:`1.5px dashed ${food?C.border:C.accent}`,transition:"border-color 0.15s"
                          }}
                            onMouseEnter={e=>e.currentTarget.style.borderColor=C.accent}
                            onMouseLeave={e=>e.currentTarget.style.borderColor=food?C.border:C.accent}
                          >
                            <div>
                              <div style={{fontSize:13,fontWeight:600,color:food?C.text:C.accent}}>{food?food.name:"กดเพื่อเลือกวัตถุดิบ"}</div>
                              {s&&<div style={{fontSize:11,color:C.muted}}>P:{s.p}g · C:{s.c}g · F:{s.f}g · น้ำตาล:{s.sugar}g · Fiber:{s.fiber}g</div>}
                            </div>
                            <div style={{display:"flex",alignItems:"center",gap:8}}>
                              {s&&<span style={{fontSize:13,fontWeight:700,color:C.accent}}>{s.cal} kcal</span>}
                              <span style={{color:C.accent,fontSize:14}}>⇄</span>
                            </div>
                          </div>
                          {food&&<GramEditor grams={grams} onChange={g=>{
                            setMealFoods(prev=>prev.map((m,i)=>{
                              if(i!==mi) return m;
                              const newExtras=(m.extras||[]).map((sl,j)=>j!==ei?sl:{...sl,grams:g});
                              return computed
                                ? balanceMeal({...m,extras:newExtras},computed.perMeal,computed.proteinMealTarget,dietMode)
                                : {...m,extras:newExtras};
                            }));
                          }}/>}
                        </div>
                      );
                    })}

                    {/* ปุ่มเพิ่ม slot */}
                    <button onClick={()=>{
                      if(!computed) return;
                      setMealFoods(prev=>prev.map((m,i)=>{
                        if(i!==mi) return m;
                        const newExtras = [...(m.extras||[]), {food:null,grams:100}];
                        return balanceMeal({...m,extras:newExtras}, computed.perMeal, computed.proteinMealTarget, dietMode);
                      }));
                    }} style={{
                      width:"100%",padding:"10px",borderRadius:10,cursor:"pointer",
                      background:"none",border:`1.5px dashed ${C.accent}`,
                      color:C.accent,fontSize:13,fontWeight:600,marginBottom:4,
                    }}>➕ เพิ่มวัตถุดิบในมื้อนี้</button>

                    <MacroBar p={mn.p} c={mn.c} f={mn.f} cal={mn.cal}/>
                    <NutritionGrid n={mn} isDay={false}/>
                  </div>
                );
              })}

              {/* Shopping list */}
              <div style={{...cardSt({marginBottom:12})}}>
                <div style={{fontSize:13,color:C.accent,fontWeight:700,marginBottom:10}}>🛒 วัตถุดิบที่ต้องซื้อ (รวมทุกมื้อ)</div>
                {(()=>{
                  const map={};
                  mealFoods.forEach(m=>{
                    ["protein","carb","fat","veggie","fruit"].forEach(k=>{
                      if(m[k]?.food){map[m[k].food.name]=(map[m[k].food.name]||0)+m[k].grams;}
                    });
                    (m.extras||[]).forEach(sl=>{
                      if(sl?.food){map[sl.food.name]=(map[sl.food.name]||0)+sl.grams;}
                    });
                  });
                  return Object.entries(map).map(([name,g])=>(
                    <div key={name} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:`1px solid ${C.border}`}}>
                      <span style={{fontSize:13,color:C.sub}}><span style={{color:C.accent}}>✓</span> {name}</span>
                      <span style={{fontSize:13,fontWeight:700,color:C.text}}>{g} g</span>
                    </div>
                  ));
                })()}
              </div>

              <button onClick={exportPlan} style={{
                width:"100%", padding:15, borderRadius:14,
                border:`1.5px solid ${C.green}`,
                background:C.green+"18", color:C.green,
                cursor:"pointer", fontSize:15, fontWeight:600,
              }}>{copied?"✅ คัดลอกแล้ว!":"📋 Copy แผนอาหารเพื่อแชร์"}</button>
            </div>
          )}
          </>
        )}
      </div>

      {picker&&(
        <FoodPicker
          selected={mealFoods[picker.mealIdx]?.[picker.category]?.food}
          category={picker.category}
          allFoods={allFoods}
          dietMode={dietMode}
          restrictions={restrictions}
          onSelect={food=>updateFood(picker.mealIdx, picker.category, food, picker.extraIdx??null)}
          onClose={()=>setPicker(null)}
        />
      )}
      {showAddModal&&<AddIngredientModal onSave={f=>setCustomFoods(prev=>[...prev,f])} onClose={()=>setShowAddModal(false)}/>}
      {editFood&&<EditIngredientModal food={editFood} onSave={updated=>{ setCustomFoods(prev=>prev.map(f=>f.id===updated.id?updated:f)); setEditFood(null); }} onClose={()=>setEditFood(null)}/>}
    </div>
  );
}
