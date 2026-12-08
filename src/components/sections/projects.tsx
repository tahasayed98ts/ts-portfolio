import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { siGithub } from "simple-icons";
import { Asset } from "@/components/ui/asset";
import { Stage } from "@/components/ui/stage";
import { projectsSection, type LiveProject } from "@/content/site";
import { cn } from "@/lib/cn";

/*
 * Projects (Figma "Bento Grid Template": a 1136×836 bento of 4 columns × 4 rows).
 * lg and up: the design's grid, zoomed to fit. An orb sits in the round cut-out shared by the
 * title card and the two cards under it; the switch in the top-right card sets it spinning.
 * Below lg: the same cards in one column (two from sm), and the orb moves into a well in the
 * title card.
 */

/** Where a card's surface glow comes from (towards the orb in the desktop layout). */
const glow = (at: string) => ({ "--bento-glow": at }) as CSSProperties;

/** From lg up, the card takes the shape of this image (see `.bento-card[data-shape]`). */
const shape = (file: string) => ({ "--bento-shape": `url(/figma/${file})` }) as CSSProperties;

/** The whole card is the link: its ::after covers the card and carries the focus ring. */
const stretchedLink =
  "outline-none after:absolute after:inset-0 after:z-10 after:rounded-[23px] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-accent";

/** Pointer hover or keyboard focus on the card. */
const cardActive = "group-hover/card:scale-[1.04] group-has-[a:focus-visible]/card:scale-[1.04]";

const spin =
  "animate-orb-spin [animation-play-state:paused] group-has-checked/bento:[animation-play-state:running]";

export function ProjectsSection() {
  const { eyebrow, title, projects, invite, liveLabel, rtl, github, orbSwitch } = projectsSection;
  const [first, second, third] = projects;

  return (
    <section
      id="projects"
      aria-labelledby="projects-title"
      className="group/bento relative isolate px-6 py-[clamp(80px,9vw,128px)] font-display md:px-8"
    >
      {/* The design's night-blue backdrop, behind the orb */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 hidden bg-[radial-gradient(ellipse_48%_42%_at_50%_50%,#03061c_0%,#03061c_45%,transparent_100%)] lg:block"
      />

      <Stage
        width={1136}
        height={836}
        canvasClassName="grid gap-4 [--stage-h:auto] [--stage-w:100cqw] sm:grid-cols-2 md:gap-5 lg:grid-cols-[262px_264px_264px_262px] lg:grid-rows-[157px_211px_220px_164px] lg:gap-7 lg:[--stage-h:836px] lg:[--stage-w:1136px]"
      >
        {/* Orb (desktop), under the cards: it shows through their cut-out */}
        <Orb className="left-[433px] top-[283px] hidden size-[270px] lg:block" />

        <TitleCard eyebrow={eyebrow} title={title} />

        <FramedProjectCard project={first} className="lg:col-start-1 lg:row-[1/3]" style={glow("217.7% 107.6%")} />
        <BleedProjectCard project={second} />
        <FramedProjectCard project={third} className="lg:col-start-4 lg:row-[3/5]" style={glow("-115.3% 0%")} />
        <InviteCard {...invite} />

        <LiveCountCard count={projects.length} label={liveLabel} projects={projects} />
        <RtlCard {...rtl} />
        <GithubCard {...github} />
        <OrbSwitchCard label={orbSwitch} />

        {/* Binary rings around the orb (desktop), over the cards */}
        <div aria-hidden className="hidden lg:contents">
          <Asset
            src="/figma/bento-code-arc.svg"
            width={352}
            height={145}
            className="absolute left-[392px] top-[239px] mix-blend-overlay"
          />
          <Asset
            src="/figma/bento-code-ring.svg"
            width={368}
            height={368}
            className="absolute left-[384px] top-[235px] -scale-y-100 mix-blend-plus-lighter"
          />
        </div>
      </Stage>
    </section>
  );
}

/** The design's glass orb: the sphere over a blurred copy of itself (its glow). */
function Orb({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute", className)}>
      <Image
        src="/figma/bento-orb.png"
        alt=""
        width={1024}
        height={1003}
        sizes="270px"
        className={cn(
          "absolute left-1/2 top-1/2 size-[101.85%] max-w-none -translate-x-1/2 -translate-y-1/2 object-cover object-bottom opacity-60 blur-[11.57px]",
          spin,
        )}
      />
      <Image
        src="/figma/bento-orb.png"
        alt=""
        width={1024}
        height={1003}
        sizes="270px"
        className={cn("relative size-full object-cover object-bottom", spin)}
      />
    </div>
  );
}

/** Section heading on the violet card. Below lg the orb sits in a well at its foot. */
function TitleCard({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="relative isolate flex flex-col items-center px-6 pb-[calc(var(--well-r)*2+76px)] pt-8 text-center [--well-r:104px] sm:col-span-2 md:[--well-r:124px] lg:col-[2/4] lg:row-[1/3] lg:px-[52px] lg:pb-0">
      <div aria-hidden className="bento-hero-surface">
        <div className="hidden lg:contents">
          <Asset src="/figma/bento-ring-hero.svg" width={378} height={378} className="absolute left-[89px] top-[229px]" />
        </div>
      </div>

      <h2 id="projects-title" className="flex flex-col items-center gap-4 text-bento-heading">
        <span className="flex items-center gap-1 text-xl font-bold">
          <Asset src="/figma/bento-star.png" width={20} height={20} />
          {eyebrow}
        </span>
        <span className="max-w-[452px] text-balance text-[clamp(40px,10.5vw,62px)] font-semibold leading-none tracking-[-0.02em]">
          {title}
        </span>
      </h2>

      {/* Below lg: the orb in its well, with the binary arc over the violet */}
      <Orb className="bottom-[52px] left-1/2 size-[calc(var(--well-r)*2-40px)] -translate-x-1/2 lg:hidden" />
      <Asset
        src="/figma/bento-code-arc.svg"
        width={352}
        height={145}
        style={{ width: "calc(var(--well-r) * 2.2)", height: "auto" }}
        className="absolute bottom-[calc(var(--well-r)*1.213+32px)] left-1/2 -translate-x-1/2 mix-blend-overlay lg:hidden"
      />
    </div>
  );
}

/* ── Project cards ───────────────────────────────────────────────────────── */

const arrowUpRight = (
  <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-white stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">
    <path d="M7 17 17 7M8.5 7H17v8.5" />
  </svg>
);

/**
 * A tall card's text: a glowing round button in its socket, then the title and a line of copy.
 * Nothing here is positioned except the button, so the title's link stretches over the card.
 */
function CardText({
  title,
  body,
  href,
  lang,
  external = false,
  tone,
  icon,
  className,
}: {
  title: string;
  body: string;
  href: string;
  lang?: string;
  external?: boolean;
  tone: "orange" | "violet";
  icon: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-start gap-3", className)}>
      <span aria-hidden className="relative">
        <Asset src="/figma/bento-socket.svg" width={130} height={66} className="absolute left-[-71px] top-[-6px]" />
        <span
          className={cn(
            "bento-button grid size-[52px] place-items-center motion-safe:transition-[scale,box-shadow] motion-safe:duration-300",
            tone === "orange"
              ? "bento-button-orange group-hover/card:shadow-[0_0_28px_rgb(226_127_90/0.45)] group-has-[a:focus-visible]/card:shadow-[0_0_28px_rgb(226_127_90/0.45)]"
              : "bento-button-violet group-hover/card:shadow-[0_0_28px_rgb(118_79_222/0.55)] group-has-[a:focus-visible]/card:shadow-[0_0_28px_rgb(118_79_222/0.55)]",
            "group-hover/card:scale-[1.06] group-has-[a:focus-visible]/card:scale-[1.06]",
          )}
        >
          {icon}
        </span>
      </span>
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-bold text-bento-title">
          <a
            href={href}
            hrefLang={lang}
            {...(external && { target: "_blank", rel: "noopener noreferrer" })}
            className={stretchedLink}
          >
            {title}
            {external && <span className="sr-only"> (opens in a new tab)</span>}
          </a>
        </h3>
        <p className="text-pretty text-base text-bento-body">{body}</p>
      </div>
    </div>
  );
}

/** Tallah and Tawaf: their framed screenshots on top, the text at the foot. */
function FramedProjectCard({
  project,
  className,
  style,
}: {
  project: LiveProject;
  className?: string;
  style?: CSSProperties;
}) {
  const { name, description, href, lang, image } = project;
  return (
    <article className={cn("bento-card group/card flex flex-col justify-between gap-8 p-4 pb-7", className)} style={style}>
      <div className="overflow-hidden rounded-lg">
        <Image
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes="(min-width: 1024px) 230px, (min-width: 640px) 46vw, 92vw"
          className={cn("h-auto w-full motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out", cardActive)}
        />
      </div>
      <CardText
        title={name}
        body={description}
        href={href}
        lang={lang}
        external
        tone="orange"
        icon={arrowUpRight}
        className="mx-4"
      />
    </article>
  );
}

/** Qimam: a raw full-width screenshot, so it bleeds in under the orb's cut-out and fades out. */
function BleedProjectCard({ project }: { project: LiveProject }) {
  const { name, description, href, lang, image } = project;
  return (
    <article
      data-shape
      className="bento-card group/card flex min-h-[440px] flex-col justify-end px-8 pb-7 lg:col-start-2 lg:row-[3/5] lg:min-h-0"
      style={{ ...glow("100% -10%"), ...shape("bento-card-cut-top-right.webp") }}
    >
      {/* Crop: the site's logo and headline, up to its light beam (desktop: left of the cut-out) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[280px] [mask-image:linear-gradient(to_bottom,#000_60%,transparent_94%)] lg:h-[260px] lg:[mask-image:linear-gradient(to_bottom,#000_52%,transparent_92%)]">
        <Image
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          sizes="(min-width: 1024px) 690px, (min-width: 640px) 110vw, 218vw"
          className={cn(
            "absolute left-[-42%] top-[-6px] h-auto w-[236.7%] max-w-none origin-top-left motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out lg:left-[-117px] lg:top-[3px] lg:w-[690px]",
            "group-hover/card:scale-[1.03] group-has-[a:focus-visible]/card:scale-[1.03]",
          )}
        />
      </div>
      <div aria-hidden className="hidden lg:contents">
        <Asset src="/figma/bento-ring.svg" width={378} height={378} className="absolute left-[89px] top-[-195px]" />
      </div>
      <CardText title={name} body={description} href={href} lang={lang} external tone="orange" icon={arrowUpRight} />
    </article>
  );
}

/**
 * Placeholder until the next project: an invitation to get in touch. Below lg it is laid out like
 * the framed project cards, with an empty browser window where the next screenshot would go.
 */
function InviteCard({ title, body, href }: { title: string; body: string; href: string }) {
  return (
    <article
      data-shape
      className="bento-card group/card flex flex-col justify-between gap-8 p-4 pb-7 lg:col-start-3 lg:row-[3/5] lg:justify-end lg:px-8"
      style={{ ...glow("0% -10%"), ...shape("bento-card-cut-top-left.webp") }}
    >
      <div
        aria-hidden
        className="relative aspect-[551/346] rounded-lg border border-dashed border-bento-label/30 bg-[linear-gradient(135deg,rgb(178_148_255/0.07),rgb(79_43_172/0.16))] motion-safe:transition-colors motion-safe:duration-300 group-hover/card:border-bento-label/60 group-has-[a:focus-visible]/card:border-bento-label/60 lg:hidden"
      >
        <span className="absolute left-3 top-3 flex gap-1.5">
          <span className="size-1.5 rounded-full bg-bento-label/40" />
          <span className="size-1.5 rounded-full bg-bento-label/40" />
          <span className="size-1.5 rounded-full bg-bento-label/40" />
        </span>
        <span className="absolute left-1/2 top-2.5 h-2.5 w-1/3 -translate-x-1/2 rounded-full bg-bento-label/10" />
      </div>

      {/* Desktop: the cut-out's rim, and a circuit with two contacts and a lit violet LED */}
      <div aria-hidden className="pointer-events-none hidden lg:contents">
        <Asset src="/figma/bento-ring.svg" width={378} height={378} className="absolute left-[-203px] top-[-195px]" />
        <Asset src="/figma/bento-circuit.svg" width={75.3786} height={142.879} className="absolute right-[-2.38px] top-0" />
        <span className="absolute right-[60px] top-[33px] size-2.5 rounded-full border-y border-white/15 bg-[radial-gradient(circle_at_50%_78%,rgb(255_255_255/0.45),transparent_75%),#563eea] opacity-60" />
        <span className="absolute right-[58px] top-[126px] size-3.5 rounded-full bg-[#563eea] blur-[13.85px]" />
        <span className="absolute right-[60px] top-[128px] size-2.5 rounded-full border-y border-white/15 bg-[radial-gradient(circle_at_50%_78%,rgb(255_255_255/0.45),transparent_75%),#563eea]" />
        <span className="absolute right-[34px] top-[44px] h-[31px] w-1.5 rounded-full bg-[#8765e4] blur-[8.35px]" />
        <span className="absolute right-[35px] top-12 h-5 w-1 rounded-full border-y border-white/15 bg-[radial-gradient(ellipse_at_50%_78%,rgb(255_255_255/0.55),transparent_75%),#7f53f6]" />
      </div>
      <CardText
        title={title}
        body={body}
        href={href}
        tone="violet"
        icon={<Asset src="/figma/bento-icon-spark-frame.svg" width={32} height={32} />}
        className="mx-4 lg:mx-0"
      />
    </article>
  );
}

/* ── Small cards ─────────────────────────────────────────────────────────── */

/** Inner diameter of a "live websites" circle: size-14 (56px) less its 3px border. */
const avatarSize = 50;

/** Each project's round crop in "live websites": the point (in screenshot pixels) at its centre,
 *  and how far it zooms in from a fit-to-height crop. Chosen to keep the sites' text out. */
const crops = [
  { x: 445, y: 150, zoom: 3.2 }, // Tallah: the turquoise bay
  { x: 965, y: 260, zoom: 3.2 }, // Qimam: the light beam
  { x: 130, y: 235, zoom: 2.4 }, // Tawaf: the colonnade and pilgrims
];

function cropProps(image: LiveProject["image"], { x, y, zoom }: (typeof crops)[number]) {
  const height = zoom * 100; // % of the circle
  const width = height * (image.width / image.height);
  return {
    // The whole screenshot is laid out this wide, though only the circle shows.
    sizes: `${Math.ceil((avatarSize * width) / 100)}px`,
    style: {
      width: `${width}%`,
      height: `${height}%`,
      left: `${50 - (x / image.width) * width}%`,
      top: `${50 - (y / image.height) * height}%`,
      maxWidth: "none",
    } satisfies CSSProperties,
  };
}

function LiveCountCard({ count, label, projects }: { count: number; label: string; projects: LiveProject[] }) {
  return (
    <div
      className="bento-card flex min-h-[220px] flex-col items-center justify-center gap-5 px-8 pb-[30px] pt-[34px] lg:col-start-1 lg:row-start-3 lg:min-h-0"
      style={glow("214.9% -5.9%")}
    >
      <p className="flex flex-col items-center gap-3 text-center">
        <span className="bento-figure bento-figure-orange">{count}</span>{" "}
        <span className="text-lg text-bento-label">{label}</span>
      </p>
      <div aria-hidden className="flex py-px">
        {projects.slice(0, crops.length).map((project, i) => (
          <span
            key={project.name}
            className="relative -mr-3 size-14 overflow-hidden rounded-full border-[3px] border-[#16172d] bg-[#16172d] last:mr-0"
          >
            <Image
              src={project.image.src}
              alt=""
              width={project.image.width}
              height={project.image.height}
              className="absolute"
              {...cropProps(project.image, crops[i])}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

function RtlCard({ value, label, description }: { value: string; label: string; description: string }) {
  return (
    <div
      className="bento-card flex min-h-[211px] flex-col items-center justify-center px-8 pb-8 pt-[34px] lg:col-start-4 lg:row-start-2 lg:min-h-0"
      style={glow("-41.2% 110%")}
    >
      <p className="sr-only">{description}</p>
      <div aria-hidden className="flex flex-col items-center gap-6">
        <span className="bento-figure bento-figure-violet">{value}</span>
        <span className="relative flex h-10 items-center px-[19px] text-lg text-bento-label">
          <span className="absolute inset-y-0 left-[5px] right-[5px] bg-[linear-gradient(90deg,rgb(178_148_255/0.1),rgb(79_43_172/0.2))]" />
          <Asset src="/figma/bento-bracket.svg" width={10} height={40} className="absolute left-0 top-0" />
          <Asset src="/figma/bento-bracket.svg" width={10} height={40} className="absolute right-0 top-0" />
          <span className="relative">{label}</span>
        </span>
      </div>
    </div>
  );
}

function GithubCard({ label, href }: { label: string; href: string }) {
  return (
    <div
      className="bento-card flex min-h-[164px] items-center justify-center p-8 lg:col-start-1 lg:row-start-4 lg:min-h-0"
      style={glow("213.4% -151.2%")}
    >
      <div className="relative flex h-[72px] w-full max-w-[320px] rounded-full bg-[rgb(17_10_43/0.25)] p-2 shadow-[0_1px_1px_rgb(255_255_255/0.07),inset_0_1px_3px_rgb(1_5_30/0.5)]">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="bento-button bento-button-violet flex flex-1 items-center justify-center gap-1.5 px-3 text-xl font-medium text-white shadow-[0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-2px_rgb(0_0_0/0.05)] outline-none motion-safe:transition-[scale,box-shadow] motion-safe:duration-300 hover:scale-[1.03] hover:shadow-[0_0_28px_rgb(118_79_222/0.5)] focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bento-surface"
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-6 shrink-0 fill-white/90">
            <path d={siGithub.path} />
          </svg>
          {label}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </div>
  );
}

/** The design's toggle, made real: it sets the orb spinning (CSS only, via :has). */
function OrbSwitchCard({ label }: { label: string }) {
  return (
    <div
      className="bento-card flex min-h-[157px] items-center justify-center lg:col-start-4 lg:row-start-1 lg:min-h-0"
      style={glow("-10.3% 113.9%")}
    >
      <label className="group/switch relative flex cursor-pointer items-center gap-1 rounded-full border border-[rgb(91_75_137/0.45)] bg-black/15 p-2 shadow-[inset_0_0_23.6px_rgb(0_0_0/0.3)] motion-safe:transition-colors motion-safe:duration-300 has-checked:border-[rgb(150_120_240/0.55)] has-checked:bg-[rgb(99_51_238/0.2)] has-focus-visible:ring-2 has-focus-visible:ring-accent has-focus-visible:ring-offset-4 has-focus-visible:ring-offset-bento-surface">
        <input
          type="checkbox"
          role="switch"
          aria-label={label}
          className="absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-full opacity-0"
        />
        <span
          aria-hidden
          className="bento-button bento-button-knob grid size-14 place-items-center drop-shadow-[0_0_13px_rgb(0_0_0/0.2)] after:hidden motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.34,1.4,0.5,1)] group-has-checked/switch:translate-x-[60px]"
        >
          <span className="relative size-6 motion-safe:transition-opacity motion-safe:duration-300 group-has-checked/switch:opacity-0">
            <Asset src="/figma/bento-icon-stars.svg" width={26.7491} height={27.0758} className="absolute left-[-1.82px] top-[-2.42px]" />
          </span>
          <Asset
            src="/figma/bento-icon-star.svg"
            width={28}
            height={28}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 motion-safe:transition-opacity motion-safe:duration-300 group-has-checked/switch:opacity-100"
          />
        </span>
        <span aria-hidden className="size-14" />
      </label>
    </div>
  );
}
