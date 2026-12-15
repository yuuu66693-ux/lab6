"""Self-bias Q-point solver for N-channel JFET.

Uses Shockley model for transfer and KVL relations:
- VG ~= 0 (gate through RG to ground, IG ~= 0)
- VS = ID * RS
- VGS = VG - VS = -ID * RS
- VD = VDD - ID * RD
- VDS = VDD - ID * (RD + RS)

Units convention:
- IDSS in mA, VDD/VP/VGS/VDS in V, RD/RS in kOhm
- Because mA * kOhm = V, voltage products are numerically direct.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass

from jfet_model import shockley_id_ma, validate_jfet_params


@dataclass
class SelfBiasResult:
    status: str
    message: str
    idq_ma: float | None
    vgsq_v: float | None
    vs_v: float | None
    vd_v: float | None
    vds_v: float | None
    operating_region: str | None

    def to_dict(self) -> dict:
        return asdict(self)


def _f_vgs(vgs_v: float, idss_ma: float, vp_v: float, rs_kohm: float) -> float:
    """f(VGS) = ID_shockley(VGS) - ID_loadline(VGS); loadline: ID = -VGS/RS."""
    id_shockley = idss_ma * (1.0 - (vgs_v / vp_v)) ** 2
    id_line = -vgs_v / rs_kohm
    return id_shockley - id_line


def solve_self_bias(
    vdd_v: float,
    rd_kohm: float,
    rs_kohm: float,
    idss_ma: float,
    vp_v: float,
    tol_v: float = 1e-9,
    max_iter: int = 200,
) -> SelfBiasResult:
    p = validate_jfet_params(idss_ma, vp_v)
    if not p.ok:
        return SelfBiasResult(p.status, p.message, None, None, None, None, None, None)
    if vdd_v <= 0:
        return SelfBiasResult("INVALID_INPUT", "VDD must be > 0 V.", None, None, None, None, None, None)
    if rd_kohm < 0:
        return SelfBiasResult("INVALID_INPUT", "RD must be >= 0 kOhm.", None, None, None, None, None, None)
    if rs_kohm <= 0:
        return SelfBiasResult("INVALID_INPUT", "RS must be > 0 kOhm for self-bias.", None, None, None, None, None, None)

    # Search physical root in [VP, 0]
    lo, hi = vp_v, 0.0
    f_lo = _f_vgs(lo, idss_ma, vp_v, rs_kohm)
    f_hi = _f_vgs(hi, idss_ma, vp_v, rs_kohm)

    # If no sign change, still check endpoints for near-zero solution
    root = None
    if abs(f_lo) <= tol_v:
        root = lo
    elif abs(f_hi) <= tol_v:
        root = hi
    elif f_lo * f_hi > 0:
        return SelfBiasResult(
            "NO_PHYSICAL_ROOT",
            "No physical self-bias root found in VP <= VGS <= 0.",
            None,
            None,
            None,
            None,
            None,
            None,
        )
    else:
        for _ in range(max_iter):
            mid = (lo + hi) / 2.0
            f_mid = _f_vgs(mid, idss_ma, vp_v, rs_kohm)
            if abs(f_mid) <= tol_v or (hi - lo) / 2.0 <= tol_v:
                root = mid
                break
            if f_lo * f_mid < 0:
                hi = mid
                f_hi = f_mid
            else:
                lo = mid
                f_lo = f_mid
        if root is None:
            root = (lo + hi) / 2.0

    vgsq = root
    idq, id_status, _ = shockley_id_ma(vgsq, idss_ma, vp_v)
    if id_status not in ("VALID", "CUTOFF"):
        return SelfBiasResult(id_status, "Failed to evaluate Shockley current at solved VGS.", None, None, None, None, None, None)

    # Self-bias relations (mA*kOhm = V)
    vs = idq * rs_kohm
    vd = vdd_v - (idq * rd_kohm)
    vds = vdd_v - (idq * (rd_kohm + rs_kohm))

    # Saturation (pinch-off) check for N-channel JFET: VDS >= VGS - VP
    saturation_limit = vgsq - vp_v
    if vds >= saturation_limit:
        return SelfBiasResult(
            "VALID",
            "Physical Q-point found and saturation condition satisfied (VDS >= VGS - VP).",
            round(idq, 6),
            round(vgsq, 6),
            round(vs, 6),
            round(vd, 6),
            round(vds, 6),
            "SATURATION",
        )

    return SelfBiasResult(
        "MODEL_NOT_APPLICABLE",
        (
            "Q-point violates saturation condition (VDS < VGS - VP). "
            "Shockley saturation model is not reliable for this operating point."
        ),
        round(idq, 6),
        round(vgsq, 6),
        round(vs, 6),
        round(vd, 6),
        round(vds, 6),
        "OUTSIDE_SATURATION",
    )
