import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { publishOwnProfile, readOwnSharedProfile, withdrawOwnProfile } from '../lib/memberSharedProfiles';
import { defaultAvatar, readOwnSharedAvatar } from '../lib/memberAvatar';

const sharedKeys = ['affiliation', 'bio', 'interests', 'strengths', 'currentActivity'];

function isOutdated(published, publishedAvatar, member, values, avatar) {
  if (!published) return false;
  if (published.name !== member.name) return true;
  if (JSON.stringify(published.memberTypes) !== JSON.stringify(member.memberTypes)) return true;
  if (JSON.stringify(published.organizerRoles) !== JSON.stringify(member.organizerRoles)) return true;
  if (JSON.stringify(publishedAvatar) !== JSON.stringify(avatar)) return true;
  return sharedKeys.some((key) => JSON.stringify(published[key]) !== JSON.stringify(values[key]));
}

export default function MemberSharing({ member, values, avatar, canPublish }) {
  const [published, setPublished] = useState(null);
  const [publishedAvatar, setPublishedAvatar] = useState({ ...defaultAvatar });
  const [state, setState] = useState('loading');
  const [agreed, setAgreed] = useState(false);
  const [modalMode, setModalMode] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([readOwnSharedProfile(), readOwnSharedAvatar()]).then(([profile, savedAvatar]) => {
      if (cancelled) return;
      setPublished(profile);
      setPublishedAvatar(savedAvatar);
      setState('ready');
    }).catch(() => {
      if (cancelled) return;
      setError('公開状態を確認できませんでした。再読み込みしてください。');
      setState('error');
    });
    return () => { cancelled = true; };
  }, []);

  async function publish() {
    if (state !== 'ready' || !canPublish || !modalMode || !agreed) return;
    setState('saving');
    setError('');
    setNotice('');
    try {
      const profile = await publishOwnProfile(member, values, avatar);
      setPublished(profile);
      setPublishedAvatar(avatar);
      setAgreed(false);
      setModalMode(null);
      setNotice(modalMode === 'update' ? '公開内容を更新しました。' : '会員向けに公開しました。');
      setState('ready');
    } catch (caught) {
      setError(`公開結果を確認できませんでした。再読み込みして確認してください。（${caught.code || 'SHARE_FAILED'}）`);
      setState('ready');
    }
  }

  async function withdraw() {
    if (state !== 'ready') return;
    setState('saving');
    setError('');
    setNotice('');
    try {
      await withdrawOwnProfile();
      setPublished(null);
      setPublishedAvatar({ ...defaultAvatar });
      setAgreed(false);
      setNotice('会員向け公開を停止しました。');
      setState('ready');
    } catch (caught) {
      setError(`公開停止の結果を確認できませんでした。再読み込みして確認してください。（${caught.code || 'WITHDRAW_FAILED'}）`);
      setState('ready');
    }
  }

  function openConfirmation(mode) {
    setAgreed(false);
    setError('');
    setNotice('');
    setModalMode(mode);
  }

  function closeConfirmation() {
    setAgreed(false);
    setModalMode(null);
  }

  return <>
    <div className="flex flex-wrap items-center justify-end gap-2 tracking-normal">
      <label htmlFor="profile-visibility" className="sr-only">プロフィールの公開設定</label>
      <select id="profile-visibility" value={published ? 'public' : 'private'} onChange={(event) => {
        if (event.target.value === 'public') openConfirmation('publish');
        else if (published) withdraw();
      }} disabled={state !== 'ready' || !canPublish} className="min-h-10 rounded-lg border border-white/60 bg-white px-3 text-sm font-semibold text-[#1c1e56] disabled:opacity-60">
        <option value="private">非公開</option>
        <option value="public">公開</option>
      </select>
      {published && isOutdated(published, publishedAvatar, member, values, avatar) && <button type="button" onClick={() => openConfirmation('update')} disabled={state !== 'ready' || !canPublish} className="min-h-10 rounded-lg border border-white/60 px-3 text-xs font-semibold text-white disabled:opacity-60">公開内容を更新</button>}
      {state === 'loading' && <span role="status" className="text-xs font-normal">確認中…</span>}
      {state === 'saving' && <span role="status" className="text-xs font-normal">処理中…</span>}
      {notice && <span role="status" className="w-full text-right text-xs font-normal">{notice}</span>}
      {error && <span role="alert" className="w-full max-w-sm text-right text-xs font-normal">{error}</span>}
    </div>
    {modalMode && createPortal(<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="sharing-heading" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 text-left text-slate-800 shadow-xl sm:p-8">
        <h2 id="sharing-heading" className="text-xl font-bold text-[#1c1e56]">会員向け公開</h2>
        <p className="mt-4 text-sm leading-6 text-slate-600">氏名・会員区分・役職・アイコンと、このプロフィールの5項目をログイン済みの会員に見せられます。登録メール・会員IDは公開しません。</p>
        <p className="mt-5 text-sm font-semibold">{published ? '現在、会員向けに公開中です。' : '現在は公開していません。'}</p>
        {modalMode === 'update' && <p className="mt-2 text-sm text-slate-600">変更した内容を会員向けに反映します。</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <label className="mt-5 flex items-start gap-3 text-sm text-slate-700"><input type="checkbox" autoFocus checked={agreed} onChange={(event) => setAgreed(event.target.checked)} disabled={state !== 'ready'} className="mt-1" />上記の内容をBeyondのログイン済み会員に公開する</label>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={publish} disabled={state !== 'ready' || !canPublish || !agreed} className="min-h-11 rounded-lg bg-[#1c1e56] px-4 text-sm font-semibold text-white disabled:opacity-50">{state === 'saving' ? '処理中…' : modalMode === 'update' ? '公開内容を更新する' : '会員向けに公開する'}</button>
          <button type="button" onClick={closeConfirmation} disabled={state === 'saving'} className="min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 disabled:opacity-50">キャンセル</button>
        </div>
      </section>
    </div>, document.body)}
  </>;
}
