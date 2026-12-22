/* Lab 06 - FET Bias & Q-Point Analyzer
 * Covers EE01-EE09 (JFET / d-MOSFET / e-MOSFET)
 * Units: V, kOhm, mA, K in mA/V^2 (so mA*kOhm = V)
 */
(() => {
  'use strict';

  // ---------- Utilities ----------
  const $ = (id) => document.getElementById(id);
  const fmt = (v, d = 4) => (Number.isFinite(v) ? Number(v).toFixed(d) : '-');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const isNum = (v) => Number.isFinite(v) && !Number.isNaN(v);
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  // ---------- Case definitions (EE01-EE09) ----------
  const CASES = {
    EE01: { id:'EE01', device:'jfet', bias:'fixed',    name:'JFET Fixed Bias',            ref:'VDD=15; RD=2; RS=0; IDSS=8; VP=-4; VG=-2 (ตัวอย่างเลือกเอง)' },
    EE02: { id:'EE02', device:'jfet', bias:'self',     name:'JFET Self-Bias',             ref:'VDD=15; RD=2; RS=1; IDSS=8; VP=-4' },
    EE03: { id:'EE03', device:'jfet', bias:'divider',  name:'JFET Voltage-Divider Bias',  ref:'VDD=15; RD=1; RS=1; IDSS=8; VP=-4; R1=400; R2=100' },
    EE04: { id:'EE04', device:'dmos', bias:'fixed',    name:'d-MOSFET Fixed Bias',        ref:'VDD=15; RD=0.5; RS=0; IDSS=8; VP=-4; VG=+1' },
    EE05: { id:'EE05', device:'dmos', bias:'self',     name:'d-MOSFET Self-Bias',         ref:'VDD=15; RD=1; RS=0.5; IDSS=8; VP=-4 (ตัวอย่างเลือกเอง)' },
    EE06: { id:'EE06', device:'dmos', bias:'divider',  name:'d-MOSFET Voltage-Divider',   ref:'VDD=15; RD=0.5; RS=0.2; IDSS=8; VP=-4; R1=400; R2=100' },
    EE07: { id:'EE07', device:'emos', bias:'fixed',    name:'e-MOSFET Fixed Bias',        ref:'VDD=15; RD=2; RS=0; VT=2; K=1; VG=+4' },
    EE08: { id:'EE08', device:'emos', bias:'divider',  name:'e-MOSFET Voltage-Divider',   ref:'VDD=15; RD=2; RS=0.5; VT=2; K=0.5; R1=200; R2=100' },
    EE09: { id:'EE09', device:'emos', bias:'feedback', name:'e-MOSFET Drain-Feedback',    ref:'VDD=12; RD=2; RS=0; VT=2; K=1; RG (IG≈0)' },
  };

  const DEVICE_LABEL = { jfet:'JFET (N-channel)', dmos:'d-MOSFET (N-channel)', emos:'e-MOSFET (N-channel)' };
  const BIAS_LABEL = { fixed:'Fixed Bias', self:'Self-Bias', divider:'Voltage-Divider Bias', feedback:'Drain-Feedback Bias (Drain-to-Gate)' };
  const VALID_BIAS = { jfet: ['fixed','self','divider'], dmos: ['fixed','self','divider'], emos: ['fixed','divider','feedback'] };
  function findCaseId(device, bias) { return Object.keys(CASES).find(k => CASES[k].device === device && CASES[k].bias === bias) || null; }

  const DEFAULTS = {
    EE01: { VDD:15, RD:2,  RS:0,   RG:1000, R1:400, R2:100, IDSS:8, VP:-4, VT:2, K:1,   VG:-2 },
    EE02: { VDD:15, RD:2,  RS:1,   RG:1000, R1:400, R2:100, IDSS:8, VP:-4, VT:2, K:1,   VG:0 },
    EE03: { VDD:15, RD:1,  RS:1,   RG:1000, R1:400, R2:100, IDSS:8, VP:-4, VT:2, K:1,   VG:0 },
    EE04: { VDD:15, RD:0.5,RS:0,   RG:1000, R1:400, R2:100, IDSS:8, VP:-4, VT:2, K:1,   VG:1 },
    EE05: { VDD:16, RD:1.5,RS:1,   RG:1000, R1:400, R2:100, IDSS:8, VP:-4, VT:2, K:1,   VG:0 },
    EE06: { VDD:15, RD:0.5,RS:0.2, RG:1000, R1:400, R2:100, IDSS:8, VP:-4, VT:2, K:1,   VG:0 },
    EE07: { VDD:15, RD:2,  RS:0,   RG:1000, R1:200, R2:100, IDSS:8, VP:-4, VT:2, K:1,   VG:4 },
    EE08: { VDD:15, RD:2,  RS:0.5, RG:1000, R1:200, R2:100, IDSS:8, VP:-4, VT:2, K:0.5, VG:0 },
    EE09: { VDD:12, RD:2,  RS:0,   RG:10000,R1:200, R2:100, IDSS:8, VP:-4, VT:2, K:1,   VG:0 },
  };

  const FIELD_DEFS = {
    VDD:  { key:'VDD',  html:'V<sub>DD</sub>', unit:'V',   step:'0.1',  hint:'แรงดันจ่าย DC' },
    VG:   { key:'VG',   html:'V<sub>G</sub> (Bias)', unit:'V', step:'0.1', hint:'แรงดันไบอัสที่ Gate (Fixed Bias)' },
    RD:   { key:'RD',   html:'R<sub>D</sub>', unit:'kΩ', step:'0.1',  hint:'ตัวต้านทาน Drain' },
    RS:   { key:'RS',   html:'R<sub>S</sub>', unit:'kΩ', step:'0.1',  hint:'ตัวต้านทาน Source (0 = ต่อลงกราวด์)' },
    RG:   { key:'RG',   html:'R<sub>G</sub>', unit:'kΩ', step:'1',    hint:'ตัวต้านทาน Gate (IG≈0, DC ideal ไม่ตกคร่อม)' },
    R1:   { key:'R1',   html:'R<sub>1</sub>', unit:'kΩ', step:'1',    hint:'Divider บน (ต่อ VDD)' },
    R2:   { key:'R2',   html:'R<sub>2</sub>', unit:'kΩ', step:'1',    hint:'Divider ล่าง (ลงกราวด์)' },
    IDSS: { key:'IDSS', html:'I<sub>DSS</sub>', unit:'mA', step:'0.1', hint:'Drain current ที่ VGS=0' },
    VP:   { key:'VP',   html:'V<sub>P</sub> = V<sub>GS(off)</sub>', unit:'V', step:'0.1', hint:'Pinch-off (N-channel: ค่าลบ)' },
    VT:   { key:'VT',   html:'V<sub>T</sub> (V<sub>GS(th)</sub>)', unit:'V', step:'0.1', hint:'Threshold voltage' },
    K:    { key:'K',    html:'K', unit:'mA/V²', step:'0.1', hint:'คงที่ square-law e-MOSFET' },
  };
  function fieldsFor(device, bias) {
    const base = ['VDD', 'RD', 'RS'];
    if (bias === 'fixed') base.push('VG', 'RG');
    if (bias === 'divider') base.push('R1', 'R2');
    if (bias === 'feedback') base.push('RG');
    if (bias === 'self') base.push('RG');
    if (device === 'jfet' || device === 'dmos') { base.push('IDSS', 'VP'); }
    if (device === 'emos') { base.push('VT', 'K'); }
    return [...new Set(base)];
  }

  const state = { device:'jfet', bias:'self', inputs: { ...DEFAULTS.EE02 } };
  const deviceSel = $('deviceType');
  const biasSel = $('biasMethod');
  const paramGrid = $('paramGrid');
  const calcBtn = $('calcBtn');
  const resetBtn = $('resetBtn');
  const autoCalc = $('autoCalc');

  function init() {
    const caseGrid = $('caseGrid');
    caseGrid.innerHTML = Object.values(CASES).map(c => `
      <div class="case-card">
        <div class="cid">${c.id}</div>
        <div class="cname">${esc(c.name)}</div>
        <div class="cvals">${esc(c.ref)}</div>
        <button class="btn" data-case="${c.id}" type="button">โหลดค่านี้</button>
      </div>`).join('');
    caseGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-case]');
      if (!btn) return;
      loadCase(btn.dataset.case);
    });

    deviceSel.addEventListener('change', () => {
      state.device = deviceSel.value;
      syncBiasOptions();
      state.bias = biasSel.value;
      applyDefaultsForCurrent();
      renderInputs();
      updateCaseBadge();
      maybeCalc();
    });
    biasSel.addEventListener('change', () => {
      state.bias = biasSel.value;
      applyDefaultsForCurrent();
      renderInputs();
      updateCaseBadge();
      maybeCalc();
    });
    calcBtn.addEventListener('click', calculateAndRender);
    resetBtn.addEventListener('click', () => { applyDefaultsForCurrent(); renderInputs(); calculateAndRender(); });

    syncBiasOptions();
    loadCase('EE02');
  }

  function syncBiasOptions() {
    const valid = VALID_BIAS[state.device];
    biasSel.innerHTML = valid.map(b => `<option value="${b}">${esc(BIAS_LABEL[b])}</option>`).join('');
    if (!valid.includes(state.bias)) state.bias = valid[0];
    biasSel.value = state.bias;
  }

  function loadCase(caseId) {
    const c = CASES[caseId];
    if (!c) return;
    state.device = c.device;
    state.bias = c.bias;
    deviceSel.value = c.device;
    syncBiasOptions();
    biasSel.value = c.bias;
    state.inputs = { ...DEFAULTS[caseId] };
    renderInputs();
    updateCaseBadge();
    calculateAndRender();
  }

  function applyDefaultsForCurrent() {
    const cid = findCaseId(state.device, state.bias);
    const defs = DEFAULTS[cid] || DEFAULTS.EE02;
    state.inputs = { ...defs };
  }

  function updateCaseBadge() {
    const cid = findCaseId(state.device, state.bias);
    $('caseId').textContent = cid || 'CUSTOM';
    const c = CASES[cid];
    $('caseDesc').textContent = c ? c.name : `${DEVICE_LABEL[state.device]} - ${BIAS_LABEL[state.bias]}`;
  }

  function renderInputs() {
    const fields = fieldsFor(state.device, state.bias);
    paramGrid.innerHTML = fields.map(key => {
      const def = FIELD_DEFS[key];
      const val = state.inputs[key] ?? '';
      return `
        <label class="field" data-key="${key}">
          <span>${def.html} <span class="muted">(${esc(def.unit)})</span></span>
          <input type="number" step="${def.step}" id="in_${key}" value="${val}">
          <small>${esc(def.hint)}</small>
        </label>`;
    }).join('');
    paramGrid.querySelectorAll('input').forEach(inp => {
      inp.addEventListener('input', () => {
        const key = inp.id.replace('in_', '');
        state.inputs[key] = parseFloat(inp.value);
        maybeCalc();
      });
    });
  }

  function readInputs() {
    const fields = fieldsFor(state.device, state.bias);
    const inp = {};
    for (const k of fields) {
      const el = $('in_' + k);
      const v = el ? parseFloat(el.value) : NaN;
      inp[k] = Number.isFinite(v) ? v : (Number.isFinite(state.inputs[k]) ? state.inputs[k] : NaN);
    }
    const cid = findCaseId(state.device, state.bias);
    const defs = DEFAULTS[cid] || DEFAULTS.EE02;
    for (const k of Object.keys(defs)) {
      if (!(k in inp) || !Number.isFinite(inp[k])) {
        if (Number.isFinite(state.inputs[k])) inp[k] = state.inputs[k];
        else inp[k] = defs[k];
      }
    }
    if (!('RS' in inp) || !Number.isFinite(inp.RS)) inp.RS = 0;
    if (!('RG' in inp) || !Number.isFinite(inp.RG)) inp.RG = 1000;
    if (!('VG' in inp) || !Number.isFinite(inp.VG)) inp.VG = 0;
    if (!('R1' in inp) || !Number.isFinite(inp.R1)) inp.R1 = 400;
    if (!('R2' in inp) || !Number.isFinite(inp.R2)) inp.R2 = 100;
    return inp;
  }

  function maybeCalc() { if (autoCalc.checked) calculateAndRender(); }


  // ---------- Math / Model ----------
  function shockleyId(vgs, idss, vp) {
    // N-channel Shockley: ID = IDSS*(1 - VGS/VP)^2
    if (vgs <= vp) return 0;
    return idss * Math.pow(1 - (vgs / vp), 2);
  }

  function emosId(vgs, vt, k) {
    if (vgs <= vt) return 0;
    return k * Math.pow(vgs - vt, 2);
  }

  function deviceId(device, vgs, inp) {
    if (device === 'jfet' || device === 'dmos') return shockleyId(vgs, inp.IDSS, inp.VP);
    return emosId(vgs, inp.VT, inp.K);
  }

  function bisect(fn, lo, hi, tol = 1e-9, maxIter = 200) {
    let fLo = fn(lo), fHi = fn(hi);
    if (!isNum(fLo) || !isNum(fHi)) return null;
    if (Math.abs(fLo) <= tol) return lo;
    if (Math.abs(fHi) <= tol) return hi;
    if (fLo * fHi > 0) return null;
    for (let i = 0; i < maxIter; i++) {
      const mid = (lo + hi) / 2;
      const fMid = fn(mid);
      if (Math.abs(fMid) <= tol || (hi - lo) / 2 <= tol) return mid;
      if (fLo * fMid < 0) { hi = mid; fHi = fMid; }
      else { lo = mid; fLo = fMid; }
    }
    return (lo + hi) / 2;
  }

  function scanRoot(fn, lo, hi, steps = 800) {
    // fallback scan for sign change
    let prevX = lo;
    let prevF = fn(prevX);
    for (let i = 1; i <= steps; i++) {
      const x = lo + (hi - lo) * i / steps;
      const f = fn(x);
      if (isNum(prevF) && isNum(f) && prevF * f <= 0) {
        return bisect(fn, prevX, x) ?? x;
      }
      prevX = x; prevF = f;
    }
    return null;
  }

  function validateInputs(device, bias, inp) {
    const errs = [];
    const req = (name, cond, msg) => { if (!cond) errs.push(msg); };
    req('VDD', isNum(inp.VDD) && inp.VDD > 0, 'VDD ต้องมากกว่า 0 V');
    req('RD', isNum(inp.RD) && inp.RD >= 0, 'RD ต้อง >= 0 kΩ');
    req('RS', isNum(inp.RS) && inp.RS >= 0, 'RS ต้อง >= 0 kΩ');
    if (bias === 'fixed') req('VG', isNum(inp.VG), 'VG ต้องเป็นตัวเลข');
    if (bias === 'divider') {
      req('R1', isNum(inp.R1) && inp.R1 > 0, 'R1 ต้อง > 0 kΩ');
      req('R2', isNum(inp.R2) && inp.R2 > 0, 'R2 ต้อง > 0 kΩ');
    }
    if (bias === 'self' && !(isNum(inp.RS) && inp.RS > 0)) errs.push('Self-bias ต้องมี RS > 0 kΩ');
    if (bias === 'feedback') {
      req('RD', isNum(inp.RD) && inp.RD > 0, 'Drain-feedback ต้องมี RD > 0 kΩ');
    }
    if (device === 'jfet' || device === 'dmos') {
      req('IDSS', isNum(inp.IDSS) && inp.IDSS > 0, 'IDSS ต้อง > 0 mA');
      req('VP', isNum(inp.VP) && inp.VP < 0, 'VP (VGS(off)) ต้อง < 0 V สำหรับ N-channel');
    } else {
      req('VT', isNum(inp.VT) && inp.VT > 0, 'VT ต้อง > 0 V สำหรับ e-MOSFET (N-channel enhancement)');
      req('K', isNum(inp.K) && inp.K > 0, 'K ต้อง > 0 mA/V²');
    }
    return errs;
  }

  function calcVG(device, bias, inp) {
    if (bias === 'fixed') return inp.VG;
    if (bias === 'self') return 0;
    if (bias === 'divider') return inp.VDD * (inp.R2 / (inp.R1 + inp.R2));
    if (bias === 'feedback') {
      // Drain-to-gate feedback: IG ~ 0, so VGS = VD (source grounded). VG node = VD.
      // We'll solve via VGS relation; return NaN as placeholder (computed later).
      return NaN;
    }
    return NaN;
  }

  function solveQPoint(device, bias, inp) {
    const errors = validateInputs(device, bias, inp);
    if (errors.length) {
      return { ok:false, status:'INVALID_INPUT', message: errors.join(' | '), device, bias, inp };
    }

    const VDD = inp.VDD, RD = inp.RD, RS = inp.RS;
    let VGSQ = NaN, IDQ = NaN, VG = NaN, VS = NaN, VD = NaN, VDS = NaN;
    let status = 'UNKNOWN', message = '', region = '-', modelNote = '';
    const steps = [];

    // Determine VG for non-feedback cases
    if (bias !== 'feedback') {
      VG = calcVG(device, bias, inp);
      steps.push(`กำหนดค่า: VDD=${fmt(VDD,3)} V, RD=${fmt(RD,3)} kΩ, RS=${fmt(RS,3)} kΩ`);
      if (bias === 'fixed') steps.push(`Fixed Bias: VGS = VG = ${fmt(VG,4)} V (Source อ้างกราวด์)`);
      if (bias === 'self') steps.push(`Self-Bias: VG = 0 V (ผ่าน RG ลงกราวด์, IG≈0), VGS = VG - ID*RS = -ID*RS`);
      if (bias === 'divider') {
        steps.push(`Voltage Divider: VG = VDD * R2/(R1+R2) = ${fmt(VDD,3)} * ${fmt(inp.R2,3)}/(${fmt(inp.R1,3)}+${fmt(inp.R2,3)}) = ${fmt(VG,6)} V`);
        steps.push(`ความสัมพันธ์ไบอัส: VGS = VG - ID*RS = ${fmt(VG,6)} - ID*${fmt(RS,3)}`);
      }
    } else {
      steps.push(`กำหนดค่า: VDD=${fmt(VDD,3)} V, RD=${fmt(RD,3)} kΩ, RS=${fmt(RS,3)} kΩ, RG=${fmt(inp.RG,3)} kΩ`);
      steps.push(`Drain-Feedback: Gate ต่อ Drain ผ่าน RG, IG≈0 => ไม่มีกระแสผ่าน RG => VGS = VD`);
      steps.push(`เมื่อ RS=0: VGS = VD = VDD - ID*RD`);
    }

    // Device equation text
    if (device === 'jfet' || device === 'dmos') {
      steps.push(`สมการอุปกรณ์ (${DEVICE_LABEL[device]} Shockley): ID = IDSS*(1 - VGS/VP)^2`);
      steps.push(`แทนค่า: ID = ${fmt(inp.IDSS,4)}*(1 - VGS/(${fmt(inp.VP,4)}))^2  [mA]`);
    } else {
      steps.push(`สมการอุปกรณ์ (e-MOSFET): ID = K*(VGS - VT)^2 เมื่อ VGS > VT, มิฉะนั้น ID=0`);
      steps.push(`แทนค่า: ID = ${fmt(inp.K,4)}*(VGS - ${fmt(inp.VT,4)})^2  [mA]`);
    }

    // Solve
    if (bias === 'fixed') {
      VGSQ = VG;
      // JFET constraint
      if (device === 'jfet' && VGSQ > 0) {
        return fail('OUT_OF_SCOPE', 'JFET (N-channel) ไม่ควรใช้ VGS > 0 ในแบบจำลอง Shockley นี้ (gate junction จะ forward bias). ปรับ VG ให้อยู่ช่วง VP..0', {VGSQ, VG, VS:0, VD:NaN, VDS:NaN, IDQ:NaN, steps, inp, device, bias});
      }
      if ((device === 'jfet' || device === 'dmos') && VGSQ < inp.VP) {
        // cutoff
        IDQ = 0; VS = 0; VD = VDD; VDS = VDD;
        steps.push(`VGS = ${fmt(VGSQ,4)} V < VP (${fmt(inp.VP,4)} V) => Cutoff, IDQ = 0 mA`);
        return okResult({IDQ,VGSQ,VDS,VG,VS,VD,status:'CUTOFF',region:'CUTOFF',message:'VGS <= VP: อุปกรณ์ cutoff (ID ≈ 0 mA) ตาม Shockley model',steps,inp,device,bias,modelNote:'อยู่นอกช่วงนำกระแสของ Shockley transfer (cutoff)'});
      }
      if (device === 'emos' && VGSQ <= inp.VT) {
        IDQ = 0; VS = VGSQ; // but source grounded so VS 0
        VS = 0; VD = VDD - IDQ*RD; VDS = VDD;
        steps.push(`VGS = ${fmt(VGSQ,4)} V <= VT (${fmt(inp.VT,4)} V) => Cutoff, IDQ = 0 mA`);
        return okResult({IDQ,VGSQ,VDS,VG,VS,VD,status:'CUTOFF',region:'CUTOFF',message:'VGS <= VT: e-MOSFET ยังไม่ถึง threshold (Cutoff)',steps,inp,device,bias,modelNote:'ต่ำกว่า threshold'});
      }
      // fixed-bias: จะคำนวณต่อใน general solver ด้านล่าง (รองรับทั้ง RS=0 และ RS>0)
    }

    // General solver for cases where VGS depends on ID
    let solvedVGS = null;
    if (bias === 'fixed') {
      if (RS === 0) {
        solvedVGS = VG;
      } else {
        // VGS = VG - ID(VGS)*RS
        solvedVGS = solveBiasIntersection(device, inp, VG, RS);
        if (solvedVGS === null) {
          // try scan
          solvedVGS = scanBiasIntersection(device, inp, VG, RS);
        }
      }
    } else if (bias === 'self') {
      // VG=0, VGS = -ID*RS
      solvedVGS = solveBiasIntersection(device, inp, 0, RS);
      if (solvedVGS === null) solvedVGS = scanBiasIntersection(device, inp, 0, RS);
    } else if (bias === 'divider') {
      VG = inp.VDD * (inp.R2 / (inp.R1 + inp.R2));
      if (RS === 0) {
        solvedVGS = VG;
      } else {
        solvedVGS = solveBiasIntersection(device, inp, VG, RS);
        if (solvedVGS === null) solvedVGS = scanBiasIntersection(device, inp, VG, RS);
      }
    } else if (bias === 'feedback') {
      // Drain-to-gate feedback, assume RS=0 (standard EE09), VG node = VD = VDD - ID*RD, VGS=VG-VS=VD-ID*RS
      // general: VGS = VDD - ID*RD - ID*RS = VDD - ID*(RD+RS)
      const Rtot = RD + RS;
      if (Rtot <= 0) return fail('INVALID_INPUT','Feedback bias ต้องมี RD+RS > 0', {steps,inp,device,bias});
      solvedVGS = solveFeedbackIntersection(device, inp, VDD, Rtot);
      if (solvedVGS === null) solvedVGS = scanFeedbackIntersection(device, inp, VDD, Rtot);
      VG = NaN; // will compute after
    }

    if (solvedVGS === null || !isNum(solvedVGS)) {
      // maybe cutoff? check
      if (device === 'emos') {
        // check if cutoff (VG too low)
        const vgCheck = (bias==='divider') ? (VDD*inp.R2/(inp.R1+inp.R2)) : (bias==='fixed'?VG:0);
        if (bias !== 'feedback' && vgCheck <= inp.VT) {
          IDQ = 0; VGSQ = vgCheck - 0; VS = 0; VD = VDD; VDS = VDD; VG = vgCheck;
          steps.push(`ไม่พบจุดตัดในช่วงนำกระแส และ VG=${fmt(vgCheck,4)} V <= VT => Cutoff`);
          return okResult({IDQ,VGSQ,VDS,VG,VS,VD,status:'CUTOFF',region:'CUTOFF',message:'Cutoff: แรงดัน gate ไม่เพียงพอเมื่อเทียบ VT (ไม่มีจุดทำงานนำกระแส)',steps,inp,device,bias,modelNote:'e-MOSFET cutoff'});
        }
      }
      return fail('NO_PHYSICAL_ROOT','ไม่พบรากทางฟิสิกส์ที่ใช้งานได้ในช่วงแบบจำลอง (ตรวจค่าพารามิเตอร์/ช่วงแรงดัน)', {steps,inp,device,bias,VG});
    }

    VGSQ = solvedVGS;
    // compute IDQ
    if (device === 'emos') {
      if (VGSQ <= inp.VT) {
        IDQ = 0;
      } else {
        IDQ = emosId(VGSQ, inp.VT, inp.K);
      }
    } else {
      // JFET/dMOS
      if (VGSQ <= inp.VP) IDQ = 0;
      else IDQ = shockleyId(VGSQ, inp.IDSS, inp.VP);
    }

    // Node voltages
    VS = IDQ * RS;
    VD = VDD - IDQ * RD;
    VDS = VD - VS; // = VDD - ID*(RD+RS)
    if (bias === 'fixed') VG = inp.VG;
    else if (bias === 'self') VG = 0;
    else if (bias === 'divider') VG = VDD * (inp.R2 / (inp.R1 + inp.R2));
    else if (bias === 'feedback') { VG = VD; /* IG~0 => V_G = V_D */ }

    steps.push(`ผลแก้สมการจุดตัด: VGSQ = ${fmt(VGSQ,6)} V`);
    steps.push(`คำนวณ IDQ จากสมการอุปกรณ์: IDQ = ${fmt(IDQ,6)} mA`);
    steps.push(`VS = IDQ*RS = ${fmt(IDQ,6)}*${fmt(RS,3)} = ${fmt(VS,6)} V`);
    steps.push(`VD = VDD - IDQ*RD = ${fmt(VDD,3)} - ${fmt(IDQ,6)}*${fmt(RD,3)} = ${fmt(VD,6)} V`);
    steps.push(`VDS = VD - VS = ${fmt(VD,6)} - ${fmt(VS,6)} = ${fmt(VDS,6)} V`);
    if (bias === 'feedback') steps.push(`ตรวจ Feedback: VG = VD = ${fmt(VG,6)} V (IG≈0), VGS = VG-VS = ${fmt(VGSQ,6)} V`);

    // Validity checks
    const warnings = [];
    if (IDQ < -1e-9) warnings.push('IDQ เป็นค่าลบ (ไม่เป็นจริงทางฟิสิกส์)');
    if (VDS < -1e-6) warnings.push('VDS เป็นค่าลบ (จุดทำงานไม่เป็นจริงในวงจรนี้)');

    // device-specific checks
    if (device === 'jfet') {
      if (VGSQ > 1e-6) warnings.push('VGSQ > 0 สำหรับ JFET N-channel: นอกขอบเขตโมเดล Shockley ที่ใช้ในแลบ (อาจทำให้ gate junction bias ไปทาง forward)');
      if (VGSQ < inp.VP - 1e-6) { status='CUTOFF'; region='CUTOFF'; message='VGSQ < VP: JFET cutoff'; modelNote='ต่ำกว่า pinch-off'; }
    }
    if (device === 'dmos') {
      if (VGSQ < inp.VP - 1e-6) { status='CUTOFF'; region='CUTOFF'; message='VGSQ < VP: d-MOSFET cutoff'; modelNote='ต่ำกว่า pinch-off'; }
      if (VGSQ > 0) modelNote = (modelNote?modelNote+' ':'') + 'd-MOSFET ทำงานในโหมด depletion-enhancement (VGS>0) ได้ภายใต้ Shockley model';
    }
    if (device === 'emos') {
      if (VGSQ <= inp.VT + 1e-9) { status='CUTOFF'; region='CUTOFF'; message='VGSQ <= VT: e-MOSFET cutoff (ไม่ถึง threshold)'; modelNote='ต่ำกว่า/เท่ากับ threshold'; }
    }

    // Saturation/region check
    let satOk = false;
    let satLimit = NaN;
    if (device === 'jfet' || device === 'dmos') {
      satLimit = VGSQ - inp.VP; // VDS >= VGS - VP
      satOk = VDS >= satLimit - 1e-6;
      steps.push(`ตรวจ Saturation (JFET/d-MOSFET): ต้องมี VDS >= VGS - VP => ${fmt(VDS,6)} >= ${fmt(satLimit,6)} ? ${satOk ? 'ผ่าน' : 'ไม่ผ่าน'}`);
      if (!satOk && status !== 'CUTOFF') { status='MODEL_NOT_APPLICABLE'; region='OUTSIDE_SATURATION'; message='Q-point คำนวณได้จากสมการ แต่ไม่ผ่านเงื่อนไข saturation (VDS < VGS - VP) จึงไม่รับรองว่าเป็นจุดทำงาน pinch-off/saturation ที่ถูกต้อง'; }
    } else {
      satLimit = VGSQ - inp.VT; // VDS >= VGS - VT
      satOk = VDS >= satLimit - 1e-6;
      steps.push(`ตรวจ Saturation (e-MOSFET): ต้องมี VDS >= VGS - VT => ${fmt(VDS,6)} >= ${fmt(satLimit,6)} ? ${satOk ? 'ผ่าน' : 'ไม่ผ่าน'}`);
      if (!satOk && status !== 'CUTOFF') { status='MODEL_NOT_APPLICABLE'; region='OUTSIDE_SATURATION'; message='Q-point คำนวณได้จากสมการ แต่ไม่ผ่านเงื่อนไข saturation (VDS < VGS - VT) จึงไม่รับรองว่าเป็นจุดทำงาน active/saturation ที่ถูกต้อง'; }
    }

    if (status === 'CUTOFF') {
      // keep cutoff status
    } else if (warnings.length > 0 && status !== 'MODEL_NOT_APPLICABLE') {
      status = 'WARNING';
      region = satOk ? 'SATURATION (with warnings)' : 'WARNING';
      message = warnings.join(' | ');
    } else if (status !== 'MODEL_NOT_APPLICABLE') {
      status = 'VALID';
      region = 'SATURATION';
      message = 'พบจุดทำงานทางฟิสิกส์และผ่านเงื่อนไข saturation ตามแบบจำลอง ideal';
    } else {
      // append extra warnings
      if (warnings.length) message += ' | ' + warnings.join(' | ');
    }

    // node summary
    if (!modelNote) {
      if (device === 'dmos' && VGSQ > 0) modelNote = 'd-MOSFET ทำงานที่ VGS>0 ได้ (depletion/enhancement)';
      else if (device === 'jfet') modelNote = 'JFET N-channel ใช้ช่วง VP <= VGS <= 0';
      else if (device === 'emos') modelNote = 'e-MOSFET ใช้ square-law เมื่อ VGS > VT';
      else modelNote = 'Shockley model';
    }

    return { ok: status === 'VALID' || status === 'WARNING', validMath: status !== 'INVALID_INPUT' && status !== 'NO_PHYSICAL_ROOT', status, message, region, modelNote, IDQ, VGSQ, VDS, VG, VS, VD, steps, inp, device, bias, satOk, satLimit };
  }

  function okResult(r) { return { ok:true, validMath:true, ...r }; }
  function fail(status, message, extra={}) { return { ok:false, validMath:false, status, message, region:'-', modelNote:'', IDQ:NaN,VGSQ:NaN,VDS:NaN,VG:extra.VG??NaN,VS:NaN,VD:NaN, steps: extra.steps||[], inp: extra.inp||{}, device: extra.device, bias: extra.bias, ...extra }; }


  function solveBiasIntersection(device, inp, VG, RS) {
    // Solve ID_device(VGS) = (VG - VGS)/RS  => f(VGS)=ID_device(VGS) - (VG - VGS)/RS = 0
    const fn = (vgs) => deviceId(device, vgs, inp) - (VG - vgs) / RS;
    let lo, hi;
    if (device === 'jfet') {
      lo = inp.VP; hi = Math.min(0, VG); // JFET physical range
      if (hi < lo) { lo = inp.VP; hi = 0; }
    } else if (device === 'dmos') {
      // dMOS can go above 0; upper bound VGS <= VG (since ID>=0) but also keep reasonable
      lo = inp.VP;
      hi = Math.max(VG, 0.5); // at least up to VG or slightly positive
      hi = Math.max(hi, lo + 0.1);
    } else {
      // eMOS: VGS from VT to VG (or higher bound)
      lo = inp.VT;
      hi = Math.max(VG, inp.VT + 0.1);
      if (hi < lo) hi = lo + 5;
    }
    // try bisection if sign change
    let root = bisect(fn, lo, hi);
    if (root !== null) return root;
    // try to expand hi for dmos/emos a bit
    if (device !== 'jfet') {
      root = scanRoot(fn, lo, Math.max(hi, VG + 20), 1200);
      if (root !== null) return root;
    }
    return scanRoot(fn, lo, hi, 1200);
  }

  function scanBiasIntersection(device, inp, VG, RS) {
    const fn = (vgs) => deviceId(device, vgs, inp) - (VG - vgs) / RS;
    let lo, hi;
    if (device === 'jfet') { lo = Math.min(inp.VP, -10); hi = 0; }
    else if (device === 'dmos') { lo = Math.min(inp.VP, -10); hi = Math.max(VG, 10); }
    else { lo = Math.min(inp.VT - 1, -5); hi = Math.max(VG, inp.VT + 20); }
    return scanRoot(fn, lo, hi, 2000);
  }

  function solveFeedbackIntersection(device, inp, VDD, Rtot) {
    // VGS = VDD - ID(VGS)*Rtot  => f(VGS)=ID_device(VGS) - (VDD - VGS)/Rtot = 0
    const fn = (vgs) => deviceId(device, vgs, inp) - (VDD - vgs) / Rtot;
    let lo, hi;
    if (device === 'emos') {
      lo = inp.VT; hi = VDD;
    } else if (device === 'dmos') {
      lo = inp.VP; hi = VDD;
    } else {
      lo = inp.VP; hi = Math.min(0, VDD);
    }
    if (hi < lo) hi = lo + 1;
    let root = bisect(fn, lo, hi);
    if (root !== null) return root;
    return scanRoot(fn, lo, hi, 2000);
  }

  function scanFeedbackIntersection(device, inp, VDD, Rtot) {
    const fn = (vgs) => deviceId(device, vgs, inp) - (VDD - vgs) / Rtot;
    const lo = (device === 'emos') ? -5 : Math.min(inp.VP, -10);
    const hi = VDD + 1;
    return scanRoot(fn, lo, hi, 2000);
  }


  // ---------- Rendering ----------
  function setText(id, value) { $(id).textContent = value; }
  function setHTML(id, value) { $(id).innerHTML = value; }

  function calculateAndRender() {
    const inp = readInputs();
    state.inputs = { ...state.inputs, ...inp };
    const res = solveQPoint(state.device, state.bias, inp);
    if (res.VDSQ === undefined || !Number.isFinite(res.VDSQ)) res.VDSQ = res.VDS;
    renderResult(res);
    renderEquations(res);
    renderCircuit(res);
    renderTransferGraph(res);
    renderLoadLineGraph(res);
  }

  function renderResult(res) {
    const banner = $('statusBanner');
    banner.className = 'status-banner ' + (res.status === 'VALID' ? 'ok' : (res.status === 'CUTOFF' || res.status === 'MODEL_NOT_APPLICABLE' || res.status === 'NO_PHYSICAL_ROOT' || res.status === 'INVALID_INPUT' || res.status === 'OUT_OF_SCOPE') ? (res.status === 'CUTOFF' ? 'warn' : 'bad') : 'warn');
    const icon = res.status === 'VALID' ? '✅' : (res.status === 'CUTOFF' ? '⚠️' : (res.status === 'WARNING' ? '⚠️' : '❌'));
    banner.textContent = `${icon} ${res.status}: ${res.message}`;

    setText('out_IDQ', isNum(res.IDQ) ? fmt(res.IDQ, 6) : '-');
    setText('out_VGSQ', isNum(res.VGSQ) ? fmt(res.VGSQ, 6) : '-');
    setText('out_VDSQ', isNum(res.VDSQ) ? fmt(res.VDSQ, 6) : '-');
    setText('out_VG', isNum(res.VG) ? fmt(res.VG, 6) : '-');
    setText('out_VS', isNum(res.VS) ? fmt(res.VS, 6) : '-');
    setText('out_VD', isNum(res.VD) ? fmt(res.VD, 6) : '-');

    setText('out_device', DEVICE_LABEL[res.device] || res.device);
    setText('out_bias', BIAS_LABEL[res.bias] || res.bias);
    setText('out_region', res.region || '-');
    setText('out_note', res.modelNote || '-');

    const steps = (res.steps && res.steps.length) ? res.steps.join('\n') : '-';
    $('stepsText').textContent = steps;
  }

  function renderEquations(res) {
    const d = res.device, b = res.bias, inp = res.inp || state.inputs;
    const lines = [];
    if (d === 'jfet' || d === 'dmos') {
      lines.push(`<div class="mathline"><strong>Device (Shockley):</strong> I<sub>D</sub> = I<sub>DSS</sub>(1 - V<sub>GS</sub>/V<sub>P</sub>)<sup>2</sup></div>`);
      lines.push(`<div>แทนพารามิเตอร์: I<sub>DSS</sub> = ${fmt(inp.IDSS,4)} mA, V<sub>P</sub> = ${fmt(inp.VP,4)} V</div>`);
    } else {
      lines.push(`<div class="mathline"><strong>Device (e-MOSFET):</strong> I<sub>D</sub> = K (V<sub>GS</sub> - V<sub>T</sub>)<sup>2</sup>, &nbsp; V<sub>GS</sub> &gt; V<sub>T</sub></div>`);
      lines.push(`<div>แทนพารามิเตอร์: K = ${fmt(inp.K,4)} mA/V², V<sub>T</sub> = ${fmt(inp.VT,4)} V</div>`);
    }

    if (b === 'fixed') {
      lines.push(`<div class="mathline"><strong>Bias (Fixed):</strong> V<sub>GS</sub> = V<sub>G</sub> - I<sub>D</sub>R<sub>S</sub></div>`);
      lines.push(`<div>แทนค่า: V<sub>G</sub> = ${fmt(inp.VG,4)} V, R<sub>S</sub> = ${fmt(inp.RS,4)} kΩ → V<sub>GS</sub> = ${fmt(inp.VG,4)} - I<sub>D</sub>(${fmt(inp.RS,4)})</div>`);
    } else if (b === 'self') {
      lines.push(`<div class="mathline"><strong>Bias (Self-Bias):</strong> V<sub>G</sub>=0, &nbsp; V<sub>GS</sub> = -I<sub>D</sub>R<sub>S</sub></div>`);
      lines.push(`<div>แทนค่า: R<sub>S</sub> = ${fmt(inp.RS,4)} kΩ → V<sub>GS</sub> = -I<sub>D</sub>(${fmt(inp.RS,4)})</div>`);
    } else if (b === 'divider') {
      const VG = inp.VDD * inp.R2 / (inp.R1 + inp.R2);
      lines.push(`<div class="mathline"><strong>Bias (Voltage Divider):</strong> V<sub>G</sub> = V<sub>DD</sub>·R<sub>2</sub>/(R<sub>1</sub>+R<sub>2</sub>), &nbsp; V<sub>GS</sub> = V<sub>G</sub> - I<sub>D</sub>R<sub>S</sub></div>`);
      lines.push(`<div>V<sub>G</sub> = ${fmt(inp.VDD,4)}×${fmt(inp.R2,4)}/(${fmt(inp.R1,4)}+${fmt(inp.R2,4)}) = ${fmt(VG,6)} V</div>`);
      lines.push(`<div>V<sub>GS</sub> = ${fmt(VG,6)} - I<sub>D</sub>(${fmt(inp.RS,4)})</div>`);
    } else if (b === 'feedback') {
      lines.push(`<div class="mathline"><strong>Bias (Drain-Feedback, RS=${fmt(inp.RS,3)} kΩ):</strong> V<sub>GS</sub> = V<sub>D</sub> - V<sub>S</sub> = V<sub>DD</sub> - I<sub>D</sub>(R<sub>D</sub>+R<sub>S</sub>)</div>`);
      lines.push(`<div>แทนค่า: V<sub>GS</sub> = ${fmt(inp.VDD,4)} - I<sub>D</sub>(${fmt(inp.RD,4)} + ${fmt(inp.RS,4)}) = ${fmt(inp.VDD,4)} - I<sub>D</sub>(${fmt(inp.RD+inp.RS,4)})</div>`);
      lines.push(`<div class="muted">เงื่อนไข: I<sub>G</sub>≈0 จึงไม่มีแรงดันตกคร่อม R<sub>G</sub> (V<sub>G</sub> ≈ V<sub>D</sub> เมื่อ RS=0)</div>`);
    }

    lines.push(`<div class="mathline"><strong>Load-line (DC):</strong> V<sub>DS</sub> = V<sub>DD</sub> - I<sub>D</sub>(R<sub>D</sub> + R<sub>S</sub>)</div>`);
    lines.push(`<div>V<sub>DS</sub> = ${fmt(inp.VDD,4)} - I<sub>D</sub>(${fmt(inp.RD,4)} + ${fmt(inp.RS,4)})</div>`);

    $('equationText').innerHTML = lines.join('');
  }


  // ---------- Circuit SVG ----------
  function renderCircuit(res) {
    const d = res.device, b = res.bias, inp = res.inp || state.inputs;
    const W = 620, H = 420;
    const VG = isNum(res.VG) ? res.VG : calcVG(d,b,inp);
    const IDQ = res.IDQ, VGSQ = res.VGSQ, VDSQ = res.VDSQ;
    const fmtV = (v) => isNum(v) ? fmt(v,2)+'V' : '-';
    const fmtI = (v) => isNum(v) ? fmt(v,3)+'mA' : '-';

    // layout anchors
    const xD = 360, yTop = 55, yD = 150, yS = 250, yBot = 360;
    const xG = 240, yG = 200;
    const gndY = yBot;

    // helpers
    const line = (x1,y1,x2,y2,c='#223',w=2,da='') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${da?`stroke-dasharray="${da}"`:''}/>`;
    const txt = (x,y,t,opts={}) => `<text x="${x}" y="${y}" font-size="${opts.s||13}" fill="${opts.f||'#223'}" font-weight="${opts.w||'400'}" text-anchor="${opts.a||'start'}">${t}</text>`;
    const dot = (x,y,r=3.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#223"/>`;

    let s = '';
    s += `<rect width="${W}" height="${H}" fill="#fbfdff"/>`;
    s += txt(18,28, `${esc(CASES[findCaseId(d,b)]?.id || '')} : ${esc(DEVICE_LABEL[d])} — ${esc(BIAS_LABEL[b])}`, {s:15,w:'700',f:'#103658'});

    // VDD rail
    s += line(120,yTop,520,yTop,'#223',2);
    s += txt(300,yTop-10,'VDD = '+fmt(inp.VDD,2)+' V',{s:13,w:'700',a:'middle',f:'#103658'});
    // ground rail
    s += line(120,gndY,520,gndY,'#223',2);
    // ground symbol
    s += line(320,gndY,320,gndY+10); s += line(308,gndY+10,332,gndY+10); s += line(313,gndY+16,327,gndY+16); s += line(317,gndY+22,323,gndY+22);

    // Device symbol at (xD, yG)
    // drain up, source down, gate left
    const gateX = xD-30, gateY = yG;
    // vertical channel
    s += line(xD-10, yD+10, xD-10, yS-10,'#223',2.5);
    // drain lead
    s += line(xD, yD, xD, yD+10); s += line(xD-10, yD+10, xD, yD+10);
    // source lead
    s += line(xD, yS-10, xD, yS); s += line(xD-10, yS-10, xD, yS-10);
    // gate lead
    s += line(gateX-40, gateY, xD-10, gateY);

    // device-specific gate symbol
    if (d === 'jfet') {
      // JFET: arrow on gate pointing inward for N-channel
      s += `<polygon points="${xD-10},${gateY} ${xD-22},${gateY-5} ${xD-22},${gateY+5}" fill="#223"/>`;
      s += txt(xD+10, yG-35, 'JFET', {s:12,w:'700',f:'#0b6a62'});
      s += txt(xD+10, yG-20, '(N-ch)', {s:11,f:'#0b6a62'});
    } else if (d === 'dmos') {
      // d-MOSFET: gate separated, channel solid (depletion)
      s += line(xD-16, yD+10, xD-16, yS-10,'#223',2.5); // gate plate
      s += line(xD-22, yD+12, xD-22, yS-12,'#223',1.5); // channel plate (separated)
      // connect gate plate to gate lead
      s += line(xD-22, gateY, xD-16, gateY);
      // arrow on source/body pointing inward for N
      s += `<polygon points="${xD-10},${yS-10} ${xD-2},${yS-16} ${xD-2},${yS-4}" fill="#223"/>`;
      // body/substrate connection
      s += line(xD-10, yG, xD, yG); s += dot(xD, yG,2.5);
      s += txt(xD+10, yG-35, 'd-MOSFET', {s:12,w:'700',f:'#0b6a62'});
      s += txt(xD+10, yG-20, '(N-ch)', {s:11,f:'#0b6a62'});
    } else {
      // e-MOSFET: broken channel
      s += line(xD-16, yD+10, xD-16, yS-10,'#223',2.5); // gate plate
      // broken channel segments
      s += line(xD-10, yD+10, xD-10, yD+24,'#223',2.5);
      s += line(xD-10, yG-8, xD-10, yG+8,'#223',2.5);
      s += line(xD-10, yS-24, xD-10, yS-10,'#223',2.5);
      s += line(xD-22, yD+12, xD-22, yS-12,'#223',1.5);
      s += line(xD-22, gateY, xD-16, gateY);
      // arrow pointing inward to channel (N)
      s += `<polygon points="${xD-10},${yG} ${xD-2},${yG-6} ${xD-2},${yG+6}" fill="#223"/>`;
      s += line(xD-10, yG, xD, yG); s += dot(xD, yG,2.5);
      s += txt(xD+10, yG-35, 'e-MOSFET', {s:12,w:'700',f:'#0b6a62'});
      s += txt(xD+10, yG-20, '(N-ch)', {s:11,f:'#0b6a62'});
    }

    // terminal labels
    s += txt(xD+6, yD+8, 'D', {s:12,w:'700'});
    s += txt(xD+6, yS+2, 'S', {s:12,w:'700'});
    s += txt(gateX-38, gateY-8, 'G', {s:12,w:'700'});

    // RD (drain to VDD)
    s += line(xD, yTop, xD, yTop+20);
    s += drawResistorV(xD, yTop+20, yTop+80, 'RD', fmt(inp.RD,3)+'kΩ');
    s += line(xD, yTop+80, xD, yD);
    s += dot(xD, yTop);

    // RS (source to ground) if present
    if (inp.RS > 0.0001) {
      s += line(xD, yS, xD, yS+15);
      s += drawResistorV(xD, yS+15, yS+75, 'RS', fmt(inp.RS,3)+'kΩ');
      s += line(xD, yS+75, xD, gndY);
    } else {
      s += line(xD, yS, xD, gndY);
      s += txt(xD+8, yS+35, 'RS=0', {s:11,f:'#666'});
    }
    s += dot(xD, gndY);

    // Gate bias network
    const gateLeft = gateX-40;
    if (b === 'fixed') {
      // show VG source connected to gate, RG to ground optional representation
      s += line(gateLeft, gateY, gateLeft, gateY+40);
      // RG down to ground
      s += drawResistorV(gateLeft, gateY+40, gateY+100, 'RG', fmt(inp.RG,2)+'kΩ');
      s += line(gateLeft, gateY+100, gateLeft, gndY);
      s += line(gateLeft, gndY, xD, gndY);
      // bias source label
      s += line(gateLeft, gateY, gateLeft, gateY-60);
      s += line(gateLeft, gateY-60, gateLeft+30, gateY-60);
      s += txt(gateLeft-55, gateY-55, 'VG='+fmt(inp.VG,3)+'V', {s:12,w:'700',f:'#7a3f1a'});
      s += txt(gateLeft-55, gateY-38, '(fixed bias)', {s:10,f:'#7a3f1a'});
      s += dot(gateLeft, gateY);
    } else if (b === 'self') {
      // gate to RG to ground
      s += line(gateLeft, gateY, gateLeft, gateY+40);
      s += drawResistorV(gateLeft, gateY+40, gateY+100, 'RG', fmt(inp.RG,2)+'kΩ');
      s += line(gateLeft, gateY+100, gateLeft, gndY);
      s += line(gateLeft, gndY, xD, gndY);
      s += dot(gateLeft, gateY);
      s += txt(gateLeft-10, gateY-10, 'VG≈0', {s:11,f:'#666'});
    } else if (b === 'divider') {
      // R1 from VDD to gate node, R2 from gate node to ground
      s += line(gateLeft, gateY, gateLeft, yTop+20);
      s += drawResistorV(gateLeft, yTop+20, yTop+80, 'R1', fmt(inp.R1,2)+'kΩ');
      s += line(gateLeft, yTop+80, gateLeft, yTop);
      s += line(gateLeft, yTop, 120, yTop);
      s += dot(gateLeft, yTop);
      s += line(gateLeft, gateY, gateLeft, gateY+40);
      s += drawResistorV(gateLeft, gateY+40, gateY+100, 'R2', fmt(inp.R2,2)+'kΩ');
      s += line(gateLeft, gateY+100, gateLeft, gndY);
      s += dot(gateLeft, gateY);
      s += txt(gateLeft-52, gateY+6, 'VG='+fmt(isNum(VG)?VG:NaN,3)+'V', {s:11,w:'700',f:'#7a3f1a'});
    } else if (b === 'feedback') {
      // RG from drain node to gate node
      const drainNodeX = xD;
      const drainNodeY = yD - 20;
      // vertical up at gate side then across to drain
      s += line(gateLeft, gateY, gateLeft, yTop+35);
      s += line(gateLeft, yTop+35, drainNodeX, yTop+35);
      s += dot(drainNodeX, yTop+35);
      // RG label in middle
      s += drawResistorH(gateLeft+30, drainNodeX-30, yTop+35, 'RG', fmt(inp.RG,1)+'kΩ');
      // hide the plain line under resistor by drawing resistor (drawResistorH draws box)
      // actually drawResistorH overlays; simpler to just label
      s += dot(gateLeft, gateY);
      s += txt(gateLeft+10, yTop+28, 'I_G≈0 ⇒ V_G≈V_D', {s:10,f:'#7a3f1a'});
    }

    // Node voltage annotations
    s += dot(xD, yD);
    s += dot(xD, yS);
    s += txt(xD+10, yD-8, `VD=${fmtV(res.VD)}`, {s:11,f:'#125e8d',w:'700'});
    s += txt(xD+10, yS+18, `VS=${fmtV(res.VS)}`, {s:11,f:'#125e8d',w:'700'});
    s += txt(gateLeft-10, gateY+22, `VGS=${fmtV(res.VGSQ)}`, {s:11,f:'#7a3f1a',w:'700'});

    // Current arrow
    if (isNum(IDQ) && IDQ > 0.0001) {
      const ax = xD + 55;
      s += line(ax, yD+15, ax, yS-15, '#0b7a72', 1.8);
      s += `<polygon points="${ax},${yS-15} ${ax-4},${yS-25} ${ax+4},${yS-25}" fill="#0b7a72"/>`;
      s += txt(ax+6, (yD+yS)/2, `IDQ=${fmtI(IDQ)}`, {s:11,f:'#0b7a72',w:'700'});
    }

    $('circuitSvg').innerHTML = s;
  }

  function drawResistorV(x, y1, y2, label, val) {
    const mid = (y1+y2)/2, h=40, w=16;
    const top = mid-h/2, bot = mid+h/2;
    let s = '';
    s += `<line x1="${x}" y1="${y1}" x2="${x}" y2="${top}" stroke="#223" stroke-width="2"/>`;
    s += `<rect x="${x-w/2}" y="${top}" width="${w}" height="${h}" fill="#fff" stroke="#223" stroke-width="1.8" rx="2"/>`;
    // zigzag-ish marks
    for (let i=0;i<4;i++){ const yy=top+8+i*7; s += `<line x1="${x-w/2+3}" y1="${yy}" x2="${x+w/2-3}" y2="${yy-3}" stroke="#223" stroke-width="1"/>`; }
    s += `<line x1="${x}" y1="${bot}" x2="${x}" y2="${y2}" stroke="#223" stroke-width="2"/>`;
    s += `<text x="${x+14}" y="${mid-4}" font-size="12" font-weight="700" fill="#223">${esc(label)}</text>`;
    s += `<text x="${x+14}" y="${mid+12}" font-size="11" fill="#555">${esc(val)}</text>`;
    return s;
  }

  function drawResistorH(x1, x2, y, label, val) {
    const mid = (x1+x2)/2, w=40, h=16;
    const left = mid-w/2, right = mid+w/2;
    let s = '';
    s += `<line x1="${x1}" y1="${y}" x2="${left}" y2="${y}" stroke="#223" stroke-width="2"/>`;
    s += `<rect x="${left}" y="${y-h/2}" width="${w}" height="${h}" fill="#fff" stroke="#223" stroke-width="1.8" rx="2"/>`;
    for (let i=0;i<4;i++){ const xx=left+8+i*7; s += `<line x1="${xx}" y1="${y-h/2+3}" x2="${xx-3}" y2="${y+h/2-3}" stroke="#223" stroke-width="1"/>`; }
    s += `<line x1="${right}" y1="${y}" x2="${x2}" y2="${y}" stroke="#223" stroke-width="2"/>`;
    s += `<text x="${mid}" y="${y-14}" font-size="12" font-weight="700" fill="#223" text-anchor="middle">${esc(label)}</text>`;
    s += `<text x="${mid}" y="${y+26}" font-size="11" fill="#555" text-anchor="middle">${esc(val)}</text>`;
    return s;
  }


  // ---------- Graphs ----------
  function makeSvgPlot({width=560,height=420, margin={l:65,r:25,t:35,b:55}, xMin,xMax,yMin,yMax, xLabel,yLabel, title, xTicks=6,yTicks=6}) {
    const iw = width - margin.l - margin.r;
    const ih = height - margin.t - margin.b;
    const xTo = x => margin.l + (x - xMin) / (xMax - xMin) * iw;
    const yTo = y => margin.t + ih - (y - yMin) / (yMax - yMin) * ih;
    let s = `<rect width="${width}" height="${height}" fill="#fbfdff"/>`;
    s += `<text x="${width/2}" y="20" text-anchor="middle" font-size="13" font-weight="700" fill="#103658">${esc(title)}</text>`;
    // grid/ticks
    const xt = niceTicks(xMin,xMax,xTicks);
    const yt = niceTicks(yMin,yMax,yTicks);
    s += `<g stroke="#e3ecef" stroke-width="1">`;
    xt.forEach(v=>{ const x=xTo(v); s+=`<line x1="${x}" y1="${margin.t}" x2="${x}" y2="${margin.t+ih}"/>`; });
    yt.forEach(v=>{ const y=yTo(v); s+=`<line x1="${margin.l}" y1="${y}" x2="${margin.l+iw}" y2="${y}"/>`; });
    s += `</g>`;
    // axes
    s += `<g stroke="#7b93a3" stroke-width="1.5">`;
    s += `<line x1="${margin.l}" y1="${margin.t}" x2="${margin.l}" y2="${margin.t+ih}"/>`;
    s += `<line x1="${margin.l}" y1="${margin.t+ih}" x2="${margin.l+iw}" y2="${margin.t+ih}"/>`;
    s += `</g>`;
    // tick labels
    s += `<g fill="#556f80" font-size="11">`;
    xt.forEach(v=>{ const x=xTo(v); s+=`<line x1="${x}" y1="${margin.t+ih}" x2="${x}" y2="${margin.t+ih+5}" stroke="#7b93a3"/>`; s+=`<text x="${x}" y="${margin.t+ih+18}" text-anchor="middle">${formatTick(v)}</text>`; });
    yt.forEach(v=>{ const y=yTo(v); s+=`<line x1="${margin.l-5}" y1="${y}" x2="${margin.l}" y2="${y}" stroke="#7b93a3"/>`; s+=`<text x="${margin.l-8}" y="${y+4}" text-anchor="end">${formatTick(v)}</text>`; });
    s += `</g>`;
    // axis labels
    s += `<text x="${margin.l+iw/2}" y="${height-8}" text-anchor="middle" font-size="12" fill="#29485f" font-weight="700">${xLabel}</text>`;
    s += `<text transform="translate(16,${margin.t+ih/2}) rotate(-90)" text-anchor="middle" font-size="12" fill="#29485f" font-weight="700">${yLabel}</text>`;
    return {s, xTo, yTo, margin, iw, ih, width, height, xMin,xMax,yMin,yMax};
  }

  function niceTicks(min, max, count) {
    if (!isFinite(min) || !isFinite(max) || max === min) { max = min + 1; }
    if (max < min) { const t=min; min=max; max=t; }
    const span = max - min;
    const step = niceStep(span / Math.max(count,2));
    const start = Math.ceil(min/step)*step;
    const ticks = [];
    for (let v = start; v <= max + step*0.5; v += step) {
      const vv = Math.round(v/step)*step;
      if (vv >= min - step*0.001 && vv <= max + step*0.001) ticks.push(+vv.toFixed(10));
    }
    if (ticks.length < 2) { ticks.push(min); ticks.push(max); }
    return ticks;
  }
  function niceStep(raw) {
    if (raw <= 0 || !isFinite(raw)) return 1;
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / pow;
    let nf = 1;
    if (f <= 1) nf = 1; else if (f <= 2) nf = 2; else if (f <= 2.5) nf = 2.5; else if (f <= 5) nf = 5; else nf = 10;
    return nf * pow;
  }
  function formatTick(v) {
    if (Math.abs(v) >= 1000 || (Math.abs(v) < 0.01 && v !== 0)) return v.toExponential(1);
    const s = (Math.round(v*1000000)/1000000).toString();
    return s;
  }
  function clipLine(x1,y1,x2,y2,plot) {
    // simple clip to plot area
    const {margin, iw, ih} = plot;
    const x0=margin.l, y0=margin.t, x1b=margin.l+iw, y1b=margin.t+ih;
    // Liang-Barsky
    let dx=x2-x1, dy=y2-y1, p=[-dx,dx,-dy,dy], q=[x1-x0, x1b-x1, y1-y0, y1b-y1];
    let u0=0,u1=1;
    for(let i=0;i<4;i++){ if(p[i]===0){ if(q[i]<0) return null; } else { let t=q[i]/p[i]; if(p[i]<0){ if(t>u1) return null; if(t>u0) u0=t; } else { if(t<u0) return null; if(t<u1) u1=t; } } }
    return {x1:x1+u0*dx,y1:y1+u0*dy,x2:x1+u1*dx,y2:y1+u1*dy};
  }
  function pathFromPoints(pts, plot) {
    if (!pts.length) return '';
    let d = '';
    pts.forEach((p,i)=>{ d += (i===0?'M':'L') + plot.xTo(p.x).toFixed(2) + ',' + plot.yTo(p.y).toFixed(2); });
    return d;
  }
  function safeNum(v, fallback=0){ return isNum(v)?v:fallback; }


  function renderTransferGraph(res) {
    const d = res.device, b = res.bias, inp = res.inp || state.inputs;
    const {IDQ,VGSQ} = res;
    // Determine ranges
    let xMin, xMax, yMax;
    if (d === 'jfet' || d === 'dmos') {
      const vp = inp.VP;
      xMin = Math.min(vp - 1, -5);
      if (d === 'dmos') {
        // d-MOSFET ทำงานได้ทั้ง VGS ลบ/ศูนย์/บวก
        xMax = Math.max(1, (isNum(VGSQ) ? VGSQ : 0) + 2);
        if (b === 'fixed' && isNum(inp.VG)) xMax = Math.max(xMax, inp.VG + 1);
        const idAtXmax = deviceId(d, xMax, inp);
        const idAt0 = deviceId(d, 0, inp);
        yMax = Math.max(idAtXmax * 1.1, idAt0 * 1.25, (isNum(IDQ) ? IDQ : 0) * 1.5, 5);
      } else {
        // JFET N-channel: Shockley model ใช้ได้ถึง VGS = 0 (ไม่วาดต่อทางบวก)
        xMax = 0.5;
        yMax = Math.max(inp.IDSS * 1.25, (isNum(IDQ) ? IDQ : 0) * 1.5, 5);
      }
      if (b === 'fixed' && isNum(inp.VG)) xMin = Math.min(xMin, inp.VG - 1);
    } else {
      const vt = inp.VT;
      xMin = Math.min(0, vt - 2);
      xMax = Math.max(vt + 2.5, (isNum(VGSQ) ? VGSQ : vt) + 2, 5);
      const idAtXmax = deviceId(d, xMax, inp);
      yMax = Math.max(idAtXmax * 1.1, (isNum(IDQ) ? IDQ : 0) * 1.5, 5);
    }
    if (!isFinite(yMax) || yMax <= 0) yMax = 10;
    const yMin = 0;

    const plot = makeSvgPlot({
      width:560,height:420, xMin,xMax,yMin,yMax,
      xLabel:'VGS (V)', yLabel:'ID (mA)',
      title:`Transfer Characteristic + Bias (${CASES[findCaseId(d,b)]?.id||''})`,
      xTicks:7,yTicks:6
    });
    let s = plot.s;

    // Device curve
    const pts = [];
    const n = 400;
    for (let i=0;i<=n;i++) {
      let x = xMin + (xMax-xMin)*i/n;
      if (d === 'jfet' && x > 0) {
        // JFET: หยุดเส้นอุปกรณ์ที่ VGS = 0 (นอกช่วงแบบจำลอง)
        pts.push({ x: 0, y: deviceId(d, 0, inp) });
        break;
      }
      let y = deviceId(d, x, inp);
      if (!isFinite(y)) y = 0;
      if (y < -0.5) y = -0.5;
      pts.push({x, y});
    }
    s += `<path d="${pathFromPoints(pts, plot)}" fill="none" stroke="#0a7c86" stroke-width="3"/>`;
    s += `<text x="${plot.margin.l+10}" y="${plot.margin.t+18}" font-size="12" fill="#0a7c86" font-weight="700">Device transfer curve</text>`;

    // Bias line
    if (b === 'fixed') {
      const xg = inp.VG;
      const x1 = plot.xTo(xg), y1 = plot.yTo(yMin), y2 = plot.yTo(yMax);
      if (xg >= xMin && xg <= xMax) {
        s += `<line x1="${x1}" y1="${y1}" x2="${x1}" y2="${y2}" stroke="#c96a2b" stroke-width="2.5"/>`;
        s += `<text x="${x1+6}" y="${plot.margin.t+34}" font-size="12" fill="#c96a2b" font-weight="700">Bias: VGS=${formatTick(xg)}V</text>`;
      }
    } else {
      let VG_line, RS_line, label;
      if (b === 'self') { VG_line = 0; RS_line = inp.RS; label = `Bias: VGS = -ID*RS (RS=${formatTick(inp.RS)}kΩ)`; }
      else if (b === 'divider') { VG_line = inp.VDD*inp.R2/(inp.R1+inp.R2); RS_line = inp.RS; label = `Bias: VGS = VG - ID*RS`; }
      else { VG_line = inp.VDD; RS_line = inp.RD + inp.RS; label = `Feedback: VGS = VDD - ID*(RD+RS)`; }
      if (RS_line > 0) {
        // line: ID = (VG_line - VGS) / RS_line
        const p1 = {x: xMin, y: (VG_line - xMin)/RS_line};
        const p2 = {x: xMax, y: (VG_line - xMax)/RS_line};
        const c1 = {x:plot.xTo(p1.x), y:plot.yTo(p1.y)};
        const c2 = {x:plot.xTo(p2.x), y:plot.yTo(p2.y)};
        const clipped = clipLine(c1.x,c1.y,c2.x,c2.y,plot);
        if (clipped) {
          s += `<line x1="${clipped.x1}" y1="${clipped.y1}" x2="${clipped.x2}" y2="${clipped.y2}" stroke="#c96a2b" stroke-width="2.5"/>`;
          s += `<text x="${plot.margin.l+10}" y="${plot.margin.t+34}" font-size="12" fill="#c96a2b" font-weight="700">${esc(label)}</text>`;
        }
      } else {
        // RS=0 behaves like fixed at VG
        const xg = VG_line;
        const x1 = plot.xTo(xg);
        s += `<line x1="${x1}" y1="${plot.yTo(yMin)}" x2="${x1}" y2="${plot.yTo(yMax)}" stroke="#c96a2b" stroke-width="2.5"/>`;
      }
    }

    // Q point
    if (isNum(VGSQ) && isNum(IDQ) && VGSQ >= xMin-1 && VGSQ <= xMax+1 && IDQ >= yMin-1 && IDQ <= yMax+1) {
      const qx = plot.xTo(VGSQ), qy = plot.yTo(IDQ);
      // guide lines
      s += `<line x1="${qx}" y1="${qy}" x2="${qx}" y2="${plot.yTo(yMin)}" stroke="#6f8593" stroke-dasharray="5 4"/>`;
      s += `<line x1="${plot.xTo(xMin)}" y1="${qy}" x2="${qx}" y2="${qy}" stroke="#6f8593" stroke-dasharray="5 4"/>`;
      s += `<circle cx="${qx}" cy="${qy}" r="5.5" fill="#103658" stroke="#fff" stroke-width="2"/>`;
      const label = `Q (${formatTick(VGSQ)} V, ${formatTick(IDQ)} mA)`;
      let lx = qx + 8, ly = qy - 10;
      if (lx > plot.margin.l + plot.iw - 150) lx = qx - 160;
      if (ly < plot.margin.t + 14) ly = qy + 18;
      s += `<text x="${lx}" y="${ly}" font-size="12" font-weight="700" fill="#103658">${esc(label)}</text>`;
    } else {
      s += `<text x="${plot.margin.l+10}" y="${plot.margin.t+54}" font-size="12" fill="#a12f2f">ไม่มีจุด Q ที่ใช้งานได้ในช่วงกราฟ</text>`;
    }

    // reference markers (VP / VT / 0)
    if (d === 'jfet' || d === 'dmos') {
      const vp = inp.VP;
      if (vp >= xMin && vp <= xMax) {
        s += `<line x1="${plot.xTo(vp)}" y1="${plot.yTo(0)}" x2="${plot.xTo(vp)}" y2="${plot.yTo(yMax)}" stroke="#999" stroke-dasharray="3 4"/>`;
        s += `<text x="${plot.xTo(vp)+3}" y="${plot.yTo(0)-6}" font-size="10" fill="#666">VP=${formatTick(vp)}</text>`;
      }
    } else {
      const vt = inp.VT;
      if (vt >= xMin && vt <= xMax) {
        s += `<line x1="${plot.xTo(vt)}" y1="${plot.yTo(0)}" x2="${plot.xTo(vt)}" y2="${plot.yTo(yMax)}" stroke="#999" stroke-dasharray="3 4"/>`;
        s += `<text x="${plot.xTo(vt)+3}" y="${plot.yTo(0)-6}" font-size="10" fill="#666">VT=${formatTick(vt)}</text>`;
      }
    }

    $('transferSvg').innerHTML = s;
    $('transferCaption').innerHTML = `แกน: V<sub>GS</sub> (V) แนวนอน, I<sub>D</sub> (mA) แนวตั้ง · เส้นเขียว = Transfer curve, เส้นส้ม = Bias relation, จุดน้ำเงิน = Q-point`;
  }


  function renderLoadLineGraph(res) {
    const d = res.device, b = res.bias, inp = res.inp || state.inputs;
    const {IDQ,VDSQ,VGSQ} = res;
    const VDD = inp.VDD;
    const Rtot = (inp.RD || 0) + (inp.RS || 0);

    let xMax = Math.max(VDD * 1.15, (isNum(VDSQ)?VDSQ:0)*1.3, 5);
    let yMax;
    if (Rtot > 0) {
      yMax = Math.max(VDD / Rtot * 1.2, (isNum(IDQ)?IDQ:0)*1.4, 2);
    } else {
      yMax = Math.max((isNum(IDQ)?IDQ:0)*1.6, deviceId(d, (isNum(VGSQ)?VGSQ:0), inp)*1.4, 5);
    }
    if (!isFinite(yMax) || yMax <= 0) yMax = 10;
    const xMin = 0, yMin = 0;

    const plot = makeSvgPlot({
      width:560,height:420, xMin,xMax,yMin,yMax,
      xLabel:'VDS (V)', yLabel:'ID (mA)',
      title:`DC Drain Load Line + Q (${CASES[findCaseId(d,b)]?.id||''})`,
      xTicks:7,yTicks:6
    });
    let s = plot.s;

    // Load line
    if (Rtot > 0) {
      const id0 = VDD / Rtot; // at VDS=0
      const p1 = {x:0, y:id0};
      const p2 = {x:VDD, y:0};
      const c1 = {x:plot.xTo(p1.x), y:plot.yTo(p1.y)};
      const c2 = {x:plot.xTo(p2.x), y:plot.yTo(p2.y)};
      const clipped = clipLine(c1.x,c1.y,c2.x,c2.y,plot);
      if (clipped) {
        s += `<line x1="${clipped.x1}" y1="${clipped.y1}" x2="${clipped.x2}" y2="${clipped.y2}" stroke="#3f67a6" stroke-width="3"/>`;
      }
      s += `<text x="${plot.margin.l+10}" y="${plot.margin.t+18}" font-size="12" fill="#3f67a6" font-weight="700">DC Load Line: VDS = VDD - ID(RD+RS)</text>`;
      // intercept labels
      s += `<circle cx="${plot.xTo(VDD)}" cy="${plot.yTo(0)}" r="3.5" fill="#3f67a6"/>`;
      s += `<text x="${plot.xTo(VDD)-5}" y="${plot.yTo(0)-8}" text-anchor="end" font-size="10" fill="#3f67a6">VDD=${formatTick(VDD)}V</text>`;
      s += `<circle cx="${plot.xTo(0)}" cy="${plot.yTo(id0)}" r="3.5" fill="#3f67a6"/>`;
      s += `<text x="${plot.xTo(0)+6}" y="${plot.yTo(id0)-6}" font-size="10" fill="#3f67a6">ID=${formatTick(id0)}mA</text>`;
    } else {
      // RD+RS == 0 => VDS = VDD vertical line
      s += `<line x1="${plot.xTo(VDD)}" y1="${plot.yTo(yMin)}" x2="${plot.xTo(VDD)}" y2="${plot.yTo(yMax)}" stroke="#3f67a6" stroke-width="3"/>`;
      s += `<text x="${plot.margin.l+10}" y="${plot.margin.t+18}" font-size="12" fill="#3f67a6" font-weight="700">RD+RS=0 ⇒ VDS = VDD</text>`;
    }

    // Saturation boundary (helpful)
    if (isNum(VGSQ)) {
      let vdsSat = NaN;
      let label = '';
      if (d === 'jfet' || d === 'dmos') { vdsSat = VGSQ - inp.VP; label = `VDS(sat)=VGS-VP=${formatTick(vdsSat)}V`; }
      else { vdsSat = VGSQ - inp.VT; label = `VDS(sat)=VGS-VT=${formatTick(vdsSat)}V`; }
      if (isNum(vdsSat) && vdsSat >= xMin && vdsSat <= xMax) {
        s += `<line x1="${plot.xTo(vdsSat)}" y1="${plot.yTo(yMin)}" x2="${plot.xTo(vdsSat)}" y2="${plot.yTo(yMax)}" stroke="#8a6a9a" stroke-dasharray="6 4" stroke-width="1.5"/>`;
        s += `<text x="${plot.xTo(vdsSat)+4}" y="${plot.margin.t+plot.ih-8}" font-size="10" fill="#7a5a8a">${esc(label)}</text>`;
      }
    }

    // Q point
    if (isNum(VDSQ) && isNum(IDQ)) {
      const qx = plot.xTo(VDSQ), qy = plot.yTo(IDQ);
      s += `<line x1="${qx}" y1="${qy}" x2="${qx}" y2="${plot.yTo(yMin)}" stroke="#6f8593" stroke-dasharray="5 4"/>`;
      s += `<line x1="${plot.xTo(xMin)}" y1="${qy}" x2="${qx}" y2="${qy}" stroke="#6f8593" stroke-dasharray="5 4"/>`;
      s += `<circle cx="${qx}" cy="${qy}" r="5.5" fill="#103658" stroke="#fff" stroke-width="2"/>`;
      const qLabel = `Q (${formatTick(VDSQ)} V, ${formatTick(IDQ)} mA)`;
      let lx = qx + 8, ly = qy - 10;
      if (lx > plot.margin.l + plot.iw - 160) lx = qx - 165;
      if (ly < plot.margin.t + 14) ly = qy + 18;
      s += `<text x="${lx}" y="${ly}" font-size="12" font-weight="700" fill="#103658">${esc(qLabel)}</text>`;
    } else {
      s += `<text x="${plot.margin.l+10}" y="${plot.margin.t+36}" font-size="12" fill="#a12f2f">ไม่มีจุด Q ที่ใช้งานได้</text>`;
    }

    $('loadlineSvg').innerHTML = s;
    $('loadlineCaption').innerHTML = `แกน: V<sub>DS</sub> (V) แนวนอน, I<sub>D</sub> (mA) แนวตั้ง · เส้นน้ำเงิน = DC Load Line, เส้นม่วงประ = ขอบเขต saturation, จุดน้ำเงิน = Q-point`;
  }

  // ---------- Boot ----------
  document.addEventListener('DOMContentLoaded', init);
})();
