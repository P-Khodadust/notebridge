type HasDue = { due: string | null };

/** Splits tasks by when they are due. Days are YYYY-MM-DD, so they compare as text. */
export function groupByDue<T extends HasDue>(tasks: T[], today: string) {
  const groups = [
    { name: "Overdue", tasks: tasks.filter(({ due }) => due && due < today) },
    { name: "Today", tasks: tasks.filter(({ due }) => due === today) },
    { name: "Upcoming", tasks: tasks.filter(({ due }) => due && due > today) },
    { name: "No due date", tasks: tasks.filter(({ due }) => !due) },
  ];
  return groups.filter((group) => group.tasks.length > 0);
}
