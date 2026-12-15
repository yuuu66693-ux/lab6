# Lab05_beforeAi - JFET Transfer & Self-Bias Analyzer

โปรเจกต์ Python (CLI) สำหรับวิชา ENG29 2121 Lab 05  
หัวข้อ: **N-channel JFET Transfer Characteristic + DC Self-Bias (Shockley model)**

## สิ่งที่โปรแกรมทำได้
- คำนวณ Transfer Characteristic (`ID` vs `VGS`) ด้วยสมการ Shockley
- พล็อตกราฟ `ID (mA) vs VGS (V)` และบันทึกเป็น PNG (มีจุด Q ของเคส J4 ทำเครื่องหมายบนกราฟ พร้อมเส้นประบอกค่า `VGSQ` และ `IDQ`)
- คำนวณ Q-point ของวงจร Self-bias (`IDQ, VGSQ, VDS`)
- ตรวจช่วงโมเดล/ความสมเหตุสมผล และแสดง Warning เมื่อผลไม่อยู่ในช่วงที่เชื่อถือได้

## โครงสร้างโปรเจกต์
```text
Lab05_beforeAi/
├── README.md
├── src/
│   ├── main.py
│   ├── jfet_model.py
│   └── self_bias.py
├── docs/
│   ├── ideas.md
│   ├── design.md
│   └── validation.md
└── outputs/
    └── transfer_curve.png
```

## Requirements
- Python 3.10+ (ทดสอบบน Python 3.12)
- `matplotlib`

ติดตั้ง dependency:
```bash
python -m pip install matplotlib
```

## วิธีรัน
เปิด Terminal ในโฟลเดอร์โปรเจกต์ แล้วรัน:

```bash
python src/main.py
```

## ตัวอย่าง Input (ใน `src/main.py`)
- Transfer curve: `IDSS = 8 mA`, `VP = -4 V`, `VGS = -4V ถึง 0V`
- Self-bias (J4): `VDD=15 V, RD=2 kΩ, RS=1 kΩ, IDSS=8 mA, VP=-4 V`
- Self-bias warning (J5): `VDD=6 V` (ค่าอื่นเหมือน J4)

## ตัวอย่าง Output (ย่อ)
```text
=== Transfer Characteristic (Shockley) ===
VGS (V) | ID (mA) | Status
  -2.00 |  2.0000 | VALID
   0.00 |  8.0000 | VALID

Saved transfer curve plot: .../outputs/transfer_curve.png

=== Self-Bias Q-point (J4 reference case) ===
IDQ  = 2.000000 mA
VGSQ = -2.000000 V
VDS  = 9.000000 V
Region: SATURATION
Status: VALID (...)

=== Self-Bias Q-point (J5 low VDD warning case) ===
Status: MODEL_NOT_APPLICABLE
Message: Q-point violates saturation condition (VDS < VGS - VP)...
```

## หมายเหตุเรื่องโมเดล (Engineering limits)
- ใช้โมเดล N-channel JFET DC แบบ Shockley ideal
- สมการ Transfer ใช้ช่วง `VP <= VGS <= 0` (`VP < 0`)
- `VGS <= VP` ถือเป็น cutoff (`ID≈0`)
- `VGS > 0` อยู่นอกขอบเขตของแลบนี้
- Self-bias จะรายงาน Q-point เป็น `VALID` เมื่อ root อยู่ในช่วงทางฟิสิกส์และผ่านเงื่อนไข `VDS >= VGS - VP` เท่านั้น

## เอกสารประกอบ
- `docs/ideas.md` - Brainstorm ก่อนใช้ AI + AI review
- `docs/design.md` - Requirements, I/O contract, architecture, acceptance criteria
- `docs/validation.md` - ตารางเทียบ Expected vs Observed (รันจริง)
