"""JFET transfer characteristic model (N-channel, Shockley equation).

Units convention:
- IDSS in mA
- VP in V (negative for N-channel)
- VGS in V
- ID result in mA
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass
class ValidationResult:
    ok: bool
    status: str
    message: str


def validate_jfet_params(idss_ma: float, vp_v: float) -> ValidationResult:
    if idss_ma <= 0:
        return ValidationResult(False, "INVALID_INPUT", "IDSS must be > 0 mA.")
    if vp_v >= 0:
        return ValidationResult(
            False,
            "INVALID_INPUT",
            "VP must be < 0 V for an N-channel JFET in this lab convention.",
        )
    return ValidationResult(True, "VALID", "Parameters are valid.")


def validate_vgs(vgs_v: float, vp_v: float) -> ValidationResult:
    if vp_v >= 0:
        return ValidationResult(False, "INVALID_INPUT", "VP must be < 0 V.")
    if vgs_v > 0:
        return ValidationResult(
            False,
            "OUT_OF_SCOPE",
            "VGS > 0 V is outside this lab scope (Shockley transfer/self-bias model).",
        )
    # VGS <= VP is cutoff (still a valid operating statement, not an input error)
    return ValidationResult(True, "VALID", "VGS is within model input range.")


def shockley_id_ma(vgs_v: float, idss_ma: float, vp_v: float) -> tuple[float, str, str]:
    """Return (ID_mA, status, message) for N-channel JFET transfer model."""
    p = validate_jfet_params(idss_ma, vp_v)
    if not p.ok:
        return (float("nan"), p.status, p.message)

    v = validate_vgs(vgs_v, vp_v)
    if not v.ok:
        return (float("nan"), v.status, v.message)

    if vgs_v <= vp_v:
        return (0.0, "CUTOFF", "VGS <= VP, JFET is at/below cutoff (ID ≈ 0 mA).")

    # Shockley equation (valid in VP < VGS <= 0): ID = IDSS * (1 - VGS/VP)^2
    id_ma = idss_ma * (1.0 - (vgs_v / vp_v)) ** 2
    return (id_ma, "VALID", "Calculated using Shockley equation.")


def generate_transfer_curve(
    idss_ma: float,
    vp_v: float,
    vgs_start_v: float | None = None,
    vgs_stop_v: float = 0.0,
    step_v: float = 0.1,
) -> list[dict[str, float | str]]:
    """Generate transfer-curve points from vgs_start (default VP) to vgs_stop."""
    p = validate_jfet_params(idss_ma, vp_v)
    if not p.ok:
        raise ValueError(p.message)

    start = vp_v if vgs_start_v is None else vgs_start_v
    if step_v <= 0:
        raise ValueError("step_v must be > 0.")
    if start > vgs_stop_v:
        raise ValueError("vgs_start_v must be <= vgs_stop_v.")

    points: list[dict[str, float | str]] = []
    vgs = start
    # loop with epsilon to include endpoint despite float rounding
    while vgs <= vgs_stop_v + 1e-9:
        vgs_r = round(vgs, 6)
        id_ma, status, _ = shockley_id_ma(vgs_r, idss_ma, vp_v)
        points.append({"VGS_V": vgs_r, "ID_mA": round(id_ma, 6), "status": status})
        vgs += step_v
    return points
