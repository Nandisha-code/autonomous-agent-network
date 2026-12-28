import { z } from "zod";

/**
 * Normalise a list that may arrive as a comma-separated string
 * ("testing, quality analysis") or as an array (["testing", "quality
 * analysis"]) into a clean string array: split on commas, trim, drop
 * empties and duplicates. Used wherever the UI collects list fields in a
 * single text input so both shapes are accepted by the API.
 */
export const normalizeStringList = (value: string | string[]): string[] => [
  ...new Set(
    (Array.isArray(value) ? value.flatMap((item) => item.split(",")) : value.split(","))
      .map((item) => item.trim())
      .filter(Boolean),
  ),
];

/** Zod schema accepting a comma-separated string or an array of strings. */
export const stringList = (maxItems = 100, maxLength = 100) =>
  z
    .union([z.string(), z.array(z.string())])
    .transform(normalizeStringList)
    .pipe(z.array(z.string().min(1).max(maxLength)).max(maxItems));
