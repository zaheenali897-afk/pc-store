"use client";

import { createContext, startTransition, use, useActionState, useId } from "react";
import type { FormState } from "@/lib/form";

const Pending = createContext(false);

/** A form that shows the answer from its server action. It also works before JavaScript has loaded. */
export function ActionForm({ action, children, className, confirm }: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  confirm?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  // Sending it by hand keeps what was typed when the answer is an error.
  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || (confirm && !window.confirm(confirm))) return;
    const data = new FormData(event.currentTarget, event.nativeEvent.submitter);
    startTransition(() => formAction(data));
  }

  return (
    <form action={formAction} className={className} onSubmit={submit}>
      <Pending value={pending}>{children}</Pending>
      <p role="status" className={state.error ? "text-bad" : state.message ? "text-good" : "hidden"}>{state.error ?? state.message}</p>
    </form>
  );
}

export function SubmitButton({ children, className = "button-primary", ...rest }: React.ComponentProps<"button">) {
  const pending = use(Pending);
  return (
    <button type="submit" className={className} aria-disabled={pending} {...rest}>
      {pending ? "Working…" : children}
    </button>
  );
}

type FieldProps = { label: string; hint?: string; className?: string } & (
  | ({ as?: "input" } & React.ComponentProps<"input">)
  | ({ as: "textarea" } & React.ComponentProps<"textarea">)
  | ({ as: "select" } & React.ComponentProps<"select">)
);

export function Field({ label, hint, className, ...props }: FieldProps) {
  const id = useId();
  const shared = { id, className: "field mt-2", "aria-describedby": hint ? `${id}-hint` : undefined };
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {!props.required && props.as !== "select" && !props.readOnly && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {props.as === "textarea" ? <textarea rows={5} {...withoutAs(props)} {...shared} /> : props.as === "select" ? <select {...withoutAs(props)} {...shared} /> : <input {...withoutAs(props)} {...shared} />}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  );
}

function withoutAs<T extends { as?: string }>({ as, ...rest }: T) {
  void as;
  return rest;
}

export function Check({ label, ...props }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" className="size-5 accent-primary" {...props} />
      {label}
    </label>
  );
}
