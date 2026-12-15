import path from "path";
import { randomUUID } from "crypto";
import {
  readPersistentStore,
  writePersistentStore,
  type PersistentStoreSpec,
} from "@/lib/persistentJsonStore";

import {
  KB_PRODUCTS,
  getKbProductMeta,
  inferKbProduct,
  isValidKbProductId,
  type KbPost,
  type KbPostInput,
  type KbProductId,
  type KbProductMeta,
} from "@/lib/kbProducts";

export {
  KB_PRODUCTS,
  getKbProductMeta,
  inferKbProduct,
  isValidKbProductId,
  type KbPost,
  type KbPostInput,
  type KbProductId,
  type KbProductMeta,
};

interface KbStoreFile {
  version: 1;
  items: KbPost[];
}

const STORE_PATH = path.join(process.cwd(), "data", "kb-posts.json");

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const REMOVED_LEGACY_POST_IDS = new Set(["kb-db4858f3"]);

function createSeedStore(): KbStoreFile {
  return {
    version: 1,
    items: [],
  };
}

function isValidKbStore(candidate: unknown): candidate is KbStoreFile {
  if (!candidate || typeof candidate !== "object") return false;
  const obj = candidate as Partial<KbStoreFile>;
  return obj.version === 1 && Array.isArray(obj.items);
}

const KB_STORE_SPEC: PersistentStoreSpec<KbStoreFile> = {
  kvKey: "kyber:portal:kb-posts:v1",
  diskPath: STORE_PATH,
  tmpFileName: "kyber-kb-posts.json",
  validate: isValidKbStore,
  createSeed: createSeedStore,
};

async function persistStore(store: KbStoreFile): Promise<void> {
  await writePersistentStore(KB_STORE_SPEC, store);
}

export async function loadKbStore(): Promise<KbStoreFile> {
  const store = await readPersistentStore(KB_STORE_SPEC);
  if (store.items.some((item) => REMOVED_LEGACY_POST_IDS.has(item.id))) {
    store.items = store.items.filter((item) => !REMOVED_LEGACY_POST_IDS.has(item.id));
    await persistStore(store);
  }
  store.items = store.items.map((item) => ({
    ...item,
    product: inferKbProduct(item),
  }));
  return store;
}

export async function listKbPosts(): Promise<KbPost[]> {
  const store = await loadKbStore();
  return [...store.items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getKbPostById(idOrSlug: string): Promise<KbPost | null> {
  const store = await loadKbStore();
  const key = decodeURIComponent(idOrSlug).trim();
  return (
    store.items.find((item) => item.id === key || item.slug === key) || null
  );
}

export async function createKbPost(
  input: KbPostInput,
  author: string
): Promise<KbPost> {
  if (!input.title.trim()) throw new Error("Post title is required.");
  if (!input.content.trim()) throw new Error("Post content is required.");

  const store = await loadKbStore();
  const now = new Date().toISOString();
  const id = `kb-${randomUUID().slice(0, 8)}`;
  const slug = `${slugify(input.title)}-${id.slice(3)}`;

  const cleanPreview = input.content
    .replace(/^\[[^\]]+\]:\s*\S+\s*$/gm, "")
    .replace(/!\[([^\]]*)\](?:\([^)]+\)|\[[^\]]+\])/g, "$1")
    .replace(/[#*`>-]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const resolvedProduct = isValidKbProductId(input.product)
    ? input.product
    : inferKbProduct(input);

  const post: KbPost = {
    id,
    product: resolvedProduct,
    title: input.title.trim(),
    slug,
    category: input.category.trim() || "General",
    tags: Array.isArray(input.tags)
      ? input.tags.map((t) => t.trim()).filter(Boolean)
      : [],
    summary: input.summary.trim() || cleanPreview.slice(0, 160),
    content: input.content.trim(),
    author,
    createdAt: now,
    updatedAt: now,
  };

  store.items.unshift(post);
  await persistStore(store);
  return post;
}

export async function updateKbPost(
  id: string,
  input: Partial<KbPostInput>,
  _updatedBy: string
): Promise<KbPost> {
  const store = await loadKbStore();
  const idx = store.items.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error("Knowledge Base post not found.");

  const existing = store.items[idx];
  const now = new Date().toISOString();

  const updated: KbPost = {
    ...existing,
    ...(isValidKbProductId(input.product) && { product: input.product }),
    ...(input.title !== undefined && {
      title: input.title.trim(),
      slug: `${slugify(input.title)}-${existing.id.slice(3)}`,
    }),
    ...(input.category !== undefined && { category: input.category.trim() }),
    ...(input.tags !== undefined && {
      tags: input.tags.map((t) => t.trim()).filter(Boolean),
    }),
    ...(input.summary !== undefined && { summary: input.summary.trim() }),
    ...(input.content !== undefined && { content: input.content.trim() }),
    updatedAt: now,
  };

  store.items[idx] = updated;
  await persistStore(store);
  return updated;
}

export async function deleteKbPost(id: string): Promise<boolean> {
  const store = await loadKbStore();
  const initialLength = store.items.length;
  store.items = store.items.filter((p) => p.id !== id);
  if (store.items.length === initialLength) return false;

  await persistStore(store);
  return true;
}
