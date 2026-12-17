import React from 'react';
import { Routes, Route, Link, Navigate, useNavigate } from "react-router-dom";
import Home from "./pages/Home";
import Blogs from './pages/Blogs';
import BlogPostPage from './pages/Page';
import Login from './pages/login';
import Account from './pages/account';
import MemberDirectory from './pages/memberDirectory';
import MemberProfileDetail from './pages/memberProfileDetail';
import OwnProfile from './pages/ownProfile';
import MemberInfo from './pages/memberInfo';
import MemberAreaLayout from './components/MemberAreaLayout';
import { SiX, SiFacebook, SiInstagram } from '@icons-pack/react-simple-icons';
import Member from './pages/member';
import { useState } from 'react';
import Project from './pages/Project';
import ScrollToTop from './component/ScrollToTop';
import About from './pages/about';
import Contact from './pages/contact';
import { ChevronDownIcon } from 'lucide-react';
import { Menu } from '@headlessui/react';
import { useMemberSession } from './context/useMemberSession';
import { signOut } from 'firebase/auth';
import { auth } from './lib/firebase';

const memberTypeLabels = { current: '現役', alumni: 'Alumni' };

function App() {
  const [isOpen, setOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();
  const { session } = useMemberSession();
  const isMember = session.kind === 'eligible';
  const checkingMember = session.kind === 'loading';
  const memberName = isMember ? session.member?.name?.trim() || '会員ページ' : checkingMember ? '会員ページ' : '会員ログイン';
  const memberTypes = isMember ? session.member?.memberTypes?.map((type) => memberTypeLabels[type]).filter(Boolean) || [] : [];
  const memberRoles = isMember ? session.member?.organizerRoles?.filter((role) => typeof role === 'string' && role.trim()) || [] : [];
  const memberDetail = [...memberTypes, ...memberRoles].join('・');
  const memberLink = isMember || checkingMember ? '/account' : '/login';
  const handlemenuToggle = () => {
    setOpen(!isOpen);
  };
  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError('');
    try {
      await signOut(auth);
      setOpen(false);
      navigate('/login');
    } catch (caught) {
      setLogoutError(`ログアウトできませんでした。（${caught.code || 'unknown'}）`);
    } finally {
      setLoggingOut(false);
    }
  }
  return (
    <div className="relative">
      <button onClick={handlemenuToggle} type="button" aria-label="メニューボタン" className="z-40 space-y-2 fixed top-5 right-5 lg:hidden">
        <div className={isOpen ? 'w-8 h-0.5 bg-gray-400 translate-y-2.5 rotate-45 transition duration-500 ease-in-out' :
          'w-8 h-0.5 bg-gray-400 transition duration-500 ease-in-out'} />
        <div className={isOpen ? 'opacity-0 transition duration-500 ease-in-out' : 'w-8 h-0.5 bg-gray-400 transition duration-500 ease-in-out'} />
        <div className={isOpen ? 'w-8 h-0.5 bg-gray-400 -rotate-45 transition duration-500 ease-in-out' : 'w-8 h-0.5 bg-gray-400 transition duration-500 ease-in-out'} />
      </button>
      {isOpen ? (
        <nav
          className="z-30 fixed bg-white right-0 top-0 w-8/12 h-screen flex flex-col justify-between pt-8 ease-linear duration-500"
          style={{ boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)" }}
        >
          <ul className="flex flex-col items-center w-full text-gray-900">
            <li className="mt-8 p-3 w-full text-center text-lg font-semibold border-b border-gray-300 hover:text-[#355070] hover:bg-gray-100 transition-colors">
              <Link to="/">Home</Link>
            </li>
            <li className="p-3 w-full text-center text-lg font-semibold border-b border-gray-300 hover:text-[#355070] hover:bg-gray-100 transition-colors">
              <Link to="/blogs">お知らせ</Link>
            </li>
            <li className="p-3 w-full text-center text-lg font-semibold border-b border-gray-300 hover:text-[#355070] hover:bg-gray-100 transition-colors">
              <Link to="/about">AboutUs</Link>
            </li>
            <li className="p-3 w-full text-center text-lg font-semibold border-b border-gray-300 hover:text-[#355070] hover:bg-gray-100 transition-colors">
              <Link to="/project">活動内容</Link>
            </li>
            <li className="p-3 w-full text-center text-lg font-semibold hover:text-[#355070] border-b border-gray-300 hover:bg-gray-100 transition-colors">
              <Link to="/member">運営メンバー紹介</Link>
            </li>
            {isMember && <li className="p-3 w-full text-center text-lg font-semibold hover:text-[#355070] border-b border-gray-300 hover:bg-gray-100 transition-colors">
              <Link to="/members" onClick={() => setOpen(false)}>会員を探す</Link>
            </li>}
            <li className="p-3 w-full text-center text-lg font-semibold hover:text-[#355070] hover:bg-gray-100 transition-colors">
              <Link to="/contact">お問い合わせ</Link>
            </li>
          </ul>
          {/* OB/OGとSNSセクション */}
          <div className="w-full flex flex-col items-center pb-6">
            <ul className="w-full">
              <li className="p-3 w-full text-center text-base font-medium border-b border-gray-200">

              </li>
              <li className="p-3 w-full text-center text-base font-medium border-t border-gray-200">
                <div className="flex min-w-0 items-center justify-center gap-3">
                  <Link to={memberLink} onClick={() => setOpen(false)} className="flex min-w-0 flex-col items-center text-gray-600 hover:text-cyan-500 transition-colors" title={memberDetail ? `${memberName}｜${memberDetail}` : memberName}>
                    <span className="max-w-full truncate">{memberName}</span>
                    {memberDetail && <span className="max-w-full truncate text-xs font-normal">{memberDetail}</span>}
                  </Link>
                  {isMember && <button type="button" onClick={handleLogout} disabled={loggingOut} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-[#355070] disabled:opacity-50">{loggingOut ? '処理中…' : 'ログアウト'}</button>}
                </div>
              </li>
            </ul>
            <div className="mt-4 text-sm text-gray-400">
              <span>Follow us on Social Media!</span>
            </div>
          </div>
        </nav>
      ) : null}
      {/* ヘッダーセクション */}
      <header className="py-6 hidden lg:block">
        <nav className="container mx-auto px-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="righteous-regular text-[#1c1e56] text-3xl font-bold">
              Beyond2020NextProject
            </Link>
            <div className="space-x-8 flex items-center">
              <Link to="/" className="text-sm font-medium text-[#3E5465] transition duration-200 hover:opacity-60">
                Home
              </Link>
              <Link to="/blogs" className="text-sm font-medium text-[#3E5465] transition duration-200 hover:opacity-60">
                お知らせ
              </Link>
              <Menu as="div" className="relative">
                {({ open }) => (
                  <>
                    <Menu.Button className="text-sm font-medium text-[#3E5465] flex items-center transition duration-200 hover:opacity-60">
                      私たちについて
                      <ChevronDownIcon className={`w-5 h-5 ml-1 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
                    </Menu.Button>
                    <Menu.Items className="absolute left-1/2 transform -translate-x-1/2 mt-2 w-40 bg-white border rounded-lg shadow-lg">
                      <Menu.Item>
                        {({ active }) => (
                          <Link
                            to="/about"
                            className={`block px-4 py-2 text-sm text-[#3E5465] ${active ? 'bg-gray-100' : ''}`}
                          >
                            概要
                          </Link>
                        )}
                      </Menu.Item>
                      <Menu.Item>
                        {({ active }) => (
                          <Link
                            to="/project"
                            className={`block px-4 py-2 text-sm text-[#3E5465] ${active ? 'bg-gray-100' : ''}`}
                          >
                            活動内容
                          </Link>
                        )}
                      </Menu.Item>
                    </Menu.Items>
                  </>
                )}
              </Menu>
              <Link to="/member" className="text-sm font-medium text-[#3E5465] transition duration-200 hover:opacity-60">
                運営メンバー紹介
              </Link>
              {isMember && <Link to="/members" className="text-sm font-medium text-[#3E5465] transition duration-200 hover:opacity-60">会員を探す</Link>}
              <Link to='/contact' className="text-sm font-medium text-[#3E5465] transition duration-200 hover:opacity-60">
                お問い合わせ
              </Link>
              <div className="flex min-w-0 items-center gap-2">
                <Link to={memberLink} className="inline-flex max-w-44 min-w-0 flex-col text-sm font-medium text-[#3E5465] transition duration-200 hover:opacity-60" title={memberDetail ? `${memberName}｜${memberDetail}` : memberName}>
                  <span className="truncate">{memberName}</span>
                  {memberDetail && <span className="truncate text-xs font-normal">{memberDetail}</span>}
                </Link>
                {isMember && <button type="button" onClick={handleLogout} disabled={loggingOut} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-[#355070] hover:bg-slate-50 disabled:opacity-50">{loggingOut ? '処理中…' : 'ログアウト'}</button>}
              </div>
            </div>
          </div>
          {logoutError && <p role="alert" className="mt-3 text-right text-sm text-red-700">{logoutError}</p>}
        </nav>
      </header>
      {logoutError && <p role="alert" className="px-4 text-center text-sm text-red-700 lg:hidden">{logoutError}</p>}
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/blogs" element={<Blogs />} />
        <Route path="/blogs/:id" element={<BlogPostPage />} />
        <Route path="/member" element={<Member />} />
        <Route path="/project" element={<Project />} />
        <Route path="/about" element={<About />} />
        <Route path="/login" element={<Login />} />
        <Route element={<MemberAreaLayout />}>
          <Route path="/account" element={<Account />} />
          <Route path="/account/profile" element={<OwnProfile />} />
          <Route path="/account/info" element={<MemberInfo />} />
          <Route path="/members" element={<MemberDirectory />} />
          <Route path="/members/:uid" element={<MemberProfileDetail />} />
        </Route>
        <Route path="/profile" element={<Navigate to="/account/profile" replace />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/obog" element={<Navigate to="/account" replace />} />
        <Route path="/_legacy/login" element={<Navigate to="/login" replace />} />
        <Route path="/_legacy/obog" element={<Navigate to="/account" replace />} />
      </Routes>
      <footer className="bg-gray-800 text-white py-4">
        {/* シェアボタン */}
        <div className="my-10 flex flex-col items-center text-center">
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() =>
                window.open(
                  `https://x.com/w_beyond2020`,
                  '_blank'
                )
              }
              className="group inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 text-slate-400 transition-all duration-300 hover:border-purple-500/50 hover:text-white"
            >
              <SiX className="h-5 w-5" />
            </button>

            <button
              onClick={() =>
                window.open(
                  `https://www.facebook.com/profile.php?id=61576484135953`,
                  '_blank'
                )
              }
              className="group inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 text-slate-400 transition-all duration-300 hover:border-purple-500/50 hover:text-white"
            >
              <SiFacebook className="h-5 w-5" />
            </button>
            <button
              onClick={() =>
                window.open(
                  `https://www.instagram.com/beyond2020_nextproject?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==`,
                  '_blank'
                )
              }
              className="group inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 text-slate-400 transition-all duration-300 hover:border-purple-500/50 hover:text-white"
            >
              <SiInstagram className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="container mx-auto text-center">
          <p>&copy; 2025
            Beyond2020NextProject. All rights reserved.</p>
        </div>
      </footer>
    </div>

  );
}

export default App;
