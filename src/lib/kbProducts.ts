export type KbProductId = "kyber-hci" | "marsloq" | "krg-security" | "general";

export interface KbProductMeta {
  id: KbProductId;
  name: string;
  code: string;
  tagline: string;
  modules: string[];
  logo?: string;
  featured?: boolean;
}

export const KB_PRODUCTS: readonly KbProductMeta[] = [
  {
    id: "kyber-hci",
    name: "KYBER HCI",
    code: "HCI",
    tagline: "Hyper-Converged Infrastructure, Virtualization, Storage & Migration",
    modules: ["KSV Hypervisor", "KSAN Storage", "VMware Migration", "Backup & DR", "Cluster HA"],
    logo: "/assets/logos/kyber-hci-clean.png",
    featured: true,
  },
  {
    id: "marsloq",
    name: "MARSLOQ",
    code: "MSL",
    tagline: "Centralized Log Management, SIEM, Device Monitoring & JARVIS AI",
    modules: ["Log Appliance", "SIEM & Security", "Device Monitoring", "Mini SOC Mobile", "Compliance"],
    logo: "/assets/logos/marsloq-clean.png",
    featured: true,
  },
  {
    id: "krg-security",
    name: "KRG & Security",
    code: "KRG",
    tagline: "KYBER Ransomware Guard, Workload Isolation & Security Hardening",
    modules: ["KRG Guard", "Ransomware Protection", "Zero-Trust Policy", "Audit Hardening"],
    featured: false,
  },
  {
    id: "general",
    name: "General & Hardware",
    code: "GEN",
    tagline: "Turnkey Rack Appliances, Licensing, BIOS/IPMI & General Operations",
    modules: ["Turnkey Appliances", "IPMI / BIOS", "License Portal", "General Guides"],
    featured: false,
  },
] as const;

const VALID_PRODUCT_IDS = new Set<string>(KB_PRODUCTS.map((p) => p.id));

export function isValidKbProductId(val: unknown): val is KbProductId {
  return typeof val === "string" && VALID_PRODUCT_IDS.has(val);
}

export function inferKbProduct(post: {
  product?: string;
  title?: string;
  summary?: string;
  tags?: string[];
}): KbProductId {
  if (isValidKbProductId(post.product)) return post.product;

  const haystack = [
    post.title || "",
    post.summary || "",
    ...(Array.isArray(post.tags) ? post.tags : []),
  ]
    .join(" ")
    .toLowerCase();

  if (/marsloq|marslog|jarvis|syslog|opensearch|siem|eps|log\b|พรบ|pdpa|snmp/.test(haystack)) {
    return "marsloq";
  }
  if (/krg|ransomware/.test(haystack)) {
    return "krg-security";
  }
  if (
    /hci|ksv|ksan|knet|vmware|hypervisor|cluster|baremetal|virtualization|backup|migration/.test(
      haystack,
    )
  ) {
    return "kyber-hci";
  }
  return "general";
}

export function getKbProductMeta(productId?: string): KbProductMeta {
  return KB_PRODUCTS.find((p) => p.id === productId) ?? KB_PRODUCTS[0];
}

export interface KbPost {
  id: string;
  product: KbProductId;
  title: string;
  slug: string;
  category: string;
  tags: string[];
  summary: string;
  content: string;
  author: string;
  createdAt: string;
  updatedAt: string;
}

export interface KbPostInput {
  product?: KbProductId;
  title: string;
  category: string;
  tags?: string[];
  summary: string;
  content: string;
}
