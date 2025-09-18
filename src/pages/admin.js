import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

export default function AdminPage() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);

  useEffect(() => {
    if (!user || user.role !== "HEAD_TEACHER") return;

    const fetchStudents = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("school_id", user.school_id)
        .eq("role", "STUDENT");
      setStudents(data);
    };
    fetchStudents();
  }, [user]);

  const upgradeToTeacher = async (id) => {
    const res = await fetch("/api/upgrade-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: id, new_role: "TEACHER" }),
    });
    const data = await res.json();
    alert(data.message);
    setStudents((prev) => prev.filter((s) => s.id !== id));
  };

  if (!user || user.role !== "HEAD_TEACHER") return <p>Access Denied</p>;

  return (
    <div>
      <h1>Head Teacher Dashboard</h1>
      <h2>Upgrade Students to Teachers</h2>
      <ul>
        {students.map((s) => (
          <li key={s.id}>
            {s.full_name} - {s.email}{" "}
            <button onClick={() => upgradeToTeacher(s.id)}>Make Teacher</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
