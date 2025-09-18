import { supabaseAdmin } from "../../lib/supabaseAdmin";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { user_id, new_role } = req.body;

  if (!["TEACHER", "HEAD_TEACHER"].includes(new_role)) {
    return res.status(400).json({ error: "Invalid role" });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .update({ role: new_role })
      .eq("id", user_id);

    if (error) throw error;

    res.status(200).json({ message: "Role updated successfully", data });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}
