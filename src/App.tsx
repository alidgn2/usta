import { AppProviders } from '@/providers';
import { ToastProvider } from '@/hooks/useToasts';
import { useSession } from '@/session/context';
import { SessionProvider } from '@/session/SessionProvider';
import { Header, Footer } from '@/components/Header';
import { Auth } from '@/components/Auth';
import { Landing } from '@/pages/Landing';
import { CustomerDashboard } from '@/pages/CustomerDashboard';
import { ProviderDashboard } from '@/pages/ProviderDashboard';
import { AdminDashboard } from '@/pages/AdminDashboard';

function Router() {
  return (
    <AppProviders>
      {({ route, navigate }) => <Shell route={route} navigate={navigate} />}
    </AppProviders>
  );
}

function Shell({ route, navigate }: { route: string; navigate: (r: string) => void }) {
  const { user } = useSession();

  // Route guard: dashboards require a signed-in user with matching role.
  const guardedRoute = (() => {
    if (route === 'customer' && user?.role === 'customer') return 'customer';
    if (route === 'provider' && user?.role === 'provider') return 'provider';
    if (route === 'admin' && user?.role === 'admin') return 'admin';
    if ((route === 'customer' || route === 'provider' || route === 'admin') && !user) return 'auth';
    return route;
  })();

  const isDashboard = guardedRoute === 'customer' || guardedRoute === 'provider' || guardedRoute === 'admin';
  const showFooter = guardedRoute === 'landing' || guardedRoute === 'how';

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header onNavigate={navigate} current={guardedRoute} />
      <div className="flex-1">
        {guardedRoute === 'landing' && <Landing navigate={navigate} />}
        {guardedRoute === 'how' && <Landing navigate={navigate} />}
        {guardedRoute === 'auth' && <Auth navigate={navigate} />}
        {guardedRoute === 'customer' && <CustomerDashboard />}
        {guardedRoute === 'provider' && <ProviderDashboard />}
        {guardedRoute === 'admin' && <AdminDashboard />}
      </div>
      {showFooter && <Footer onNavigate={navigate} />}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <SessionProvider>\n        <Router />\n      </SessionProvider>
    </ToastProvider>
  );
}
