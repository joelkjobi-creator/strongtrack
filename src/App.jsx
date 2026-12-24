import React, { useState, useEffect, useRef, useMemo } from 'react';

// ============================================================================
// 1. INLINE SVG ICONS (Zero external dependencies)
// ============================================================================
const Ic = ({ d, className = 'w-5 h-5', fill = 'none', sw = 2 }) => (
  <svg viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" className={className}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);
const I = {
  User: (p) => <Ic {...p} d={['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z']} />,
  History: (p) => <Ic {...p} d={['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5', 'M12 7v5l4 2']} />,
  Plus: (p) => <Ic {...p} d={['M12 5v14', 'M5 12h14']} />,
  Dumbbell: (p) => <Ic {...p} d={['M6.5 6.5l11 11', 'M21 21l-1-1', 'M3 3l1 1', 'M18 22l4-4', 'M2 6l4-4', 'M3 10l7-7', 'M14 21l7-7']} />,
  Scale: (p) => <Ic {...p} d={['M16 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z', 'M2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z', 'M7 21h10', 'M12 3v18']} />,
  Play: (p) => <Ic {...p} fill="currentColor" d="M6 4l14 8-14 8V4z" />,
  Pause: (p) => <Ic {...p} d={['M6 4h4v16H6z', 'M14 4h4v16h-4z']} />,
  Check: (p) => <Ic {...p} sw={2.8} d="M20 6L9 17l-5-5" />,
  X: (p) => <Ic {...p} d={['M18 6L6 18', 'M6 6l12 12']} />,
  Clock: (p) => <Ic {...p} d={['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2']} />,
  Trash: (p) => <Ic {...p} d={['M3 6h18', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2']} />,
  Search: (p) => <Ic {...p} d={['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.35-4.35']} />,
  Cube: (p) => <Ic {...p} d={['M12 2l9 5v10l-9 5-9-5V7l9-5z', 'M12 22V12', 'M12 12l9-5', 'M12 12L3 7']} />,
  Sun: (p) => <Ic {...p} d={['M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M12 2v2', 'M12 20v2', 'M2 12h2', 'M20 12h2']} />,
  Moon: (p) => <Ic {...p} d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
  ChevDown: (p) => <Ic {...p} d="M6 9l6 6 6-6" />,
  Dots: (p) => <Ic {...p} d={['M12 12h.01', 'M19 12h.01', 'M5 12h.01']} sw={3} />,
  Trophy: (p) => <Ic {...p} d={['M6 9H4.5a2.5 2.5 0 0 1 0-5H6', 'M18 9h1.5a2.5 2.5 0 0 0 0-5H18', 'M4 22h16', 'M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22', 'M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22', 'M18 2H6v7a6 6 0 0 0 12 0V2Z']} />,
  Flame: (p) => <Ic {...p} d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />,
  ZoomIn: (p) => <Ic {...p} d={['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.35-4.35', 'M11 8v6', 'M8 11h6']} />,
  ZoomOut: (p) => <Ic {...p} d={['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.35-4.35', 'M8 11h6']} />,
  Reset: (p) => <Ic {...p} d={['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5']} />,
};

// ============================================================================
// 2. DATA, 15 BIOMECHANICAL 3D RIGS & 82 EXERCISES
// ============================================================================
const STORAGE_KEY = 'strongtrack_v1_launch';
const GROUPS = ['All', 'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Core', 'Full Body', 'Cardio'];

const RIGS = {
  benchPress: {
    equip: 'flat_bench_bar', primary: ['chest'], secondary: ['triceps', 'delts'],
    cues: ['Retract shoulder blades firmly into bench', 'Lower bar with control to mid-chest', 'Keep elbows ~45° tucked and drive feet into floor'],
    mistakes: ['Bouncing bar off chest', 'Flaring elbows to 90°', 'Lifting hips off bench'],
  },
  inclinePress: {
    equip: 'incline_bench_db', primary: ['chest', 'delts'], secondary: ['triceps'],
    cues: ['Set bench to 30–45° incline', 'Lower weights toward upper chest with control', 'Press smoothly without locking elbows harshly'],
    mistakes: ['Excessive lower-back arch', 'Dropping elbows too low behind torso'],
  },
  dumbbellFly: {
    equip: 'flat_bench_db', primary: ['chest'], secondary: ['delts'],
    cues: ['Maintain a soft, fixed bend in elbows', 'Open arms wide until deep pec stretch', 'Squeeze dumbbells together in a hugging arc'],
    mistakes: ['Straightening arms completely', 'Over-stretching shoulder joint'],
  },
  squat: {
    equip: 'barbell', primary: ['quads', 'glutes'], secondary: ['hamstrings', 'abs'],
    cues: ['Brace core 360° before descending', 'Sit hips back & down, tracking knees over toes', 'Drive through mid-foot to tall lockout'],
    mistakes: ['Knees caving inward', 'Heels lifting off floor', 'Rounding lower back at bottom'],
  },
  lunge: {
    equip: 'dumbbells', primary: ['quads', 'glutes'], secondary: ['hamstrings', 'abs'],
    cues: ['Keep front foot flat and planted', 'Drop back knee smoothly toward floor', 'Drive up through front heel with tall torso'],
    mistakes: ['Front knee collapsing inward', 'Leaning torso too far forward'],
  },
  deadlift: {
    equip: 'barbell', primary: ['hamstrings', 'glutes', 'back'], secondary: ['quads'],
    cues: ['Keep bar close to shins & thighs', 'Lock lats down with a neutral spine', 'Hinge hips back, then drive hips through at top'],
    mistakes: ['Rounding lower back', 'Jerking bar off floor', 'Hyperextending spine at lockout'],
  },
  hipThrust: {
    equip: 'flat_bench_bar', primary: ['glutes'], secondary: ['hamstrings', 'quads'],
    cues: ['Rest upper back firmly on bench edge', 'Keep shins vertical at top of lift', 'Tuck chin and squeeze glutes hard at lockout'],
    mistakes: ['Overarching lower back', 'Pushing through toes instead of heels'],
  },
  overheadPress: {
    equip: 'barbell', primary: ['delts'], secondary: ['triceps', 'abs'],
    cues: ['Brace abs & squeeze glutes tight', 'Press bar vertically past chin', 'Push head slightly through at lockout'],
    mistakes: ['Excessive lower back arch', 'Flaring elbows behind bar'],
  },
  lateralRaise: {
    equip: 'dumbbells', primary: ['delts'], secondary: ['back'],
    cues: ['Lead with elbows in slight forward plane', 'Raise arms to shoulder height', 'Lower slowly under constant tension'],
    mistakes: ['Swinging torso for momentum', 'Shrugging traps toward ears'],
  },
  pullUp: {
    equip: 'pullup_bar', primary: ['back'], secondary: ['biceps'],
    cues: ['Depress shoulder blades before bending elbows', 'Drive elbows down toward ribs', 'Lower to full overhead lat stretch'],
    mistakes: ['Swinging legs for momentum', 'Cutting bottom stretch short'],
  },
  row: {
    equip: 'barbell', primary: ['back'], secondary: ['biceps', 'delts'],
    cues: ['Hold flat, braced torso hinge', 'Pull elbows back toward hips', 'Squeeze shoulder blades together at top'],
    mistakes: ['Heaving with lower back', 'Shrugging shoulders up'],
  },
  curl: {
    equip: 'dumbbells', primary: ['biceps'], secondary: ['delts'],
    cues: ['Keep elbows pinned softly by ribs', 'Curl smoothly without torso swing', 'Control 2–3s lowering phase'],
    mistakes: ['Swinging hips for momentum', 'Partial range of motion'],
  },
  tricepExt: {
    equip: 'cable', primary: ['triceps'], secondary: ['abs'],
    cues: ['Lock upper arms stationary at sides', 'Extend forearms to crisp lockout', 'Control return without shrugging'],
    mistakes: ['Flaring elbows outward', 'Leaning body weight on handle'],
  },
  dip: {
    equip: 'dip_bars', primary: ['triceps', 'chest'], secondary: ['delts'],
    cues: ['Keep shoulders packed down away from ears', 'Lower until upper arms reach parallel', 'Press to strong lockout'],
    mistakes: ['Rolling shoulders forward at bottom', 'Swinging legs'],
  },
  plank: {
    equip: 'none', primary: ['abs'], secondary: ['glutes', 'delts'],
    cues: ['Straight line from head to heels', 'Tuck pelvis & squeeze glutes', 'Breathe steadily while bracing core'],
    mistakes: ['Hips sagging toward floor', 'Piking hips too high'],
  },
  calfRaise: {
    equip: 'kettlebell', primary: ['calves'], secondary: ['quads'],
    cues: ['Pause 1s at full bottom stretch', 'Drive up high onto balls of feet', 'Hold peak contraction briefly'],
    mistakes: ['Bouncing rapidly', 'Bending knees excessively'],
  },
};

const slug = (s) => 'ex-' + s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const RAW_EX = [
  ['Barbell Bench Press', 'Chest', 'Barbell', 'benchPress'],
  ['Incline Barbell Press', 'Chest', 'Barbell', 'inclinePress'],
  ['Decline Barbell Press', 'Chest', 'Barbell', 'benchPress'],
  ['Dumbbell Bench Press', 'Chest', 'Dumbbell', 'benchPress'],
  ['Incline Dumbbell Press', 'Chest', 'Dumbbell', 'inclinePress'],
  ['Dumbbell Chest Fly', 'Chest', 'Dumbbell', 'dumbbellFly'],
  ['Incline Dumbbell Fly', 'Chest', 'Dumbbell', 'dumbbellFly'],
  ['Cable Crossover', 'Chest', 'Cable', 'dumbbellFly'],
  ['Pec Deck Machine', 'Chest', 'Machine', 'dumbbellFly'],
  ['Chest Press Machine', 'Chest', 'Machine', 'benchPress'],
  ['Push-Up', 'Chest', 'Bodyweight', 'plank'],
  ['Deadlift (Barbell)', 'Back', 'Barbell', 'deadlift'],
  ['Sumo Deadlift', 'Back', 'Barbell', 'deadlift'],
  ['Pull-Up', 'Back', 'Bodyweight', 'pullUp'],
  ['Chin-Up', 'Back', 'Bodyweight', 'pullUp'],
  ['Lat Pulldown', 'Back', 'Cable', 'pullUp'],
  ['Close-Grip Pulldown', 'Back', 'Cable', 'pullUp'],
  ['Barbell Bent-Over Row', 'Back', 'Barbell', 'row'],
  ['Pendlay Row', 'Back', 'Barbell', 'row'],
  ['Dumbbell Single-Arm Row', 'Back', 'Dumbbell', 'row'],
  ['Seated Cable Row', 'Back', 'Cable', 'row'],
  ['Face Pull', 'Back', 'Cable', 'lateralRaise'],
  ['Overhead Press (Barbell)', 'Shoulders', 'Barbell', 'overheadPress'],
  ['Dumbbell Shoulder Press', 'Shoulders', 'Dumbbell', 'overheadPress'],
  ['Arnold Press', 'Shoulders', 'Dumbbell', 'overheadPress'],
  ['Machine Shoulder Press', 'Shoulders', 'Machine', 'overheadPress'],
  ['Dumbbell Lateral Raise', 'Shoulders', 'Dumbbell', 'lateralRaise'],
  ['Cable Lateral Raise', 'Shoulders', 'Cable', 'lateralRaise'],
  ['Dumbbell Front Raise', 'Shoulders', 'Dumbbell', 'lateralRaise'],
  ['Rear Delt Fly', 'Shoulders', 'Dumbbell', 'lateralRaise'],
  ['Barbell Upright Row', 'Shoulders', 'Barbell', 'row'],
  ['Barbell Curl', 'Biceps', 'Barbell', 'curl'],
  ['EZ-Bar Curl', 'Biceps', 'Barbell', 'curl'],
  ['Dumbbell Bicep Curl', 'Biceps', 'Dumbbell', 'curl'],
  ['Hammer Curl', 'Biceps', 'Dumbbell', 'curl'],
  ['Incline Dumbbell Curl', 'Biceps', 'Dumbbell', 'curl'],
  ['Preacher Curl', 'Biceps', 'Barbell', 'curl'],
  ['Concentration Curl', 'Biceps', 'Dumbbell', 'curl'],
  ['Cable Bicep Curl', 'Biceps', 'Cable', 'curl'],
  ['Triceps Rope Pushdown', 'Triceps', 'Cable', 'tricepExt'],
  ['Straight-Bar Pushdown', 'Triceps', 'Cable', 'tricepExt'],
  ['Overhead Cable Extension', 'Triceps', 'Cable', 'tricepExt'],
  ['Dumbbell Overhead Ext.', 'Triceps', 'Dumbbell', 'tricepExt'],
  ['Skull Crusher (EZ-Bar)', 'Triceps', 'Barbell', 'benchPress'],
  ['Close-Grip Bench Press', 'Triceps', 'Barbell', 'benchPress'],
  ['Triceps Dips', 'Triceps', 'Bodyweight', 'dip'],
  ['Bench Dips', 'Triceps', 'Bodyweight', 'dip'],
  ['Barbell Back Squat', 'Legs', 'Barbell', 'squat'],
  ['Front Squat', 'Legs', 'Barbell', 'squat'],
  ['Hack Squat', 'Legs', 'Machine', 'squat'],
  ['Goblet Squat', 'Legs', 'Dumbbell', 'squat'],
  ['Leg Press', 'Legs', 'Machine', 'squat'],
  ['Bulgarian Split Squat', 'Legs', 'Dumbbell', 'lunge'],
  ['Walking Lunges', 'Legs', 'Dumbbell', 'lunge'],
  ['Reverse Lunges', 'Legs', 'Dumbbell', 'lunge'],
  ['Romanian Deadlift', 'Legs', 'Barbell', 'deadlift'],
  ['Stiff-Leg Deadlift', 'Legs', 'Barbell', 'deadlift'],
  ['Leg Extension', 'Legs', 'Machine', 'squat'],
  ['Lying Leg Curl', 'Legs', 'Machine', 'deadlift'],
  ['Hip Thrust (Barbell)', 'Legs', 'Barbell', 'hipThrust'],
  ['Standing Calf Raise', 'Legs', 'Machine', 'calfRaise'],
  ['Seated Calf Raise', 'Legs', 'Machine', 'calfRaise'],
  ['Plank', 'Core', 'Bodyweight', 'plank'],
  ['Side Plank', 'Core', 'Bodyweight', 'plank'],
  ['Hanging Leg Raise', 'Core', 'Bodyweight', 'pullUp'],
  ['Cable Crunch', 'Core', 'Cable', 'plank'],
  ['Ab Wheel Rollout', 'Core', 'Bodyweight', 'plank'],
  ['Russian Twist', 'Core', 'Bodyweight', 'plank'],
  ['Bicycle Crunch', 'Core', 'Bodyweight', 'plank'],
  ['Dead Bug', 'Core', 'Bodyweight', 'plank'],
  ['Kettlebell Swing', 'Full Body', 'Kettlebell', 'deadlift'],
  ['Barbell Clean & Press', 'Full Body', 'Barbell', 'overheadPress'],
  ['Thrusters (Dumbbell)', 'Full Body', 'Dumbbell', 'squat'],
  ['Burpees', 'Full Body', 'Bodyweight', 'plank'],
  ['Farmer Walk', 'Full Body', 'Dumbbell', 'lunge'],
  ['Turkish Get-Up', 'Full Body', 'Kettlebell', 'overheadPress'],
  ['Treadmill Run', 'Cardio', 'Cardio', 'lunge'],
  ['Incline Walk', 'Cardio', 'Cardio', 'lunge'],
  ['Rowing Machine', 'Cardio', 'Cardio', 'row'],
  ['Stationary Bike', 'Cardio', 'Cardio', 'lunge'],
  ['Jump Rope', 'Cardio', 'Cardio', 'calfRaise'],
  ['Stair Climber', 'Cardio', 'Cardio', 'lunge'],
];
const INIT_EXERCISES = RAW_EX.map(([name, bodyPart, equipment, rig]) => ({ id: slug(name), name, bodyPart, equipment, rig }));

const daysAgoISO = (d) => { const dt = new Date(); dt.setDate(dt.getDate() - d); dt.setHours(18, 0, 0, 0); return dt.toISOString(); };
const daysAgoYMD = (d) => { const dt = new Date(); dt.setDate(dt.getDate() - d); return dt.toISOString().split('T')[0]; };
const uid = (p = 'id') => `${p}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
const mkS = (w, r, type = 'N') => ({ id: uid('s'), weight: w, reps: r, type, completed: true });

const INIT_TEMPLATES = [
  {
    id: 'tpl-upper', name: 'Upper Body 1', subtitle: 'Chest • Back • Arms',
    exercises: [
      { exerciseId: slug('Barbell Bench Press'), targetSets: 3 },
      { exerciseId: slug('Incline Dumbbell Press'), targetSets: 3 },
      { exerciseId: slug('Lat Pulldown'), targetSets: 3 },
      { exerciseId: slug('Seated Cable Row'), targetSets: 3 },
      { exerciseId: slug('Overhead Press (Barbell)'), targetSets: 3 },
      { exerciseId: slug('EZ-Bar Curl'), targetSets: 3 },
    ],
  },
  {
    id: 'tpl-lower', name: 'Lower Body 1', subtitle: 'Quads • Glutes • Calves',
    exercises: [
      { exerciseId: slug('Barbell Back Squat'), targetSets: 3 },
      { exerciseId: slug('Romanian Deadlift'), targetSets: 3 },
      { exerciseId: slug('Leg Press'), targetSets: 3 },
      { exerciseId: slug('Hip Thrust (Barbell)'), targetSets: 3 },
      { exerciseId: slug('Standing Calf Raise'), targetSets: 3 },
    ],
  },
  {
    id: 'tpl-push', name: 'Push Day', subtitle: 'Chest • Delts • Triceps',
    exercises: [
      { exerciseId: slug('Barbell Bench Press'), targetSets: 3 },
      { exerciseId: slug('Overhead Press (Barbell)'), targetSets: 3 },
      { exerciseId: slug('Dumbbell Lateral Raise'), targetSets: 3 },
      { exerciseId: slug('Triceps Rope Pushdown'), targetSets: 3 },
    ],
  },
  {
    id: 'tpl-pull', name: 'Pull Day', subtitle: 'Back • Rear Delts • Biceps',
    exercises: [
      { exerciseId: slug('Deadlift (Barbell)'), targetSets: 3 },
      { exerciseId: slug('Pull-Up'), targetSets: 3 },
      { exerciseId: slug('Barbell Bent-Over Row'), targetSets: 3 },
      { exerciseId: slug('Hammer Curl'), targetSets: 3 },
    ],
  },
];

const INIT_WORKOUTS = [
  {
    id: 'wk-1', name: 'Upper Body 1', templateId: 'tpl-upper', date: daysAgoISO(1), durationSeconds: 3360,
    exercises: [
      { exerciseId: slug('Barbell Bench Press'), sets: [mkS(60, 10, 'W'), mkS(82.5, 8), mkS(87.5, 6), mkS(87.5, 6)] },
      { exerciseId: slug('Incline Dumbbell Press'), sets: [mkS(30, 10), mkS(32, 8), mkS(32, 8)] },
      { exerciseId: slug('Lat Pulldown'), sets: [mkS(65, 10), mkS(70, 8), mkS(70, 8)] },
      { exerciseId: slug('Overhead Press (Barbell)'), sets: [mkS(47.5, 8), mkS(50, 6)] },
      { exerciseId: slug('EZ-Bar Curl'), sets: [mkS(32.5, 10), mkS(35, 8)] },
    ],
  },
  {
    id: 'wk-2', name: 'Lower Body 1', templateId: 'tpl-lower', date: daysAgoISO(3), durationSeconds: 3540,
    exercises: [
      { exerciseId: slug('Barbell Back Squat'), sets: [mkS(105, 6), mkS(110, 5), mkS(110, 5)] },
      { exerciseId: slug('Romanian Deadlift'), sets: [mkS(90, 10), mkS(95, 8), mkS(95, 8)] },
      { exerciseId: slug('Hip Thrust (Barbell)'), sets: [mkS(110, 10), mkS(120, 8)] },
      { exerciseId: slug('Standing Calf Raise'), sets: [mkS(80, 15), mkS(85, 15)] },
    ],
  },
  {
    id: 'wk-3', name: 'Pull Day', templateId: 'tpl-pull', date: daysAgoISO(6), durationSeconds: 3120,
    exercises: [
      { exerciseId: slug('Deadlift (Barbell)'), sets: [mkS(125, 5), mkS(135, 5), mkS(135, 4)] },
      { exerciseId: slug('Lat Pulldown'), sets: [mkS(65, 10), mkS(65, 10)] },
      { exerciseId: slug('Barbell Bent-Over Row'), sets: [mkS(70, 8), mkS(75, 8)] },
      { exerciseId: slug('Hammer Curl'), sets: [mkS(16, 10), mkS(18, 8)] },
    ],
  },
  {
    id: 'wk-4', name: 'Push Day', templateId: 'tpl-push', date: daysAgoISO(9), durationSeconds: 2980,
    exercises: [
      { exerciseId: slug('Barbell Bench Press'), sets: [mkS(80, 8), mkS(85, 6), mkS(85, 6)] },
      { exerciseId: slug('Overhead Press (Barbell)'), sets: [mkS(45, 8), mkS(47.5, 6)] },
      { exerciseId: slug('Dumbbell Lateral Raise'), sets: [mkS(12, 12), mkS(14, 10)] },
      { exerciseId: slug('Triceps Rope Pushdown'), sets: [mkS(27.5, 12), mkS(30, 10)] },
    ],
  },
  {
    id: 'wk-5', name: 'Lower Body 1', templateId: 'tpl-lower', date: daysAgoISO(13), durationSeconds: 3420,
    exercises: [
      { exerciseId: slug('Barbell Back Squat'), sets: [mkS(100, 6), mkS(105, 5), mkS(105, 5)] },
      { exerciseId: slug('Romanian Deadlift'), sets: [mkS(85, 10), mkS(90, 8)] },
      { exerciseId: slug('Leg Press'), sets: [mkS(170, 12), mkS(180, 10)] },
    ],
  },
  {
    id: 'wk-6', name: 'Upper Body 1', templateId: 'tpl-upper', date: daysAgoISO(17), durationSeconds: 3240,
    exercises: [
      { exerciseId: slug('Barbell Bench Press'), sets: [mkS(77.5, 8), mkS(82.5, 6), mkS(82.5, 6)] },
      { exerciseId: slug('Incline Dumbbell Press'), sets: [mkS(28, 10), mkS(30, 8)] },
      { exerciseId: slug('Lat Pulldown'), sets: [mkS(60, 10), mkS(65, 8)] },
    ],
  },
  {
    id: 'wk-7', name: 'Pull Day', templateId: 'tpl-pull', date: daysAgoISO(22), durationSeconds: 3000,
    exercises: [
      { exerciseId: slug('Deadlift (Barbell)'), sets: [mkS(120, 5), mkS(130, 5)] },
      { exerciseId: slug('Barbell Bent-Over Row'), sets: [mkS(65, 8), mkS(70, 8)] },
      { exerciseId: slug('Hammer Curl'), sets: [mkS(14, 10), mkS(16, 10)] },
    ],
  },
  {
    id: 'wk-8', name: 'Push Day', templateId: 'tpl-push', date: daysAgoISO(27), durationSeconds: 2880,
    exercises: [
      { exerciseId: slug('Barbell Bench Press'), sets: [mkS(75, 8), mkS(80, 6), mkS(80, 6)] },
      { exerciseId: slug('Overhead Press (Barbell)'), sets: [mkS(42.5, 8), mkS(45, 7)] },
      { exerciseId: slug('Triceps Rope Pushdown'), sets: [mkS(25, 12), mkS(27.5, 10)] },
    ],
  },
  {
    id: 'wk-9', name: 'Lower Body 1', templateId: 'tpl-lower', date: daysAgoISO(33), durationSeconds: 3300,
    exercises: [
      { exerciseId: slug('Barbell Back Squat'), sets: [mkS(95, 6), mkS(100, 5), mkS(100, 5)] },
      { exerciseId: slug('Romanian Deadlift'), sets: [mkS(80, 10), mkS(85, 8)] },
      { exerciseId: slug('Standing Calf Raise'), sets: [mkS(75, 15), mkS(80, 15)] },
    ],
  },
];

const INIT_BW = [
  { id: 'bw-1', date: daysAgoYMD(34), weight: 76.9 },
  { id: 'bw-2', date: daysAgoYMD(28), weight: 76.4 },
  { id: 'bw-3', date: daysAgoYMD(21), weight: 75.9 },
  { id: 'bw-4', date: daysAgoYMD(14), weight: 75.5 },
  { id: 'bw-5', date: daysAgoYMD(7), weight: 75.0 },
  { id: 'bw-6', date: daysAgoYMD(0), weight: 74.6 },
];

const INIT_SETTINGS = { theme: 'dark', unit: 'kg', weeklyGoal: 4, defaultRest: 90, sound: true };

// ============================================================================
// 3. UTILITIES & OBSIDIAN GYM LIQUID GLASS THEME
// =======================================================
