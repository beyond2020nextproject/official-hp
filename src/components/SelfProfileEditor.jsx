import { useEffect, useState } from 'react';
import { auth } from '../lib/firebase';
import { emptyProfile, profileFields, readOwnProfile, saveOwnProfile } from '../lib/selfProfile';

const typeLabels = { current: '現役メンバー', alumni: 'Alumniメンバー' };

function ProfileCard({ member, values }) {
  const name = member?.name || '氏名未登録';
  return <article className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label="自分のプロフィールカード">
    <div className="bg-gradient-to-r from-[#1c1e56] to-[#355070] px-5 py-4 text-xs font-bold tracking-widest text-white">BEYOND MEMBER</div>
    <div className="p-5 sm:p-7">
      <div className="flex items-center gap-4 border-b border-slate-200 pb-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#eef1f8] text-2xl font-bold text-[#1c1e56]" aria-hidden="true">{name.trim().slice(0, 1)}</div>
        <div className="min-w-0">
          <h3 className="break-words text-xl font-bold text-[#1c1e56]">{name}</h3>
          {member?.furigana && <p className="mt-1 text-sm text-slate-500">{member.furigana}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {member?.memberTypes?.map((type) => typeLabels[type] && <span key={type} className="rounded-full bg-[#eef1f8] px-3 py-1 text-xs font-semibold text-[#355070]">{typeLabels[type]}</span>)}
            {member?.organizerRoles?.map((role) => <span key={role} className="rounded-full bg-[#eef1f8] px-3 py-1 text-xs font-semibold text-[#355070]">{role}</span>)}
          </div>
        </div>
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        {profileFields.map(({ key, label }) => <div key={key} className={key === 'bio' || key === 'currentActivity' ? 'sm:col-span-2' : ''}>
          <p className="text-xs font-semibold text-orange-700">{label}</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{values[key].trim() || <span className="text-slate-400">未入力</span>}</p>
        </div>)}
      </div>
    </div>
  </article>;
}

export default function SelfProfileEditor({ member }) {
  const uid = auth?.currentUser?.uid;
  const [form, setForm] = useState({ ...emptyProfile });
  const [saved, setSaved] = useState({ ...emptyProfile });
  const [state, setState] = useState('loading');
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!uid) return undefined;
    readOwnProfile(uid).then((values) => {
      if (cancelled) return;
      setForm(values);
      setSaved(values);
      setState('ready');
    }).catch(() => {
      if (cancelled) return;
      setError('プロフィールを読み込めませんでした。時間をおいて再読み込みしてください。');
      setState('loadError');
    });
    return () => { cancelled = true; };
  }, [uid]);

  async function handleSave(event) {
    event.preventDefault();
    if (!uid || state === 'saving') return;
    setState('saving');
    setError('');
    try {
      const values = await saveOwnProfile(uid, form);
      setForm(values);
      setSaved(values);
      setEditing(false);
      setState('saved');
    } catch (caught) {
      setError(caught.message === 'PROFILE_TOO_LONG'
        ? '文字数の上限を確認してください。'
        : `保存結果を確認できませんでした。再読み込みして内容を確認してください。（${caught.code || 'PROFILE_SAVE_FAILED'}）`);
      setState('saveError');
    }
  }

  function cancelEdit() {
    setForm(saved);
    setEditing(false);
    setError('');
    setState('ready');
  }

  return <section className="mt-8" aria-labelledby="self-profile-heading">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 id="self-profile-heading" className="text-xl font-bold text-[#1c1e56]">自分のプロフィール</h2><p className="mt-1 text-sm text-slate-600">今は自分だけが閲覧できます。</p></div>
      {state !== 'loading' && state !== 'loadError' && !editing && <button type="button" onClick={() => { setEditing(true); setState('ready'); }} className="min-h-11 rounded-full border border-[#355070] px-5 text-sm font-semibold text-[#355070]">プロフィールを編集</button>}
    </div>
    {state === 'loading' && <p role="status" className="mt-5">プロフィールを読み込んでいます…</p>}
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    {state === 'saved' && <p role="status" className="mt-5 rounded-xl bg-green-50 p-4 text-sm text-green-800">保存しました。カードに反映しています。</p>}
    {state !== 'loading' && state !== 'loadError' && <>
      <ProfileCard member={member} values={form} />
      {editing && <form onSubmit={handleSave} className="mt-5 rounded-2xl bg-white p-5 shadow-sm sm:p-7">
        <h3 className="text-lg font-bold text-[#1c1e56]">カードの内容を編集</h3>
        <p className="mt-1 text-sm text-slate-600">入力すると上のカードに反映されます。保存するまで確定しません。</p>
        <div className="mt-5 space-y-5">{profileFields.map(({ key, label, limit, hint }) => <label key={key} className="block text-sm font-medium text-slate-700">
          {label} <span className="font-normal text-slate-500">（任意）</span>
          {key === 'affiliation'
            ? <input className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 px-4 py-3" value={form[key]} maxLength={limit} placeholder={hint} onChange={(event) => { setForm({ ...form, [key]: event.target.value }); setError(''); }} disabled={state === 'saving'} />
            : <textarea className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3" value={form[key]} maxLength={limit} rows={3} placeholder={hint} onChange={(event) => { setForm({ ...form, [key]: event.target.value }); setError(''); }} disabled={state === 'saving'} />}
          <span className="mt-1 block text-right text-xs text-slate-500">{form[key].length}/{limit}</span>
        </label>)}</div>
        <div className="sticky bottom-3 mt-6 flex gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
          <button type="button" onClick={cancelEdit} disabled={state === 'saving'} className="min-h-12 rounded-full border border-slate-300 px-5 text-sm font-semibold text-slate-700 disabled:opacity-60">キャンセル</button>
          <button type="submit" disabled={state === 'saving'} className="min-h-12 flex-1 rounded-full bg-[#1c1e56] px-5 font-semibold text-white disabled:opacity-60">{state === 'saving' ? '保存して確認しています…' : 'プロフィールを保存'}</button>
        </div>
      </form>}
    </>}
  </section>;
}
