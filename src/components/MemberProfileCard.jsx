const typeLabels = { current: '現役メンバー', alumni: 'Alumniメンバー' };

function Tags({ items }) {
  if (!items?.length) return <span className="text-slate-400">未入力</span>;
  return <div className="space-y-2">{items.map((item, index) => <div key={`${item.tag}-${index}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200 bg-slate-50 p-3">
    <span className="inline-block max-w-full break-words rounded-full bg-[#eef1f8] px-3 py-1 text-sm font-semibold text-[#1c1e56]">{item.tag}</span>
    {item.description && <span className="min-w-0 flex-[1_1_12rem] whitespace-pre-wrap break-words text-sm text-slate-700">{item.description}</span>}
  </div>)}</div>;
}

function TextField({ label, value, wide = false }) {
  return <div className={wide ? 'sm:col-span-2' : ''}>
    <h3 className="text-xs font-semibold text-orange-700">{label}</h3>
    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{value || <span className="text-slate-400">未入力</span>}</p>
  </div>;
}

export default function MemberProfileCard({ profile }) {
  return <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label={`${profile.name}のプロフィール`}>
    <div className="bg-gradient-to-r from-[#1c1e56] to-[#355070] px-5 py-4 text-xs font-bold tracking-widest text-white">BEYOND MEMBER</div>
    <div className="p-5 sm:p-7">
      <div className="flex items-center gap-4 border-b border-slate-200 pb-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#eef1f8] text-2xl font-bold text-[#1c1e56]" aria-hidden="true">{profile.name?.trim().slice(0, 1) || 'B'}</div>
        <div className="min-w-0">
          <h2 className="break-words text-xl font-bold text-[#1c1e56]">{profile.name}</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {profile.memberTypes?.map((type) => typeLabels[type] && <span key={type} className="rounded-full bg-[#eef1f8] px-3 py-1 text-xs font-semibold text-[#355070]">{typeLabels[type]}</span>)}
            {profile.organizerRoles?.map((role) => <span key={role} className="rounded-full bg-[#eef1f8] px-3 py-1 text-xs font-semibold text-[#355070]">{role}</span>)}
          </div>
        </div>
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <TextField label="所属" value={profile.affiliation} />
        <TextField label="自己紹介" value={profile.bio} wide />
        <div><h3 className="text-xs font-semibold text-orange-700">関心テーマ</h3><div className="mt-2"><Tags items={profile.interests} /></div></div>
        <div><h3 className="text-xs font-semibold text-orange-700">相談できること</h3><div className="mt-2"><Tags items={profile.strengths} /></div></div>
        <TextField label="最近取り組んでいること" value={profile.currentActivity} wide />
      </div>
    </div>
  </article>;
}
