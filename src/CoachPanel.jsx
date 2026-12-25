import React, { useState, useEffect, useMemo } from 'react';

const est1RM = (w, r) => {
  const weight = Number(w) || 0;
  const reps = Number(r) || 0;
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
};

const exVolume = (sets = []) =>
  sets.reduce((sum, s) => sum + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0);

function renderSimpleMarkdown(text, textColor) {
  return String(text || '')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line, i) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/g);
      return (
        <div key={i} style={{ fontSize: 12.5, lineHeight: 1.55, color: textColor, marginBottom: 6 }}>
          {parts.map((part, pi) =>
            part.startsWith('**') && part.endsWith('**') ? (
              <strong key={pi}>{part.slice(2, -2)}</strong>
            ) : (
              <span key={pi}>{part}</span>
            )
          )}
        </div>
      );
    });
}

export default function CoachPanel({ workout, allWorkouts = [], exById = {}, unit = 'kg', T, autoRun = false }) {
  const [loading, setLoading] = useState(false);
  const [aiText, setAiText] = useState('');
  const [aiError, setAiError] = useState('');
  const [copied, setCopied] = useState(false);

  const report = useMemo(() => {
    if (!workout) return null;
    const priorWorkouts = [...allWorkouts]
      .filter((w) => w.id !== workout.id && w.date < workout.date)
      .sort((a, b) => b.date - a.date);

    const priorByEx = {};
    for (const w of priorWorkouts) {
      for (const ex of w.exercises || []) {
        if (!priorByEx[ex.exerciseId] && ex.sets?.length) {
          priorByEx[ex.exerciseId] = ex.sets;
        }
      }
    }

    const step = unit === 'kg' ? 2.5 : 5;
    let progressed = 0;
    let matched = 0;
    const liftNotes = [];
    const fatigueFlags = [];
    const payloadExercises = [];
    const previousBaseline = {};

    (workout.exercises || []).forEach((ex) => {
      const name = exById[ex.exerciseId]?.name || ex.exerciseId;
      const sets = ex.sets || [];
      const prevSets = priorByEx[ex.exerciseId] || [];
      const curVol = exVolume(sets);
      const prevVol = exVolume(prevSets);
      const cur1RM = Math.max(0, ...sets.map((s) => est1RM(s.weight, s.reps)));
      const prev1RM = Math.max(0, ...prevSets.map((s) => est1RM(s.weight, s.reps)));

      payloadExercises.push({
        name,
        note: ex.note || '',
        sets: sets.map((s) => ({ weight: s.weight, reps: s.reps, type: s.type || 'N' })),
      });

      if (prevSets.length > 0) {
        previousBaseline[name] = {
          bestE1RM: prev1RM,
          volume: Math.round(prevVol),
          sets: prevSets.map((s) => ({ weight: s.weight, reps: s.reps })),
        };
      }

      // Check fatigue / steep rep drop-off across working sets
      const working = sets.filter((s) => s.type !== 'W');
      if (working.length >= 2) {
        const firstR = Number(working[0].reps) || 0;
        const lastR = Number(working[working.length - 1].reps) || 0;
        const firstW = Number(working[0].weight) || 0;
        const lastW = Number(working[working.length - 1].weight) || 0;
        if (firstR >= 6 && lastW >= firstW && firstR - lastR >= 3) {
          fatigueFlags.push(`${name}: reps dropped ${firstR} → ${lastR} (consider +30–60s rest).`);
        }
      }

      // Next-session overload cue
      const topSet = sets.reduce(
        (best, s) => ((Number(s.weight) || 0) >= (Number(best?.weight) || 0) ? s : best),
        sets[0]
      );
      if (prevSets.length === 0) {
        liftNotes.push({ name, status: 'new', tip: `Baseline set (${topSet?.weight || 0}${unit}×${topSet?.reps || 0}). Beat reps next session.` });
      } else if (cur1RM > prev1RM || curVol > prevVol * 1.02) {
        progressed++;
        const nextW = Math.round(((Number(topSet?.weight) || 0) + step) * 10) / 10;
        liftNotes.push({ name, status: 'up', tip: `Progressed! Try ${nextW}${unit} on top set next session.` });
      } else if (curVol >= prevVol * 0.95) {
        matched++;
        liftNotes.push({ name, status: 'hold', tip: `Matched prior load. Aim for +1–2 reps before adding weight.` });
      } else {
        liftNotes.push({ name, status: 'down', tip: `Volume dipped vs last time. Hold ${topSet?.weight || 0}${unit} and check recovery.` });
      }
    });

    const totalSets = (workout.exercises || []).reduce((s, e) => s + (e.sets?.length || 0), 0);
    const mins = Math.max(1, Math.round((workout.durationSec || 60) / 60));
    const recentWeeklyWorkouts = allWorkouts.filter(
      (w) => w.date <= workout.date && w.date >= workout.date - 7 * 86400000
    ).length;

    return {
      progressed,
      matched,
      liftNotes,
      fatigueFlags,
      mins,
      density: (totalSets / mins).toFixed(2),
      recentWeeklyWorkouts,
      apiPayload: {
        unit,
        recentWeeklyWorkouts,
        workout: {
          name: workout.name,
          durationMin: mins,
          totalSets,
          exercises: payloadExercises,
        },
        previousBest: previousBaseline,
      },
    };
  }, [workout, allWorkouts, exById, unit]);

  const runAIAnalysis = async () => {
    if (!report || loading) return;
    setLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(report.apiPayload),
      });
      const rawText = await res.text();
      let data = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {};
      }
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('Backend api/analyze.js not found. Make sure api/analyze.js is in your repo root.');
        }
        throw new Error(data.error || `Server error (${res.status}). Check GEMINI_API_KEY in Vercel Settings.`);
      }
      setAiText(data.analysis || 'No analysis returned.');
    } catch (err) {
      setAiError(err.message || 'Could not reach AI Coach.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setAiText('');
    setAiError('');
    if (autoRun) {
      runAIAnalysis();
    }
  }, [workout?.id]);

  const copyForGemini = async () => {
    if (!report) return;
    const summary = `Analyze my workout (${workout.name}, ${report.mins} min, unit: ${unit}):\n${report.apiPayload.workout.exercises
      .map((e) => `- ${e.name}: ${e.sets.map((s) => `${s.weight}${unit}x${s.reps}`).join(', ')}`)
      .join('\n')}\nGive me progressive overload targets, fatigue notes, and recovery tips.`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy workout summary:', summary);
    }
  };

  if (!report) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'left', marginTop: 4 }}>
      {/* Instant Offline Sports-Science Breakdown */}
      <div style={{ background: T.glassWell, border: `1px solid ${T.border}`, borderRadius: 14, padding: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: T.emerald, letterSpacing: '0.06em' }}>INSTANT COACH CHECK</span>
          <span style={{ fontSize: 11, color: T.muted }}>{report.density} sets/min</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {report.liftNotes.slice(0, 5).map((item, i) => (
            <div key={i} style={{ fontSize: 12, lineHeight: 1.4 }}>
              <strong style={{ color: item.status === 'up' ? T.emerald : item.status === 'down' ? T.danger : T.text }}>
                {item.status === 'up' ? '▲ ' : item.status === 'down' ? '▼ ' : '• '}
                {item.name}:
              </strong>{' '}
              <span style={{ color: T.muted }}>{item.tip}</span>
            </div>
          ))}
        </div>

        {report.fatigueFlags.length > 0 && (
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${T.border}` }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#F59E0B', marginBottom: 4 }}>FATIGUE CHECK</div>
            {report.fatigueFlags.map((f, i) => (
              <div key={i} style={{ fontSize: 11.5, color: T.muted }}>{f}</div>
            ))}
          </div>
        )}
      </div>

      {/* Live AI Coach Action Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
        <button
          type="button"
          onClick={runAIAnalysis}
          disabled={loading}
          style={{
            background: 'linear-gradient(135deg, #FF6A2B 0%, #FF4500 100%)',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: 12,
            padding: '11px 14px',
            fontSize: 13,
            fontWeight: 800,
            cursor: loading ? 'wait' : 'pointer',
            opacity: loading ? 0.75 : 1,
          }}
        >
          {loading ? 'Analyzing Workout...' : aiText ? 'Re-Analyze with AI Coach' : 'Analyze with AI Coach'}
        </button>
        <button
          type="button"
          onClick={copyForGemini}
          style={{
            background: T.glassWell,
            color: T.text,
            border: `1px solid ${T.border}`,
            borderRadius: 12,
            padding: '11px 12px',
            fontSize: 12,
            fontWeight: 700,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>

      {/* Live Gemini Output or Helpful Error */}
      {aiError && (
        <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 12, padding: 10, fontSize: 12, color: '#FCA5A5', lineHeight: 1.45 }}>
          {aiError}
        </div>
      )}

      {aiText && (
        <div style={{ background: T.accentSoft, border: '1px solid rgba(255,92,26,0.38)', borderRadius: 14, padding: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: T.accent, letterSpacing: '0.06em', marginBottom: 8 }}>
            AI COACH ANALYSIS
          </div>
          {renderSimpleMarkdown(aiText, T.text)}
        </div>
      )}
    </div>
  );
}
