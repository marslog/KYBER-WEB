import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ServerPlanPanel from "@/components/sections/ServerPlanPanel";
import { getPortalSessionFromCookies } from "@/lib/portalSessionServer";
import { isPortalAdmin, SERVER_PLAN_NAV } from "@/lib/portalSession";

export const metadata: Metadata = {
  title: `${SERVER_PLAN_NAV.label} — KYBER`,
  description: SERVER_PLAN_NAV.description,
};

export default async function ServerPlanPage() {
  const session = await getPortalSessionFromCookies();
  if (!isPortalAdmin(session)) {
    redirect("/resources?login=required");
  }

  return (
    <main className="relative bg-[var(--bg)] min-h-screen text-[var(--text)]">
      <Navbar />

      <section className="pt-28 pb-12 md:pt-36 md:pb-14 bg-[var(--bg)] border-b border-[var(--border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--bg-subtle)] text-[var(--text)] mb-3 border border-[var(--border)] font-mono uppercase tracking-wider">
            Administrator Infrastructure Map
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            {SERVER_PLAN_NAV.label}
          </h1>
          <p className="text-base text-[var(--text-secondary)] leading-relaxed mt-3 max-w-3xl">
            Interactive 36U rack front elevation, IP allocation map, and live ON / OFF power status for KYBER Office servers, switches, and firewalls. Signed in as{" "}
            <span className="font-semibold text-[var(--text)]">{session?.username}</span>.
          </p>
        </div>
      </section>

      <section className="section-shell bg-[var(--bg-subtle)] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ServerPlanPanel />
        </div>
      </section>

      <Footer />
    </main>
  );
}
