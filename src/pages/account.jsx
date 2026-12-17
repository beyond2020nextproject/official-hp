import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { useMemberSession } from '../context/useMemberSession';
import SelfProfileEditor from '../components/SelfProfileEditor';

const memberTypeLabels = { current: '現役', alumni: 'Alumni' };

function displayValue(value) {
  return typeof value === 'string' && value.trim() ? value : '未反映';
}

function Account() {
  const { session, refresh } = useMemberSession();
  const [error, setError] = useState('');

  if (session.kind === 'signedOut' || session.kind === 'unverified' || session.kind === 'ineligible' || session.kind === 'error') {
    return <Navigate to="/login" replace />;
  }

  if (session.kind === 'loading' || session.kind === 'unconfigured') {
    return <p className="mx-auto max-w-xl p-8">アカウントを確認しています…</p>;
  }

  const handleSignOut = async () => {
    setError('');
    try {
      await signOut(auth);
    } catch (caught) {
      setError(`ログアウトできませんでした。（${caught.code || 'unknown'}）`);
    }
  };

  const memberTypes = session.member?.memberTypes
    ?.map((type) => memberTypeLabels[type])
    .filter(Boolean)
    .join('・');
  const roles = session.member?.organizerRoles?.join('・') || 'なし';

  const details = [
    ['氏名', displayValue(session.member?.name)],
    ['フリガナ', displayValue(session.member?.furigana)],
    ['会員ID', displayValue(session.member?.memberId)],
    ['会員区分', displayValue(memberTypes)],
    ['役職', roles],
    ['登録メール', displayValue(session.email)],
  ];

  return (
    <main className="mx-auto min-h-[60vh] max-w-3xl px-4 py-12">
      <div className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
        <h1 className="text-2xl font-bold text-[#1c1e56]">Beyond 会員ページ</h1>
        <p className="mt-5 text-slate-700">ログインできました。</p>
        <section className="mt-8" aria-labelledby="member-details-heading">
          <h2 id="member-details-heading" className="text-xl font-bold text-[#1c1e56]">自分の登録情報</h2>
          <p className="mt-2 text-sm text-slate-600">名簿からFirebaseへ反映された情報です。内容が違う場合は幹事に伝えてください。</p>
          <dl className="mt-5 divide-y divide-slate-200 rounded-xl border border-slate-200 px-4">
            {details.map(([label, value]) => (
              <div key={label} className="py-3 sm:grid sm:grid-cols-[8rem_1fr] sm:gap-4">
                <dt className="text-sm text-slate-500">{label}</dt>
                <dd className="mt-1 break-all font-medium text-slate-800 sm:mt-0">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <p className="mt-6 text-sm text-slate-600">登録情報の修正は幹事に伝えてください。</p>
        <Link to="/members" className="mt-3 inline-block text-sm font-semibold text-[#355070] underline">公開中の会員プロフィールを見る</Link>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => refresh()} className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700">会員資格を再確認</button>
          <button type="button" onClick={handleSignOut} className="rounded-lg bg-[#355070] px-4 py-2 font-semibold text-white">ログアウト</button>
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      </div>
      <SelfProfileEditor member={session.member} />
    </main>
  );
}

export default Account;
