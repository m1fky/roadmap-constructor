import { useAuth } from './auth-context';
import { Navigate } from 'react-router-dom';

export function RequireTeacher({ children }) {
    const { user, isLoading, isTeacher } = useAuth();

    if (isLoading) return <div>Загрузка...</div>;
    if (!user) return <Navigate to="/" replace />;
    if (!isTeacher) return <Navigate to="/" replace />;
    return children;
}
