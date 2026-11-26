import { tools } from '../data/tools';
import { imageCompressorVariants } from '../data/variants/image-compressor';
import type { ImageCompressorVariant } from '../data/variants/image-compressor';

const toolSlugOverrides: Record<string, string> = {
  'word-counter': 'free-online-word-counter',
};

function toSlug(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getToolSlug(toolId: string): string {
  const tool = tools.find(({ id }) => id === toolId);
  if (!tool) throw new Error(`Unknown tool ID: ${toolId}`);
  return toolSlugOverrides[tool.id] ?? toSlug(tool.title);
}

export function getToolIdBySlug(slug: string): string | undefined {
  return tools.find((tool) => getToolSlug(tool.id) === slug)?.id;
}

export function getToolPath(toolId: string): string {
  return `/${getToolSlug(toolId)}/`;
}

export function getImageCompressorVariantSlug(variant: ImageCompressorVariant): string {
  return toSlug(variant.heading);
}

const imageCompressorVariantSlugs = new Set(imageCompressorVariants.map(getImageCompressorVariantSlug));

export function isImageCompressorVariantSlug(slug: string): boolean {
  return imageCompressorVariantSlugs.has(slug);
}

export function getImageCompressorVariantPath(variant: ImageCompressorVariant): string {
  return `/${getImageCompressorVariantSlug(variant)}/`;
}
