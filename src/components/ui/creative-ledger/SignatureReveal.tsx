import React from "react";
import { motion } from "motion/react";
import { cn } from "@/src/lib/utils";

export function SignatureReveal({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 54"
      fill="none"
      aria-label="Signature"
      className={cn("w-40 sm:w-48 h-auto text-primary", className)}
    >
      <motion.path
        d="M12 38 C24 14, 34 10, 32 36 C30 44, 44 18, 52 24 C58 28, 52 39, 64 34 C76 28, 84 14, 90 12 C94 11, 86 38, 96 36 C106 34, 114 22, 122 28 C128 32, 126 38, 138 32 C152 25, 168 16, 178 26 C185 32, 174 42, 194 34 C210 28, 228 24, 248 26"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.4, ease: "easeInOut", delay: 0.25 }}
      />
    </svg>
  );
}
