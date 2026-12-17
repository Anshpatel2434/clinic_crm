"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Lock, X } from "lucide-react";
import { LoginScreen } from "./LoginScreen";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { Toasts } from "./Toasts";
import { useStore } from "@/lib/store";
import { can } from "@/lib/rbac";
import { findItem } from "@/lib/nav";
import { EmptyState, Button } from "@/components/ui/base";

/**
 * One white sheet floating on a grey page, split into a sidebar and a
 * content column — the layout from the references.
 *
 * The sheet only floats in the middle sizes. A phone gets it edge to
 * edge, because a rounded card inset on a 375px viewport wastes the width
 * the content needs — and so does a laptop, for the opposite reason: at
 * 1366 or 1440 the inset and the corner radius eat the screen the work
 * actually needs, and a 24px corner at that scale reads as decoration.
 * Flat to the edges from `lg` up.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const [menu, setMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { s } = useStore();
  const path = usePathname();

  // If a role can't see a screen, say so plainly instead of showing an error.
  const item = findItem(path);
  const allowed = !item || item.need.some((p) => can(s.role, p));

  // Nothing behind this is reachable without picking a staff login first.
  if (!s.signedIn) return <LoginScreen />;

  return (
    <div className="h-screen overflow-hidden bg-canvas p-0 sm:p-3 lg:p-0">
      <div className="flex h-full min-h-0 overflow-hidden rounded-none bg-sheet sm:rounded-4xl sm:shadow-sheet lg:rounded-none lg:shadow-none">
        <div className="hidden lg:block">
          <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenu={() => setMenu(true)} />

          <main className="scroll-thin min-h-0 flex-1 overflow-y-auto bg-sheet">
            <div className="mx-auto w-full max-w-[1320px] px-4 py-5 lg:px-8 lg:py-7">
              {allowed ? (
                children
              ) : (
                <div className="card">
                  <EmptyState
                    icon={Lock}
                    title="This screen is not part of your role"
                    body={`A ${s.role} cannot open ${item?.label}. Switch role from the account menu.`}
                    action={
                      <Button href="/" variant="primary">
                        Go to the dashboard
                      </Button>
                    }
                  />
                </div>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* narrow screens get the same sidebar as a drawer */}
      {menu && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]" onClick={() => setMenu(false)} />
          <div className="absolute left-0 top-0 h-full animate-slide-in shadow-pop">
            <Sidebar onNavigate={() => setMenu(false)} />
          </div>
          <button
            onClick={() => setMenu(false)}
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-sheet text-ink shadow-pop"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <Toasts />
    </div>
  );
}
