
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, useNavigate, Link, Navigate } from 'react-router-dom';
import { authService, User } from './authService';
import { isSupabaseConfigured } from './supabaseClient';
import { AppView } from './types';
import { LOGO } from './constants';

// Views
import LandingPage from './views/LandingPage';
import Dashboard from './views/Dashboard';
import Marketplace from './views/Marketplace';
import Wallet from './views/Wallet';
import OnenessSystem from './views/OnenessSystem';
import Settings from './views/Settings';
import ProfileView from './views/ProfileView';
import AuthView from './views/AuthView';
import OnboardingView from './views/OnboardingView';
import LearnMore from './views/LearnMore';
import CommunityView from './views/CommunityView';

const ConfigWarning: React.FC = () => {
  if (isSupabaseConfigured) return null;
  return (
    <div className="bg-amber-50 border-b border-amber-100 py-1 px-4 text-center">
      <p className="text-[9px] md:text-[10px] text-amber-700 font-medium">
        ⚠️ Supabaseが未設定です。現在は<b>プレビューモード（ローカル保存）</b>で動作しています。
      </p>
    </div>
  );
};

const Navbar: React.FC<{ currentView: AppView, user: User | null }> = ({ currentView, user }) => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await authService.signOut();
    localStorage.removeItem('onboarding_complete');
    navigate('/');
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      <ConfigWarning />
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="cursor-pointer" onClick={() => navigate('/')}>
            {LOGO}
          </div>

          {user && (
            <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
              <button onClick={() => navigate('/dashboard')} className={`hover:text-[#d4b996] transition ${currentView === AppView.DASHBOARD ? 'text-[#d4b996]' : ''}`}>ホーム</button>
              <button onClick={() => navigate('/community')} className={`hover:text-[#d4b996] transition ${currentView === AppView.COMMUNITY ? 'text-[#d4b996]' : ''}`}>コミュニティ</button>
              <button onClick={() => navigate('/marketplace')} className={`hover:text-[#d4b996] transition ${currentView === AppView.MARKETPLACE ? 'text-[#d4b996]' : ''}`}>マーケットプレイス</button>
              <button onClick={() => navigate('/wallet')} className={`hover:text-[#d4b996] transition ${currentView === AppView.WALLET ? 'text-[#d4b996]' : ''}`}>ウォレット</button>
              <button onClick={() => navigate('/system')} className={`hover:text-[#d4b996] transition ${currentView === AppView.SYSTEM ? 'text-[#d4b996]' : ''}`}>システム</button>
            </div>
          )}

          <div className="flex items-center gap-4">
            {user ? (
              <>
                <button className="p-2 text-slate-500 hover:text-slate-800">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>
                </button>
                <div 
                  className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden cursor-pointer border-2 border-transparent hover:border-[#d4b996] transition"
                  onClick={() => navigate('/profile')}
                >
                  <img src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName || user.email}&background=d4b996&color=fff`} alt="Avatar" className="w-full h-full object-cover" />
                </div>
                <button onClick={handleLogout} className="hidden sm:block text-xs text-slate-400 hover:text-red-500 font-medium">ログアウト</button>
              </>
            ) : (
              <button onClick={() => navigate('/auth')} className="bg-[#d4b996] text-white px-5 py-2 rounded-full text-sm font-bold shadow-md hover:bg-[#c4a986] transition-all">ログイン</button>
            )}
          </div>
        </div>
      </nav>
    </div>
  );
};

const ProtectedRoute: React.FC<{ children: React.ReactNode, user: User | null, loading: boolean }> = ({ children, user, loading }) => {
  const navigate = useNavigate();
  const onboardingComplete = localStorage.getItem('onboarding_complete') === 'true';

  useEffect(() => {
    if (!loading && user && !onboardingComplete) {
      navigate('/onboarding');
    }
  }, [loading, user, onboardingComplete]);

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#faf9f6]">
      <div className="w-8 h-8 border-4 border-[#d4b996]/30 border-t-[#d4b996] rounded-full animate-spin mb-4"></div>
      <p className="text-slate-400 text-sm font-medium animate-pulse">キングダムへ接続中...</p>
    </div>
  );
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

const MainLayout: React.FC<{ children: React.ReactNode, view: AppView, user: User | null, loading: boolean }> = ({ children, view, user, loading }) => {
  return (
    <ProtectedRoute user={user} loading={loading}>
      <div className="min-h-screen bg-[#faf9f6]">
        <Navbar currentView={view} user={user} />
        <main className="pt-24 pb-12">
          {children}
        </main>
        <footer className="bg-white border-t border-slate-100 py-12">
          <div className="max-w-7xl mx-auto px-4 text-center">
            {LOGO}
            <p className="mt-4 text-slate-400 text-sm">© 2024 Oneness Kingdom.</p>
          </div>
        </footer>
      </div>
    </ProtectedRoute>
  );
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = authService.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthView />} />
        <Route path="/learn-more" element={<LearnMore />} />
        <Route path="/onboarding" element={user ? <OnboardingView /> : <Navigate to="/auth" />} />
        <Route path="/dashboard" element={<MainLayout view={AppView.DASHBOARD} user={user} loading={loading}><Dashboard /></MainLayout>} />
        <Route path="/community" element={<MainLayout view={AppView.COMMUNITY} user={user} loading={loading}><CommunityView /></MainLayout>} />
        <Route path="/marketplace" element={<MainLayout view={AppView.MARKETPLACE} user={user} loading={loading}><Marketplace /></MainLayout>} />
        <Route path="/wallet" element={<MainLayout view={AppView.WALLET} user={user} loading={loading}><Wallet /></MainLayout>} />
        <Route path="/system" element={<MainLayout view={AppView.SYSTEM} user={user} loading={loading}><OnenessSystem /></MainLayout>} />
        <Route path="/settings" element={<MainLayout view={AppView.SETTINGS} user={user} loading={loading}><Settings /></MainLayout>} />
        <Route path="/profile/:id?" element={<MainLayout view={AppView.PROFILE} user={user} loading={loading}><ProfileView /></MainLayout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
};

export default App;
