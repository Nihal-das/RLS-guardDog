import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function Home() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    // Check current session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async () => {
    // Example: redirect to login page
    // or open Supabase OAuth provider
    window.location.href = "/login";
    if (error) alert(error.message);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    alert("Logged out!");
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white">
      <h1 className="text-4xl font-bold">RL&apos;s Guard Dog 🐶</h1>
      <p className="mt-4">Protecting your classroom with Row-Level Security</p>

      {session ? (
        <button
          onClick={handleLogout}
          className="mt-6 px-6 py-2 bg-red-600 rounded-lg hover:bg-red-700"
        >
          Logout
        </button>
      ) : (
        <button
          onClick={handleLogin}
          className="mt-6 px-6 py-2 bg-green-600 rounded-lg hover:bg-green-700"
        >
          Login
        </button>
      )}
    </div>
  );
}
