import { GROUP_LABEL, type TaskDef, type TaskGroup } from '../lib/tasks';

interface Props {
  tasks: TaskDef[];
  done: Record<string, boolean>;
  onToggle: (taskId: string) => void;
  disabled?: boolean;
}

const ORDER: TaskGroup[] = ['salat', 'ramadan', 'amalan'];

export default function TaskChecklist({ tasks, done, onToggle, disabled }: Props) {
  return (
    <div className="space-y-5">
      {ORDER.map((group) => {
        const items = tasks.filter((t) => t.group === group);
        if (items.length === 0) return null;
        return (
          <section key={group} aria-labelledby={`grp-${group}`}>
            <h3 id={`grp-${group}`} className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide opacity-60">
              {GROUP_LABEL[group]}
            </h3>
            <ul className="space-y-1">
              {items.map((task) => {
                const checked = !!done[task.id];
                return (
                  <li key={task.id}>
                    <label
                      className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl px-3 transition-colors ${
                        checked ? 'bg-zamrud-50 dark:bg-zamrud-900' : 'hover:bg-zinc-100 dark:hover:bg-zamrud-900/50'
                      } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                    >
                      <input
                        type="checkbox"
                        className="h-6 w-6 shrink-0 accent-zamrud-600"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => onToggle(task.id)}
                      />
                      <span className={checked ? 'opacity-60 line-through' : ''}>{task.label}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
