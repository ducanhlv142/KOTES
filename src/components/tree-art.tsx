// Hoạ tiết vẽ bằng SVG cho các kiểu cây gia phả: rồng chầu, mặt trống đồng, mây, sen, cây đa. Toàn bộ là
// hình tự vẽ, sinh từ công thức nên không cần tải ảnh và phóng to bao nhiêu cũng nét.

const n = (v: number) => Math.round(v * 10) / 10;
const TAU = Math.PI * 2;

/** Số ngẫu nhiên cố định theo hạt giống: máy chủ và trình duyệt vẽ ra y hệt nhau. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// ───── Rồng ─────

/** Sống lưng rồng: uốn sóng, đuôi nhỏ dần, cổ vươn lên. t = 0 ở đuôi, 1 ở cổ. */
function spine(t: number) {
  const x = 26 + t * 226;
  const y = 100 - 27 * Math.sin(t * Math.PI * 4.1 + 0.2) * (0.4 + 0.5 * t) - 22 * t * t;
  return { x, y };
}
const girth = (t: number) =>
  1.6 + 11.5 * Math.sin(Math.min(1, t * 1.2 + 0.04) * Math.PI * 0.5) - 2.5 * t ** 6;

function along(t: number, side: number) {
  const a = spine(Math.max(0, t - 0.004));
  const b = spine(Math.min(1, t + 0.004));
  const p = spine(t);
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = (b.y - a.y) / len;
  const ny = -(b.x - a.x) / len;
  return { x: p.x + nx * side, y: p.y + ny * side, nx, ny, tx: -ny, ty: nx };
}

const STEPS = 70;
const DRAGON_BODY = (() => {
  const top: string[] = [];
  const bottom: string[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const w = girth(t);
    const a = along(t, w);
    const b = along(t, -w);
    top.push(`${n(a.x)} ${n(a.y)}`);
    bottom.unshift(`${n(b.x)} ${n(b.y)}`);
  }
  return `M${top.join("L")}L${bottom.join("L")}Z`;
})();
const DRAGON_FINS = Array.from({ length: 30 }, (_, i) => {
  const t = 0.05 + (i / 30) * 0.93;
  const w = girth(t);
  const a = along(t, w - 1);
  const b = along(Math.min(1, t + 0.026), w - 1);
  const h = 4 + 6 * Math.sin(t * Math.PI);
  // Vây ngả về phía đuôi như bị gió thổi.
  const tip = { x: a.x + a.nx * h - a.tx * 5, y: a.y + a.ny * h - a.ty * 5 };
  return `M${n(a.x)} ${n(a.y)}Q${n(a.x + a.nx * h * 0.3)} ${n(a.y + a.ny * h * 0.3)} ${n(tip.x)} ${n(tip.y)}Q${n(b.x + b.nx * h * 0.6)} ${n(b.y + b.ny * h * 0.6)} ${n(b.x)} ${n(b.y)}Z`;
}).join("");
const DRAGON_SCALES = Array.from({ length: 40 }, (_, i) => {
  const t = 0.1 + (i / 40) * 0.87;
  const w = girth(t);
  return [0.55, 0.05]
    .map((k, row) => {
      const p = along(t + (row ? 0.011 : 0), w * k);
      const r = w * 0.3;
      return `M${n(p.x + p.nx * r)} ${n(p.y + p.ny * r)}Q${n(p.x + p.tx * r * 1.5)} ${n(p.y + p.ty * r * 1.5)} ${n(p.x - p.nx * r)} ${n(p.y - p.ny * r)}`;
    })
    .join("");
}).join("");
const DRAGON_BELLY = (() => {
  const pts: string[] = [];
  for (let i = 6; i <= STEPS; i++) {
    const p = along(i / STEPS, -girth(i / STEPS) * 0.42);
    pts.push(`${n(p.x)} ${n(p.y)}`);
  }
  return `M${pts.join("L")}`;
})();

function Leg({ t, flip = false }: { t: number; flip?: boolean }) {
  const p = along(t, -girth(t) * 0.7);
  return (
    <g transform={`translate(${n(p.x)} ${n(p.y)}) scale(${flip ? -1 : 1} 1)`}>
      <path d="M-7 -4C-9 6 -5 12 2 14C6 15 8 18 9 22L14 20C14 14 11 9 5 6C4 2 4 -2 5 -5Z" />
      <path d="M9 21C14 18 20 19 23 23C18 22 15 23 13 25C18 26 21 29 21 33C17 29 13 28 10 28C12 31 12 35 9 38C9 33 7 30 4 28C1 27 -2 28 -4 31C-4 25 2 21 9 21Z" />
    </g>
  );
}

/** Rồng nhìn sang phải. Khung vẽ 340×170, đầu ở góc trên bên phải. */
export function Dragon({
  body,
  detail,
  className,
  ...at
}: {
  body: string;
  detail: string;
  className?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}) {
  const neck = spine(1);
  return (
    <svg viewBox="0 0 340 170" className={className} overflow="visible" {...at}>
      <g fill={body} stroke={detail} strokeWidth={0.8} strokeLinejoin="round">
        {/* Đuôi như ngọn lửa */}
        <g transform={`translate(${n(spine(0).x)} ${n(spine(0).y)})`}>
          <path d="M10 -3C-2 -14 -16 -14 -26 -6C-17 -8 -11 -6 -8 -2C-16 -4 -25 0 -29 9C-20 3 -13 3 -8 5C-13 8 -16 14 -14 22C-8 13 0 8 10 5Z" />
        </g>
        <Leg t={0.36} />
        <Leg t={0.72} flip />
        <path d={DRAGON_FINS} />
        <path d={DRAGON_BODY} />
        <Leg t={0.52} flip />
        <Leg t={0.9} />
      </g>
      <path d={DRAGON_SCALES} fill="none" stroke={detail} strokeWidth={0.9} opacity={0.75} />
      <path d={DRAGON_BELLY} fill="none" stroke={detail} strokeWidth={0.9} opacity={0.75} />
      <g
        transform={`translate(${n(neck.x - 10)} ${n(neck.y - 41)})`}
        fill={body}
        stroke={detail}
        strokeWidth={0.8}
        strokeLinejoin="round"
      >
        {/* Sừng hươu */}
        <path d="M30 17C27 4 16 -8 -2 -14C2 -9 4 -5 4 -1C-2 -4 -9 -4 -15 -1C-6 0 2 5 8 11L20 24Z" />
        {/* Bờm nhiều lớp, bay ngược */}
        <path d="M20 22C4 6 -14 0 -36 4C-24 7 -16 11 -12 17C-26 13 -42 17 -52 28C-38 24 -28 26 -20 31C-34 31 -46 38 -50 51C-39 43 -28 42 -18 46C-27 50 -33 58 -32 69C-22 58 -10 55 2 56C-3 61 -5 68 -2 76C5 66 14 62 24 60Z" />
        <path
          d="M-12 17C-2 18 6 23 11 30M-20 31C-8 30 2 34 9 40M-18 46C-8 43 2 45 10 50"
          fill="none"
        />
        {/* Đầu dài, mõm hếch, miệng há */}
        <path d="M8 34C11 22 20 15 31 15C39 15 45 20 53 20C60 20 63 11 72 11C82 11 86 21 80 27C74 32 64 30 55 34C49 37 45 41 43 45C51 49 61 46 69 42C75 40 78 46 73 50C62 59 46 62 34 58C25 62 13 56 9 46C7 42 7 38 8 34Z" />
        {/* Má xoáy */}
        <path
          d="M22 50C16 48 14 41 19 37C24 34 29 38 27 42C26 44 23 44 23 42"
          fill="none"
          strokeWidth={1.3}
        />
        <path
          d="M56 34L59 41L62 32Z M66 31L68 37L71 29Z M53 47L56 41L59 47Z M64 44L66 39L68 42Z"
          fill={detail}
          stroke="none"
        />
        <path d="M45 45C53 40 60 43 67 37C71 34 74 36 73 39" fill="none" strokeWidth={1.8} />
        {/* Râu cằm */}
        <path d="M30 58C28 67 22 74 12 77C23 79 33 74 38 66C38 73 35 79 30 84C42 80 49 71 49 60Z" />
        {/* Mắt xếch, mày lửa */}
        <path d="M31 28C34 22 41 22 45 26C41 30 35 31 31 28Z" fill={detail} />
        <circle cx={38.5} cy={26} r={1.7} fill={body} stroke="none" />
        <path d="M24 24C26 14 36 8 48 14C44 14 42 16 41 18C36 17 30 19 28 25Z" />
        <path d="M70 18C73 15 78 17 77 21C76 23 73 22 74 20" fill="none" />
      </g>
      {/* Râu dài */}
      <g
        transform={`translate(${n(neck.x - 10)} ${n(neck.y - 41)})`}
        fill="none"
        stroke={body}
        strokeWidth={2.2}
        strokeLinecap="round"
      >
        <path d="M76 13C92 8 100 -6 92 -16C86 -22 78 -16 82 -10" />
        <path d="M72 31C88 36 100 48 96 62C92 70 83 66 87 59" />
      </g>
    </svg>
  );
}

/** Mặt nguyệt có lửa, đặt giữa đôi rồng. */
export function FlamingPearl({
  x,
  y,
  r,
  fill,
  core,
}: {
  x: number;
  y: number;
  r: number;
  fill: string;
  core: string;
}) {
  const flames = Array.from({ length: 9 }, (_, i) => {
    const a = -Math.PI / 2 + ((i - 4) / 4) * 1.9;
    const long = r * (i === 4 ? 2.5 : 2.1 - Math.abs(i - 4) * 0.16);
    const p = (ang: number, rad: number) =>
      `${n(x + Math.cos(ang) * rad)} ${n(y + Math.sin(ang) * rad)}`;
    return `M${p(a - 0.27, r * 1.02)}Q${p(a - 0.2, long * 0.8)} ${p(a + 0.1, long)}Q${p(a + 0.12, long * 0.68)} ${p(a + 0.27, r * 1.02)}Z`;
  }).join("");
  return (
    <g>
      <path d={flames} fill={fill} opacity={0.9} />
      <circle cx={x} cy={y} r={r * 1.12} fill={fill} />
      <circle cx={x} cy={y} r={r * 0.86} fill={core} />
      <circle cx={x} cy={y} r={r * 0.62} fill="none" stroke={fill} strokeWidth={r * 0.09} />
      <circle cx={x} cy={y} r={r * 0.28} fill={fill} />
    </g>
  );
}

// ───── Mặt trống đồng ─────

const ring = (count: number, draw: (a: number, step: number) => string) =>
  Array.from({ length: count }, (_, i) => draw((i / count) * TAU, TAU / count)).join("");
const polar = (a: number, r: number) => `${n(Math.cos(a) * r)} ${n(Math.sin(a) * r)}`;

const DRUM_STAR = `M${Array.from({ length: 28 }, (_, i) => polar((i / 28) * TAU - Math.PI / 2, i % 2 ? 26 : 74)).join("L")}Z`;
const DRUM_TEETH = [100, 226, 244]
  .map((r) =>
    ring(
      r < 150 ? 48 : 96,
      (a, s) => `M${polar(a, r)}L${polar(a + s / 2, r + 11)}L${polar(a + s, r)}Z`,
    ),
  )
  .join("");
const DRUM_CIRCLES = [121, 212].map((r) => ({
  r,
  dots: Array.from({ length: r < 150 ? 36 : 64 }, (_, i, l = r < 150 ? 36 : 64) => (i / l) * TAU),
}));
/** Chim Lạc bay ngược chiều kim đồng hồ, cách điệu. */
export const LAC_BIRD =
  "M34 -3C26 -6 18 -5 12 -2C8 -10 -2 -19 -16 -22C-10 -14 -8 -8 -8 -3C-16 -3 -26 0 -36 6C-24 5 -14 5 -6 5C-10 10 -16 14 -24 16C-10 18 4 13 13 5C20 4 27 1 34 -3Z";

/** Bán kính vẽ 270. */
export function BronzeDrum({
  x,
  y,
  r,
  color,
  opacity,
}: {
  x: number;
  y: number;
  r: number;
  color: string;
  opacity: number;
}) {
  return (
    <g
      transform={`translate(${n(x)} ${n(y)}) scale(${n((r / 270) * 100) / 100})`}
      opacity={opacity}
    >
      <path d={DRUM_STAR} fill={color} />
      <g fill="none" stroke={color} strokeWidth={2}>
        {[82, 94, 114, 130, 136, 198, 204, 220, 240, 259, 268].map((c) => (
          <circle key={c} r={c} />
        ))}
      </g>
      <path d={DRUM_TEETH} fill={color} />
      {DRUM_CIRCLES.map((c) =>
        c.dots.map((a, i) => (
          <circle
            key={`${c.r}-${i}`}
            cx={n(Math.cos(a) * c.r)}
            cy={n(Math.sin(a) * c.r)}
            r={5}
            fill="none"
            stroke={color}
            strokeWidth={1.8}
          />
        )),
      )}
      {Array.from({ length: 14 }, (_, i) => (
        <path
          key={i}
          d={LAC_BIRD}
          fill={color}
          transform={`rotate(${n((i / 14) * 360)}) translate(0 -167)`}
        />
      ))}
    </g>
  );
}

// ───── Mây, viền triện ─────

/** Đám mây cuộn kiểu chạm gỗ, rộng 120. */
export const CLOUD =
  "M4 40C-4 30 6 20 16 25C15 12 32 6 39 17C45 4 66 5 68 20C80 13 94 22 89 34C100 31 112 38 118 46C100 42 84 46 70 46C48 47 24 48 4 40Z";
export const CLOUD_CURLS =
  "M16 25C24 28 24 37 17 38C12 38 11 32 16 32M39 17C49 21 49 34 40 35C34 35 33 28 38 27M68 20C76 25 75 37 67 37C61 37 61 30 66 30";

/** Viền chữ triện chạy quanh khung. `id` để không trùng pattern giữa các hình. */
export function MeanderFrame({
  x,
  y,
  w,
  h,
  color,
  id,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  id: string;
}) {
  const u = 28;
  // Ô hoa văn chia hết chiều dài để góc không bị cụt.
  const cols = Math.max(1, Math.round((w - u * 2) / u));
  const rows = Math.max(1, Math.round((h - u * 2) / u));
  const cw = (w - u * 2) / cols;
  const rh = (h - u * 2) / rows;
  const key = "M0 24H24V4H6V18H17V11H12";
  const corner = "M3 25V3H25V25H9V9H19V19H14V14";
  const strip = (pid: string, sx: number, sy: number, rotate: number, px: number, py: number) => (
    <pattern
      id={pid}
      width={sx}
      height={sy}
      patternUnits="userSpaceOnUse"
      patternTransform={`translate(${n(px)} ${n(py)})`}
    >
      <path
        d={key}
        transform={
          rotate
            ? `rotate(${rotate} 14 14) scale(${rotate % 180 ? sy / u : sx / u} 1)`
            : `scale(${sx / u} 1)`
        }
        fill="none"
        stroke={color}
        strokeWidth={2.4}
      />
    </pattern>
  );
  return (
    <g>
      <defs>
        {strip(`${id}-t`, cw, u, 0, x + u, y)}
        {strip(`${id}-l`, u, rh, 270, x, y + u)}
      </defs>
      {[y, y + h - u].map((yy) => (
        <g key={yy} transform={yy === y ? undefined : `translate(0 ${n(2 * y + h)}) scale(1 -1)`}>
          <rect x={x + u} y={y} width={w - u * 2} height={u} fill={`url(#${id}-t)`} />
        </g>
      ))}
      {[0, 1].map((side) => (
        <g key={side} transform={side ? `translate(${n(2 * x + w)} 0) scale(-1 1)` : undefined}>
          <rect x={x} y={y + u} width={u} height={h - u * 2} fill={`url(#${id}-l)`} />
        </g>
      ))}
      {[
        [x, y, 1, 1],
        [x + w, y, -1, 1],
        [x, y + h, 1, -1],
        [x + w, y + h, -1, -1],
      ].map(([cx, cy, sx, sy]) => (
        <path
          key={`${sx}${sy}`}
          d={corner}
          transform={`translate(${n(cx)} ${n(cy)}) scale(${sx} ${sy})`}
          fill="none"
          stroke={color}
          strokeWidth={2.4}
        />
      ))}
    </g>
  );
}

// ───── Sen ─────

const petal = (w: number, h: number) =>
  `M0 0C${-w} ${n(-h * 0.35)} ${n(-w * 0.75)} ${n(-h * 0.8)} 0 ${-h}C${n(w * 0.75)} ${n(-h * 0.8)} ${w} ${n(-h * 0.35)} 0 0Z`;

/** Hoa sen nở, gốc toạ độ ở cuống. */
export function LotusFlower({
  x,
  y,
  s = 1,
  tint = "#f3a6bd",
}: {
  x: number;
  y: number;
  s?: number;
  tint?: string;
}) {
  const layer = (angles: number[], w: number, h: number, fill: string, k: string) =>
    angles.map((a) => (
      <path
        key={`${k}${a}`}
        d={petal(w, h)}
        transform={`rotate(${a})`}
        fill={fill}
        stroke="#fff"
        strokeOpacity={0.55}
        strokeWidth={0.8}
      />
    ));
  return (
    <g transform={`translate(${n(x)} ${n(y)}) scale(${s})`}>
      {layer([-74, 74], 11, 46, `color-mix(in srgb, ${tint} 82%, #b8476b)`, "a")}
      {layer([-50, 50], 13, 54, tint, "b")}
      {layer([-26, 26], 14, 60, `color-mix(in srgb, ${tint} 84%, #fff)`, "c")}
      {layer([0], 15, 63, `color-mix(in srgb, ${tint} 62%, #fff)`, "d")}
      {layer([-62, 62, -14, 14], 10, 30, `color-mix(in srgb, ${tint} 72%, #fff)`, "e")}
    </g>
  );
}

export function LotusLeaf({
  x,
  y,
  s = 1,
  fill,
  vein,
}: {
  x: number;
  y: number;
  s?: number;
  fill: string;
  vein: string;
}) {
  return (
    <g transform={`translate(${n(x)} ${n(y)}) scale(${s})`}>
      <path
        d="M-62 0C-58 -20 -26 -26 2 -24C34 -24 62 -14 62 2C58 18 28 24 -2 22C-34 22 -62 14 -62 0Z"
        fill={fill}
      />
      <path
        d="M0 -2L-54 -4M0 -2L-38 14M0 -2L-6 21M0 -2L30 17M0 -2L56 2M0 -2L36 -17M0 -2L4 -23M0 -2L-32 -18"
        stroke={vein}
        strokeWidth={1.4}
        opacity={0.55}
      />
    </g>
  );
}

/** Dãy núi mềm, lấp từ đường núi xuống đáy khung. */
export function ridge(
  x: number,
  w: number,
  base: number,
  height: number,
  peaks: number,
  seed: number,
  bottom: number,
) {
  const rnd = seeded(seed);
  const step = w / peaks;
  let d = `M${n(x)} ${n(bottom)}V${n(base)}`;
  for (let i = 0; i < peaks; i++) {
    const left = x + i * step;
    const top = base - height * (0.45 + rnd() * 0.55);
    const low = base - height * rnd() * 0.16;
    d += `C${n(left + step * 0.28)} ${n(base - height * 0.1)} ${n(left + step * 0.3)} ${n(top)} ${n(left + step * 0.5)} ${n(top)}S${n(left + step * 0.76)} ${n(low)} ${n(left + step)} ${n(low)}`;
  }
  return `${d}V${n(bottom)}Z`;
}

// ───── Cây đa ─────

/** Một cụm lá: viền là nhiều vòm nhỏ nối nhau. */
function clump(cx: number, cy: number, rx: number, ry: number, rnd: () => number) {
  const bumps = 11;
  const at = (i: number, k: number) => {
    const a = (i / bumps) * TAU;
    return `${n(cx + Math.cos(a) * rx * k)} ${n(cy + Math.sin(a) * ry * k)}`;
  };
  let d = `M${at(0, 0.94)}`;
  for (let i = 0; i < bumps; i++) d += `Q${at(i + 0.5, 1.18 + rnd() * 0.16)} ${at(i + 1, 0.94)}`;
  return `${d}Z`;
}

/** Tán lá: nhiều cụm chồng nhau, vòm ở giữa, thưa dần ra hai bên. Cụm trên cao vẽ trước. */
export function canopy(x: number, y: number, w: number, h: number, seed: number) {
  const rnd = seeded(seed);
  const count = Math.min(120, Math.round((w * h) / 9000) + 30);
  return Array.from({ length: count }, () => {
    const u = rnd();
    const edge = Math.sqrt(1 - (2 * u - 1) ** 2);
    const v = rnd();
    const rx = 46 + rnd() * 48;
    return {
      cx: x + u * w,
      cy: y + h * (1 - edge) * 0.5 + v * h * edge * 0.95,
      rx,
      ry: rx * (0.62 + rnd() * 0.2),
      tone: Math.floor(rnd() * 3),
    };
  })
    .sort((a, b) => b.cy - a.cy)
    .map((c) => ({ d: clump(c.cx, c.cy, c.rx, c.ry, rnd), tone: c.tone }));
}

/** Thân đa nhiều gốc phụ, rễ bạnh. (x, top) là chỗ thân chạm người đời 1, ground là mặt đất. */
export function trunk(x: number, top: number, ground: number, half: number) {
  const h = ground - top;
  return (
    `M${n(x - half)} ${n(top)}C${n(x - half * 0.7)} ${n(top + h * 0.45)} ${n(x - half * 0.8)} ${n(top + h * 0.7)} ${n(x - half * 2.9)} ${n(ground + 10)}` +
    `C${n(x - half * 1.7)} ${n(ground - 2)} ${n(x - half * 1.4)} ${n(ground)} ${n(x - half * 1.1)} ${n(ground + 20)}` +
    `C${n(x - half * 0.7)} ${n(ground + 2)} ${n(x - half * 0.4)} ${n(ground + 2)} ${n(x)} ${n(ground + 26)}` +
    `C${n(x + half * 0.4)} ${n(ground + 2)} ${n(x + half * 0.7)} ${n(ground + 2)} ${n(x + half * 1.2)} ${n(ground + 18)}` +
    `C${n(x + half * 1.5)} ${n(ground)} ${n(x + half * 1.8)} ${n(ground - 2)} ${n(x + half * 3)} ${n(ground + 8)}` +
    `C${n(x + half * 0.8)} ${n(top + h * 0.7)} ${n(x + half * 0.7)} ${n(top + h * 0.45)} ${n(x + half)} ${n(top)}Z`
  );
}

/** Lá đơn dài 22, cuống ở gốc toạ độ, hướng lên trên. */
export const LEAF = "M0 0C-9 -6 -9 -16 0 -24C9 -16 9 -6 0 0Z";
