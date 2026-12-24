import { z } from 'zod';

export const specSchema = z.object({ label: z.string().trim().max(120), value: z.string().trim().max(300) });

export const variantSchema = z.object({
  name: z.string().trim().min(1).max(120),
  sku: z.string().trim().max(80).optional().nullable(),
  priceDelta: z.number().optional().default(0),
  stockQty: z.number().int().min(0).optional().default(0),
  active: z.boolean().optional().default(true),
});

export const productSchema = z.object({
  nameAr: z.string().trim().min(2).max(200),
  nameEn: z.string().trim().min(2).max(200),
  slug: z
    .string()
    .trim()
    .max(160)
    .regex(/^[a-z0-9\u0600-\u06FF-]*$/i, 'invalid slug')
    .optional()
    .or(z.literal('')),
  categoryId: z.number().int().positive().optional().nullable(),
  descriptionAr: z.string().trim().max(5000).optional().nullable(),
  descriptionEn: z.string().trim().max(5000).optional().nullable(),
  price: z.number().min(0).nullable().optional(),
  comparePrice: z.number().min(0).nullable().optional(),
  sku: z.string().trim().max(80).optional().nullable(),
  barcode: z.string().trim().max(80).optional().nullable(),
  stockQty: z.number().int().min(0).optional().default(0),
  lowStockThreshold: z.number().int().min(0).optional().default(5),
  backorders: z.boolean().optional().default(false),
  warrantyInfo: z.string().trim().max(1000).optional().nullable(),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  featured: z.boolean().optional().default(false),
  images: z.array(z.string().trim().max(500)).max(10).optional().default([]),
  specs: z.array(specSchema).max(40).optional().default([]),
  colors: z.array(z.string().trim().max(60)).max(20).optional().default([]),
  metaTitle: z.string().trim().max(200).optional().nullable(),
  metaDescription: z.string().trim().max(350).optional().nullable(),
  variants: z.array(variantSchema).max(30).optional().default([]),
});

export type ProductPayload = z.infer<typeof productSchema>;
