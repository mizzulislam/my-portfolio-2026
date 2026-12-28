export const contactLimits = { name: 100, lastname: 100, email: 254, subject: 180, message: 1000 } as const;
export const contactMinimum = { name: 2, lastname: 1, email: 5, subject: 3, message: 10 } as const;
export const contactEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export type ContactField = keyof typeof contactLimits;

export function normalizeContact(input: Record<ContactField, string>) {
  return {
    name: input.name.trim(), lastname: input.lastname.trim(), email: input.email.trim().toLowerCase(),
    subject: input.subject.trim(), message: input.message.trim(),
  };
}
