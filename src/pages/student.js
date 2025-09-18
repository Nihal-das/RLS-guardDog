import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { useRouter } from "next/router";

export default function StudentPage() {
  const { user: profile } = useAuth();
  const router = useRouter();

  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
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
    window.location.href = "/login";
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    alert("Logged out!");
    window.location.href = "/login";
  };

  useEffect(() => {
    if (!profile) return;

    if (profile.role !== "STUDENT") {
      router.push("/teacher"); // non-students redirected
      return;
    }

    const fetchProgress = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("progress")
          .select(
            `
            id,
            score,
            subject,
            date,
            classroom:classrooms!progress_classroom_id_fkey(name)
          `
          )
          .eq("student_id", profile.id)
          .order("date", { ascending: false });

        if (error) throw error;
        setProgress(data);
      } catch (err) {
        console.error("Error fetching student progress:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProgress();
  }, [profile, router]);

  if (!profile) return <p>Loading user info...</p>;
  if (loading) return <p>Loading progress...</p>;

  return (
    <div style={{ maxWidth: "700px", margin: "0 auto", padding: "20px" }}>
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

      <h1 style={{ textAlign: "center", margin: "20px 0" }}>📊 My Progress</h1>

      {progress.length === 0 && <p>No progress records found.</p>}
      {progress.map((p) => (
        <div key={p.id} style={{ border: "1px solid #ccc", margin: "10px 0", padding: "10px", borderRadius: "6px", backgroundColor: "#f9f9f9", color: "#333" }}>
          <p><strong>Classroom:</strong> {p.classroom?.name}</p>
          <p><strong>Subject:</strong> {p.subject}</p>
          <p><strong>Score:</strong> {p.score}</p>
          <p><strong>Date:</strong> {new Date(p.date).toLocaleDateString()}</p>
        </div>
      ))}
    </div>
  );
}
