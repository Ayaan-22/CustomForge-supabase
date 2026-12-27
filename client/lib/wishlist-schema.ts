import { z } from "zod";

export const WishlistItemSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
});

export const WishlistSchema = WishlistItemSchema.array();
export type WishlistItem = z.infer<typeof WishlistItemSchema>;
