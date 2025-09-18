import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();

  if (!user) return <div>Please log in.</div>;

  return (
    <div>
      <h1>Welcome, {user.email}</h1>
      <p>User ID (used by RLS): {user.id}</p>
    </div>
  );
}
