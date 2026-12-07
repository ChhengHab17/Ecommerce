import { useQuery } from '@tanstack/react-query';
import axiosInstance from '../utils/axoisInstance';

const fetchAdmin = async () => {
  const response = await axiosInstance.get('/api/loggedinUser');
  return response.data.data.user;
};

const useAdmin = () => {
  const { data: user, isLoading, isError } = useQuery({
    queryKey: ['admin'],
    queryFn: fetchAdmin,
    retry: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
  return { admin: user?.role === 'admin' ? user : null, user, isLoading, isError };
};

export default useAdmin;
