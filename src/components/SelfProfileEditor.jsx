import { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { auth } from '../lib/firebase';
import { emptyProfile, profileFields, readOwnProfile, saveOwnProfile } from '../lib/selfProfile';
import MemberSharing from './MemberSharing';

const typeLabels = { current: '現役メンバー', alumni: 'Alumniメンバー' };

export default function SelfProfileEditor({ member }) {
  const uid = auth?.currentUser?.uid;
  const [values, setValues] = useState({ ...emptyProfile });
  const [state, setState] = useState('loading');
  const [editingKey, setEditingKey] = useState(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!uid) return undefined;
    readOwnProfile(uid).then((profile) => {
      if (cancelled) return;
      setValues(profile);
      setState('ready');
    }).catch(() => {
      if (cancelled) return;
      setError('プロフィールを読み込めませんでした。時間をおいて再読み込みしてください。');
      setState('loadError');
    });
    return () => { cancelled = true; };
  }, [uid]);

  function startEdit(key) {
    setEditingKey(key);
    setDraft(Array.isArray(values[key]) ? values[key].map((item) => ({ ...item })) : values[key]);
    setError('');
    setNotice('');
  }

  function cancelEdit() {
    setEditingKey(null);
    setDraft('');
    setError('');
  }

  async function saveField(event) {
    event.preventDefault();
    if (!uid || !editingKey || state === 'saving') return;
    const key = editingKey;
    setState('saving');
    setError('');
    setNotice('');
    try {
      const saved = await saveOwnProfile(uid, { ...values, [key]: draft });
      setValues(saved);
      setEditingKey(null);
      setDraft('');
      setState('ready');
      setNotice('保存しました。');
    } catch (caught) {
      setError(caught.message === 'PROFILE_TOO_LONG'
        ? '文字数の上限を確認してください。タグは各5件以内、タグ名300文字・一言200文字以内です。'
        : caught.message === 'PROFILE_TAG_REQUIRED'
          ? '一言を入力した行にはタグ名も入力してください。'
        : `保存結果を確認できませんでした。再読み込みして内容を確認してください。（${caught.code || 'PROFILE_SAVE_FAILED'}）`);
      setState('ready');
    }
  }

  const name = member?.name || '氏名未登録';
  return <section className="mt-8" aria-labelledby="self-profile-heading">
    <h1 id="self-profile-heading" className="text-2xl font-bold text-[#1c1e56]">自分のプロフィール</h1>
    <p className="mt-1 text-sm text-slate-600">鉛筆マークから各項目を編集できます。公開を選ぶまでは自分だけが閲覧できます。</p>
    {state === 'loading' && <p role="status" className="mt-5">プロフィールを読み込んでいます…</p>}
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="mt-5 rounded-xl bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
    {state !== 'loading' && state !== 'loadError' && <article className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label="自分のプロフィールカード">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#1c1e56] to-[#355070] px-5 py-4 text-xs font-bold tracking-widest text-white">
        <span>BEYOND MEMBER</span>
        <MemberSharing member={member} values={values} canPublish={state === 'ready' && editingKey === null} />
      </div>
      <div className="p-5 sm:p-7">
        <div className="flex items-center gap-4 border-b border-slate-200 pb-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#eef1f8] text-2xl font-bold text-[#1c1e56]" aria-hidden="true">{name.trim().slice(0, 1)}</div>
          <div className="min-w-0">
            <h2 className="break-words text-xl font-bold text-[#1c1e56]">{name}</h2>
            {member?.furigana && <p className="mt-1 text-sm text-slate-500">{member.furigana}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {member?.memberTypes?.map((type) => typeLabels[type] && <span key={type} className="rounded-full bg-[#eef1f8] px-3 py-1 text-xs font-semibold text-[#355070]">{typeLabels[type]}</span>)}
              {member?.organizerRoles?.map((role) => <span key={role} className="rounded-full bg-[#eef1f8] px-3 py-1 text-xs font-semibold text-[#355070]">{role}</span>)}
            </div>
          </div>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {profileFields.map(({ key, label, kind, limit, hint }) => <div key={key} className={key === 'bio' || key === 'currentActivity' ? 'sm:col-span-2' : ''}>
            <div className="inline-flex items-center gap-1">
              <h3 className="text-xs font-semibold text-orange-700">{label}</h3>
              {editingKey !== key && <button type="button" onClick={() => startEdit(key)} disabled={state === 'saving' || editingKey !== null} aria-label={`${label}を編集`} title={`${label}を編集`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full text-[#355070] hover:bg-[#eef1f8] disabled:opacity-40"><Pencil className="h-4 w-4" aria-hidden="true" /></button>}
            </div>
            {editingKey === key ? <form onSubmit={saveField} className="mt-1">
              {kind === 'tags' ? <div className="space-y-3">
                {draft.map((item, index) => <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <input aria-label={`${label} ${index + 1}件目のタグ名`} value={item.tag} maxLength={300} placeholder="タグ名（例：盆栽）" onChange={(event) => setDraft(draft.map((row, i) => i === index ? { ...row, tag: event.target.value } : row))} disabled={state === 'saving'} className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" />
                  <textarea aria-label={`${label} ${index + 1}件目の一言`} value={item.description} maxLength={200} placeholder="一言（任意）" onChange={(event) => setDraft(draft.map((row, i) => i === index ? { ...row, description: event.target.value } : row))} disabled={state === 'saving'} rows={2} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  <button type="button" onClick={() => setDraft(draft.filter((_, i) => i !== index))} disabled={state === 'saving'} className="mt-1 min-h-9 text-sm text-red-700">このタグを削除</button>
                </div>)}
                {draft.length < 5 && <button type="button" onClick={() => setDraft([...draft, { tag: '', description: '' }])} disabled={state === 'saving'} className="min-h-10 rounded-lg border border-[#355070] px-3 text-sm font-semibold text-[#355070]">＋ タグを追加</button>}
              </div> : key === 'affiliation'
                ? <input aria-label={label} autoFocus value={draft} maxLength={limit} placeholder={hint} onChange={(event) => setDraft(event.target.value)} disabled={state === 'saving'} className="min-h-12 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                : <textarea aria-label={label} autoFocus value={draft} maxLength={limit} placeholder={hint} onChange={(event) => setDraft(event.target.value)} disabled={state === 'saving'} rows={3} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />}
              <p className="mt-1 text-right text-xs text-slate-500">{kind === 'tags' ? `${draft.length}/5件` : `${draft.length}/${limit}`}</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={cancelEdit} disabled={state === 'saving'} className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm text-slate-700">キャンセル</button>
                <button type="submit" disabled={state === 'saving'} className="min-h-10 rounded-lg bg-[#1c1e56] px-4 text-sm font-semibold text-white disabled:opacity-60">{state === 'saving' ? '保存中…' : '保存'}</button>
              </div>
            </form> : kind === 'tags' ? <div className="mt-2 space-y-2">{values[key].length ? values[key].map((item, index) => <div key={`${item.tag}-${index}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200 bg-slate-50 p-3"><span className="inline-block max-w-full break-words rounded-full bg-[#eef1f8] px-3 py-1 text-sm font-semibold text-[#1c1e56]">{item.tag}</span>{item.description && <p className="min-w-0 flex-[1_1_12rem] whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{item.description}</p>}</div>) : <p className="text-sm text-slate-400">未入力</p>}</div> : <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{values[key].trim() || <span className="text-slate-400">未入力</span>}</p>}
          </div>)}
        </div>
      </div>
    </article>}
  </section>;
}
