import { useRef, type PointerEvent, type ReactNode } from "react";

export type TiltCardProps = {
  maxTilt?: number;
  className?: string;
  children: ReactNode;
};

function canTilt(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }
  return (
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function TiltCard({ maxTilt = 4, className = "", children }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const element = ref.current;
    if (!element || !canTilt()) {
      return;
    }
    const rect = element.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    element.dataset.tilting = "true";
    element.style.transform = `perspective(900px) rotateX(${-py * maxTilt * 2}deg) rotateY(${px * maxTilt * 2}deg)`;
  }

  function handlePointerLeave() {
    const element = ref.current;
    if (element) {
      delete element.dataset.tilting;
      element.style.transform = "";
    }
  }

  return (
    <div
      className={["tilt-card", className].filter(Boolean).join(" ")}
      onPointerLeave={handlePointerLeave}
      onPointerMove={handlePointerMove}
      ref={ref}
    >
      {children}
    </div>
  );
}
