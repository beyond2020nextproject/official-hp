import { useEffect, useState } from 'react';
import { auth } from '../lib/firebase';
import { emptyProfile, profileFields, readOwnProfile, saveOwnProfile } from '../lib/selfProfile';

export default function SelfProfileEditor() {
  const uid = auth?.currentUser?.uid;
  const [form, setForm] = useState({ ...emptyProfile });
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!uid) return undefined;
    readOwnProfile(uid).then((values) => {
      if (cancelled) return;
      setForm(values);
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
      const saved = await saveOwnProfile(uid, form);
      setForm(saved);
      setState('saved');
    } catch (caught) {
      setError(caught.message === 'PROFILE_TOO_LONG'
        ? '文字数の上限を確認してください。'
        : `保存結果を確認できませんでした。再読み込みして内容を確認してください。（${caught.code || 'PROFILE_SAVE_FAILED'}）`);
      setState('saveError');
    }
  }

  const canEdit = state !== 'loading' && state !== 'loadError';
  return (
    <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm md:p-8" aria-labelledby="self-profile-heading">
      <h2 id="self-profile-heading" className="text-xl font-bold text-[#1c1e56]">プロフィール編集</h2>
      <p className="mt-2 text-sm text-slate-600">入力はすべて任意です。今は自分だけが閲覧できます。</p>
      {state === 'loading' && <p role="status" className="mt-5">プロフィールを読み込んでいます…</p>}
      {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {state === 'saved' && <p role="status" className="mt-5 rounded-xl bg-green-50 p-4 text-sm text-green-800">保存しました。再取得した内容を表示しています。</p>}
      {canEdit && <form onSubmit={handleSave} className="mt-6 space-y-5">
        {profileFields.map(({ key, label, limit, hint }) => (
          <label key={key} className="block text-sm font-medium text-slate-700">
            {label} <span className="font-normal text-slate-500">（任意）</span>
            {key === 'affiliation'
              ? <input className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 px-4 py-3" value={form[key]} maxLength={limit} placeholder={hint} onChange={(event) => { setForm({ ...form, [key]: event.target.value }); setError(''); setState('ready'); }} disabled={state === 'saving'} />
              : <textarea className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3" value={form[key]} maxLength={limit} rows={3} placeholder={hint} onChange={(event) => { setForm({ ...form, [key]: event.target.value }); setError(''); setState('ready'); }} disabled={state === 'saving'} />}
            <span className="mt-1 block text-right text-xs text-slate-500">{form[key].length}/{limit}</span>
          </label>
        ))}
        <button type="button" className="text-sm font-semibold text-[#355070] underline" onClick={() => setShowPreview(!showPreview)}>{showPreview ? 'プレビューを閉じる' : '保存前のプレビューを見る'}</button>
        {showPreview && <div className="rounded-xl border border-slate-200 bg-slate-50 p-4" aria-label="プロフィールのプレビュー">
          <p className="mb-3 text-xs text-slate-600">この内容はまだ他の会員には表示されません。</p>
          {profileFields.map(({ key, label }) => <div key={key} className="mb-3"><strong className="text-sm text-slate-700">{label}</strong><p className="whitespace-pre-wrap text-sm text-slate-800">{form[key].trim() || '未入力'}</p></div>)}
        </div>}
        <div className="sticky bottom-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
          <button type="submit" disabled={state === 'saving'} className="min-h-12 w-full rounded-full bg-[#1c1e56] px-6 font-semibold text-white disabled:opacity-60">{state === 'saving' ? '保存して確認しています…' : 'プロフィールを保存'}</button>
        </div>
      </form>}
    </section>
  );
}
