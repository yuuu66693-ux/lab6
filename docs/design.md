# Lab 05 - JFET Analyzer Design

## Project
- Name: `Lab05_beforeAi`
- Topic: N-channel JFET Transfer Characteristic + DC Self-Bias (Shockley model)
- Platform: Python CLI (matplotlib for plot)

## Problem Statement
โปรแกรมนี้สร้างขึ้นเพื่อช่วยนักศึกษาวิศวะไฟฟ้าปี 2 คำนวณและตรวจสอบ Transfer Characteristic ของ N-channel JFET และจุดทำงาน DC Self-bias จากพารามิเตอร์ที่ผู้ใช้กำหนด โปรแกรมรับค่าอินพุตพร้อมหน่วยที่ชัดเจน คำนวณผลลัพธ์เชิงตัวเลข และแสดงกราฟ `ID-VGS` เพื่อให้เปรียบเทียบกับการคำนวณด้วยมือได้ง่ายขึ้น ระบบจะตรวจสอบช่วงการใช้งานของโมเดลและแจ้งเตือนเมื่อคำตอบอยู่นอกช่วงที่เชื่อถือได้ทางฟิสิกส์ เพื่อลดความผิดพลาดจากการใช้สูตรผิดช่วงหรือหน่วยผิด

## Scope
### In Scope (Minimum Features)
1. รับพารามิเตอร์ `IDSS, VP, VGS range` สำหรับ Transfer Curve และ `VDD, RD, RS, IDSS, VP` สำหรับ Self-bias
2. คำนวณและพล็อตกราฟ Transfer Characteristic (`ID (mA) vs VGS (V)`)
3. คำนวณ Q-point ของ Self-bias (`IDQ, VGSQ, VDS`) พร้อมตรวจช่วงโมเดลและแสดงสถานะ/Warning

### Out of Scope
- AC small-signal analysis, transconductance gain design
- MOSFET/BJT หรือวงจรขยายหลายขั้นตอน
- เว็บแอป/GUI ซับซ้อน, Flask, ngspice, Playwright
- การแก้สมการอุปกรณ์จริงที่ไม่เป็นไปตาม Shockley ideal model

## Requirements

### Functional Requirements (FR)
| ID | Requirement | Input | Output |
|---|---|---|---|
| FR-01 | โปรแกรมต้องรับพารามิเตอร์ JFET และตรวจความถูกต้องเบื้องต้น | `IDSS (mA)`, `VP (V)`, ช่วง `VGS` | ค่าที่ผ่านการตรวจสอบ หรือข้อความ error ที่ระบุสาเหตุ |
| FR-02 | โปรแกรมต้องคำนวณ Transfer Characteristic ของ N-channel JFET ตาม Shockley model ในช่วงที่กำหนด | `IDSS, VP, VGS list/range` | ชุดข้อมูล `(VGS, ID)` และกราฟ `ID (mA) vs VGS (V)` |
| FR-03 | โปรแกรมต้องคำนวณจุดทำงาน DC Self-bias โดยใช้เงื่อนไข `VG≈0`, `VGS=-ID*RS` | `VDD (V), RD (kΩ), RS (kΩ), IDSS (mA), VP (V)` | `IDQ, VGSQ, VS, VD, VDS` พร้อมสถานะ |
| FR-04 | โปรแกรมต้องตรวจสอบความสมเหตุสมผลของผลลัพธ์และแจ้ง Warning/Error เมื่ออยู่นอกช่วงโมเดล | ผลคำนวณและพารามิเตอร์ | สถานะ `VALID`, `CUTOFF`, `INVALID_INPUT`, `MODEL_NOT_APPLICABLE/WARNING` |

### Non-functional Requirements (NFR)
| ID | Requirement |
|---|---|
| NFR-01 | หน่วยต้องชัดเจนและสอดคล้องทั้งระบบ (ใช้ `mA, kΩ, V` เป็นหลัก) และแสดงหน่วยในผลลัพธ์/กราฟ |
| NFR-02 | โปรแกรมต้องไม่แสดงผลลัพธ์เป็นความสำเร็จหลอกเมื่ออินพุตผิดหรืออยู่นอกช่วงที่โมเดลเชื่อถือได้ |
| NFR-03 | โค้ดต้องรันซ้ำได้ด้วยคำสั่ง Python ที่ระบุใน README และแยกฟังก์ชันตามหน้าที่ |

## Input / Output Contract

### Input Contract
| Name | Meaning | Unit | Valid range / rule |
|---|---|---:|---|
| `IDSS` | Drain current at `VGS=0` | mA | `IDSS > 0` |
| `VP` | Pinch-off voltage (N-channel) | V | `VP < 0` |
| `VGS` | Gate-source voltage (for transfer point) | V | ใช้ Shockley เมื่อ `VP <= VGS <= 0`; `VGS <= VP` = cutoff; `VGS > 0` = out of scope |
| `VDD` | Drain supply voltage | V | `VDD > 0` |
| `RD` | Drain resistor | kΩ | `RD >= 0` |
| `RS` | Source resistor (self-bias) | kΩ | `RS > 0` (ต้องมี self-bias) |

**Unit convention:** ใช้ `mA, kΩ, V` ทั้งระบบ ดังนั้น `V = mA * kΩ` (ไม่ต้องแปลงเป็น SI ในการคูณค่าเหล่านี้) ห้ามป้อนค่าคนละระบบโดยไม่แปลง

### Output Contract
| Output | Unit/Format | Description |
|---|---|---|
| Transfer table/data | V, mA | รายการค่า `VGS` และ `ID` สำหรับพล็อตกราฟ |
| Transfer curve plot | PNG + screen plot | กราฟ `ID (mA)` vs `VGS (V)` พร้อมชื่อแกนและหน่วย |
| `IDQ` | mA | Drain current at Q-point |
| `VGSQ` | V | Gate-source voltage at Q-point |
| `VDS` | V | Drain-source voltage at Q-point |
| Status/Warning | text | `VALID`, `CUTOFF`, `INVALID_INPUT`, หรือ `MODEL_NOT_APPLICABLE` พร้อมเหตุผล |

## Acceptance Criteria
| Case | Input / Condition | Expected behavior |
|---|---|---|
| AC-01 (J1) | `IDSS=8 mA, VP=-4 V, VGS=0 V` | ได้ `ID = 8 mA` |
| AC-02 (J2) | `IDSS=8 mA, VP=-4 V, VGS=-4 V` | ได้ `ID = 0 mA` (cutoff boundary) |
| AC-03 (J3) | `IDSS=8 mA, VP=-4 V, VGS=-2 V` | ได้ `ID = 2 mA` ตาม Shockley equation |
| AC-04 (J4) | `VDD=15 V, RD=2 kΩ, RS=1 kΩ, IDSS=8 mA, VP=-4 V` | ได้ Q-point ทางฟิสิกส์ (`VP <= VGSQ <= 0`) และผ่านเงื่อนไข `VDS >= VGS - VP` |
| AC-05 (J5) | เปลี่ยนจาก J4 เป็น `VDD=6 V` | โปรแกรมต้องแจ้ง `WARNING/MODEL_NOT_APPLICABLE` เพราะไม่ผ่านเงื่อนไข saturation |
| AC-06 (J6) | `VP >= 0` หรือ `VGS > 0` | โปรแกรมต้องปฏิเสธอินพุต/แจ้งขอบเขตโมเดล ไม่คำนวณต่อแบบผิดเงื่อนไข |

## Architecture / Data Flow

```mermaid
flowchart LR
    A[User Input\nIDSS,VP,VDD,RD,RS,VGS range] --> B[Validate Inputs\nunits/ranges/model limits]
    B -->|invalid| E[Error / Warning Message]
    B -->|valid| C[Transfer Model\njfet_model.py\nID = IDSS*(1-VGS/VP)^2]
    B -->|valid| D[Self-Bias Solver\nself_bias.py\nVGS=-ID*RS, bisection]
    C --> F[Transfer Table + Plot\nID(mA) vs VGS(V)]
    D --> G[Q-point Result\nIDQ,VGSQ,VDS,Status]
    F --> H[Student Verification\nvalidation.md]
    G --> H
```

### Module Responsibilities
- `src/jfet_model.py`: รับพารามิเตอร์ JFET, ตรวจช่วงโมเดล, คำนวณ `ID` รายจุด, สร้างชุดข้อมูล transfer curve และพล็อตกราฟ
- `src/self_bias.py`: รับพารามิเตอร์ self-bias, แก้หาจุดตัดสมการ Shockley กับโหลดไลน์ self-bias (`VGS=-ID*RS`) ด้วย bisection ในช่วงที่เป็นไปได้ทางฟิสิกส์, ตรวจ saturation แล้วคืนผลพร้อมสถานะ
- `src/main.py`: เป็น CLI entry point สำหรับรันตัวอย่าง Transfer + Self-bias และเรียกบันทึกกราฟ
- `docs/validation.md`: บันทึกผลคำนวณอ้างอิงเทียบผลโปรแกรม

### Design Decision (my review)
- เลือกใช้ Python CLI เพราะทำได้เร็วในคาบเดียวและ debug ง่าย
- เลือกหน่วย `mA, kΩ, V` เพื่อให้คูณตรง (`mA*kΩ=V`) และลดการแปลงหน่วยผิด
- ใช้ bisection สำหรับ Q-point เพราะควบคุมช่วงคำตอบ `VP <= VGS <= 0` ได้ชัดเจนกว่าการหยิบ root จาก quadratic โดยไม่ตรวจ

Design reviewed and approved by me: อนุมัติแบบนี้เพราะขอบเขตตรงกับ Lab 05, แยกโมเดล transfer กับ self-bias ชัดเจน, มี validation/warning ตามข้อจำกัดทางฟิสิกส์ และสามารถตรวจผลด้วยเคส J1-J6 ได้
