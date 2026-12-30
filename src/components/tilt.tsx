"use client";

/** Tells the styles where the mouse is, so a card can lean towards it. Touch screens skip this. */
export function Tilt({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="tilt h-full"
      onPointerMove={({ currentTarget, pointerType, clientX, clientY }) => {
        if (pointerType !== "mouse") return;
        const box = currentTarget.getBoundingClientRect();
        currentTarget.style.setProperty("--x", ((clientX - box.left) / box.width).toFixed(3));
        currentTarget.style.setProperty("--y", ((clientY - box.top) / box.height).toFixed(3));
      }}
      onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty("--x");
        currentTarget.style.removeProperty("--y");
      }}
    >
      {children}
    </div>
  );
}
