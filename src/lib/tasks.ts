import type { Module, Task } from "./types";

/** Modules for a task, ranked with the same weights the search uses for a recognised task. */
export function rankForTask(task: Task, modules: Pick<Module, "id" | "q" | "tasks">[]): { id: string; score: number }[] {
  return modules
    .filter((m) => m.tasks.includes(task.id) || task.boost?.includes(m.id) || (task.need.length > 0 && m.q.some((q) => task.need.includes(q))))
    .map((m) => {
      let s = m.q.reduce((a, q) => a + (task.prefer[q] ?? 0), 0);
      if (task.boost?.includes(m.id)) s += 6;
      if (m.tasks.includes(task.id)) s += 4;
      if (task.penalty?.some((p) => p === m.id || m.q.includes(p))) s -= 3;
      return { id: m.id, score: s };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}
