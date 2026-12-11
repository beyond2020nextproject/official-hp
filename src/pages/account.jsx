import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { useMemberSession } from '../context/useMemberSession';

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

  return (
    <main className="mx-auto min-h-[60vh] max-w-xl px-4 py-12">
      <div className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
        <h1 className="text-2xl font-bold text-[#1c1e56]">Beyond 会員ページ</h1>
        <p className="mt-5 text-slate-700">ログインできました。</p>
        <p className="mt-2 break-all text-sm text-slate-600">{session.email}</p>
        <p className="mt-6 text-sm text-slate-600">プロフィールの表示・編集は次の段階で追加します。</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => refresh()} className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700">会員資格を再確認</button>
          <button type="button" onClick={handleSignOut} className="rounded-lg bg-[#355070] px-4 py-2 font-semibold text-white">ログアウト</button>
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      </div>
    </main>
  );
}

export default Account;
