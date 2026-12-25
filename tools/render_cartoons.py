# Cartoon panels (xkcd-style, matplotlib) for the book/workbook — FOSS pipeline.
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Ellipse, FancyArrowPatch

OUT = "/home/z/my-project/repo/website/public/content/assets"
INK = "#1F2937"
ACC = "#2563EB"
WARM = "#B45309"

plt.xkcd(scale=1.1, length=110)

def box(ax, x, y, w, h, fc="#FFFFFF", ec=INK, lw=2):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02", fc=fc, ec=ec, lw=lw))

def speech(ax, x, y, w, h, text, fs=15):
    ax.add_patch(Ellipse((x + w / 2, y + h / 2), w, h, fc="#FFFFFF", ec=INK, lw=2, zorder=4))
    ax.text(x + w / 2, y + h / 2, text, ha="center", va="center", fontsize=fs, zorder=5, color=INK)
    return (x + w / 2, y)

def stick(ax, x, y, s=1.0, color=INK):
    # head, body, arms, legs — a simple walking figure
    ax.add_patch(Ellipse((x, y + 1.55 * s), 0.42 * s, 0.5 * s, fc=color, ec=color))
    ax.plot([x, x], [y + 1.28 * s, y + 0.55 * s], color=color, lw=2.6)
    ax.plot([x - 0.4 * s, x, x + 0.42 * s], [y + 1.05 * s, y + 0.95 * s, y + 0.7 * s], color=color, lw=2.2)
    ax.plot([x, x - 0.3 * s], [y + 0.55 * s, y - 0.05 * s], color=color, lw=2.2)
    ax.plot([x, x + 0.32 * s], [y + 0.55 * s, y - 0.05 * s], color=color, lw=2.2)
    return x

def frame(w=10.4, h=5.2):
    fig, ax = plt.subplots(figsize=(w, h), constrained_layout=True)
    ax.set_xlim(0, 10.4); ax.set_ylim(-0.3, 5.0); ax.axis("off")
    ax.axhline(0.15, color=INK, lw=1.5)
    return fig, ax

# ── Cartoon 1: the hydration tax ─────────────────────────────────────────────
fig, ax = frame()
box(ax, 7.6, 1.6, 2.3, 2.2, fc="#EFF6FF", ec=ACC)          # the house (target UI)
ax.text(8.75, 3.42, "one tiny badge", ha="center", fontsize=14, color=ACC)
ax.text(8.75, 2.9, "(a number that must animate)", ha="center", fontsize=11, color="#64748B")
box(ax, 0.35, 0.35, 3.3, 2.9, fc="#FFF7ED", ec=WARM)       # the crate
ax.text(2.0, 2.72, "1.2 MB of JavaScript", ha="center", fontsize=15, color=WARM, weight="bold")
ax.text(2.0, 2.2, "charts library · animation kit", ha="center", fontsize=12, color="#64748B")
ax.text(2.0, 1.8, "framework runtime · 40 dependencies", ha="center", fontsize=12, color="#64748B")
ax.text(2.0, 1.4, "to render one badge", ha="center", fontsize=12, color="#64748B")
stick(ax, 5.2, 0.35)
ax.plot([3.75, 5.0], [1.5, 1.0], color=WARM, lw=3)         # rope pulling crate
s = speech(ax, 3.3, 3.5, 3.6, 1.15, "wait — the badge only needs to tick on the server", fs=13)
ax.plot([5.1, 5.35], [3.5, 2.1], color=INK, lw=1.6, zorder=1)
ax.set_title("Fig. — The hydration tax: shipping the whole toolbox to hang one picture", fontsize=15)
fig.savefig(f"{OUT}/cartoon-hydration.png", dpi=200); plt.close(fig)

# ── Cartoon 2: cache invalidation ────────────────────────────────────────────
fig, ax = frame()
box(ax, 0.5, 1.5, 4.6, 2.6, fc="#FFFFFF", ec=INK)          # whiteboard
ax.text(2.8, 3.72, "TWO HARD THINGS", ha="center", fontsize=15, weight="bold", color=INK)
ax.text(2.8, 3.25, "1. naming things", ha="center", fontsize=13, color="#64748B")
ax.text(2.8, 2.82, "2. cache invalidation", ha="center", fontsize=13, color=WARM)
ax.text(2.8, 2.15, "off-by-one errors", ha="center", fontsize=13, color="#64748B")
ax.plot([1.0, 4.6], [2.35, 2.35], color=WARM, lw=2.5)      # crossing out item 3
stick(ax, 7.6, 0.35)
s = speech(ax, 6.3, 3.3, 3.7, 1.3, "updateTag('events') —\nthe action owns its invalidation", fs=12.5)
ax.plot([7.5, 7.75], [3.3, 2.1], color=INK, lw=1.6, zorder=1)
ax.text(7.6, -0.12, "ok, maybe just one hard thing left", ha="center", fontsize=12, color="#64748B")
ax.set_title("Fig. — Cache invalidation is part of the mutation, not an afterthought", fontsize=15)
fig.savefig(f"{OUT}/cartoon-cache.png", dpi=200); plt.close(fig)

# ── Cartoon 3: the server-first restaurant ───────────────────────────────────
fig, ax = frame()
box(ax, 0.5, 0.6, 3.2, 3.4, fc="#EFF6FF", ec=ACC)          # kitchen (server)
ax.text(2.1, 3.62, "SERVER — the kitchen", ha="center", fontsize=14, color=ACC, weight="bold")
ax.text(2.1, 3.05, "data fetch · auth · business rules", ha="center", fontsize=11.5, color="#475569")
ax.text(2.1, 2.6, "rendering · caching", ha="center", fontsize=11.5, color="#475569")
box(ax, 6.7, 0.6, 3.2, 3.4, fc="#F0FDF4", ec="#047857")    # table (browser)
ax.text(8.3, 3.62, "BROWSER — the table", ha="center", fontsize=14, color="#047857", weight="bold")
ax.text(8.3, 3.05, "display the dish", ha="center", fontsize=11.5, color="#475569")
ax.text(8.3, 2.6, "interact where it counts", ha="center", fontsize=11.5, color="#475569")
ax.annotate("", xy=(6.6, 1.9), xytext=(3.8, 1.9), arrowprops=dict(arrowstyle="-|>", lw=2.4, color=INK))
ax.text(5.2, 2.05, "finished plate (HTML + RSC payload)", ha="center", fontsize=11.5, color=INK)
ax.text(5.2, 1.55, "not the raw ingredients, not the stove", ha="center", fontsize=11, color="#64748B")
stick(ax, 5.2, 0.3, s=0.8)
ax.set_title("Fig. — Server-first, explained by lunch: the browser eats, the kitchen cooks", fontsize=15)
fig.savefig(f"{OUT}/cartoon-serverfirst.png", dpi=200); plt.close(fig)

print("cartoons done")
