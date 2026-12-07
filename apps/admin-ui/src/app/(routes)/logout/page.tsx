'use client';
import { useQueryClient } from '@tanstack/react-query';
import axiosInstance from 'apps/admin-ui/src/utils/axoisInstance';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const Logout = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    axiosInstance
      .post('/api/logout')
      .catch(() => undefined) // go to login even if the API is down
      .finally(() => {
        queryClient.clear();
        router.replace('/login');
      });
  }, [queryClient, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-black text-gray-400">
      Logging out...
    </div>
  );
};

export default Logout;
