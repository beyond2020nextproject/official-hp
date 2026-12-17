import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useMemberSession } from '../context/useMemberSession';
import { readSharedProfiles } from '../lib/memberSharedProfiles';

const typeLabels = { current: '現役メンバー', alumni: 'Alumniメンバー' };

function TagItems({ items }) {
  if (!items?.length) return <span className="text-slate-400">未入力</span>;
  return <div className="space-y-2">{items.map((item, index) => <div key={`${item.tag}-${index}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200 bg-slate-50 p-3">
    <span className="inline-block max-w-full break-words rounded-full bg-[#eef1f8] px-3 py-1 text-sm font-semibold text-[#1c1e56]">{item.tag}</span>
    {item.description && <span className="min-w-0 flex-[1_1_12rem] whitespace-pre-wrap break-words text-sm text-slate-700">{item.description}</span>}
  </div>)}</div>;
}

function SharedProfileCard({ profile }) {
  const fields = [
    ['所属', profile.affiliation], ['自己紹介', profile.bio],
    ['最近取り組んでいること', profile.currentActivity],
  ];
  return <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label={`${profile.name}のプロフィール`}>
    <div className="bg-gradient-to-r from-[#1c1e56] to-[#355070] px-5 py-3 text-xs font-bold tracking-widest text-white">BEYOND MEMBER</div>
    <div className="p-5 sm:p-7">
      <h2 className="break-words text-xl font-bold text-[#1c1e56]">{profile.name}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {profile.memberTypes?.map((type) => typeLabels[type] && <span key={type} className="rounded-full bg-[#eef1f8] px-3 py-1 text-xs font-semibold text-[#355070]">{typeLabels[type]}</span>)}
        {profile.organizerRoles?.map((role) => <span key={role} className="rounded-full bg-[#eef1f8] px-3 py-1 text-xs font-semibold text-[#355070]">{role}</span>)}
      </div>
      <div className="mt-5 grid gap-5 border-t border-slate-200 pt-5 sm:grid-cols-2">
        {fields.slice(0, 2).map(([label, value]) => <div key={label} className={label === '自己紹介' ? 'sm:col-span-2' : ''}>
          <h3 className="text-xs font-semibold text-orange-700">{label}</h3>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{value || <span className="text-slate-400">未入力</span>}</p>
        </div>)}
        <div><h3 className="text-xs font-semibold text-orange-700">関心テーマ</h3><div className="mt-2"><TagItems items={profile.interests} /></div></div>
        <div><h3 className="text-xs font-semibold text-orange-700">相談できること</h3><div className="mt-2"><TagItems items={profile.strengths} /></div></div>
        <div className="sm:col-span-2"><h3 className="text-xs font-semibold text-orange-700">{fields[2][0]}</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{fields[2][1] || <span className="text-slate-400">未入力</span>}</p></div>
      </div>
    </div>
  </article>;
}

export default function MemberDirectory() {
  const { session } = useMemberSession();
  const [profiles, setProfiles] = useState([]);
  const [state, setState] = useState('loading');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (session.kind !== 'eligible') return undefined;
    let cancelled = false;
    readSharedProfiles().then((result) => {
      if (cancelled) return;
      setProfiles(result);
      setState('ready');
    }).catch(() => {
      if (cancelled) return;
      setState('error');
    });
    return () => { cancelled = true; };
  }, [session.kind]);

  const visible = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('ja');
    if (!keyword) return profiles;
    return profiles.filter((profile) => [
      profile.name, profile.affiliation, profile.bio, profile.currentActivity,
      ...[...(profile.interests || []), ...(profile.strengths || [])].flatMap((item) => [item.tag, item.description]),
    ].some((value) => String(value || '').toLocaleLowerCase('ja').includes(keyword)));
  }, [profiles, search]);

  if (['signedOut', 'unverified', 'ineligible', 'error'].includes(session.kind)) return <Navigate to="/login" replace />;
  if (session.kind !== 'eligible') return <p className="mx-auto max-w-xl p-8">会員資格を確認しています…</p>;

  return <main className="mx-auto min-h-[60vh] max-w-4xl px-4 py-12">
    <h1 className="text-2xl font-bold text-[#1c1e56]">会員プロフィール</h1>
    <p className="mt-2 text-sm text-slate-600">本人が会員向け公開を選んだプロフィールだけを表示します。登録メール・会員IDは表示しません。</p>
    <Link to="/account" className="mt-4 inline-block text-sm font-semibold text-[#355070] underline">自分のプロフィール・公開設定へ</Link>
    {state === 'loading' && <p role="status" className="mt-8">公開中のプロフィールを読み込んでいます…</p>}
    {state === 'error' && <p role="alert" className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-800">プロフィール一覧を読み込めませんでした。時間をおいて再読み込みしてください。</p>}
    {state === 'ready' && <>
      <label htmlFor="member-search" className="mt-8 block text-sm font-semibold text-slate-700">名前・関心テーマなどで探す</label>
      <input id="member-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="検索" className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm" />
      <p role="status" className="mt-3 text-sm text-slate-600">{visible.length}件表示</p>
      {profiles.length === 0 ? <p className="mt-8 rounded-xl bg-white p-5 text-slate-700">まだ公開中のプロフィールはありません。</p>
        : visible.length === 0 ? <p className="mt-8 text-slate-600">一致するプロフィールはありません。</p>
          : <div className="mt-5 grid gap-6">{visible.map((profile) => <SharedProfileCard key={profile.uid} profile={profile} />)}</div>}
    </>}
  </main>;
}
