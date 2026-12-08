import Image from "next/image";
import { Asset } from "@/components/ui/asset";
import { MockCard as Card, MockDivider as Divider, MockInitial as Initial, MockWindow } from "@/components/ui/mock";
import { profile, projects, workspace } from "@/content/site";
import { cn } from "@/lib/cn";

/*
 * Decorative "app window" under the hero headline (Figma "Browse App", 975×627).
 * The layout, spacing and surfaces follow the design at its native 0.75 scale;
 * the content is pulled from src/content/site.ts.
 */

const menuIcons = [
  "/figma/icon-nine-circles.svg",
  "/figma/icon-menu-square.svg",
  "/figma/icon-cards.svg",
  "/figma/icon-pattern.svg",
  "/figma/icon-media.svg",
  "/figma/icon-image.svg",
];
const menuFooterIcons = ["/figma/icon-keyboard.svg", "/figma/icon-settings.svg", "/figma/icon-help.svg"];

const barColors: Record<string, string> = {
  violet: "bg-brand-violet",
  teal: "bg-brand-teal",
};

function Separator() {
  return (
    <div className="relative z-[2] flex h-full w-0 shrink-0 items-center justify-center [container-type:size]">
      <div className="w-[100cqh] flex-none rotate-90">
        <Asset src="/figma/icon-separator.svg" width={90} height={0.75} style={{ width: "100%" }} />
      </div>
    </div>
  );
}

function Sidebar() {
  return (
    <aside className="relative flex h-full w-[202.5px] shrink-0 flex-col justify-between border-r-[0.75px] border-line bg-container p-[15px]">
      <div className="flex w-full flex-col gap-[30px]">
        <div className="flex items-center gap-[3px]">
          <div className="relative flex size-[33px] items-center justify-center rounded-[22.5px] bg-container-secondary">
            <Asset src="/figma/icon-app-blocks.svg" width={18} height={18} />
          </div>
          <p className="text-[13.5px] font-bold tracking-[-0.675px] text-fg">{profile.name}</p>
        </div>
        <ul className="flex w-full flex-col gap-[9px]">
          {workspace.menu.map((item, i) => (
            <li
              key={item}
              className={cn(
                "flex w-full items-center gap-[9px] px-[15px] py-[7.5px]",
                i === 0 &&
                  "border-l-[0.75px] border-accent-strong bg-[linear-gradient(90deg,rgba(38,112,233,0.3),rgba(38,112,233,0))]",
              )}
            >
              <Asset src={menuIcons[i % menuIcons.length]} width={12} height={12} />
              <span className="truncate text-[10.5px] font-medium leading-[15px] text-fg">{item}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="flex w-full flex-col gap-[9px]">
        <Divider />
        {workspace.menuFooter.map((item, i) => (
          <li key={item} className="flex w-full items-center gap-[9px] px-[15px] py-[7.5px]">
            <Asset src={menuFooterIcons[i % menuFooterIcons.length]} width={12} height={12} />
            <span className="truncate text-[10.5px] font-medium leading-[15px] text-fg">{item}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function Toolbar() {
  return (
    <>
      <div className="flex w-full items-center justify-between">
        <div className="glass-card flex w-[300.75px] items-center gap-[9px] rounded-full px-[15px] py-[7.5px]">
          <span className="flex-1 text-xs font-medium leading-[18px] text-fg">{workspace.search}</span>
          <Asset src="/figma/icon-search.svg" width={18} height={18} />
        </div>
        <div className="relative size-[37.5px]">
          <Asset src="/figma/avatar-progress.svg" width={37.5} height={37.5} className="absolute inset-0" />
          <Initial size={27.5} className="absolute left-[5px] top-[5px]" />
        </div>
      </div>
      <Divider />
      <div className="flex w-full items-center justify-between">
        <div className="flex w-[210px] items-center gap-[3px] rounded-full border-[0.75px] border-line bg-container p-[3px]">
          {workspace.filters.map((filter, i) => (
            <span
              key={filter}
              className={cn(
                "flex flex-1 items-center justify-center rounded-full px-[9px] py-[3px] text-[9.75px] font-medium leading-[15px] text-fg",
                i === 0 ? "glass-card" : "backdrop-blur-[7.5px]",
              )}
            >
              {filter}
            </span>
          ))}
        </div>
        <div className="flex items-start gap-[15px]">
          {workspace.controls.map((control) => (
            <span
              key={control}
              className="glass-card flex items-center gap-[9px] rounded-full px-3 py-1.5 text-[10.5px] font-medium leading-[15px] text-fg"
            >
              {control}
              <Asset src="/figma/icon-chevron-down-sm.svg" width={12} height={12} />
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

function IntroCard() {
  const { intro } = workspace;
  return (
    <Card className="isolate flex h-[105px] w-full min-w-[240px] items-start gap-[7.5px] p-[7.5px]">
      <div className="z-[3] flex h-full min-w-px flex-1 flex-col justify-between p-[7.5px]">
        <p className="text-[10.5px] font-medium leading-[15px] text-fg">{intro.title}</p>
        <p className="text-[10.5px] leading-[15px] text-fg-secondary">{intro.subtitle}</p>
        <div className="flex items-center gap-1.5">
          <Initial size={18} />
          <p className="text-[9.75px] leading-[15px] text-fg">{intro.tag}</p>
        </div>
      </div>
      <Separator />
      <div className="z-[1] flex h-full min-w-px flex-1 flex-col justify-between p-[7.5px] leading-[15px]">
        <p className="text-[10.5px] font-medium text-fg">{intro.side[0]}</p>
        <p className="text-[10.5px] text-fg-secondary">{intro.side[1]}</p>
        <p className="text-[9.75px] text-fg-secondary">{intro.side[2]}</p>
      </div>
    </Card>
  );
}

function FocusCard() {
  const { focus } = workspace;
  return (
    <Card className="flex w-full min-w-[240px] items-start gap-[7.5px] rounded-md p-[7.5px] shadow-[0_3.75px_7.5px_rgba(0,0,0,0.05),0_11.25px_22.5px_rgba(0,0,0,0.15),0_15px_30px_rgba(0,0,0,0.25)]">
      <div className="flex min-w-px flex-1 flex-col gap-[7.5px] p-[7.5px]">
        <div className="relative size-[33px]">
          <Asset src="/figma/icon-button-logo.svg" width={41.7868} height={44.8934} className="absolute -left-[4.39px] top-0" />
        </div>
        <p className="w-[101.25px] text-xs font-medium leading-[18px] text-fg">{focus.title}</p>
        <Divider />
        <p className="w-[101.25px] text-[9px] font-medium leading-[13.5px] text-fg-secondary">{focus.note}</p>
        <div className="flex h-[3.75px] w-full flex-col overflow-clip rounded-md bg-container-secondary p-[0.75px]">
          <div className="h-[2.25px] w-[7.5px] rounded-[3px] bg-fg" />
        </div>
      </div>
      <ol className="flex min-w-px flex-1 flex-col items-center gap-[7.5px] p-[7.5px]">
        {focus.items.map((item, i) => (
          <li key={item} className="flex items-start gap-1.5">
            <span className="relative size-[15px] shrink-0">
              <Asset src="/figma/icon-number.svg" width={15} height={15} className="absolute inset-0" />
              <span className="absolute inset-0 flex items-center justify-center text-[9px] font-medium leading-[13.5px] text-fg">
                {i + 1}
              </span>
            </span>
            <span className="w-[92.25px] text-[9.75px] font-medium leading-[13.5px] tracking-[-0.06px] text-fg-secondary">
              {item}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function QuestionCard() {
  const { question } = workspace;
  return (
    <Card className="flex w-full min-w-[210px] items-start gap-[7.5px] rounded-md p-[7.5px]">
      <div className="flex flex-col items-center gap-[7.5px] p-[7.5px]">
        <div className="flex flex-col items-center justify-center rounded-[22.5px] border-[0.75px] border-line">
          <span className="flex w-full items-center justify-center p-[3px]">
            <Asset src="/figma/icon-chevron-up-xs.svg" width={12} height={12} />
          </span>
          <span className="h-[0.75px] w-full bg-line" />
          <span className="flex w-full items-center justify-center p-[3px]">
            <Asset src="/figma/icon-chevron-down-xs.svg" width={12} height={12} />
          </span>
        </div>
        <span className="text-[9px] font-medium leading-[13.5px] text-fg-secondary">{question.votes}</span>
      </div>
      <div className="flex min-w-px flex-1 flex-col gap-[7.5px] overflow-clip p-[7.5px]">
        <p className="text-xs font-medium leading-[18px] text-fg">{question.title}</p>
        <p className="text-[10.5px] leading-[15px] text-fg opacity-80">{question.body}</p>
        <div className="h-[0.375px] w-full bg-line" />
        <div className="flex items-center gap-[7.5px]">
          <Initial />
          <div className="flex flex-col gap-[3px] font-medium">
            <p className="text-[10.5px] leading-[15px] text-fg">{profile.name}</p>
            <p className="text-[9px] leading-[13.5px] text-fg-secondary">{profile.role}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}

function FeaturedProjectCard() {
  const project = projects[0];
  return (
    <Card className="flex w-full items-center justify-center p-[15px]">
      <div className="flex min-w-px flex-1 flex-col gap-3">
        <div className="relative h-[129px] w-full overflow-clip rounded-[7.5px]">
          <Image src="/figma/cover-blob.jpg" alt="" fill sizes="240px" className="object-cover" />
        </div>
        <span className="self-start rounded-[7.5px] bg-accent p-[7.5px] text-[9px] font-medium uppercase leading-[13.5px] text-white">
          {workspace.featured.tag}
        </span>
        <div className="flex flex-col gap-3">
          <p className="text-xs font-medium leading-[18px] text-fg">{project.name}</p>
          <p className="line-clamp-3 h-[45.75px] text-[10.5px] leading-[15px] text-fg-secondary">{project.summary}</p>
          <div className="relative h-[3px] w-full rounded-full bg-white/10">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-accent"
              style={{ width: `${workspace.featured.progress * 100}%` }}
            />
          </div>
          <div className="flex items-center gap-[7.5px]">
            <Initial />
            <div className="flex min-w-px flex-1 flex-col">
              <p className="text-[10.5px] font-medium leading-[15px] text-fg">{profile.name}</p>
              <p className="text-[9.75px] font-medium leading-[15px] text-fg-secondary">{project.role}</p>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function ChartCard() {
  const { chart } = workspace;
  return (
    <Card className="flex h-[284.25px] w-full min-w-[150px] flex-col justify-between p-[21px]">
      <p className="text-[13.5px] font-medium leading-[20.25px] text-fg">{chart.title}</p>
      <div className="flex w-full items-end justify-between">
        {chart.bars.map((bar) => (
          <div key={bar.label} className="flex w-[15px] flex-col items-center gap-[15px]">
            <div
              className="relative w-[7.5px] overflow-hidden rounded-full bg-white/10"
              style={{ height: `${bar.value * 172.5}px` }}
            >
              {bar.fill > 0 && bar.color && (
                <div
                  className={cn("absolute inset-x-0 bottom-0 rounded-full", barColors[bar.color])}
                  style={{ height: `${bar.fill * 100}%` }}
                />
              )}
            </div>
            <span className="text-[9px] font-medium leading-[13.5px] text-fg">{bar.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function FeedbackCard() {
  const { feedback } = workspace;
  return (
    <Card className="flex w-full min-w-[210px] flex-col gap-[15px] p-[22.5px] shadow-[0_2.25px_4.5px_rgba(0,0,0,0.1),0_7.5px_15px_rgba(0,0,0,0.1),0_11.25px_22.5px_rgba(0,0,0,0.15)]">
      <div className="glass-card flex items-start gap-1.5 self-start rounded-full p-[0.75px]">
        <span className="flex size-[21px] items-center justify-center rounded-3xl p-[4.5px] backdrop-blur-[7.5px]">
          <Asset src="/figma/icon-moon.svg" width={12} height={12} />
        </span>
        <span className="glass-card flex size-[21px] items-center justify-center rounded-3xl p-[4.5px]">
          <Asset src="/figma/icon-sun.svg" width={12} height={12} />
        </span>
      </div>
      <div className="flex w-full flex-col gap-1.5">
        <p className="text-xs font-medium leading-[18px] text-fg">{feedback.title}</p>
        <p className="text-[10.5px] font-medium leading-[15px] text-fg-secondary">{feedback.subtitle}</p>
        <Divider />
        <p className="text-[10.5px] leading-[15px] text-fg-secondary">{feedback.quote}</p>
        <Divider />
        <div className="flex items-center gap-1.5">
          <span className="glass-card flex size-[18px] items-center justify-center rounded-[16.5px] text-[9.75px] font-medium text-fg">
            {feedback.author.charAt(0)}
          </span>
          <p className="flex-1 text-[10.5px] font-medium leading-[15px] text-fg-secondary">{feedback.author}</p>
        </div>
      </div>
    </Card>
  );
}

const activityRowStyles = [
  "border-[0.75px] border-line",
  "border-[0.75px] border-line bg-container-secondary",
  "border-[0.75px] border-line",
  "glass-card",
];

function ActivityCard() {
  const { activity } = workspace;
  const fadedLine =
    "radial-gradient(102.08px 0.375px at 50% 50%, rgb(0 0 0 / 0.2), rgb(0 0 0 / 0))";
  return (
    <Card className="flex w-full min-w-[195px] max-w-[300px] flex-col gap-1.5 p-[15px] shadow-[0_3.75px_7.5px_rgba(0,0,0,0.1),0_11.25px_22.5px_rgba(0,0,0,0.1),0_15px_30px_rgba(0,0,0,0.15)]">
      <div className="flex w-full items-center gap-1.5">
        <p className="flex-1 text-[10.5px] font-medium leading-[15px] text-fg-secondary">{activity.title}</p>
        <span className="flex size-[21px] items-center justify-center rounded-3xl p-[4.5px]">
          <Asset src="/figma/icon-home.svg" width={12} height={12} />
        </span>
        <span className="flex size-[21px] items-center justify-center rounded-3xl p-[4.5px]">
          <Asset src="/figma/icon-sliders.svg" width={12} height={12} />
        </span>
        <Initial size={18} />
      </div>
      <div className="h-[0.75px] w-full rounded-[7.5px]" style={{ backgroundImage: fadedLine }} />
      {activity.items.map((item, i) => (
        <div key={item.title} className={cn("flex w-full items-start gap-1.5 rounded-md p-1.5", activityRowStyles[i % 4])}>
          <Initial />
          <div className="relative flex min-w-px flex-1 flex-col justify-center">
            <p className="pr-[37.5px] text-[9.75px] font-medium leading-[15px] text-fg">{item.title}</p>
            <p className="text-[9.75px] leading-[15px] text-fg-secondary">{item.text}</p>
            <p className="absolute right-0 top-0 text-[9px] leading-[13.5px] text-fg-secondary">{item.time}</p>
          </div>
        </div>
      ))}
      <div className="h-[0.75px] w-full rounded-[7.5px]" style={{ backgroundImage: fadedLine }} />
      <div className="flex w-full items-center justify-between">
        <p className="text-[9.75px] leading-[15px] text-fg-secondary">{activity.footer}</p>
        <span className="glass-card rounded-md px-[9px] py-[3px] text-[9.75px] font-medium leading-[15px] text-fg">
          {activity.action}
        </span>
      </div>
    </Card>
  );
}

export function WorkspaceMockup({ className }: { className?: string }) {
  return (
    <MockWindow className={cn("flex h-[627px] w-[975px] items-start gap-[15px]", className)}>
      <Sidebar />
      <div className="relative flex min-w-px flex-1 flex-col gap-[15px] self-stretch pr-[15px] pt-[15px]">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{ backgroundImage: "url(/figma/texture-content.png)", backgroundSize: "71px 61px" }}
        />
        <Toolbar />
        <div className="relative flex w-full items-start gap-5">
          <div className="flex min-w-px flex-1 flex-col gap-[17.25px]">
            <IntroCard />
            <FocusCard />
            <QuestionCard />
          </div>
          <div className="flex min-w-px flex-1 flex-col gap-[22.5px]">
            <FeaturedProjectCard />
            <ChartCard />
          </div>
          <div className="flex min-w-px flex-1 flex-col gap-[22.5px]">
            <FeedbackCard />
            <ActivityCard />
          </div>
        </div>
      </div>
    </MockWindow>
  );
}
