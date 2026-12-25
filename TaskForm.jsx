export const STATUS = { PENDING: 'Pending', IN_PROGRESS: 'In Progress', COMPLETED: 'Completed' };
export const PRIORITY = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High' };
export const options = map => Object.entries(map).map(([v, l]) => <option key={v} value={v}>{l}</option>);

export default function TaskForm({ task, onSave, onClose }) {
  const submit = e => { e.preventDefault(); onSave(Object.fromEntries(new FormData(e.target))); };
  return (
    <div className="fixed inset-0 bg-black/50 grid place-items-center p-4 z-20" onKeyDown={e => e.key === 'Escape' && onClose()}>
      <form onSubmit={submit} role="dialog" aria-modal="true" className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-full overflow-auto space-y-3">
        <h2 className="text-xl font-semibold">{task.id ? 'Edit task' : 'New task'}</h2>
        <label className="block">Title<input name="title" autoFocus required maxLength="120" defaultValue={task.title} className="field" /></label>
        <label className="block">Description<textarea name="description" rows="3" maxLength="2000" defaultValue={task.description} className="field" /></label>
        <div className="grid sm:grid-cols-3 gap-3">
          <label>Status<select name="status" defaultValue={task.status || 'PENDING'} className="field">{options(STATUS)}</select></label>
          <label>Priority<select name="priority" defaultValue={task.priority || 'MEDIUM'} className="field">{options(PRIORITY)}</select></label>
          <label>Due date<input type="date" name="dueDate" defaultValue={task.dueDate || ''} className="field" /></label>
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="btn">Save task</button>
        </div>
      </form>
    </div>
  );
}
