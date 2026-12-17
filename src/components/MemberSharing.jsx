import { useEffect, useState } from 'react';
import { publishOwnProfile, readOwnSharedProfile, withdrawOwnProfile } from '../lib/memberSharedProfiles';

const sharedKeys = ['affiliation', 'bio', 'interests', 'strengths', 'currentActivity'];

function isOutdated(published, member, values) {
  if (!published) return false;
  if (published.name !== member.name) return true;
  if (JSON.stringify(published.memberTypes) !== JSON.stringify(member.memberTypes)) return true;
  if (JSON.stringify(published.organizerRoles) !== JSON.stringify(member.organizerRoles)) return true;
  return sharedKeys.some((key) => JSON.stringify(published[key]) !== JSON.stringify(values[key]));
}

export default function MemberSharing({ member, values, canPublish }) {
  const [published, setPublished] = useState(null);
  const [state, setState] = useState('loading');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    readOwnSharedProfile().then((profile) => {
      if (cancelled) return;
      setPublished(profile);
      setState('ready');
    }).catch(() => {
      if (cancelled) return;
      setError('公開状態を確認できませんでした。再読み込みしてください。');
      setState('error');
    });
    return () => { cancelled = true; };
  }, []);

  async function publish() {
    if (state !== 'ready' || !canPublish || (!published && !agreed)) return;
    setState('saving');
    setError('');
    setNotice('');
    try {
      const profile = await publishOwnProfile(member, values);
      setPublished(profile);
      setAgreed(false);
      setNotice('会員向けプロフィールを公開しました。');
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
      setAgreed(false);
      setNotice('会員向け公開を停止しました。');
      setState('ready');
    } catch (caught) {
      setError(`公開停止の結果を確認できませんでした。再読み込みして確認してください。（${caught.code || 'WITHDRAW_FAILED'}）`);
      setState('ready');
    }
  }

  return <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="sharing-heading">
    <h2 id="sharing-heading" className="text-lg font-bold text-[#1c1e56]">会員向け公開</h2>
    <p className="mt-2 text-sm text-slate-600">氏名・会員区分・役職と、上のプロフィール5項目をログイン済みの会員に見せられます。登録メール・会員IDは公開しません。</p>
    {state === 'loading' && <p role="status" className="mt-3 text-sm">公開状態を確認しています…</p>}
    {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
    {state !== 'loading' && <>
      <p className="mt-4 text-sm font-semibold">{published ? '現在、会員向けに公開中です。' : '現在は公開していません。'}</p>
      {published ? <>
        <p className="mt-2 text-sm text-slate-600">プロフィールを編集しても公開中の内容は自動では変わりません。「公開内容を更新」で反映できます。</p>
        {isOutdated(published, member, values) && <p className="mt-2 text-sm font-semibold text-orange-700">公開中の内容と現在のプロフィールに違いがあります。</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={publish} disabled={state !== 'ready' || !canPublish} className="min-h-11 rounded-lg bg-[#1c1e56] px-4 text-sm font-semibold text-white disabled:opacity-50">公開内容を更新</button>
          <button type="button" onClick={withdraw} disabled={state !== 'ready'} className="min-h-11 rounded-lg border border-red-300 px-4 text-sm font-semibold text-red-700 disabled:opacity-50">公開をやめる</button>
        </div>
      </> : <>
        <label className="mt-4 flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} disabled={state !== 'ready'} className="mt-1" />上記の内容をBeyondのログイン済み会員に公開する</label>
        <button type="button" onClick={publish} disabled={state !== 'ready' || !canPublish || !agreed} className="mt-3 min-h-11 rounded-lg bg-[#1c1e56] px-4 text-sm font-semibold text-white disabled:opacity-50">会員向けに公開する</button>
      </>}
    </>}
  </section>;
}
