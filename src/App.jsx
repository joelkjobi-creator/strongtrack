import React, { useState, useEffect, useRef, useMemo } from 'react';
import CoachPanel from './CoachPanel.jsx';

const STORAGE_KEY = 'strongtrack_v7_prod';

// Compact 72-exercise database: [id, name, category, equipment, rig, primary, secondary, cues, mistakes]
const RAW_EXERCISES = [
  // CHEST
  ['bench_bar', 'Bench Press (Barbell)', 'Chest', 'Barbell', 'bench', ['Chest'], ['Front Delts', 'Triceps'], ['Retract shoulder blades into bench', 'Lower bar to mid-chest with 45° elbows', 'Drive feet into floor and press smoothly'], ['Flaring elbows to 90°', 'Bouncing bar off sternum']],
  ['inc_bench_bar', 'Incline Bench Press (Barbell)', 'Chest', 'Barbell', 'incline', ['Upper Chest'], ['Front Delts', 'Triceps'], ['Set bench to 30° incline', 'Touch bar to upper chest below collarbone', 'Lock out softly without losing shoulder retraction'], ['Bench angle too steep (45°+)', 'Lifting hips off bench']],
  ['bench_db', 'Bench Press (Dumbbell)', 'Chest', 'Dumbbell', 'bench_db', ['Chest'], ['Front Delts', 'Triceps'], ['Keep dumbbells aligned over mid-chest', 'Lower to deep stretch with slight wrist angle', 'Press in a gentle arc without clanging bells'], ['Dropping elbows too low with shrugged shoulders', 'Rushing the eccentric']],
  ['inc_db', 'Incline Bench Press (Dumbbell)', 'Chest', 'Dumbbell', 'incline_db', ['Upper Chest'], ['Front Delts', 'Triceps'], ['Keep chest proud on 30° bench', 'Control descent for 2–3 seconds', 'Squeeze upper pecs at top'], ['Over-arching lower back', 'Bouncing out of bottom']],
  ['chest_fly_db', 'Dumbbell Fly', 'Chest', 'Dumbbell', 'fly', ['Chest'], ['Front Delts'], ['Maintain a soft 15° bend in elbows', 'Open arms wide until chest stretches', 'Hug an imaginary tree to bring bells together'], ['Turning fly into a press', 'Over-stretching shoulder joint']],
  ['cable_fly', 'Cable Crossover', 'Chest', 'Cable', 'fly', ['Chest'], ['Front Delts'], ['Step forward into a stable split stance', 'Sweep hands together in front of lower chest', 'Pause 1 second at full contraction'], ['Swinging torso for momentum', 'Bending elbows excessively']],
  ['chest_dip', 'Chest Dip', 'Chest', 'Bodyweight', 'dip', ['Chest', 'Triceps'], ['Front Delts'], ['Lean torso forward ~25°', 'Lower until shoulders dip slightly below elbows', 'Press up while keeping chest angled forward'], ['Shrugging shoulders toward ears', 'Half-reps']],
  ['pushup', 'Push-Up', 'Chest', 'Bodyweight', 'bench_db', ['Chest'], ['Triceps', 'Core'], ['Keep rigid plank line from head to heels', 'Lower chest just above floor', 'Drive hands through ground'], ['Sagging hips', 'Flaring elbows wide']],
  ['pec_deck', 'Pec Deck Machine', 'Chest', 'Machine', 'fly', ['Chest'], ['Front Delts'], ['Adjust seat so handles align with mid-chest', 'Keep shoulder blades pinned back', 'Squeeze inner pecs at midline'], ['Rolling shoulders forward at finish', 'Using jerky momentum']],
  // BACK
  ['pullup', 'Pull-Up', 'Back', 'Bodyweight', 'pullup', ['Lats', 'Upper Back'], ['Biceps', 'Forearms'], ['Start from a controlled dead hang', 'Drive elbows down toward ribs', 'Pull chin clearly over bar'], ['Kipping with legs', 'Stopping halfway down']],
  ['chinup', 'Chin-Up', 'Back', 'Bodyweight', 'pullup', ['Lats', 'Biceps'], ['Upper Back'], ['Grip shoulder-width with palms facing you', 'Keep chest lifted toward bar', 'Lower smoothly to full extension'], ['Rounding shoulders at top', 'Swinging knees']],
  ['lat_pulldown', 'Lat Pulldown (Cable)', 'Back', 'Cable', 'pullup', ['Lats'], ['Biceps', 'Upper Back'], ['Lock thighs firmly under pad', 'Lean back slightly (~15°) and pull bar to upper chest', 'Control the bar back up to a full lat stretch'], ['Leaning back 45° to row the weight', 'Pulling behind neck']],
  ['bar_row', 'Bent Over Row (Barbell)', 'Back', 'Barbell', 'row', ['Upper Back', 'Lats'], ['Biceps', 'Lower Back'], ['Hinge hips to ~45° torso angle with flat back', 'Pull bar toward lower ribs/navel', 'Pause briefly and lower with control'], ['Standing too upright', 'Heaving weight with lower back']],
  ['db_row', 'Single-Arm Dumbbell Row', 'Back', 'Dumbbell', 'row', ['Lats', 'Upper Back'], ['Biceps'], ['Brace non-working hand on bench', 'Pull dumbbell back toward hip pocket', 'Avoid rotating torso excessively'], ['Pulling straight up to shoulder', 'Rounding upper spine']],
  ['cable_row', 'Seated Cable Row', 'Back', 'Cable', 'row', ['Upper Back', 'Lats'], ['Biceps'], ['Sit tall with slight knee bend', 'Pull handle to lower sternum, squeezing shoulder blades', 'Reach forward slightly on return without rounding lumbar'], ['Swinging torso backward and forward', 'Shrugging traps']],
  ['tbar_row', 'T-Bar Row', 'Back', 'Barbell', 'row', ['Upper Back', 'Lats'], ['Biceps', 'Lower Back'], ['Hinge firmly at hips with braced core', 'Drive elbows tight past torso', 'Hold top squeeze for 1 beat'], ['Using excessive body English', 'Rounding lower back']],
  ['face_pull', 'Face Pull (Cable)', 'Back', 'Cable', 'rear_delt', ['Rear Delts', 'Upper Back'], ['Rotator Cuff'], ['Pull rope toward forehead while pulling handles apart', 'Externally rotate wrists so knuckles point back', 'Hold peak contraction'], ['Using too much weight and leaning back', 'Pulling to chest instead of face']],
  ['straight_arm_pd', 'Straight-Arm Pulldown', 'Back', 'Cable', 'pullup', ['Lats'], ['Triceps', 'Core'], ['Hinge slightly with soft locked elbows', 'Sweep bar down in an arc to thighs', 'Control return until arms are overhead'], ['Bending elbows into a tricep pushdown', 'Arching lower back']],
  // SHOULDERS
  ['ohp_bar', 'Overhead Press (Barbell)', 'Shoulders', 'Barbell', 'ohp', ['Front Delts', 'Side Delts'], ['Triceps', 'Core'], ['Brace glutes and abs hard', 'Press bar vertically past face and push head through', 'Lock out directly over midfoot'], ['Excessive lower-back hyperextension', 'Pressing bar forward instead of straight up']],
  ['ohp_db', 'Shoulder Press (Dumbbell)', 'Shoulders', 'Dumbbell', 'ohp_db', ['Front Delts', 'Side Delts'], ['Triceps'], ['Keep elbows slightly forward (~30° scapular plane)', 'Press smoothly overhead without banging bells', 'Lower to ear level'], ['Flaring elbows straight out to sides', 'Arching off backrest']],
  ['arnold_press', 'Arnold Press (Dumbbell)', 'Shoulders', 'Dumbbell', 'ohp_db', ['Front Delts', 'Side Delts'], ['Triceps'], ['Start with palms facing you at chin height', 'Rotate palms outward smoothly as you press up', 'Reverse rotation on descent'], ['Rushing the rotation', 'Using momentum from legs']],
  ['lat_raise', 'Lateral Raise (Dumbbell)', 'Shoulders', 'Dumbbell', 'lat_raise', ['Side Delts'], ['Upper Traps'], ['Raise arms in slight forward plane (20–30°)', 'Lead with elbows to shoulder height', 'Lower slowly for 2–3 seconds'], ['Swinging torso', 'Shrugging traps above shoulders']],
  ['cable_lat_raise', 'Lateral Raise (Cable)', 'Shoulders', 'Cable', 'lat_raise', ['Side Delts'], ['Upper Traps'], ['Set pulley at wrist height', 'Sweep arm smoothly out to shoulder level', 'Keep constant tension at the bottom'], ['Jerking out of bottom', 'Leaning too far away']],
  ['rear_delt_fly', 'Rear Delt Fly (Dumbbell)', 'Shoulders', 'Dumbbell', 'rear_delt', ['Rear Delts'], ['Upper Back'], ['Hinge torso nearly parallel to floor', 'Sweep dumbbells wide with soft elbows', 'Focus on rear shoulder contraction'], ['Squeezing shoulder blades together too early', 'Bobbing torso']],
  ['upright_row', 'Upright Row (Barbell)', 'Shoulders', 'Barbell', 'row', ['Side Delts', 'Upper Traps'], ['Biceps'], ['Use a shoulder-width or wider grip', 'Lead with elbows up to chest height', 'Lower smoothly'], ['Narrow grip causing wrist/shoulder impingement', 'Pulling too high']],
  ['shrug_db', 'Dumbbell Shrug', 'Shoulders', 'Dumbbell', 'deadlift', ['Upper Traps'], ['Forearms'], ['Elevate shoulders straight up toward ears', 'Pause 1 second at top', 'Lower completely'], ['Rolling shoulders in circles', 'Bending elbows']],
  // BICEPS
  ['curl_bar', 'Bicep Curl (Barbell)', 'Biceps', 'Barbell', 'curl', ['Biceps'], ['Forearms'], ['Pin elbows near ribcage', 'Curl bar up without swinging hips', 'Control full 2-second lowering'], ['Swinging lower back', 'Cutting bottom range short']],
  ['curl_ez', 'EZ-Bar Curl', 'Biceps', 'Barbell', 'curl', ['Biceps'], ['Forearms'], ['Grip angled handles comfortably', 'Keep upper arms stationary', 'Squeeze hard at top'], ['Driving elbows forward too early', 'Dropping bar rapidly']],
  ['curl_db', 'Bicep Curl (Dumbbell)', 'Biceps', 'Dumbbell', 'curl', ['Biceps'], ['Forearms'], ['Supinate wrist (pinky up) as you curl', 'Keep elbows tucked at sides', 'Extend arms nearly straight at bottom'], ['Using shoulder momentum', 'Shrugging traps']],
  ['hammer_curl', 'Hammer Curl (Dumbbell)', 'Biceps', 'Dumbbell', 'curl', ['Biceps', 'Forearms'], ['Brachialis'], ['Maintain neutral palms-facing-in grip', 'Curl toward front shoulder', 'Control descent'], ['Swinging elbows backward', 'Rushing reps']],
  ['incline_curl', 'Incline Dumbbell Curl', 'Biceps', 'Dumbbell', 'curl', ['Biceps'], ['Forearms'], ['Set bench to 45° and let arms hang vertically behind torso', 'Keep elbows fixed back while curling', 'Feel deep long-head stretch at bottom'], ['Bringing elbows forward', 'Lifting head off bench']],
  ['preacher_curl', 'Preacher Curl', 'Biceps', 'Barbell', 'curl', ['Biceps'], ['Forearms'], ['Rest armpits snugly over pad top', 'Lower under control without snapping elbow', 'Curl smoothly to peak tension'], ['Lifting elbows off pad', 'Dropping weight fast at bottom']],
  ['cable_curl', 'Cable Bicep Curl', 'Biceps', 'Cable', 'curl', ['Biceps'], ['Forearms'], ['Stand tall a step back from low pulley', 'Keep elbows glued to ribs', 'Squeeze at top under constant tension'], ['Leaning backward', 'Letting stack slam']],
  // TRICEPS
  ['tri_pushdown', 'Tricep Pushdown (Cable)', 'Triceps', 'Cable', 'tricep', ['Triceps'], ['Forearms'], ['Lock elbows at sides with slight forward lean', 'Extend forearms fully down and lock out', 'Allow forearms to rise just past 90°'], ['Flaring elbows outward', 'Using bodyweight to push down']],
  ['rope_pushdown', 'Rope Tricep Pushdown', 'Triceps', 'Cable', 'tricep', ['Triceps'], ['Forearms'], ['Keep elbows pinned to ribs', 'Spread rope ends apart at full extension', 'Control the return'], ['Swinging upper arms', 'Cutting lockout short']],
  ['skullcrusher', 'Skullcrusher (EZ-Bar)', 'Triceps', 'Barbell', 'bench', ['Triceps'], ['Forearms'], ['Angle upper arms slightly back behind vertical', 'Lower bar smoothly toward forehead/crown', 'Extend back up keeping elbows steady'], ['Flaring elbows wide', 'Dropping elbows toward hips']],
  ['oh_tri_ext', 'Overhead Tricep Extension', 'Triceps', 'Dumbbell', 'tricep', ['Triceps'], ['Core'], ['Keep elbows tucked close to ears', 'Lower weight behind head for deep stretch', 'Extend smoothly to lockout'], ['Arching lower back', 'Flaring elbows out wide']],
  ['close_bench', 'Close-Grip Bench Press', 'Triceps', 'Barbell', 'bench', ['Triceps', 'Chest'], ['Front Delts'], ['Grip just inside shoulder width', 'Keep elbows tucked close to torso', 'Touch lower chest and drive up'], ['Gripping hands touching (strains wrists)', 'Flaring elbows']],
  ['bench_dip', 'Tricep Dip (Parallel Bars)', 'Triceps', 'Bodyweight', 'dip', ['Triceps'], ['Chest', 'Front Delts'], ['Keep torso upright', 'Lower to 90° elbow bend', 'Press cleanly to lockout'], ['Going too deep with rolled shoulders', 'Swinging legs']],
  // LEGS
  ['squat_bar', 'Squat (Barbell)', 'Legs', 'Barbell', 'squat', ['Quads', 'Glutes'], ['Hamstrings', 'Core'], ['Brace core 360° before descending', 'Break at hips and knees simultaneously, knees tracking toes', 'Hit parallel or below and drive evenly through midfoot'], ['Knees caving inward', 'Heels lifting off floor']],
  ['front_squat', 'Front Squat (Barbell)', 'Legs', 'Barbell', 'squat', ['Quads', 'Core'], ['Glutes', 'Upper Back'], ['Keep elbows driven high throughout', 'Stay upright as you descend deeply', 'Drive elbows up out of the hole'], ['Dropping elbows forward', 'Collapsing upper back']],
  ['leg_press', 'Leg Press (Machine)', 'Legs', 'Machine', 'squat', ['Quads', 'Glutes'], ['Hamstrings'], ['Place feet shoulder-width on sled', 'Lower deeply while keeping lower back flat on pad', 'Press through full foot without snapping knees'], ['Lower back curling off pad', 'Hyperextending knees at top']],
  ['bulgarian', 'Bulgarian Split Squat', 'Legs', 'Dumbbell', 'squat', ['Quads', 'Glutes'], ['Hamstrings', 'Core'], ['Place rear laces lightly on bench', 'Drop back knee straight down with slight forward torso lean', 'Drive through front midfoot'], ['Standing too narrow (tightrope balance)', 'Pushing off back foot']],
  ['lunge_db', 'Walking Lunge (Dumbbell)', 'Legs', 'Dumbbell', 'squat', ['Quads', 'Glutes'], ['Hamstrings', 'Core'], ['Take controlled strides with upright chest', 'Gently kiss back knee toward floor', 'Drive up through front heel/midfoot'], ['Front knee caving inward', 'Short choppy steps']],
  ['leg_ext', 'Leg Extension (Machine)', 'Legs', 'Machine', 'squat', ['Quads'], [], ['Align knee joint with machine pivot', 'Extend smoothly and hold 1 second at top', 'Lower under control'], ['Kicking weight up with momentum', 'Lifting hips off seat']],
  ['deadlift', 'Deadlift (Barbell)', 'Legs', 'Barbell', 'deadlift', ['Hamstrings', 'Glutes', 'Lower Back'], ['Upper Back', 'Quads', 'Forearms'], ['Bar over midfoot, shins near bar', 'Pull slack out of bar and pack lats tight', 'Push floor away and lock hips cleanly'], ['Rounding lower back off floor', 'Hyperextending back at lockout']],
  ['rdl_bar', 'Romanian Deadlift (Barbell)', 'Legs', 'Barbell', 'deadlift', ['Hamstrings', 'Glutes'], ['Lower Back'], ['Keep slight fixed bend in knees', 'Push hips straight back, shaving bar along thighs', 'Reverse once hips stop moving backward'], ['Squatting the weight down', 'Rounding lumbar spine']],
  ['rdl_db', 'Romanian Deadlift (Dumbbell)', 'Legs', 'Dumbbell', 'deadlift', ['Hamstrings', 'Glutes'], ['Lower Back'], ['Hold dumbbells close to thighs', 'Hinge hips backward with flat back', 'Drive hips forward to squeeze glutes'], ['Letting dumbbells drift forward', 'Looking straight up']],
  ['hip_thrust', 'Hip Thrust (Barbell)', 'Legs', 'Barbell', 'hip_thrust', ['Glutes'], ['Hamstrings', 'Core'], ['Rest lower shoulder blades on bench edge', 'Drive through heels until shins are vertical at top', 'Tuck chin and squeeze glutes hard'], ['Over-arching lower back', 'Feet too close or far']],
  ['leg_curl_lying', 'Lying Leg Curl (Machine)', 'Legs', 'Machine', 'deadlift', ['Hamstrings'], ['Calves'], ['Press hips firmly into pad throughout', 'Curl pad fully toward glutes', 'Lower slowly for 3 seconds'], ['Lifting hips off bench', 'Jerking first few inches']],
  ['leg_curl_seated', 'Seated Leg Curl (Machine)', 'Legs', 'Machine', 'deadlift', ['Hamstrings'], ['Calves'], ['Lock lap pad snugly over thighs', 'Drive heels smoothly under seat', 'Pause at peak squeeze'], ['Bouncing weight stack', 'Short range of motion']],
  ['calf_stand', 'Standing Calf Raise', 'Legs', 'Machine', 'calf', ['Calves'], [], ['Drop heels to a full deep stretch at bottom', 'Pause 1 second at bottom to kill bounce', 'Drive high onto big toes and hold'], ['Bouncing rapidly', 'Bending knees']],
  ['calf_seat', 'Seated Calf Raise', 'Legs', 'Machine', 'calf', ['Calves'], [], ['Pause in full stretch at bottom', 'Press smoothly to maximum height', 'Control every rep'], ['Rushing with Achilles bounce', 'Half reps']],
  ['goblet_squat', 'Goblet Squat (Dumbbell)', 'Legs', 'Dumbbell', 'squat', ['Quads', 'Glutes'], ['Core'], ['Hold dumbbell vertically against chest', 'Sit between hips keeping elbows inside knees', 'Drive tall through midfoot'], ['Heels rising', 'Collapsing chest forward']],
  ['hack_squat', 'Hack Squat (Machine)', 'Legs', 'Machine', 'squat', ['Quads'], ['Glutes'], ['Press back and head firmly into sled', 'Descend deeply with controlled tempo', 'Drive smoothly without locking knees hard'], ['Heels peeling off platform', 'Cutting depth high']],
  // CORE
  ['plank', 'Plank', 'Core', 'Bodyweight', 'plank', ['Core'], ['Glutes', 'Shoulders'], ['Squeeze glutes and tuck pelvis slightly', 'Pull elbows toward toes isometrically', 'Breathe steadily while holding rigid line'], ['Sagging hips', 'Piking hips high']],
  ['hanging_leg', 'Hanging Leg Raise', 'Core', 'Bodyweight', 'leg_raise', ['Core'], ['Hip Flexors', 'Forearms'], ['Start still without swinging', 'Curl pelvis up toward ribs at top', 'Lower slowly with control'], ['Swinging legs with momentum', 'Only lifting legs without curling pelvis']],
  ['cable_crunch', 'Cable Crunch', 'Core', 'Cable', 'row', ['Core'], [], ['Kneel facing stack with rope anchored by ears', 'Flex spine downward (ribs toward pelvis)', 'Keep hips stationary over knees'], ['Pulling with arms', 'Sitting hips back onto heels']],
  ['ab_wheel', 'Ab Wheel Rollout', 'Core', 'Bodyweight', 'plank', ['Core'], ['Lats', 'Shoulders'], ['Tuck pelvis into hollow body before rolling', 'Extend only as far as lower back stays neutral', 'Pull back using abs and lats'], ['Arching lower back', 'Bending elbows']],
  ['russian_twist', 'Russian Twist', 'Core', 'Bodyweight', 'leg_raise', ['Core'], ['Obliques'], ['Lean back slightly with braced spine', 'Rotate ribcage side to side deliberately', 'Control tempo'], ['Only swinging hands without rotating torso', 'Rounding lower back']],
  ['dead_bug', 'Dead Bug', 'Core', 'Bodyweight', 'hip_thrust', ['Core'], [], ['Press lower back flat into floor', 'Extend opposite arm and leg slowly', 'Exhale on extension'], ['Letting lower back arch off floor', 'Moving too quickly']],
  // FULL BODY & CARDIO
  ['kb_swing', 'Kettlebell Swing', 'Full Body', 'Kettlebell', 'deadlift', ['Glutes', 'Hamstrings'], ['Core', 'Upper Back'], ['Hinge hips sharply (not a squat)', 'Snap hips forward explosively to float bell to chest height', 'Wait until arms hit ribs before hinging again'], ['Squatting the swing', 'Lifting bell with shoulders']],
  ['clean_press', 'Clean & Press (Barbell)', 'Full Body', 'Barbell', 'ohp', ['Full Body', 'Shoulders'], ['Legs', 'Upper Back'], ['Drive explosively from hips to rack bar on front delts', 'Reset breath and brace core', 'Press cleanly overhead'], ['Curling the bar with arms', 'Hyperextending back']],
  ['thruster', 'Barbell Thruster', 'Full Body', 'Barbell', 'squat', ['Quads', 'Shoulders'], ['Glutes', 'Triceps', 'Core'], ['Drop into full front squat', 'Use upward leg drive to launch bar overhead', 'Smoothly cycle back into next squat'], ['Pausing between squat and press', 'Elbows dropping in front rack']],
  ['farmers_walk', 'Farmer’s Walk (Dumbbell)', 'Full Body', 'Dumbbell', 'deadlift', ['Forearms', 'Upper Traps'], ['Core', 'Legs'], ['Stand tall with packed shoulders', 'Take brisk, controlled steps without swaying', 'Keep core braced'], ['Slouching shoulders forward', 'Leaning side to side']],
  ['burpee', 'Burpee', 'Full Body', 'Bodyweight', 'plank', ['Full Body'], ['Core', 'Legs', 'Chest'], ['Drop smoothly to crisp plank/push-up', 'Snap feet wide and flat under hips', 'Explode upward cleanly'], ['Sloppy sagging plank', 'Landing stiff-legged']],
  ['treadmill', 'Treadmill Run / Incline Walk', 'Cardio', 'Machine', 'calf', ['Calves', 'Quads'], ['Glutes', 'Core'], ['Maintain tall posture without holding rails', 'Land softly under center of mass', 'Keep steady rhythmic breathing'], ['Holding handrails on incline', 'Overstriding']],
  ['rower', 'Rowing Ergometer', 'Cardio', 'Machine', 'row', ['Upper Back', 'Legs'], ['Core', 'Biceps'], ['Drive sequence: Legs → Hips → Arms', 'Return sequence: Arms → Hips → Legs', 'Keep chain path horizontal'], ['Pulling with arms before legs finish', 'Hunching back']],
  ['assault_bike', 'Air Bike / Stationary Bike', 'Cardio', 'Machine', 'squat', ['Quads', 'Calves'], ['Upper Body', 'Core'], ['Set seat height for slight knee bend at bottom', 'Maintain smooth circular cadence', 'Relax grip and shoulders'], ['Bouncing in saddle', 'Seat set too low']],
  ['jump_rope', 'Jump Rope', 'Cardio', 'Bodyweight', 'capushdown', 'Rope Tricep Pushdown', 'Triceps', 'Cable', 'tricep', ['Triceps'], ['Forearms'], ['Keep elbows pinned to ribs', 'Spread rope ends apart at full extension', 'Control the return'], ['Swinging upper arms', 'Cutting lockout short']],
  ['skullcrusher', 'Skullcrusher (EZ-Bar)', 'Triceps', 'Barbell', 'bench', ['Triceps'], ['Forearms'], ['Angle upper arms slightly back behind vertical', 'Lower bar smoothly toward forehead/crown', 'Extend back up keeping elbows steady'], ['Flaring elbows wide', 'Dropping elbows toward hips']],
  ['oh_tri_ext', 'Overhead Tricep Extension', 'Triceps', 'Dumbbell', 'tricep', ['Triceps'], ['Core'], ['Keep elbows tucked close to ears', 'Lower weight behind head for deep stretch', 'Extend smoothly to lockout'], ['Arching lower back', 'Flaring elbows out wide']],
  ['close_bench', 'Close-Grip Bench Press', 'Triceps', 'Barbell', 'bench', ['Triceps', 'Chest'], ['Front Delts'], ['Grip just inside shoulder width', 'Keep elbows tucked close to torso', 'Touch lower chest and drive up'], ['Gripping hands touching (strains wrists)', 'Flaring elbows']],
  ['bench_dip', 'Tricep Dip (Parallel Bars)', 'Triceps', 'Bodyweight', 'dip', ['Triceps'], ['Chest', 'Front Delts'], ['Keep torso upright', 'Lower to 90° elbow bend', 'Press cleanly to lockout'], ['Going too deep with rolled shoulders', 'Swinging legs']],
  // LEGS
  ['squat_bar', 'Squat (Barbell)', 'Legs', 'Barbell', 'squat', ['Quads', 'Glutes'], ['Hamstrings', 'Core'], ['Brace core 360° before descending', 'Break at hips and knees simultaneously, knees tracking toes', 'Hit parallel or below and drive evenly through midfoot'], ['Knees caving inward', 'Heels lifting off floor']],
  ['front_squat', 'Front Squat (Barbell)', 'Legs', 'Barbell', 'squat', ['Quads', 'Core'], ['Glutes', 'Upper Back'], ['Keep elbows driven high throughout', 'Stay upright as you descend deeply', 'Drive elbows up out of the hole'], ['Dropping elbows forward', 'Collapsing upper back']],
  ['leg_press', 'Leg Press (Machine)', 'Legs', 'Machine', 'squat', ['Quads', 'Glutes'], ['Hamstrings'], ['Place feet shoulder-width on sled', 'Lower deeply while keeping lower back flat on pad', 'Press through full foot without snapping knees'], ['Lower back curling off pad', 'Hyperextending knees at top']],
  ['bulgarian', 'Bulgarian Split Squat', 'Legs', 'Dumbbell', 'squat', ['Quads', 'Glutes'], ['Hamstrings', 'Core'], ['Place rear laces lightly on bench', 'Drop back knee straight down with slight forward torso lean', 'Drive through front midfoot'], ['Standing too narrow (tightrope balance)', 'Pushing off back foot']],
  ['lunge_db', 'Walking Lunge (Dumbbell)', 'Legs', 'Dumbbell', 'squat', ['Quads', 'Glutes'], ['Hamstrings', 'Core'], ['Take controlled strides with upright chest', 'Gently kiss back knee toward floor', 'Drive up through front heel/midfoot'], ['Front knee caving inward', 'Short choppy steps']],
  ['leg_ext', 'Leg Extension (Machine)', 'Legs', 'Machine', 'squat', ['Quads'], [], ['Align knee joint with machine pivot', 'Extend smoothly and hold 1 second at top', 'Lower under control'], ['Kicking weight up with momentum', 'Lifting hips off seat']],
  ['deadlift', 'Deadlift (Barbell)', 'Legs', 'Barbell', 'deadlift', ['Hamstrings', 'Glutes', 'Lower Back'], ['Upper Back', 'Quads', 'Forearms'], ['Bar over midfoot, shins near bar', 'Pull slack out of bar and pack lats tight', 'Push floor away and lock hips cleanly'], ['Rounding lower back off floor', 'Hyperextending back at lockout']],
  ['rdl_bar', 'Romanian Deadlift (Barbell)', 'Legs', 'Barbell', 'deadlift', ['Hamstrings', 'Glutes'], ['Lower Back'], ['Keep slight fixed bend in knees', 'Push hips straight back, shaving bar along thighs', 'Reverse once hips stop moving backward'], ['Squatting the weight down', 'Rounding lumbar spine']],
  ['rdl_db', 'Romanian Deadlift (Dumbbell)', 'Legs', 'Dumbbell', 'deadlift', ['Hamstrings', 'Glutes'], ['Lower Back'], ['Hold dumbbells close to thighs', 'Hinge hips backward with flat back', 'Drive hips forward to squeeze glutes'], ['Letting dumbbells drift forward', 'Looking straight up']],
  ['hip_thrust', 'Hip Thrust (Barbell)', 'Legs', 'Barbell', 'hip_thrust', ['Glutes'], ['Hamstrings', 'Core'], ['Rest lower shoulder blades on bench edge', 'Drive through heels until shins are vertical at top', 'Tuck chin and squeeze glutes hard'], ['Over-arching lower back', 'Feet too close or far']],
  ['leg_curl_lying', 'Lying Leg Curl (Machine)', 'Legs', 'Machine', 'deadlift', ['Hamstrings'], ['Calves'], ['Press hips firmly into pad throughout', 'Curl pad fully toward glutes', 'Lower slowly for 3 seconds'], ['Lifting hips off bench', 'Jerking first few inches']],
  ['leg_curl_seated', 'Seated Leg Curl (Machine)', 'Legs', 'Machine', 'deadlift', ['Hamstrings'], ['Calves'], ['Lock lap pad snugly over thighs', 'Drive heels smoothly under seat', 'Pause at peak squeeze'], ['Bouncing weight stack', 'Short range of motion']],
  ['calf_stand', 'Standing Calf Raise', 'Legs', 'Machine', 'calf', ['Calves'], [], ['Drop heels to a full deep stretch at bottom', 'Pause 1 second at bottom to kill bounce', 'Drive high onto big toes and hold'], ['Bouncing rapidly', 'Bending knees']],
  ['calf_seat', 'Seated Calf Raise', 'Legs', 'Machine', 'calf', ['Calves'], [], ['Pause in full stretch at bottom', 'Press smoothly to maximum height', 'Control every rep'], ['Rushing with Achilles bounce', 'Half reps']],
  ['goblet_squat', 'Goblet Squat (Dumbbell)', 'Legs', 'Dumbbell', 'squat', ['Quads', 'Glutes'], ['Core'], ['Hold dumbbell vertically against chest', 'Sit between hips keeping elbows inside knees', 'Drive tall through midfoot'], ['Heels rising', 'Collapsing chest forward']],
  ['hack_squat', 'Hack Squat (Machine)', 'Legs', 'Machine', 'squat', ['Quads'], ['Glutes'], ['Press back and head firmly into sled', 'Descend deeply with controlled tempo', 'Drive smoothly without locking knees hard'], ['Heels peeling off platform', 'Cutting depth high']],
  // CORE
  ['plank', 'Plank', 'Core', 'Bodyweight', 'plank', ['Core'], ['Glutes', 'Shoulders'], ['Squeeze glutes and tuck pelvis slightly', 'Pull elbows toward toes isometrically', 'Breathe steadily while holding rigid line'], ['Sagging hips', 'Piking hips high']],
  ['hanging_leg', 'Hanging Leg Raise', 'Core', 'Bodyweight', 'leg_raise', ['Core'], ['Hip Flexors', 'Forearms'], ['Start still without swinging', 'Curl pelvis up toward ribs at top', 'Lower slowly with control'], ['Swinging legs with momentum', 'Only lifting legs without curling pelvis']],
  ['cable_crunch', 'Cable Crunch', 'Core', 'Cable', 'row', ['Core'], [], ['Kneel facing stack with rope anchored by ears', 'Flex spine downward (ribs toward pelvis)', 'Keep hips stationary over knees'], ['Pulling with arms', 'Sitting hips back onto heels']],
  ['ab_wheel', 'Ab Wheel Rollout', 'Core', 'Bodyweight', 'plank', ['Core'], ['Lats', 'Shoulders'], ['Tuck pelvis into hollow body before rolling', 'Extend only as far as lower back stays neutral', 'Pull back using abs and lats'], ['Arching lower back', 'Bending elbows']],
  ['russian_twist', 'Russian Twist', 'Core', 'Bodyweight', 'leg_raise', ['Core'], ['Obliques'], ['Lean back slightly with braced spine', 'Rotate ribcage side to side deliberately', 'Control tempo'], ['Only swinging hands without rotating torso', 'Rounding lower back']],
  ['dead_bug', 'Dead Bug', 'Core', 'Bodyweight', 'hip_thrust', ['Core'], [], ['Press lower back flat into floor', 'Extend opposite arm and leg slowly', 'Exhale on extension'], ['Letting lower back arch off floor', 'Moving too quickly']],
  // FULL BODY & CARDIO
  ['kb_swing', 'Kettlebell Swing', 'Full Body', 'Kettlebell', 'deadlift', ['Glutes', 'Hamstrings'], ['Core', 'Upper Back'], ['Hinge hips sharply (not a squat)', 'Snap hips forward explosively to float bell to chest height', 'Wait until arms hit ribs before hinging again'], ['Squatting the swing', 'Lifting bell with shoulders']],
  ['clean_press', 'Clean & Press (Barbell)', 'Full Body', 'Barbell', 'ohp', ['Full Body', 'Shoulders'], ['Legs', 'Upper Back'], ['Drive explosively from hips to rack bar on front delts', 'Reset breath and brace core', 'Press cleanly overhead'], ['Curling the bar with arms', 'Hyperextending back']],
  ['thruster', 'Barbell Thruster', 'Full Body', 'Barbell', 'squat', ['Quads', 'Shoulders'], ['Glutes', 'Triceps', 'Core'], ['Drop into full front squat', 'Use upward leg drive to launch bar overhead', 'Smoothly cycle back into next squat'], ['Pausing between squat and press', 'Elbows dropping in front rack']],
  ['farmers_walk', 'Farmer’s Walk (Dumbbell)', 'Full Body', 'Dumbbell', 'deadlift', ['Forearms', 'Upper Traps'], ['Core', 'Legs'], ['Stand tall with packed shoulders', 'Take brisk, controlled steps without swaying', 'Keep core braced'], ['Slouching shoulders forward', 'Leaning side to side']],
  ['burpee', 'Burpee', 'Full Body', 'Bodyweight', 'plank', ['Full Body'], ['Core', 'Legs', 'Chest'], ['Drop smoothly to crisp plank/push-up', 'Snap feet wide and flat under hips', 'Explode upward cleanly'], ['Sloppy sagging plank', 'Landing stiff-legged']],
  ['treadmill', 'Treadmill Run / Incline Walk', 'Cardio', 'Machine', 'calf', ['Calves', 'Quads'], ['Glutes', 'Core'], ['Maintain tall posture without holding rails', 'Land softly under center of mass', 'Keep steady rhythmic breathing'], ['Holding handrails on incline', 'Overstriding']],
  ['rower', 'Rowing Ergometer', 'Cardio', 'Machine', 'row', ['Upper Back', 'Legs'], ['Core', 'Biceps'], ['Drive sequence: Legs → Hips → Arms', 'Return sequence: Arms → Hips → Legs', 'Keep chain path horizontal'], ['Pulling with arms before legs finish', 'Hunching back']],
  ['assault_bike', 'Air Bike / Stationary Bike', 'Cardio', 'Machine', 'squat', ['Quads', 'Calves'], ['Upper Body', 'Core'], ['Set seat height for slight knee bend at bottom', 'Maintain smooth circular cadence', 'Relax grip and shoulders'], ['Bouncing in saddle', 'Seat set too low']],
  ['jump_rope', 'Jump Rope', 'Cardio', 'Bodyweight', 'calf', ['Calves'], ['Forearms', 'Core'], ['Jump 1–2 inches off ground on balls of feet', 'Spin rope from wrists, elbows tucked', 'Keep rhythm light and quiet'], ['Jumping too high', 'Swinging entire arms']],
];

const BUILTIN_EXERCISES = RAW_EXERCISES.map(([id, name, category, equipment, rig, primary, secondary, cues, mistakes]) => ({
  id, name, category, equipment, rig, primary, secondary, cues, mistakes,
}));

const CATEGORIES = ['All', 'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Core', 'Full Body', 'Cardio'];

const DEFAULT_TEMPLATES = [
  {
    id: 'tpl_upper1',
    name: 'Upper Body 1',
    note: 'Strength & Hypertrophy',
    exercises: [
      { exerciseId: 'bench_bar', defaultSets: 4 },
      { exerciseId: 'bar_row', defaultSets: 4 },
      { exerciseId: 'ohp_db', defaultSets: 3 },
      { exerciseId: 'lat_pulldown', defaultSets: 3 },
      { exerciseId: 'lat_raise', defaultSets: 3 },
      { exerciseId: 'curl_db', defaultSets: 3 },
      { exerciseId: 'rope_pushdown', defaultSets: 3 },
    ],
  },
  {
    id: 'tpl_lower1',
    name: 'Lower Body 1',
    note: 'Quads, Posterior & Calves',
    exercises: [
      { exerciseId: 'squat_bar', defaultSets: 4 },
      { exerciseId: 'rdl_bar', defaultSets: 3 },
      { exerciseId: 'leg_press', defaultSets: 3 },
      { exerciseId: 'leg_curl_lying', defaultSets: 3 },
      { exerciseId: 'calf_stand', defaultSets: 4 },
      { exerciseId: 'hanging_leg', defaultSets: 3 },
    ],
  },
  {
    id: 'tpl_push',
    name: 'Push Day',
    note: 'Chest, Delts & Triceps',
    exercises: [
      { exerciseId: 'inc_db', defaultSets: 4 },
      { exerciseId: 'bench_bar', defaultSets: 3 },
      { exerciseId: 'ohp_bar', defaultSets: 3 },
      { exerciseId: 'cable_fly', defaultSets: 3 },
      { exerciseId: 'lat_raise', defaultSets: 4 },
      { exerciseId: 'tri_pushdown', defaultSets: 3 },
    ],
  },
  {
    id: 'tpl_pull',
    name: 'Pull Day',
    note: 'Back, Rear Delts & Biceps',
    exercises: [
      { exerciseId: 'deadlift', defaultSets: 3 },
      { exerciseId: 'pullup', defaultSets: 3 },
      { exerciseId: 'cable_row', defaultSets: 4 },
      { exerciseId: 'face_pull', defaultSets: 3 },
      { exerciseId: 'curl_ez', defaultSets: 3 },
      { exerciseId: 'hammer_curl', defaultSets: 3 },
    ],
  },
];

function createSeedState() {
  const now = Date.now();
  const day = 86400000;
  const mkSets = (arr) => arr.map(([w, r, type = 'N'], idx) => ({ id: `s_${idx}_${Math.random().toString(36).slice(2, 6)}`, weight: w, reps: r, type, done: true }));

  const workouts = [
    {
      id: 'w_1', name: 'Upper Body 1', templateId: 'tpl_upper1', date: now - 31 * day, durationSec: 3420,
      exercises: [
        { exerciseId: 'bench_bar', note: '', sets: mkSets([[60, 8, 'W'], [75, 8], [75, 8], [75, 7]]) },
        { exerciseId: 'bar_row', note: '', sets: mkSets([[60, 10], [65, 9], [65, 8]]) },
        { exerciseId: 'ohp_db', note: '', sets: mkSets([[20, 10], [20, 10], [20, 9]]) },
        { exerciseId: 'lat_pulldown', note: '', sets: mkSets([[55, 10], [55, 10], [55, 9]]) },
        { exerciseId: 'curl_db', note: '', sets: mkSets([[12.5, 12], [12.5, 11], [12.5, 10]]) },
      ],
    },
    {
      id: 'w_2', name: 'Lower Body 1', templateId: 'tpl_lower1', date: now - 28 * day, durationSec: 3600,
      exercises: [
        { exerciseId: 'squat_bar', note: '', sets: mkSets([[60, 8, 'W'], [90, 6], [90, 6], [90, 6]]) },
        { exerciseId: 'rdl_bar', note: '', sets: mkSets([[80, 8], [80, 8], [80, 8]]) },
        { exerciseId: 'leg_press', note: '', sets: mkSets([[140, 12], [150, 10], [150, 10]]) },
        { exerciseId: 'calf_stand', note: '', sets: mkSets([[60, 15], [60, 15], [60, 14]]) },
      ],
    },
    {
      id: 'w_3', name: 'Push Day', templateId: 'tpl_push', date: now - 24 * day, durationSec: 3180,
      exercises: [
        { exerciseId: 'inc_db', note: '', sets: mkSets([[25, 10], [27.5, 8], [27.5, 8]]) },
        { exerciseId: 'ohp_bar', note: '', sets: mkSets([[45, 8], [45, 8], [45, 7]]) },
        { exerciseId: 'cable_fly', note: '', sets: mkSets([[15, 12], [15, 12], [15, 12]]) },
        { exerciseId: 'lat_raise', note: '', sets: mkSets([[10, 15], [10, 14], [10, 13]]) },
        { exerciseId: 'tri_pushdown', note: '', sets: mkSets([[25, 12], [27.5, 10], [27.5, 10]]) },
      ],
    },
    {
      id: 'w_4', name: 'Pull Day', templateId: 'tpl_pull', date: now - 20 * day, durationSec: 3300,
      exercises: [
        { exerciseId: 'deadlift', note: '', sets: mkSets([[100, 5, 'W'], [120, 5], [120, 5]]) },
        { exerciseId: 'pullup', note: '', sets: mkSets([[0, 8], [0, 8], [0, 7]]) },
        { exerciseId: 'cable_row', note: '', sets: mkSets([[60, 10], [60, 10], [65, 9]]) },
        { exerciseId: 'face_pull', note: '', sets: mkSets([[20, 15], [20, 15], [20, 15]]) },
        { exerciseId: 'curl_ez', note: '', sets: mkSets([[27.5, 10], [27.5, 10], [27.5, 9]]) },
      ],
    },
    {
      id: 'w_5', name: 'Upper Body 1', templateId: 'tpl_upper1', date: now - 16 * day, durationSec: 3540,
      exercises: [
        { exerciseId: 'bench_bar', note: 'Felt strong', sets: mkSets([[60, 8, 'W'], [77.5, 8], [77.5, 8], [77.5, 8]]) },
        { exerciseId: 'bar_row', note: '', sets: mkSets([[65, 10], [67.5, 9], [67.5, 9]]) },
        { exerciseId: 'ohp_db', note: '', sets: mkSets([[22.5, 9], [22.5, 9], [22.5, 8]]) },
        { exerciseId: 'lat_pulldown', note: '', sets: mkSets([[57.5, 10], [57.5, 10], [57.5, 9]]) },
        { exerciseId: 'lat_raise', note: '', sets: mkSets([[10, 15], [10, 15], [10, 14]]) },
        { exerciseId: 'curl_db', note: '', sets: mkSets([[15, 10], [15, 10], [15, 9]]) },
      ],
    },
    {
      id: 'w_6', name: 'Lower Body 1', templateId: 'tpl_lower1', date: now - 12 * day, durationSec: 3720,
      exercises: [
        { exerciseId: 'squat_bar', note: '', sets: mkSets([[60, 8, 'W'], [95, 6], [95, 6], [95, 6]]) },
        { exerciseId: 'rdl_bar', note: '', sets: mkSets([[85, 8], [85, 8], [85, 8]]) },
        { exerciseId: 'leg_press', note: '', sets: mkSets([[160, 10], [160, 10], [160, 10]]) },
        { exerciseId: 'leg_curl_lying', note: '', sets: mkSets([[45, 12], [45, 11], [45, 10]]) },
        { exerciseId: 'calf_stand', note: '', sets: mkSets([[65, 15], [65, 15], [65, 15]]) },
      ],
    },
    {
      id: 'w_7', name: 'Push Day', templateId: 'tpl_push', date: now - 8 * day, durationSec: 3240,
      exercises: [
        { exerciseId: 'inc_db', note: '', sets: mkSets([[27.5, 10], [30, 8], [30, 8]]) },
        { exerciseId: 'bench_bar', note: '', sets: mkSets([[75, 8], [75, 8], [75, 7]]) },
        { exerciseId: 'ohp_bar', note: '', sets: mkSets([[47.5, 8], [47.5, 7], [47.5, 7]]) },
        { exerciseId: 'lat_raise', note: '', sets: mkSets([[12.5, 12], [12.5, 12], [12.5, 11]]) },
        { exerciseId: 'tri_pushdown', note: '', sets: mkSets([[27.5, 12], [30, 10], [30, 10]]) },
      ],
    },
    {
      id: 'w_8', name: 'Pull Day', templateId: 'tpl_pull', date: now - 4 * day, durationSec: 3480,
      exercises: [
        { exerciseId: 'deadlift', note: 'Smooth lockout', sets: mkSets([[100, 5, 'W'], [125, 5], [125, 5]]) },
        { exerciseId: 'pullup', note: '', sets: mkSets([[5, 8], [5, 8], [5, 7]]) },
        { exerciseId: 'cable_row', note: '', sets: mkSets([[65, 10], [67.5, 10], [67.5, 9]]) },
        { exerciseId: 'face_pull', note: '', sets: mkSets([[22.5, 15], [22.5, 15], [22.5, 15]]) },
        { exerciseId: 'hammer_curl', note: '', sets: mkSets([[15, 12], [15, 11], [15, 10]]) },
      ],
    },
    {
      id: 'w_9', name: 'Upper Body 1', templateId: 'tpl_upper1', date: now - 2 * day, durationSec: 3660,
      exercises: [
        { exerciseId: 'bench_bar', note: 'Ready for 82.5 next', sets: mkSets([[60, 8, 'W'], [80, 8], [80, 8], [80, 7]]) },
        { exerciseId: 'bar_row', note: '', sets: mkSets([[70, 10], [70, 9], [70, 9]]) },
        { exerciseId: 'ohp_db', note: '', sets: mkSets([[22.5, 10], [22.5, 10], [22.5, 9]]) },
        { exerciseId: 'lat_pulldown', note: '', sets: mkSets([[60, 10], [60, 10], [60, 9]]) },
        { exerciseId: 'lat_raise', note: '', sets: mkSets([[12.5, 13], [12.5, 12], [12.5, 12]]) },
        { exerciseId: 'curl_db', note: '', sets: mkSets([[15, 12], [15, 11], [15, 10]]) },
        { exerciseId: 'rope_pushdown', note: '', sets: mkSets([[27.5, 12], [27.5, 12], [27.5, 11]]) },
      ],
    },
  ];

  const bodyWeights = [
    { id: 'bw_1', date: now - 30 * day, weight: 76.4 },
    { id: 'bw_2', date: now - 25 * day, weight: 76.1 },
    { id: 'bw_3', date: now - 20 * day, weight: 75.8 },
    { id: 'bw_4', date: now - 15 * day, weight: 75.9 },
    { id: 'bw_5', date: now - 10 * day, weight: 75.4 },
    { id: 'bw_6', date: now - 6 * day, weight: 75.2 },
    { id: 'bw_7', date: now - 2 * day, weight: 74.9 },
  ];

  return {
    theme: 'dark',
    unit: 'kg',
    defaultRest: 90,
    weeklyGoal: 4,
    userName: 'Athlete',
    customExercises: [],
    templates: DEFAULT_TEMPLATES,
    workouts,
    bodyWeights,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.templates) || !Array.isArray(parsed.workouts)) {
      return createSeedState();
    }
    return {
      ...createSeedState(),
      ...parsed,
      customExercises: Array.isArray(parsed.customExercises) ? parsed.customExercises : [],
      bodyWeights: Array.isArray(parsed.bodyWeights) ? parsed.bodyWeights : [],
    };
  } catch {
    return createSeedState();
  }
}

// ---------- Utility helpers ----------
const fmtDuration = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

const fmtDateShort = (ts) => new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const fmtDateFull = (ts) => new Date(ts).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

const calcWorkoutVolume = (w) =>
  (w.exercises || []).reduce(
    (sum, ex) =>
      sum +
      (ex.sets || []).reduce((s2, st) => (st.done === false ? s2 : s2 + (Number(st.weight) || 0) * (Number(st.reps) || 0)), 0),
    0
  );

const calcWorkoutSets = (w) =>
  (w.exercises || []).reduce((sum, ex) => sum + (ex.sets || []).filter((st) => st.done !== false).length, 0);

const est1RM = (w, r) => {
  const weight = Number(w) || 0;
  const reps = Number(r) || 0;
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
};

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.36);
    });
  } catch {
    // ignore audio restrictions
  }
}

// ---------- Crisp Inline SVG Icons ----------
function Icon({ name, size = 20, color = 'currentColor', strokeWidth = 2 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', style: { flexShrink: 0, display: 'block' } };
  switch (name) {
    case 'user': return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" /></svg>;
    case 'clock': return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case 'plus': return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case 'dumbbell': return <svg {...common}><path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11" /></svg>;
    case 'ruler': return <svg {...common}><path d="M3 17l14-14 4 4L7 21H3v-4z" /><path d="M10 10l2 2M13 7l2 2M7 13l2 2" /></svg>;
    case 'check': return <svg {...common}><path d="M5 13l4 4L19 7" /></svg>;
    case 'x': return <svg {...common}><path d="M18 6L6 18M6 6l12 12" /></svg>;
    case 'search': return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;
    case 'play': return <svg {...common} fill={color}><polygon points="7 5 19 12 7 19 7 5" /></svg>;
    case 'pause': return <svg {...common} fill={color}><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>;
    case 'more': return <svg {...common} fill={color} stroke="none"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>;
    case 'cube': return <svg {...common}><path d="M12 2l8.5 5v10L12 22l-8.5-5V7L12 2z" /><path d="M12 22V12M20.5 7L12 12 3.5 7" /></svg>;
    case 'trophy': return <svg {...common}><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a2 2 0 0 0 0 4h3M17 6h3a2 2 0 0 1 0 4h-3" /></svg>;
    case 'trash': return <svg {...common}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>;
    case 'chevronRight': return <svg {...common}><path d="M9 6l6 6-6 6" /></svg>;
    case 'refresh': return <svg {...common}><path d="M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16M3 21v-5h5" /></svg>;
    case 'flame': return <svg {...common}><path d="M12 2c2 3 6 5.5 6 10a6 6 0 1 1-12 0c0-2.5 1.5-4.5 3-6 .3 1.7 1.3 2.5 2 2.5 0-2.5.3-4.5 1-6.5z" /></svg>;
    case 'timer': return <svg {...common}><path d="M10 2h4M12 14l3-3" /><circle cx="12" cy="14" r="7" /></svg>;
    default: return null;
  }
}

// ---------- Zero-Dependency Custom SVG Charts ----------
function SimpleBarChart({ data, accent, textColor, mutedColor, unit = '' }) {
  if (!data || data.length === 0) {
    return <div style={{ padding: 24, textAlign: 'center', color: mutedColor, fontSize: 13 }}>Not enough data yet</div>;
  }
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const W = 320;
  const H = 156;
  const padL = 8;
  const padR = 8;
  const padT = 22;
  const padB = 26;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const gap = Math.min(10, chartW / Math.max(data.length * 4, 1));
  const barW = Math.max(8, (chartW - gap * (data.length - 1)) / data.length);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <defs>
        <linearGradient id="stBarGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="1" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((t) => (
        <line key={t} x1={padL} x2={W - padR} y1={padT + chartH * (1 - t)} y2={padT + chartH * (1 - t)} stroke={mutedColor} strokeOpacity="0.16" strokeDasharray="3 3" />
      ))}
      {data.map((d, i) => {
        const h = Math.max(3, (d.value / maxVal) * chartH);
        const x = padL + i * (barW + gap);
        const y = padT + chartH - h;
        return (
          <g key={i}>
            <rect x={x} y={y} width={barW} height={h} rx={Math.min(6, barW / 2)} fill="url(#stBarGrad)" />
            <text x={x + barW / 2} y={y - 5} textAnchor="middle" fill={textColor} fontSize="8.5" fontWeight="700">
              {d.value >= 1000 ? `${(d.value / 1000).toFixed(1)}k` : `${Math.round(d.value)}${unit}`}
            </text>
            <text x={x + barW / 2} y={H - 8} textAnchor="middle" fill={mutedColor} fontSize="8.5">
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function SimpleLineChart({ data, accent, textColor, mutedColor, unit = '' }) {
  if (!data || data.length === 0) {
    return <div style={{ padding: 24, textAlign: 'center', color: mutedColor, fontSize: 13 }}>No entries yet</div>;
  }
  const vals = data.map((d) => d.value);
  const rawMin = Math.min(...vals);
  const rawMax = Math.max(...vals);
  const span = rawMax - rawMin || Math.max(rawMax * 0.1, 2);
  const minV = rawMin - span * 0.2;
  const maxV = rawMax + span * 0.2;
  const W = 320;
  const H = 152;
  const padL = 14;
  const padR = 14;
  const padT = 22;
  const padB = 26;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const pts = data.map((d, i) => {
    const x = data.length === 1 ? W / 2 : padL + (i / (data.length - 1)) * chartW;
    const y = padT + chartH - ((d.value - minV) / (maxV - minV)) * chartH;
    return { x, y, ...d };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    pts.length > 1
      ? `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(padT + chartH).toFixed(1)} L${pts[0].x.toFixed(1)},${(padT + chartH).toFixed(1)} Z`
      : '';

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <defs>
        <linearGradient id="stAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.01" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((t) => (
        <line key={t} x1={padL} x2={W - padR} y1={padT + chartH * (1 - t)} y2={padT + chartH * (1 - t)} stroke={mutedColor} strokeOpacity="0.16" strokeDasharray="3 3" />
      ))}
      {areaPath && <path d={areaPath} fill="url(#stAreaGrad)" />}
      {pts.length > 1 && <path d={linePath} fill="none" stroke={accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
      {pts.map((p, i) => {
        const showLabel = pts.length <= 6 || i === 0 || i === pts.length - 1 || i === Math.floor(pts.length / 2);
        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="4.2" fill={accent} stroke="#090B0F" strokeWidth="1.5" />
            {showLabel && (
              <text x={p.x} y={p.y - 8} textAnchor="middle" fill={textColor} fontSize="8.5" fontWeight="700">
                {p.value}{unit}
              </text>
            )}
            {showLabel && (
              <text x={p.x} y={H - 8} textAnchor="middle" fill={mutedColor} fontSize="8.5">
                {p.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ---------- Real-Time 3D Exercise Form Animation Engine (Fixed Right-Handed Orbit) ----------
const MUSCLE_MAP = {
  Chest: ['chest'],
  'Upper Chest': ['chest'],
  'Front Delts': ['deltL', 'deltR'],
  'Side Delts': ['deltL', 'deltR'],
  'Rear Delts': ['deltL', 'deltR', 'upperBack'],
  Shoulders: ['deltL', 'deltR'],
  Lats: ['lats', 'upperBack'],
  'Upper Back': ['upperBack', 'lats'],
  'Upper Traps': ['upperBack'],
  'Lower Back': ['lowerBack'],
  Biceps: ['bicepL', 'bicepR'],
  Brachialis: ['bicepL', 'bicepR'],
  Forearms: ['forearmL', 'forearmR'],
  Triceps: ['tricepL', 'tricepR'],
  Quads: ['quadL', 'quadR'],
  Glutes: ['glutes'],
  Hamstrings: ['hamL', 'hamR'],
  Calves: ['calfL', 'calfR'],
  Core: ['abs'],
  Obliques: ['abs'],
  'Full Body': ['chest', 'quadL', 'quadR', 'upperBack', 'abs'],
  'Upper Body': ['chest', 'deltL', 'deltR'],
  Legs: ['quadL', 'quadR', 'hamL', 'hamR'],
};

function getRigPose(rig, phase) {
  // phase in [0, 1] smooth wave (0 = eccentric/bottom, 1 = concentric/top)
  const s = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const v3 = (x, y, z) => [x, y, z];

  // Default standing pose (Y up, +Z front, +X right)
  let j = {
    pelvis: v3(0, 0.94, 0),
    waist: v3(0, 1.15, 0),
    chest: v3(0, 1.38, 0),
    neck: v3(0, 1.52, 0),
    head: v3(0, 1.67, 0.02),
    shL: v3(-0.22, 1.44, 0), shR: v3(0.22, 1.44, 0),
    elL: v3(-0.27, 1.15, 0.04), elR: v3(0.27, 1.15, 0.04),
    haL: v3(-0.25, 0.88, 0.08), haR: v3(0.25, 0.88, 0.08),
    hiL: v3(-0.12, 0.92, 0), hiR: v3(0.12, 0.92, 0),
    knL: v3(-0.14, 0.48, 0.03), knR: v3(0.14, 0.48, 0.03),
    anL: v3(-0.15, 0.07, 0), anR: v3(0.15, 0.07, 0),
    ftL: v3(-0.15, 0.03, 0.14), ftR: v3(0.15, 0.03, 0.14),
  };
  let equip = 'none';
  let pathPoint = null;
  let phaseLabel = s > 0.5 ? 'Concentric • Exhale' : 'Eccentric • Inhale';

  if (rig === 'bench' || rig === 'bench_db') {
    equip = rig === 'bench' ? 'bench_bar' : 'bench_db';
    const pressY = lerp(0.70, 1.12, s);
    const elY = lerp(0.45, 0.88, s);
    const elX = lerp(0.36, 0.28, s);
    const haX = rig === 'bench' ? 0.34 : lerp(0.30, 0.18, s);
    j = {
      pelvis: v3(0, 0.54, 0.16), waist: v3(0, 0.57, -0.02), chest: v3(0, 0.59, -0.22),
      neck: v3(0, 0.56, -0.36), head: v3(0, 0.58, -0.49),
      shL: v3(-0.21, 0.57, -0.25), shR: v3(0.21, 0.57, -0.25),
      elL: v3(-elX, elY, -0.15), elR: v3(elX, elY, -0.15),
      haL: v3(-haX, pressY, -0.22), haR: v3(haX, pressY, -0.22),
      hiL: v3(-0.12, 0.52, 0.22), hiR: v3(0.12, 0.52, 0.22),
      knL: v3(-0.20, 0.46, 0.58), knR: v3(0.20, 0.46, 0.58),
      anL: v3(-0.22, 0.07, 0.58), anR: v3(0.22, 0.07, 0.58),
      ftL: v3(-0.22, 0.03, 0.72), ftR: v3(0.22, 0.03, 0.72),
    };
    pathPoint = v3(0, pressY, -0.22);
  } else if (rig === 'incline' || rig === 'incline_db') {
    equip = rig === 'incline' ? 'incline_bar' : 'incline_db';
    const pressY = lerp(0.95, 1.38, s);
    const elY = lerp(0.72, 1.12, s);
    const haX = rig === 'incline' ? 0.34 : lerp(0.30, 0.18, s);
    j = {
      pelvis: v3(0, 0.54, 0.16), waist: v3(0, 0.68, 0.02), chest: v3(0, 0.85, -0.12),
      neck: v3(0, 0.96, -0.20), head: v3(0, 1.08, -0.27),
      shL: v3(-0.21, 0.87, -0.12), shR: v3(0.21, 0.87, -0.12),
      elL: v3(-0.34, elY, -0.02), elR: v3(0.34, elY, -0.02),
      haL: v3(-haX, pressY, -0.05), haR: v3(haX, pressY, -0.05),
      hiL: v3(-0.12, 0.52, 0.22), hiR: v3(0.12, 0.52, 0.22),
      knL: v3(-0.19, 0.44, 0.56), knR: v3(0.19, 0.44, 0.56),
      anL: v3(-0.20, 0.07, 0.56), anR: v3(0.20, 0.07, 0.56),
      ftL: v3(-0.20, 0.03, 0.70), ftR: v3(0.20, 0.03, 0.70),
    };
    pathPoint = v3(0, pressY, -0.05);
  } else if (rig === 'fly') {
    equip = 'bench_db';
    const ang = lerp(0.15, 1.38, s);
    const r = 0.54;
    const hx = Math.cos(ang) * r + 0.12;
    const hy = 0.57 + Math.sin(ang) * r;
    const ex = Math.cos(ang * 0.82) * 0.30 + 0.16;
    const ey = 0.55 + Math.sin(ang * 0.82) * 0.30;
    j = {
      pelvis: v3(0, 0.54, 0.16), waist: v3(0, 0.57, -0.02), chest: v3(0, 0.59, -0.22),
      neck: v3(0, 0.56, -0.36), head: v3(0, 0.58, -0.49),
      shL: v3(-0.21, 0.57, -0.25), shR: v3(0.21, 0.57, -0.25),
      elL: v3(-ex, ey, -0.22), elR: v3(ex, ey, -0.22),
      haL: v3(-hx, hy, -0.22), haR: v3(hx, hy, -0.22),
      hiL: v3(-0.12, 0.52, 0.22), hiR: v3(0.12, 0.52, 0.22),
      knL: v3(-0.20, 0.46, 0.58), knR: v3(0.20, 0.46, 0.58),
      anL: v3(-0.22, 0.07, 0.58), anR: v3(0.22, 0.07, 0.58),
      ftL: v3(-0.22, 0.03, 0.72), ftR: v3(0.22, 0.03, 0.72),
    };
    pathPoint = v3(hx, hy, -0.22);
  } else if (rig === 'squat') {
    equip = 'bar_back';
    const depth = 1 - s; // 1 = bottom squat, 0 = standing
    const hipY = lerp(0.94, 0.50, depth);
    const hipZ = lerp(0, -0.26, depth);
    const knZ = lerp(0.03, 0.24, depth);
    const knY = lerp(0.49, 0.46, depth);
    const leanZ = lerp(0, 0.14, depth);
    const chestY = hipY + lerp(0.45, 0.39, depth);
    const chestZ = hipZ + leanZ;
    j = {
      pelvis: v3(0, hipY, hipZ), waist: v3(0, hipY + 0.20, hipZ + leanZ * 0.45),
      chest: v3(0, chestY, chestZ), neck: v3(0, chestY + 0.13, chestZ + 0.04),
      head: v3(0, chestY + 0.27, chestZ + 0.07),
      shL: v3(-0.22, chestY + 0.06, chestZ), shR: v3(0.22, chestY + 0.06, chestZ),
      elL: v3(-0.34, chestY - 0.14, chestZ - 0.09), elR: v3(0.34, chestY - 0.14, chestZ - 0.09),
      haL: v3(-0.36, chestY + 0.09, chestZ - 0.06), haR: v3(0.36, chestY + 0.09, chestZ - 0.06),
      hiL: v3(-0.13, hipY - 0.02, hipZ), hiR: v3(0.13, hipY - 0.02, hipZ),
      knL: v3(-0.21, knY, knZ), knR: v3(0.21, knY, knZ),
      anL: v3(-0.19, 0.07, 0), anR: v3(0.19, 0.07, 0),
      ftL: v3(-0.21, 0.03, 0.15), ftR: v3(0.21, 0.03, 0.15),
    };
    pathPoint = v3(0, chestY + 0.09, chestZ - 0.06);
  } else if (rig === 'deadlift') {
    equip = 'bar_hands';
    const hinge = 1 - s;
    const hipY = lerp(0.94, 0.64, hinge);
    const hipZ = lerp(0, -0.30, hinge);
    const chestY = lerp(1.38, 0.88, hinge);
    const chestZ = lerp(0, 0.14, hinge);
    const barY = lerp(0.72, 0.24, hinge);
    const barZ = 0.16;
    j = {
      pelvis: v3(0, hipY, hipZ), waist: v3(0, (hipY + chestY) / 2, (hipZ + chestZ) / 2),
      chest: v3(0, chestY, chestZ), neck: v3(0, chestY + 0.12, chestZ + 0.08),
      head: v3(0, chestY + 0.24, chestZ + 0.15),
      shL: v3(-0.22, chestY + 0.03, chestZ + 0.03), shR: v3(0.22, chestY + 0.03, chestZ + 0.03),
      elL: v3(-0.24, (chestY + barY) / 2, (chestZ + barZ) / 2), elR: v3(0.24, (chestY + barY) / 2, (chestZ + barZ) / 2),
      haL: v3(-0.26, barY, barZ), haR: v3(0.26, barY, barZ),
      hiL: v3(-0.12, hipY - 0.02, hipZ), hiR: v3(0.12, hipY - 0.02, hipZ),
      knL: v3(-0.15, lerp(0.49, 0.44, hinge), lerp(0.02, 0.13, hinge)),
      knR: v3(0.15, lerp(0.49, 0.44, hinge), lerp(0.02, 0.13, hinge)),
      anL: v3(-0.15, 0.07, 0), anR: v3(0.15, 0.07, 0),
      ftL: v3(-0.15, 0.03, 0.15), ftR: v3(0.15, 0.03, 0.15),
    };
    pathPoint = v3(0, barY, barZ);
  } else if (rig === 'hip_thrust') {
    equip = 'hip_bench';
    const hipY = lerp(0.28, 0.56, s);
    j = {
      pelvis: v3(0, hipY, 0.15), waist: v3(0, lerp(0.38, 0.56, s), -0.02),
      chest: v3(0, 0.55, -0.22), neck: v3(0, 0.59, -0.34), head: v3(0, 0.67, -0.43),
      shL: v3(-0.21, 0.55, -0.22), shR: v3(0.21, 0.55, -0.22),
      elL: v3(-0.28, 0.44, -0.04), elR: v3(0.28, 0.44, -0.04),
      haL: v3(-0.24, hipY + 0.08, 0.14), haR: v3(0.24, hipY + 0.08, 0.14),
      hiL: v3(-0.12, hipY, 0.18), hiR: v3(0.12, hipY, 0.18),
      knL: v3(-0.17, 0.51, 0.54), knR: v3(0.17, 0.51, 0.54),
      anL: v3(-0.17, 0.07, 0.56), anR: v3(0.17, 0.07, 0.56),
      ftL: v3(-0.17, 0.03, 0.70), ftR: v3(0.17, 0.03, 0.70),
    };
    pathPoint = v3(0, hipY + 0.08, 0.14);
  } else if (rig === 'ohp' || rig === 'ohp_db') {
    equip = rig === 'ohp' ? 'bar_hands' : 'dumbbells';
    const haY = lerp(1.44, 1.98, s);
    const elY = lerp(1.18, 1.70, s);
    const haX = rig === 'ohp' ? 0.30 : lerp(0.30, 0.20, s);
    j.elL = v3(-0.30, elY, 0.10); j.elR = v3(0.30, elY, 0.10);
    j.haL = v3(-haX, haY, 0.08); j.haR = v3(haX, haY, 0.08);
    pathPoint = v3(0, haY, 0.08);
  } else if (rig === 'lat_raise') {
    equip = 'dumbbells';
    const ang = lerp(-1.35, 0.02, s);
    const ex = 0.22 + Math.cos(ang) * 0.28;
    const ey = 1.44 + Math.sin(ang) * 0.28;
    const hx = 0.22 + Math.cos(ang) * 0.56;
    const hy = 1.44 + Math.sin(ang) * 0.56;
    j.elL = v3(-ex, ey, 0.06); j.elR = v3(ex, ey, 0.06);
    j.haL = v3(-hx, hy, 0.11); j.haR = v3(hx, hy, 0.11);
    pathPoint = v3(hx, hy, 0.11);
  } else if (rig === 'rear_delt') {
    equip = 'dumbbells';
    j.pelvis = v3(0, 0.86, -0.18);
    j.waist = v3(0, 0.96, 0.02);
    j.chest = v3(0, 1.06, 0.22);
    j.neck = v3(0, 1.12, 0.34);
    j.head = v3(0, 1.18, 0.45);
    j.shL = v3(-0.22, 1.07, 0.22); j.shR = v3(0.22, 1.07, 0.22);
    const hx = lerp(0.18, 0.68, s);
    const hy = lerp(0.55, 1.06, s);
    const ex = lerp(0.20, 0.46, s);
    const ey = lerp(0.80, 1.06, s);
    j.elL = v3(-ex, ey, 0.20); j.elR = v3(ex, ey, 0.20);
    j.haL = v3(-hx, hy, 0.22); j.haR = v3(hx, hy, 0.22);
    pathPoint = v3(hx, hy, 0.22);
  } else if (rig === 'pullup') {
    equip = 'pullup_bar';
    const lift = lerp(0, 0.46, s);
    const barY = 2.08;
    j = {
      pelvis: v3(0, 0.90 + lift, 0), waist: v3(0, 1.10 + lift, 0),
      chest: v3(0, 1.32 + lift, -0.02), neck: v3(0, 1.46 + lift, -0.02),
      head: v3(0, 1.60 + lift, 0),
      shL: v3(-0.22, 1.38 + lift, 0), shR: v3(0.22, 1.38 + lift, 0),
      elL: v3(-lerp(0.32, 0.40, s), lerp(1.74, 1.62, s), 0.04),
      elR: v3(lerp(0.32, 0.40, s), lerp(1.74, 1.62, s), 0.04),
      haL: v3(-0.34, barY, 0), haR: v3(0.34, barY, 0),
      hiL: v3(-0.12, 0.88 + lift, 0), hiR: v3(0.12, 0.88 + lift, 0),
      knL: v3(-0.13, 0.48 + lift, 0.06), knR: v3(0.13, 0.48 + lift, 0.06),
      anL: v3(-0.10, 0.18 + lift, -0.18), anR: v3(0.10, 0.18 + lift, -0.18),
      ftL: v3(-0.10, 0.12 + lift, -0.26), ftR: v3(0.10, 0.12 + lift, -0.26),
    };
    pathPoint = v3(0, 1.32 + lift, 0);
  } else if (rig === 'row') {
    equip = 'bar_hands';
    const barY = lerp(0.56, 0.96, s);
    const barZ = lerp(0.26, 0.10, s);
    const elY = lerp(0.84, 1.18, s);
    const elZ = lerp(0.16, -0.12, s);
    j = {
      pelvis: v3(0, 0.86, -0.20), waist: v3(0, 0.98, 0.00), chest: v3(0, 1.12, 0.20),
      neck: v3(0, 1.20, 0.31), head: v3(0, 1.29, 0.40),
      shL: v3(-0.22, 1.12, 0.20), shR: v3(0.22, 1.12, 0.20),
      elL: v3(-0.30, elY, elZ), elR: v3(0.30, elY, elZ),
      haL: v3(-0.28, barY, barZ), haR: v3(0.28, barY, barZ),
      hiL: v3(-0.13, 0.84, -0.20), hiR: v3(0.13, 0.84, -0.20),
      knL: v3(-0.15, 0.46, 0.08), knR: v3(0.15, 0.46, 0.08),
      anL: v3(-0.15, 0.07, 0), anR: v3(0.15, 0.07, 0),
      ftL: v3(-0.15, 0.03, 0.15), ftR: v3(0.15, 0.03, 0.15),
    };
    pathPoint = v3(0, barY, barZ);
  } else if (rig === 'curl') {
    equip = 'dumbbells';
    const ang = lerp(-1.35, 1.15, s);
    const hy = 1.13 + Math.sin(ang) * 0.29;
    const hz = 0.04 + Math.cos(ang) * 0.29;
    j.elL = v3(-0.25, 1.13, 0.04); j.elR = v3(0.25, 1.13, 0.04);
    j.haL = v3(-0.24, hy, hz); j.haR = v3(0.24, hy, hz);
    pathPoint = v3(0.24, hy, hz);
  } else if (rig === 'tricep') {
    equip = 'cable_top';
    const ang = lerp(0.55, -1.30, s);
    const hy = 1.14 + Math.sin(ang) * 0.29;
    const hz = 0.08 + Math.cos(ang) * 0.29;
    j.elL = v3(-0.22, 1.14, 0.08); j.elR = v3(0.22, 1.14, 0.08);
    j.haL = v3(-0.15, hy, hz); j.haR = v3(0.15, hy, hz);
    pathPoint = v3(0, hy, hz);
  } else if (rig === 'dip') {
    equip = 'dip_bars';
    const lift = lerp(0, 0.34, s);
    j = {
      pelvis: v3(0, 0.80 + lift, -0.04), waist: v3(0, 1.00 + lift, 0.01),
      chest: v3(0, 1.20 + lift, 0.06), neck: v3(0, 1.33 + lift, 0.08),
      head: v3(0, 1.46 + lift, 0.10),
      shL: v3(-0.22, 1.25 + lift, 0.06), shR: v3(0.22, 1.25 + lift, 0.06),
      elL: v3(-0.30, 1.22 + lift * 0.35, -0.14), elR: v3(0.30, 1.22 + lift * 0.35, -0.14),
      haL: v3(-0.28, 1.10, 0.02), haR: v3(0.28, 1.10, 0.02),
      hiL: v3(-0.12, 0.78 + lift, -0.04), hiR: v3(0.12, 0.78 + lift, -0.04),
      knL: v3(-0.13, 0.42 + lift, 0.04), knR: v3(0.13, 0.42 + lift, 0.04),
      anL: v3(-0.10, 0.18 + lift, -0.22), anR: v3(0.10, 0.18 + lift, -0.22),
      ftL: v3(-0.10, 0.12 + lift, -0.30), ftR: v3(0.10, 0.12 + lift, -0.30),
    };
    pathPoint = v3(0, 1.20 + lift, 0.06);
  } else if (rig === 'plank') {
    const breathe = Math.sin(phase * Math.PI * 2) * 0.015;
    phaseLabel = 'Isometric Hold • Steady Breath';
    j = {
      pelvis: v3(0, 0.36 + breathe, 0.04), waist: v3(0, 0.39 + breathe, -0.14),
      chest: v3(0, 0.42 + breathe, -0.34), neck: v3(0, 0.44 + breathe, -0.47),
      head: v3(0, 0.46 + breathe, -0.60),
      shL: v3(-0.20, 0.40, -0.36), shR: v3(0.20, 0.40, -0.36),
      elL: v3(-0.20, 0.07, -0.38), elR: v3(0.20, 0.07, -0.38),
      haL: v3(-0.14, 0.06, -0.64), haR: v3(0.14, 0.06, -0.64),
      hiL: v3(-0.11, 0.35, 0.08), hiR: v3(0.11, 0.35, 0.08),
      knL: v3(-0.12, 0.24, 0.44), knR: v3(0.12, 0.24, 0.44),
      anL: v3(-0.12, 0.11, 0.78), anR: v3(0.12, 0.11, 0.78),
      ftL: v3(-0.12, 0.03, 0.80), ftR: v3(0.12, 0.03, 0.80),
    };
  } else if (rig === 'leg_raise') {
    equip = 'pullup_bar';
    const legAng = lerp(0, 1.48, s);
    const knY = 0.92 - Math.cos(legAng) * 0.40;
    const knZ = Math.sin(legAng) * 0.40;
    const anY = 0.92 - Math.cos(legAng) * 0.80;
    const anZ = Math.sin(legAng) * 0.80;
    j = {
      pelvis: v3(0, 0.94, 0), waist: v3(0, 1.14, 0), chest: v3(0, 1.36, 0),
      neck: v3(0, 1.50, 0), head: v3(0, 1.64, 0),
      shL: v3(-0.22, 1.42, 0), shR: v3(0.22, 1.42, 0),
      elL: v3(-0.28, 1.74, 0), elR: v3(0.28, 1.74, 0),
      haL: v3(-0.30, 2.08, 0), haR: v3(0.30, 2.08, 0),
      hiL: v3(-0.11, 0.92, 0), hiR: v3(0.11, 0.92, 0),
      knL: v3(-0.12, knY, knZ), knR: v3(0.12, knY, knZ),
      anL: v3(-0.12, anY, anZ), anR: v3(0.12, anY, anZ),
      ftL: v3(-0.12, anY - 0.03, anZ + 0.12), ftR: v3(0.12, anY - 0.03, anZ + 0.12),
    };
    pathPoint = v3(0, anY, anZ);
  } else if (rig === 'calf') {
    const lift = lerp(0, 0.13, s);
    Object.keys(j).forEach((k) => {
      if (k !== 'ftL' && k !== 'ftR') j[k] = v3(j[k][0], j[k][1] + lift, j[k][2]);
    });
    pathPoint = v3(0, 0.07 + lift, 0);
  }

  return { j, equip, pathPoint, s, phaseLabel };
}

function Exercise3DViewer({ exercise, isDark }) {
  const canvasRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [showPath, setShowPath] = useState(true);
  const [phaseText, setPhaseText] = useState('Concentric • Exhale');

  // Camera state stored in ref for 60fps zero-react-overhead rendering
  const camRef = useRef({ yaw: 0.58, pitch: 0.24, zoom: 1, vx: 0, vy: 0, dragging: false, lastX: 0, lastY: 0 });
  const phaseRef = useRef(0);
  const pathTrailRef = useRef([]);
  const optsRef = useRef({ playing: true, speed: 1, autoOrbit: false, showPath: true, isDark: true });

  useEffect(() => {
    optsRef.current = { playing, speed, autoOrbit, showPath, isDark };
  }, [playing, speed, autoOrbit, showPath, isDark]);

  useEffect(() => {
    pathTrailRef.current = [];
    phaseRef.current = 0;
  }, [exercise?.id]);

  const setPreset = (yaw, pitch) => {
    setAutoOrbit(false);
    camRef.current.yaw = yaw;
    camRef.current.pitch = pitch;
    camRef.current.vx = 0;
    camRef.current.vy = 0;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId = 0;
    let lastTs = performance.now();
    let labelTick = 0;

    // Precompute muscle highlight map
    const primaryZones = new Set();
    const secondaryZones = new Set();
    (exercise?.primary || []).forEach((m) => (MUSCLE_MAP[m] || []).forEach((z) => primaryZones.add(z)));
    (exercise?.secondary || []).forEach((m) => (MUSCLE_MAP[m] || []).forEach((z) => { if (!primaryZones.has(z)) secondaryZones.add(z); }));

    const render = (ts) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const { playing: isPlaying, speed: spd, autoOrbit: auto, showPath: pathOn, isDark: dark } = optsRef.current;
      const cam = camRef.current;

      if (isPlaying) {
        phaseRef.current = (phaseRef.current + dt * 0.42 * spd) % 1;
      }
      if (auto && !cam.dragging) {
        cam.yaw += dt * 0.55;
      } else if (!cam.dragging) {
        cam.yaw += cam.vx;
        cam.pitch = Math.max(-0.55, Math.min(1.05, cam.pitch + cam.vy));
        cam.vx *= 0.9;
        cam.vy *= 0.9;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const W = Math.max(260, rect.width);
      const H = Math.max(240, rect.height);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Studio radial backdrop
      const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.35, 20, W * 0.5, H * 0.5, W * 0.85);
      if (dark) {
        bgGrad.addColorStop(0, '#1B2230');
        bgGrad.addColorStop(1, '#090B0F');
      } else {
        bgGrad.addColorStop(0, '#EEF2F7');
        bgGrad.addColorStop(1, '#DCE2EC');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      const { j, equip, pathPoint, s, phaseLabel } = getRigPose(exercise?.rig || 'bench', phaseRef.current);
      if (ts - labelTick > 180) {
        labelTick = ts;
        setPhaseText(phaseLabel);
      }
      if (pathPoint && isPlaying) {
        pathTrailRef.current.push(pathPoint);
        if (pathTrailRef.current.length > 42) pathTrailRef.current.shift();
      }

      // FIXED RIGHT-HANDED 3D PROJECTION:
      // Rotate Y (yaw) first, then X (pitch). Drag right -> yaw++ -> front moves right. Drag down -> pitch++ -> front moves down & top tilts toward viewer.
      const cy = Math.cos(cam.yaw);
      const sy = Math.sin(cam.yaw);
      const cp = Math.cos(cam.pitch);
      const sp = Math.sin(cam.pitch);
      const pivotY = 0.95;
      const fov = 3.6;
      const scaleBase = Math.min(W, H) * 0.62 * cam.zoom;

      const project = (pt) => {
        const x0 = pt[0];
        const y0 = pt[1] - pivotY;
        const z0 = pt[2];
        // Yaw around Y
        const x1 = x0 * cy + z0 * sy;
        const z1 = -x0 * sy + z0 * cy;
        // Pitch around X
        const y2 = y0 * cp - z1 * sp;
        const z2 = y0 * sp + z1 * cp;
        const persp = fov / (fov - z2 + 1.2);
        return {
          x: W * 0.5 + x1 * scaleBase * persp,
          y: H * 0.56 - y2 * scaleBase * persp,
          z: z2,
          p: persp,
        };
      };

      // Draw perspective floor grid
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.08)';
      const gridLim = 1.2;
      for (let g = -gridLim; g <= gridLim + 0.01; g += 0.3) {
        const a1 = project([g, 0, -gridLim]);
        const b1 = project([g, 0, gridLim]);
        ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();
        const a2 = project([-gridLim, 0, g]);
        const b2 = project([gridLim, 0, g]);
        ctx.beginPath(); ctx.moveTo(a2.x, a2.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
      }
      // Ground shadow under pelvis
      const shP = project([j.pelvis[0], 0.01, j.pelvis[2]]);
      const shGrad = ctx.createRadialGradient(shP.x, shP.y, 4, shP.x, shP.y, 58 * shP.p);
      shGrad.addColorStop(0, dark ? 'rgba(0,0,0,0.62)' : 'rgba(15,23,42,0.22)');
      shGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(shP.x, shP.y, 58 * shP.p, 22 * shP.p, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Collect depth-sorted 3D primitives
      const items = [];
      const addSeg = (a, b, r, color, hi, glow = null) => {
        const pa = project(a);
        const pb = project(b);
        items.push({ type: 'seg', pa, pb, r: r * scaleBase * ((pa.p + pb.p) * 0.5), z: (pa.z + pb.z) * 0.5, color, hi, glow });
      };
      const addSphere = (c, r, color, hi, glow = null) => {
        const pc = project(c);
        items.push({ type: 'sph', pc, r: r * scaleBase * pc.p, z: pc.z, color, hi, glow });
      };

      const metalBase = dark ? '#5A6475' : '#475569';
      const metalHi = '#E2E8F0';
      const plateCol = '#1E2430';
      const plateRing = '#FF5C1A';
      const padCol = dark ? '#252D3D' : '#334155';

      // 3D Gym Equipment
      const drawBarbell = (left, right, bigPlates = true) => {
        const dx = right[0] - left[0], dy = right[1] - left[1], dz = right[2] - left[2];
        const len = Math.hypot(dx, dy, dz) || 1;
        const ux = dx / len, uy = dy / len, uz = dz / len;
        const ext = 0.52;
        const pL = [left[0] - ux * ext, left[1] - uy * ext, left[2] - uz * ext];
        const pR = [right[0] + ux * ext, right[1] + uy * ext, right[2] + uz * ext];
        addSeg(pL, pR, 0.018, '#94A3B8', '#FFFFFF');
        const plRad = bigPlates ? 0.14 : 0.095;
        [-0.36, -0.43].forEach((off) => {
          const cL = [left[0] + ux * off, left[1] + uy * off, left[2] + uz * off];
          const cR = [right[0] - ux * off, right[1] - uy * off, right[2] - uz * off];
          addSphere(cL, plRad, plateCol, plateRing);
          addSphere(cR, plRad, plateCol, plateRing);
        });
      };

      const drawDumbbell = (hand) => {
        addSeg([hand[0] - 0.11, hand[1], hand[2]], [hand[0] + 0.11, hand[1], hand[2]], 0.017, '#94A3B8', '#FFFFFF');
        addSphere([hand[0] - 0.10, hand[1], hand[2]], 0.058, plateCol, '#64748B');
        addSphere([hand[0] + 0.10, hand[1], hand[2]], 0.058, plateCol, '#64748B');
      };

      if (equip === 'bench_bar' || equip === 'bench_db') {
        addSeg([0, 0.46, -0.58], [0, 0.46, 0.34], 0.11, padCol, '#475569');
        addSeg([0, 0.02, -0.46], [0, 0.44, -0.46], 0.032, metalBase, metalHi);
        addSeg([0, 0.02, 0.24], [0, 0.44, 0.24], 0.032, metalBase, metalHi);
        if (equip === 'bench_bar') drawBarbell(j.haL, j.haR, true);
        else { drawDumbbell(j.haL); drawDumbbell(j.haR); }
      } else if (equip === 'incline_bar' || equip === 'incline_db') {
        addSeg([0, 0.44, 0.26], [0, 0.44, 0.02], 0.10, padCol, '#475569');
        addSeg([0, 0.46, 0.02], [0, 0.94, -0.34], 0.10, padCol, '#475569');
        addSeg([0, 0.02, -0.26], [0, 0.80, -0.26], 0.03, metalBase, metalHi);
        addSeg([0, 0.02, 0.20], [0, 0.42, 0.20], 0.03, metalBase, metalHi);
        if (equip === 'incline_bar') drawBarbell(j.haL, j.haR, true);
        else { drawDumbbell(j.haL); drawDumbbell(j.haR); }
      } else if (equip === 'bar_back') {
        drawBarbell(j.haL, j.haR, true);
      } else if (equip === 'bar_hands') {
        drawBarbell(j.haL, j.haR, true);
      } else if (equip === 'dumbbells') {
        drawDumbbell(j.haL); drawDumbbell(j.haR);
      } else if (equip === 'hip_bench') {
        addSeg([-0.38, 0.46, -0.34], [0.38, 0.46, -0.34], 0.10, padCol, '#475569');
        addSeg([-0.28, 0.02, -0.34], [-0.28, 0.46, -0.34], 0.03, metalBase, metalHi);
        addSeg([0.28, 0.02, -0.34], [0.28, 0.46, -0.34], 0.03, metalBase, metalHi);
        drawBarbell(j.haL, j.haR, true);
      } else if (equip === 'pullup_bar') {
        addSeg([-0.68, 2.08, 0], [0.68, 2.08, 0], 0.024, metalBase, metalHi);
        addSeg([-0.68, 0.02, 0], [-0.68, 2.08, 0], 0.026, metalBase, metalHi);
        addSeg([0.68, 0.02, 0], [0.68, 2.08, 0], 0.026, metalBase, metalHi);
      } else if (equip === 'dip_bars') {
        addSeg([-0.30, 1.10, -0.24], [-0.30, 1.10, 0.34], 0.024, metalBase, metalHi);
        addSeg([0.30, 1.10, -0.24], [0.30, 1.10, 0.34], 0.024, metalBase, metalHi);
        addSeg([-0.30, 0.02, -0.24], [-0.30, 1.10, -0.24], 0.026, metalBase, metalHi);
        addSeg([0.30, 0.02, -0.24], [0.30, 1.10, -0.24], 0.026, metalBase, metalHi);
      } else if (equip === 'cable_top') {
        addSeg([0, 2.08, 0.45], [0, 0.02, 0.45], 0.035, metalBase, metalHi);
        addSeg([0, 2.05, 0.45], [0, j.haL[1], j.haL[2]], 0.008, '#94A3B8', '#FFFFFF');
        addSeg(j.haL, j.haR, 0.02, plateCol, plateRing);
      }

      // Sculpted Mannequin Colors
      const bodyCol = dark ? '#3B4659' : '#475569';
      const bodyHi = dark ? '#8B9BB4' : '#94A3B8';
      const limbCol = dark ? '#2D3646' : '#334155';
      const jointCol = dark ? '#4E5B72' : '#64748B';
      const pulse = 0.55 + 0.45 * s;

      const muscleStyle = (zone) => {
        if (primaryZones.has(zone)) return { color: '#FF4D1A', hi: '#FFB088', glow: `rgba(255,92,26,${(0.55 * pulse).toFixed(2)})` };
        if (secondaryZones.has(zone)) return { color: '#F59E0B', hi: '#FDE68A', glow: `rgba(245,158,11,${(0.38 * pulse).toFixed(2)})` };
        return null;
      };

      const segWithMuscle = (a, b, r, zone, baseC = limbCol) => {
        const m = muscleStyle(zone);
        addSeg(a, b, r, m ? m.color : baseC, m ? m.hi : bodyHi, m ? m.glow : null);
      };
      const sphWithMuscle = (c, r, zone, baseC = jointCol) => {
        const m = muscleStyle(zone);
        addSphere(c, r, m ? m.color : baseC, m ? m.hi : bodyHi, m ? m.glow : null);
      };

      // Torso (Pelvis -> Waist -> Ribcage)
      const gluteM = muscleStyle('glutes');
      addSphere(j.pelvis, 0.135, gluteM ? gluteM.color : bodyCol, gluteM ? gluteM.hi : bodyHi, gluteM ? gluteM.glow : null);
      const absM = muscleStyle('abs') || muscleStyle('lowerBack');
      addSeg(j.pelvis, j.waist, 0.118, absM ? absM.color : bodyCol, absM ? absM.hi : bodyHi, absM ? absM.glow : null);
      const chestM = muscleStyle('chest') || muscleStyle('upperBack') || muscleStyle('lats');
      addSeg(j.waist, j.chest, 0.145, chestM ? chestM.color : bodyCol, chestM ? chestM.hi : bodyHi, chestM ? chestM.glow : null);
      addSeg(j.shL, j.shR, 0.088, chestM ? chestM.color : bodyCol, chestM ? chestM.hi : bodyHi, chestM ? chestM.glow : null);

      // Neck, Head & Orientation Visor
      addSeg(j.chest, j.neck, 0.052, bodyCol, bodyHi);
      addSphere(j.head, 0.105, bodyCol, bodyHi);
      // Forward visor dot to clearly show head facing direction
      const headDir = [j.head[0], j.head[1] + 0.01, j.head[2] + 0.085];
      addSphere(headDir, 0.036, '#FF5C1A', '#FFD1B8');

      // Deltoids & Arms
      sphWithMuscle(j.shL, 0.072, 'deltL');
      sphWithMuscle(j.shR, 0.072, 'deltR');
      const armLZone = primaryZones.has('tricepL') || secondaryZones.has('tricepL') ? 'tricepL' : 'bicepL';
      const armRZone = primaryZones.has('tricepR') || secondaryZones.has('tricepR') ? 'tricepR' : 'bicepR';
      segWithMuscle(j.shL, j.elL, 0.052, armLZone);
      segWithMuscle(j.shR, j.elR, 0.052, armRZone);
      addSphere(j.elL, 0.045, jointCol, bodyHi);
      addSphere(j.elR, 0.045, jointCol, bodyHi);
      segWithMuscle(j.elL, j.haL, 0.042, 'forearmL');
      segWithMuscle(j.elR, j.haR, 0.042, 'forearmR');
      addSphere(j.haL, 0.04, '#CBD5E1', '#FFFFFF');
      addSphere(j.haR, 0.04, '#CBD5E1', '#FFFFFF');

      // Legs & Shoes
      const legLZone = primaryZones.has('hamL') || secondaryZones.has('hamL') ? 'hamL' : 'quadL';
      const legRZone = primaryZones.has('hamR') || secondaryZones.has('hamR') ? 'hamR' : 'quadR';
      segWithMuscle(j.hiL, j.knL, 0.074, legLZone);
      segWithMuscle(j.hiR, j.knR, 0.074, legRZone);
      addSphere(j.knL, 0.055, jointCol, bodyHi);
      addSphere(j.knR, 0.055, jointCol, bodyHi);
      segWithMuscle(j.knL, j.anL, 0.052, 'calfL');
      segWithMuscle(j.knR, j.anR, 0.052, 'calfR');
      addSeg(j.anL, j.ftL, 0.046, '#1E293B', '#FF5C1A');
      addSeg(j.anR, j.ftR, 0.046, '#1E293B', '#FF5C1A');

      // Sort back-to-front (smaller z first since +z is toward camera)
      items.sort((a, b) => a.z - b.z);

      // Draw 3D primitives with 3-point specular look
      for (const it of items) {
        ctx.save();
        if (it.glow) {
          ctx.shadowColor = it.glow;
          ctx.shadowBlur = 16;
        }
        if (it.type === 'seg') {
          const dx = it.pb.x - it.pa.x;
          const dy = it.pb.y - it.pa.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * it.r;
          const ny = (dx / len) * it.r;
          const mx = (it.pa.x + it.pb.x) * 0.5;
          const my = (it.pa.y + it.pb.y) * 0.5;
          const grad = ctx.createLinearGradient(mx - nx, my - ny, mx + nx, my + ny);
          grad.addColorStop(0, it.hi);
          grad.addColorStop(0.45, it.color);
          grad.addColorStop(1, '#0F141E');
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(2, it.r * 2);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(it.pa.x, it.pa.y);
          ctx.lineTo(it.pb.x, it.pb.y);
          ctx.stroke();
        } else {
          const r = Math.max(2, it.r);
          const grad = ctx.createRadialGradient(it.pc.x - r * 0.35, it.pc.y - r * 0.35, r * 0.1, it.pc.x, it.pc.y, r);
          grad.addColorStop(0, it.hi);
          grad.addColorStop(0.55, it.color);
          grad.addColorStop(1, '#0F141E');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(it.pc.x, it.pc.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Path Trajectory Guide
      if (pathOn && pathTrailRef.current.length > 2) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 92, 26, 0.78)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        pathTrailRef.current.forEach((pt, idx) => {
          const p = project(pt);
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [exercise]);

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setAutoOrbit(false);
    camRef.current.dragging = true;
    camRef.current.lastX = e.clientX;
    camRef.current.lastY = e.clientY;
    camRef.current.vx = 0;
    camRef.current.vy = 0;
  };
  const onPointerMove = (e) => {
    const cam = camRef.current;
    if (!cam.dragging) return;
    const dx = e.clientX - cam.lastX;
    const dy = e.clientY - cam.lastY;
    cam.lastX = e.clientX;
    cam.lastY = e.clientY;
    cam.yaw += dx * 0.011;
    cam.pitch = Math.max(-0.55, Math.min(1.05, cam.pitch + dy * 0.009));
    cam.vx = dx * 0.0025;
    cam.vy = dy * 0.002;
  };
  const onPointerUp = () => { camRef.current.dragging = false; };

  const pillBtn = (active) => ({
    padding: '6px 11px',
    borderRadius: 10,
    border: active ? '1px solid rgba(255,92,26,0.65)' : '1px solid rgba(255,255,255,0.12)',
    background: active ? 'rgba(255,92,26,0.22)' : 'rgba(15,20,30,0.58)',
    color: active ? '#FF8A5B' : '#CBD5E1',
    fontSize: 11,
    fontWeight: 700,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          position: 'relative',
          borderRadius: 20,
          overflow: 'hidden',
          border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(15,23,42,0.12)',
          height: 270,
          background: '#090B0F',
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: 'grab' }}
        />

        {/* Top Phase & Drag Hint */}
        <div style={{ position: 'absolute', top: 10, left: 10, right: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', pointerEvents: 'none' }}>
          <span style={{ padding: '5px 10px', borderRadius: 999, background: 'rgba(9,11,15,0.72)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.12)', color: '#F8FAFC', fontSize: 11, fontWeight: 700 }}>
            {phaseText}
          </span>
          <span style={{ padding: '4px 9px', borderRadius: 999, background: 'rgba(9,11,15,0.62)', color: '#94A3B8', fontSize: 10, fontWeight: 600 }}>
            Drag to 360° Orbit
          </span>
        </div>

        {/* Bottom Camera Controls */}
        <div style={{ position: 'absolute', bottom: 10, left: 10, right: 10, display: 'flex', gap: 6, overflowX: 'auto', scrollbarWidth: 'none' }}>
          <button type="button" onClick={() => setPlaying((p) => !p)} style={pillBtn(playing)}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <button type="button" onClick={() => setSpeed((v) => (v === 1 ? 0.5 : v === 0.5 ? 1.5 : 1))} style={pillBtn(speed !== 1)}>
            {speed}x
          </button>
          <button type="button" onClick={() => setPreset(0.58, 0.24)} style={pillBtn(false)}>3/4</button>
          <button type="button" onClick={() => setPreset(0, 0.16)} style={pillBtn(false)}>Front</button>
          <button type="button" onClick={() => setPreset(1.55, 0.16)} style={pillBtn(false)}>Side</button>
          <button type="button" onClick={() => setPreset(3.14, 0.18)} style={pillBtn(false)}>Back</button>
          <button type="button" onClick={() => setAutoOrbit((a) => !a)} style={pillBtn(autoOrbit)}>Orbit</button>
          <button type="button" onClick={() => setShowPath((p) => !p)} style={pillBtn(showPath)}>Path</button>
        </div>
      </div>

      {/* Muscle Legend */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {(exercise?.primary || []).map((m) => (
          <span key={m} style={{ padding: '5px 10px', borderRadius: 999, background: 'rgba(255,92,26,0.16)', border: '1px solid rgba(255,92,26,0.45)', color: '#FF7A45', fontSize: 11, fontWeight: 700 }}>
            ● Primary: {m}
          </span>
        ))}
        {(exercise?.secondary || []).map((m) => (
          <span key={m} style={{ padding: '5px 10px', borderRadius: 999, background: 'rgba(245,158,11,0.14)', border: '1px solid rgba(245,158,11,0.4)', color: '#FBBF24', fontSize: 11, fontWeight: 700 }}>
            ● Secondary: {m}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------- Barbell Plate Calculator ----------
function computePlates(targetWeight, unit) {
  const bar = unit === 'kg' ? 20 : 45;
  const avail = unit === 'kg' ? [25, 20, 15, 10, 5, 2.5, 1.25] : [45, 35, 25, 10, 5, 2.5];
  const w = Number(targetWeight) || 0;
  if (w <= bar) return { bar, perSide: [], remainder: 0 };
  let rem = (w - bar) / 2;
  const perSide = [];
  for (const p of avail) {
    while (rem + 0.001 >= p) {
      perSide.push(p);
      rem -= p;
    }
  }
  return { bar, perSide, remainder: Math.round(rem * 20) / 10 };
}

const PLATE_COLORS = {
  25: '#EF4444', 45: '#3B82F6', 20: '#3B82F6', 35: '#EAB308',
  15: '#EAB308', 10: '#10B981', 5: '#E2E8F0', 2.5: '#64748B', 1.25: '#94A3B8',
};

// =========================================================================
// MAIN APP COMPONENT
// =========================================================================
export default function App() {
  const [state, setState] = useState(() => loadState());
  const [tab, setTab] = useState('workout'); // profile | history | workout | exercises | measure
  const [historySeg, setHistorySeg] = useState('log'); // log | compare | overview
  const [compareMetric, setCompareMetric] = useState('volume'); // volume | sets | duration
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');

  // Active workout state
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);
  const [focusedField, setFocusedField] = useState(null); // { exIdx, setIdx }

  // Rest timer state
  const [restSec, setRestSec] = useState(0);
  const [restTotal, setRestTotal] = useState(90);
  const [showRestOverlay, setShowRestOverlay] = useState(false);

  // Modals / Sheets
  const [previewTpl, setPreviewTpl] = useState(null);
  const [editingTpl, setEditingTpl] = useState(null);
  const [showAddExPicker, setShowAddExPicker] = useState(false); // 'workout' | 'template' | false
  const [exMenuIdx, setExMenuIdx] = useState(null);
  const [detailExercise, setDetailExercise] = useState(null);
  const [detailTab, setDetailTab] = useState('3d'); // 3d | history | charts | records
  const [plateWeight, setPlateWeight] = useState(null);
  const [inspectWorkout, setInspectWorkout] = useState(null);
  const [showPastLogModal, setShowPastLogModal] = useState(false);
  const [showCustomExModal, setShowCustomExModal] = useState(false);
  const [completedSummary, setCompletedSummary] = useState(null);

  // Exercise search/filter
  const [exSearch, setExSearch] = useState('');
  const [exCat, setExCat] = useState('All');

  // Measure input
  const [bwInput, setBwInput] = useState('');

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Live Workout Elapsed Timer
  useEffect(() => {
    if (!activeWorkout || timerPaused) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [activeWorkout, timerPaused]);

  // Live Rest Countdown Timer
  useEffect(() => {
    if (restSec <= 0) return;
    const id = setInterval(() => {
      setRestSec((prev) => {
        if (prev <= 1) {
          playChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restSec > 0]);

  const allExercises = useMemo(() => [...BUILTIN_EXERCISES, ...(state.customExercises || [])], [state.customExercises]);
  const exById = useMemo(() => {
    const map = {};
    allExercises.forEach((e) => { map[e.id] = e; });
    return map;
  }, [allExercises]);

  const sortedWorkouts = useMemo(() => [...state.workouts].sort((a, b) => b.date - a.date), [state.workouts]);

  // Map each exerciseId -> sets from the most recent completed workout
  const previousMap = useMemo(() => {
    const map = {};
    for (const w of sortedWorkouts) {
      for (const ex of w.exercises || []) {
        if (!map[ex.exerciseId] && ex.sets && ex.sets.length > 0) {
          map[ex.exerciseId] = ex.sets;
        }
      }
    }
    return map;
  }, [sortedWorkouts]);

  // ---------- Theme Tokens (Obsidian Carbon Dark & Chalk Titanium Light) ----------
  const isDark = state.theme !== 'light';
  const T = useMemo(() => ({
    bg: isDark ? '#090B0F' : '#ECEFF4',
    mesh: isDark
      ? 'radial-gradient(circle at 12% 8%, rgba(255,92,26,0.16), transparent 42%), radial-gradient(circle at 88% 18%, rgba(56,189,248,0.10), transparent 40%), radial-gradient(circle at 50% 92%, rgba(16,185,129,0.09), transparent 44%)'
      : 'radial-gradient(circle at 12% 8%, rgba(255,92,26,0.12), transparent 42%), radial-gradient(circle at 88% 18%, rgba(14,165,233,0.10), transparent 40%), radial-gradient(circle at 50% 92%, rgba(16,185,129,0.08), transparent 44%)',
    glass: isDark ? 'rgba(20, 25, 35, 0.72)' : 'rgba(255, 255, 255, 0.78)',
    glassStrong: isDark ? 'rgba(16, 20, 29, 0.90)' : 'rgba(255, 255, 255, 0.94)',
    glassWell: isDark ? 'rgba(9, 12, 18, 0.65)' : 'rgba(226, 232, 240, 0.72)',
    border: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(15, 23, 42, 0.10)',
    specular: isDark ? 'inset 0 1px 0 rgba(255,255,255,0.16)' : 'inset 0 1px 0 rgba(255,255,255,0.95)',
    shadow: isDark ? '0 12px 32px rgba(0,0,0,0.48)' : '0 10px 28px rgba(15,23,42,0.08)',
    text: isDark ? '#F8FAFC' : '#0F172A',
    muted: isDark ? '#94A3B8' : '#64748B',
    accent: '#FF5C1A',
    accentSoft: 'rgba(255,92,26,0.16)',
    emerald: '#10B981',
    emeraldSoft: 'rgba(16,185,129,0.16)',
    danger: '#EF4444',
  }), [isDark]);

  // Strict concentric card style (outer R=22, pad=12 -> inner elements R=10)
  const cardStyle = {
    background: T.glass,
    backdropFilter: 'blur(26px) saturate(180%)',
    WebkitBackdropFilter: 'blur(26px) saturate(180%)',
    border: `1px solid ${T.border}`,
    boxShadow: `${T.shadow}, ${T.specular}`,
    borderRadius: 22,
    padding: 12,
  };

  // ---------- Workout Actions ----------
  const startWorkoutFromTemplate = (tpl) => {
    const exercises = (tpl?.exercises || []).map((te) => {
      const prev = previousMap[te.exerciseId] || [];
      const count = Math.max(te.defaultSets || 3, prev.length || 3);
      const sets = Array.from({ length: count }, (_, idx) => ({
        id: `set_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        weight: prev[idx]?.weight ?? '',
        reps: prev[idx]?.reps ?? '',
        type: prev[idx]?.type || 'N',
        done: false,
      }));
      return { exerciseId: te.exerciseId, note: '', sets };
    });
    setActiveWorkout({
      id: `w_${Date.now()}`,
      name: tpl ? tpl.name : 'Evening Workout',
      templateId: tpl ? tpl.id : null,
      startedAt: Date.now(),
      exercises,
    });
    setElapsedSec(0);
    setTimerPaused(false);
    setPreviewTpl(null);
    setFocusedField(null);
  };

  const startRest = (seconds = state.defaultRest) => {
    setRestTotal(seconds);
    setRestSec(seconds);
    setShowRestOverlay(true);
  };

  const updateSetField = (exIdx, setIdx, field, val) => {
    setActiveWorkout((prev) => {
      if (!prev) return prev;
      const exercises = prev.exercises.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        const sets = ex.sets.map((st, si) => (si === setIdx ? { ...st, [field]: val } : st));
        return { ...ex, sets };
      });
      return { ...prev, exercises };
    });
  };

  const toggleSetDone = (exIdx, setIdx) => {
    let becameDone = false;
    setActiveWorkout((prev) => {
      if (!prev) return prev;
      const exercises = prev.exercises.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        const prevList = previousMap[ex.exerciseId] || [];
        const sets = ex.sets.map((st, si) => {
          if (si !== setIdx) return st;
          const nextDone = !st.done;
          becameDone = nextDone;
          // Auto-fill from previous if user checks off an empty row
          const w = st.weight === '' && prevList[si] ? prevList[si].weight : st.weight;
          const r = st.reps === '' && prevList[si] ? prevList[si].reps : st.reps;
          return { ...st, weight: w, reps: r, done: nextDone };
        });
        return { ...ex, sets };
      });
      return { ...prev, exercises };
    });
    if (becameDone) {
      setRestTotal(state.defaultRest);
      setRestSec(state.defaultRest);
    }
  };

  const cycleSetType = (exIdx, setIdx) => {
    const order = ['N', 'W', 'D', 'F'];
    const cur = activeWorkout?.exercises[exIdx]?.sets[setIdx]?.type || 'N';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    updateSetField(exIdx, setIdx, 'type', next);
  };

  const addSetToActive = (exIdx) => {
    setActiveWorkout((prev) => {
      if (!prev) return prev;
      const exercises = prev.exercises.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `set_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              weight: last?.weight ?? '',
              reps: last?.reps ?? '',
              type: 'N',
              done: false,
            },
          ],
        };
      });
      return { ...prev, exercises };
    });
  };

  const removeSetFromActive = (exIdx, setIdx) => {
    setActiveWorkout((prev) => {
      if (!prev) return prev;
      const exercises = prev.exercises.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        return { ...ex, sets: ex.sets.filter((_, si) => si !== setIdx) };
      });
      return { ...prev, exercises };
    });
  };

  const addExerciseToTarget = (exerciseId) => {
    if (showAddExPicker === 'workout' && activeWorkout) {
      const prev = previousMap[exerciseId] || [];
      const count = Math.max(3, prev.length || 3);
      const sets = Array.from({ length: count }, (_, idx) => ({
        id: `set_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        weight: prev[idx]?.weight ?? '',
        reps: prev[idx]?.reps ?? '',
        type: 'N',
        done: false,
      }));
      setActiveWorkout((w) => ({ ...w, exercises: [...w.exercises, { exerciseId, note: '', sets }] }));
    } else if (showAddExPicker === 'template' && editingTpl) {
      setEditingTpl((t) => ({ ...t, exercises: [...t.exercises, { exerciseId, defaultSets: 3 }] }));
    }
    setShowAddExPicker(false);
  };

  const finishWorkout = () => {
    if (!activeWorkout) return;
    // Detect PRs against historical best 1RM
    const historicalBest = {};
    state.workouts.forEach((w) => {
      (w.exercises || []).forEach((ex) => {
        (ex.sets || []).forEach((st) => {
          const score = est1RM(st.weight, st.reps);
          if (score > (historicalBest[ex.exerciseId] || 0)) historicalBest[ex.exerciseId] = score;
        });
      });
    });

    const cleanedExercises = activeWorkout.exercises
      .map((ex) => ({
        ...ex,
        sets: ex.sets
          .filter((st) => st.done || (st.weight !== '' && st.reps !== ''))
          .map((st) => ({ ...st, weight: Number(st.weight) || 0, reps: Number(st.reps) || 0, done: true })),
      }))
      .filter((ex) => ex.sets.length > 0);

    if (cleanedExercises.length === 0) {
      if (window.confirm('No completed sets yet. Discard this workout?')) {
        setActiveWorkout(null);
        setRestSec(0);
        setFocusedField(null);
      }
      return;
    }

    const prs = [];
    cleanedExercises.forEach((ex) => {
      let bestToday = 0;
      let bestSet = null;
      ex.sets.forEach((st) => {
        const sc = est1RM(st.weight, st.reps);
        if (sc > bestToday) { bestToday = sc; bestSet = st; }
      });
      if (bestToday > (historicalBest[ex.exerciseId] || 0) && bestToday > 0) {
        prs.push({ name: exById[ex.exerciseId]?.name || ex.exerciseId, weight: bestSet.weight, reps: bestSet.reps, e1rm: bestToday });
      }
    });

    const finalWorkout = {
      id: activeWorkout.id,
      name: activeWorkout.name.trim() || 'Workout',
      templateId: activeWorkout.templateId,
      date: Date.now(),
      durationSec: Math.max(60, elapsedSec),
      exercises: cleanedExercises,
    };

    setState((s) => ({ ...s, workouts: [finalWorkout, ...s.workouts] }));
    setCompletedSummary({ workout: finalWorkout, prs, volume: calcWorkoutVolume(finalWorkout), sets: calcWorkoutSets(finalWorkout) });
    setActiveWorkout(null);
    setRestSec(0);
    setShowRestOverlay(false);
    setFocusedField(null);
  };

  // ---------- Analytics & Weekly Assessment ----------
  const overviewStats = useMemo(() => {
    const now = Date.now();
    const weekAgo = now - 7 * 86400000;
    const prevWeekAgo = now - 14 * 86400000;
    const totalVol = state.workouts.reduce((s, w) => s + calcWorkoutVolume(w), 0);
    const totalSets = state.workouts.reduce((s, w) => s + calcWorkoutSets(w), 0);
    const thisWeek = state.workouts.filter((w) => w.date >= weekAgo);
    const lastWeek = state.workouts.filter((w) => w.date >= prevWeekAgo && w.date < weekAgo);
    const thisWeekVol = thisWeek.reduce((s, w) => s + calcWorkoutVolume(w), 0);
    const lastWeekVol = lastWeek.reduce((s, w) => s + calcWorkoutVolume(w), 0);

    // Weekly volume bars for last 4 weeks
    const weekBars = [3, 2, 1, 0].map((wkIdx) => {
      const end = now - wkIdx * 7 * 86400000;
      const start = end - 7 * 86400000;
      const vol = state.workouts.filter((w) => w.date >= start && w.date < end).reduce((s, w) => s + calcWorkoutVolume(w), 0);
      return { label: wkIdx === 0 ? 'This Wk' : `${wkIdx}w ago`, value: Math.round(vol) };
    });

    // Muscle distribution this week (fallback to all-time if none this week)
    const source = thisWeek.length > 0 ? thisWeek : state.workouts.slice(0, 6);
    const catCounts = {};
    source.forEach((w) => {
      (w.exercises || []).forEach((ex) => {
        const cat = exById[ex.exerciseId]?.category || 'Other';
        catCounts[cat] = (catCounts[cat] || 0) + (ex.sets || []).length;
      });
    });
    const muscleDist = Object.entries(catCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);

    // Compute unique weeks active streak
    const activeWeeks = new Set(state.workouts.map((w) => Math.floor((now - w.date) / (7 * 86400000))));
    let streak = 0;
    while (activeWeeks.has(streak)) streak++;

    return { totalVol, totalSets, thisWeekCount: thisWeek.length, thisWeekVol, lastWeekVol, weekBars, muscleDist, streak };
  }, [state.workouts, exById]);

  // Day-by-day comparison data
  const dayCompareData = useMemo(() => {
    return [...sortedWorkouts]
      .slice(0, 8)
      .reverse()
      .map((w) => ({
        label: fmtDateShort(w.date),
        value: compareMetric === 'volume' ? Math.round(calcWorkoutVolume(w)) : compareMetric === 'sets' ? calcWorkoutSets(w) : Math.round((w.durationSec || 0) / 60),
      }));
  }, [sortedWorkouts, compareMetric]);

  const filteredExercises = useMemo(() => {
    const q = exSearch.trim().toLowerCase();
    return allExercises.filter((e) => {
      const catOk = exCat === 'All' || e.category === exCat;
      const qOk = !q || e.name.toLowerCase().includes(q) || e.category.toLowerCase().includes(q) || e.equipment.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [allExercises, exSearch, exCat]);

  // ---------- Import / Export ----------
  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `strongtrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCSV = () => {
    const rows = [['Date', 'Workout', 'Exercise', 'Set', 'Type', `Weight (${state.unit})`, 'Reps']];
    sortedWorkouts.forEach((w) => {
      (w.exercises || []).forEach((ex) => {
        (ex.sets || []).forEach((st, idx) => {
          rows.push([new Date(w.date).toISOString().slice(0, 10), `"${w.name}"`, `"${exById[ex.exerciseId]?.name || ex.exerciseId}"`, idx + 1, st.type || 'N', st.weight, st.reps]);
        });
      });
    });
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `strongtrack-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && Array.isArray(parsed.workouts) && Array.isArray(parsed.templates)) {
          setState((prev) => ({ ...prev, ...parsed }));
          alert('Backup restored successfully!');
        } else {
          alert('Invalid StrongTrack backup file.');
        }
      } catch {
        alert('Could not read JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // ---------- Helper Components ----------
  const pillStripStyle = {
    display: 'flex',
    gap: 8,
    overflowX: 'auto',
    paddingBottom: 4,
    scrollbarWidth: 'none',
    WebkitOverflowScrolling: 'touch',
  };

  const inputStyle = {
    background: T.glassWell,
    border: `1px solid ${T.border}`,
    borderRadius: 10,
    color: T.text,
    padding: '9px 10px',
    fontSize: 14,
    fontWeight: 600,
    outline: 'none',
    width: '100%',
  };

  const primaryBtn = {
    background: 'linear-gradient(135deg, #FF6A2B 0%, #FF4500 100%)',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: 14,
    padding: '13px 16px',
    fontSize: 15,
    fontWeight: 800,
    cursor: 'pointer',
    boxShadow: '0 8px 20px rgba(255,92,26,0.34), inset 0 1px 0 rgba(255,255,255,0.32)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  };

  const secondaryBtn = {
    background: T.glassWell,
    color: T.text,
    border: `1px solid ${T.border}`,
    borderRadius: 12,
    padding: '10px 14px',
    fontSize: 13,
    fontWeight: 700,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  };

  // ---------- RENDER ----------
  const sortedBW = useMemo(() => [...state.bodyWeights].sort((a, b) => b.date - a.date), [state.bodyWeights]);
  const latestBW = sortedBW[0];
  const prevBW = sortedBW[1];
  const bwDelta = latestBW && prevBW ? Math.round((latestBW.weight - prevBW.weight) * 10) / 10 : 0;

  const wA = sortedWorkouts.find((w) => w.id === compareA) || sortedWorkouts[0];
  const wB = sortedWorkouts.find((w) => w.id === compareB) || sortedWorkouts[1];

  return (
    <div
      style={{
        minHeight: '100dvh',
        backgroundColor: T.bg,
        backgroundImage: T.mesh,
        backgroundAttachment: 'fixed',
        color: T.text,
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif',
        WebkitFontSmoothing: 'antialiased',
        paddingBottom: 110,
      }}
    >
      <style>{`
        * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        ::-webkit-scrollbar { display: none; }
        input[type=number]::-webkit-inner-spin-button, input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
      `}</style>

      {/* Main Centered Mobile Shell */}
      <div style={{ maxWidth: 480, margin: '0 auto', padding: 'max(18px, env(safe-area-inset-top)) 16px 24px' }}>
        {/* ================= WORKOUT TAB ================= */}
        {tab === 'workout' && !activeWorkout && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: T.accent, letterSpacing: '0.08em', textTransform: 'uppercase' }}>StrongTrack</div>
                <h1 style={{ margin: '2px 0 0', fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em' }}>Start Workout</h1>
              </div>
              <button
                type="button"
                onClick={() => startRest(state.defaultRest)}
                style={{ ...secondaryBtn, borderRadius: 999, padding: '8px 12px' }}
              >
                <Icon name="timer" size={16} color={T.accent} />
                <span>{restSec > 0 ? fmtDuration(restSec) : 'Rest'}</span>
              </button>
            </div>

            {/* Quick Start Card */}
            <div style={cardStyle}>
              <div style={{ fontSize: 12, fontWeight: 700, color: T.muted, marginBottom: 10, paddingLeft: 2 }}>QUICK START</div>
              <button type="button" onClick={() => startWorkoutFromTemplate(null)} style={{ ...primaryBtn, width: '100%', borderRadius: 12 }}>
                <Icon name="plus" size={18} color="#fff" strokeWidth={2.5} />
                <span>Start an Empty Workout</span>
              </button>
            </div>

            {/* Templates Section */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2px' }}>
                <span style={{ fontSize: 16, fontWeight: 800 }}>My Templates ({state.templates.length})</span>
                <button
                  type="button"
                  onClick={() => setEditingTpl({ id: `tpl_${Date.now()}`, name: '', note: '', exercises: [], isNew: true })}
                  style={{ ...secondaryBtn, padding: '7px 12px', borderRadius: 10, color: T.accent }}
                >
                  <Icon name="plus" size={14} color={T.accent} />
                  <span>Template</span>
                </button>
              </div>

              {/* Clean 2-Column Template Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
                {state.templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setPreviewTpl(tpl)}
                    style={{
                      ...cardStyle,
                      textAlign: 'left',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      minHeight: 132,
                      color: T.text,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4, lineHeight: 1.25 }}>{tpl.name}</div>
                      <div style={{ fontSize: 11, color: T.muted, lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {tpl.exercises.map((e) => exById[e.exerciseId]?.name || e.exerciseId).join(', ') || 'No exercises yet'}
                      </div>
                    </div>
                    <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: T.accent }}>{tpl.exercises.length} exercises</span>
                      <Icon name="chevronRight" size={15} color={T.muted} />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Weekly Snapshot */}
            <div style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 800 }}>This Week</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: T.emerald }}>{overviewStats.thisWeekCount} / {state.weeklyGoal} workouts</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                {[
                  ['Volume', `${(overviewStats.thisWeekVol / 1000).toFixed(1)}k ${state.unit}`],
                  ['All-Time', `${state.workouts.length} logs`],
                  ['Streak', `${overviewStats.streak} wk`],
                ].map(([lbl, val]) => (
                  <div key={lbl} style={{ background: T.glassWell, borderRadius: 10, padding: '10px 8px', textAlign: 'center', border: `1px solid ${T.border}` }}>
                    <div style={{ fontSize: 14, fontWeight: 800 }}>{val}</div>
                    <div style={{ fontSize: 10, color: T.muted, marginTop: 2 }}>{lbl}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= HISTORY TAB (3 SEGMENTS) ================= */}
        {tab === 'history' && !activeWorkout && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em' }}>History</h1>
              <button type="button" onClick={() => setShowPastLogModal(true)} style={{ ...secondaryBtn, color: T.accent, borderRadius: 12, padding: '8px 12px' }}>
                <Icon name="plus" size={15} color={T.accent} />
                <span>Log Past</span>
              </button>
            </div>

            {/* Concentric Segmented Control: outer R=14, pad=4 -> active pill R=10 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4, padding: 4, borderRadius: 14, background: T.glassWell, border: `1px solid ${T.border}` }}>
              {[['log', 'Log'], ['compare', 'Compare'], ['overview', 'Overview']].map(([k, lbl]) => {
                const act = historySeg === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setHistorySeg(k)}
                    style={{
                      padding: '9px 6px',
                      borderRadius: 10,
                      border: 'none',
                      background: act ? T.glassStrong : 'transparent',
                      color: act ? T.text : T.muted,
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: act ? '0 3px 10px rgba(0,0,0,0.22)' : 'none',
                    }}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>

            {/* Segment 1: LOG */}
            {historySeg === 'log' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {sortedWorkouts.length === 0 && (
                  <div style={{ ...cardStyle, textAlign: 'center', padding: 30, color: T.muted }}>No workouts logged yet.</div>
                )}
                {sortedWorkouts.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setInspectWorkout(w)}
                    style={{ ...cardStyle, textAlign: 'left', cursor: 'pointer', color: T.text }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 16, fontWeight: 800 }}>{w.name}</span>
                      <span style={{ fontSize: 12, color: T.muted }}>{fmtDateFull(w.date)}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 14, fontSize: 12, color: T.muted, marginBottom: 8 }}>
                      <span>⏱ {fmtDuration(w.durationSec)}</span>
                      <span>🏋️ {Math.round(calcWorkoutVolume(w)).toLocaleString()} {state.unit}</span>
                      <span>✓ {calcWorkoutSets(w)} sets</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {(w.exercises || []).slice(0, 4).map((ex, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                          <span style={{ color: T.text, opacity: 0.9 }}>{ex.sets.length} × {exById[ex.exerciseId]?.name || ex.exerciseId}</span>
                          <span style={{ color: T.muted, fontWeight: 600 }}>
                            {ex.sets[0] ? `${ex.sets[0].weight}${state.unit} × ${ex.sets[0].reps}` : ''}
                          </span>
                        </div>
                      ))}
                      {(w.exercises || []).length > 4 && <div style={{ fontSize: 11, color: T.accent, marginTop: 2 }}>+{w.exercises.length - 4} more exercises</div>}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Segment 2: COMPARE */}
            {historySeg === 'compare' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={cardStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: 15, fontWeight: 800 }}>Day-by-Day Chart</span>
                    <div style={{ display: 'flex', gap: 4, padding: 3, borderRadius: 10, background: T.glassWell }}>
                      {[['volume', 'Vol'], ['sets', 'Sets'], ['duration', 'Min']].map(([k, l]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setCompareMetric(k)}
                          style={{
                            padding: '4px 9px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 700,
                            background: compareMetric === k ? T.accent : 'transparent',
                            color: compareMetric === k ? '#fff' : T.muted,
                          }}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                  <SimpleBarChart data={dayCompareData} accent={T.accent} textColor={T.text} mutedColor={T.muted} unit={compareMetric === 'duration' ? 'm' : ''} />
                </div>

                {/* Side-by-Side 2-Day Comparator */}
                <div style={cardStyle}>
                  <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 10 }}>Side-by-Side Day Comparison</div>
                  {sortedWorkouts.length < 2 ? (
                    <div style={{ fontSize: 13, color: T.muted }}>Log at least 2 workouts to compare days.</div>
                  ) : (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                        <select value={wA?.id || ''} onChange={(e) => setCompareA(e.target.value)} style={inputStyle}>
                          {sortedWorkouts.map((w) => <option key={w.id} value={w.id}>{fmtDateShort(w.date)} • {w.name}</option>)}
                        </select>
                        <select value={wB?.id || ''} onChange={(e) => setCompareB(e.target.value)} style={inputStyle}>
                          {sortedWorkouts.map((w) => <option key={w.id} value={w.id}>{fmtDateShort(w.date)} • {w.name}</option>)}
                        </select>
                      </div>
                      {wA && wB && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {[
                            ['Total Volume', `${Math.round(calcWorkoutVolume(wA)).toLocaleString()} ${state.unit}`, `${Math.round(calcWorkoutVolume(wB)).toLocaleString()} ${state.unit}`, calcWorkoutVolume(wA) - calcWorkoutVolume(wB)],
                            ['Completed Sets', `${calcWorkoutSets(wA)}`, `${calcWorkoutSets(wB)}`, calcWorkoutSets(wA) - calcWorkoutSets(wB)],
                            ['Duration', fmtDuration(wA.durationSec), fmtDuration(wB.durationSec), (wA.durationSec || 0) - (wB.durationSec || 0)],
                          ].map(([lbl, aVal, bVal, diff]) => (
                            <div key={lbl} style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', background: T.glassWell, borderRadius: 10, padding: '10px 12px', gap: 8 }}>
                              <div style={{ fontWeight: 800, fontSize: 14, color: diff >= 0 ? T.emerald : T.text }}>{aVal}</div>
                              <div style={{ fontSize: 11, color: T.muted, textAlign: 'center', fontWeight: 700 }}>{lbl}</div>
                              <div style={{ fontWeight: 800, fontSize: 14, textAlign: 'right', color: diff < 0 ? T.emerald : T.text }}>{bVal}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Segment 3: OVERVIEW TILL DATE & WEEKLY ASSESSMENT */}
            {historySeg === 'overview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={cardStyle}>
                  <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 10 }}>Overview Till Date</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                    {[
                      ['Total Workouts', state.workouts.length, T.accent],
                      ['Total Volume', `${(overviewStats.totalVol / 1000).toFixed(1)}k ${state.unit}`, T.emerald],
                      ['Total Sets', overviewStats.totalSets.toLocaleString(), T.text],
                      ['Active Streak', `${overviewStats.streak} Weeks`, '#FBBF24'],
                    ].map(([lbl, val, col]) => (
                      <div key={lbl} style={{ background: T.glassWell, borderRadius: 10, padding: 12, border: `1px solid ${T.border}` }}>
                        <div style={{ fontSize: 20, fontWeight: 800, color: col }}>{val}</div>
                        <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{lbl}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={cardStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: 15, fontWeight: 800 }}>Weekly Assessment</span>
                    <span style={{
                      padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 800,
                      background: overviewStats.thisWeekVol >= overviewStats.lastWeekVol ? T.emeraldSoft : T.accentSoft,
                      color: overviewStats.thisWeekVol >= overviewStats.lastWeekVol ? T.emerald : T.accent,
                    }}>
                      {overviewStats.lastWeekVol > 0
                        ? `${overviewStats.thisWeekVol >= overviewStats.lastWeekVol ? '+' : ''}${Math.round(((overviewStats.thisWeekVol - overviewStats.lastWeekVol) / overviewStats.lastWeekVol) * 100)}% vs last wk`
                        : `${overviewStats.thisWeekCount}/${state.weeklyGoal} goal`}
                    </span>
                  </div>
                  <SimpleBarChart data={overviewStats.weekBars} accent={T.emerald} textColor={T.text} mutedColor={T.muted} />
                </div>

                <div style={cardStyle}>
                  <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 10 }}>Muscle Group Balance (Sets)</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {overviewStats.muscleDist.map(([cat, count]) => {
                      const maxC = overviewStats.muscleDist[0]?.[1] || 1;
                      return (
                        <div key={cat}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                            <span style={{ fontWeight: 700 }}>{cat}</span>
                            <span style={{ color: T.muted }}>{count} sets</span>
                          </div>
                          <div style={{ height: 8, borderRadius: 999, background: T.glassWell, overflow: 'hidden' }}>
                            <div style={{ width: `${(count / maxC) * 100}%`, height: '100%', borderRadius: 999, background: 'linear-gradient(90deg, #FF5C1A, #FF8A5B)' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= EXERCISES TAB ================= */}
        {tab === 'exercises' && !activeWorkout && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em' }}>Exercises</h1>
              <button type="button" onClick={() => setShowCustomExModal(true)} style={{ ...secondaryBtn, color: T.accent, borderRadius: 12, padding: '8px 12px' }}>
                <Icon name="plus" size={15} color={T.accent} />
                <span>Custom</span>
              </button>
            </div>

            <div style={{ position: 'relative' }}>
              <input
                value={exSearch}
                onChange={(e) => setExSearch(e.target.value)}
                placeholder={`Search ${allExercises.length} exercises...`}
                style={{ ...inputStyle, borderRadius: 14, padding: '12px 14px 12px 38px', background: T.glass }}
              />
              <div style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
                <Icon name="search" size={16} color={T.muted} />
              </div>
            </div>

            {/* Non-wrapping Horizontal Category Pills */}
            <div style={pillStripStyle}>
              {CATEGORIES.map((c) => {
                const act = exCat === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setExCat(c)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 999,
                      border: act ? `1px solid ${T.accent}` : `1px solid ${T.border}`,
                      background: act ? T.accent : T.glass,
                      color: act ? '#fff' : T.muted,
                      fontSize: 12,
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      cursor: 'pointer',
                    }}
                  >
                    {c}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredExercises.map((ex) => {
                const prev = previousMap[ex.id]?.[0];
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => { setDetailExercise(ex); setDetailTab('3d'); }}
                    style={{ ...cardStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', cursor: 'pointer', textAlign: 'left', color: T.text }}
                  >
                    <div style={{ minWidth: 0, paddingRight: 10 }}>
                      <div style={{ fontSize: 14, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ex.name}</div>
                      <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>
                        {ex.category} • {ex.equipment}{prev ? ` • Last: ${prev.weight}${state.unit}×${prev.reps}` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <span style={{ padding: '4px 8px', borderRadius: 8, background: T.accentSoft, color: T.accent, fontSize: 10, fontWeight: 800 }}>3D</span>
                      <Icon name="chevronRight" size={16} color={T.muted} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= MEASURE TAB ================= */}
        {tab === 'measure' && !activeWorkout && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em' }}>Measure</h1>

            <div style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: T.muted }}>BODY WEIGHT</div>
                  <div style={{ fontSize: 34, fontWeight: 800, marginTop: 2 }}>
                    {latestBW ? `${latestBW.weight}` : '--'} <span style={{ fontSize: 16, color: T.muted }}>{state.unit}</span>
                  </div>
                </div>
                {latestBW && prevBW && (
                  <span style={{ padding: '5px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: bwDelta <= 0 ? T.emeraldSoft : T.accentSoft, color: bwDelta <= 0 ? T.emerald : T.accent }}>
                    {bwDelta > 0 ? `+${bwDelta}` : bwDelta} {state.unit}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="number"
                  step="0.1"
                  value={bwInput}
                  onChange={(e) => setBwInput(e.target.value)}
                  placeholder={`Log weight (${state.unit})`}
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = parseFloat(bwInput);
                    if (!val || val <= 0) return;
                    setState((s) => ({ ...s, bodyWeights: [{ id: `bw_${Date.now()}`, date: Date.now(), weight: Math.round(val * 10) / 10 }, ...s.bodyWeights] }));
                    setBwInput('');
                  }}
                  style={{ ...primaryBtn, borderRadius: 10, padding: '10px 18px', flexShrink: 0 }}
                >
                  Log
                </button>
              </div>
            </div>

            <div style={cardStyle}>
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 8 }}>Body Weight Trend</div>
              <SimpleLineChart
                data={[...sortedBW].slice(0, 10).reverse().map((b) => ({ label: fmtDateShort(b.date), value: b.weight }))}
                accent={T.accent}
                textColor={T.text}
                mutedColor={T.muted}
                unit=""
              />
            </div>

            <div style={cardStyle}>
              <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 10 }}>Entries</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {sortedBW.map((b) => (
                  <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 10, background: T.glassWell }}>
                    <span style={{ fontSize: 13, color: T.muted }}>{fmtDateFull(b.date)}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontSize: 14, fontWeight: 800 }}>{b.weight} {state.unit}</span>
                      <button
                        type="button"
                        onClick={() => setState((s) => ({ ...s, bodyWeights: s.bodyWeights.filter((x) => x.id !== b.id) }))}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
                      >
                        <Icon name="trash" size={14} color={T.muted} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= PROFILE TAB ================= */}
        {tab === 'profile' && !activeWorkout && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em' }}>Profile</h1>

            <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 52, height: 52, borderRadius: 16, background: 'linear-gradient(135deg, #FF5C1A, #FF8A5B)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 20, color: '#fff' }}>
                  {(state.userName || 'A')[0].toUpperCase()}
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>{state.userName || 'Athlete'}</div>
                  <div style={{ fontSize: 12, color: T.muted }}>{state.workouts.length} workouts • StrongTrack v1.0</div>
                </div>
              </div>
              {/* Weekly Goal Ring */}
              <div style={{ position: 'relative', width: 54, height: 54 }}>
                <svg width="54" height="54" viewBox="0 0 54 54">
                  <circle cx="27" cy="27" r="22" fill="none" stroke={T.border} strokeWidth="5" />
                  <circle
                    cx="27" cy="27" r="22" fill="none" stroke={T.emerald} strokeWidth="5" strokeLinecap="round"
                    strokeDasharray={`${Math.min(1, overviewStats.thisWeekCount / Math.max(1, state.weeklyGoal)) * 138.2} 138.2`}
                    transform="rotate(-90 27 27)"
                  />
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>
                  {overviewStats.thisWeekCount}/{state.weeklyGoal}
                </div>
              </div>
            </div>

            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: T.muted }}>PREFERENCES</div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>Appearance</span>
                <div style={{ display: 'flex', gap: 4, padding: 3, borderRadius: 10, background: T.glassWell }}>
                  {[['dark', 'Obsidian'], ['light', 'Chalk']].map(([k, l]) => (
                    <button key={k} type="button" onClick={() => setState((s) => ({ ...s, theme: k }))} style={{ padding: '6px 12px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, background: state.theme === k ? T.accent : 'transparent', color: state.theme === k ? '#fff' : T.muted }}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>Weight Units</span>
                <div style={{ display: 'flex', gap: 4, padding: 3, borderRadius: 10, background: T.glassWell }}>
                  {['kg', 'lb'].map((u) => (
                    <button key={u} type="button" onClick={() => setState((s) => ({ ...s, unit: u }))} style={{ padding: '6px 14px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, background: state.unit === u ? T.accent : 'transparent', color: state.unit === u ? '#fff' : T.muted }}>
                      {u.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>Default Rest Timer</span>
                <select value={state.defaultRest} onChange={(e) => setState((s) => ({ ...s, defaultRest: Number(e.target.value) }))} style={{ ...inputStyle, width: 110, padding: '7px 10px' }}>
                  {[45, 60, 90, 120, 150, 180].map((s) => <option key={s} value={s}>{s}s</option>)}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>Weekly Goal</span>
                <select value={state.weeklyGoal} onChange={(e) => setState((s) => ({ ...s, weeklyGoal: Number(e.target.value) }))} style={{ ...inputStyle, width: 110, padding: '7px 10px' }}>
                  {[2, 3, 4, 5, 6, 7].map((g) => <option key={g} value={g}>{g} days</option>)}
                </select>
              </div>
            </div>

            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: T.muted, marginBottom: 2 }}>DATA & BACKUP</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button type="button" onClick={exportJSON} style={secondaryBtn}>Export JSON</button>
                <button type="button" onClick={exportCSV} style={secondaryBtn}>Export CSV</button>
              </div>
              <label style={{ ...secondaryBtn, width: '100%' }}>
                Import JSON Backup
                <input type="file" accept="application/json" onChange={importJSON} style={{ display: 'none' }} />
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Clear workout history & start fresh? Templates stay intact.')) {
                      setState((s) => ({ ...s, workouts: [], bodyWeights: [] }));
                    }
                  }}
                  style={{ ...secondaryBtn, color: T.danger }}
                >
                  Start Fresh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Restore demo workouts and starter templates?')) {
                      setState(createSeedState());
                    }
                  }}
                  style={secondaryBtn}
                >
                  Load Demo Data
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= ACTIVE WORKOUT SCREEN ================= */}
        {activeWorkout && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: focusedField ? 90 : 20 }}>
            {/* Extra-Large Gym-Floor Hero Timer Card */}
            <div style={{ ...cardStyle, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <input
                  value={activeWorkout.name}
                  onChange={(e) => setActiveWorkout((w) => ({ ...w, name: e.target.value }))}
                  style={{ background: 'transparent', border: 'none', color: T.text, fontSize: 18, fontWeight: 800, outline: 'none', width: '65%' }}
                />
                <button
                  type="button"
                  onClick={finishWorkout}
                  style={{ padding: '8px 16px', borderRadius: 10, border: 'none', background: T.emerald, color: '#fff', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}
                >
                  Finish
                </button>
              </div>

              {/* 44px Bold Tabular Elapsed Timer */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: T.glassWell, borderRadius: 12, padding: '12px 14px', border: `1px solid ${T.border}` }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: T.muted, letterSpacing: '0.08em' }}>ELAPSED TIME</div>
                  <div style={{ fontSize: 42, fontWeight: 900, fontVariantNumeric: 'tabular-nums', lineHeight: 1.05, color: timerPaused ? T.muted : T.text }}>
                    {fmtDuration(elapsedSec)}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => setTimerPaused((p) => !p)}
                    style={{ ...secondaryBtn, padding: '8px 12px', borderRadius: 10 }}
                  >
                    <Icon name={timerPaused ? 'play' : 'pause'} size={14} color={T.accent} />
                    <span>{timerPaused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => (restSec > 0 ? setShowRestOverlay(true) : startRest(state.defaultRest))}
                    style={{ ...secondaryBtn, padding: '8px 12px', borderRadius: 10, borderColor: restSec > 0 ? T.accent : T.border, color: restSec > 0 ? T.accent : T.text }}
                  >
                    <Icon name="timer" size={14} color={T.accent} />
                    <span>{restSec > 0 ? fmtDuration(restSec) : `${state.defaultRest}s`}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Exercise Cards */}
            {activeWorkout.exercises.map((ex, exIdx) => {
              const info = exById[ex.exerciseId] || { id: ex.exerciseId, name: ex.exerciseId, rig: 'bench', primary: [], secondary: [], cues: [], mistakes: [] };
              const prevSets = previousMap[ex.exerciseId] || [];

              return (
                <div key={`${ex.exerciseId}_${exIdx}`} style={cardStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <div style={{ fontSize: 15, fontWeight: 800, color: T.accent, flex: 1, minWidth: 0 }}>{info.name}</div>
                    <button
                      type="button"
                      onClick={() => { setDetailExercise(info); setDetailTab('3d'); }}
                      style={{ padding: '6px 10px', borderRadius: 10, border: `1px solid rgba(255,92,26,0.4)`, background: T.accentSoft, color: T.accent, fontSize: 11, fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}
                    >
                      <Icon name="cube" size={13} color={T.accent} />
                      <span>3D Form</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExMenuIdx(exMenuIdx === exIdx ? null : exIdx)}
                      style={{ width: 32, height: 30, borderRadius: 10, border: `1px solid ${T.border}`, background: T.glassWell, color: T.muted, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                    >
                      <Icon name="more" size={15} color={T.muted} />
                    </button>
                  </div>

                  {/* Clean Overflow Menu */}
                  {exMenuIdx === exIdx && (
                    <div style={{ display: 'flex', gap: 6, marginBottom: 10, padding: 6, borderRadius: 10, background: T.glassWell }}>
                      <button
                        type="button"
                        onClick={() => {
                          const n = window.prompt('Exercise note:', ex.note || '');
                          if (n !== null) {
                            setActiveWorkout((w) => ({ ...w, exercises: w.exercises.map((e, i) => (i === exIdx ? { ...e, note: n } : e)) }));
                          }
                          setExMenuIdx(null);
                        }}
                        style={{ ...secondaryBtn, flex: 1, padding: '7px 8px', fontSize: 12 }}
                      >
                        Add Note
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveWorkout((w) => ({ ...w, exercises: w.exercises.filter((_, i) => i !== exIdx) }));
                          setExMenuIdx(null);
                        }}
                        style={{ ...secondaryBtn, flex: 1, padding: '7px 8px', fontSize: 12, color: T.danger }}
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  {ex.note && <div style={{ fontSize: 12, color: T.muted, marginBottom: 8, padding: '6px 10px', borderRadius: 8, background: T.glassWell }}>{ex.note}</div>}

                  {/* Strict 5-Column Aligned Header */}
                  <div style={{ display: 'grid', gridTemplateColumns: '34px 1fr 68px 58px 36px', gap: 6, alignItems: 'center', padding: '0 2px 6px', fontSize: 10, fontWeight: 800, color: T.muted, letterSpacing: '0.06em' }}>
                    <span style={{ textAlign: 'center' }}>SET</span>
                    <span style={{ textAlign: 'center' }}>PREVIOUS</span>
                    <span style={{ textAlign: 'center' }}>{state.unit.toUpperCase()}</span>
                    <span style={{ textAlign: 'center' }}>REPS</span>
                    <span style={{ textAlign: 'center' }}>✓</span>
                  </div>

                  {/* Set Rows */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {ex.sets.map((st, setIdx) => {
                      const prev = prevSets[setIdx];
                      const isFocused = focusedField?.exIdx === exIdx && focusedField?.setIdx === setIdx;
                      const badgeColor = st.type === 'W' ? '#F59E0B' : st.type === 'D' ? '#38BDF8' : st.type === 'F' ? '#EF4444' : T.text;
                      return (
                        <div
                          key={st.id}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '34px 1fr 68px 58px 36px',
                            gap: 6,
                            alignItems: 'center',
                            padding: 4,
                            borderRadius: 12,
                            background: st.done ? T.emeraldSoft : isFocused ? T.accentSoft : 'transparent',
                            transition: 'background 150ms',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => cycleSetType(exIdx, setIdx)}
                            title="Tap to change set type (Normal / Warm-up / Drop / Failure)"
                            style={{
                              height: 34, borderRadius: 8, border: `1px solid ${T.border}`, background: T.glassWell,
                              color: badgeColor, fontSize: 12, fontWeight: 800, cursor: 'pointer',
                            }}
                          >
                            {st.type === 'N' ? setIdx + 1 : st.type}
                          </button>

                          <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 600, color: T.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {prev ? `${prev.weight} × ${prev.reps}` : '—'}
                          </div>

                          <input
                            type="number"
                            inputMode="decimal"
                            value={st.weight}
                            placeholder={prev ? String(prev.weight) : '0'}
                            onFocus={() => setFocusedField({ exIdx, setIdx })}
                            onChange={(e) => updateSetField(exIdx, setIdx, 'weight', e.target.value)}
                            style={{ ...inputStyle, height: 34, padding: '0 6px', textAlign: 'center', borderRadius: 8, borderColor: isFocused ? T.accent : T.border }}
                          />

                          <input
                            type="number"
                            inputMode="numeric"
                            value={st.reps}
                            placeholder={prev ? String(prev.reps) : '0'}
                            onChange={(e) => updateSetField(exIdx, setIdx, 'reps', e.target.value)}
                            style={{ ...inputStyle, height: 34, padding: '0 6px', textAlign: 'center', borderRadius: 8 }}
                          />

                          <button
                            type="button"
                            onClick={() => toggleSetDone(exIdx, setIdx)}
                            style={{
                              height: 34, borderRadius: 8, border: 'none', cursor: 'pointer',
                              background: st.done ? T.emerald : T.glassWell,
                              color: st.done ? '#fff' : T.muted,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}
                          >
                            <Icon name="check" size={16} color={st.done ? '#fff' : T.muted} strokeWidth={2.8} />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <button type="button" onClick={() => addSetToActive(exIdx)} style={{ ...secondaryBtn, flex: 1, padding: '9px', borderRadius: 10 }}>
                      + Add Set
                    </button>
                    {ex.sets.length > 1 && (
                      <button type="button" onClick={() => removeSetFromActive(exIdx, ex.sets.length - 1)} style={{ ...secondaryBtn, padding: '9px 12px', borderRadius: 10, color: T.muted }}>
                        - Set
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            <button type="button" onClick={() => setShowAddExPicker('workout')} style={{ ...secondaryBtn, width: '100%', padding: 14, borderRadius: 14, color: T.accent, borderColor: 'rgba(255,92,26,0.35)' }}>
              <Icon name="plus" size={17} color={T.accent} />
              <span>Add Exercise</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (window.confirm('Cancel and discard this active workout?')) {
                  setActiveWorkout(null);
                  setRestSec(0);
                  setFocusedField(null);
                }
              }}
              style={{ ...secondaryBtn, width: '100%', padding: 12, borderRadius: 14, color: T.danger }}
            >
              Cancel Workout
            </button>
          </div>
        )}
      </div>

      {/* ================= CONTEXTUAL SMART QUICK-ADJUST BAR ================= */}
      {activeWorkout && focusedField && (() => {
        const curEx = activeWorkout.exercises[focusedField.exIdx];
        const curSet = curEx?.sets[focusedField.setIdx];
        if (!curSet) return null;
        const prevSet = (previousMap[curEx.exerciseId] || [])[focusedField.setIdx];
        const adjust = (delta) => {
          const next = Math.max(0, Math.round(((Number(curSet.weight) || 0) + delta) * 100) / 100);
          updateSetField(focusedField.exIdx, focusedField.setIdx, 'weight', next);
        };
        return (
          <div
            style={{
              position: 'fixed',
              left: 12,
              right: 12,
              bottom: 'max(14px, env(safe-area-inset-bottom))',
              maxWidth: 460,
              margin: '0 auto',
              background: T.glassStrong,
              backdropFilter: 'blur(28px) saturate(200%)',
              WebkitBackdropFilter: 'blur(28px) saturate(200%)',
              border: `1px solid ${T.border}`,
              boxShadow: '0 14px 36px rgba(0,0,0,0.55)',
              borderRadius: 18,
              padding: 8,
              zIndex: 60,
              display: 'flex',
              gap: 6,
              overflowX: 'auto',
            }}
          >
            {[-5, -2.5, 2.5, 5].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => adjust(d)}
                style={{ padding: '9px 11px', borderRadius: 10, border: `1px solid ${T.border}`, background: T.glassWell, color: d > 0 ? T.emerald : T.text, fontSize: 12, fontWeight: 800, cursor: 'pointer', flexShrink: 0 }}
              >
                {d > 0 ? `+${d}` : d}
              </button>
            ))}
            {prevSet && (
              <button
                type="button"
                onClick={() => {
                  updateSetField(focusedField.exIdx, focusedField.setIdx, 'weight', prevSet.weight);
                  updateSetField(focusedField.exIdx, focusedField.setIdx, 'reps', prevSet.reps);
                }}
                style={{ padding: '9px 11px', borderRadius: 10, border: 'none', background: T.accentSoft, color: T.accent, fontSize: 12, fontWeight: 800, cursor: 'pointer', flexShrink: 0 }}
              >
                Match
              </button>
            )}
            <button
              type="button"
              onClick={() => setPlateWeight(Number(curSet.weight) || (state.unit === 'kg' ? 60 : 135))}
              style={{ padding: '9px 11px', borderRadius: 10, border: `1px solid ${T.border}`, background: T.glassWell, color: T.text, fontSize: 12, fontWeight: 800, cursor: 'pointer', flexShrink: 0 }}
            >
              Plates
            </button>
            <button
              type="button"
              onClick={() => setFocusedField(null)}
              style={{ padding: '9px 12px', borderRadius: 10, border: 'none', background: T.accent, color: '#fff', fontSize: 12, fontWeight: 800, cursor: 'pointer', flexShrink: 0, marginLeft: 'auto' }}
            >
              Done
            </button>
          </div>
        );
      })()}

      {/* ================= FLOATING LIQUID GLASS BOTTOM NAV (CONCENTRIC 30px / 5px -> 25px) ================= */}
      {!activeWorkout && (
        <nav
          style={{
            position: 'fixed',
            left: 14,
            right: 14,
            bottom: 'max(14px, env(safe-area-inset-bottom))',
            maxWidth: 448,
            margin: '0 auto',
            background: T.glassStrong,
            backdropFilter: 'blur(30px) saturate(200%)',
            WebkitBackdropFilter: 'blur(30px) saturate(200%)',
            border: `1px solid ${T.border}`,
            boxShadow: `${T.shadow}, ${T.specular}`,
            borderRadius: 30,
            padding: 5,
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            gap: 4,
            zIndex: 40,
          }}
        >
          {[
            ['profile', 'Profile', 'user'],
            ['history', 'History', 'clock'],
            ['workout', 'Workout', 'plus'],
            ['exercises', 'Exercises', 'dumbbell'],
            ['measure', 'Measure', 'ruler'],
          ].map(([k, lbl, icon]) => {
            const active = tab === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                style={{
                  borderRadius: 25,
                  border: 'none',
                  padding: '8px 4px',
                  background: active ? (isDark ? 'rgba(255,92,26,0.20)' : 'rgba(255,92,26,0.14)') : 'transparent',
                  boxShadow: active ? 'inset 0 1px 0 rgba(255,255,255,0.22)' : 'none',
                  color: active ? T.accent : T.muted,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  cursor: 'pointer',
                }}
              >
                <Icon name={icon} size={19} color={active ? T.accent : T.muted} strokeWidth={active ? 2.4 : 1.9} />
                <span style={{ fontSize: 10, fontWeight: active ? 800 : 600, whiteSpace: 'nowrap' }}>{lbl}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* ================= TEMPLATE PREVIEW SHEET ================= */}
      {previewTpl && (
        <ModalSheet title={previewTpl.name} onClose={() => setPreviewTpl(null)} T={T}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {previewTpl.exercises.map((te, i) => {
                const ex = exById[te.exerciseId];
                const prev = previousMap[te.exerciseId]?.[0];
                return (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 12, background: T.glassWell }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{te.defaultSets} × {ex?.name || te.exerciseId}</div>
                      <div style={{ fontSize: 11, color: T.muted }}>{ex?.category || ''}</div>
                    </div>
                    <span style={{ fontSize: 12, color: T.muted, fontWeight: 700 }}>{prev ? `${prev.weight}${state.unit}×${prev.reps}` : 'New'}</span>
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={() => startWorkoutFromTemplate(previewTpl)} style={{ ...primaryBtn, width: '100%' }}>
              Start Workout
            </button>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <button type="button" onClick={() => { setEditingTpl({ ...previewTpl, exercises: [...previewTpl.exercises] }); setPreviewTpl(null); }} style={secondaryBtn}>Edit</button>
              <button
                type="button"
                onClick={() => {
                  const copy = { ...previewTpl, id: `tpl_${Date.now()}`, name: `${previewTpl.name} Copy` };
                  setState((s) => ({ ...s, templates: [...s.templates, copy] }));
                  setPreviewTpl(null);
                }}
                style={secondaryBtn}
              >
                Duplicate
              </button>
              <button
                type="button"
                onClick={() => {
                  setState((s) => ({ ...s, templates: s.templates.filter((t) => t.id !== previewTpl.id) }));
                  setPreviewTpl(null);
                }}
                style={{ ...secondaryBtn, color: T.danger }}
              >
                Delete
              </button>
            </div>
          </div>
        </ModalSheet>
      )}

      {/* ================= TEMPLATE EDITOR SHEET ================= */}
      {editingTpl && (
        <ModalSheet title={editingTpl.isNew ? 'New Template' : 'Edit Template'} onClose={() => setEditingTpl(null)} T={T}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              value={editingTpl.name}
              onChange={(e) => setEditingTpl((t) => ({ ...t, name: e.target.value }))}
              placeholder="Template name (e.g. Upper Body 1)"
              style={inputStyle}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {editingTpl.exercises.map((te, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 10, background: T.glassWell, gap: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, flex: 1 }}>{exById[te.exerciseId]?.name || te.exerciseId}</span>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={te.defaultSets}
                    onChange={(e) => setEditingTpl((t) => ({ ...t, exercises: t.exercises.map((x, i) => (i === idx ? { ...x, defaultSets: Math.max(1, Number(e.target.value) || 1) } : x)) }))}
                    style={{ ...inputStyle, width: 52, textAlign: 'center', padding: '5px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setEditingTpl((t) => ({ ...t, exercises: t.exercises.filter((_, i) => i !== idx) }))}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
                  >
                    <Icon name="trash" size={15} color={T.danger} />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setShowAddExPicker('template')} style={{ ...secondaryBtn, color: T.accent }}>
              + Add Exercise
            </button>
            <button
              type="button"
              onClick={() => {
                if (!editingTpl.name.trim()) return alert('Enter a template name.');
                const clean = { id: editingTpl.id, name: editingTpl.name.trim(), note: editingTpl.note || '', exercises: editingTpl.exercises };
                setState((s) => ({
                  ...s,
                  templates: editingTpl.isNew ? [...s.templates, clean] : s.templates.map((t) => (t.id === clean.id ? clean : t)),
                }));
                setEditingTpl(null);
              }}
              style={primaryBtn}
            >
              Save Template
            </button>
          </div>
        </ModalSheet>
      )}

      {/* ================= ADD EXERCISE PICKER SHEET ================= */}
      {showAddExPicker && (
        <ModalSheet title="Add Exercise" onClose={() => setShowAddExPicker(false)} T={T}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input value={exSearch} onChange={(e) => setExSearch(e.target.value)} placeholder="Search exercises..." style={inputStyle} />
            <div style={pillStripStyle}>
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setExCat(c)}
                  style={{
                    padding: '6px 12px', borderRadius: 999, border: 'none', whiteSpace: 'nowrap', flexShrink: 0, cursor: 'pointer', fontSize: 11, fontWeight: 700,
                    background: exCat === c ? T.accent : T.glassWell, color: exCat === c ? '#fff' : T.muted,
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
            <div style={{ maxHeight: 340, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {filteredExercises.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => addExerciseToTarget(ex.id)}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 12px', borderRadius: 12, background: T.glassWell, border: `1px solid ${T.border}`, color: T.text, cursor: 'pointer', textAlign: 'left' }}
                >
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{ex.name}</div>
                    <div style={{ fontSize: 11, color: T.muted }}>{ex.category} • {ex.equipment}</div>
                  </div>
                  <Icon name="plus" size={16} color={T.accent} />
                </button>
              ))}
            </div>
          </div>
        </ModalSheet>
      )}

      {/* ================= EXERCISE DETAIL SHEET (3D FORM | HISTORY | CHARTS | RECORDS) ================= */}
      {detailExercise && (() => {
        const exHistory = sortedWorkouts
          .map((w) => {
            const found = (w.exercises || []).find((e) => e.exerciseId === detailExercise.id);
            return found ? { date: w.date, workoutName: w.name, sets: found.sets } : null;
          })
          .filter(Boolean);

        const chartPts = [...exHistory].reverse().map((h) => ({
          label: fmtDateShort(h.date),
          value: Math.max(...h.sets.map((s) => est1RM(s.weight, s.reps)), 0),
        }));

        const maxWeight = Math.max(0, ...exHistory.flatMap((h) => h.sets.map((s) => Number(s.weight) || 0)));
        const max1RM = Math.max(0, ...exHistory.flatMap((h) => h.sets.map((s) => est1RM(s.weight, s.reps))));
        const maxSetVol = Math.max(0, ...exHistory.flatMap((h) => h.sets.map((s) => (Number(s.weight) || 0) * (Number(s.reps) || 0))));

        return (
          <ModalSheet title={detailExercise.name} onClose={() => setDetailExercise(null)} T={T}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, padding: 4, borderRadius: 14, background: T.glassWell }}>
                {[['3d', '3D Form'], ['history', 'History'], ['charts', 'Charts'], ['records', 'PRs']].map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setDetailTab(k)}
                    style={{
                      padding: '8px 4px', borderRadius: 10, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
                      background: detailTab === k ? T.accent : 'transparent',
                      color: detailTab === k ? '#fff' : T.muted,
                    }}
                  >
                    {l}
                  </button>
                ))}
              </div>

              {detailTab === '3d' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <Exercise3DViewer exercise={detailExercise} isDark={isDark} />
                  <div style={{ background: T.glassWell, borderRadius: 14, padding: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: T.emerald, marginBottom: 6 }}>FORM CUES</div>
                    {(detailExercise.cues || []).map((c, i) => (
                      <div key={i} style={{ fontSize: 12.5, lineHeight: 1.5, marginBottom: 4 }}>{i + 1}. {c}</div>
                    ))}
                    <div style={{ fontSize: 12, fontWeight: 800, color: T.danger, marginTop: 10, marginBottom: 4 }}>AVOID</div>
                    {(detailExercise.mistakes || []).map((m, i) => (
                      <div key={i} style={{ fontSize: 12, color: T.muted, lineHeight: 1.45 }}>• {m}</div>
                    ))}
                  </div>
                </div>
              )}

              {detailTab === 'history' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {exHistory.length === 0 && <div style={{ padding: 20, textAlign: 'center', color: T.muted, fontSize: 13 }}>No sets logged yet for this exercise.</div>}
                  {exHistory.map((h, i) => (
                    <div key={i} style={{ background: T.glassWell, borderRadius: 12, padding: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 800 }}>{h.workoutName}</span>
                        <span style={{ fontSize: 11, color: T.muted }}>{fmtDateFull(h.date)}</span>
                      </div>
                      {h.sets.map((s, si) => (
                        <div key={si} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '2px 0' }}>
                          <span style={{ color: T.muted }}>Set {si + 1}</span>
                          <span style={{ fontWeight: 700 }}>{s.weight} {state.unit} × {s.reps} reps</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {detailTab === 'charts' && (
                <div style={{ background: T.glassWell, borderRadius: 14, padding: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>Estimated 1RM Progression ({state.unit})</div>
                  <SimpleLineChart data={chartPts} accent={T.accent} textColor={T.text} mutedColor={T.muted} />
                </div>
              )}

              {detailTab === 'records' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
                  {[
                    ['Best Estimated 1RM', `${max1RM} ${state.unit}`],
                    ['Heaviest Weight', `${maxWeight} ${state.unit}`],
                    ['Best Single-Set Volume', `${maxSetVol} ${state.unit}`],
                  ].map(([lbl, val]) => (
                    <div key={lbl} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderRadius: 12, background: T.glassWell }}>
                      <span style={{ fontSize: 13, color: T.muted, fontWeight: 600 }}>{lbl}</span>
                      <span style={{ fontSize: 16, fontWeight: 800, color: T.accent }}>{val}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </ModalSheet>
        );
      })()}

      {/* ================= BARBELL PLATE CALCULATOR MODAL ================= */}
      {plateWeight !== null && (() => {
        const { bar, perSide, remainder } = computePlates(plateWeight, state.unit);
        return (
          <ModalSheet title="Barbell Plate Calculator" onClose={() => setPlateWeight(null)} T={T}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="number"
                  step="2.5"
                  value={plateWeight}
                  onChange={(e) => setPlateWeight(Number(e.target.value) || 0)}
                  style={{ ...inputStyle, fontSize: 20, textAlign: 'center' }}
                />
                <span style={{ fontWeight: 800, color: T.muted }}>{state.unit}</span>
              </div>

              {/* Visual Barbell Half */}
              <div style={{ background: T.glassWell, borderRadius: 14, padding: '20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 110 }}>
                <div style={{ width: 50, height: 10, background: '#94A3B8', borderRadius: 4 }} />
                <div style={{ width: 8, height: 24, background: '#64748B', borderRadius: 2 }} />
                {perSide.length === 0 ? (
                  <span style={{ fontSize: 12, color: T.muted, marginLeft: 8 }}>Empty Bar ({bar} {state.unit})</span>
                ) : (
                  perSide.map((p, i) => (
                    <div
                      key={i}
                      style={{
                        width: 20,
                        height: Math.max(38, Math.min(82, 34 + p * (state.unit === 'kg' ? 1.8 : 1.0))),
                        borderRadius: 5,
                        background: PLATE_COLORS[p] || T.accent,
                        color: p === 5 ? '#0F172A' : '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 9,
                        fontWeight: 900,
                      }}
                    >
                      {p}
                    </div>
                  ))
                )}
                <div style={{ width: 22, height: 10, background: '#94A3B8', borderRadius: 4 }} />
              </div>

              <div style={{ fontSize: 13, color: T.muted, textAlign: 'center' }}>
                Bar: <strong style={{ color: T.text }}>{bar} {state.unit}</strong> • Per Side:{' '}
                <strong style={{ color: T.accent }}>{perSide.length ? perSide.join(' + ') : 'None'}</strong>
                {remainder > 0 && ` (unmatched: ${remainder} ${state.unit})`}
              </div>
            </div>
          </ModalSheet>
        );
      })()}

      {/* ================= FULL-SCREEN REST TIMER OVERLAY ================= */}
      {showRestOverlay && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 90,
            background: 'rgba(9,11,15,0.88)',
            backdropFilter: 'blur(26px)', WebkitBackdropFilter: 'blur(26px)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 800, color: T.accent, letterSpacing: '0.12em', marginBottom: 18 }}>REST TIMER</div>
          <div style={{ position: 'relative', width: 240, height: 240, marginBottom: 24 }}>
            <svg width="240" height="240" viewBox="0 0 240 240">
              <circle cx="120" cy="120" r="106" fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="10" />
              <circle
                cx="120" cy="120" r="106" fill="none" stroke={T.accent} strokeWidth="10" strokeLinecap="round"
                strokeDasharray={`${(restTotal > 0 ? restSec / restTotal : 0) * 666} 666`}
                transform="rotate(-90 120 120)"
              />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ fontSize: 58, fontWeight: 900, fontVariantNumeric: 'tabular-nums', color: '#FFFFFF' }}>{fmtDuration(restSec)}</div>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>of {fmtDuration(restTotal)}</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
            <button type="button" onClick={() => setRestSec((s) => Math.max(0, s - 15))} style={{ ...secondaryBtn, padding: '12px 20px', color: '#fff', background: 'rgba(255,255,255,0.10)' }}>-15s</button>
            <button type="button" onClick={() => { setRestSec((s) => s + 15); setRestTotal((t) => Math.max(t, restSec + 15)); }} style={{ ...secondaryBtn, padding: '12px 20px', color: '#fff', background: 'rgba(255,255,255,0.10)' }}>+15s</button>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 26 }}>
            {[60, 90, 120, 180].map((sec) => (
              <button key={sec} type="button" onClick={() => startRest(sec)} style={{ padding: '8px 13px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.14)', background: 'rgba(255,255,255,0.06)', color: '#E2E8F0', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                {sec}s
              </button>
            ))}
          </div>

          <button type="button" onClick={() => setShowRestOverlay(false)} style={{ ...primaryBtn, minWidth: 200 }}>
            Back to Workout
          </button>
        </div>
      )}

      {/* ================= WORKOUT INSPECT SHEET ================= */}
      {inspectWorkout && (
        <ModalSheet title={inspectWorkout.name} onClose={() => setInspectWorkout(null)} T={T}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 12, color: T.muted }}>{fmtDateFull(inspectWorkout.date)} • {fmtDuration(inspectWorkout.durationSec)} • {Math.round(calcWorkoutVolume(inspectWorkout)).toLocaleString()} {state.unit}</div>
            <CoachPanel workout={inspectWorkout} allWorkouts={state.workouts} exById={exById} unit={state.unit} T={T} autoRun={false} />
            {(inspectWorkout.exercises || []).map((ex, i) => (
              <div key={i} style={{ background: T.glassWell, borderRadius: 12, padding: 12 }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: T.accent, marginBottom: 6 }}>{exById[ex.exerciseId]?.name || ex.exerciseId}</div>
                {(ex.sets || []).map((st, si) => (
                  <div key={si} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '2px 0' }}>
                    <span style={{ color: T.muted }}>Set {si + 1}</span>
                    <span style={{ fontWeight: 700 }}>{st.weight} {state.unit} × {st.reps}</span>
                  </div>
                ))}
              </div>
            ))}
            
            
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Delete this workout from history?')) {
                  setState((s) => ({ ...s, workouts: s.workouts.filter((w) => w.id !== inspectWorkout.id) }));
                  setInspectWorkout(null);
                }
              }}
              style={{ ...secondaryBtn, color: T.danger }}
            >
              Delete Workout
            </button>
          </div>
        </ModalSheet>
      )}

      {/* ================= WORKOUT COMPLETE SUMMARY MODAL ================= */}
      {completedSummary && (
        <ModalSheet title="Workout Complete!" onClose={() => setCompletedSummary(null)} T={T}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'center' }}>
            <div style={{ margin: '4px auto 0', width: 58, height: 58, borderRadius: 18, background: T.emeraldSoft, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="trophy" size={30} color={T.emerald} />
            </div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{completedSummary.workout.name}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[
                ['Duration', fmtDuration(completedSummary.workout.durationSec)],
                ['Volume', `${Math.round(completedSummary.volume).toLocaleString()} ${state.unit}`],
                ['Sets', completedSummary.sets],
              ].map(([l, v]) => (
                <div key={l} style={{ background: T.glassWell, borderRadius: 10, padding: 10 }}>
                  <div style={{ fontSize: 15, fontWeight: 800 }}>{v}</div>
                  <div style={{ fontSize: 10, color: T.muted }}>{l}</div>
                </div>
              ))}
            </div>
            {completedSummary.prs.length > 0 && (
              <div style={{ background: T.accentSoft, border: '1px solid rgba(255,92,26,0.4)', borderRadius: 14, padding: 12, textAlign: 'left' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: T.accent, marginBottom: 6 }}>NEW PERSONAL RECORDS ({completedSummary.prs.length})</div>
                {completedSummary.prs.map((p, i) => (
                  <div key={i} style={{ fontSize: 13, fontWeight: 700, marginBottom: 3 }}>
                    🏆 {p.name}: {p.weight}{state.unit} × {p.reps} (e1RM {p.e1rm})
                  </div>
                ))}
              </div>
            )}
            <CoachPanel workout={completedSummary.workout} allWorkouts={state.workouts} exById={exById} unit={state.unit} T={T} autoRun={true} />
            <button type="button" onClick={() => setCompletedSummary(null)} style={primaryBtn}>Done</button>
          </div>
        </ModalSheet>
      )}

      {/* ================= QUICK LOG PAST WORKOUT MODAL ================= */}
      {showPastLogModal && (
        <PastWorkoutModal
          templates={state.templates}
          exById={exById}
          unit={state.unit}
          T={T}
          inputStyle={inputStyle}
          primaryBtn={primaryBtn}
          onClose={() => setShowPastLogModal(false)}
          onSave={(w) => {
            setState((s) => ({ ...s, workouts: [w, ...s.workouts] }));
            setShowPastLogModal(false);
          }}
        />
      )}

      {/* ================= CUSTOM EXERCISE MODAL ================= */}
      {showCustomExModal && (
        <CustomExerciseModal
          T={T}
          inputStyle={inputStyle}
          primaryBtn={primaryBtn}
          onClose={() => setShowCustomExModal(false)}
          onSave={(ex) => {
            setState((s) => ({ ...s, customExercises: [ex, ...s.customExercises] }));
            setShowCustomExModal(false);
          }}
        />
      )}
    </div>
  );
}

// ---------- Reusable Liquid Glass Bottom Sheet ----------
function ModalSheet({ title, onClose, T, children }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 80,
        background: 'rgba(0,0,0,0.60)',
        backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 480,
          maxHeight: '88dvh',
          overflowY: 'auto',
          background: T.glassStrong,
          backdropFilter: 'blur(30px) saturate(190%)',
          WebkitBackdropFilter: 'blur(30px) saturate(190%)',
          borderTop: `1px solid ${T.border}`,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          padding: '16px 16px max(24px, env(safe-area-inset-bottom))',
          boxShadow: '0 -12px 40px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ width: 38, height: 4, borderRadius: 99, background: T.muted, opacity: 0.35, margin: '0 auto 12px' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: T.text }}>{title}</h2>
          <button type="button" onClick={onClose} style={{ width: 30, height: 30, borderRadius: 99, border: 'none', background: T.glassWell, color: T.text, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <Icon name="x" size={16} color={T.text} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PastWorkoutModal({ templates, unit, T, inputStyle, primaryBtn, onClose, onSave }) {
  const [name, setName] = useState(templates[0]?.name || 'Upper Body 1');
  const [dateStr, setDateStr] = useState(new Date().toISOString().slice(0, 10));
  const [mins, setMins] = useState(55);
  const [tplId, setTplId] = useState(templates[0]?.id || '');
  const [avgW, setAvgW] = useState(60);

  return (
    <ModalSheet title="Log Past Workout" onClose={onClose} T={T}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <label style={{ fontSize: 12, color: T.muted }}>
          Workout Name
          <input value={name} onChange={(e) => setName(e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <label style={{ fontSize: 12, color: T.muted }}>
            Date
            <input type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
          </label>
          <label style={{ fontSize: 12, color: T.muted }}>
            Duration (min)
            <input type="number" value={mins} onChange={(e) => setMins(Number(e.target.value) || 30)} style={{ ...inputStyle, marginTop: 4 }} />
          </label>
        </div>
        <label style={{ fontSize: 12, color: T.muted }}>
          Template Exercises
          <select value={tplId} onChange={(e) => { setTplId(e.target.value); const f = templates.find((t) => t.id === e.target.value); if (f) setName(f.name); }} style={{ ...inputStyle, marginTop: 4 }}>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label style={{ fontSize: 12, color: T.muted }}>
          Working Weight Estimate ({unit})
          <input type="number" value={avgW} onChange={(e) => setAvgW(Number(e.target.value) || 0)} style={{ ...inputStyle, marginTop: 4 }} />
        </label>
        <button
          type="button"
          onClick={() => {
            const tpl = templates.find((t) => t.id === tplId) || templates[0];
            const exercises = (tpl?.exercises || [{ exerciseId: 'bench_bar', defaultSets: 3 }]).map((te) => ({
              exerciseId: te.exerciseId,
              note: '',
              sets: Array.from({ length: te.defaultSets || 3 }, (_, idx) => ({ id: `ps_${idx}_${Date.now()}`, weight: avgW, reps: 8, type: 'N', done: true })),
            }));
            onSave({
              id: `w_${Date.now()}`,
              name: name.trim() || 'Workout',
              templateId: tpl?.id || null,
              date: new Date(`${dateStr}T12:00:00`).getTime(),
              durationSec: Math.max(60, mins * 60),
              exercises,
            });
          }}
          style={{ ...primaryBtn, marginTop: 4 }}
        >
          Save Past Workout
        </button>
      </div>
    </ModalSheet>
  );
}

function CustomExerciseModal({ T, inputStyle, primaryBtn, onClose, onSave }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Chest');
  const [equipment, setEquipment] = useState('Dumbbell');

  return (
    <ModalSheet title="New Custom Exercise" onClose={onClose} T={T}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Exercise name" style={inputStyle} />
        <select value={category} onChange={(e) => setCategory(e.target.value)} style={inputStyle}>
          {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={equipment} onChange={(e) => setEquipment(e.target.value)} style={inputStyle}>
          {['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Kettlebell'].map((eq) => <option key={eq} value={eq}>{eq}</option>)}
        </select>
        <button
          type="button"
          onClick={() => {
            if (!name.trim()) return alert('Enter an exercise name.');
            const rigMap = { Chest: 'bench_db', Back: 'row', Shoulders: 'ohp_db', Biceps: 'curl', Triceps: 'tricep', Legs: 'squat', Core: 'plank', 'Full Body': 'deadlift', Cardio: 'calf' };
            onSave({
              id: `custom_${Date.now()}`,
              name: name.trim(),
              category,
              equipment,
              rig: rigMap[category] || 'bench_db',
              primary: [category],
              secondary: [],
              cues: ['Control both lifting and lowering phases', 'Maintain steady breathing and full range of motion'],
              mistakes: ['Using excessive momentum', 'Shortening range of motion'],
            });
          }}
          style={primaryBtn}
        >
          Create Exercise
        </button>
      </div>
    </ModalSheet>
  );
}
