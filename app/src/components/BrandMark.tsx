import { cn } from "@lib/cn";

/**
 * The ✦ logo tile: `lg` on the sign-in page, `sm` in the sidebar and top bar.
 * `inverse` (white tile, blue mark) sits on a blue background.
 */
export default function BrandMark({ size = "sm", inverse = false }: { size?: "sm" | "lg"; inverse?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        inverse ? "bg-white text-primary" : "bg-primary text-white",
        size === "lg" ? "size-13 rounded-2xl text-2xl" : "size-8 rounded-lg",
      )}>
      ✦
    </div>
  );
}
