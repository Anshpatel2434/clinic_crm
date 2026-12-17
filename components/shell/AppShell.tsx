"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { Toasts } from "./Toasts";
import { useStore } from "@/lib/store";
import { can } from "@/lib/rbac";
import { findItem } from "@/lib/nav";
import { EmptyState, Button } from "@/components/ui/base";
import { Lock } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menu, setMenu] = useState(false);
  const { s } = useStore();
  const path = usePathname();

  // If a role can't see a screen, say so plainly instead of showing an error.
  const item = findItem(path);
  const allowed = !item || item.need.some((p) => can(s.role, p));

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]" onClick={() => setMenu(false)} />
          <div className="absolute left-0 top-0 h-full animate-slide-in">
            <Sidebar onNavigate={() => setMenu(false)} />
          </div>
          <button onClick={() => setMenu(false)} className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink" aria-label="Close menu">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMenu(true)} />
        <main className="scroll-thin flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1480px] px-4 py-6 lg:px-7 lg:py-7">
            {allowed ? (
              children
            ) : (
              <div className="card">
                <EmptyState
                  icon={Lock}
                  title="This screen is not part of your role"
                  body={`A ${s.role} does not have access to ${item?.label}. Switch the role at the top right to see how access changes.`}
                  action={<Button href="/" variant="primary">Go to the dashboard</Button>}
                />
              </div>
            )}
          </div>
        </main>
      </div>

      <Toasts />
    </div>
  );
}
