# Lab 06 Validation (FET Bias & Q-Point Analyzer)

เอกสารนี้สรุปการตรวจความถูกต้องเชิงคำนวณสำหรับ Web UI (`web/index.html`) ตามกรณีอ้างอิงในใบงาน Lab 06

## วิธีตรวจ
- ตรวจสูตรด้วยการคำนวณเชิงวิเคราะห์/เชิงตัวเลขจากสมการเดียวกับที่ระบบใช้
- ตรวจในเว็บจริงโดยโหลด preset EE01–EE09 แล้วเปรียบเทียบค่าที่แสดง (IDQ, VGSQ, VDSQ, VG, VS, VD, status)
- ตรวจกราฟว่า Q-point ตรงกับค่าที่คำนวณ และอยู่บน Bias line / Load line

## กรณีอ้างอิง (Expected)

### EE02 — JFET Self-Bias
Input: `VDD=15, RD=2k, RS=1k, IDSS=8mA, VP=-4V`
- Shockley: `ID = 8(1 - VGS/(-4))^2`
- Self-bias: `VGS = -ID*RS = -ID`
- แก้สมการได้ `VGSQ = -2 V`, `IDQ = 2 mA`
- `VS=2V, VD=11V, VDS=9V`
- Saturation: `VDS (9) >= VGS-VP (-2 - (-4)=2)` ผ่าน
- Expected status: **VALID / SATURATION**

### EE03 — JFET Voltage-Divider Bias
Input: `VDD=15, RD=1k, RS=1k, IDSS=8mA, VP=-4V, R1=400k, R2=100k`
- `VG = 15*100/(400+100)=3V`
- `VGS = VG - ID*RS = 3 - ID`
- `ID = 8(1 - VGS/(-4))^2 = 8(1 + VGS/4)^2`
- แก้สมการ (เลือก root ทางฟิสิกส์): `VGSQ = -1.127017 V`, `IDQ = 4.127017 mA`
- `VS = 4.127017 V, VD = 10.872983 V, VDS = 6.745966 V`
- Saturation: `VDS (6.746) >= VGS-VP (2.873)` ผ่าน
- Expected status: **VALID / SATURATION**

### EE04 — d-MOSFET Fixed Bias
Input: `VDD=15, RD=0.5k, RS=0, IDSS=8mA, VP=-4V, VG=+1V`
- `VGS=VG=+1V` (d-MOSFET อนุญาต VGS บวกได้)
- `IDQ = 8(1 - 1/(-4))^2 = 8(1.25)^2 = 12.5 mA`
- `VD=VDS = 15 - 12.5*0.5 = 8.75 V`
- Saturation: `VDS (8.75) >= VGS-VP (5)` ผ่าน
- Expected status: **VALID / SATURATION**

### EE06 — d-MOSFET Voltage-Divider Bias
Input: `VDD=15, RD=0.5k, RS=0.2k, IDSS=8mA, VP=-4V, R1=400k, R2=100k`
- `VG = 15*100/500 = 3V`
- `VGS = 3 - 0.2*ID`, `ID = 8(1 + VGS/4)^2`
- แก้สมการ: `VGSQ = 0.746794 V`, `IDQ = 11.266028 mA`
- `VS = 2.253206 V, VD = 9.366986 V, VDS = 7.113780 V`
- Saturation: `VDS (7.114) >= VGS-VP (4.747)` ผ่าน
- Expected status: **VALID / SATURATION**

### EE07 — e-MOSFET Fixed Bias
Input: `VDD=15, RD=2k, RS=0, VT=2V, K=1 mA/V^2, VG=+4V`
- `VGS=4V > VT`
- `IDQ = 1*(4-2)^2 = 4 mA`
- `VDS = 15 - 4*2 = 7 V`
- Saturation: `VDS (7) >= VGS-VT (2)` ผ่าน
- Expected status: **VALID / SATURATION**

### EE08 — e-MOSFET Voltage-Divider Bias
Input: `VDD=15, RD=2k, RS=0.5k, VT=2V, K=0.5 mA/V^2, R1=200k, R2=100k`
- `VG = 15*100/300 = 5V`
- `VGS = 5 - 0.5*ID`, `ID = 0.5*(VGS-2)^2`
- ให้ `x=VGS-2`: `0.25x^2 + x - 3 = 0` => `x=2`
- `VGSQ=4V, IDQ=2mA, VS=1V, VD=11V, VDS=10V`
- Saturation: `VDS (10) >= VGS-VT (2)` ผ่าน
- Expected status: **VALID / SATURATION**

### EE09 — e-MOSFET Drain-Feedback Bias
Input: `VDD=12, RD=2k, RS=0, VT=2V, K=1 mA/V^2, RG=10MΩ (IG≈0)`
- `VGS = VD = VDD - ID*RD = 12 - 2*ID`
- `ID = 1*(VGS-2)^2`; ให้ `x=VGS-2`: `2x^2 + x - 10 = 0` => `x=2`
- `VGSQ=4V, IDQ=4mA, VD=4V, VDS=4V`
- Saturation: `VDS (4) >= VGS-VT (2)` ผ่าน
- Expected status: **VALID / SATURATION**

## กรณีเตือน/ขอบเขตโมเดล (ต้องแสดงได้)
- **EE07 ปรับ VG <= VT** (เช่น VG=1V): ต้องเป็น **CUTOFF**
- **JFET Fixed (EE01) ปรับ VG > 0**: ต้องเตือนว่าเกินขอบเขตโมเดล JFET (N-channel)
- **EE02 ปรับ VDD ต่ำมาก** (เช่น VDD=6V, ค่าอื่นคงเดิม): ได้จุดคำนวณ IDQ=2mA, VGSQ=-2V แต่ `VDS=0` ทำให้ `VDS < VGS-VP` => ต้องเป็น **MODEL_NOT_APPLICABLE / OUTSIDE_SATURATION**

## หมายเหตุ
- ค่าทศนิยมจากเว็บอาจแสดงเป็น 6 ตำแหน่ง แต่ควรตรงกับค่าคำนวณตามสมการข้างต้น
- กราฟ Transfer ต้องแสดงจุดตัดของ Device curve กับ Bias line ที่ Q เดียวกับผลคำนวณ
- กราฟ Load line ต้องแสดง Q ที่ (VDSQ, IDQ) บนเส้น `VDS = VDD - ID(RD+RS)`