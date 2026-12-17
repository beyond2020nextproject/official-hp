import { NavLink, Navigate, Outlet } from 'react-router-dom';
import { useMemberSession } from '../context/useMemberSession';

const links = [
  { to: '/account', label: '会員ホーム', end: true },
  { to: '/members', label: '会員を探す' },
  { to: '/account/profile', label: '自分のプロフィール' },
];

export default function MemberAreaLayout() {
  const { session } = useMemberSession();

  if (['signedOut', 'unverified', 'ineligible', 'error'].includes(session.kind)) {
    return <Navigate to="/login" replace />;
  }
  if (session.kind !== 'eligible') {
    return <main className="mx-auto max-w-5xl px-4 py-12" role="status">会員資格を確認しています…</main>;
  }

  return <main className="mx-auto min-h-[65vh] max-w-5xl px-4 pb-16 pt-16 md:pt-8">
    <nav aria-label="会員ページ" className="mb-8 flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
      {links.map(({ to, label, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${isActive ? 'bg-[#1c1e56] text-white' : 'text-[#355070] hover:bg-[#eef1f8]'}`}>
        {label}
      </NavLink>)}
      <NavLink to="/account/info" className={({ isActive }) => `ml-auto rounded-full px-3 py-2 text-sm transition-colors ${isActive ? 'bg-[#eef1f8] font-semibold text-[#1c1e56]' : 'text-slate-600 hover:bg-[#eef1f8]'}`}>
        登録情報
      </NavLink>
    </nav>
    <Outlet context={{ member: session.member, email: session.email }} />
  </main>;
}
