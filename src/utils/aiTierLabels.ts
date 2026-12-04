/** User-facing assistant mode labels; provider model names stay in the admin configuration. */
export function tierLabel(tier: "flash" | "strong", zh: boolean): string {
  if (tier === "flash") return zh ? "标准助手" : "Standard Assistant";
  return zh ? "慧选助手" : "Planning Assistant";
}
