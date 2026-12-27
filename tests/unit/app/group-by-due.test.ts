import { expect, it } from "vitest";
import { groupByDue } from "@/app/(dashboard)/tasks/group-by-due";

it("groups tasks around today and leaves out empty groups", () => {
  const tasks = ["2026-03-30", "2026-03-31", "2026-04-01", null].map((due) => ({ due }));

  expect(groupByDue(tasks, "2026-03-31")).toEqual([
    { name: "Overdue", tasks: [{ due: "2026-03-30" }] },
    { name: "Today", tasks: [{ due: "2026-03-31" }] },
    { name: "Upcoming", tasks: [{ due: "2026-04-01" }] },
    { name: "No due date", tasks: [{ due: null }] },
  ]);
  expect(groupByDue([], "2026-03-31")).toEqual([]);
});
