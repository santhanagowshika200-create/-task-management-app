import { useState } from 'react';
import { api } from './api';

export default function Auth({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const data = await api(`/auth/${register ? 'register' : 'login'}`, 'POST', Object.fromEntries(new FormData(e.target)));
      localStorage.setItem('token', data.token);
      onLogin(data.user);
    } catch (err) { setError(err.message); }
    setBusy(false);
  }
  return (
    <main className="min-h-screen grid md:grid-cols-2">
      <section className="bg-teal-950 text-white p-8 md:p-16 flex flex-col justify-center">
        <h1 className="text-4xl md:text-6xl font-bold">TaskFlow</h1>
        <p className="mt-3 text-teal-200 text-lg">Plan your day, track progress and finish what matters.</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-semibold">{register ? 'Create your account' : 'Log in'}</h2>
          {register && <label className="block">Name<input name="name" className="field" required minLength="2" maxLength="60" /></label>}
          <label className="block">Email<input name="email" type="email" className="field" required /></label>
          <label className="block">Password<input name="password" type="password" className="field" required minLength={register ? 8 : 1} /></label>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <button className="btn w-full" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}</button>
          <button type="button" className="text-teal-800 underline" onClick={() => { setRegister(!register); setError(''); }}>
            {register ? 'I already have an account' : 'Create a new account'}
          </button>
        </form>
      </section>
    </main>
  );
}
