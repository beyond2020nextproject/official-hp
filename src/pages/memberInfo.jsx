import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { useMemberSession } from '../context/useMemberSession';

const typeLabels = { current: '現役', alumni: 'Alumni' };

function displayValue(value) {
  return typeof value === 'string' && value.trim() ? value : '未反映';
}

export default function MemberInfo() {
  const { member, email } = useOutletContext();
  const { refresh } = useMemberSession();
  const [error, setError] = useState('');

  const types = member?.memberTypes?.map((type) => typeLabels[type]).filter(Boolean).join('・');
  const details = [
    ['氏名', displayValue(member?.name)],
    ['フリガナ', displayValue(member?.furigana)],
    ['会員ID', displayValue(member?.memberId)],
    ['会員区分', displayValue(types)],
    ['役職', member?.organizerRoles?.join('・') || 'なし'],
    ['登録メール', displayValue(email)],
  ];

  async function handleSignOut() {
    setError('');
    try {
      await signOut(auth);
    } catch (caught) {
      setError(`ログアウトできませんでした。（${caught.code || 'unknown'}）`);
    }
  }

  return <div className="max-w-3xl">
    <h1 className="text-2xl font-bold text-[#1c1e56]">自分の登録情報</h1>
    <p className="mt-2 text-sm leading-6 text-slate-600">名簿からFirebaseへ反映された情報です。本人だけが確認できます。内容が違う場合は幹事に伝えてください。</p>
    <dl className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white px-5 shadow-sm">
      {details.map(([label, value]) => <div key={label} className="py-4 sm:grid sm:grid-cols-[8rem_1fr] sm:gap-4">
        <dt className="text-sm text-slate-500">{label}</dt>
        <dd className="mt-1 break-all font-medium text-slate-800 sm:mt-0">{value}</dd>
      </div>)}
    </dl>
    <p className="mt-5 text-sm text-slate-600">登録情報の修正は幹事に伝えてください。</p>
    <div className="mt-7 flex flex-wrap items-center gap-3">
      <button type="button" onClick={() => refresh()} className="min-h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-[#355070]">会員資格を再確認</button>
      <button type="button" onClick={handleSignOut} className="min-h-10 rounded-lg bg-[#355070] px-4 text-sm font-semibold text-white">ログアウト</button>
      <Link to="/account" className="text-sm font-semibold text-[#355070] underline">会員ホームへ戻る</Link>
    </div>
    {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
  </div>;
}
