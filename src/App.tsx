import { isTopic } from '@/help/topics';
import { lazy, Suspense, useEffect, useState } from 'react';
import { AppProviders } from '@/providers';
import { ToastProvider } from '@/components/ToastProvider';
import { useSession } from '@/session/context';
import { SessionProvider } from '@/session/SessionProvider';
import { Header, Footer } from '@/components/Header';
import { Auth } from '@/components/Auth';
import { ResetPassword } from '@/components/ResetPassword';
import { AdminAccess } from '@/components/AdminAccess';
import { Emergency } from '@/pages/Emergency';
import { Landing } from '@/pages/Landing';
import { CustomerDashboard } from '@/pages/CustomerDashboard';
import { ProviderDashboard } from '@/pages/ProviderDashboard';
import { AdminDashboard } from '@/pages/AdminDashboard';

const Help = lazy(() => import('@/pages/Help'));

function Router() {
  return (
    <AppProviders>
      {({ route, navigate }) => <Shell route={route} navigate={navigate} />}
    </AppProviders>
  );
}

function Shell({ route, navigate }: { route: string; navigate: (r: string) => void }) {
  const { user, loading } = useSession();
  const [loginRevision, resetLogin] = useState(0);

  // Route guard: dashboards require a signed-in user with matching role.
  const guardedRoute = (() => {
    if (user && (route === 'landing' || route === 'how' || route === 'auth')) return user.role;
    if (route === 'customer' && user && user.role !== 'admin') return 'customer';
    if (route === 'provider' && user && user.role !== 'admin') return 'provider';
    if (route === 'admin' && user?.role === 'admin') return 'admin';
    if (route === 'admin') return 'admin-login';
    if (route === 'customer' || route === 'provider' || route === 'admin') {
      return user ? user.role : 'auth';
    }
    return route;
  })();

  useEffect(()=>{
    if(!loading && guardedRoute==='how') document.getElementById('how')?.scrollIntoView();
  },[loading,guardedRoute]);
  if (loading) return <div className="min-h-screen bg-white" />;

  const showFooter = isTopic(guardedRoute) || guardedRoute === 'landing' || guardedRoute === 'how';

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header onNavigate={next => {
        if (next === 'auth' && guardedRoute === 'auth') {
          resetLogin(revision => revision + 1);
          window.scrollTo(0, 0);
        }
        navigate(next);
      }} current={guardedRoute} />
      <div className="flex-1">
        {isTopic(guardedRoute) && <Suspense fallback={<div role="status" className="p-8 text-center">PRISKOČI…</div>}><Help topic={guardedRoute} /></Suspense>}
        {guardedRoute === 'emergency' && <Emergency />}
        {guardedRoute === 'landing' && <Landing navigate={navigate} />}
        {guardedRoute === 'how' && <Landing navigate={navigate} />}
        {guardedRoute === 'auth' && <Auth key={loginRevision} navigate={navigate} />}
        {guardedRoute === 'admin-login' && <AdminAccess navigate={navigate} />}
        {guardedRoute === 'reset-password' && <ResetPassword navigate={navigate} />}
        {guardedRoute === 'customer' && <CustomerDashboard navigate={navigate} />}
        {guardedRoute === 'provider' && <ProviderDashboard navigate={navigate} />}
        {guardedRoute === 'admin' && <AdminDashboard />}
      </div>
      {showFooter && <Footer onNavigate={navigate} />}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <SessionProvider>
        <Router />
      </SessionProvider>
    </ToastProvider>
  );
}
