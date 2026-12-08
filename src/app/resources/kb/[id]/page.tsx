import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import KbArticleFullPage from "@/components/sections/KbArticleFullPage";
import { getKbPostById } from "@/lib/kbStore";
import { isPortalAdmin } from "@/lib/portalSession";
import { getPortalSessionFromCookies } from "@/lib/portalSessionServer";

interface KbArticlePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: KbArticlePageProps): Promise<Metadata> {
  const { id } = await params;
  const session = await getPortalSessionFromCookies();
  if (!session) {
    return { title: "Knowledge Base — KYBER" };
  }

  const post = await getKbPostById(id);
  if (!post) {
    return { title: "Guide Not Found — KYBER Knowledge Base" };
  }

  return {
    title: `${post.title} — KYBER Knowledge Base`,
    description: post.summary,
  };
}

export default async function KbArticlePage({ params }: KbArticlePageProps) {
  const session = await getPortalSessionFromCookies();
  if (!session) {
    redirect("/resources?login=required");
  }

  const { id } = await params;
  const post = await getKbPostById(id);
  if (!post) {
    notFound();
  }

  const isAdmin = isPortalAdmin(session);

  return (
    <main className="relative bg-[var(--bg)] min-h-screen text-[var(--text)]">
      <Navbar />
      <KbArticleFullPage initialPost={post} isAdmin={isAdmin} />
      <Footer />
    </main>
  );
}
