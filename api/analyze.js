export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: 'GEMINI_API_KEY is not set in Vercel' }, { status: 500 });
  }

  try {
    const { workout, previousBest, unit = 'kg', recentWeeklyWorkouts = 0 } = await request.json();

    const prompt = `You are a concise, evidence-based strength and hypertrophy coach.
Analyze this finished workout against the previous session baseline and give direct, practical inputs.

Weight Unit: ${unit}
Workouts logged in last 7 days: ${recentWeeklyWorkouts}
Today's Workout: ${JSON.stringify(workout)}
Previous Session Baseline: ${JSON.stringify(previousBest)}

Format your response clearly with these 4 short sections:
1. Session Verdict (1-2 sentences on overall quality and progressive overload)
2. Next-Session Targets (specific weight or rep targets for the key lifts)
3. Fatigue & Pacing Check (call out steep rep drop-offs or workout density issues)
4. Recovery Tip (1 concrete action before the next session)`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 550 },
        }),
      }
    );

    const data = await res.json();
    if (!res.ok) {
      return Response.json({ error: data?.error?.message || 'Gemini API error' }, { status: res.status });
    }

    const analysis = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No analysis returned.';
    return Response.json({ analysis });
  } catch {
    return Response.json({ error: 'Failed to analyze workout' }, { status: 500 });
  }
}
