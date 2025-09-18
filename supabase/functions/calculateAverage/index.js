import { createClient } from "@supabase/supabase-js";
import { MongoClient } from "mongodb";

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// MongoDB client
const mongoClient = new MongoClient(process.env.MONGODB_URI);

export default async function handler(req, res) {
  try {
    // Connect to MongoDB
    await mongoClient.connect();
    const db = mongoClient.db(process.env.MONGODB_DB);
    const collection = db.collection("class_averages");

    // Fetch progress data from Supabase
    const { data: progress, error } = await supabase
      .from("progress")
      .select("classroom_id, score");

    if (error) throw error;

    // Group by classroom
    const classScores = {};
    progress.forEach((p) => {
      if (!classScores[p.classroom_id]) {
        classScores[p.classroom_id] = { total: 0, count: 0 };
      }
      classScores[p.classroom_id].total += p.score;
      classScores[p.classroom_id].count += 1;
    });

    // Calculate averages
    const averages = Object.entries(classScores).map(
      ([classroom_id, { total, count }]) => ({
        classroom_id,
        average_score: total / count,
        updated_at: new Date(),
      })
    );

    // Save into MongoDB (upsert each classroom)
    for (const avg of averages) {
      await collection.updateOne(
        { classroom_id: avg.classroom_id },
        { $set: avg },
        { upsert: true }
      );
    }

    return res.json({ success: true, averages });
  } catch (err) {
    console.error("Error:", err);
    return res.status(500).json({ error: err.message });
  } finally {
    await mongoClient.close();
  }
}
