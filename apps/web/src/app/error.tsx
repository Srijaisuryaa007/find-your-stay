"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[StayFinder Error Boundary]", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 text-center">
      <div className="w-full rounded-[24px] border border-border bg-card p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Temporary Issue
        </p>
        <h2 className="mt-2 text-xl font-bold tracking-tight text-foreground">
          Something went wrong
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          We encountered an unexpected error. Please try refreshing this view.
        </p>
        <Button
          onClick={reset}
          className="mt-6 w-full bg-[#382548] text-white hover:bg-[#2E1E3C]"
        >
          Try again
        </Button>
      </div>
    </div>
  );
}
