"use client";

import clsx from "clsx";
import { useState } from "react";
import { ArrowRight, Check, Lock, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { ROLE_BLURB, ROLE_LABEL } from "@/lib/rbac";
import { Avatar } from "@/components/ui/base";
import { Logo } from "@/components/shell/Logo";

/**
 * The sign-in screen.
 *
 * The quotation sells "separate logins — each staff member sees only what
 * their role needs", so the product has to open on that, not on a full
 * dashboard. Picking a person here is what sets the role, and every screen
 * behind it is filtered by that choice.
 *
 * There is no password: this is a demo, and a fake password box that
 * accepts anything is worse than none. The staff list stands in for it,
 * and the note says plainly what the real thing does.
 */
export function LoginScreen() {
  const { s, dispatch } = useStore();
  const [picked, setPicked] = useState<string>("u-admin");

  const staff = s.users.filter((u) => u.active);
  const chosen = staff.find((u) => u.id === picked);

  function go() {
    if (chosen) dispatch({ type: "signIn", userId: chosen.id });
  }

  return (
    <div className="min-h-screen bg-canvas p-0 sm:p-3 lg:p-4">
      <div className="flex min-h-screen overflow-hidden bg-sheet sm:min-h-[calc(100vh-24px)] sm:rounded-4xl sm:shadow-sheet lg:min-h-[calc(100vh-32px)]">
        {/* --- the brand side; hidden on a phone, where it is just a banner --

            This panel used to be solid brand rose, which gave the logo
            nowhere to stand. On it the mark was a pale pink on a strong
            pink; knocked out to white it lost the gaps that tell the hands
            from the child and went to a blob at the size it actually
            renders. Both failures had the same cause: a detailed,
            light-inked, multi-coloured mark cannot sit on a saturated
            field. So the field is made of the logo's own colour instead —
            the palest step of the same rose. The logo goes on it as
            itself, at full colour and full detail, with no card and no
            knockout, and the panel still reads as the clinic's. */}
        <div className="relative hidden w-[42%] shrink-0 flex-col justify-between bg-gradient-to-b from-brand-50 to-brand-100 p-10 lg:flex">
          <Logo height={40} />

          <div>
            <h2 className="max-w-[18ch] text-[34px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink">
              Every enquiry, from every channel, in one place.
            </h2>
            <p className="mt-4 max-w-[38ch] text-body leading-relaxed text-ink-muted">
              Meta ads, WhatsApp, the website and phone calls arrive here on their own, go to a
              caller, and are tracked until treatment begins.
            </p>

            <ul className="mt-8 space-y-2.5">
              {[
                "Each staff member sees only what their role needs",
                "Every view, change and download is logged",
                "Stored in India, encrypted, backed up daily",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5 text-label text-ink-muted">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" strokeWidth={2.5} />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-caption text-ink-faint">Built by Okra Tech Labs</p>
        </div>

        {/* --- the staff picker --------------------------------------------- */}
        <div className="scroll-thin flex min-w-0 flex-1 flex-col overflow-y-auto px-5 py-8 sm:px-10 lg:px-14 lg:py-10">
          <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center">
            <div className="mb-7 lg:hidden">
              <Logo height={30} />
            </div>

            <h1 className="text-h1 text-ink">Sign in</h1>
            <p className="mt-1.5 text-body text-ink-muted">
              Choose your name. What you can see and do depends on your role.
            </p>

            <ul className="mt-6 space-y-2">
              {staff.map((u) => {
                const on = u.id === picked;
                return (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => setPicked(u.id)}
                      onDoubleClick={go}
                      aria-pressed={on}
                      className={clsx(
                        "flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors focus-ring",
                        on
                          ? "border-brand-400 bg-brand-50/60"
                          : "border-line bg-sheet hover:border-line-strong hover:bg-hover"
                      )}
                    >
                      <Avatar initials={u.initials} tone={u.tone} size="md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-label font-semibold text-ink">{u.name}</span>
                        <span className="block truncate text-caption text-ink-faint">
                          {u.title} · {ROLE_LABEL[u.role]}
                        </span>
                      </span>
                      <span
                        className={clsx(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                          on ? "border-brand-500 bg-brand-500" : "border-line-strong"
                        )}
                      >
                        {on && <Check className="h-3 w-3 text-white" strokeWidth={3.5} />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {chosen && (
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-sunken px-3.5 py-2.5 text-caption leading-snug text-ink-muted">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint" />
                <span>
                  <span className="font-semibold text-ink">{ROLE_LABEL[chosen.role]}:</span>{" "}
                  {ROLE_BLURB[chosen.role]}
                </span>
              </p>
            )}

            <button
              onClick={go}
              className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-500 text-label font-semibold text-white transition-colors hover:bg-brand-600 focus-ring"
            >
              Sign in as {chosen ? chosen.name.split(" ").slice(-1)[0] : "staff"}
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
            </button>

            <p className="mt-5 flex items-start gap-2 text-caption leading-snug text-ink-faint">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              In the live clinic this screen asks for a password and a one-time code sent to the
              staff member's phone. This demo skips both so you can look around.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
