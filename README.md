# Lab06 - FET Bias & Q-Point Analyzer (ต่อยอดจาก Lab 05)

โปรเจกต์รายวิชา **ENG29 2121 Computer Programming for Electrical Engineers**  
ต่อยอดจาก Lab 05 (N-channel JFET Transfer & Self-Bias) เป็นระบบ **Web UI** สำหรับวิเคราะห์ DC Bias และ Q-point ของทรานซิสเตอร์ FET

## สิ่งที่ระบบรองรับ (ตามข้อกำหนด Lab 06)
ครอบคลุม 3 ตระกูลอุปกรณ์ และ 9 กรณี (EE01–EE09):

| Case | Device | Bias Method |
|---|---|---|
| EE01 | JFET | Fixed Bias |
| EE02 | JFET | Self-Bias |
| EE03 | JFET | Voltage-Divider Bias |
| EE04 | d-MOSFET | Fixed Bias |
| EE05 | d-MOSFET | Self-Bias |
| EE06 | d-MOSFET | Voltage-Divider Bias |
| EE07 | e-MOSFET | Fixed Bias |
| EE08 | e-MOSFET | Voltage-Divider Bias |
| EE09 | e-MOSFET | Drain-Feedback Bias |

## ความสามารถหลัก
- เลือกชนิด FET และวงจรไบอัส (แสดงเฉพาะกรณีที่สอดคล้อง)
- ปรับพารามิเตอร์วงจร/อุปกรณ์ (VDD, RD, RS, RG, R1, R2, IDSS, VP, VT, K) พร้อมหน่วย
- คำนวณและแสดงผล `IDQ`, `VGSQ`, `VDSQ`, `VG`, `VS`, `VD` พร้อมสถานะการทำงาน
- แสดงสมการที่ใช้และขั้นตอนแทนค่า (Device equation + Bias relation + Load line)
- กราฟ A: **Transfer Characteristic + Bias line** (ตัดกันที่ Q-point บนแกน `VGS-ID`)
- กราฟ B: **DC Drain Load Line + Q-point** (บนแกน `VDS-ID`) พร้อมเส้นขอบเขต saturation
- ตรวจ Operating Region / Cutoff / Invalid input / ไม่ผ่านเงื่อนไข saturation
- ปรับค่าแล้วผลและกราฟอัปเดตตาม input ปัจจุบัน (Auto-calculate)
- มีปุ่มโหลดค่าตัวอย่างอ้างอิง EE01–EE09

## วิธีเปิดใช้งาน Web UI (แนะนำ)
ไม่ต้องติดตั้ง dependency เพิ่มสำหรับเว็บ (เป็น static web app)

1. เปิดโฟลเดอร์โปรเจกต์นี้
2. ดับเบิลคลิก `web/index.html` (หรือเปิด `index.html` ที่ root)
3. เลือกกรณี EE01–EE09, ปรับค่า และดูผล Q-point/กราฟได้ทันที

> หมายเหตุ: หากเบราว์เซอร์มีข้อจำกัดเรื่องการเปิดไฟล์ local บางกรณี สามารถรัน local server แบบง่ายได้ เช่น  
> `python -m http.server 8000` แล้วเปิด `http://localhost:8000/web/`

## โครงสร้างโปรเจกต์
```text
Lab06/
├── index.html              # redirect ไปหน้าเว็บหลัก
├── web/
│   ├── index.html          # Web UI หลัก (Lab 06)
│   ├── style.css           # สไตล์ UI
│   └── app.js              # ลอจิกคำนวณ/กราฟ/วงจร (EE01-EE09)
├── src/                    # โค้ด Python เดิมจาก Lab 05 (อ้างอิง/ตรวจสอบ)
│   ├── main.py
│   ├── jfet_model.py
│   └── self_bias.py
├── docs/
│   ├── ideas.md
│   ├── design.md
│   └── validation.md
├── outputs/
│   └── transfer_curve.png
└── README.md
```

## ส่วน Python (Lab 05 เดิม) สำหรับตรวจสอบ
ยังสามารถรันโค้ด Python เดิมได้:

```bash
python src/main.py
```

Dependency:
```bash
python -m pip install matplotlib
```

(ในเครื่องที่ทดสอบมี Python 3.12 และ dependency ที่จำเป็นพร้อมใช้งานแล้ว)

## สมมติฐานทางวิศวกรรม
- N-channel DC bias analysis
- JFET/d-MOSFET: Shockley `ID = IDSS(1 - VGS/VP)^2`, `VP = VGS(off) < 0`
- e-MOSFET: `ID = K(VGS - VT)^2` เมื่อ `VGS > VT` (มิฉะนั้น cutoff)
- `IG ≈ 0` สำหรับการวิเคราะห์ DC bias
- หน่วย: V, kΩ, mA, K = mA/V² (ดังนั้น mA × kΩ = V)
- ตรวจเงื่อนไข saturation แบบ ideal:
  - JFET/d-MOSFET: `VDS >= VGS - VP`
  - e-MOSFET: `VDS >= VGS - VT`

## ชุดค่าตัวอย่างอ้างอิง (จากใบงาน)
- EE02 JFET Self-Bias: `VDD=15, RD=2, RS=1, IDSS=8, VP=-4` → Q-point ควรได้ `IDQ=2 mA, VGSQ=-2 V, VDS=9 V`
- EE03 JFET Voltage Divider: `VDD=15, RD=1, RS=1, IDSS=8, VP=-4, R1=400, R2=100`
- EE04 d-MOSFET Fixed: `VDD=15, RD=0.5, RS=0, IDSS=8, VP=-4, VG=+1`
- EE06 d-MOSFET Voltage Divider: `VDD=15, RD=0.5, RS=0.2, IDSS=8, VP=-4, R1=400, R2=100`
- EE07 e-MOSFET Fixed: `VDD=15, RD=2, RS=0, VT=2, K=1, VG=+4`
- EE08 e-MOSFET Voltage Divider: `VDD=15, RD=2, RS=0.5, VT=2, K=0.5, R1=200, R2=100`
- EE09 e-MOSFET Drain Feedback: `VDD=12, RD=2, RS=0, VT=2, K=1, RG=10MΩ (IG≈0)`

## หมายเหตุ
- ระบบนี้ออกแบบเพื่อการเรียนรู้เชิงวิศวกรรม (ideal DC model) ไม่ใช่โมเดล SPICE แบบสมบูรณ์
- กรณีที่ไม่ผ่านเงื่อนไข saturation/cutoff จะถูกแสดงเป็น warning/status ชัดเจน และไม่ควรตีความเป็น Q-point ใช้งานจริงโดยไม่ตรวจสมมติฐาน
