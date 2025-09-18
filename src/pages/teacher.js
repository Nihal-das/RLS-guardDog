import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { useRouter } from "next/router";

export default function TeacherPage() {
  const { user: profile } = useAuth();
  const router = useRouter();

  const [progress, setProgress] = useState([]);
  const [students, setStudents] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedClassroom, setSelectedClassroom] = useState("");
  const [score, setScore] = useState("");
  const [subject, setSubject] = useState("");

  const subjects = ["Physics", "Chemistry", "Maths", "English", "Computer", "EVS"];
  const [session, setSession] = useState(null);

  // Auth session management
  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
    };
    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = () => router.push("/login");

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) return alert("Error logging out: " + error.message);
    setSession(null);
    router.push("/");
  };

  // Fetch classrooms, students, progress
  useEffect(() => {
    if (!profile) return;
    if (profile.role === "STUDENT") {
      router.push("/student");
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        // Classrooms
        let classroomQuery = supabase.from("classrooms").select("*");
        if (profile.role === "TEACHER") classroomQuery = classroomQuery.eq("teacher_id", profile.id);
        if (profile.role === "HEAD_TEACHER") classroomQuery = classroomQuery.eq("school_id", profile.school_id);

        const { data: classroomsData, error: classroomError } = await classroomQuery;
        if (classroomError) throw classroomError;
        setClassrooms(classroomsData);

        const classroomIds = classroomsData.map((c) => String(c.id));

        // Students
        let studentsData = [];
        if (classroomIds.length > 0) {
          const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .in("classroom_id", classroomIds);
          if (error) throw error;
          studentsData = data.filter((s) => s.role?.toUpperCase() === "STUDENT");
        }
        setStudents(studentsData);

        // Progress
        let progressQuery = supabase
          .from("progress")
          .select(`
            id,
            score,
            subject,
            date,
            student:student_id ( id, full_name ),
            classroom:classroom_id ( name )
          `)
          .order("date", { ascending: false });

        if (classroomIds.length > 0) progressQuery = progressQuery.in("classroom_id", classroomIds);

        const { data: progressData, error: progressError } = await progressQuery;
        if (progressError) throw progressError;

        setProgress(progressData);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [profile, router]);

  // Add progress
  const addProgress = async (e) => {
    e.preventDefault();
    if (!selectedStudent || !selectedClassroom || !score || !subject)
      return alert("All fields are required!");

    const { data, error } = await supabase.from("progress").insert([{
      student_id: selectedStudent,
      classroom_id: selectedClassroom,
      score: Number(score),
      subject,
      date: new Date(),
    }]);

    if (error) return alert("Error adding progress: " + error.message);

    if (data && data.length > 0) {
      setProgress(prev => [data[0], ...prev]);
      setScore("");
      setSubject("");
      alert("Progress added successfully!");
    }
  };

  // Edit progress
  const editProgress = async (id, currentScore) => {
    const newScore = prompt("Enter new score:", currentScore);
    if (newScore === null) return;

    const { error } = await supabase
      .from("progress")
      .update({ score: Number(newScore) })
      .eq("id", id);

    if (error) return alert("Error updating score: " + error.message);
    setProgress(prev => prev.map(p => p.id === id ? { ...p, score: Number(newScore) } : p));
  };

  // Delete progress
  const deleteProgress = async (id) => {
    if (!confirm("Are you sure you want to delete this entry?")) return;

    const { error } = await supabase.from("progress").delete().eq("id", id);
    if (error) return alert("Error deleting entry: " + error.message);
    setProgress(prev => prev.filter(p => p.id !== id));
  };

  if (!profile) return <p>Loading user info...</p>;
  if (loading) return <p>Loading data...</p>;

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", padding: "20px" }}>
      {session ? (
        <button onClick={handleLogout} className="mt-6 px-6 py-2 bg-red-600 rounded-lg hover:bg-red-700">
          Logout
        </button>
      ) : (
        <button onClick={handleLogin} className="mt-6 px-6 py-2 bg-green-600 rounded-lg hover:bg-green-700">
          Login
        </button>
      )}

      <h1 style={{ textAlign: "center", marginBottom: "20px" }}>📘 Teacher Dashboard</h1>

      {/* Add Progress Form */}
      <div style={{ border: "1px solid #ddd", borderRadius: "8px", padding: "20px", marginBottom: "30px", backgroundColor: "#f9f9f9" }}>
        <h2 style={{ marginBottom: "15px",color: "#333" }}>➕ Add New Progress</h2>
        <form onSubmit={addProgress} style={{ display: "flex", gap: "10px", flexWrap: "wrap",color: "#333" }}>
          <select value={selectedClassroom} onChange={(e) => setSelectedClassroom(e.target.value)} style={{ padding: "8px", flex: 1 }}>
            <option value="">Select Classroom</option>
            {classrooms.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)} style={{ padding: "8px", flex: 1 }}>
            <option value="">Select Student</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
          <select value={subject} onChange={(e) => setSubject(e.target.value)} style={{ padding: "8px", flex: 1 }}>
            <option value="">Select Subject</option>
            {subjects.map(subj => <option key={subj} value={subj}>{subj}</option>)}
          </select>
          <input type="number" placeholder="Score" value={score} onChange={e => setScore(e.target.value)} style={{ padding: "8px", flex: 1 }} />
          <button type="submit" style={{ backgroundColor: "#0070f3", color: "white", padding: "8px 16px", border: "none", borderRadius: "4px", cursor: "pointer" }}>Add</button>
        </form>
      </div>

      {/* Existing Progress */}
      <h2 style={{ marginBottom: "15px" }}>📊 Student Progress</h2>
      {students.map(student => {
        const studentProgress = progress.filter(p => p.student?.id === student.id);
        if (studentProgress.length === 0) return null;

        return (
          <div key={student.id} style={{ border: "1px solid #ccc", borderRadius: "6px", padding: "15px", marginBottom: "15px", backgroundColor: "white" }}>
            <h3 style={{ color: "#0070f3" }}>Name: {student.full_name}</h3>
            {studentProgress.map(p => (
              <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px", padding: "4px 0", borderBottom: "1px dotted #ddd",color: "#333" }}>
                <span><strong>Subject:</strong> {p.subject}</span>
                <span><strong>Marks:</strong> {p.score}</span>
                <span><strong>Date:</strong> {new Date(p.date).toLocaleDateString()}</span>
                <div style={{ display: "flex", gap: "6px" }}>
                  <button onClick={() => editProgress(p.id, p.score)} style={{ backgroundColor: "#ffa500", color: "white", border: "none", borderRadius: "4px", padding: "4px 8px", cursor: "pointer" }}>✏️ Edit</button>
                  <button onClick={() => deleteProgress(p.id)} style={{ backgroundColor: "#e63946", color: "white", border: "none", borderRadius: "4px", padding: "4px 8px", cursor: "pointer" }}>🗑️ Delete</button>
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
