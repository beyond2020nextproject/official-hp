import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { ArrowRight, X } from 'lucide-react';
import { readSharedProfiles } from '../lib/memberSharedProfiles';
import MemberProfileCard from '../components/MemberProfileCard';

const typeLabels = { current: '現役', alumni: 'Alumni' };
const filters = [
  { value: 'all', label: 'すべて' },
  { value: 'current', label: '現役' },
  { value: 'alumni', label: 'Alumni' },
];

function MemberSummary({ profile, onOpen }) {
  const tags = [...(profile.interests || []), ...(profile.strengths || [])].slice(0, 3);
  return <button type="button" onClick={() => onOpen(profile)} className="group flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-[#355070] hover:bg-slate-50">
    <div className="flex items-start gap-3">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#eef1f8] text-lg font-bold text-[#1c1e56]" aria-hidden="true">{profile.name?.trim().slice(0, 1) || 'B'}</div>
      <div className="min-w-0 flex-1">
        <h2 className="break-words text-lg font-bold text-[#1c1e56]">{profile.name}</h2>
        <p className="mt-1 text-xs text-slate-500">{profile.memberTypes?.map((type) => typeLabels[type]).filter(Boolean).join('・')}{profile.organizerRoles?.length ? ` · ${profile.organizerRoles.join('・')}` : ''}</p>
      </div>
    </div>
    {profile.affiliation && <p className="mt-4 break-words text-sm text-slate-700">{profile.affiliation}</p>}
    {profile.bio && <p className="mt-2 line-clamp-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">{profile.bio}</p>}
    {tags.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{tags.map((item, index) => <span key={`${item.tag}-${index}`} className="max-w-full break-words rounded-full bg-[#eef1f8] px-3 py-1 text-xs font-semibold text-[#355070]">{item.tag}</span>)}</div>}
    <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-[#355070]">プロフィールを見る <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
  </button>;
}

export default function MemberDirectory() {
  const [profiles, setProfiles] = useState([]);
  const [state, setState] = useState('loading');
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') || '';
  const filter = ['current', 'alumni'].includes(searchParams.get('type')) ? searchParams.get('type') : 'all';

  function updateQuery(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  }

  useEffect(() => {
    let cancelled = false;
    readSharedProfiles().then((result) => {
      if (cancelled) return;
      setProfiles(result);
      setState('ready');
    }).catch(() => {
      if (!cancelled) setState('error');
    });
    return () => { cancelled = true; };
  }, []);

  const visible = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('ja');
    return profiles.filter((profile) => {
      if (filter !== 'all' && !profile.memberTypes?.includes(filter)) return false;
      if (!keyword) return true;
      return [
        profile.name, profile.affiliation, profile.bio, profile.currentActivity,
        ...(profile.organizerRoles || []),
        ...[...(profile.interests || []), ...(profile.strengths || [])].flatMap((item) => [item.tag, item.description]),
      ].some((value) => String(value || '').toLocaleLowerCase('ja').includes(keyword));
    });
  }, [profiles, search, filter]);

  return <div>
    <h1 className="text-2xl font-bold text-[#1c1e56]">会員を探す</h1>
    <p className="mt-2 text-sm leading-6 text-slate-600">本人が会員向けに公開したプロフィールを表示します。登録メール・会員IDは表示しません。</p>
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <label htmlFor="member-search" className="block text-sm font-semibold text-slate-700">名前・関心テーマなどで探す</label>
      <input id="member-search" type="search" value={search} onChange={(event) => updateQuery('q', event.target.value)} placeholder="名前やタグを入力" className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm" />
      <div role="group" aria-label="会員区分で絞り込み" className="mt-4 flex flex-wrap gap-2">
        {filters.map(({ value, label }) => <button key={value} type="button" onClick={() => updateQuery('type', value === 'all' ? '' : value)} aria-pressed={filter === value} className={`min-h-10 rounded-full px-4 text-sm font-semibold ${filter === value ? 'bg-[#1c1e56] text-white' : 'bg-[#eef1f8] text-[#355070]'}`}>{label}</button>)}
      </div>
    </div>
    {state === 'loading' && <p role="status" className="mt-8">プロフィールを読み込んでいます…</p>}
    {state === 'error' && <p role="alert" className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-800">プロフィールを読み込めませんでした。再読み込みしてください。</p>}
    {state === 'ready' && <>
      <p role="status" className="mt-6 text-sm text-slate-600">{visible.length}人のプロフィール</p>
      {profiles.length === 0 ? <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 text-slate-700"><p>まだ公開中のプロフィールはありません。</p><Link to="/account/profile" className="mt-3 inline-block text-sm font-semibold text-[#355070] underline">自分のプロフィールを見る</Link></div>
        : visible.length === 0 ? <p className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 text-slate-600">一致するプロフィールはありません。検索語や会員区分を変えてみてください。</p>
          : <div className="mt-4 grid gap-4 md:grid-cols-2">{visible.map((profile) => <MemberSummary key={profile.uid} profile={profile} onOpen={setSelectedProfile} />)}</div>}
    </>}
    <Dialog open={Boolean(selectedProfile)} onClose={() => setSelectedProfile(null)} className="relative z-50">
      <div className="fixed inset-0 bg-slate-950/60" aria-hidden="true" />
      <div className="fixed inset-0 overflow-y-auto p-3 sm:p-6">
        <div className="flex min-h-full items-center justify-center">
          <DialogPanel className="w-full max-w-3xl rounded-2xl bg-white p-3 shadow-xl sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <DialogTitle className="text-lg font-bold text-[#1c1e56]">会員プロフィール</DialogTitle>
              <button type="button" onClick={() => setSelectedProfile(null)} aria-label="プロフィールを閉じる" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-[#355070] hover:bg-slate-100"><X className="h-5 w-5" aria-hidden="true" /></button>
            </div>
            {selectedProfile && <MemberProfileCard profile={selectedProfile} />}
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  </div>;
}
