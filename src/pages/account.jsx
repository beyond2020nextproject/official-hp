import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowRight, Search, UserRound } from 'lucide-react';
import { readOwnSharedProfile } from '../lib/memberSharedProfiles';

const typeLabels = { current: '現役', alumni: 'Alumni' };

export default function Account() {
  const { member } = useOutletContext();
  const [visibility, setVisibility] = useState('loading');

  useEffect(() => {
    let cancelled = false;
    readOwnSharedProfile().then((profile) => {
      if (!cancelled) setVisibility(profile ? 'public' : 'private');
    }).catch(() => {
      if (!cancelled) setVisibility('error');
    });
    return () => { cancelled = true; };
  }, []);

  const name = member?.name?.trim() || '会員';
  const types = member?.memberTypes?.map((type) => typeLabels[type]).filter(Boolean).join('・');
  const visibilityLabel = {
    loading: '確認中…', public: '公開中', private: '非公開', error: '確認できません',
  }[visibility];

  return <div>
    <header className="rounded-2xl bg-gradient-to-r from-[#1c1e56] to-[#355070] px-6 py-8 text-white shadow-sm sm:px-8">
      <p className="text-xs font-bold tracking-widest text-white/80">BEYOND MEMBER</p>
      <h1 className="mt-3 text-2xl font-bold sm:text-3xl">こんにちは、{name}さん</h1>
      <p className="mt-2 text-sm text-white/85">{types || '会員'}{member?.organizerRoles?.length ? ` · ${member.organizerRoles.join('・')}` : ''}</p>
    </header>

    <section className="mt-8" aria-labelledby="member-actions-heading">
      <h2 id="member-actions-heading" className="text-lg font-bold text-[#1c1e56]">会員ページでできること</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Link to="/members" className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:border-[#355070] hover:bg-slate-50">
          <Search className="h-6 w-6 text-[#355070]" aria-hidden="true" />
          <h3 className="mt-4 text-lg font-bold text-[#1c1e56]">会員を探す</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">公開されているプロフィールを、名前や関心テーマから探せます。</p>
          <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-[#355070]">一覧を見る <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
        </Link>
        <Link to="/account/profile" className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:border-[#355070] hover:bg-slate-50">
          <UserRound className="h-6 w-6 text-[#355070]" aria-hidden="true" />
          <h3 className="mt-4 text-lg font-bold text-[#1c1e56]">自分のプロフィール</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">自己紹介やタグを編集し、会員向けの公開設定を確認できます。</p>
          <span className="mt-4 inline-block rounded-full bg-[#eef1f8] px-3 py-1 text-xs font-semibold text-[#355070]">公開状態：{visibilityLabel}</span>
          <span className="mt-5 flex items-center gap-1 text-sm font-semibold text-[#355070]">プロフィールを見る <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
        </Link>
      </div>
    </section>

    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="registration-link-heading">
      <h2 id="registration-link-heading" className="text-base font-bold text-[#1c1e56]">登録情報を確認</h2>
      <p className="mt-1 text-sm text-slate-600">名簿に登録された氏名・会員ID・メールアドレスを本人だけが確認できます。</p>
      <Link to="/account/info" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#355070] underline">登録情報を見る <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
    </section>
  </div>;
}
