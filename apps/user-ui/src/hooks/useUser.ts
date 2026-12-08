import { useQuery } from "@tanstack/react-query";
import axiosInstance from "../app/utils/axoisInstance";

export type User = {
    id: string;
    email: string;
    name: string;
    role: 'user' | 'admin';
};

// auth-service answers { data: { user } }; a guest gets 401, which means "not logged in".
const fetchUser = async (): Promise<User | null> => {
    try {
        const response = await axiosInstance.get("/api/loggedinUser");
        return response.data?.data?.user ?? null;
    } catch {
        return null;
    }
}

const useUser = () => {
    const { data: user, isLoading, isError, error } = useQuery({
        queryKey: ["user"],
        queryFn: fetchUser,
        retry: false,
        staleTime: 1000 * 60 * 5, // 5 minutes
    });
    return { user: user ?? null, isLoading, isError, error };
}

export default useUser;
