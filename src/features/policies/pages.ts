export const policyPages = [
  { path: "/terms-and-conditions", label: "Terms & Conditions" },
  { path: "/privacy-policy", label: "Privacy Policy" },
  { path: "/cookie-settings", label: "Cookie Settings" },
] as const;

export type PolicyPath = typeof policyPages[number]["path"];
