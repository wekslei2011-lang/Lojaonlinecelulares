import React, { useEffect, useState } from 'react';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminLogin } from './components/admin/AdminLogin';
import { CartDrawer } from './components/store/CartDrawer';
import { FloatingWhatsApp } from './components/store/FloatingWhatsApp';
import { Footer } from './components/store/Footer';
import { Header } from './components/store/Header';
import { MobileBottomNav } from './components/store/MobileBottomNav';
import { ProductDetailModal } from './components/store/ProductDetailModal';
import { StoreSections } from './components/store/StoreSections';
import { ToastContainer } from './components/store/ToastContainer';
import { StoreProvider, useStore } from './context/StoreContext';

function StorefrontApp() {
  const { visualSettings, closeProduct } = useStore();
  const [routeMode, setRouteMode] = useState<'store' | 'admin'>(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin') ? 'admin' : 'store'
  );
  const [adminAuth, setAdminAuth] = useState<{
    token: string;
    email: string;
    name: string;
  } | null>(null);
  const [filterOpenTrigger, setFilterOpenTrigger] = useState(0);

  useEffect(() => {
    const onPopState = () => {
      setRouteMode(window.location.pathname.startsWith('/admin') ? 'admin' : 'store');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToAdmin = () => {
    closeProduct();
    setRouteMode('admin');
    window.history.pushState({}, '', '/admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToStore = () => {
    setRouteMode('store');
    window.history.pushState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (routeMode === 'admin') {
    if (!adminAuth) {
      return (
        <>
          <AdminLogin
            onBackToStore={navigateToStore}
            onAuthenticated={(token, email, name) => setAdminAuth({ token, email, name })}
          />
          <ToastContainer />
        </>
      );
    }

    return (
      <>
        <AdminLayout
          accessToken={adminAuth.token}
          adminEmail={adminAuth.email}
          onSignOut={() => setAdminAuth(null)}
          onBackToStore={navigateToStore}
        />
        <ToastContainer />
      </>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: visualSettings.background_color || '#FFFFFF',
        color: visualSettings.text_color || '#0F172A',
      }}
    >
      <Header
        onOpenAdmin={navigateToAdmin}
        onFocusFilters={() => setFilterOpenTrigger((n) => n + 1)}
      />

      <div className="flex-1">
        <StoreSections filterOpenTrigger={filterOpenTrigger} />
      </div>

      <Footer onOpenAdmin={navigateToAdmin} />
      <MobileBottomNav />
      <FloatingWhatsApp />
      <CartDrawer />
      <ProductDetailModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <StorefrontApp />
    </StoreProvider>
  );
}
