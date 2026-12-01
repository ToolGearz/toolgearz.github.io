export interface StandaloneTool {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  href: string;
  component?: string;
  seoTitle?: string;
  seoDescription?: string;
}

// Add React tools as src/components/tools/<component>.tsx and register their component here.
// Keep newest standalone routes first.
export const standaloneToolsNewestFirst: StandaloneTool[] = [
  {
    id: 'image-website-compressor',
    title: 'Image & Website Asset Compressor',
    description:
      'Compress images for email, forms, and websites, plus minify HTML, CSS, and JavaScript locally in your browser.',
    category: 'Image & media',
    icon: '🖼️',
    href: '/tools/image-website-compressor/',
    component: 'ImageWebsiteCompressor',
    seoTitle: 'Image Compressor for Email & Websites | ToolGearz',
    seoDescription:
      'Compress images for email, websites, and upload limits with WebP, JPEG, PNG, resize presets, and target file-size controls. Free browser-based tool with no uploads.',
  },
  {
    id: 'urdu-message-rewriter-tone-editor',
    title: 'Urdu Message Rewriter & Tone Editor',
    description:
      'Rewrite Urdu and Roman Urdu messages in a polite, professional, friendly, or concise tone.',
    category: 'Text & Writing',
    icon: 'ا',
    href: '/tools/urdu-message-rewriter-tone-editor/',
    component: 'UrduMessageRewriterToneEditor',
    seoTitle: 'Roman Urdu Message Rewriter & Tone Editor | ToolGearz',
    seoDescription:
      'Rewrite WhatsApp replies and client messages in Urdu or Roman Urdu with polite, professional, friendly, or concise tone options. Free, private browser tool—no uploads.',
  },
  {
    id: 'text-hash-html-entities-converter',
    title: 'Text Hash & HTML Entity Converter',
    description:
      'Generate SHA text hashes or encode and decode HTML entities in one free, private browser tool.',
    category: 'Developer & Code',
    icon: '🔣',
    href: '/tools/text-hash-html-entities-converter/',
    component: 'TextHashHtmlEntitiesTool',
    seoTitle: 'Online Text Hash Generator & HTML Entity Converter | ToolGearz',
    seoDescription:
      'Generate SHA-256, SHA-512, SHA-384, or SHA-1 text hashes, then encode or decode HTML entities in one free browser tool. No uploads; named, decimal, and hex formats.',
  },
  {
    id: 'freight-rate-per-mile-calculator',
    title: 'Freight Rate Per Mile & Load Profit Calculator',
    description:
      'Calculate all-in rate per mile, fuel cost, deadhead impact, breakeven rate, and net profit for trucking loads.',
    category: 'Moving & travel',
    icon: '🚚',
    href: '/tools/freight-rate-per-mile-calculator/',
    component: 'freight-rate-per-mile-calculator',
  },
  {
    id: 'semi-truck-fuel-cost-calculator',
    title: 'Semi Truck Fuel Cost & Surcharge Calculator',
    description:
      'Estimate commercial truck fuel costs, freight fuel surcharges, and idling expenses.',
    category: 'Moving & travel',
    icon: '🚛',
    href: '/tools/semi-truck-fuel-cost-calculator/',
  },
  {
    id: 'moving-truck-fuel-cost-calculator',
    title: 'Moving Truck Fuel Cost Calculator',
    description: 'Estimate fuel costs for U-Haul, Penske, and Budget trucks.',
    category: 'Moving & travel',
    icon: '⛽',
    href: '/tools/moving-truck-fuel-cost-calculator/',
  },
];
