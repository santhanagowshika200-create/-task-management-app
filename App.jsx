import { useEffect, useState } from 'react';
import { api } from './api';
import Auth from './Auth.jsx';
import TaskForm, { STATUS, PRIORITY, options } from './TaskForm.jsx';

const TONE = { LOW: 'border-l-sky-500', MEDIUM: 'border-l-amber-500', HIGH: 'border-l-red-600' };
const BADGE = { PENDING: 'bg-amber-100', IN_PROGRESS: 'bg-sky-100', COMPLETED: 'bg-emerald-100' };
const today = () => new Date().toLocaleDateString('en-CA');

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));
  const [tasks, setTasks] = useState([]);
  const [view, setView] = useState('ALL');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = (msg, bad) => setToast({ msg, bad });
  const logout = () => { localStorage.removeItem('token'); setUser(null); setTasks([]); setView('ALL'); setSearch(''); setPriority(''); setEditing(null); };
  const fail = e => { if (e.status === 401) logout(); notify(e.message, true); };
  const load = () => api('/tasks').then(setTasks).catch(fail);

  useEffect(() => { if (loading) api('/me').then(setUser).catch(fail).finally(() => setLoading(false)); }, []);
  useEffect(() => { if (user) load(); }, [user]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  async function run(request, message) {
    try { await request(); await load(); notify(message); return true; }
    catch (e) { fail(e); return false; }
  }
  async function save(data) {
    const ok = await run(() => api(editing.id ? `/tasks/${editing.id}` : '/tasks', editing.id ? 'PUT' : 'POST', data), 'Task saved');
    if (ok) setEditing(null);
  }
  const remove = t => window.confirm(`Delete "${t.title}"?`) && run(() => api(`/tasks/${t.id}`, 'DELETE'), 'Task deleted');

  const shown = tasks.filter(t =>
    (view === 'ALL' || t.status === view) && (!priority || t.priority === priority) &&
    `${t.title} ${t.description}`.toLowerCase().includes(search.toLowerCase()));
  const count = s => tasks.filter(t => s === 'ALL' || t.status === s).length;
  const views = { ALL: 'All tasks', ...STATUS };

  return (
    <>
      {toast && <div role="status" className={`fixed bottom-4 right-4 z-30 rounded-lg px-4 py-3 text-white ${toast.bad ? 'bg-red-700' : 'bg-teal-800'}`}>{toast.msg}</div>}
      {loading ? <p className="p-8">Loading…</p> : !user ? <Auth onLogin={setUser} /> : (
        <div className="min-h-screen md:flex">
          <aside className="bg-teal-950 text-white p-4 md:w-60 md:min-h-screen flex flex-col gap-4">
            <strong className="text-2xl">TaskFlow</strong>
            <nav className="flex md:flex-col gap-1 overflow-x-auto">
              {Object.entries(views).map(([k, label]) => (
                <button key={k} onClick={() => setView(k)} className={`text-left whitespace-nowrap rounded-lg px-3 py-2 ${view === k ? 'bg-teal-700' : 'hover:bg-teal-900'}`}>{label}</button>
              ))}
            </nav>
            <div className="md:mt-auto flex md:block justify-between">
              <div className="min-w-0"><p className="truncate">{user.name}</p><p className="truncate text-sm text-teal-300">{user.email}</p></div>
              <button onClick={logout} className="md:mt-2 underline">Log out</button>
            </div>
          </aside>
          <main className="flex-1 p-4 md:p-8 space-y-5">
            <header className="flex flex-wrap justify-between gap-3">
              <h1 className="text-3xl font-bold">{views[view]}</h1>
              <button className="btn" onClick={() => setEditing({})}>New task</button>
            </header>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {Object.entries(views).map(([k, label]) => (
                <button key={k} onClick={() => setView(k)} className="bg-white rounded-xl border border-slate-200 p-4 text-left">
                  <span className="block text-3xl font-bold">{count(k)}</span>{label}
                </button>
              ))}
            </section>
            <div className="flex flex-col sm:flex-row gap-3">
              <input aria-label="Search tasks" placeholder="Search tasks" value={search} onChange={e => setSearch(e.target.value)} className="field flex-1" />
              <select aria-label="Filter by status" value={view} onChange={e => setView(e.target.value)} className="field sm:w-44">{options({ ...views, ALL: 'All statuses' })}</select>
              <select aria-label="Filter by priority" value={priority} onChange={e => setPriority(e.target.value)} className="field sm:w-44"><option value="">All priorities</option>{options(PRIORITY)}</select>
            </div>
            {!shown.length && <p className="text-center p-10 border-2 border-dashed border-slate-300 rounded-xl">{tasks.length ? 'No tasks match. Try another search or filter.' : 'No tasks yet. Select “New task” to add your first one.'}</p>}
            <ul className="grid lg:grid-cols-2 xl:grid-cols-3 gap-3">
              {shown.map(t => (
                <li key={t.id} className={`bg-white rounded-xl border border-slate-200 border-l-4 ${TONE[t.priority]} p-4 space-y-2 break-words`}>
                  <h3 className="font-semibold">{t.title}</h3>
                  {t.description && <p className="text-slate-600 whitespace-pre-wrap">{t.description}</p>}
                  <p className="text-sm">{PRIORITY[t.priority]} priority</p>
                  {t.dueDate && <p className={`text-sm ${t.dueDate < today() && t.status !== 'COMPLETED' ? 'text-red-700 font-semibold' : ''}`}>Due {t.dueDate}{t.dueDate < today() && t.status !== 'COMPLETED' && ' (overdue)'}</p>}
                  <div className="flex flex-wrap items-center gap-3">
                    <select aria-label="Task status" value={t.status} onChange={e => run(() => api(`/tasks/${t.id}`, 'PUT', { ...t, status: e.target.value }), 'Status updated')} className={`rounded-full px-3 py-1 text-sm ${BADGE[t.status]}`}>{options(STATUS)}</select>
                    <button onClick={() => setEditing(t)} className="ml-auto underline">Edit</button>
                    <button onClick={() => remove(t)} className="underline text-red-700">Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          </main>
          {editing && <TaskForm task={editing} onSave={save} onClose={() => setEditing(null)} />}
        </div>
      )}
    </>
  );
}
