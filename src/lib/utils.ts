import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Sizes named in src/styles.css, so later classes replace them like the built-in ones.
const twMerge = extendTailwindMerge({
  extend: { theme: { spacing: ["control"], text: ["title", "stat"] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
