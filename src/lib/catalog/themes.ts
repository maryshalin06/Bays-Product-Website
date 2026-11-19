/**
 * Category colour themes. Literal class strings so Tailwind can see them.
 * Palette follows the brief: Masala = turmeric + chilli, Milk = cobalt + soft
 * green, Oils = warm golds, Jewels = burgundy + gold, Silks = rose +
 * terracotta + forest.
 */
export interface CategoryTheme {
  label: string;
  /** Card/background surface */
  surface: string;
  /** Foreground text on that surface */
  text: string;
  /** Accent used for pills and rules */
  accent: string;
}

export const categoryThemes: Record<string, CategoryTheme> = {
  masala: { label: "Masala", surface: "bg-turmeric", text: "text-forest", accent: "bg-chilli" },
  milk: { label: "Milk", surface: "bg-cobalt", text: "text-white", accent: "bg-sage" },
  oils: { label: "Oils", surface: "bg-[#E8A93A]", text: "text-forest", accent: "bg-[#F6D27A]" },
  jewels: { label: "Jewels", surface: "bg-burgundy", text: "text-[#F3DFA8]", accent: "bg-gold" },
  silks: { label: "Silks", surface: "bg-rose", text: "text-white", accent: "bg-terracotta" },
  default: { label: "Bay's", surface: "bg-forest", text: "text-cream", accent: "bg-turmeric" },
};
