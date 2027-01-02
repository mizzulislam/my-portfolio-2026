import { createContext, useContext, type ComponentProps } from "react";
import { Input } from "@/src/components/ui/input";
import type { FormIssue } from "./useFormFeedback";

export const ValidationIssue = createContext<(FormIssue & { panel?: string }) | null>(null);

export function ValidatedInput({ id, ...props }: ComponentProps<typeof Input> & { id: string }) {
  const issue = useContext(ValidationIssue);
  const invalid = issue?.id === id;
  const descriptions = [props["aria-describedby"], invalid && id + "-error"].filter(Boolean).join(" ");
  return <>
    <Input {...props} id={id} aria-invalid={invalid || undefined} aria-describedby={descriptions || undefined} />
    {invalid && <span className="text-sm text-destructive" id={id + "-error"}>{issue.message}</span>}
  </>;
}
