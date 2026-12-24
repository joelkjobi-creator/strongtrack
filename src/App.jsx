import React, { useState, useEffect, useRef, useMemo } from 'react';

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
  ['jump_rope', 'Jump Rope', 'Cardio', 'Bodyweight', 'calf', ['Calves'], ['Forearms', 'Core'], ['Ju', 'Cable', 'lateralRaise'],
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
