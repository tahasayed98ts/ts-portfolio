import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * YuSi: a little sea hero with long wavy hair, a short beard, scale armour in the site's blues and a
 * golden trident. Pure SVG; the motion (floating, blinking, waving, kicking, talking) is CSS in
 * globals.css, driven by data attributes on an ancestor (`data-state`, `data-wave`, `data-talking`).
 *
 * `crop="head"` frames just his face, for the chat window's avatar.
 */
export function YuSiCharacter({ className, crop = "full" }: { className?: string; crop?: "full" | "head" }) {
  // Gradient ids must be unique per copy on the page (the widget and the chat avatar).
  const uid = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const id = (name: string) => `${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const full = crop === "full";

  return (
    <svg
      viewBox={full ? "14 8 100 138" : "27 15 66 66"}
      className={cn("yusi-svg overflow-visible", className)}
      aria-hidden
      focusable="false"
    >
      <defs>
        <radialGradient id={id("aura")} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#3395ff" stopOpacity="0.34" />
          <stop offset="0.6" stopColor="#3395ff" stopOpacity="0.1" />
          <stop offset="1" stopColor="#3395ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("armor")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5cb1ff" />
          <stop offset="1" stopColor="#1f4fd0" />
        </linearGradient>
        <pattern id={id("scales")} width="7" height="5" patternUnits="userSpaceOnUse" x="0.5" y="1">
          <path d="M0 5a3.5 3.5 0 0 1 7 0" fill="none" stroke="#bfe0ff" strokeOpacity="0.42" strokeWidth="0.9" />
        </pattern>
        <linearGradient id={id("gold")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe592" />
          <stop offset="0.55" stopColor="#f2b33d" />
          <stop offset="1" stopColor="#c47d1a" />
        </linearGradient>
        <linearGradient id={id("teal")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#86e4f0" />
          <stop offset="1" stopColor="#2a8fae" />
        </linearGradient>
        <linearGradient id={id("hair")} x1="0" y1="18" x2="0" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4b2b18" />
          <stop offset="0.6" stopColor="#6e4426" />
          <stop offset="1" stopColor="#c08a43" />
        </linearGradient>
        <linearGradient id={id("fringe")} x1="0" y1="21" x2="0" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5d361e" />
          <stop offset="1" stopColor="#3e2415" />
        </linearGradient>
        <linearGradient id={id("beard")} x1="0" y1="53" x2="0" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4a2a17" />
          <stop offset="1" stopColor="#7d5029" />
        </linearGradient>
        <radialGradient id={id("skin")} cx="45%" cy="36%" r="70%">
          <stop offset="0" stopColor="#f7cba3" />
          <stop offset="1" stopColor="#d9976a" />
        </radialGradient>
        <radialGradient id={id("glow")} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#d4fdff" stopOpacity="1" />
          <stop offset="1" stopColor="#59c0d2" stopOpacity="0" />
        </radialGradient>
      </defs>

      {full && <ellipse cx="64" cy="84" rx="48" ry="58" fill={url("aura")} />}

      {full && (
        <g className="ys-bubbles" fill="rgb(170 220 255 / 0.14)" stroke="rgb(190 232 255 / 0.75)" strokeWidth="0.8">
          <circle className="ys-bubble" cx="26" cy="68" r="3.2" />
          <circle className="ys-bubble" cx="19" cy="90" r="2.1" style={{ animationDelay: "-1.4s" }} />
          <circle className="ys-bubble" cx="30" cy="46" r="1.6" style={{ animationDelay: "-2.8s" }} />
        </g>
      )}

      <g className="ys-figure">
        {/* Hair, behind the head and shoulders */}
        <path
          className="ys-hair-back"
          fill={url("hair")}
          d="M30 57C26 31 43 18 60 18C77 18 94 31 90 57C92 69 98 79 94 92C90 98 84 95 82 89C80 95 74 97 72 91L48 91C46 97 40 95 38 89C36 95 30 98 26 92C22 79 28 69 30 57Z"
        />

        {/* Trident */}
        {full && (
          <g className="ys-trident">
            <circle className="ys-glow" cx="96" cy="25" r="10" fill={url("glow")} />
            <rect x="94.3" y="44" width="3.4" height="95" rx="1.7" fill={url("gold")} />
            <circle cx="96" cy="140" r="2.6" fill="#f2b33d" />
            <path d="M87.5 47Q96 53 104.5 47" fill="none" stroke="#f2b33d" strokeWidth="3.2" strokeLinecap="round" />
            <path
              d="M88 47.5L87.6 33M96 49V28M104 47.5L104.4 33"
              fill="none"
              stroke="#f5be4c"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path d="M85.4 34.5L87.6 27L89.8 34.5ZM93.6 29L96 20.5L98.4 29ZM102.2 34.5L104.4 27L106.6 34.5Z" fill="#ffe7a1" />
          </g>
        )}

        {/* Legs and finned boots */}
        {full && (
          <>
            <g className="ys-leg ys-leg-l">
              <rect x="46.5" y="104" width="10" height="21" rx="4" fill="#1d2c6e" />
              <rect x="45" y="121" width="13" height="11" rx="4.5" fill={url("teal")} />
              <path d="M45.5 122.5q-6.5 1.5-8 8.5q4.5-0.5 8-3.5z" fill="#9be9f3" />
            </g>
            <g className="ys-leg ys-leg-r">
              <rect x="63.5" y="104" width="10" height="21" rx="4" fill="#1d2c6e" />
              <rect x="62" y="121" width="13" height="11" rx="4.5" fill={url("teal")} />
              <path d="M74.5 122.5q6.5 1.5 8 8.5q-4.5-0.5-8-3.5z" fill="#9be9f3" />
            </g>
          </>
        )}

        {/* Neck and scale armour */}
        <rect x="54" y="74" width="12" height="11" rx="3.5" fill="#cf8a5c" />
        <path d="M41 86C47 80 73 80 79 86L77 108C66 112 54 112 43 108Z" fill={url("armor")} />
        <path d="M41 86C47 80 73 80 79 86L77 108C66 112 54 112 43 108Z" fill={url("scales")} />
        <path d="M48.5 84Q60 92 71.5 84" fill="none" stroke="#ffd36e" strokeWidth="2" strokeLinecap="round" />
        <path d="M53 96q3.5-3 7 0t7 0" fill="none" stroke="#e1f1ff" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="42.5" y="103" width="35" height="6" rx="3" fill={url("gold")} />
        <circle cx="60" cy="106" r="3.8" fill="#eafcff" stroke="#f2b33d" strokeWidth="1.4" />
        <path d="M36 90q1-8 9-8.5q4 4 2 9.5q-6 1.5-11-1z" fill={url("armor")} stroke="#ffd36e" strokeWidth="1.2" />
        <path d="M84 90q-1-8-9-8.5q-4 4-2 9.5q6 1.5 11-1z" fill={url("armor")} stroke="#ffd36e" strokeWidth="1.2" />

        {/* Arms: the free one waves, the other holds the trident */}
        {full && (
          <>
            <g className="ys-arm-wave">
              <path d="M43 89Q36.5 96.5 35.5 105" fill="none" stroke="#e3a57a" strokeWidth="7.5" strokeLinecap="round" />
              <path d="M36.3 98.5L35.7 103" stroke="#2f74e6" strokeWidth="9" strokeLinecap="round" />
              <path d="M31.8 99.5l-5.5-1.5l3.8 6z" fill="#9be9f3" />
              <circle cx="35.4" cy="107.2" r="4.3" fill="#ecb48a" />
            </g>
            <path d="M77 89Q86.5 92 93.5 98.5" fill="none" stroke="#e3a57a" strokeWidth="7.5" strokeLinecap="round" />
            <path d="M88.5 95.2L92.2 97.6" stroke="#2f74e6" strokeWidth="9" strokeLinecap="round" />
            <circle cx="96" cy="100" r="4.4" fill="#ecb48a" />
          </>
        )}

        {/* Head */}
        <circle cx="60" cy="53" r="27" fill={url("skin")} />
        <path
          fill={url("beard")}
          d="M33.5 53C33 71 45 87 60 87.5C75 87 87 71 86.5 53C85.5 61 82.5 67 77 71C72.5 74.6 66.5 75.6 60 75.6C53.5 75.6 47.5 74.6 43 71C37.5 67 34.5 61 33.5 53Z"
        />
        <ellipse cx="43.5" cy="63" rx="4.4" ry="2.4" fill="#ff8a9b" opacity="0.5" />
        <ellipse cx="76.5" cy="63" rx="4.4" ry="2.4" fill="#ff8a9b" opacity="0.5" />
        <path d="M58.8 60.6q1.2 1.3 2.4 0" fill="none" stroke="#b9714a" strokeWidth="1.2" strokeLinecap="round" />
        <path className="ys-mouth-closed" d="M55.6 67.8Q60 71.6 64.4 67.8" fill="none" stroke="#6b2c1e" strokeWidth="1.9" strokeLinecap="round" />
        <g className="ys-mouth-open">
          <ellipse cx="60" cy="69" rx="3.4" ry="2.8" fill="#5b1d18" />
          <ellipse cx="60" cy="70.4" rx="2" ry="1.1" fill="#e2626b" />
        </g>
        <path
          fill={url("beard")}
          d="M52.8 65.4C55.2 63 58.6 63.2 60 64.4C61.4 63.2 64.8 63 67.2 65.4C64.6 66 62.2 66.2 60 65.8C57.8 66.2 55.4 66 52.8 65.4Z"
        />

        {/* Eyes: the glints shift toward the pointer (--look-x/y), and each eye blinks */}
        <g className="ys-look">
          <g className="ys-eye">
            <ellipse cx="50" cy="55" rx="4.7" ry="5.9" fill="#1b1540" />
            <circle cx="51.6" cy="52.6" r="1.9" fill="#fff" />
            <circle cx="48.7" cy="57.4" r="0.85" fill="#fff" opacity="0.85" />
          </g>
          <g className="ys-eye">
            <ellipse cx="70" cy="55" rx="4.7" ry="5.9" fill="#1b1540" />
            <circle cx="71.6" cy="52.6" r="1.9" fill="#fff" />
            <circle cx="68.7" cy="57.4" r="0.85" fill="#fff" opacity="0.85" />
          </g>
        </g>

        {/* Fringe, golden streaks and brows */}
        <path
          className="ys-hair-front"
          fill={url("fringe")}
          d="M31.5 60C27.5 38 41 22 60 21.5C79 22 92.5 38 88.5 60C87 52 84.5 46 79.5 42C78.5 46.5 75 49 70 49.5C72 46.5 72 43.5 70.5 40.5C65 44.5 57.5 46.5 49 46C52 44 53.5 41.5 54 38.5C48 42.5 43 46.5 39.5 51.5C36.5 54 33.5 56.5 31.5 60Z"
        />
        <path
          className="ys-hair-front"
          d="M44 29C51 25.5 61 25.5 70 29.5M81 37.5C85 43 86.5 49 87 55M37.5 42C35 47 34 51.5 33.8 56"
          fill="none"
          stroke="#e3b04b"
          strokeWidth="1.7"
          strokeLinecap="round"
          opacity="0.75"
        />
        <path d="M44 46.5Q48.8 43.8 54 45.6M66 45.6Q71.2 43.8 76 46.5" fill="none" stroke="#3b2416" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}
