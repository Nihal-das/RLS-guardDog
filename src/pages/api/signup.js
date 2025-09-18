import { supabaseAdmin } from "../../lib/supabaseAdmin";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { email, password, full_name, school_id } = req.body;

  try {
    // 1. Create user in Supabase Auth
    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // skips email verification
    });

    if (authError) throw authError;

    // 2. Insert profile with role = STUDENT
    const { data, error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert([
        {
          id: authUser.user.id,
          role: "STUDENT",
          full_name,
          school_id,
        },
      ]);

    if (profileError) throw profileError;

    return res.status(200).json({ message: "Signup successful", data });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
}
