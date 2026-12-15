"""CLI entry point for Lab05_beforeAi JFET analyzer.

Runs:
1) Transfer characteristic (Shockley) and saves plot
2) Self-bias Q-point calculation (example case + low-VDD warning case)
"""

from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt

from jfet_model import generate_transfer_curve, shockley_id_ma, validate_jfet_params
from self_bias import solve_self_bias


def print_transfer_table(idss_ma: float, vp_v: float, sample_vgs: list[float]) -> None:
    print("=== Transfer Characteristic (Shockley) ===")
    print(f"Given: IDSS = {idss_ma} mA, VP = {vp_v} V")
    print("VGS (V) | ID (mA) | Status")
    print("--------|---------|-------")
    for vgs in sample_vgs:
        id_ma, status, _ = shockley_id_ma(vgs, idss_ma, vp_v)
        print(f"{vgs:7.2f} | {id_ma:7.4f} | {status}")
    print()


def plot_transfer_curve(
    points: list[dict[str, float | str]],
    output_path: Path,
    idss_ma: float,
    vp_v: float,
    q_point: tuple[float, float] | None = None,
) -> None:
    vgs = [float(p["VGS_V"]) for p in points]
    ids = [float(p["ID_mA"]) for p in points]

    plt.figure(figsize=(7, 4.5))
    plt.plot(vgs, ids, marker="o", linewidth=1.8, markersize=3.5, label="Shockley model")
    plt.axhline(0, color="gray", linewidth=0.8)
    plt.axvline(0, color="gray", linewidth=0.8)

    if q_point is not None:
        q_vgs, q_id = q_point
        plt.plot(q_vgs, q_id, marker="o", color="#a65a2c", markersize=9, zorder=5, label="Q point (J4)")
        plt.axvline(q_vgs, color="#a65a2c", linestyle="--", linewidth=1.2, alpha=0.7)
        plt.axhline(q_id, color="#a65a2c", linestyle="--", linewidth=1.2, alpha=0.7)
        plt.annotate(
            f"Q ({q_vgs:.1f} V, {q_id:.1f} mA)",
            xy=(q_vgs, q_id),
            xytext=(q_vgs + 0.45, q_id + 1.0),
            arrowprops=dict(arrowstyle="->", color="#a65a2c"),
            color="#815025",
            fontsize=10,
        )

    plt.title(f"N-channel JFET Transfer Curve (IDSS={idss_ma} mA, VP={vp_v} V)")
    plt.xlabel("VGS (V)")
    plt.ylabel("ID (mA)")
    plt.grid(True, alpha=0.3)
    plt.legend()
    plt.tight_layout()
    output_path.parent.mkdir(parents=True, exist_ok=True)
    plt.savefig(output_path, dpi=160)
    plt.close()


def print_self_bias_case(title: str, vdd: float, rd: float, rs: float, idss: float, vp: float) -> None:
    print(f"=== {title} ===")
    print(f"Input: VDD={vdd} V, RD={rd} kOhm, RS={rs} kOhm, IDSS={idss} mA, VP={vp} V")
    result = solve_self_bias(vdd, rd, rs, idss, vp)
    if result.status == "VALID":
        print(f"IDQ  = {result.idq_ma:.6f} mA")
        print(f"VGSQ = {result.vgsq_v:.6f} V")
        print(f"VS   = {result.vs_v:.6f} V")
        print(f"VD   = {result.vd_v:.6f} V")
        print(f"VDS  = {result.vds_v:.6f} V")
        print(f"Region: {result.operating_region}")
        print(f"Status: {result.status} ({result.message})")
    else:
        print(f"Status: {result.status}")
        print(f"Message: {result.message}")
        if result.idq_ma is not None:
            print(
                "Computed (not reliable as valid Q-point): "
                f"IDQ={result.idq_ma:.6f} mA, VGSQ={result.vgsq_v:.6f} V, VDS={result.vds_v:.6f} V"
            )
    print()


def main() -> None:
    # Lab reference values (Step 5/6)
    idss_ma = 8.0
    vp_v = -4.0

    valid = validate_jfet_params(idss_ma, vp_v)
    if not valid.ok:
        raise SystemExit(valid.message)

    sample_vgs = [-4.0, -3.0, -2.0, -1.0, 0.0]
    print_transfer_table(idss_ma, vp_v, sample_vgs)

    points = generate_transfer_curve(idss_ma, vp_v, vgs_start_v=vp_v, vgs_stop_v=0.0, step_v=0.1)
    out = Path(__file__).resolve().parents[1] / "outputs" / "transfer_curve.png"

    # Mark only the physically valid J4 Q-point on the transfer curve.
    q4 = solve_self_bias(vdd_v=15.0, rd_kohm=2.0, rs_kohm=1.0, idss_ma=8.0, vp_v=-4.0)
    q_point = None
    if q4.status == "VALID" and q4.vgsq_v is not None and q4.idq_ma is not None:
        q_point = (q4.vgsq_v, q4.idq_ma)

    plot_transfer_curve(points, out, idss_ma, vp_v, q_point=q_point)
    print(f"Saved transfer curve plot: {out}")
    print()

    # Step 6 cases
    print_self_bias_case(
        "Self-Bias Q-point (J4 reference case)",
        vdd=15.0,
        rd=2.0,
        rs=1.0,
        idss=8.0,
        vp=-4.0,
    )
    print_self_bias_case(
        "Self-Bias Q-point (J5 low VDD warning case)",
        vdd=6.0,
        rd=2.0,
        rs=1.0,
        idss=8.0,
        vp=-4.0,
    )


if __name__ == "__main__":
    main()
