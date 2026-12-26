import type { ReactNode } from "react";
import AppShell from "@/components/AppShell";
import { LangProvider } from "@/lib/lang-context";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <LangProvider>
      <AppShell>{children}</AppShell>
    </LangProvider>
  );
}
