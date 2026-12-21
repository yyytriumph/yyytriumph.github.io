import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const tracks = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/tracks' }),
  schema: z.object({
    title: z.string(),
    duration: z.string(),
    model: z.string(),
    order: z.number(),
    date: z.coerce.date(),
    synthesis: z.enum(['waveguide', 'bowed', 'modal', 'nonlinear']),
    freq: z.number().positive().optional(),
    soundcloudUrl: z.string().optional(),
  }),
});

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    excerpt: z.string(),
  }),
});

export const collections = { tracks, notes };
