import * as z from "zod";

export const id = z.string().min(1).max(64);
export const title = z.string().trim().min(1, "Title can't be empty").max(200, "Titles can have up to 200 characters");
export const tag = z.string().trim().toLowerCase().min(1).max(40, "Tags can have up to 40 characters");
export const tags = z.array(tag).max(20, "Use up to 20 tags");

/** A calendar day without a time, so it means the same day in every timezone. */
export const day = z.iso.date("Use the format YYYY-MM-DD, for example 2026-03-31");

export const uniqueTags = (values: string[]) => [...new Set(values)];
