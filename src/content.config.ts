import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { tools } from './data/tools';
import { standaloneToolsNewestFirst } from './data/standalone-tools';

const toolIds = new Set([
  ...tools.map(({ id }) => id),
  ...standaloneToolsNewestFirst.map(({ id }) => id),
]);

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    toolId: z.string().refine((id) => toolIds.has(id), 'Choose a tool in the site registry.'),
    author: z.string(),
    heroImage: z.string().optional(),
    slug: z.string().optional(),
    metaTitle: z.string().optional(),
    canonical: z.string().url().optional(),
    category: z.string().optional(),
    primaryKeyword: z.string().optional(),
    secondaryKeywords: z.array(z.string()).optional(),
    ogTitle: z.string().optional(),
    ogDescription: z.string().optional(),
    readingTime: z.string().optional(),
    draft: z.boolean().optional(),
    tags: z.array(z.string()).optional(),
  })
});

export const collections = { blog };
