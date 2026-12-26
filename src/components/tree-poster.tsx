import type { CSSProperties, ReactNode } from "react";
import {
  BronzeDrum,
  canopy,
  CLOUD,
  CLOUD_CURLS,
  Dragon,
  FlamingPearl,
  LAC_BIRD,
  LotusFlower,
  LotusLeaf,
  MeanderFrame,
  ridge,
  trunk,
} from "@/components/tree-art";
import { titleX, type Box, type TreeLook } from "@/modules/people/looks";

export interface PosterText {
  /** "Gia phả" */
  caption: string;
  /** "Họ Lê" hoặc tên người dùng tự đặt. */
  title: string;
  /** Hai vế câu đối, vế nào đứng bên trái ghi trước. */
  verses: [string, string];
}

const DISPLAY = "var(--font-tree-title)";

/** Chữ dài thì nhỏ lại cho vừa bề ngang. */
const fitted = (text: string, room: number, max: number) =>
  Math.round(Math.min(max, room / Math.max(1, [...text].length * 0.52)));

function Cloud({
  x,
  y,
  s,
  fill,
  line,
  flip,
}: {
  x: number;
  y: number;
  s: number;
  fill: string;
  line: string;
  flip?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d={CLOUD} fill={fill} />
      <path d={CLOUD_CURLS} fill="none" stroke={line} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}

/** Tranh nền của cây: khung, tựa đề, hoạ tiết. Dùng chung cho cây thật và hình xem trước. */
export function TreePoster({
  look,
  box,
  text,
  root,
  id,
}: {
  look: TreeLook;
  box: Box;
  text: PosterText;
  /** Chỗ thân cây chạm người đời đầu (kiểu cội đa). */
  root: { x: number; y: number };
  id: string;
}) {
  const Look = { lacquer: Lacquer, paper: Paper, lotus: Lotus, banyan: Banyan, moon: Moon }[look];
  const shift = titleX(box, look, root.x) - (box.x + box.width / 2);
  return <Look box={box} text={text} root={root} id={id} shift={shift} />;
}

type Part = {
  box: Box;
  text: PosterText;
  root: { x: number; y: number };
  id: string;
  /** Độ lệch của tựa đề so với giữa tranh, để đứng trên đầu cụ tổ. */
  shift: number;
};

/** Từ bề ngang này trở lên thì cả màn hình rộng cũng không thấy hết tranh. */
const FAR = 2100;

/** Tựa đề nằm giữa tranh; khi chỉ nhìn được một góc thì dời về phía cụ tổ (globals.css). */
function Title({ w, shift, children }: { w: number; shift: number; children: ReactNode }) {
  return (
    <g
      className="tree-title"
      data-far={w > FAR ? "" : undefined}
      style={{ "--shift": `${Math.round(shift)}px` } as CSSProperties}
    >
      {children}
    </g>
  );
}

function Lacquer({ box: { x, y, width: w, height: h }, text, id, shift }: Part) {
  const cx = x + w / 2;
  const gold = `url(#${id}-gold)`;
  const board = { w: 600, h: 122, y: y + 172 };
  const verse = { w: 78, step: 58, y: y + 350 };
  return (
    <>
      <defs>
        <radialGradient id={`${id}-bg`} cx="50%" cy="32%" r="80%">
          <stop offset="0" stopColor="#a61b17" />
          <stop offset="0.62" stopColor="#861111" />
          <stop offset="1" stopColor="#5c0a0b" />
        </radialGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#fbe7a1" />
          <stop offset="0.45" stopColor="#e6b440" />
          <stop offset="1" stopColor="#b97a1c" />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={`url(#${id}-bg)`} />
      <BronzeDrum
        x={cx}
        y={y + h * 0.58}
        r={Math.min(w * 0.36, h * 0.36)}
        color="#f2c763"
        opacity={0.1}
      />
      <rect
        x={x + 10}
        y={y + 10}
        width={w - 20}
        height={h - 20}
        fill="none"
        stroke={gold}
        strokeWidth={3}
      />
      <MeanderFrame x={x + 20} y={y + 20} w={w - 40} h={h - 40} color="#d9a43a" id={`${id}-m`} />
      <rect
        x={x + 54}
        y={y + 54}
        width={w - 108}
        height={h - 108}
        fill="none"
        stroke="#d9a43a"
        strokeWidth={1.2}
      />
      <Title w={w} shift={shift}>
        {/* Lưỡng long chầu nguyệt */}
        <Dragon x={cx - 352} y={y + 34} width={310} height={155} body={gold} detail="#6a0d0d" />
        <g transform={`translate(${2 * cx} 0) scale(-1 1)`}>
          <Dragon x={cx - 352} y={y + 34} width={310} height={155} body={gold} detail="#6a0d0d" />
        </g>
        <FlamingPearl x={cx} y={y + 112} r={18} fill="#f3c653" core="#a4160f" />
        {/* Hoành phi */}
        <g>
          <path
            d={`M${cx - board.w / 2 - 26} ${board.y + board.h / 2}l26 -30v-31h${board.w}v31l26 30l-26 30v31h${-board.w}v-31Z`}
            fill="#4a0708"
            stroke={gold}
            strokeWidth={6}
            strokeLinejoin="round"
          />
          <rect
            x={cx - board.w / 2 + 12}
            y={board.y + 12}
            width={board.w - 24}
            height={board.h - 24}
            fill="#6d0c0d"
            stroke="#e6b440"
            strokeWidth={1.4}
          />
          {[-1, 1].map((k) => (
            <LotusFlower
              key={k}
              x={cx + k * (board.w / 2 - 34)}
              y={board.y + 84}
              s={0.62}
              tint="#e6b440"
            />
          ))}
        </g>
        <text
          x={cx}
          y={board.y + 38}
          textAnchor="middle"
          fontFamily={DISPLAY}
          fontSize={19}
          fill="#f0cd74"
        >
          {text.caption}
        </text>
        <text
          x={cx}
          y={board.y + 88}
          textAnchor="middle"
          fontFamily={DISPLAY}
          fontWeight={700}
          fontSize={fitted(text.title, 440, 46)}
          fill={gold}
        >
          {text.title}
        </text>
      </Title>
      {/* Câu đối */}
      {text.verses.map((v, side) => {
        const words = v.includes(" ") ? v.split(" ") : [...v];
        const len = words.length * verse.step + 56;
        const vx = side ? x + w - 80 - verse.w : x + 80;
        return (
          <g key={side}>
            <path
              d={`M${vx} ${verse.y + 16}q${verse.w / 2} -34 ${verse.w} 0v${len - 32}q${-verse.w / 2} 34 ${-verse.w} 0Z`}
              fill="#4a0708"
              stroke={gold}
              strokeWidth={4}
            />
            <path
              d={`M${vx + 8} ${verse.y + 22}q${verse.w / 2 - 8} -24 ${verse.w - 16} 0v${len - 44}q${-verse.w / 2 + 8} 24 ${-verse.w + 16} 0Z`}
              fill="none"
              stroke="#d9a43a"
              strokeWidth={1}
            />
            {words.map((word, i) => (
              <text
                key={i}
                x={vx + verse.w / 2}
                y={verse.y + 64 + i * verse.step}
                textAnchor="middle"
                fontFamily={DISPLAY}
                fontWeight={700}
                fontSize={27}
                fill="#f3cf72"
              >
                {word}
              </text>
            ))}
          </g>
        );
      })}
      {[-1, 1].map((k) => (
        <g key={k} opacity={0.8}>
          <Cloud
            x={cx + k * (w / 2 - 70)}
            y={y + h - 112}
            s={1.05}
            fill="#c98f2b"
            line="#7a1010"
            flip={k > 0}
          />
          <Cloud
            x={cx + k * (w / 2 - 170)}
            y={y + h - 96}
            s={0.72}
            fill="#a9701f"
            line="#7a1010"
            flip={k > 0}
          />
        </g>
      ))}
    </>
  );
}

function Paper({ box: { x, y, width: w, height: h }, text, id, shift }: Part) {
  const cx = x + w / 2;
  const s = { w: 560, h: 132, y: y + 92 };
  const ink = "#9c3b1b";
  return (
    <>
      <defs>
        <radialGradient id={`${id}-bg`} cx="50%" cy="42%" r="78%">
          <stop offset="0" stopColor="#fbf4d9" />
          <stop offset="0.7" stopColor="#f3e5b7" />
          <stop offset="1" stopColor="#dfc787" />
        </radialGradient>
        <linearGradient id={`${id}-roll`} x1="0" x2="1">
          <stop offset="0" stopColor="#b98a3f" />
          <stop offset="0.35" stopColor="#fbeec0" />
          <stop offset="1" stopColor="#a9762c" />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={3} fill={`url(#${id}-bg)`} />
      <BronzeDrum
        x={cx}
        y={y + h * 0.6}
        r={Math.min(w * 0.4, h * 0.36)}
        color="#a9661f"
        opacity={0.17}
      />
      <MeanderFrame x={x + 22} y={y + 22} w={w - 44} h={h - 44} color="#c0662a" id={`${id}-m`} />
      <rect
        x={x + 58}
        y={y + 58}
        width={w - 116}
        height={h - 116}
        fill="none"
        stroke="#c0662a"
        strokeWidth={1.2}
      />
      <Title w={w} shift={shift}>
        {[-1, 1].map((k) => (
          <g key={k}>
            <Cloud x={cx + k * 392} y={y + 96} s={0.95} fill="#e7b04d" line={ink} flip={k > 0} />
            <Cloud x={cx + k * 372} y={y + 168} s={0.7} fill="#efc873" line={ink} flip={k > 0} />
          </g>
        ))}
        {/* Cuốn thư mở */}
        <path
          d={`M${cx - s.w / 2} ${s.y + 8}Q${cx} ${s.y - 12} ${cx + s.w / 2} ${s.y + 8}V${s.y + s.h - 8}Q${cx} ${s.y + s.h - 28} ${cx - s.w / 2} ${s.y + s.h - 8}Z`}
          fill="#fffaf0"
          stroke={ink}
          strokeWidth={2.4}
        />
        {[-1, 1].map((k) => {
          const rx = cx + (k * s.w) / 2 - 15;
          return (
            <g key={k}>
              <rect x={rx + 10} y={s.y - 24} width={10} height={s.h + 48} rx={5} fill={ink} />
              <rect
                x={rx}
                y={s.y - 10}
                width={30}
                height={s.h + 20}
                rx={8}
                fill={`url(#${id}-roll)`}
                stroke={ink}
                strokeWidth={2}
              />
              <path
                d={`M${rx} ${s.y + 8}h30M${rx} ${s.y + s.h - 8}h30`}
                stroke={ink}
                strokeWidth={1.4}
              />
            </g>
          );
        })}
        <text
          x={cx}
          y={s.y + 34}
          textAnchor="middle"
          fontFamily={DISPLAY}
          fontSize={19}
          fill="#8a5a24"
        >
          {text.caption}
        </text>
        <text
          x={cx}
          y={s.y + 85}
          textAnchor="middle"
          fontFamily={DISPLAY}
          fontWeight={700}
          fontSize={fitted(text.title, 440, 48)}
          fill="#b3210f"
        >
          {text.title}
        </text>
      </Title>
    </>
  );
}

function Lotus({ box: { x, y, width: w, height: h }, text, id, shift }: Part) {
  const cx = x + w / 2;
  const bottom = y + h;
  const water = bottom - 92;
  const hills = Math.max(4, Math.round(w / 210));
  const flowers = Math.max(4, Math.round(w / 170));
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3f7ea" />
          <stop offset="0.55" stopColor="#dcefe3" />
          <stop offset="1" stopColor="#b5dac8" />
        </linearGradient>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fbfa5" />
          <stop offset="1" stopColor="#3b8267" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x={x} y={y} width={w} height={h} rx={14} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-bg)`} />
        <Title w={w} shift={shift}>
          <circle cx={cx} cy={y + 128} r={104} fill="#fbe3c0" opacity={0.75} />
          <circle cx={cx} cy={y + 128} r={84} fill="#fbd7a6" opacity={0.6} />
          {[
            [-330, 78, 0.8, -14],
            [-262, 122, 0.58, -8],
            [296, 70, 0.7, 10],
            [352, 128, 0.52, 6],
          ].map(([dx, dy, k, a]) => (
            <path
              key={dx}
              d={LAC_BIRD}
              fill="#4f8f78"
              opacity={0.6}
              transform={`translate(${cx + dx} ${y + dy}) rotate(${a}) scale(${dx < 0 ? k : -k} ${k})`}
            />
          ))}
        </Title>
        <path d={ridge(x, w, bottom - 170, 170, hills, 11, bottom)} fill="#b9dcca" />
        <path d={ridge(x, w, bottom - 128, 120, hills + 1, 29, bottom)} fill="#93c7b0" />
        <rect x={x} y={water} width={w} height={92} fill={`url(#${id}-water)`} />
        {Array.from({ length: flowers }, (_, i) => {
          const fx = x + ((i + 0.5) / flowers) * w + (i % 2 ? 22 : -18);
          const fy = bottom - 34 - (i % 3) * 13;
          return (
            <g key={i}>
              <LotusLeaf x={fx - 46} y={fy + 12} s={0.86} fill="#2f7a5c" vein="#a9d8c1" />
              <LotusLeaf x={fx + 50} y={fy + 20} s={0.7} fill="#3c8c6b" vein="#a9d8c1" />
              <path
                d={`M${fx} ${fy + 14}Q${fx + 4} ${fy - 10} ${fx} ${fy - 24}`}
                stroke="#2f7a5c"
                strokeWidth={4}
                fill="none"
              />
              <LotusFlower x={fx} y={fy - 20} s={i % 2 ? 0.78 : 1} />
            </g>
          );
        })}
      </g>
      <rect
        x={x + 12}
        y={y + 12}
        width={w - 24}
        height={h - 24}
        rx={10}
        fill="none"
        stroke="#2f7a5c"
        strokeOpacity={0.55}
        strokeWidth={1.6}
      />
      <rect
        x={x + 19}
        y={y + 19}
        width={w - 38}
        height={h - 38}
        rx={6}
        fill="none"
        stroke="#2f7a5c"
        strokeOpacity={0.3}
      />
      <Title w={w} shift={shift}>
        <text
          x={cx}
          y={y + 96}
          textAnchor="middle"
          fontFamily={DISPLAY}
          fontSize={20}
          fill="#2f6f57"
        >
          {text.caption}
        </text>
        <text
          x={cx}
          y={y + 150}
          textAnchor="middle"
          fontFamily={DISPLAY}
          fontWeight={700}
          fontSize={fitted(text.title, 620, 54)}
          fill="#17573f"
        >
          {text.title}
        </text>
        {[-1, 1].map((k) => (
          <path
            key={k}
            d={`M${cx + k * 18} ${y + 182}q${k * 70} -14 ${k * 150} 2`}
            stroke="#2f7a5c"
            strokeOpacity={0.6}
            strokeWidth={1.6}
            fill="none"
            strokeLinecap="round"
          />
        ))}
        <LotusFlower x={cx} y={y + 196} s={0.46} />
      </Title>
    </>
  );
}

function Banyan({ box: { x, y, width: w, height: h }, text, root, id }: Part) {
  const ground = y + h - 128;
  const crown = canopy(x + 20, y + 26, w - 40, Math.max(260, root.y - y - 210), 17);
  const stone = { w: 440, h: 158, y: y + h - 196 };
  const half = 30;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7f0d2" />
          <stop offset="0.6" stopColor="#f6e6b8" />
          <stop offset="1" stopColor="#efcf92" />
        </linearGradient>
        <linearGradient id={`${id}-trunk`} x1="0" x2="1">
          <stop offset="0" stopColor="#5d3c22" />
          <stop offset="0.45" stopColor="#946640" />
          <stop offset="1" stopColor="#573620" />
        </linearGradient>
        <linearGradient id={`${id}-stone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#aeb1a4" />
          <stop offset="1" stopColor="#7c8276" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <rect x={x} y={y} width={w} height={h} rx={14} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-bg)`} />
        <circle cx={x + w * 0.82} cy={ground - 120} r={74} fill="#fbd58c" opacity={0.7} />
        <path
          d={ridge(x, w, ground + 6, 120, Math.max(4, Math.round(w / 260)), 5, y + h)}
          fill="#dcc98c"
          opacity={0.7}
        />
        <g opacity={0.5}>
          {crown.map((c, i) => (
            <path
              key={i}
              d={c.d}
              fill={["#8fae62", "#a6c077", "#7b9d52"][c.tone]}
              stroke="#6c8c47"
              strokeOpacity={0.35}
            />
          ))}
        </g>
        <path
          d={`M${x} ${ground + 16}Q${root.x} ${ground - 22} ${x + w} ${ground + 18}V${y + h}H${x}Z`}
          fill="#8a9a4c"
        />
        <path
          d={`M${x} ${ground + 58}Q${root.x} ${ground + 22} ${x + w} ${ground + 62}V${y + h}H${x}Z`}
          fill="#6f8140"
        />
        {/* Rễ phụ buông từ cành */}
        {[-150, -112, -78, 74, 118, 146].map((dx, i) => (
          <path
            key={dx}
            d={`M${root.x + dx * 0.82} ${root.y - 24}q${i % 2 ? 9 : -9} ${(ground - root.y) / 2} ${dx * 0.18} ${ground - root.y + 30}`}
            stroke="#7d5735"
            strokeWidth={i % 2 ? 3.4 : 5}
            strokeOpacity={0.6}
            fill="none"
            strokeLinecap="round"
          />
        ))}
        <path d={trunk(root.x, root.y - 60, ground, half)} fill={`url(#${id}-trunk)`} />
        {[-0.5, -0.1, 0.35].map((k) => (
          <path
            key={k}
            d={`M${root.x + half * k} ${root.y - 40}C${root.x + half * k * 0.7} ${root.y + 40} ${root.x + half * k} ${ground - 50} ${root.x + half * k * 3} ${ground + 4}`}
            stroke="#3f2816"
            strokeOpacity={0.4}
            strokeWidth={2}
            fill="none"
          />
        ))}
        {/* Bia đá dưới gốc */}
        <ellipse
          cx={root.x}
          cy={stone.y + stone.h + 6}
          rx={stone.w * 0.58}
          ry={15}
          fill="#4d5a2c"
          opacity={0.6}
        />
        <path
          d={`M${root.x - stone.w / 2} ${stone.y + stone.h}V${stone.y + 44}q0 -20 26 -22q${stone.w / 2 - 70} -4 ${stone.w / 2 - 26} -30q24 26 ${stone.w / 2 - 26} 30q26 2 26 22V${stone.y + stone.h}Z`}
          fill={`url(#${id}-stone)`}
          stroke="#5c6157"
          strokeWidth={2.4}
        />
        <path
          d={`M${root.x - stone.w / 2 + 14} ${stone.y + stone.h - 12}V${stone.y + 48}q0 -12 20 -13h${stone.w - 68}q20 1 20 13V${stone.y + stone.h - 12}Z`}
          fill="none"
          stroke="#5c6157"
          strokeWidth={1.4}
        />
      </g>
      <text
        x={root.x}
        y={stone.y + 64}
        textAnchor="middle"
        fontFamily={DISPLAY}
        fontSize={19}
        fill="#33382d"
      >
        {text.caption}
      </text>
      <text
        x={root.x}
        y={stone.y + 116}
        textAnchor="middle"
        fontFamily={DISPLAY}
        fontWeight={700}
        fontSize={fitted(text.title, 370, 46)}
        fill="#8d1a12"
      >
        {text.title}
      </text>
      <rect
        x={x + 12}
        y={y + 12}
        width={w - 24}
        height={h - 24}
        rx={10}
        fill="none"
        stroke="#7d5735"
        strokeOpacity={0.55}
        strokeWidth={2}
      />
    </>
  );
}

function Moon({ box: { x, y, width: w }, text, id, shift }: Part) {
  const cx = x + w / 2;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-moon`} cx="42%" cy="38%" r="66%">
          <stop offset="0" stopColor="#fffbee" />
          <stop offset="0.7" stopColor="#f3ecd8" />
          <stop offset="1" stopColor="#d9c9a0" />
        </radialGradient>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0.3" stopColor="#f3ecd8" stopOpacity={0.32} />
          <stop offset="1" stopColor="#f3ecd8" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Title w={w} shift={shift}>
        <circle cx={cx} cy={y + 56} r={150} fill={`url(#${id}-halo)`} />
        <circle cx={cx} cy={y + 56} r={40} fill={`url(#${id}-moon)`} />
        {[-1, 1].map((k) => (
          <Cloud
            key={k}
            x={cx + k * 96}
            y={y + 58}
            s={0.7}
            fill="#1d2234"
            line="#3b4262"
            flip={k > 0}
          />
        ))}
        <text
          x={cx}
          y={y + 142}
          textAnchor="middle"
          fontFamily={DISPLAY}
          fontWeight={700}
          fontSize={fitted(text.title, 560, 44)}
          fill="#e9be6a"
        >
          {text.title}
        </text>
      </Title>
    </>
  );
}
