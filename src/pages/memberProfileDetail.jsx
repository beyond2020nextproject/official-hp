import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import MemberProfileCard from '../components/MemberProfileCard';
import { readSharedProfile } from '../lib/memberSharedProfiles';

export default function MemberProfileDetail() {
  const { uid } = useParams();
  const { search } = useLocation();
  const [profile, setProfile] = useState(null);
  const [state, setState] = useState('loading');

  useEffect(() => {
    let cancelled = false;
    readSharedProfile(uid).then((result) => {
      if (cancelled) return;
      setProfile(result);
      setState(result ? 'ready' : 'missing');
    }).catch(() => {
      if (!cancelled) setState('missing');
    });
    return () => { cancelled = true; };
  }, [uid]);

  return <div className="max-w-3xl">
    <Link to={`/members${search}`} className="text-sm font-semibold text-[#355070] underline">← 会員を探すに戻る</Link>
    <h1 className="mt-5 text-2xl font-bold text-[#1c1e56]">会員プロフィール</h1>
    {state === 'loading' && <p role="status" className="mt-6">プロフィールを読み込んでいます…</p>}
    {state === 'missing' && <p role="alert" className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-slate-700">このプロフィールは公開されていないか、閲覧できません。</p>}
    {state === 'ready' && <div className="mt-6"><MemberProfileCard profile={profile} /></div>}
  </div>;
}
