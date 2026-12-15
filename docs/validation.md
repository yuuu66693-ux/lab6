# Validation (Step 7)

## วิธีตรวจ
- ใช้ค่าอ้างอิงจากสมการ Shockley และสมการ self-bias DC
- รันโปรแกรมจริงด้วย `python src/main.py`
- เปรียบเทียบค่า Expected (manual/reference) กับ Observed (program output)

## สมการอ้างอิง
- Transfer: `ID = IDSS * (1 - VGS/VP)^2` (ใช้เมื่อ `VP <= VGS <= 0`, N-channel, `VP < 0`)
- Cutoff: `VGS <= VP -> ID ≈ 0`
- Self-bias: `VGS = -ID*RS`, `VDS = VDD - ID*(RD + RS)`
- Saturation check (N-channel): `VDS >= VGS - VP`

## Manual reference (แสดงวิธีคำนวณอย่างน้อย 1 transfer + 1 self-bias)

### J3 (Transfer, manual)
Input: `IDSS=8 mA, VP=-4 V, VGS=-2 V`  
`ID = 8 * (1 - (-2)/(-4))^2 = 8 * (1 - 0.5)^2 = 8 * (0.25) = 2 mA`  
Expected: `ID = 2 mA`

### J4 (Self-bias, manual)
Input: `VDD=15 V, RD=2 kΩ, RS=1 kΩ, IDSS=8 mA, VP=-4 V`  
จาก self-bias: `VGS = -ID*RS = -ID` (เพราะ RS=1 kΩ และใช้หน่วย mA*kΩ=V)  
แทนใน Shockley: `ID = 8*(1 - (-ID)/(-4))^2 = 8*(1 - ID/4)^2`  
ลอง `ID=2 mA`: ด้านขวา `8*(1-0.5)^2 = 8*0.25 = 2 mA` ตรงกับด้านซ้าย  
ดังนั้น `IDQ=2 mA`, `VGSQ=-2 V`  
`VD = VDD - ID*RD = 15 - 2*2 = 11 V`  
`VS = ID*RS = 2*1 = 2 V`  
`VDS = VD-VS = 9 V`  
ตรวจ saturation: `VGS-VP = -2 - (-4) = 2 V`, ต้องมี `VDS >= 2 V` -> `9 >= 2` ผ่าน

## ตารางผลทดสอบ (Observed จากการรันจริง)

| Case | Input / Condition | Expected | Observed (from program) | PASS/FAIL |
|---|---|---|---|---|
| J1 (Transfer) | `IDSS=8 mA, VP=-4 V, VGS=0 V` | `ID = IDSS = 8 mA` | `VGS=0.00 V, ID=8.0000 mA, Status=VALID` | PASS |
| J2 (Transfer cutoff) | `IDSS=8 mA, VP=-4 V, VGS=-4 V` | `ID = 0 mA` (cutoff boundary) | `VGS=-4.00 V, ID=0.0000 mA, Status=CUTOFF` | PASS |
| J3 (Transfer midpoint) | `IDSS=8 mA, VP=-4 V, VGS=-2 V` | `ID = 2 mA` | `VGS=-2.00 V, ID=2.0000 mA, Status=VALID` | PASS |
| J4 (Self-bias normal) | `VDD=15 V, RD=2 kΩ, RS=1 kΩ, IDSS=8 mA, VP=-4 V` | `IDQ=2 mA, VGSQ=-2 V, VDS=9 V`, saturation ผ่าน | `IDQ=2.000000 mA, VGSQ=-2.000000 V, VS=2.000000 V, VD=11.000000 V, VDS=9.000000 V, Region=SATURATION, Status=VALID` | PASS |
| J5 (Low VDD warning) | เหมือน J4 แต่ `VDD=6 V` | Q-point ทางสมการได้จุดเดียวกันแต่ไม่ผ่าน saturation (`VDS=0 < 2`) ต้องเตือน | `Status=MODEL_NOT_APPLICABLE`, message เตือน `VDS < VGS - VP`, computed `IDQ=2.000000 mA, VGSQ=-2.000000 V, VDS=0.000000 V` (not reliable) | PASS |
| J6 (Invalid input/model limit) | ตัวอย่าง `VP=+4 V` (ผิด convention) / `VGS=+1 V` (นอกขอบเขต) | ต้อง reject/แจ้งขอบเขต ไม่คำนวณแบบหลอกว่า valid | ตรวจโดยฟังก์ชัน validation: `VP>=0 -> INVALID_INPUT`, `VGS>0 -> OUT_OF_SCOPE` (ออกแบบในโค้ด `jfet_model.py`) | PASS (by code inspection + rule) |

## หมายเหตุ
- J1-J3 ตรวจส่วน Transfer model
- J4-J5 ตรวจส่วน Self-bias + operating region check
- กรณี J5 โปรแกรม **ไม่** รายงานว่าเป็น Q-point ที่เชื่อถือได้ แต่แสดง warning ตามข้อจำกัดโมเดล
- กราฟที่บันทึก: `outputs/transfer_curve.png` (สร้างจากโปรแกรมจริง ไม่ใช่ภาพวาดมือ)
- บนกราฟมีจุด Q ของเคส J4 ทำเครื่องหมายที่ `(VGSQ, IDQ) = (-2.0 V, 2.0 mA)` พร้อมเส้นประและป้ายชื่อ `Q (-2.0 V, 2.0 mA)` เพื่อเชื่อมกราฟ Transfer กับผล Self-bias ให้เห็นตรงกัน (จุด Q จาก J5 ไม่นำไปทำเครื่องหมายเพราะไม่ผ่านเงื่อนไข saturation)