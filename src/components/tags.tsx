import { Badge } from "@/components/ui/badge";

export function Tags({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <ul aria-label="Tags" className="flex flex-wrap gap-1">
      {tags.map((tag) => (
        <Badge key={tag} variant="outline" render={<li />} className="text-muted-foreground">
          {tag}
        </Badge>
      ))}
    </ul>
  );
}

/** Reads the comma-separated text of a tags field. */
export const parseTags = (text: string) => [
  ...new Set(
    text
      .toLowerCase()
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
  ),
];
