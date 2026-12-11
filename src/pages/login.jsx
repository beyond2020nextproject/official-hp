import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { normalizeMemberEmail } from '../lib/memberStatus';
import { useMemberSession } from '../context/useMemberSession';

const modes = [
  { id: 'login', label: 'ログイン' },
  { id: 'register', label: '初回登録' },
  { id: 'reset', label: 'パスワード再設定' },
];

function describeError(error) {
  switch (error?.code) {
    case 'auth/email-already-in-use':
      return 'このメールアドレスには既存のアカウントがあります。ログインまたはパスワード再設定をお試しください。';
    case 'auth/invalid-email':
      return 'メールアドレスの形式を確認してください。';
    case 'auth/weak-password':
      return 'もう少し長いパスワードを設定してください。';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'メールアドレスまたはパスワードを確認してください。';
    case 'auth/too-many-requests':
      return '操作が集中しています。しばらく時間を置いてからお試しください。';
    case 'auth/network-request-failed':
      return '通信できませんでした。接続を確認して再試行してください。';
    case 'auth/unauthorized-domain':
      return 'このサイトの認証設定に問題があります。運営へお知らせください。';
    default:
      return `処理を完了できませんでした。再試行しても続く場合は運営へお知らせください。${error?.code ? `（${error.code}）` : ''}`;
  }
}

const actionSettings = () => ({
  url: `${window.location.origin}${window.location.pathname}#/login`,
});

function Login() {
  const navigate = useNavigate();
  const { session, refresh } = useMemberSession();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (session.kind === 'eligible') navigate('/account', { replace: true });
  }, [navigate, session.kind]);

  const selectMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setMessage('');
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!auth || busy) return;
    setError('');
    setMessage('');
    const normalizedEmail = normalizeMemberEmail(email);

    if (mode === 'register' && (password.length < 8 || password !== confirmPassword)) {
      setError('パスワードは8文字以上とし、確認欄にも同じ内容を入力してください。');
      return;
    }

    setBusy(true);
    auth.languageCode = 'ja';
    try {
      if (mode === 'register') {
        const result = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
        await sendEmailVerification(result.user, actionSettings());
        setMessage('確認メールを送りました。メール内のリンクを開いてから、ここで「確認済みか再確認」を押してください。');
      } else if (mode === 'reset') {
        await sendPasswordResetEmail(auth, normalizedEmail, actionSettings());
        setMessage('登録済みのアドレスであれば再設定メールが届きます。受信箱と迷惑メールを確認してください。');
      } else {
        await signInWithEmailAndPassword(auth, normalizedEmail, password);
      }
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  };

  const resendVerification = async () => {
    if (!auth?.currentUser || busy) return;
    setError('');
    setMessage('');
    setBusy(true);
    try {
      auth.languageCode = 'ja';
      await sendEmailVerification(auth.currentUser, actionSettings());
      setMessage('確認メールを再送しました。');
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  };

  const leaveAccount = async () => {
    if (!auth) return;
    setError('');
    try {
      await signOut(auth);
      setMessage('ログアウトしました。');
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  return (
    <main className="min-h-[60vh] bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-md rounded-2xl bg-white p-6 shadow-sm md:p-8">
        <h1 className="text-2xl font-bold text-[#1c1e56]">Beyond 会員ログイン</h1>
        <p className="mt-2 text-sm text-slate-600">現役・Alumni共通です。名簿に登録されたメールアドレスを使用してください。</p>

        {session.kind === 'unconfigured' && (
          <p role="alert" className="mt-6 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
            認証の接続先が未設定です。現在はローカル開発中です。
          </p>
        )}

        {session.kind === 'loading' && <p className="mt-6 text-slate-600">アカウントを確認しています…</p>}

        {session.kind === 'unverified' && (
          <div className="mt-6 space-y-4">
            <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
              {session.email} の確認がまだ完了していません。確認メールのリンクを開いてください。
            </p>
            <button type="button" disabled={busy} onClick={() => { setMessage(''); refresh(); }} className="w-full rounded-lg bg-[#355070] px-4 py-3 font-semibold text-white disabled:opacity-50">確認済みか再確認</button>
            <button type="button" disabled={busy} onClick={resendVerification} className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-700 disabled:opacity-50">確認メールを再送</button>
            <button type="button" onClick={leaveAccount} className="w-full text-sm text-slate-600 underline">別のメールアドレスで登録する</button>
          </div>
        )}

        {session.kind === 'ineligible' && (
          <div className="mt-6 space-y-4">
            <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
              メールの確認は完了しましたが、会員資格を確認できませんでした。名簿に登録されたメールアドレスか、運営に確認してください。
            </p>
            <button type="button" onClick={() => { setMessage(''); refresh(); }} className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-700">会員資格を再確認</button>
            <button type="button" onClick={leaveAccount} className="w-full text-sm text-slate-600 underline">ログアウト</button>
          </div>
        )}

        {session.kind === 'error' && (
          <div className="mt-6 space-y-4">
            <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-900">
              認証または会員資格の確認中にエラーが起きました。名簿未登録とは限りません。（{session.code}）
            </p>
            <button type="button" onClick={() => refresh()} className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-700">再試行</button>
            <button type="button" onClick={leaveAccount} className="w-full text-sm text-slate-600 underline">ログアウト</button>
          </div>
        )}

        {session.kind === 'signedOut' && (
          <>
            <div className="mt-6 flex flex-wrap gap-2" aria-label="認証方法">
              {modes.map((item) => (
                <button key={item.id} type="button" aria-pressed={mode === item.id} onClick={() => selectMode(item.id)} className={`rounded-full px-3 py-2 text-sm ${mode === item.id ? 'bg-[#355070] text-white' : 'bg-slate-100 text-slate-700'}`}>
                  {item.label}
                </button>
              ))}
            </div>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                メールアドレス
                <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3" />
              </label>
              {mode !== 'reset' && (
                <label className="block text-sm font-medium text-slate-700">
                  パスワード
                  <input required type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3" />
                </label>
              )}
              {mode === 'register' && (
                <label className="block text-sm font-medium text-slate-700">
                  パスワード（確認）
                  <input required type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3" />
                </label>
              )}
              <button type="submit" disabled={busy} className="w-full rounded-lg bg-[#355070] px-4 py-3 font-semibold text-white disabled:opacity-50">
                {busy ? '処理中…' : modes.find((item) => item.id === mode).label}
              </button>
            </form>
          </>
        )}

        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-900">{error}</p>}
        {message && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-900">{message}</p>}
      </div>
    </main>
  );
}

export default Login;
