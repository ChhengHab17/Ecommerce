'use client';
import SideBarWrapper from 'apps/admin-ui/src/shared/components/sidebar/sidebar';
import useAdmin from 'apps/admin-ui/src/hook/useAdmin';
import { useRouter } from 'next/navigation';
import React, { useEffect } from 'react';

const Layout = ({ children }: { children: React.ReactNode }) => {
  const { admin, isLoading } = useAdmin();
  const router = useRouter();

  // The login cookies live on the API domain, so the guard has to ask the API.
  useEffect(() => {
    if (!isLoading && !admin) router.replace('/login');
  }, [isLoading, admin, router]);

  if (isLoading || !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-gray-400">
        Loading...
      </div>
    );
  }

  return (
    <div className="flex h-full bg-black min-h-screen">
      <aside className="w-70 min-w-62.5 max-w-75 border-r border-r-slate-800 text-white p-4">
        <div className="sticky top-0">
          <SideBarWrapper />
        </div>
      </aside>

      <main className="flex-1">
        <div className="overflow-auto">{children}</div>
      </main>
    </div>
  );
};

export default Layout;
