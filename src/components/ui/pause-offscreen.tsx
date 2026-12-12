"use client";

import { useEffect, useRef, type ComponentProps } from "react";

/**
 * A <div> that marks itself `data-offscreen` while it is scrolled out of view. A rule in globals.css
 * pauses every CSS animation inside it then, so endless loops cost nothing off screen.
 */
export function PauseOffscreen(props: ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute("data-offscreen", !entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div {...props} ref={ref} />;
}
