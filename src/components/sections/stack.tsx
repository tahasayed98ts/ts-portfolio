import Image from "next/image";
import { Asset } from "@/components/ui/asset";
import { Stage } from "@/components/ui/stage";
import { stackSection, type Tool } from "@/content/site";
import { LiveGlobe } from "./live-globe";

/*
 * Tools section (Figma "Teams", 1440×900): a glass honeycomb floating over a
 * glowing globe. Coordinates below are the design's, in px from the frame's
 * top-left; x is converted to an offset from the centre so the canvas can be
 * cropped narrower on phones.
 */

type Variant = "glass" | "highlight" | "subtle";
type Tile = { x: number; y: number; tool?: number } & (
  | { variant: Variant }
  | { variant: "outline"; src: string }
);

const tiles: Tile[] = [
  { x: 703, y: 47, variant: "outline", src: "/figma/hex-faint-d.svg" },
  { x: 560, y: 129, variant: "outline", src: "/figma/hex-faint-c.svg" },
  { x: 417, y: 211, variant: "outline", src: "/figma/hex-faint-b.svg", tool: 1 },
  { x: 706, y: 211, variant: "glass", tool: 3 },
  { x: 559, y: 295, variant: "glass", tool: 2 },
  { x: 850, y: 297, variant: "glass", tool: 4 },
  { x: 415, y: 374, variant: "highlight", tool: 0 },
  { x: 703, y: 377, variant: "glass", tool: 5 },
  { x: 558, y: 458, variant: "subtle", tool: 6 },
  { x: 849, y: 461, variant: "outline", src: "/figma/hex-faint-a.svg" },
  { x: 703, y: 540, variant: "outline", src: "/figma/hex-faint-a.svg" },
];

const left = (x: number) => `calc(50% + ${x - 720}px)`;

/* Rounded hexagon from the design (171.885×151), sampled into a percentage
   polygon so it scales with the stage zoom. */
const hexClip =
  "polygon(99.22% 46.68%, 99.8% 48.29%, 100% 50%, 99.8% 51.71%, 77.13% 96.7%, 76.2% 98.08%, 75% 99.12%, 73.62% 99.77%, 27.9% 100%, 26.38% 99.77%, 24.99% 99.12%, 23.8% 98.08%, 0.78% 53.32%, 0.2% 51.71%, 0% 50%, 0.2% 48.29%, 22.87% 3.3%, 23.8% 1.92%, 24.99% 0.88%, 26.38% 0.23%, 72.1% 0%, 73.62% 0.23%, 75% 0.88%, 76.2% 1.92%)";
const hexPath =
  "M47.9551 0.5H123.93C127.318 0.500078 130.45 2.30542 132.149 5.2373L170.104 70.7373C171.811 73.6831 171.811 77.3169 170.104 80.2627L132.149 145.763C130.45 148.695 127.318 150.5 123.93 150.5H47.9551C44.5665 150.5 41.4343 148.695 39.7353 145.763L1.78027 80.2627C0.0734125 77.3169 0.0734118 73.6831 1.78027 70.7373L39.7353 5.2373C41.4343 2.30542 44.5665 0.500079 47.9551 0.5Z";

const glassStyles: Record<Variant, { fill: string; stroke: [string, string]; grain: number }> = {
  glass: {
    fill: "linear-gradient(165deg, rgb(255 255 255 / 0.1) 0%, rgb(255 255 255 / 0.03) 100%)",
    stroke: ["rgb(255 255 255 / 0.22)", "rgb(255 255 255 / 0.04)"],
    grain: 0.3,
  },
  highlight: {
    fill: "linear-gradient(180deg, rgb(98 120 255 / 0.04) 0%, rgb(140 160 255 / 0.2) 100%)",
    stroke: ["rgb(130 150 234 / 0.9)", "rgb(70 98 193 / 0.5)"],
    grain: 0.3,
  },
  subtle: {
    fill: "linear-gradient(165deg, rgb(255 255 255 / 0.02) 0%, rgb(255 255 255 / 0) 100%)",
    stroke: ["rgb(255 255 255 / 0.12)", "rgb(255 255 255 / 0)"],
    grain: 0.25,
  },
};

/** Frosted hexagon: blurs whatever is behind it, then adds tint, grain and a gradient rim. */
function GlassHex({ variant, id }: { variant: Variant; id: string }) {
  const style = glassStyles[variant];
  return (
    <div className="absolute left-[1.56px] top-0 h-[151px] w-[171.885px]">
      <div className="absolute inset-0 backdrop-blur-[10px]" style={{ clipPath: hexClip, backgroundImage: style.fill }}>
        <div
          className="absolute inset-0"
          style={{
            opacity: style.grain,
            backgroundImage: "url(/figma/texture-card.png)",
            backgroundSize: "71px 61px",
          }}
        />
      </div>
      <svg viewBox="0 0 171.885 151" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="171.885" y2="151" gradientUnits="userSpaceOnUse">
            <stop stopColor={style.stroke[0]} />
            <stop offset="1" stopColor={style.stroke[1]} />
          </linearGradient>
        </defs>
        <path d={hexPath} fill="none" stroke={`url(#${id})`} />
      </svg>
    </div>
  );
}

function HexTile({ tile }: { tile: Tile }) {
  return (
    <div className="absolute h-[151px] w-[175px]" style={{ left: left(tile.x), top: tile.y }}>
      {tile.variant === "outline" ? (
        <Asset src={tile.src} width={171.885} height={151} className="absolute left-[1.56px] top-0" />
      ) : (
        <GlassHex variant={tile.variant} id={`hex-rim-${tile.x}-${tile.y}`} />
      )}
    </div>
  );
}

function ToolLabel({ tool, tile }: { tool: Tool; tile: Tile }) {
  return (
    <div
      className="absolute flex h-[151px] w-[175px] items-center justify-center gap-2"
      style={{ left: left(tile.x), top: tile.y }}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-5 shrink-0 fill-white">
        <path d={tool.icon.path} />
      </svg>
      <span className="whitespace-nowrap text-lg font-semibold tracking-[-0.4px] text-white">{tool.name}</span>
    </div>
  );
}

export function StackSection() {
  const { titleTop, titleLeft, titleRight, tools } = stackSection;

  return (
    <section id="stack" aria-labelledby="stack-title" className="relative isolate overflow-hidden bg-black pt-12 md:pt-0">
      {/* Phone heading (the desktop one is part of the composition below) */}
      <h2
        id="stack-title"
        className="relative z-10 px-6 text-center text-[clamp(34px,9vw,48px)] leading-[1.15] tracking-[-0.04em] text-fg md:sr-only"
      >
        {titleTop} <span className="text-fg-tertiary">{titleLeft} {titleRight}</span>
      </h2>
      <ul className="sr-only">
        {tools.map((tool) => (
          <li key={tool.name}>{tool.name}</li>
        ))}
      </ul>

      <Stage
        width={1440}
        height={900}
        canvasClassName="[--stage-h:640px] [--stage-w:760px] md:[--stage-h:900px] md:[--stage-w:1440px]"
      >
        {/* On phones the empty band above the honeycomb is cropped off. */}
        <div aria-hidden className="absolute inset-x-0 -top-[130px] h-[900px] md:top-0">
          {/* Globe */}
          <Image
            src="/figma/earth.jpg"
            alt=""
            width={2048}
            height={1107}
            sizes="2048px"
            className="absolute top-[-113px] h-[1107px] w-[2048px] max-w-none"
            style={{ left: "calc(50% - 1024px)" }}
          />
          {/* Spinning copy of the sphere, aligned to the pixel over the artwork above */}
          <LiveGlobe className="absolute top-[137px] size-[620px]" style={{ left: "calc(50% - 294px)" }} />
          {/* Glow (Figma "Blur 7") */}
          <div
            className="absolute top-[144px] size-[613px] opacity-50 mix-blend-screen"
            style={{ left: "calc(50% - 306px)" }}
          >
            <Image
              src="/figma/globe-glow-circle.png"
              alt=""
              width={846}
              height={846}
              sizes="424px"
              className="absolute left-1/2 top-1/2 size-[845.638px] max-w-none -translate-x-1/2 -translate-y-1/2"
            />
            <div className="absolute left-[calc(50%-59.69px)] top-[calc(50%+36.85px)] size-[469.346px] -translate-x-1/2 -translate-y-1/2">
              <Image
                src="/figma/globe-glow-blob.png"
                alt=""
                width={935}
                height={935}
                sizes="468px"
                className="absolute left-1/2 top-1/2 size-[934.621px] max-w-none -translate-x-1/2 -translate-y-1/2"
              />
            </div>
          </div>

          {tiles.map((tile) => (
            <HexTile key={`${tile.x}-${tile.y}`} tile={tile} />
          ))}
          {tiles.map((tile) =>
            tile.tool !== undefined && tools[tile.tool] ? (
              <ToolLabel key={`label-${tile.x}-${tile.y}`} tool={tools[tile.tool]} tile={tile} />
            ) : null,
          )}
        </div>

        {/* Desktop heading, split around the top of the globe */}
        <p
          aria-hidden
          className="text-gradient text-gradient-globe absolute top-[38px] hidden w-[1093px] -translate-x-1/2 text-center text-[60px] leading-[1.21] tracking-[-2.4px] md:block"
          style={{ left: "calc(50% + 8.5px)" }}
        >
          <span className="block">{titleTop}</span>
          <span className="flex justify-center">
            <span>{titleLeft}</span>
            <span className="w-[290px] pl-[118px] text-left">.</span>
            <span>{titleRight}</span>
          </span>
        </p>
      </Stage>
    </section>
  );
}
