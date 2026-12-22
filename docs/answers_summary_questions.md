# Lab 06 — คำตอบคำถามสรุปการเรียนรู้ (5 ข้อ)

## ข้อ 1. จุดตัด Transfer Characteristic กับ Bias Line ให้ผลทางวิศวกรรมอะไร?

**คำตอบโดยสรุป:** จุดตัดคือ Q-point (VGSQ, IDQ) เพียงจุดเดียวที่ทำให้สมการอุปกรณ์ (Transfer Curve) และกฎของวงจรไบอัส (Bias Line) เป็นจริงพร้อมกัน เป็นจุดที่กระแส ID และแรงดัน VGS ที่วงจรจะเข้าสู่สภาวะ DC

- **กำหนดจุดทำงาน DC:** แทน VGSQ ลงในสมการไบอัส/โหลดไลน์ได้ VS = IDQ·RS, VD = VDD − IDQ·RD และ VDSQ = VDD − IDQ(RD+RS) ซึ่งเป็นค่าที่ใช้ตัดสินโหมดทำงานและช่วงสัญญาณที่เอาต์พุตแกว่งได้
- **บอกโหมดทำงาน:** เมื่อทราบ VGSQ, VDSQ แล้วเทียบกับ VP หรือ VT และ VDS(sat) = VGS − VP (JFET/d-MOSFET) หรือ VGS − VT (e-MOSFET) จะรู้ว่าอุปกรณ์อยู่ใน saturation (ขยายสัญญาณ/แหล่งกระแส) หรือ triode/ohmic หรือ cutoff
- **บอกความไว (sensitivity) และเสถียรภาพ:** ถ้าเส้น Bias Line ชันกว่าเส้น Transfer Curve มาก (RS ใหญ่) การเปลี่ยน IDSS/VP/K/VT จะเลื่อน Q ไปตามเส้นอุปกรณ์ในแนวเกือบตั้งฉาก ทำให้ IDQ เปลี่ยนน้อย = เสถียรกว่า Fixed Bias
- **บอก headroom ของสัญญาณ:** พิจารณาตำแหน่ง Q บนกราฟทั้งสองใบพร้อมกัน — Q ใกล้ cutoff (ID ≈ 0) หรือใกล้ triode (VDS ≈ VDS(sat)) ทำให้สัญญาณเอาต์พุตคลิปได้ง่าย ต้องเลื่อน Q ไปอยู่กลางช่วง
- **คัดรากที่ไม่ใช่จุดตัดจริง:** สมการกำลังสองให้สองราก แต่มีเพียงรากเดียวที่ตกบนเส้นไบอัสในช่วง VGS ที่อุปกรณ์ใช้ได้ (เช่น EE03: ID = 4.127017 mA หรือ 11.872983 mA — รากหลังให้ VGS = −8.873 V ต่ำกว่า VP จึงไม่ใช่จุดตัดทางกายภาพ)

> หลักฐานจากระบบ: EE02 (Self-Bias) เส้น VGS = −ID ตัด Shockley ID = 8(1 − VGS/(−4))² ที่ VGSQ = −2 V, IDQ = 2 mA และได้ VDSQ = 9 V; EE09 (Drain-Feedback) เส้น VGS = 12 − 2·ID ตัด ID = (VGS − 2)² ที่ VGSQ = 4 V, IDQ = 4 mA, VDSQ = 4 V (ดูภาพกราฟหัวข้อที่ 4)

## ข้อ 2. เหตุใด e-MOSFET ต้องพิจารณา VT และวงจร Gate Bias ต่างจาก JFET?

**คำตอบโดยสรุป:** เพราะ e-MOSFET เป็นอุปกรณ์ enhancement-mode (normally-off) ที่ไม่มีช่องนำไฟฟ้าระหว่าง Drain–Source จนกว่า VGS จะเกินแรงดันขีดเริ่ม VT ดังนั้น VT จึงเป็นตัวตัดสินว่ามีกระแสหรือไม่ และ Gate Bias ต้องเป็นบวกพอที่จะทำให้ VGS > VT ซึ่งต่างจาก JFET ที่นำกระแสอยู่แล้วที่ VGS = 0 และต้องมี VGS ≤ 0

- **โครงสร้างและสมการต่างกัน:** JFET และ d-MOSFET มีช่องนำไฟฟ้าอยู่แล้ว (depletion) ใช้ ID = IDSS(1 − VGS/VP)² ได้ตั้งแต่ VGS = 0 ลงไปถึง VP (JFET ต้อง VGS ≤ 0 เพื่อไม่ให้ gate junction forward bias) ส่วน e-MOSFET ใช้ ID = K(VGS − VT)² เมื่อ VGS > VT เท่านั้น ถ้า VGS ≤ VT แล้ว ID = 0 ทันที
- **VT และ K เป็นพารามิเตอร์สำคัญ:** VT กำหนดว่าเมื่อไรอุปกรณ์เริ่มนำกระแส ส่วน K (หรือ kn) กำหนดความชันของพาราโบลา ID–VGS — ต้องกรอกทั้งคู่ให้ตรง datasheet และ Q-point ไวต่อ VT มาก (เช่น EE07: VT = 2 V → ID = 4 mA; เปลี่ยน VT = 3 V → ID = 1 mA ที่ VGS เท่าเดิม; เปลี่ยน VT = 2.5 V → ID = 2.25 mA)
- **Gate Bias ต้องเป็นบวก:** e-MOSFET มี Gate หุ้มด้วย SiO₂ (insulated gate, IG ≈ 0) จึงไบอัสให้ Gate สูงกว่า Source ได้โดยไม่มีกระแสเกตและไม่เกิด forward bias เหมือน JFET — แต่ต้องได้ VGS > VT จริง ๆ ดังนั้น Self-Bias แบบ VGS = −ID·RS ใช้ไม่ได้ (จะได้ VGS < 0 < VT ⇒ cutoff ตลอด) จึงต้องใช้ Fixed Bias (VG > VT), Voltage-Divider Bias (VG − ID·RS > VT) หรือ Drain-Feedback Bias (VGS = VD > VT)
- **ต้องตรวจ overdrive และ saturation เพิ่ม:** นอกจาก VGS > VT แล้ว ต้องมี VDS ≥ VGS − VT = VOV (overdrive voltage) เพื่อให้อยู่ใน saturation — ถ้า VDS ต่ำกว่านี้จะเข้าโหมด triode/ohmic ซึ่งแบบจำลอง квадраติกไม่ใช้
- **เปรียบเทียบกับ d-MOSFET:** d-MOSFET มีช่องนำไฟฟ้าจึงรับ VGS ได้ทั้งลบและบวก (ใช้ Shockley ได้ทั้งช่วง VP..0 และ VGS > 0) เช่น EE04 VGS = +1 V → ID = 8(1.25)² = 12.5 mA และยังผ่าน saturation เพราะ VDS = 8.75 V ≥ VGS − VP = 5 V

> หลักฐานจากระบบ: EE07 (e-MOSFET Fixed) VG = 4 V, VT = 2 V → VOV = 2 V, IDQ = 4 mA, VDSQ = 7 V; เมื่อลด VG = 2 V (= VT) ระบบรายงาน ⚠️ CUTOFF: IDQ = 0 mA, VDSQ = VDD = 15 V; EE08 (Divider) VG = 5 V, ID = 2 mA ⇒ VGS = 4 V > VT; EE09 (Drain-Feedback) VGS = VD = 4 V → IDQ = 4 mA, VDSQ = 4 V ≥ 2 V (ดูภาพ warning CUTOFF)

## ข้อ 3. การเปลี่ยน RS ส่งผลต่อเส้น Bias และ Q อย่างไร?

**คำตอบโดยสรุป:** RS ปรากฏอยู่ในสมการไบอัส VGS = VG − ID·RS ทำให้เส้น Bias เป็นเส้นตรงความชัน −1/RS (ผ่านจุด (VG, 0) และ (0, VG/RS)) — เมื่อ RS เพิ่ม ความชันลดลง (เส้นแบนลง) จุดตัดเลื่อนไปทาง VGS ลบมากขึ้นและ IDQ ลดลง ส่งผลให้ VDSQ เพิ่มขึ้น และทำให้ Q เสถียรต่อการเปลี่ยนพารามิเตอร์อุปกรณ์มากขึ้น

- **สมการของเส้น Bias:** Self-Bias: VG = 0 ⇒ VGS = −ID·RS (ผ่านจุดกำเนิด) · Voltage-Divider: VGS = VG − ID·RS (จุดตัดแกน VGS ที่ VG และแกน ID ที่ VG/RS) · Fixed/Feedback: ไม่มี RS ในเส้น Bias (RS = 0)
- **RS เพิ่ม ⇒ Q ขยับอย่างไร:** ความชัน −1/RS ลดลง (เส้นแบนลง) ⇒ จุดตัดกับพาราโบลา Shockley เลื่อนไปทางซ้าย (VGS ลบมากขึ้น) และ IDQ ลดลง กระแสลดลงเร็วกว่าเมื่อ RS น้อย — ส่วน VDSQ = VDD − IDQ(RD + RS) มีแนวโน้มเพิ่มขึ้นเพราะ ID ลดลง
- **RS ลด ⇒ Q ขยับอย่างไร:** เส้น Bias ชันขึ้น (เข้าใกล้ VGS = VG คงที่) ⇒ IDQ เพิ่มขึ้น, VGSQ เข้าใกล้ VG, VDSQ ลดลง และ Q ไวต่อการเปลี่ยน IDSS/VP มากขึ้น (ใกล้เคียง Fixed Bias)
- **ผลต่อ e-MOSFET:** RS เพิ่มทำให้ VGS = VG − ID·RS ลดลงเร็วกว่ากรณี JFET เพราะ ID เปลี่ยนตามกำลังสอง ⇒ IDQ ลดลงมาก และอาจลดจน VGS ≤ VT กลายเป็น CUTOFF — ต้องเลือก RS ให้ VGS ยังสูงกว่า VT
- **ผลต่อเสถียรภาพและ headroom:** RS ที่เหมาะสมทำหน้าที่ negative feedback: ID↑ → VGS↓ → ID↓ ทำให้ Q ไม่อ่อนไหวต่อ IDSS, VP, K, VT และอุณหภูมิ; แต่ RS มากเกินไปจะทำให้ ID น้อย, VDS สูง, headroom ด้านล่าง (VDS ลงได้ถึง VDS(sat)) เปลี่ยน และแรงดันตกคร่อม RS กินไฟเลี้ยง

> หลักฐานจากระบบ (ดูหัวข้อที่ 5): EE02 เปลี่ยน RS 0.5 → 1 → 2 kΩ: IDQ = 3.055728 → 2.000000 → 1.219224 mA; VGSQ = −1.527864 → −2.000000 → −2.438447 V; VDSQ = 7.360680 → 9.000000 → 10.123106 V · EE03 เปลี่ยน RS 0.5 → 1 → 2 kΩ: IDQ = 6.6863 → 4.127017 → 2.4037 mA; VGSQ = −0.3431 → −1.127017 → −1.8074 V; VDSQ = 4.9706 → 6.745967 → 7.7889 V

## ข้อ 4. Feedback Bias และ Self-Bias ต่างกันอย่างไรในการกำหนด VGS?

**คำตอบโดยสรุป:** Self-Bias กำหนด VGS จากแรงดันตกคร่อม RS ที่ Source โดยที่ VG = 0 (Gate ลงกราวด์ผ่าน RG) จึงได้ VGS = −ID·RS เป็นค่าลบเสมอ ส่วน Drain-Feedback Bias กำหนด VGS จากแรงดันที่ Drain ที่ป้อนกลับมาทาง RG (IG ≈ 0 ⇒ VG = VD) จึงได้ VGS = VD − VS = VDD − ID(RD+RS) ซึ่งเป็นค่าบวกและใช้กับ e-MOSFET ได้

- **จุดอ้างอิงของ Gate ต่างกัน:** Self-Bias: Gate ต่อลงกราวด์ผ่าน RG ⇒ VG = 0 V (IG ≈ 0 ไม่มีแรงดันตกคร่อม RG) · Drain-Feedback: Gate ต่อกับ Drain ผ่าน RG ⇒ VG = VD (IG ≈ 0 เช่นกัน แต่คราวนี้ Gate ถูกอ้างถึง Drain ไม่ใช่กราวด์)
- **สมการ VGS:** Self-Bias: VGS = VG − VS = 0 − ID·RS = −ID·RS → เส้น Bias ผ่านจุดกำเนิด (0, 0) ความชัน −1/RS · Drain-Feedback (RS = 0): VGS = VD = VDD − ID·RD → เส้น Bias ตัดแกน VGS ที่ VDD และแกน ID ที่ VDD/RD (เป็นสมการเดียวกับ DC Load Line แต่วาดบนแกน VGS–ID)
- **ชนิดอุปกรณ์ที่ใช้ได้:** Self-Bias ให้ VGS < 0 จึงใช้กับ JFET และ d-MOSFET (โหมด depletion) เท่านั้น ใช้กับ e-MOSFET ไม่ได้เพราะ VGS ≤ 0 < VT ⇒ cutoff · Drain-Feedback ให้ VGS = VD > 0 จึง 적합กับ e-MOSFET (ต้อง VD > VT) และใช้กับ JFET ไม่ได้ถ้า VGS เป็นบวก (gate junction forward bias)
- **กลไกการป้อนกลับ:** ทั้งสองเป็น negative feedback แต่คนละทาง: Self-Bias ป้อนกลับจาก Source (ID↑ → VS↑ → VGS↓ → ID↓) · Feedback ป้อนกลับจาก Drain (ID↑ → VD↓ → VGS↓ → ID↓) — ผลของ Feedback ขึ้นกับ RD โดยตรง (RD มากขึ้น ⇒ Q ไวต่อการเปลี่ยน K/VT มากขึ้น) ส่วน Self ขึ้นกับ RS
- **จำนวนคำตอบของสมการ:** Self-Bias ได้สมการ ID = IDSS(1 − ID·RS/|VP|)² ( quadratic ใน ID) · Drain-Feedback ได้ ID = K(VDD − ID·RD − VT)² (quadratic ใน ID เช่นกัน) — ต้องเลือกรากที่สอดคล้อง VGS = VD และผ่าน saturation เหมือนกันทั้งคู่

> หลักฐานจากระบบ (ดูหัวข้อที่ 3 และ 4): EE02 (Self-Bias, RS = 1 kΩ) VGSQ = −ID·RS = −2.000000 V, IDQ = 2.000000 mA, VDSQ = 9 V · EE09 (Drain-Feedback, VDD = 12 V, RD = 2 kΩ, RG = 10000 kΩ) VGSQ = VD = 4.000000 V, IDQ = 4.000000 mA, VDSQ = 4 V; เมื่อลด RD = 1 kΩ ⇒ IDQ = 7.2984 mA, VGSQ = VDSQ = 4.7016 V (การเปลี่ยน RD เลื่อน Q โดยตรง)

## ข้อ 5. เพราะเหตุใดผล Q จากสมการเดียวอาจไม่ใช่ Q ที่ใช้งานได้จริง?

**คำตอบโดยสรุป:** เพราะสมการอุปกรณ์ (Shockley / square-law) เป็นแบบจำลอง DC แบบ ideal ที่ให้คำตอบทางคณิตศาสตร์ แต่ยังไม่ผ่านการตรวจสอบทางฟิสิกส์ของอุปกรณ์ ได้แก่ รากที่เลือกถูกต้อง ช่วง VGS ของอุปกรณ์แต่ละชนิด เงื่อนไข saturation, สภาวะ cutoff, ขอบเขตความถูกต้องของแบบจำลอง และความคลาดเคลื่อนของค่าจริงจาก datasheet

- **สมการกำลังสองให้สองราก:** ต้องเลือกรากที่ตกบนเส้น Bias และอยู่ในช่วง VGS ที่อุปกรณ์นั้นใช้ได้ — รากที่สองมักเป็นรากเกิน (extraneous root) เช่น EE03: ID = 11.872983 mA → VGS = −8.872983 V ต่ำกว่า VP · EE08: ID = 18 mA → VGS = −4 V < VT · EE09: ID = 6.25 mA → VGS = −0.5 V < VT
- **ไม่ได้ตรวจ saturation:** สมการอุปกรณ์บอก ID จาก VGS เท่านั้น ยังไม่รู้ว่า VDS พอหรือไม่ — ต้องตรวจ VDS ≥ VGS − VP (JFET/d-MOSFET) หรือ VDS ≥ VGS − VT (e-MOSFET) ก่อน ถ้าไม่ผ่านแสดงว่า Q-point อยู่นอกช่วง saturation ที่แบบจำลองอ้างอิง (เช่น EE02 ลด VDD = 6 V ⇒ IDQ = 2 mA, VGSQ = −2 V, VDSQ = 0 V < 2 V ⇒ ระบบรายงาน ❌ MODEL_NOT_APPLICABLE)
- **ไม่ได้ตรวจขอบเขตของแบบจำลอง:** JFET ใช้ Shockley ได้เฉพาะ VGS ในช่วง VP..0 เท่านั้น (ถ้า VGS > 0 gate junction จะ forward bias) — EE01 ตั้ง VG = +1 V ⇒ VGSQ = 1 V ⇒ ระบบรายงาน ❌ OUT_OF_SCOPE และไม่คืนค่า IDQ/VDSQ; e-MOSFET ต้องมี VGS > VT มิฉะนั้น ID = 0 — EE07 ตั้ง VG = 2 V (= VT) ⇒ ⚠️ CUTOFF (สมการ (VGS − VT)² ไม่มีเงื่อนไขนี้จะให้ค่าผิดเมื่อ VGS < VT)
- **แบบจำลอง ideal ไม่รวมผลจริงของอุปกรณ์:** ไม่คิด Early effect (output resistance ro), ไม่คิด temperature coefficient, ไม่คิด self-heating, ไม่คิด leakage, และใช้ค่า IDSS, VP, K, VT แบบ typ ค่าเดียว ขณะที่ของจริงมี tolerance กว้าง (เช่น IDSS ของ JFET อาจต่างกัน ±50% ระหว่างชิ้น) ทำให้ Q-point จริงกระจายตัว
- **ต้องตรวจเพิ่มก่อนใช้งานจริง:** ตรวจว่า Q อยู่บน DC Load Line VDS = VDD − ID(RD + RS), ตรวจกำลังสูญเสีย P_D = VDS·ID ไม่เกินพิกัดของอุปกรณ์, ตรวจ headroom ให้สัญญาณแกว่งได้ทั้งสองด้าน, และออกแบบให้มี negative feedback (RS, divider, feedback) เพื่อให้ Q เสถียร — ดังนั้น "Q จากสมการ" จึงเป็นเพียงจุดเริ่มต้น ต้องผ่าน checklist ทั้งหมดนี้จึงเป็น Q ที่ใช้งานได้จริง

> หลักฐานจากระบบ: ภาพ warning ทั้ง 3 แบบ (⚠️ CUTOFF: EE07 VG = 2 V · ❌ MODEL_NOT_APPLICABLE: EE02 VDD = 6 V · ❌ OUT_OF_SCOPE: EE01 VG = +1 V) และสมการทีละขั้นของ EE03, EE08, EE09 ที่แสดงการเลือกรากพร้อมเหตุผล (ดูหัวข้อที่ 6)
