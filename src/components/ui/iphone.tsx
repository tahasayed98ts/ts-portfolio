import Image from "next/image";
import type { ReactNode } from "react";
import { Asset } from "@/components/ui/asset";
import { Stage } from "@/components/ui/stage";
import { cn } from "@/lib/cn";

/**
 * iPhone mockup (Figma "iPhone 16 Pro Max", 464×980, from the iPhone 18 Pro Flat Mockups file),
 * laid out at its design size and zoomed down to the width of its container.
 * `children` are drawn on the screen: over the wallpaper, under the status bar.
 *
 * Two changes from the source file: the Dynamic Island is centred (it sits 5px left of centre
 * there), and black glass fills the hairline between the frame and the screen.
 */
export function IPhone({
  children,
  className,
  statusBarTime,
  statusBarClassName,
  homeIndicatorClassName,
}: {
  children?: ReactNode;
  className?: string;
  /** Time at the top left, as on the home screen. Lock screens leave it out. */
  statusBarTime?: ReactNode;
  statusBarClassName?: string;
  homeIndicatorClassName?: string;
}) {
  return (
    <Stage width={464} height={980} className={className}>
      <div aria-hidden className="absolute inset-[5px] rounded-[65px] bg-black" />

      {/* Screen (Figma "Screen / 16 Pro Max") */}
      <div className="absolute inset-[12px] overflow-clip rounded-[58px] font-ios">
        <Image
          src="/figma/phone-wallpaper.jpg"
          alt=""
          fill
          // The screen is 440/464 of the phone's width; "Let's talk" shows the phone at up to 420px
          // wide from md, 360px below.
          sizes="(min-width: 768px) 400px, 342px"
          className="pointer-events-none select-none object-cover"
        />
        {children}

        {/* Status bar (Figma "Status Bar / Pro iOS 26") */}
        <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0 h-[53px]", statusBarClassName)}>
          {statusBarTime != null && (
            <p className="absolute left-[80px] top-[calc(50%+3px)] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[18px] font-semibold tracking-[-0.45px] text-white">
              {statusBarTime}
            </p>
          )}
          <Asset
            src="/figma/phone-cellular.svg"
            width={21.299}
            height={13.312}
            className="absolute right-[103.7px] top-[calc(50%+2.71px)] -translate-y-1/2"
          />
          <Asset
            src="/figma/phone-wifi.svg"
            width={19.016}
            height={13.423}
            className="absolute right-[76.37px] top-[calc(50%+2.88px)] -translate-y-1/2"
          />
          {/* Battery */}
          <div className="absolute right-[40.47px] top-[calc(50%+2.71px)] h-[14.421px] w-[27.732px] -translate-y-1/2 rounded-[4.77px] border-[1.109px] border-white opacity-35" />
          <Asset
            src="/figma/phone-battery-cap.svg"
            width={1.473}
            height={4.437}
            className="absolute right-[38px] top-[calc(50%+2.9px)] -translate-y-1/2"
          />
          <div className="absolute right-[42.69px] top-[calc(50%+2.71px)] h-[9.984px] w-[23.29px] -translate-y-1/2 rounded-[2.773px] bg-white" />
        </div>

        {/* Home indicator */}
        <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-[34px]", homeIndicatorClassName)}>
          <div className="absolute bottom-[8px] left-1/2 h-[5px] w-[152px] -translate-x-1/2 rounded-full bg-white" />
        </div>
      </div>

      {/* Dynamic Island */}
      <div aria-hidden className="absolute left-[169.5px] top-[23.33px] h-[36.67px] w-[125px] rounded-full bg-black" />
      {/* Bezel (Figma "Frames") */}
      <div aria-hidden className="pointer-events-none absolute inset-[12px] rounded-[58px] border-[7px] border-black" />
      {/* Titanium band (Figma "Color") */}
      <div aria-hidden className="pointer-events-none absolute inset-[5px] rounded-[65px] border-[5px] border-[#ffc6a3]" />
    </Stage>
  );
}
