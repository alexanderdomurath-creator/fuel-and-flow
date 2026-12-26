// ============================================================
// SPORT-TAB: Flexible Workout-Erfassung, Vorlagen & RepCount-Import
// Nutzt globale Helfer aus app.js (state, saveState, render, openModal, ...)
// ============================================================

function _spT(key, params) { return typeof t === 'function' ? t(key, params) : key; }
function getSportMonthName(idx, fmt) {
  try {
    const loc = typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE';
    return new Intl.DateTimeFormat(loc, { month: fmt || 'long' }).format(new Date(2024, idx, 15));
  } catch (_) {
    return SPORT_MONTH_NAMES[idx] || String(idx + 1);
  }
}
const MUSCLE_GROUPS = [
  { id: 'Back',      labelKey: 'sp.muscle.Back',      label: 'Rücken',     color: '#06b6d4' },
  { id: 'Chest',     labelKey: 'sp.muscle.Chest',     label: 'Brust',      color: '#0ea5e9' },
  { id: 'Legs',      labelKey: 'sp.muscle.Legs',      label: 'Beine',      color: '#06b6d4' },
  { id: 'Shoulders', labelKey: 'sp.muscle.Shoulders', label: 'Schultern',  color: '#a855f7' },
  { id: 'Triceps',   labelKey: 'sp.muscle.Triceps',   label: 'Trizeps',    color: '#fb7185' },
  { id: 'Biceps',    labelKey: 'sp.muscle.Biceps',    label: 'Bizeps',     color: '#6366f1' },
  { id: 'Abs',       labelKey: 'sp.muscle.Abs',       label: 'Bauch/Core', color: '#14b8a6' },
  { id: 'Other',     labelKey: 'sp.muscle.Other',     label: 'Sonstige',   color: '#64748b' }
];

// Konsolidierter Standard-Übungskatalog (einheitliche Namen & Muskelgruppen)
const EXERCISE_CATALOG = [
  // Rücken
  { name: 'Klimmzüge', category: 'Back' },
  { name: 'Klimmzüge (Ringe)', category: 'Back' },
  { name: 'Klimmzüge (Neutralgriff)', category: 'Back' },
  { name: 'Klimmzüge (Untergriff)', category: 'Back' },
  { name: 'Klimmzüge (Kommando)', category: 'Back' },
  { name: 'Klimmzüge (False Grip)', category: 'Back' },
  { name: 'Klimmzüge (Explosiv)', category: 'Back' },
  { name: 'Muscle-ups', category: 'Back' },
  { name: 'Ring Muscle-ups', category: 'Back' },
  { name: 'Kurzhantel-Rudern', category: 'Back' },
  { name: 'Langhantel-Rudern', category: 'Back' },
  { name: 'Ring-Rudern', category: 'Back' },
  { name: 'Archer Rows', category: 'Back' },
  { name: 'Rudern', category: 'Back' },
  { name: 'Rudern (Maschine)', category: 'Back' },
  { name: 'Rudern (Kabel)', category: 'Back' },
  { name: 'Rudern (Bauchlage)', category: 'Back' },
  { name: 'Rudern (Unterstützt)', category: 'Back' },
  { name: 'Latzug', category: 'Back' },
  { name: 'Kreuzheben', category: 'Back' },
  { name: 'Kreuzheben (Trap Bar)', category: 'Back' },
  { name: 'Hyperextensions', category: 'Back' },
  { name: 'Back Leg Extensions', category: 'Back' },
  { name: 'Reverse Butterfly', category: 'Back' },
  { name: 'Überzüge (Pullover)', category: 'Back' },
  { name: 'Power Cleans', category: 'Back' },

  // Brust
  { name: 'Bankdrücken', category: 'Chest' },
  { name: 'Kurzhantel-Bankdrücken', category: 'Chest' },
  { name: 'Schrägbankdrücken', category: 'Chest' },
  { name: 'Schrägbankdrücken (Maschine)', category: 'Chest' },
  { name: 'Brustpresse', category: 'Chest' },
  { name: 'Liegestütze', category: 'Chest' },
  { name: 'Liegestütze (Eng)', category: 'Chest' },
  { name: 'Liegestütze (Einarmig)', category: 'Chest' },
  { name: 'Liegestütze (Explosiv)', category: 'Chest' },
  { name: 'Ring-Liegestütze', category: 'Chest' },
  { name: 'Ring-Liegestütze + Rollout', category: 'Chest' },
  { name: 'Star Push-ups', category: 'Chest' },
  { name: 'Cable Crossovers', category: 'Chest' },
  { name: 'Kurzhantel-Fliegende', category: 'Chest' },
  { name: 'Butterfly (Maschine)', category: 'Chest' },
  { name: 'Ring-Fliegende', category: 'Chest' },

  // Beine
  { name: 'Kniebeugen', category: 'Legs' },
  { name: 'Frontkniebeugen', category: 'Legs' },
  { name: 'Frontkniebeugen (Kettlebell)', category: 'Legs' },
  { name: 'Goblet Squats', category: 'Legs' },
  { name: 'Pistol Squats', category: 'Legs' },
  { name: 'Bulgarian Split Squats', category: 'Legs' },
  { name: 'Hackenschmidt-Kniebeuge', category: 'Legs' },
  { name: 'Beinpresse', category: 'Legs' },
  { name: 'Rumänisches Kreuzheben', category: 'Legs' },
  { name: 'Einbeiniges Kreuzheben', category: 'Legs' },
  { name: 'Einbeiniges Kreuzheben (Sprung)', category: 'Legs' },
  { name: 'Beinbeuger', category: 'Legs' },
  { name: 'Nordic Curls', category: 'Legs' },
  { name: 'Beinstrecker', category: 'Legs' },
  { name: 'Hip Thrusts', category: 'Legs' },
  { name: 'Hip Thrusts (Einbeinig)', category: 'Legs' },
  { name: 'Ausfallschritte', category: 'Legs' },
  { name: 'Wadenheben', category: 'Legs' },
  { name: 'Wandsitz Wadenheben', category: 'Legs' },
  { name: 'Box Jumps', category: 'Legs' },
  { name: 'Seilspringen (Single Under)', category: 'Legs' },

  // Schultern
  { name: 'Kurzhantel-Schulterdrücken', category: 'Shoulders' },
  { name: 'Langhantel-Schulterdrücken', category: 'Shoulders' },
  { name: 'Schulterdrücken (Sitzend)', category: 'Shoulders' },
  { name: 'Schulterdrücken (Maschine)', category: 'Shoulders' },
  { name: 'Pike Push-ups', category: 'Shoulders' },
  { name: 'Pike Push-ups (Ringe)', category: 'Shoulders' },
  { name: 'Seitheben', category: 'Shoulders' },
  { name: 'Vorgebeugtes Seitheben', category: 'Shoulders' },
  { name: 'Face Pulls', category: 'Shoulders' },
  { name: 'Außenrotation (Sitzend)', category: 'Shoulders' },
  { name: 'Planche (Tuck)', category: 'Shoulders' },
  { name: 'Seated Dips (Einarmig)', category: 'Shoulders' },
  { name: 'Shoulder Walk (Einarmig)', category: 'Shoulders' },

  // Trizeps
  { name: 'Dips', category: 'Triceps' },
  { name: 'Ring Dips', category: 'Triceps' },
  { name: 'Bank-Dips', category: 'Triceps' },
  { name: 'L-Sit Dips', category: 'Triceps' },
  { name: 'Pseudo Planche Push-ups (PPPU)', category: 'Triceps' },
  { name: 'Trizeps-Drücken (Kabel)', category: 'Triceps' },
  { name: 'Trizeps-Strecken', category: 'Triceps' },

  // Bizeps
  { name: 'Bizeps 21s', category: 'Biceps' },
  { name: 'Scott-Curls', category: 'Biceps' },
  { name: 'Kurzhantel-Curls', category: 'Biceps' },
  { name: 'Kabel-Curls', category: 'Biceps' },
  { name: 'Ring-Curls', category: 'Biceps' },

  // Bauch / Core
  { name: 'Ring Rollouts', category: 'Abs' },
  { name: 'Hollow Body Hold', category: 'Abs', timed: true },
  { name: 'Beinheben', category: 'Abs' },
  { name: 'Ring Pallof Press', category: 'Abs' },
  { name: 'Pallof Press', category: 'Abs' },
  { name: 'Back Lever (Tuck)', category: 'Abs', timed: true },
  { name: 'Front Lever (Adv. Tuck)', category: 'Abs', timed: true },
  { name: 'Windshield Wiper (Stange)', category: 'Abs' },
  { name: 'Windshield Wiper (Angewinkelt)', category: 'Abs' },
  { name: 'Dragon Flags', category: 'Abs' },
  { name: 'Plank', category: 'Abs', timed: true },
  { name: 'Side Plank', category: 'Abs', timed: true },
  { name: 'Plank Hip Taps', category: 'Abs' },
  { name: 'Plank Push-Outs', category: 'Abs' },
  { name: 'Toes to Bar', category: 'Abs' },
  { name: 'Reverse Crunches', category: 'Abs' },
  { name: 'Schräge Crunches', category: 'Abs' },
  { name: 'Ring L-Sit', category: 'Abs', timed: true },
  { name: 'Straight Arm Frog Stand', category: 'Abs', timed: true },
  { name: 'Radfahrer', category: 'Abs' },
  { name: 'Bergsteiger', category: 'Abs' },
  { name: 'Bauchbeugen', category: 'Abs' },
  { name: 'Leg Pulls', category: 'Abs' },
  { name: 'Scissors (Kurzhantel)', category: 'Abs' },
  { name: 'Hollow Ball Throws', category: 'Abs' }
];

// Alias-Mapping zur Vereinheitlichung (RepCount DE/EN, Schreibweisen, Tippfehler)
const EXERCISE_ALIASES = {
  // Rücken
  'pull up':                        { name: 'Klimmzüge', category: 'Back' },
  'pull-up':                        { name: 'Klimmzüge', category: 'Back' },
  'pull ups':                       { name: 'Klimmzüge', category: 'Back' },
  'pull-ups':                       { name: 'Klimmzüge', category: 'Back' },
  'pullup':                         { name: 'Klimmzüge', category: 'Back' },
  'pullups':                        { name: 'Klimmzüge', category: 'Back' },
  'klimmzug':                       { name: 'Klimmzüge', category: 'Back' },
  'klimmzüge ringe':                { name: 'Klimmzüge (Ringe)', category: 'Back' },
  'klimmzug (neutralgriff)':        { name: 'Klimmzüge (Neutralgriff)', category: 'Back' },
  'chin up':                        { name: 'Klimmzüge (Untergriff)', category: 'Back' },
  'chin ups':                       { name: 'Klimmzüge (Untergriff)', category: 'Back' },
  'chin-up':                        { name: 'Klimmzüge (Untergriff)', category: 'Back' },
  'chin-ups':                       { name: 'Klimmzüge (Untergriff)', category: 'Back' },
  'klimmzug kommando':              { name: 'Klimmzüge (Kommando)', category: 'Back' },
  'klimmzug false grip':            { name: 'Klimmzüge (False Grip)', category: 'Back' },
  'klimmzug explosiv':              { name: 'Klimmzüge (Explosiv)', category: 'Back' },
  'muscle ups':                     { name: 'Muscle-ups', category: 'Back' },
  'ring muscle up':                 { name: 'Ring Muscle-ups', category: 'Back' },
  'muscle ups rings':               { name: 'Ring Muscle-ups', category: 'Back' },
  'rows dumbbell':                  { name: 'Kurzhantel-Rudern', category: 'Back' },
  'dumbbell row':                   { name: 'Kurzhantel-Rudern', category: 'Back' },
  'dumbbell rows':                  { name: 'Kurzhantel-Rudern', category: 'Back' },
  'rows barbell':                   { name: 'Langhantel-Rudern', category: 'Back' },
  'rudern (langhantel)':            { name: 'Langhantel-Rudern', category: 'Back' },
  'rudern ringe':                   { name: 'Ring-Rudern', category: 'Back' },
  'rudern frei':                    { name: 'Rudern', category: 'Back' },
  'rows machine':                   { name: 'Rudern (Maschine)', category: 'Back' },
  'iso lateral dy row':             { name: 'Rudern (Maschine)', category: 'Back' },
  'iso lateral high row':           { name: 'Rudern (Maschine)', category: 'Back' },
  'rows assisted':                  { name: 'Rudern (Unterstützt)', category: 'Back' },
  'rudern (auf dem bauch)':         { name: 'Rudern (Bauchlage)', category: 'Back' },
  'latzug maschine':                { name: 'Latzug', category: 'Back' },
  'pulldowns':                      { name: 'Latzug', category: 'Back' },
  'latzug divergierend':            { name: 'Latzug', category: 'Back' },
  'iso lateral front lat pull down':{ name: 'Latzug', category: 'Back' },
  'deadlift':                       { name: 'Kreuzheben', category: 'Back' },
  'deadlifts':                      { name: 'Kreuzheben', category: 'Back' },
  'deadlifts cage bar':             { name: 'Kreuzheben (Trap Bar)', category: 'Back' },
  'back leg extensions':            { name: 'Back Leg Extensions', category: 'Back' },
  'reverse butterfly':              { name: 'Reverse Butterfly', category: 'Back' },
  'pull over':                      { name: 'Überzüge (Pullover)', category: 'Back' },
  'power cleans':                   { name: 'Power Cleans', category: 'Back' },

  // Brust
  'bench press':                    { name: 'Bankdrücken', category: 'Chest' },
  'dumbbell press':                 { name: 'Kurzhantel-Bankdrücken', category: 'Chest' },
  'bench press schräg':             { name: 'Schrägbankdrücken', category: 'Chest' },
  'bankdrücken schräg maschine':    { name: 'Schrägbankdrücken (Maschine)', category: 'Chest' },
  'lateral incline press':          { name: 'Schrägbankdrücken (Maschine)', category: 'Chest' },
  'iso lateral horizontal bench press': { name: 'Brustpresse', category: 'Chest' },
  'ring push ups':                  { name: 'Ring-Liegestütze', category: 'Chest' },
  'ring pushups rollouts':          { name: 'Ring-Liegestütze + Rollout', category: 'Chest' },
  'pushups narrow':                 { name: 'Liegestütze (Eng)', category: 'Chest' },
  'push up one armed':              { name: 'Liegestütze (Einarmig)', category: 'Chest' },
  'one armed pushup':               { name: 'Liegestütze (Einarmig)', category: 'Chest' },
  'power push ups':                 { name: 'Liegestütze (Explosiv)', category: 'Chest' },
  'star push up':                   { name: 'Star Push-ups', category: 'Chest' },
  'dumbbell flies':                 { name: 'Kurzhantel-Fliegende', category: 'Chest' },
  'fliegende maschine':             { name: 'Butterfly (Maschine)', category: 'Chest' },
  'butterfly kombi machine':        { name: 'Butterfly (Maschine)', category: 'Chest' },
  'ring flies':                     { name: 'Ring-Fliegende', category: 'Chest' },

  // Beine
  'squat':                          { name: 'Kniebeugen', category: 'Legs' },
  'squats':                         { name: 'Kniebeugen', category: 'Legs' },
  'kniebeuge':                      { name: 'Kniebeugen', category: 'Legs' },
  'front squat':                    { name: 'Frontkniebeugen', category: 'Legs' },
  'front squat kettle bells':       { name: 'Frontkniebeugen (Kettlebell)', category: 'Legs' },
  'goblin squats':                  { name: 'Goblet Squats', category: 'Legs' },
  'single leg squat':               { name: 'Pistol Squats', category: 'Legs' },
  'pistol squats':                  { name: 'Pistol Squats', category: 'Legs' },
  'bulgarian split squats':         { name: 'Bulgarian Split Squats', category: 'Legs' },
  'hackenschmitt':                  { name: 'Hackenschmidt-Kniebeuge', category: 'Legs' },
  'leg press':                      { name: 'Beinpresse', category: 'Legs' },
  'beinpresse 45 grad':             { name: 'Beinpresse', category: 'Legs' },
  'rumänisches kreuzheben':         { name: 'Rumänisches Kreuzheben', category: 'Legs' },
  'deadlift single legged':         { name: 'Einbeiniges Kreuzheben', category: 'Legs' },
  'one legged dead lift with jump': { name: 'Einbeiniges Kreuzheben (Sprung)', category: 'Legs' },
  'leg curls':                      { name: 'Beinbeuger', category: 'Legs' },
  'beinbeuge sitzend':              { name: 'Beinbeuger', category: 'Legs' },
  'nordic curls':                   { name: 'Nordic Curls', category: 'Legs' },
  'leg extensions':                 { name: 'Beinstrecker', category: 'Legs' },
  'hip thrust':                     { name: 'Hip Thrusts', category: 'Legs' },
  'hip thrusts':                    { name: 'Hip Thrusts', category: 'Legs' },
  'single leg hip raise':           { name: 'Hip Thrusts (Einbeinig)', category: 'Legs' },
  'lunges':                         { name: 'Ausfallschritte', category: 'Legs' },
  'calf raises':                    { name: 'Wadenheben', category: 'Legs' },
  'wall seat heel lifts':           { name: 'Wandsitz Wadenheben', category: 'Legs' },
  'box jump over':                  { name: 'Box Jumps', category: 'Legs' },
  'single under':                   { name: 'Seilspringen (Single Under)', category: 'Legs' },

  // Schultern
  'shoulder dumbbell press':        { name: 'Kurzhantel-Schulterdrücken', category: 'Shoulders' },
  'cf dum bell press':              { name: 'Kurzhantel-Schulterdrücken', category: 'Shoulders' },
  'overhead press bar bell':        { name: 'Langhantel-Schulterdrücken', category: 'Shoulders' },
  'schulterdrücken':                { name: 'Langhantel-Schulterdrücken', category: 'Shoulders' },
  'overhead press seated':          { name: 'Schulterdrücken (Sitzend)', category: 'Shoulders' },
  'overhead press machine':         { name: 'Schulterdrücken (Maschine)', category: 'Shoulders' },
  'pike push ups rings':            { name: 'Pike Push-ups (Ringe)', category: 'Shoulders' },
  'pike push ups':                  { name: 'Pike Push-ups', category: 'Shoulders' },
  'pike push ups (zirkel)':         { name: 'Pike Push-ups', category: 'Shoulders' },
  'horizontal abduction dumbbell':  { name: 'Vorgebeugtes Seitheben', category: 'Shoulders' },
  'face pulls':                     { name: 'Face Pulls', category: 'Shoulders' },
  'seated external rotation':       { name: 'Außenrotation (Sitzend)', category: 'Shoulders' },
  'planche tuck':                   { name: 'Planche (Tuck)', category: 'Shoulders' },
  'seated dip one armed':           { name: 'Seated Dips (Einarmig)', category: 'Shoulders' },
  'shoulder walk one armed':        { name: 'Shoulder Walk (Einarmig)', category: 'Shoulders' },

  // Trizeps
  'dips benched':                   { name: 'Bank-Dips', category: 'Triceps' },
  'l-sit dips':                     { name: 'L-Sit Dips', category: 'Triceps' },
  'pppu':                           { name: 'Pseudo Planche Push-ups (PPPU)', category: 'Triceps' },
  'triceps pull downs':             { name: 'Trizeps-Drücken (Kabel)', category: 'Triceps' },
  'trizeps-drücken':                { name: 'Trizeps-Drücken (Kabel)', category: 'Triceps' },
  'triceps extensions':             { name: 'Trizeps-Strecken', category: 'Triceps' },

  // Bizeps
  '21s':                            { name: 'Bizeps 21s', category: 'Biceps' },
  'scott curls':                    { name: 'Scott-Curls', category: 'Biceps' },
  'dumbbell bicep curl':            { name: 'Kurzhantel-Curls', category: 'Biceps' },
  'bizeps-curls':                   { name: 'Kurzhantel-Curls', category: 'Biceps' },
  'cable curls':                    { name: 'Kabel-Curls', category: 'Biceps' },
  'ring curls':                     { name: 'Ring-Curls', category: 'Biceps' },

  // Bauch / Core
  'ring roll outs':                 { name: 'Ring Rollouts', category: 'Abs' },
  'hollow body hold':               { name: 'Hollow Body Hold', category: 'Abs' },
  'leg raises':                     { name: 'Beinheben', category: 'Abs' },
  'ring pallof press':              { name: 'Ring Pallof Press', category: 'Abs' },
  'pallof press':                   { name: 'Pallof Press', category: 'Abs' },
  'back lever tuck':                { name: 'Back Lever (Tuck)', category: 'Abs' },
  'front lever adv tuck':           { name: 'Front Lever (Adv. Tuck)', category: 'Abs' },
  'windshield wiper bar':           { name: 'Windshield Wiper (Stange)', category: 'Abs' },
  'hanging bent knee wiper':        { name: 'Windshield Wiper (Angewinkelt)', category: 'Abs' },
  'dragon flags':                   { name: 'Dragon Flags', category: 'Abs' },
  'plank elbow':                    { name: 'Plank', category: 'Abs' },
  'plank side':                     { name: 'Side Plank', category: 'Abs' },
  'plank hip taps':                 { name: 'Plank Hip Taps', category: 'Abs' },
  'plank push outs alternating':    { name: 'Plank Push-Outs', category: 'Abs' },
  'toes to bar':                    { name: 'Toes to Bar', category: 'Abs' },
  'reverse crunch':                 { name: 'Reverse Crunches', category: 'Abs' },
  'abdominal oblique crunch':       { name: 'Schräge Crunches', category: 'Abs' },
  'ring l sit':                     { name: 'Ring L-Sit', category: 'Abs' },
  'scissors dumbbell':              { name: 'Scissors (Kurzhantel)', category: 'Abs' },
  'hollow ball throws':             { name: 'Hollow Ball Throws', category: 'Abs' }
};

const SPORT_DRAFT_KEY = 'fuel_and_flow_workout_draft';
const DEFAULT_PINNED_EXERCISES = [
  'Dips',
  'Klimmzüge',
  'Kurzhantel-Bankdrücken',
  'Bankdrücken',
  'Kurzhantel-Schulterdrücken',
  'Kniebeugen'
];

let sportDraft = null;
let sportLiveOpen = false;
let sportPickerState = null; // { targetIndex: number | 'add' | 'pin', query: '', group: 'ALL' }
let sportTemplatePickerQuery = '';
const REST_TIMER_STORAGE_KEY = 'fuel_and_flow_rest_timer_v1';
let sportRestEndMs = 0;
let sportRestInterval = null;
let sportRestTimeout = null;
let sportRestTotalMs = 0;
let sportRestCompletionTriggered = false;
let sportRestRunId = '';
let sportRestLastFiredId = '';
let sportRestFinishedVisible = false;
let sportRestLastWakeCheckMs = 0;
let sportRestNotifStatus = '';
let sportRestNotifError = '';
let sportRestPipVideo = null;
let sportRestPipCanvas = null;
let sportRestPipStream = null;
let sportRestPipOpening = false;

function persistSportRestTimerState(fired) {
  try {
    if (!sportRestEndMs && !fired) {
      localStorage.removeItem(REST_TIMER_STORAGE_KEY);
      return;
    }
    const payload = {
      id: sportRestRunId || '',
      endMs: sportRestEndMs || 0,
      totalMs: sportRestTotalMs || 0,
      fired: !!fired,
      lastFiredId: sportRestLastFiredId || '',
      nextHint: typeof getNextOpenSetHint === 'function' ? getNextOpenSetHint() : ''
    };
    localStorage.setItem(REST_TIMER_STORAGE_KEY, JSON.stringify(payload));
  } catch (e) {}
}

function readSportRestTimerState() {
  try {
    const raw = localStorage.getItem(REST_TIMER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (e) {
    return null;
  }
}

// Offener Hook für native Wrapper, Android-Automation (z. B. Tasker) oder Browser-Erweiterungen
function emitRestTimerEvent(phase, extra) {
  const detail = Object.assign({
    phase,
    id: sportRestRunId || '',
    endMs: sportRestEndMs || 0,
    remainingSec: sportRestEndMs ? Math.max(0, Math.ceil((sportRestEndMs - Date.now()) / 1000)) : 0,
    nextHint: typeof getNextOpenSetHint === 'function' ? getNextOpenSetHint() : '',
    at: Date.now()
  }, extra || {});
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('ember:rest-timer', { detail }));
    }
  } catch (e) {}
  try {
    if (typeof window !== 'undefined' && typeof window.EmberRestTimerHook === 'function') {
      window.EmberRestTimerHook(detail);
    }
  } catch (e) {}
}
let sportProgressEx = null;
let sportProgressGroup = 'ALL';
let sportProgressRange = 'ALL'; // '90' | '365' | 'ALL'
let sportProgressMode = 'strength'; // 'strength' | 'running'
let sportRunChartMode = 'pace'; // 'pace' | 'monthly' | 'weekly'
let sportHistoryQuery = '';
let sportHistoryLimit = 25;
let sportHistoryCategory = 'ALL';
let sportHistoryYear = 'ALL';
let sportHistoryMonth = 'ALL';
let sportHistoryGroupBy = 'none'; // 'none' | 'title' | 'month' | 'year'
let sportHistoryChartOpen = true;
let sportHistoryChartTab = 'years'; // 'years' | 'months' | 'titles' | 'categories'
let sportHistoryChartMetric = 'count'; // 'count' | 'duration' | 'volume' | 'distance'
const SPORT_MONTH_NAMES = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
let sportSegment = 'training'; // 'training' | 'analyse' | 'mobilitaet' | 'bibliothek'
const SPORT_SEGMENTS = [
  { key: 'training', labelKey: 'sp.seg.training' },
  { key: 'analyse', labelKey: 'sp.seg.analyse' },
  { key: 'bibliothek', labelKey: 'sp.seg.bibliothek' }
];
function getSportSegment() {
  return SPORT_SEGMENTS.some(x => x.key === sportSegment) ? sportSegment : 'training';
}
function setSportSegment(key, scrollToId) {
  const nextSeg = SPORT_SEGMENTS.some(x => x.key === key) ? key : 'training';
  const apply = () => {
    if (typeof currentTab !== 'undefined') currentTab = 'sport';
    sportSegment = nextSeg;
    try { fioriActiveAnchorId = ''; } catch (e) {}
  };
  if (typeof commitNavTransition === 'function') {
    commitNavTransition(apply);
  } else {
    apply();
  }
  render();
  setTimeout(() => {
    const el = scrollToId ? document.getElementById(scrollToId) : null;
    if (el && typeof scrollToFioriAnchor === 'function') scrollToFioriAnchor(scrollToId);
    else if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'auto' });
  }, 0);
}
let viewingExerciseName = null;
let exerciseDetailHistoryPushed = false;
let sportExLibQuery = '';
let sportExLibGroup = 'ALL';
let sportExLibLimit = 12;

const ICON_EDIT = uiIcon('edit');
const ICON_TRASH = uiIcon('trash');
const ICON_PLUS = uiIcon('plus', 'w-4 h-4');
const ICON_CHECK = uiIcon('check', 'w-4 h-4');
const ICON_X = uiIcon('x');
const ICON_UPLOAD = uiIcon('upload', 'w-4 h-4');
const ICON_COPY = uiIcon('copy');
const ICON_SWAP = uiIcon('swap');
const ICON_GRIP = uiIcon('grip', 'w-4 h-4');
const ICON_MIC = uiIcon('mic');
const ICON_TEMPLATE = uiIcon('file');

const SPORT_ICON_BTN = 'w-11 h-11 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center rounded-full sm:rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 hover:text-white transition';
const SPORT_DEL_BTN = 'w-11 h-11 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center rounded-full sm:rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-border hover:border-rose-500/30 text-zinc-300 hover:text-rose-400 transition';
const SPORT_INPUT = 'w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-border text-xs text-white focus:outline-none focus:border-cyan-500';

// ---------- HELFER & KONSOLIDIERUNG ----------
function sportEsc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function getWorkouts() {
  if (!Array.isArray(state.workouts)) state.workouts = [];
  return state.workouts;
}

function normalizeMuscleGroup(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return 'Other';
  if (/back|rücken|ruecken|lat/.test(s)) return 'Back';
  if (/chest|brust|pec/.test(s)) return 'Chest';
  if (/leg|bein|quad|ham|glute|calf|wade/.test(s)) return 'Legs';
  if (/shoulder|schulter|delt/.test(s)) return 'Shoulders';
  if (/tricep|trizeps/.test(s)) return 'Triceps';
  if (/bicep|bizeps/.test(s)) return 'Biceps';
  if (/abs|core|bauch/.test(s)) return 'Abs';
  return 'Other';
}

function muscleGroupInfo(id) {
  const g = MUSCLE_GROUPS.find(x => x.id === id) || MUSCLE_GROUPS[MUSCLE_GROUPS.length - 1];
  return g && g.labelKey ? { ...g, label: _spT(g.labelKey) } : g;
}

function canonicalizeExercise(rawName, rawCategory) {
  const trimmed = String(rawName || '').trim().replace(/\s+/g, ' ');
  const normCat = normalizeMuscleGroup(rawCategory);
  if (!trimmed) return { name: '', category: normCat };

  const key = trimmed.toLowerCase();
  if (EXERCISE_ALIASES[key]) {
    const mapped = EXERCISE_ALIASES[key];
    return { name: mapped.name, category: mapped.category || normCat };
  }
  const catHit = EXERCISE_CATALOG.find(c => c.name.toLowerCase() === key);
  if (catHit) {
    return { name: catHit.name, category: catHit.category || normCat };
  }
  return { name: trimmed, category: normCat };
}

function countUnconsolidatedExercises() {
  let n = 0;
  getWorkouts().forEach(w => {
    (w.exercises || []).forEach(ex => {
      const c = canonicalizeExercise(ex.name, ex.category);
      if (c.name !== ex.name || (c.category !== 'Other' && c.category !== normalizeMuscleGroup(ex.category))) {
        n++;
      }
    });
  });
  return n;
}

function consolidateAllWorkouts(silent = false) {
  let changed = 0;
  getWorkouts().forEach(w => {
    if (!Array.isArray(w.exercises)) return;
    const merged = [];
    const byKey = new Map();
    w.exercises.forEach(ex => {
      const c = canonicalizeExercise(ex.name, ex.category);
      if (c.name !== ex.name || c.category !== normalizeMuscleGroup(ex.category)) changed++;
      const k = c.name.toLowerCase();
      if (byKey.has(k)) {
        const target = byKey.get(k);
        target.sets = target.sets.concat(ex.sets || []);
        changed++;
      } else {
        const copy = { ...ex, name: c.name, category: c.category, sets: [...(ex.sets || [])] };
        byKey.set(k, copy);
        merged.push(copy);
      }
    });
    w.exercises = merged;
  });
  if (changed > 0) {
    saveState();
    render();
  }
  if (!silent) {
    alert(changed > 0
      ? `✅ ${changed} Übungseinträge erfolgreich vereinheitlicht & konsolidiert.`
      : 'Alle Übungsnamen sind bereits einheitlich.');
  }
  return changed;
}

function sportKindFromName(name) {
  const n = String(name || '').toLowerCase();
  if (/jogg|lauf|run|rad|cycl|bike|schwimm|swim|wander|walk|rudern|ergo/.test(n)) return 'cardio';
  if (/gym|kraft|weight|fitness|strength|calisthenics|hygia|fitklusiv/.test(n)) return 'strength';
  return 'other';
}

function getDefaultStrengthActivityId() {
  const habits = Array.isArray(state.sportHabits) ? state.sportHabits : [];
  const gym = habits.find(h => sportKindFromName(h.name) === 'strength');
  return gym ? gym.id : (habits[0] ? habits[0].id : null);
}

const SPORT_CARDIO_PRESETS = [
  { id: 'Joggen', label: 'Joggen', mode: 'distance', met: 9.0, dists: [3, 5, 7.5, 10] },
  { id: 'Fußball', label: 'Fußball', mode: 'duration', met: 7.5, mins: [45, 60, 90, 120] },
  { id: 'Radfahren', label: 'Radfahren', mode: 'distance', met: 7.5, dists: [15, 25, 40, 60] },
  { id: 'Schwimmen', label: 'Schwimmen', mode: 'distance', met: 7.0, dists: [0.5, 1, 1.5, 2] },
  { id: 'Wandern', label: 'Wandern', mode: 'distance', met: 5.8, dists: [5, 8, 12, 16] },
  { id: 'Tennis', label: 'Tennis', mode: 'duration', met: 7.0, mins: [45, 60, 90, 120] },
  { id: 'Basketball', label: 'Basketball', mode: 'duration', met: 7.5, mins: [45, 60, 90] },
  { id: 'Yoga', label: 'Yoga', mode: 'duration', met: 3.0, mins: [20, 30, 45, 60] }
];

function getSportStartConfig() {
  const raw = state.sportStartConfig && typeof state.sportStartConfig === 'object' ? state.sportStartConfig : null;
  const activities = raw && Array.isArray(raw.activities)
    ? [...new Set(raw.activities.map(x => String(x || '').trim()).filter(Boolean))]
    : ['Joggen', 'Fußball'];
  const customActivities = raw && Array.isArray(raw.customActivities)
    ? raw.customActivities.filter(x => x && x.id && x.label)
    : [];
  const cfg = {
    showFitness: raw ? raw.showFitness !== false : true,
    activities,
    customActivities
  };
  state.sportStartConfig = cfg;
  return cfg;
}

function getAllSportStartActivityDefs() {
  const cfg = getSportStartConfig();
  const map = new Map();
  SPORT_CARDIO_PRESETS.forEach(p => map.set(p.id.toLowerCase(), p));
  cfg.customActivities.forEach(c => {
    const key = String(c.id || c.label).toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        id: c.id || c.label,
        label: c.label || c.id,
        mode: c.mode === 'distance' ? 'distance' : 'duration',
        met: Number(c.met) || (c.mode === 'distance' ? 7.5 : 6.0),
        dists: c.mode === 'distance' ? [3, 5, 10, 15] : undefined,
        mins: c.mode !== 'distance' ? [30, 45, 60, 90] : undefined,
        custom: true
      });
    }
  });
  return [...map.values()];
}

function getSportStartActivityDef(nameOrId) {
  const target = String(nameOrId || 'Joggen').trim().toLowerCase();
  const all = getAllSportStartActivityDefs();
  const found = all.find(a => a.id.toLowerCase() === target || a.label.toLowerCase() === target);
  if (found) return found;
  return {
    id: String(nameOrId || 'Aktivität').trim() || 'Joggen',
    label: String(nameOrId || 'Aktivität').trim() || 'Joggen',
    mode: sportKindFromName(nameOrId) === 'cardio' ? 'distance' : 'duration',
    met: 6.5,
    dists: [3, 5, 7.5, 10],
    mins: [30, 45, 60, 90]
  };
}

function toggleSportStartFitness() {
  const cfg = getSportStartConfig();
  cfg.showFitness = !cfg.showFitness;
  saveState();
  render();
  openSportStartCustomizerModal();
}

function toggleSportStartActivity(actId) {
  const cfg = getSportStartConfig();
  const idx = cfg.activities.findIndex(x => x.toLowerCase() === String(actId || '').toLowerCase());
  if (idx >= 0) {
    cfg.activities.splice(idx, 1);
  } else {
    cfg.activities.push(actId);
  }
  saveState();
  render();
  openSportStartCustomizerModal();
}

function addCustomSportStartActivity(event) {
  if (event) event.preventDefault();
  const nameInp = document.getElementById('sport-custom-act-name');
  const modeSel = document.getElementById('sport-custom-act-mode');
  const label = String(nameInp?.value || '').trim();
  if (!label) return;
  const mode = modeSel && modeSel.value === 'distance' ? 'distance' : 'duration';
  const cfg = getSportStartConfig();
  if (!getAllSportStartActivityDefs().some(a => a.label.toLowerCase() === label.toLowerCase())) {
    cfg.customActivities.push({ id: label, label, mode, met: mode === 'distance' ? 7.5 : 6.5 });
  }
  if (!cfg.activities.some(x => x.toLowerCase() === label.toLowerCase())) {
    cfg.activities.push(label);
  }
  saveState();
  render();
  openSportStartCustomizerModal();
  if (typeof showToast === 'function') showToast(`✓ „${label}“ zum Startmenü hinzugefügt`);
}

let sportFitnessMenuOpen = false;

function toggleFitnessStartMenu() {
  sportFitnessMenuOpen = !sportFitnessMenuOpen;
  render();
}

function closeFitnessStartMenu() {
  if (!sportFitnessMenuOpen) return;
  sportFitnessMenuOpen = false;
  render();
}

function runFitnessStartAction(action) {
  sportFitnessMenuOpen = false;
  if (action === 'new') openWorkoutModal();
  else if (action === 'template') openTemplatePickerModal();
  else if (action === 'voice') openSportVoiceDictationModal(true);
  else if (action === 'csv') openRepCountImportModal();
}

function openSportStartCustomizerModal() {
  sportFitnessMenuOpen = false;
  const cfg = getSportStartConfig();
  const all = getAllSportStartActivityDefs();
  const activeSet = new Set(cfg.activities.map(x => x.toLowerCase()));

  const _t = typeof t === 'function' ? t : (k, p) => k;
  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${_t('sp.startTitle')}</h3>
          <p class="text-[11px] text-zinc-400">${_t('sp.startSub')}</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="${sportEsc(_t('common.close'))}" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <!-- Fitness / Krafttraining Schalter -->
      <button type="button" onclick="toggleSportStartFitness()"
        class="w-full flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${
          cfg.showFitness
            ? 'bg-cyan-500/12 border-cyan-500/40'
            : 'bg-zinc-900 border-border'
        }">
        <div>
          <div class="text-xs font-semibold text-white">${_t('sp.fitnessTitle')}</div>
          <div class="text-[10px] text-zinc-400">${_t('sp.fitnessSub')}</div>
        </div>
        <span class="px-2 py-0.5 rounded-lg text-[10px] font-bold ${cfg.showFitness ? 'bg-cyan-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'}">
          ${cfg.showFitness ? _t('sp.active') : _t('sp.off')}
        </span>
      </button>

      <!-- Schnellstart-Sportarten -->
      <div class="space-y-2">
        <div class="text-xs font-medium text-zinc-300">${_t('sp.quickActivities', { n: cfg.activities.length })}</div>
        <div class="grid grid-cols-2 gap-1.5">
          ${all.map(a => {
            const on = activeSet.has(a.id.toLowerCase()) || activeSet.has(a.label.toLowerCase());
            const safe = a.id.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            return `
              <button type="button" onclick="toggleSportStartActivity('${safe}')"
                class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition ${
                  on
                    ? 'bg-cyan-500/15 border-cyan-500/45 text-white'
                    : 'bg-zinc-900 hover:bg-zinc-800 border-border text-zinc-400'
                }">
                <div class="min-w-0">
                  <div class="text-xs font-semibold truncate">${sportEsc(a.label)}</div>
                  <div class="text-[10px] ${on ? 'text-cyan-300/80' : 'text-zinc-500'}">${a.mode === 'distance' ? _t('sp.modeDistance') : _t('sp.modeDuration')}</div>
                </div>
                <span class="text-xs font-bold shrink-0 ${on ? 'text-cyan-400' : 'text-zinc-600'}">${on ? '✓' : '+'}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Eigene Sportart hinzufügen -->
      <form onsubmit="addCustomSportStartActivity(event)" class="rounded-2xl bg-zinc-900/75 border border-border p-3 space-y-2">
        <div class="text-[11px] font-medium text-zinc-300">${_t('sp.addCustomSport')}</div>
        <div class="flex gap-1.5">
          <input id="sport-custom-act-name" type="text" autocomplete="off" data-lpignore="true" placeholder="${sportEsc(_t('sp.phCustomSport'))}"
            class="${SPORT_INPUT} flex-1 text-xs" />
          <select id="sport-custom-act-mode" class="bg-zinc-950 border border-border rounded-xl px-2 text-[11px] text-zinc-200 focus:outline-none focus:border-cyan-500">
            <option value="duration">${_t('sp.optMinutes')}</option>
            <option value="distance">${_t('sp.optDistance')}</option>
          </select>
          <button type="submit" class="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-bold shrink-0 transition">+</button>
        </div>
      </form>

      <button type="button" onclick="closeModal()"
        class="w-full py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs transition">
        Fertig
      </button>
    </div>
  `);
}

function getOrCreateCardioActivityId(presetName = 'Joggen') {
  if (!Array.isArray(state.sportHabits)) state.sportHabits = [];
  const cleanName = String(presetName || 'Joggen').trim() || 'Joggen';
  const lower = cleanName.toLowerCase();
  const exact = state.sportHabits.find(h => h && String(h.name || '').trim().toLowerCase() === lower);
  if (exact) return exact.id;
  if (lower.includes('jogg') || lower.includes('lauf')) {
    const runMatch = state.sportHabits.find(h => h && /jogg|lauf|run/i.test(String(h.name || '')));
    if (runMatch) return runMatch.id;
  }
  const newHabit = { id: 'sp_' + Date.now() + '_' + Math.floor(Math.random() * 1000), name: cleanName };
  state.sportHabits.push(newHabit);
  return newHabit.id;
}

let cardioQuickPreset = 'Joggen';

function parsePaceStringToMinPerKm(raw) {
  const s = String(raw || '').trim().replace(',', '.');
  if (!s) return 0;
  const colon = s.match(/^(\d{1,2})\s*:\s*(\d{1,2})$/);
  if (colon) {
    const m = Number(colon[1]);
    const sec = Number(colon[2]);
    if (m >= 0 && sec >= 0 && sec < 60 && (m > 0 || sec > 0)) {
      return m + sec / 60;
    }
    return 0;
  }
  const dec = Number(s);
  return (dec > 0 && dec < 60) ? dec : 0;
}

function formatMinPerKmInput(minPerKm) {
  if (!(minPerKm > 0) || !isFinite(minPerKm)) return '';
  let m = Math.floor(minPerKm);
  let s = Math.round((minPerKm - m) * 60);
  if (s === 60) { m++; s = 0; }
  return `${m}:${String(s).padStart(2, '0')}`;
}

function estimateCardioKcal(presetName, durationMin, distanceKm) {
  const weightKg = typeof getLatestWeightKg === 'function' ? getLatestWeightKg() : 74;
  const def = getSportStartActivityDef(presetName);
  const min = Number(durationMin) || 0;
  const km = Number(distanceKm) || 0;
  if (def.id === 'Joggen' && km > 0 && min <= 0) {
    return Math.round(km * weightKg * 1.03);
  }
  if (min > 0) {
    return Math.round((def.met || 6.5) * weightKg * (min / 60));
  }
  if (km > 0) {
    const estMin = def.id === 'Radfahren' ? km * 2.6 : (def.id === 'Schwimmen' ? km * 30 : km * 6);
    return Math.round((def.met || 7.5) * weightKg * (estMin / 60));
  }
  return 0;
}

function updateCardioQuickModalPreview(changedField = '') {
  const distEl = document.getElementById('cardio-quick-dist');
  const durEl = document.getElementById('cardio-quick-dur');
  const paceInpEl = document.getElementById('cardio-quick-pace-input');
  const paceEl = document.getElementById('cardio-quick-pace');
  const kcalEl = document.getElementById('cardio-quick-kcal');

  let dist = Number(String(distEl?.value || '').replace(',', '.')) || 0;
  let dur = Number(String(durEl?.value || '').replace(',', '.')) || 0;
  let paceMin = parsePaceStringToMinPerKm(paceInpEl?.value || '');

  // Bidirektionale Berechnung: Zeit <-> Pace
  if (changedField === 'pace' && dist > 0 && paceMin > 0 && durEl) {
    dur = Math.round(dist * paceMin * 10) / 10;
    durEl.value = String(dur);
  } else if ((changedField === 'dist' || changedField === 'dur' || changedField === '') && dist > 0 && dur > 0 && paceInpEl) {
    paceMin = dur / dist;
    if (changedField !== 'pace') paceInpEl.value = formatMinPerKmInput(paceMin);
  } else if (changedField === 'dist' && dist > 0 && dur <= 0 && paceMin > 0 && durEl) {
    dur = Math.round(dist * paceMin * 10) / 10;
    durEl.value = String(dur);
  }

  if (paceEl) {
    paceEl.textContent = (dist > 0 && dur > 0)
      ? `${fmtPace(dur / dist)} · Ø ${fmtNum(dist / (dur / 60), 1)} km/h`
      : (paceMin > 0 ? `${fmtPace(paceMin)}` : '—');
  }
  if (kcalEl) {
    const kcal = estimateCardioKcal(cardioQuickPreset, dur, dist);
    kcalEl.textContent = kcal > 0 ? `~${kcal.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} kcal` : '—';
  }
}

function setCardioQuickDistance(km) {
  const el = document.getElementById('cardio-quick-dist');
  if (el) el.value = String(km);
  updateCardioQuickModalPreview('dist');
}

function setCardioQuickDuration(mins) {
  const el = document.getElementById('cardio-quick-dur');
  if (el) el.value = String(mins);
  updateCardioQuickModalPreview('dur');
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// adidas Running / Runtastic sport_type_id -> Aktivität in Ember (nicht gelistete IDs werden übersprungen)
const ADIDAS_SPORT_TYPE_MAP = { '1': 'Joggen', '2': 'Wandern', '3': 'Radfahren', '4': 'Radfahren' };

// Offline-Parser für adidas Running (Runtastic) GPX- und JSON-Exporte
function parseCardioImportText(text, fileName = '') {
  const raw = String(text || '').trim();
  if (!raw) return null;

  // 1) adidas Running JSON-Export (Sport-sessions/*.json)
  if (raw.startsWith('{') || raw.startsWith('[') || /\.json$/i.test(fileName)) {
    try {
      const parsed = JSON.parse(raw);
      const obj = Array.isArray(parsed) ? parsed[0] : parsed;
      if (obj && typeof obj === 'object') {
        // Aktuelles adidas-Format (version 2): Messwerte stecken in features[].attributes
        const feat = {};
        if (Array.isArray(obj.features)) {
          obj.features.forEach(f => { if (f && f.type) feat[f.type] = f.attributes || {}; });
        }
        const tm = feat.track_metrics || {};
        const init = feat.initial_values || {};
        const hasFeat = tm.distance !== undefined || init.distance !== undefined;
        const distM = Number(tm.distance ?? init.distance ?? obj.distance ?? obj.distance_in_m ?? 0) || 0;
        const durMs = Number(obj.duration ?? init.duration ?? obj.duration_in_ms ?? 0) || 0;
        const distKm = (hasFeat || distM > 200) ? Math.round((distM / 1000) * 100) / 100 : Math.round(distM * 100) / 100;
        const durMin = durMs > 10000 ? Math.round((durMs / 60000) * 10) / 10 : Math.round(durMs * 10) / 10;
        const startTs = obj.start_time || obj.created_at || obj.date;
        let dateStr = '';
        if (typeof startTs === 'number' && startTs > 1000000000) {
          const ms = startTs > 1e12 ? startTs : startTs * 1000;
          const off = Number(obj.start_time_timezone_offset);
          if (isFinite(off) && obj.start_time_timezone_offset !== undefined) {
            // Ortszeit der Aktivität (UTC + gespeicherter Offset), unabhängig vom Gerät
            const d = new Date(ms + off);
            dateStr = d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
          } else {
            dateStr = formatDateStr(new Date(ms));
          }
        } else if (typeof startTs === 'string' && /^\d{4}-\d{2}-\d{2}/.test(startTs)) {
          dateStr = startTs.slice(0, 10);
        }
        const hr = Math.round(Number((feat.heart_rate || {}).average ?? obj.pulse_avg ?? obj.heart_rate_avg ?? obj.average_heart_rate ?? 0)) || 0;
        const elev = Math.round(Number(tm.elevation_gain ?? obj.elevation_gain ?? obj.total_elevation_gain ?? 0)) || 0;
        const sportId = String(obj.sport_type_id ?? (init.sport_type && init.sport_type.id) ?? '');
        if (distKm > 0 || durMin > 0) {
          const res = {
            distance: distKm, duration: durMin, date: dateStr, hr, elev,
            note: typeof obj.notes === 'string' ? obj.notes.trim() : '',
            importId: typeof obj.id === 'string' ? obj.id : '',
            source: 'adidas Running JSON'
          };
          if (sportId) {
            res.sportTypeId = sportId;
            res.activity = ADIDAS_SPORT_TYPE_MAP[sportId] || null;
          }
          return res;
        }
      }
    } catch (e) {}
  }

  // 2) GPX-Export (adidas Running, Garmin, Strava, Komoot)
  if (raw.includes('<trkpt') || /\.gpx$/i.test(fileName)) {
    const ptRegex = /<trkpt\b[^>]*lat=["']([^"']+)["'][^>]*lon=["']([^"']+)["'][^>]*>([\s\S]*?)<\/trkpt>/gi;
    let m;
    let prevLat = null, prevLon = null, prevEle = null;
    let totalKm = 0;
    let totalElev = 0;
    let firstTimeMs = null, lastTimeMs = null;
    let hrSum = 0, hrCnt = 0;
    let ptCount = 0;

    while ((m = ptRegex.exec(raw)) !== null) {
      const lat = Number(m[1]);
      const lon = Number(m[2]);
      const body = m[3] || '';
      if (!isFinite(lat) || !isFinite(lon)) continue;
      ptCount++;
      if (prevLat !== null) {
        const seg = haversineKm(prevLat, prevLon, lat, lon);
        if (seg < 2) totalKm += seg;
      }
      prevLat = lat;
      prevLon = lon;

      const eleM = body.match(/<ele>([^<]+)<\/ele>/i);
      if (eleM) {
        const ele = Number(eleM[1]);
        if (isFinite(ele)) {
          if (prevEle !== null && ele > prevEle && (ele - prevEle) < 50) {
            totalElev += (ele - prevEle);
          }
          prevEle = ele;
        }
      }

      const timeM = body.match(/<time>([^<]+)<\/time>/i);
      if (timeM) {
        const ts = Date.parse(timeM[1].trim());
        if (isFinite(ts)) {
          if (firstTimeMs === null || ts < firstTimeMs) firstTimeMs = ts;
          if (lastTimeMs === null || ts > lastTimeMs) lastTimeMs = ts;
        }
      }

      const hrM = body.match(/<(?:[\w-]+:)?hr>(\d+(?:\.\d+)?)<\/(?:[\w-]+:)?hr>/i);
      if (hrM) {
        const hv = Number(hrM[1]);
        if (hv > 30 && hv < 240) { hrSum += hv; hrCnt++; }
      }
    }

    if (ptCount >= 2) {
      const durMin = (firstTimeMs && lastTimeMs && lastTimeMs > firstTimeMs)
        ? Math.round(((lastTimeMs - firstTimeMs) / 60000) * 10) / 10
        : 0;
      const dateStr = firstTimeMs ? formatDateStr(new Date(firstTimeMs)) : '';
      return {
        distance: Math.round(totalKm * 100) / 100,
        duration: durMin,
        date: dateStr,
        hr: hrCnt > 0 ? Math.round(hrSum / hrCnt) : 0,
        elev: Math.round(totalElev),
        source: 'GPX'
      };
    }
  }

  return null;
}

function applyParsedCardioImport(parsed) {
  if (!parsed) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.impReadErr') : 'Datei konnte nicht gelesen werden (unterstützt: GPX & adidas Running JSON)');
    return false;
  }
  const distEl = document.getElementById('cardio-quick-dist');
  const durEl = document.getElementById('cardio-quick-dur');
  const dateEl = document.getElementById('cardio-quick-date');
  const hrEl = document.getElementById('cardio-quick-hr');
  const elevEl = document.getElementById('cardio-quick-elev');
  if (distEl && parsed.distance > 0) distEl.value = String(parsed.distance);
  if (durEl && parsed.duration > 0) durEl.value = String(parsed.duration);
  if (dateEl && parsed.date) dateEl.value = parsed.date;
  if (hrEl && parsed.hr > 0) hrEl.value = String(parsed.hr);
  if (elevEl && parsed.elev > 0) elevEl.value = String(parsed.elev);
  updateCardioQuickModalPreview('dur');
  if (typeof showToast === 'function') {
    showToast(typeof t === 'function' ? t('sp.impDataLoaded', { src: parsed.source, km: fmtNum(parsed.distance, 2) }) : `✓ Daten aus ${parsed.source} übernommen (${fmtNum(parsed.distance, 2)} km)`);
  }
  return true;
}

function importParsedCardioBatch(parsedList, presetName = cardioQuickPreset || 'Joggen', overwrite = false) {
  const existing = getWorkouts();
  const actCache = {};
  let added = 0;
  let skipped = 0;
  let overwritten = 0;
  const unmapped = {};

  (parsedList || []).forEach((p, idx) => {
    if (!p || (!(p.distance > 0) && !(p.duration > 0))) return;
    // Sportart aus der Datei (adidas sport_type_id); ohne Angabe gilt die gewählte Aktivität
    if (p.sportTypeId && !p.activity) {
      unmapped[p.sportTypeId] = (unmapped[p.sportTypeId] || 0) + 1;
      return;
    }
    const label = p.activity || presetName;
    if (!actCache[label]) {
      const d = getSportStartActivityDef(label);
      actCache[label] = { def: d, id: getOrCreateCardioActivityId(d.label) };
    }
    const def = actCache[label].def;
    const actId = actCache[label].id;
    const dateStr = p.date || state.selectedDate || getTodayStr();
    const dist = Math.round((Number(p.distance) || 0) * 100) / 100;
    const dur = Math.round((Number(p.duration) || 0) * 10) / 10;
    const notes = (p.note ? p.note + ' · ' : '') + (p.source ? `Import (${p.source})` : '');
    // Dublette: gleiche adidas-ID (exakt) oder gleicher Tag mit nahezu gleicher Distanz/Dauer
    const dupW = existing.find(w => w && p.importId && w.importId === p.importId) || existing.find(w =>
      w && w.type === 'cardio' && w.date === dateStr &&
      Math.abs((Number(w.distance) || 0) - dist) < 0.05 &&
      Math.abs((Number(w.duration) || 0) - dur) < 0.6
    );
    if (dupW) {
      if (!overwrite) {
        skipped++;
        return;
      }
      Object.assign(dupW, {
        date: dateStr, title: def.label, activityId: actId, type: 'cardio',
        duration: dur, distance: dist,
        hr: Math.round(Number(p.hr) || 0), elev: Math.round(Number(p.elev) || 0), notes
      });
      if (p.importId) dupW.importId = p.importId;
      overwritten++;
      return;
    }
    const workout = {
      id: 'wo_' + Date.now() + '_imp_' + idx + '_' + Math.floor(Math.random() * 1000),
      date: dateStr,
      title: def.label,
      activityId: actId,
      type: 'cardio',
      duration: dur,
      distance: dist,
      hr: Math.round(Number(p.hr) || 0),
      elev: Math.round(Number(p.elev) || 0),
      notes,
      exercises: []
    };
    if (p.importId) workout.importId = p.importId;
    existing.push(workout);
    added++;
  });

  if (added > 0 || overwritten > 0) {
    saveState();
    closeModal();
    render();
  }
  return { added, skipped, overwritten, unmapped };
}

// ZIP direkt im Browser lesen (ohne Bibliothek): nur Verzeichnis + benötigte Einträge, speicherschonend per Blob.slice
async function readZipSources(file) {
  const u16 = (dv, o) => dv.getUint16(o, true);
  const u32 = (dv, o) => dv.getUint32(o, true);
  const tailLen = Math.min(file.size, 65557);
  const tail = new DataView(await file.slice(file.size - tailLen).arrayBuffer());
  let eocd = -1;
  for (let i = tailLen - 22; i >= 0; i--) { if (u32(tail, i) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error(typeof t === 'function' ? t('sp.impBadZip') : 'Kein gültiges ZIP');
  const count = u16(tail, eocd + 10);
  const cdSize = u32(tail, eocd + 12);
  const cdOff = u32(tail, eocd + 16);
  if (count === 0xFFFF || cdOff === 0xFFFFFFFF || cdSize === 0xFFFFFFFF) throw new Error(typeof t === 'function' ? t('sp.impZip64') : 'ZIP64 wird nicht unterstützt – bitte Ordner entpacken');
  const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer());
  const dec = new TextDecoder();
  const out = [];
  let o = 0;
  while (o + 46 <= cd.byteLength && u32(cd, o) === 0x02014b50) {
    const method = u16(cd, o + 10);
    const cSize = u32(cd, o + 20);
    const uSize = u32(cd, o + 24);
    const nLen = u16(cd, o + 28), eLen = u16(cd, o + 30), cLen = u16(cd, o + 32);
    const lho = u32(cd, o + 42);
    const name = dec.decode(new Uint8Array(cd.buffer, o + 46, nLen));
    o += 46 + nLen + eLen + cLen;
    if (!/\.(json|gpx)$/i.test(name) || name.endsWith('/')) continue;
    out.push({
      name: name.split('/').pop(),
      size: uSize,
      getText: async () => {
        const lh = new DataView(await file.slice(lho, lho + 30).arrayBuffer());
        const start = lho + 30 + u16(lh, 26) + u16(lh, 28);
        const blob = file.slice(start, start + cSize);
        if (method === 0) return blob.text();
        if (method !== 8) throw new Error(typeof t === 'function' ? t('sp.impBadComp') : 'Kompression nicht unterstützt');
        return new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      }
    });
  }
  return out;
}

let sportImportOverwrite = false;
function setSportImportOverwrite(on) { sportImportOverwrite = !!on; }

function importAdidasRunningFile(event) {
  let files = event && event.target && event.target.files ? Array.from(event.target.files) : [];
  if (!files.length) return;
  const fromFolder = !!(event.target.hasAttribute && event.target.hasAttribute('webkitdirectory'));
  if (fromFolder) {
    // Ordnerauswahl: nur .json/.gpx berücksichtigen, alles andere (Bilder, ZIPs …) ignorieren
    files = files.filter(f => /\.(json|gpx)$/i.test(f.name));
    if (!files.length) {
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.impNoFilesInDir') : 'Im Ordner wurden keine .json- oder .gpx-Dateien gefunden.');
      event.target.value = '';
      return;
    }
  }
  const isZip = files.length === 1 && /\.zip$/i.test(files[0].name);
  if (files.length === 1 && !fromFolder && !isZip) {
    const file = files[0];
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCardioImportText(reader.result, file.name);
      applyParsedCardioImport(parsed);
    };
    reader.readAsText(file);
    return;
  }
  // Mehrere GPX/JSON-Dateien gleichzeitig (z. B. komplette adidas Running Historie)
  // Dateien nacheinander lesen (kein 155-MB-Spike im Speicher) und nur die Kennzahlen behalten
  (async () => {
    const valid = [];
    let ignored = 0;
    showSportImportProgress(0, files.length, isZip ? (typeof t === 'function' ? t('sp.impOpenZip') : 'Öffne ZIP …') : undefined);
    let lastYield = Date.now();
    try {
      await new Promise(r => setTimeout(r, 0));
      const sources = isZip
        ? await readZipSources(files[0])
        : files.map(f => ({ name: f.name, size: f.size, getText: () => f.text() }));
      for (let i = 0; i < sources.length; i++) {
        try {
          const f = sources[i];
          if (f.size > 8 * 1024 * 1024) { ignored++; continue; } // keine Aktivitätsdatei
          const text = await f.getText();
          // Schneller Vorfilter: JSON ohne Startzeit (Puls-/GPS-/Profildateien) gar nicht erst parsen
          if (/\.json$/i.test(f.name) && !text.includes('"start_time"') && !text.includes('"distance"')) { ignored++; continue; }
          const parsed = parseCardioImportText(text, f.name);
          if (parsed) valid.push(parsed); else ignored++;
        } catch (e) { ignored++; }
        // UI regelmäßig freigeben (alle ~40 ms) und Fortschritt anzeigen
        if (Date.now() - lastYield > 40) {
          showSportImportProgress(i + 1, sources.length);
          await new Promise(r => setTimeout(r, 0));
          lastYield = Date.now();
        }
      }
      showSportImportProgress(sources.length, sources.length, typeof t === 'function' ? t('sp.impSaving') : 'Speichere …');
      await new Promise(r => setTimeout(r, 30));
    if (!valid.length) {
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.impNoValidFiles') : 'Keine gültigen GPX- oder adidas-JSON-Dateien erkannt.');
      return;
    }
    const res = importParsedCardioBatch(valid, cardioQuickPreset || 'Joggen', sportImportOverwrite);
    const unmappedTotal = Object.values(res.unmapped || {}).reduce((a, b) => a + b, 0);
    const unmappedIds = unmappedTotal ? Object.entries(res.unmapped).map(([k, v]) => `${k}×${v}`).join(', ') : '';
    const unmappedInfo = unmappedTotal
      ? (typeof t === 'function' ? t('sp.impUnmapped', { n: unmappedTotal, ids: unmappedIds }) : `, ${unmappedTotal} andere Sportarten ausgelassen (IDs: ${unmappedIds})`)
      : '';
    if (typeof showToast === 'function') {
      const _t = typeof t === 'function' ? t : null;
      const extra = (res.overwritten ? (_t ? _t('sp.impOverwritten', { n: res.overwritten }) : `, ${res.overwritten} Duplikate überschrieben`) : '')
        + (res.skipped ? (_t ? _t('sp.impSkipped', { n: res.skipped }) : `, ${res.skipped} Duplikate übersprungen`) : '')
        + (ignored ? (_t ? _t('sp.impIgnored', { n: ignored }) : `, ${ignored} Dateien ohne Aktivität ignoriert`) : '')
        + unmappedInfo;
      const unit = res.added === 1 ? (_t ? _t('sp.impActOne') : 'Aktivität') : (_t ? _t('sp.impActMany') : 'Aktivitäten');
      showToast(_t ? _t('sp.impSummary', { n: res.added, unit, extra }) : `✓ ${res.added} ${unit} importiert${extra}`);
    }
    if (res.added === 0 && !res.overwritten) console.info('adidas-Import:', res);
    } catch (err) {
      console.error('adidas-Import fehlgeschlagen', err);
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.impFailed', { msg: err && err.message ? err.message : err }) : ('Import fehlgeschlagen: ' + (err && err.message ? err.message : err)));
    } finally {
      hideSportImportProgress();
      try { event.target.value = ''; } catch (e) {}
    }
  })();
}

function showSportImportProgress(done, total, label) {
  let el = document.getElementById('sport-import-progress');
  if (!el) {
    el = document.createElement('div');
    el.id = 'sport-import-progress';
    el.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm';
    document.body.appendChild(el);
  }
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  el.innerHTML = '<div class="bg-card border border-border rounded-3xl p-5 w-72 space-y-3 text-center">' +
    '<p class="text-sm font-semibold text-white">' + (label || 'Importiere Dateien …') + '</p>' +
    '<div class="h-2 rounded-full bg-zinc-800 overflow-hidden"><div class="h-full bg-cyan-500" style="width:' + pct + '%"></div></div>' +
    '<p class="text-xs text-zinc-400">' + done + ' / ' + total + '</p></div>';
}

function hideSportImportProgress() {
  const el = document.getElementById('sport-import-progress');
  if (el) el.remove();
}

function startLiveCardioWorkout(presetName = cardioQuickPreset || 'Joggen') {
  const def = getSportStartActivityDef(presetName);
  const actId = getOrCreateCardioActivityId(def.label);
  const now = Date.now();
  sportPickerState = null;
  viewingExerciseName = null;
  exerciseDetailHistoryPushed = false;
  sportDraft = {
    id: null,
    date: state.selectedDate,
    firstStartedAt: now,
    timerRunning: true,
    timerStartedAt: now,
    elapsedMs: 0,
    title: def.label,
    activityId: actId,
    type: def.mode === 'distance' ? 'cardio' : 'other',
    duration: '',
    notes: '',
    exercises: [],
    distance: '',
    hr: '',
    elev: ''
  };
  saveSportDraftLocal();
  closeModal();
  sportLiveOpen = true;
  render();
  if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo({ top: 0, behavior: 'smooth' });
}

function saveCardioQuickLog(event) {
  if (event) event.preventDefault();
  const def = getSportStartActivityDef(cardioQuickPreset || 'Joggen');
  const titleVal = String(document.getElementById('cardio-quick-title')?.value || def.label).trim() || def.label;
  const dateVal = String(document.getElementById('cardio-quick-date')?.value || state.selectedDate || getTodayStr()).trim();
  const distVal = Number(String(document.getElementById('cardio-quick-dist')?.value || '').replace(',', '.')) || 0;
  let durVal = Number(String(document.getElementById('cardio-quick-dur')?.value || '').replace(',', '.')) || 0;
  const paceMin = parsePaceStringToMinPerKm(document.getElementById('cardio-quick-pace-input')?.value || '');
  if (durVal <= 0 && distVal > 0 && paceMin > 0) {
    durVal = Math.round(distVal * paceMin * 10) / 10;
  }
  const hrVal = Number(String(document.getElementById('cardio-quick-hr')?.value || '').replace(',', '.')) || 0;
  const elevVal = Number(String(document.getElementById('cardio-quick-elev')?.value || '').replace(',', '.')) || 0;
  const notesVal = String(document.getElementById('cardio-quick-notes')?.value || '').trim();

  if (def.mode === 'distance' && !(distVal > 0) && !(durVal > 0)) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.errDistOrDur') : 'Bitte mindestens Kilometer oder Zeit/Pace eingeben.');
    return;
  }
  if (def.mode !== 'distance' && !(durVal > 0)) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.errDurMin') : 'Bitte Dauer in Minuten angeben.');
    return;
  }

  const actId = getOrCreateCardioActivityId(def.label);
  const isCardioType = def.mode === 'distance';
  const workout = {
    id: 'wo_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    date: dateVal,
    title: titleVal,
    activityId: actId,
    type: isCardioType ? 'cardio' : 'other',
    duration: Math.round(durVal * 10) / 10,
    ...(isCardioType ? {
      distance: Math.round(distVal * 100) / 100,
      hr: Math.round(hrVal),
      elev: Math.round(elevVal)
    } : {}),
    notes: notesVal,
    exercises: []
  };

  attachWorkoutSummary(workout, []);
  getWorkouts().push(workout);
  if (typeof saSyncWorkout === 'function') saSyncWorkout(workout);

  saveState();
  closeModal();
  render();
  openWorkoutSummaryModal(workout, []);
}

function openCardioQuickLogModal(presetName = 'Joggen') {
  const def = getSportStartActivityDef(presetName);
  cardioQuickPreset = def.id;

  const lastSame = [...getWorkouts()]
    .filter(w => w && String(w.title || getActivityName(w.activityId) || '').toLowerCase().includes(def.label.toLowerCase().slice(0, 4)))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0];

  const _t = typeof t === 'function' ? t : (k, p) => k;
  if (def.mode !== 'distance') {
    // Ultra-schlanke Dauer-Maske (z. B. Fußball, Tennis, Yoga)
    const minsList = Array.isArray(def.mins) && def.mins.length ? def.mins : [45, 60, 90, 120];
    openModal(`
      <form onsubmit="saveCardioQuickLog(event)" class="space-y-4">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h3 class="text-base font-semibold text-white">${_t('sp.logTitle', { name: sportEsc(def.label) })}</h3>
            <p class="text-[11px] text-zinc-400">${_t('sp.logSub')}</p>
          </div>
          <button type="button" onclick="closeModal()" aria-label="${sportEsc(_t('common.close'))}" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
        </div>

        <div class="grid grid-cols-4 gap-1.5">
          ${minsList.map(m => `
            <button type="button" onclick="setCardioQuickDuration(${m})"
              class="py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">
              ${m} min
            </button>
          `).join('')}
        </div>

        <div class="flex items-end gap-2.5">
          <div class="flex-1">
            <label for="cardio-quick-dur" class="text-[11px] text-zinc-400">${_t('sp.lblDuration')}</label>
            <input id="cardio-quick-dur" type="number" inputmode="numeric" min="1" placeholder="${lastSame?.duration ? Math.round(lastSame.duration) : '90'}"
              oninput="updateCardioQuickModalPreview('dur')"
              class="${SPORT_INPUT} mt-1 text-lg font-bold" />
          </div>
          <div class="rounded-2xl bg-zinc-900/80 border border-border px-3.5 py-2.5 text-right shrink-0">
            <div class="text-[10px] text-zinc-500">${_t('sp.lblBurn')}</div>
            <div id="cardio-quick-kcal" class="text-xs font-bold text-sky-400 mt-0.5">—</div>
          </div>
        </div>

        <details class="rounded-2xl bg-zinc-900/50 border border-border px-3 py-2">
          <summary class="text-[11px] text-zinc-400 cursor-pointer select-none">${_t('sp.optDateTitleNote')}</summary>
          <div class="grid grid-cols-2 gap-2 pt-2.5">
            <div>
              <label for="cardio-quick-date" class="text-[10px] text-zinc-500">${_t('sp.lblDate')}</label>
              <input id="cardio-quick-date" type="date" value="${state.selectedDate || getTodayStr()}" class="${SPORT_INPUT} mt-1 text-xs" />
            </div>
            <div>
              <label for="cardio-quick-title" class="text-[10px] text-zinc-500">${_t('sp.lblTitle')}</label>
              <input id="cardio-quick-title" type="text" autocomplete="off" data-lpignore="true" value="${sportEsc(def.label)}" class="${SPORT_INPUT} mt-1 text-xs" />
            </div>
            <div class="col-span-2">
              <label for="cardio-quick-notes" class="text-[10px] text-zinc-500">${_t('sp.lblNote')}</label>
              <input id="cardio-quick-notes" type="text" autocomplete="off" data-lpignore="true" placeholder="${sportEsc(_t('sp.phGameNote'))}" class="${SPORT_INPUT} mt-1 text-xs" />
            </div>
          </div>
        </details>

        <div class="flex gap-2">
          <button type="button" onclick="startLiveCardioWorkout('${sportEsc(def.id)}')"
            class="px-3.5 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold transition shrink-0">
            ⏱ Live
          </button>
          <button type="submit"
            class="flex-1 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-xs transition">
            ${_t('sp.saveBtn', { name: sportEsc(def.label) })}
          </button>
        </div>
      </form>
    `);
    return;
  }

  // Ultra-schlanke Distanz- & Pace-Maske (z. B. Joggen + adidas Running / GPX Import)
  const distsList = Array.isArray(def.dists) && def.dists.length ? def.dists : [3, 5, 7.5, 10];
  openModal(`
    <form onsubmit="saveCardioQuickLog(event)" class="space-y-3.5">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-white">${_t('sp.logTitle', { name: sportEsc(def.label) })}</h3>
          <p class="text-[11px] text-zinc-400">
            ${lastSame && lastSame.distance > 0 ? `${_t('sp.lastTime', { d: fmtNum(lastSame.distance, 1) })}${lastSame.duration > 0 ? _t('sp.lastTimeDur', { m: Math.round(lastSame.duration) }) : ''}` : _t('sp.kmTimePace')}
          </p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <label title="${sportEsc(_t('sp.importZipTitle'))}"
            class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-medium text-sky-300 cursor-pointer transition">
            adidas / GPX
            <input type="file" multiple accept=".zip,.gpx,.json,.xml,application/zip,application/gpx+xml,application/json" onchange="importAdidasRunningFile(event)" class="hidden" />
          </label>
          <label title="${sportEsc(_t('sp.importFolderTitle'))}"
            class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-medium text-sky-300 cursor-pointer transition">
            ${_t('sp.folderBtn')}
            <input type="file" webkitdirectory directory multiple onchange="importAdidasRunningFile(event)" class="hidden" />
          </label>
          <button type="button" onclick="closeModal()" aria-label="${sportEsc(_t('common.close'))}" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
        </div>
      </div>

      <label class="flex items-center gap-2 text-[11px] text-zinc-400 cursor-pointer">
        <input type="checkbox" ${sportImportOverwrite ? 'checked' : ''} onchange="setSportImportOverwrite(this.checked)" class="accent-cyan-500" />
        ${_t('sp.overwriteDupes')}
      </label>

      <!-- Distanz-Schnellwahl -->
      <div class="grid grid-cols-4 gap-1.5">
        ${distsList.map(d => `
          <button type="button" onclick="setCardioQuickDistance(${d})"
            class="py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-200 transition">
            ${String(d).replace('.', ',')} km
          </button>
        `).join('')}
      </div>

      <!-- Schlanke Kernfelder: km · Zeit · Pace (bidirektional) -->
      <div class="grid grid-cols-3 gap-2">
        <div>
          <label for="cardio-quick-dist" class="text-[11px] text-zinc-400">${_t('sp.lblDistKm')}</label>
          <input id="cardio-quick-dist" type="number" inputmode="decimal" step="0.01" min="0" placeholder="5,0"
            oninput="updateCardioQuickModalPreview('dist')"
            class="${SPORT_INPUT} mt-1 text-base font-bold text-center" />
        </div>
        <div>
          <label for="cardio-quick-dur" class="text-[11px] text-zinc-400">${_t('sp.lblTimeMin')}</label>
          <input id="cardio-quick-dur" type="number" inputmode="decimal" step="0.1" min="0" placeholder="28"
            oninput="updateCardioQuickModalPreview('dur')"
            class="${SPORT_INPUT} mt-1 text-base font-bold text-center" />
        </div>
        <div>
          <label for="cardio-quick-pace-input" class="text-[11px] text-zinc-400">${_t('sp.lblPaceKm')}</label>
          <input id="cardio-quick-pace-input" type="text" inputmode="text" autocomplete="off" data-lpignore="true" placeholder="5:30"
            oninput="updateCardioQuickModalPreview('pace')"
            class="${SPORT_INPUT} mt-1 text-base font-bold text-center" />
        </div>
      </div>

      <!-- Kompakte Live-Zeile -->
      <div class="rounded-2xl bg-zinc-900/80 border border-border px-3 py-2 flex items-center justify-between gap-2 text-xs">
        <span id="cardio-quick-pace" class="font-semibold text-cyan-400 truncate">—</span>
        <span id="cardio-quick-kcal" class="font-semibold text-sky-400 shrink-0">—</span>
      </div>

      <!-- Optionale Zusatzfelder (eingeklappt für maximale Ruhe) -->
      <details class="rounded-2xl bg-zinc-900/50 border border-border px-3 py-2">
        <summary class="text-[11px] text-zinc-400 cursor-pointer select-none">${_t('sp.optDateHrElev')}</summary>
        <div class="space-y-2 pt-2.5">
          <div class="grid grid-cols-3 gap-2">
            <div>
              <label for="cardio-quick-date" class="text-[10px] text-zinc-500">${_t('sp.lblDate')}</label>
              <input id="cardio-quick-date" type="date" value="${state.selectedDate || getTodayStr()}" class="${SPORT_INPUT} mt-1 text-xs" />
            </div>
            <div>
              <label for="cardio-quick-hr" class="text-[10px] text-zinc-500">${_t('sp.lblAvgHr')}</label>
              <input id="cardio-quick-hr" type="number" inputmode="numeric" min="0" placeholder="—" class="${SPORT_INPUT} mt-1 text-xs" />
            </div>
            <div>
              <label for="cardio-quick-elev" class="text-[10px] text-zinc-500">${_t('sp.lblElev')}</label>
              <input id="cardio-quick-elev" type="number" inputmode="numeric" min="0" placeholder="—" class="${SPORT_INPUT} mt-1 text-xs" />
            </div>
          </div>
          <div class="flex gap-2.5 overflow-x-auto snap-x-cards no-scrollbar pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 sm:gap-2 sm:overflow-visible">
            <div>
              <label for="cardio-quick-title" class="text-[10px] text-zinc-500">${_t('sp.lblTitle')}</label>
              <input id="cardio-quick-title" type="text" autocomplete="off" data-lpignore="true" value="${sportEsc(def.label)}" class="${SPORT_INPUT} mt-1 text-xs" />
            </div>
            <div>
              <label for="cardio-quick-notes" class="text-[10px] text-zinc-500">${_t('sp.lblNote')}</label>
              <input id="cardio-quick-notes" type="text" autocomplete="off" data-lpignore="true" placeholder="${sportEsc(_t('sp.phEasyRun'))}" class="${SPORT_INPUT} mt-1 text-xs" />
            </div>
          </div>
        </div>
      </details>

      <div class="flex gap-2">
        <button type="button" onclick="startLiveCardioWorkout('${sportEsc(def.id)}')"
          class="px-3.5 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-semibold transition shrink-0">
          ⏱ Live
        </button>
        <button type="submit"
          class="flex-1 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-xs transition">
          ${_t('sp.saveBtn', { name: sportEsc(def.label) })}
        </button>
      </div>
    </form>
  `);
}

function getActivityName(id) {
  const a = (state.sportHabits || []).find(h => h.id === id);
  return a ? a.name : 'Training';
}

function epley1RM(kg, reps) {
  if (!(kg > 0) || !(reps > 0)) return 0;
  return reps === 1 ? kg : kg * (1 + reps / 30);
}

function workoutVolume(w) {
  let v = 0;
  (w.exercises || []).forEach(ex => (ex.sets || []).forEach(s => {
    v += (Number(s.kg) || 0) * (Number(s.reps) || 0);
  }));
  return v;
}

function workoutSetCount(w) {
  return (w.exercises || []).reduce((a, e) => a + (e.sets || []).length, 0);
}

function fmtNum(n, d = 1) {
  const r = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
  return String(r).replace('.', ',');
}

function fmtDuration(min) {
  min = Number(min) || 0;
  if (min <= 0) return '—';
  const h = Math.floor(min / 60);
  const m = Math.round(min - h * 60);
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m} min`;
}

function fmtPace(minPerKm) {
  if (!(minPerKm > 0) || !isFinite(minPerKm)) return '—';
  let m = Math.floor(minPerKm);
  let s = Math.round((minPerKm - m) * 60);
  if (s === 60) { m++; s = 0; }
  return `${m}:${String(s).padStart(2, '0')} /km`;
}

function fmtSetCompact(s) {
  const badge = s.t === 'd' ? '<span class="text-cyan-400">D </span>' : (s.t === 'w' ? '<span class="text-sky-400">W </span>' : '');
  if (Number(s.sec) > 0 && !(Number(s.reps) > 0)) {
    const kgPrefix = Number(s.kg) > 0 ? `${fmtNum(Number(s.kg), 1)}kg·` : '';
    return `${badge}${kgPrefix}${Math.round(Number(s.sec))}s`;
  }
  const kg = Number(s.kg) || 0;
  const reps = Number(s.reps) || 0;
  return kg > 0 ? `${badge}${fmtNum(kg, 1)}×${reps}` : `${badge}BW×${reps}`;
}

function isExerciseTimed(ex) {
  if (ex.timed !== undefined) return Boolean(ex.timed);
  const sets = ex.sets || [];
  if (sets.length && sets.some(s => Number(s.sec) > 0) && sets.every(s => !(Number(s.reps) > 0))) return true;
  const catHit = EXERCISE_CATALOG.find(c => c.name.toLowerCase() === String(ex.name || '').toLowerCase());
  return Boolean(catHit && catHit.timed);
}

function getExerciseMetaMap() {
  const map = new Map();
  getWorkouts().forEach(w => {
    (w.exercises || []).forEach(ex => {
      if (!ex.name || !(ex.sets || []).length) return;
      const cur = map.get(ex.name) || { name: ex.name, category: 'Other', count: 0 };
      cur.count += ex.sets.length;
      if (ex.category && ex.category !== 'Other') cur.category = normalizeMuscleGroup(ex.category);
      map.set(ex.name, cur);
    });
  });
  return map;
}

function getAllCatalogExercises() {
  const metaMap = getExerciseMetaMap();
  const customMeta = (state.exerciseMeta && typeof state.exerciseMeta === 'object') ? state.exerciseMeta : {};
  const byKey = new Map();
  EXERCISE_CATALOG.forEach(c => {
    const used = metaMap.get(c.name);
    const saved = customMeta[c.name.toLowerCase()];
    byKey.set(c.name.toLowerCase(), {
      name: c.name,
      category: saved?.category ? normalizeMuscleGroup(saved.category) : c.category,
      timed: saved?.timed !== undefined ? Boolean(saved.timed) : Boolean(c.timed),
      count: used ? used.count : 0
    });
  });
  metaMap.forEach(m => {
    const k = m.name.toLowerCase();
    const saved = customMeta[k];
    if (!byKey.has(k)) {
      byKey.set(k, {
        name: m.name,
        category: saved?.category ? normalizeMuscleGroup(saved.category) : m.category,
        timed: saved?.timed !== undefined ? Boolean(saved.timed) : false,
        count: m.count
      });
    }
  });
  Object.values(customMeta).forEach(cm => {
    const clean = String(cm?.name || '').trim();
    if (!clean) return;
    const k = clean.toLowerCase();
    if (!byKey.has(k)) {
      byKey.set(k, {
        name: clean,
        category: normalizeMuscleGroup(cm.category || 'Other'),
        timed: Boolean(cm.timed),
        count: 0
      });
    }
  });
  return [...byKey.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'de'));
}

function lastSetsFor(name, excludeId) {
  const canon = canonicalizeExercise(name, 'Other').name.toLowerCase();
  if (!canon) return null;
  const list = [...getWorkouts()].filter(w => w.id !== excludeId).sort((a, b) => b.date.localeCompare(a.date));
  for (const w of list) {
    const ex = (w.exercises || []).find(e => canonicalizeExercise(e.name, e.category).name.toLowerCase() === canon);
    if (ex && ex.sets && ex.sets.length) {
      return {
        category: ex.category ? normalizeMuscleGroup(ex.category) : canonicalizeExercise(name, 'Other').category,
        timed: isExerciseTimed(ex),
        sets: ex.sets.map(s => ({
          kg: Number(s.kg) > 0 ? Number(s.kg) : '',
          reps: Number(s.reps) > 0 ? Number(s.reps) : '',
          sec: Number(s.sec) > 0 ? Number(s.sec) : '',
          t: s.t || '',
          done: false
        }))
      };
    }
  }
  return null;
}

// Progressive Overload (Doppelte Progression): Basis ist das letzte Training der Übung.
// - Alle Arbeitssätze ≥ OVERLOAD_REP_CEILING Wdh. → mehr Gewicht, Wdh. zurück auf OVERLOAD_REP_RESET
// - sonst gleiches Gewicht, +1 Wdh. beim schwächsten Satz
const OVERLOAD_REP_CEILING = 10;
const OVERLOAD_REP_RESET = 8;
const OVERLOAD_BW_REP_CEILING = 12;

function getOverloadSuggestion(name, excludeId) {
  const prev = lastSetsFor(name, excludeId);
  if (!prev || prev.timed) return null;
  // Körpergewichts-Übungen (kg leer/0) zählen mit; dort liegt die Schwelle höher
  const work = prev.sets.filter(s => s.t !== 'w' && s.t !== 'd' && Number(s.reps) > 0);
  if (!work.length) return null;
  const topKg = Math.max(...work.map(s => Number(s.kg) || 0));
  const atTop = work.filter(s => (Number(s.kg) || 0) === topKg);
  const minReps = Math.min(...atTop.map(s => Number(s.reps)));
  const ceiling = topKg > 0 ? OVERLOAD_REP_CEILING : OVERLOAD_BW_REP_CEILING;
  const step = topKg === 0 ? 2.5 : (prev.category === 'Legs' || prev.category === 'Back' ? 5 : 2.5);
  if (minReps >= ceiling) {
    return { kind: 'weight', kg: topKg + step, reps: OVERLOAD_REP_RESET, sets: atTop.length, bw: topKg === 0 };
  }
  return { kind: 'reps', kg: topKg, reps: minReps + 1, sets: atTop.length, bw: topKg === 0 };
}

function overloadSuggestionHtml(name, excludeId) {
  const sg = getOverloadSuggestion(name, excludeId);
  if (!sg) return '';
  const es = typeof appLang !== 'undefined' && appLang === 'es';
  const target = sg.kg > 0
    ? `${fmtNum(sg.kg, 1)} kg × ${sg.reps}`
    : `BW × ${sg.reps}`;
  const label = sg.kind === 'weight'
    ? (sg.bw
      ? (es ? 'Sugerencia: añadir peso extra' : 'Vorschlag: Zusatzgewicht probieren')
      : (es ? 'Sugerencia: subir peso' : 'Vorschlag: Gewicht steigern'))
    : (es ? 'Sugerencia: +1 repetición' : 'Vorschlag: +1 Wdh.');
  return `<div class="text-[11px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 rounded-xl px-2.5 py-1.5">💡 ${label}: <strong>${sg.sets}× ${target}</strong></div>`;
}

function getRecentWorkoutTemplates(limit = 5) {
  const sorted = [...getWorkouts()]
    .filter(w => w.type === 'strength' && (w.exercises || []).length > 0)
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
  const seen = new Set();
  const out = [];
  for (const w of sorted) {
    const label = (w.title || getActivityName(w.activityId) || 'Training').trim();
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ workout: w, label });
    if (out.length >= limit) break;
  }
  return out;
}

// ---------- ENTWURF-PERSISTENZ (LIVE-WORKOUT IM GYM) ----------
function saveSportDraftLocal() {
  try {
    if (sportDraft && !sportDraft.id) {
      localStorage.setItem(SPORT_DRAFT_KEY, JSON.stringify(sportDraft));
    }
  } catch (e) {}
}

function loadSportDraftLocal() {
  try {
    const raw = localStorage.getItem(SPORT_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function clearSportDraftLocal() {
  try { localStorage.removeItem(SPORT_DRAFT_KEY); } catch (e) {}
}

// ---------- LIVE-STOPPUHR & PAUSEN-TIMER ----------
function getDraftElapsedMs(d) {
  if (!d) return 0;
  let ms = Number(d.elapsedMs) || 0;
  if (d.timerRunning && d.timerStartedAt) {
    ms += Math.max(0, Date.now() - Number(d.timerStartedAt));
  }
  return ms;
}

function fmtClockMs(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const SPORT_DEFAULT_REST_SECONDS = 180; // Standard-Pausendauer: 3 Minuten

function fmtRestPresetLabel(sec) {
  const s = Math.max(15, Math.round(Number(sec) || 90));
  if (s < 120) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem === 0 ? `${m}m` : `${m}:${String(rem).padStart(2, '0')}`;
}

function fmtRestClock(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Pausenlänge in 30s-Schritten ändern.
// Läuft gerade eine Pause, wird auch die Restzeit um denselben Betrag verschoben.
function adjustSportRestSeconds(deltaSec) {
  const cur = getSportAutoRestConfig();
  const next = Math.max(30, Math.min(600, cur.seconds + deltaSec));
  if (next === cur.seconds) return;
  state.autoRestConfig = { ...cur, seconds: next };
  saveState();

  if (sportRestEndMs) shiftRunningRest((next - cur.seconds) * 1000);
  render();
}

// Verschiebt das Ende der laufenden Pause (Restzeit, Alarm, Balken, PiP und Sperrbildschirm folgen mit)
function shiftRunningRest(deltaMs) {
  if (!sportRestEndMs) return;
  const now = Date.now();
  const newEnd = Math.max(now + 5000, sportRestEndMs + deltaMs);
  sportRestTotalMs = Math.max(5000, sportRestTotalMs + (newEnd - sportRestEndMs));
  sportRestEndMs = newEnd;
  sportRestFinishedVisible = false;
  persistSportRestTimerState(false);
  if (sportRestTimeout) clearTimeout(sportRestTimeout);
  sportRestTimeout = setTimeout(updateSportRestTimerDom, newEnd - now + 60);
  if (typeof scheduleRestAlarmSound === 'function') scheduleRestAlarmSound((newEnd - now) / 1000);
  showRestOngoingNotification();
  drawRestPipCanvas();
  emitRestTimerEvent('shift', { deltaMs });
  updateSportRestTimerDom();
}

function adjustRunningRest(deltaSec) {
  shiftRunningRest(deltaSec * 1000);
}

function getSportAutoRestConfig() {
  state.autoRestConfig = normalizeAutoRestConfig(state.autoRestConfig);
  return state.autoRestConfig;
}

function toggleSportAutoRestStart() {
  const cur = getSportAutoRestConfig();
  state.autoRestConfig = { ...cur, autoStart: !cur.autoStart };
  saveState();
  render();
}

// Nach jedem abgehakten Satz: Pause nur automatisch starten, wenn der Nutzer das aktiviert hat.
function triggerAutoRestForCompletedSet() {
  if (!sportDraft || sportDraft.id) return;
  const cfg = getSportAutoRestConfig();
  if (!cfg.autoStart) return;
  startSportRestTimer(cfg.seconds);
}

// Nächster noch offener Satz des laufenden Trainings (für den Hinweis nach der Pause)
function getNextOpenSetHint() {
  const d = sportDraft;
  if (!d || d.id || !Array.isArray(d.exercises)) return '';
  for (const ex of d.exercises) {
    const sets = ex.sets || [];
    const idx = sets.findIndex(s => !s.done);
    if (idx >= 0) return (ex.name || 'Übung') + ' · Satz ' + (idx + 1) + '/' + sets.length;
  }
  return '';
}

function startSportRestTimer(seconds) {
  const secs = Math.max(15, Math.min(600, Math.round(Number(seconds) || SPORT_DEFAULT_REST_SECONDS)));
  sportRestCompletionTriggered = false;
  sportRestFinishedVisible = false;
  sportRestRunId = 'rest_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  sportRestEndMs = Date.now() + secs * 1000;
  sportRestTotalMs = secs * 1000;
  if (sportRestInterval) clearInterval(sportRestInterval);
  if (sportRestTimeout) clearTimeout(sportRestTimeout);
  // Audio im Tap freischalten und den Wecker im Audio-Takt einplanen (klingelt auch bei gedrosselten Timern)
  if (typeof primeRestAlarmAudio === 'function') primeRestAlarmAudio();
  if (typeof dismissRestAlarm === 'function') dismissRestAlarm();
  if (typeof scheduleRestAlarmSound === 'function') scheduleRestAlarmSound(secs);
  persistSportRestTimerState(false);
  // Kein automatisches PiP-/Overlay-Fenster mehr: Statusleiste + schlanker Header-Balken halten die App bedienbar.
  showRestOngoingNotification();
  emitRestTimerEvent('start', { seconds: secs });
  updateSportRestTimerDom();
  sportRestInterval = setInterval(updateSportRestTimerDom, 500);
  sportRestTimeout = setTimeout(updateSportRestTimerDom, secs * 1000 + 60);
}

function stopSportRestTimer() {
  const hadTimer = !!sportRestEndMs || sportRestFinishedVisible;
  sportRestCompletionTriggered = false;
  sportRestFinishedVisible = false;
  sportRestEndMs = 0;
  sportRestRunId = '';
  if (sportRestInterval) {
    clearInterval(sportRestInterval);
    sportRestInterval = null;
  }
  if (sportRestTimeout) {
    clearTimeout(sportRestTimeout);
    sportRestTimeout = null;
  }
  persistSportRestTimerState(false);
  if (typeof cancelRestAlarmSound === 'function') cancelRestAlarmSound();
  closeRestPip();
  closeRestOngoingNotification();
  if (hadTimer) emitRestTimerEvent('stop', {});
  updateSportRestTimerDom();
}

function clearRestBarFinishedState() {
  sportRestFinishedVisible = false;
  updateRestBar();
}

// Pause ist abgelaufen: Alarm exakt einmal pro Lauf (Idempotenz) auslösen
function finishSportRestTimer() {
  if (sportRestCompletionTriggered) return;
  if (sportRestRunId && sportRestLastFiredId === sportRestRunId) return;
  sportRestCompletionTriggered = true;
  if (sportRestRunId) sportRestLastFiredId = sportRestRunId;
  sportRestEndMs = 0;
  sportRestFinishedVisible = true;
  persistSportRestTimerState(true);
  if (sportRestInterval) { clearInterval(sportRestInterval); sportRestInterval = null; }
  if (sportRestTimeout) { clearTimeout(sportRestTimeout); sportRestTimeout = null; }
  closeRestPip();
  updateRestBar();
  updateRestPipButton();
  const el = document.getElementById('sport-rest-display');
  if (el) {
    el.textContent = 'Pause vorbei!';
    el.className = 'text-xs font-bold text-cyan-400';
  }
  emitRestTimerEvent('finish', {});
  if (typeof notifyRestTimerFinished === 'function') {
    notifyRestTimerFinished();
  } else {
    try { if (navigator.vibrate) navigator.vibrate([180, 140, 180]); } catch (e) {}
  }
}

function restoreSportRestTimerFromStorage() {
  const saved = readSportRestTimerState();
  if (!saved) return;
  if (saved.lastFiredId) sportRestLastFiredId = saved.lastFiredId;
  if (!saved.endMs) return;
  // Bereits ausgelöste Pause nicht erneut feuern
  if (saved.fired || (saved.id && saved.id === sportRestLastFiredId)) {
    return;
  }
  sportRestRunId = saved.id || ('rest_' + saved.endMs);
  sportRestTotalMs = Math.max(5000, Number(saved.totalMs) || SPORT_DEFAULT_REST_SECONDS * 1000);
  sportRestEndMs = Number(saved.endMs) || 0;
  sportRestCompletionTriggered = false;
  sportRestFinishedVisible = false;
  const leftMs = sportRestEndMs - Date.now();
  if (leftMs <= 0) {
    finishSportRestTimer();
    return;
  }
  if (sportRestInterval) clearInterval(sportRestInterval);
  if (sportRestTimeout) clearTimeout(sportRestTimeout);
  sportRestInterval = setInterval(updateSportRestTimerDom, 500);
  sportRestTimeout = setTimeout(updateSportRestTimerDom, leftMs + 60);
  updateSportRestTimerDom();
  showRestOngoingNotification();
}

function syncSportRestTimerOnWake() {
  const now = Date.now();
  // Verhindert Mehrfach-Ausführung wenn visibilitychange + pageshow + focus gleichzeitig feuern
  if (now - sportRestLastWakeCheckMs < 250) return;
  sportRestLastWakeCheckMs = now;
  if (sportRestEndMs) {
    updateSportRestTimerDom();
    return;
  }
  restoreSportRestTimerFromStorage();
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncSportRestTimerOnWake();
});
window.addEventListener('pageshow', syncSportRestTimerOnWake);
window.addEventListener('focus', syncSportRestTimerOnWake);

// ---------- PAUSEN-BALKEN (unter dem Header, nicht-überlagernd) ----------
function fmtRestBarClock(rem) {
  return Math.floor(rem / 60) + ':' + String(rem % 60).padStart(2, '0');
}

function updateRestBar() {
  const bar = document.getElementById('restBar');
  if (!bar) return;
  const titleEl = document.getElementById('restBarTitle');
  const timeEl = document.getElementById('restBarTime');
  const fillEl = document.getElementById('restBarFill');
  const dismissBtn = document.getElementById('restBarDismissBtn');
  const runBtns = bar.querySelectorAll('[data-rest-run-btn]');
  if (!sportRestEndMs && !sportRestFinishedVisible) {
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  if (sportRestFinishedVisible && !sportRestEndMs) {
    if (titleEl) titleEl.textContent = 'Pause vorbei';
    if (timeEl) timeEl.textContent = '0:00';
    if (fillEl) fillEl.style.width = '0%';
    if (dismissBtn) dismissBtn.classList.remove('hidden');
    runBtns.forEach(b => b.classList.add('hidden'));
    return;
  }
  if (titleEl) titleEl.textContent = 'Pause';
  if (dismissBtn) dismissBtn.classList.add('hidden');
  runBtns.forEach(b => b.classList.remove('hidden'));
  const leftMs = Math.max(0, sportRestEndMs - Date.now());
  const total = Math.max(1000, sportRestTotalMs || leftMs);
  if (timeEl) timeEl.textContent = fmtRestBarClock(Math.ceil(leftMs / 1000));
  if (fillEl) fillEl.style.width = Math.max(0, Math.min(100, (leftMs / total) * 100)).toFixed(1) + '%';
}

// ---------- PICTURE-IN-PICTURE (Canvas-Stream-PiP für schwebenden Countdown) ----------
function isRestPipSupported() {
  try {
    return typeof document !== 'undefined'
      && !!document.pictureInPictureEnabled
      && typeof HTMLCanvasElement !== 'undefined'
      && typeof HTMLCanvasElement.prototype.captureStream === 'function'
      && typeof HTMLVideoElement !== 'undefined'
      && typeof HTMLVideoElement.prototype.requestPictureInPicture === 'function';
  } catch (e) {
    return false;
  }
}

function isRestPipActive() {
  try {
    return !!(typeof document !== 'undefined' && document.pictureInPictureElement && sportRestPipVideo && document.pictureInPictureElement === sportRestPipVideo);
  } catch (e) {
    return false;
  }
}

function drawRestPipCanvas() {
  if (!sportRestPipCanvas) return;
  const ctx = sportRestPipCanvas.getContext('2d');
  if (!ctx) return;
  const w = sportRestPipCanvas.width;
  const h = sportRestPipCanvas.height;
  const now = Date.now();
  const leftMs = sportRestEndMs ? Math.max(0, sportRestEndMs - now) : 0;
  const totalMs = Math.max(1000, sportRestTotalMs || leftMs || 1000);
  const ratio = sportRestEndMs ? Math.max(0, Math.min(1, leftMs / totalMs)) : 0;
  const remSec = Math.ceil(leftMs / 1000);
  const clock = fmtRestBarClock(remSec);
  const hint = typeof getNextOpenSetHint === 'function' ? getNextOpenSetHint() : '';

  ctx.fillStyle = '#0b1118';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#1c2530';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  ctx.fillStyle = '#22d3ee';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sportRestEndMs ? 'PAUSE' : 'PAUSE VORBEI', w / 2, 46);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 96px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(clock, w / 2, 128);

  if (hint) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    const clipped = hint.length > 36 ? hint.slice(0, 35) + '…' : hint;
    ctx.fillText(clipped, w / 2, 192);
  }

  const barX = 36, barY = 224, barW = w - 72, barH = 14;
  ctx.fillStyle = '#1c2530';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(barX, barY, Math.round(barW * ratio), barH);
}

function cleanupRestPipMedia(removeVideo) {
  if (sportRestPipStream) {
    try { sportRestPipStream.getTracks().forEach(t => t.stop()); } catch (e) {}
    sportRestPipStream = null;
  }
  if (sportRestPipVideo) {
    try { sportRestPipVideo.pause(); } catch (e) {}
    try { sportRestPipVideo.srcObject = null; } catch (e) {}
    if (removeVideo) {
      try { sportRestPipVideo.remove(); } catch (e) {}
      sportRestPipVideo = null;
    }
  }
  if (removeVideo) sportRestPipCanvas = null;
}

function ensureRestPipMedia() {
  if (!sportRestPipCanvas) {
    sportRestPipCanvas = document.createElement('canvas');
    sportRestPipCanvas.width = 480;
    sportRestPipCanvas.height = 270;
  }
  drawRestPipCanvas();
  if (!sportRestPipVideo) {
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.autoplay = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    v.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
    v.addEventListener('leavepictureinpicture', () => {
      cleanupRestPipMedia(false);
      updateRestPipButton();
    });
    document.body.appendChild(v);
    sportRestPipVideo = v;
  }
  if (!sportRestPipStream) {
    sportRestPipStream = sportRestPipCanvas.captureStream(2);
    sportRestPipVideo.srcObject = sportRestPipStream;
  }
}

function openRestPip() {
  try {
    if (!sportRestEndMs || !isRestPipSupported() || isRestPipActive() || sportRestPipOpening) return;
    sportRestPipOpening = true;
    ensureRestPipMedia();
    drawRestPipCanvas();
    const playPromise = sportRestPipVideo.play();
    Promise.resolve(playPromise)
      .then(() => {
        if (!sportRestEndMs || isRestPipActive() || !sportRestPipVideo) return;
        return sportRestPipVideo.requestPictureInPicture();
      })
      .catch(() => {})
      .finally(() => {
        sportRestPipOpening = false;
        updateRestPipButton();
      });
  } catch (e) {
    sportRestPipOpening = false;
    updateRestPipButton();
  }
}

function closeRestPip() {
  sportRestPipOpening = false;
  try {
    if (typeof document !== 'undefined' && document.pictureInPictureElement && (!sportRestPipVideo || document.pictureInPictureElement === sportRestPipVideo)) {
      document.exitPictureInPicture().catch(() => {});
    }
  } catch (e) {}
  cleanupRestPipMedia(true);
  updateRestPipButton();
}

function updateRestPipButton() {
  const show = !!sportRestEndMs && isRestPipSupported() && !isRestPipActive();
  const barBtn = document.getElementById('restBarPipBtn');
  if (barBtn) barBtn.classList.toggle('hidden', !show);
  const liveBtn = document.getElementById('sportRestPipBtn');
  if (liveBtn) liveBtn.classList.toggle('hidden', !show);
}

// ---------- SPERRBILDSCHIRM / STATUSLEISTE (laufende Benachrichtigung) ----------
// Wie die Timer-App: eine stille, dauerhafte Benachrichtigung, solange die Pause läuft.
// Kein Audio -> Spotify & Co. laufen ungestört weiter. Webseiten können keinen Live-Countdown
// in der Benachrichtigung anzeigen, deshalb steht das Pausenende als Uhrzeit darin.
function restNotifSupported() {
  return typeof Notification !== 'undefined';
}

function getRestNotifStatusInfo() {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  if (typeof Notification === 'undefined') {
    return { code: 'unsupported', label: _t('sp.restNotifUnsupported'), cls: 'text-zinc-500 border-zinc-700/60 bg-zinc-900/70', canRequest: false };
  }
  if (typeof getReminderConfig === 'function' && getReminderConfig().restTimerNotify === false) {
    return { code: 'disabled', label: _t('sp.restNotifDisabled'), cls: 'text-zinc-400 border-zinc-700/60 bg-zinc-900/70', canRequest: false };
  }
  if (Notification.permission === 'denied') {
    return { code: 'denied', label: _t('sp.restNotifDenied'), cls: 'text-rose-300 border-rose-500/40 bg-rose-500/10', canRequest: false };
  }
  if (Notification.permission !== 'granted') {
    return { code: 'default', label: _t('sp.restNotifDefault'), cls: 'text-amber-300 border-amber-500/40 bg-amber-500/10', canRequest: true };
  }
  if (sportRestNotifStatus === 'error') {
    return { code: 'error', label: _t('sp.restNotifError') + (sportRestNotifError ? `: ${sportRestNotifError}` : ''), cls: 'text-amber-300 border-amber-500/40 bg-amber-500/10', canRequest: false };
  }
  const hasSw = typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.controller;
  return {
    code: 'granted',
    label: hasSw ? _t('sp.restNotifActive') : _t('sp.restNotifLoading'),
    cls: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10',
    canRequest: false
  };
}

async function requestRestNotifPermissionFromSport() {
  try {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      sportRestNotifStatus = 'ok';
      sportRestNotifError = '';
      if (sportRestEndMs) await showRestOngoingNotification();
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.restNotifEnabledToast') : 'Statusleisten-Benachrichtigung aktiviert.');
    }
    render();
  } catch (e) {}
}

async function showRestOngoingNotification() {
  try {
    if (!sportRestEndMs) return;
    if (!restNotifSupported()) {
      sportRestNotifStatus = 'unsupported';
      return;
    }
    // Unabhängig vom globalen Erinnerungs-Schalter: nur Pausentimer-Option + erteilte Berechtigung prüfen
    if (typeof getReminderConfig === 'function' && getReminderConfig().restTimerNotify === false) {
      sportRestNotifStatus = 'disabled';
      return;
    }
    if (Notification.permission !== 'granted') {
      sportRestNotifStatus = 'permission-' + Notification.permission;
      return;
    }
    if (!sportRestEndMs) return;
    const esN = typeof appLang !== 'undefined' && appLang === 'es';
    const enN = typeof appLang !== 'undefined' && appLang === 'en';
    const locN = esN ? 'es-ES' : (typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE');
    const endClock = new Date(sportRestEndMs).toLocaleTimeString(locN, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const leftSec = Math.max(0, Math.ceil((sportRestEndMs - Date.now()) / 1000));
    const remStr = fmtRestBarClock(leftSec);
    const hint = typeof getNextOpenSetHint === 'function' ? getNextOpenSetHint() : '';
    const title = esN ? `⏱ Descanso · fin ${endClock}` : (enN ? `⏱ Rest until ${endClock}` : `⏱ Pause bis ${endClock} Uhr`);
    const body = (esN ? `Restan ${remStr} min` : (enN ? `About ${remStr} min left` : `Restzeit ca. ${remStr} Min.`))
      + (hint ? (esN ? '\nDespués: ' : (enN ? '\nNext: ' : '\nDanach: ')) + hint : '');
    const iconUrl = typeof resolveEmberAssetUrl === 'function' ? resolveEmberAssetUrl('./icon-192.png') : './icon-192.png';
    const swOpts = {
      body,
      tag: 'rest-timer',
      icon: iconUrl,
      badge: iconUrl,
      silent: true,
      requireInteraction: true,
      renotify: false,
      timestamp: sportRestEndMs,
      actions: [
        { action: 'add30', title: '+30s' },
        { action: 'skip', title: esN ? 'Saltar' : (typeof t === 'function' ? t('sp.restNotifSkip') : 'Überspringen') }
      ],
      data: { kind: 'rest' }
    };
    const reg = typeof getSwReadyWithTimeout === 'function'
      ? await getSwReadyWithTimeout(2000)
      : (typeof navigator !== 'undefined' && navigator.serviceWorker ? await navigator.serviceWorker.ready : null);
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(title, swOpts);
      sportRestNotifStatus = 'ok';
      sportRestNotifError = '';
      return;
    }
    // Fallback ohne Service-Worker-exklusive Felder (actions/vibrate/renotify)
    const winOpts = typeof buildSafeWindowNotificationOpts === 'function'
      ? buildSafeWindowNotificationOpts(swOpts)
      : { body, tag: 'rest-timer', icon: iconUrl, silent: true };
    new Notification(title, winOpts);
    sportRestNotifStatus = 'ok';
    sportRestNotifError = '';
  } catch (e) {
    sportRestNotifStatus = 'error';
    sportRestNotifError = e && e.message ? String(e.message).slice(0, 60) : 'Blockiert';
  }
}

async function closeRestOngoingNotification() {
  try {
    if (typeof Notification === 'undefined' || typeof navigator === 'undefined' || !navigator.serviceWorker) return;
    const reg = typeof getSwReadyWithTimeout === 'function'
      ? await getSwReadyWithTimeout(1500)
      : await navigator.serviceWorker.ready;
    if (!reg || typeof reg.getNotifications !== 'function') return;
    const list1 = await reg.getNotifications({ tag: 'rest-timer' });
    list1.forEach(n => n.close());
    const list2 = await reg.getNotifications({ tag: 'ff-rest-ongoing' });
    list2.forEach(n => n.close());
  } catch (e) {}
}

// Aktionen aus der Benachrichtigung (vom Service Worker weitergereicht)
if (typeof navigator !== 'undefined' && navigator.serviceWorker && navigator.serviceWorker.addEventListener) {
  navigator.serviceWorker.addEventListener('message', (ev) => {
    const type = ev && ev.data && ev.data.type;
    if (type === 'ff-rest-skip' && (sportRestEndMs || sportRestFinishedVisible)) {
      stopSportRestTimer();
      render();
    } else if (type === 'ff-rest-add30' && sportRestEndMs) {
      adjustRunningRest(30);
    } else if (type === 'ff-rest-dismiss') {
      if (typeof dismissRestAlarm === 'function') dismissRestAlarm();
    }
  });
}

function updateSportRestTimerDom() {
  if (sportRestEndMs && Date.now() >= sportRestEndMs) {
    finishSportRestTimer();
    return;
  }
  updateRestBar();
  updateRestPipButton();
  if (isRestPipActive()) drawRestPipCanvas();
  const el = document.getElementById('sport-rest-display');
  if (!el) return;
  if (!sportRestEndMs) {
    el.textContent = 'Pausen-Timer';
    el.className = 'text-xs font-medium text-zinc-400 tabular-nums';
    return;
  }
  const rem = Math.ceil((sportRestEndMs - Date.now()) / 1000);
  const m = Math.floor(rem / 60);
  const s = rem % 60;
  el.textContent = `Pause ${m}:${String(s).padStart(2, '0')}`;
  el.className = 'text-xs font-bold text-cyan-300 tabular-nums';
}

// ---------- REPCOUNT & KONSOLIDIERTES TRAIN LOG (CSV / XLSX) IMPORT ----------
function parseCsvRfc4180(text, delimiter = ',') {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (c === '"' && next === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        field += c;
      }
    } else {
      if (c === '"') {
        inQuotes = true;
      } else if (c === delimiter) {
        row.push(field);
        field = '';
      } else if (c === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (c === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += c;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function parseLocaleFloat(val) {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const s = String(val).trim().replace(/\s+/g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

function normalizeImportDateStr(raw) {
  if (raw instanceof Date && !isNaN(raw)) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const d = String(raw.getDate()).padStart(2, '0');
    return { dateStr: `${y}-${m}-${d}`, startTime: '' };
  }
  // Excel Serial-Datum abfangen
  if (typeof raw === 'number' && raw > 20000 && raw < 80000) {
    const utcDays = Math.floor(raw - 25569);
    const dt = new Date(utcDays * 86400 * 1000);
    if (!isNaN(dt)) {
      return {
        dateStr: dt.toISOString().slice(0, 10),
        startTime: ''
      };
    }
  }
  const str = String(raw || '').trim();
  const iso = str.match(/^(\d{4}-\d{2}-\d{2})(?:[\sT](\d{2}:\d{2}))?/);
  if (iso) return { dateStr: iso[1], startTime: iso[2] || '' };

  const de = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[\sT](\d{2}:\d{2}))?/);
  if (de) {
    return {
      dateStr: `${de[3]}-${de[2].padStart(2, '0')}-${de[1].padStart(2, '0')}`,
      startTime: de[4] || ''
    };
  }
  return null;
}

function parseTrainLogRows(rows, activityId, sourceTag = 'consolidated') {
  if (!Array.isArray(rows) || rows.length < 2) {
    throw new Error(typeof t === 'function' ? t('sp.tlNoRows') : 'Die Datei enthält keine Datenzeilen.');
  }

  const header = rows[0].map(h => String(h || '').trim().toLowerCase());
  const findCol = (...candidates) => {
    for (const c of candidates) {
      const i = header.indexOf(c.toLowerCase());
      if (i >= 0) return i;
    }
    return -1;
  };

  // Unterstützt "Train Log - Konsolidiert für Ember" UND klassisches RepCount-Format
  const iDate = findCol('datum', 'date', 'workout start');
  const iEnd = findCol('workout end');
  const iEx = findCol('übung', 'uebung', 'exercise', 'excercise');
  const iCat = findCol('bereich / muskelgruppe', 'muskelgruppe / bereich', 'category', 'muskelgruppe');
  const iWeight = findCol('gewicht_kg', 'weight [kg]', 'weight', 'gewicht');
  const iAddWeight = findCol('zusatzgewicht_kg', 'additional weight [kg]', 'add. weight', 'zusatzgewicht');
  const iReps = findCol('wiederholungen', 'reps', 'wdh');
  const iDur = findCol('duration', 'time', 'dauer');
  const iNotes = findCol('anmerkungen', 'comments', 'notes', 'notizen');
  const iName = findCol('name', 'workout', 'title');
  const iSetType = findCol('set type', 'satztyp');

  if (iDate < 0 || iEx < 0) {
    throw new Error(typeof t === 'function' ? t('sp.tlMissingCols') : 'Pflichtspalten "Datum" (oder "Date") und "Übung" (oder "Exercise") nicht gefunden.');
  }

  const byWorkout = new Map();
  let totalSets = 0;

  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    if (!cols || cols.length < 2) continue;

    const parsedDate = normalizeImportDateStr(cols[iDate]);
    const rawExName = String(cols[iEx] || '').trim();
    if (!parsedDate || !rawExName) continue;

    const { dateStr, startTime } = parsedDate;
    const baseKg = iWeight >= 0 ? parseLocaleFloat(cols[iWeight]) : 0;
    const addKg = iAddWeight >= 0 ? parseLocaleFloat(cols[iAddWeight]) : 0;
    const kg = Math.round((baseKg + addKg) * 100) / 100;

    const reps = iReps >= 0 ? Math.round(parseLocaleFloat(cols[iReps])) : 0;
    const sec = iDur >= 0 ? Math.round(parseLocaleFloat(cols[iDur])) : 0;
    if (reps <= 0 && sec <= 0) continue;

    const workoutTitle = iName >= 0 ? String(cols[iName] || '').trim() : '';
    const rawCat = iCat >= 0 ? String(cols[iCat] || '').trim() : 'Other';
    const canon = canonicalizeExercise(rawExName, rawCat);
    const noteText = iNotes >= 0 ? String(cols[iNotes] || '').trim() : '';
    const setTypeRaw = iSetType >= 0 ? String(cols[iSetType] || '').trim().toLowerCase() : '';
    const setTypeShort = setTypeRaw === 'dropset' ? 'd' : (setTypeRaw === 'warmup' ? 'w' : '');

    // Gruppierung pro Trainingstag (bzw. Startzeit + Titel bei RepCount)
    const groupKey = `${dateStr}||${startTime}||${workoutTitle.toLowerCase()}`;
    let wo = byWorkout.get(groupKey);
    if (!wo) {
      let durationMin = 0;
      if (iEnd >= 0 && cols[iEnd]) {
        const wsRaw = String(cols[iDate] || '').trim();
        const weRaw = String(cols[iEnd] || '').trim();
        const t1 = Date.parse(wsRaw.replace(' ', 'T'));
        const t2 = Date.parse(weRaw.replace(' ', 'T'));
        if (!isNaN(t1) && !isNaN(t2) && t2 > t1) {
          const diff = Math.round((t2 - t1) / 60000);
          if (diff > 0 && diff <= 360) durationMin = diff;
        }
      }
      const slug = (workoutTitle || 'krafttraining').toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 20);
      wo = {
        id: `imp_${dateStr}_${startTime.replace(':', '') || '0000'}_${slug}`,
        source: sourceTag,
        date: dateStr,
        title: workoutTitle || 'Krafttraining',
        activityId: activityId,
        type: 'strength',
        duration: durationMin,
        notes: '',
        _notesSet: new Set(),
        _exMap: new Map(),
        exercises: []
      };
      byWorkout.set(groupKey, wo);
    }

    if (noteText && noteText !== '0' && !wo._notesSet.has(noteText)) {
      wo._notesSet.add(noteText);
    }

    const exKey = canon.name.toLowerCase();
    let exObj = wo._exMap.get(exKey);
    if (!exObj) {
      exObj = { name: canon.name, category: canon.category, sets: [] };
      wo._exMap.set(exKey, exObj);
      wo.exercises.push(exObj);
    } else if (exObj.category === 'Other' && canon.category !== 'Other') {
      exObj.category = canon.category;
    }

    const setObj = { kg, reps };
    if (sec > 0) setObj.sec = sec;
    if (setTypeShort) setObj.t = setTypeShort;
    exObj.sets.push(setObj);
    totalSets++;
  }

  const parsedWorkouts = [];
  byWorkout.forEach(wo => {
    if (!wo.exercises.length) return;
    // Aussagekräftigen Titel aus den Hauptmuskelgruppen ableiten, falls kein Titel in der Datei stand
    if (wo.title === 'Krafttraining') {
      const cats = [...new Set(wo.exercises.map(e => muscleGroupInfo(e.category).label).filter(l => l !== 'Sonstige'))];
      if (cats.length > 0 && cats.length <= 3) {
        wo.title = `Krafttraining (${cats.join(' / ')})`;
      }
    }
    wo.notes = [...wo._notesSet].join(' · ');
    delete wo._notesSet;
    delete wo._exMap;
    parsedWorkouts.push(wo);
  });

  parsedWorkouts.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return { workouts: parsedWorkouts, totalSets };
}

function openRepCountImportModal() {
  const habits = Array.isArray(state.sportHabits) ? state.sportHabits : [];
  const defaultAct = getDefaultStrengthActivityId();
  const importedCount = getWorkouts().filter(w =>
    w.source === 'repcount' || w.source === 'consolidated' || String(w.id).startsWith('rc_') || String(w.id).startsWith('imp_')
  ).length;
  const unconsolidated = countUnconsolidatedExercises();

  const _t = typeof t === 'function' ? t : (k, p) => k;
  openModal(`
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-semibold text-white">${_t('sp.tlModalTitle')}</h3>
          <p class="text-[11px] text-zinc-400">${_t('sp.tlModalSub')}</p>
        </div>
        <button onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <div>
        <label class="text-[11px] text-zinc-400">${_t('sp.tlActLabel')}</label>
        <select id="repcount-activity-select" class="${SPORT_INPUT} mt-1">
          ${habits.length
            ? habits.map(h => `<option value="${h.id}" ${h.id === defaultAct ? 'selected' : ''}>${sportEsc(h.name)}</option>`).join('')
            : `<option value="">${_t('sp.tlNoAct')}</option>`}
        </select>
      </div>

      <label class="flex flex-col items-center justify-center gap-2 w-full py-6 px-4 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-dashed border-emerald-500/40 text-emerald-300 cursor-pointer transition text-center">
        <div class="w-10 h-10 rounded-2xl bg-emerald-500/20 flex items-center justify-center">${ICON_UPLOAD}</div>
        <span class="text-xs font-semibold">${_t('sp.tlPickBtn')}</span>
        <span class="text-[11px] text-zinc-400">${_t('sp.tlPickHint')}</span>
        <input type="file" accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onchange="handleRepCountCsvImport(event)" class="hidden" />
      </label>

      ${unconsolidated > 0 ? `
        <button onclick="consolidateAllWorkouts(false); closeModal();"
          class="w-full py-2.5 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-xs font-semibold transition">
          ${_t('sp.tlConsolidateBtn', { n: unconsolidated })}
        </button>
      ` : ''}

      ${importedCount > 0 ? `
        <div class="text-[11px] text-zinc-400 bg-zinc-900/70 border border-border rounded-xl px-3 py-2">
          ${_t('sp.tlStoredCount', { n: importedCount })}
        </div>
      ` : ''}
    </div>
  `);
}

async function handleRepCountCsvImport(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  try {
    const sel = document.getElementById('repcount-activity-select');
    const activityId = (sel && sel.value) || getDefaultStrengthActivityId();
    const isExcel = /\.(xlsx|xls)$/i.test(file.name);
    let rows = [];

    if (isExcel) {
      if (typeof ensureXlsx === 'function' && !(await ensureXlsx())) {
        throw new Error(typeof t === 'function' ? t('sp.tlXlsxLoadErr') : 'Excel-Parser (SheetJS) konnte nicht geladen werden.');
      }
      if (typeof XLSX === 'undefined') {
        throw new Error(typeof t === 'function' ? t('sp.tlXlsxUnavail') : 'XLSX-Bibliothek nicht verfügbar.');
      }
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', cellDates: true });
      const sheetName = wb.SheetNames.find(n => n.toLowerCase() === 'trainingsdaten') || wb.SheetNames[0];
      const sheet = wb.Sheets[sheetName];
      rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    } else {
      const text = await file.text();
      const firstLine = text.split(/\r?\n/)[0] || '';
      const delim = (firstLine.split(';').length > firstLine.split(',').length) ? ';' : ',';
      rows = parseCsvRfc4180(text, delim);
    }

    const { workouts: incoming, totalSets } = parseTrainLogRows(rows, activityId, isExcel ? 'consolidated_xlsx' : 'consolidated_csv');

    if (!incoming.length) {
      alert(typeof t === 'function' ? t('sp.tlNoValidSets') : 'Keine gültigen Trainingssätze in der Datei gefunden.');
      return;
    }

    const existing = getWorkouts();
    const map = new Map();
    existing.forEach(w => map.set(w.id, w));

    let added = 0;
    let updated = 0;
    incoming.forEach(w => {
      if (map.has(w.id)) updated++;
      else added++;
      map.set(w.id, w);

      if (w.activityId) {
        const log = ensureDayLog(w.date);
        if (!Array.isArray(log.sportDone)) log.sportDone = [];
        if (!log.sportDone.includes(w.activityId)) log.sportDone.push(w.activityId);
      }
    });

    state.workouts = [...map.values()].sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
    saveState();
    closeModal();
    render();
    alert(typeof t === 'function' ? t('sp.tlImportOk', { added, updated, sets: totalSets }) : `✅ Import erfolgreich: ${added} Einheiten neu, ${updated} aktualisiert (${totalSets} Sätze).`);
  } catch (err) {
    console.error('Train-Log Import Fehler:', err);
    alert(typeof t === 'function' ? t('sp.tlImportErr', { msg: err.message || err }) : ('Fehler beim Import: ' + (err.message || err)));
  } finally {
    if (event?.target) event.target.value = '';
  }
}

// ---------- PINNED KPI-ÜBUNGEN & TAB-RENDERING ----------
function getPinnedExercises() {
  if (!Array.isArray(state.pinnedExercises) || state.pinnedExercises.length === 0) {
    const trained = getExerciseMetaMap();
    const defaults = DEFAULT_PINNED_EXERCISES.filter(n => trained.has(n));
    if (defaults.length >= 3) return defaults.slice(0, 6);
    const top = [...trained.values()].sort((a, b) => b.count - a.count).map(x => x.name);
    const merged = [...new Set([...defaults, ...top, ...DEFAULT_PINNED_EXERCISES])];
    return merged.slice(0, 6);
  }
  return state.pinnedExercises;
}

function togglePinnedExercise(name) {
  const cur = [...getPinnedExercises()];
  const idx = cur.indexOf(name);
  if (idx >= 0) {
    if (cur.length <= 1) return;
    cur.splice(idx, 1);
  } else {
    cur.push(name);
  }
  state.pinnedExercises = cur;
  saveState();
  openPinnedExercisesModal();
  render();
}

function openPinnedExercisesModal() {
  const pinned = getPinnedExercises();
  const all = getAllCatalogExercises().filter(x => x.count > 0 || pinned.includes(x.name));
  const list = all.length ? all : getAllCatalogExercises().slice(0, 30);
  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-semibold text-white">${typeof t === 'function' ? t('sp.kpiTitle') : 'KPI-Übungen wählen'}</h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('sp.kpiSub') : 'Welche Übungen sollen in deiner Leistungsübersicht stehen?'}</p>
        </div>
        <button onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="flex flex-wrap gap-1.5 max-h-[55vh] overflow-y-auto pr-0.5">
        ${list.map(item => {
          const isOn = pinned.includes(item.name);
          const info = muscleGroupInfo(item.category);
          const safe = item.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
          return `
            <button onclick="togglePinnedExercise('${safe}')"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition ${
                isOn ? 'bg-cyan-500/20 text-white border-cyan-500/50' : 'bg-zinc-950 text-zinc-400 border-border hover:text-zinc-200'
              }">
              <span class="w-2 h-2 rounded-full" style="background:${info.color}"></span>
              <span>${sportEsc(item.name)}</span>
              ${item.count > 0 ? `<span class="text-[10px] text-zinc-500">${item.count}</span>` : ''}
            </button>`;
        }).join('')}
      </div>
      <button onclick="closeModal()" class="w-full py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs transition">Fertig</button>
    </div>
  `);
}

function getExerciseKpiStats(exName) {
  const key = canonicalizeExercise(exName, 'Other').name.toLowerCase();
  const sorted = [...getWorkouts()].sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
  let latest = null;
  let prKg = 0;
  let prKgReps = 0;
  let prReps = 0;
  let prSec = 0;
  let category = canonicalizeExercise(exName, 'Other').category;

  for (const w of sorted) {
    const ex = (w.exercises || []).find(e => canonicalizeExercise(e.name, e.category).name.toLowerCase() === key);
    if (!ex || !(ex.sets || []).length) continue;
    if (category === 'Other' && ex.category) category = normalizeMuscleGroup(ex.category);
    if (!latest) {
      latest = { date: w.date, sets: ex.sets };
    }
    ex.sets.forEach(s => {
      const kg = Number(s.kg) || 0;
      const reps = Number(s.reps) || 0;
      const sec = Number(s.sec) || 0;
      if (kg > prKg || (kg === prKg && reps > prKgReps)) {
        prKg = kg;
        prKgReps = reps;
      }
      if (reps > prReps) prReps = reps;
      if (sec > prSec) prSec = sec;
    });
  }
  return { name: exName, category, latest, prKg, prKgReps, prReps, prSec };
}

function selectProgressExerciseFromKpi(exName) {
  sportProgressMode = 'strength';
  sportProgressGroup = 'ALL';
  sportProgressEx = exName;
  sportSegment = 'analyse';
  render();
  setTimeout(() => {
    const el = document.getElementById('sec-sport-progress');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 40);
}

// ---------- TRAININGS-WOCHENZIEL & STREAK ----------
function getSportWeeklyGoal() {
  return Math.max(1, Math.min(7, Math.round(Number(state.sportWeeklyGoal) || 3)));
}

function setSportWeeklyGoal(target) {
  const clean = Math.max(1, Math.min(7, Math.round(Number(target) || 3)));
  state.sportWeeklyGoal = clean;
  saveState();
  closeModal();
  render();
  if (typeof showToast === 'function') {
    showToast(`✓ Trainings-Wochenziel auf ${clean}× pro Woche gesetzt`);
  }
}

function getIsoMondayDate(dateObj) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const day = d.getDay(); // 0=So..6=Sa
  const diff = day === 0 ? -6 : (1 - day);
  d.setDate(d.getDate() + diff);
  return d;
}

function computeSportWeeklyGoalStats(referenceDateStr) {
  const goal = getSportWeeklyGoal();
  const refStr = referenceDateStr || (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10));
  const refParts = refStr.split('-').map(Number);
  const refDate = new Date(refParts[0], (refParts[1] || 1) - 1, refParts[2] || 1);
  const curMonday = getIsoMondayDate(refDate);

  // Pro Datum zählen: nur echte, geloggte Einheiten (state.workouts)
  const workoutsByDate = {};
  getWorkouts().forEach(w => {
    if (!w || !w.date) return;
    workoutsByDate[w.date] = (workoutsByDate[w.date] || 0) + 1;
  });

  // Nach Kalenderwoche (Montags-Datum YYYY-MM-DD) gruppieren
  const weekCounts = {};
  let earliestMondayMs = curMonday.getTime();
  Object.entries(workoutsByDate).forEach(([dateStr, cnt]) => {
    const p = dateStr.split('-').map(Number);
    if (!p[0] || !p[1] || !p[2]) return;
    const d = new Date(p[0], p[1] - 1, p[2]);
    const mon = getIsoMondayDate(d);
    const monStr = formatDateStr(mon);
    weekCounts[monStr] = (weekCounts[monStr] || 0) + cnt;
    if (mon.getTime() < earliestMondayMs) earliestMondayMs = mon.getTime();
  });

  // Aktuelle Woche (Mo..So)
  const dayNames = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const weekDays = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(curMonday);
    d.setDate(curMonday.getDate() + i);
    const dateStr = formatDateStr(d);
    weekDays.push({
      dateStr,
      shortDay: dayNames[i],
      count: workoutsByDate[dateStr] || 0,
      trained: (workoutsByDate[dateStr] || 0) > 0,
      isToday: dateStr === refStr,
      isFuture: dateStr > refStr
    });
  }

  const curMonStr = formatDateStr(curMonday);
  const doneThisWeek = weekCounts[curMonStr] || 0;
  const remaining = Math.max(0, goal - doneThisWeek);
  const goalReached = doneThisWeek >= goal;
  const pct = Math.min(100, Math.round((doneThisWeek / goal) * 100));

  // Aktuelle Wochen-Streak:
  // Wenn aktuelle Woche bereits >= Ziel -> zählt mit + aufeinanderfolgende Vorwochen.
  // Wenn aktuelle Woche noch läuft -> zählt abgeschlossene Vorwochen ab letzter Woche (bricht unter der Woche nicht vorzeitig ab).
  let currentStreak = 0;
  const startOffset = goalReached ? 0 : 1;
  for (let w = startOffset; w < 260; w++) {
    const mon = new Date(curMonday);
    mon.setDate(curMonday.getDate() - w * 7);
    const key = formatDateStr(mon);
    if ((weekCounts[key] || 0) >= goal) {
      currentStreak++;
    } else {
      break;
    }
  }

  // Längste Streak (Rekord) über gesamte Historie berechnen
  let bestStreak = currentStreak;
  let running = 0;
  const totalWeeksSpan = Math.min(260, Math.max(1, Math.round((curMonday.getTime() - earliestMondayMs) / (7 * 86400 * 1000)) + 1));
  for (let w = totalWeeksSpan - 1; w >= 0; w--) {
    const mon = new Date(curMonday);
    mon.setDate(curMonday.getDate() - w * 7);
    const key = formatDateStr(mon);
    if ((weekCounts[key] || 0) >= goal) {
      running++;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 0;
    }
  }

  // Letzte 6 Wochen für die kompakte Historie im Ziel-Modal
  const recentWeeks = [];
  for (let w = 5; w >= 0; w--) {
    const mon = new Date(curMonday);
    mon.setDate(curMonday.getDate() - w * 7);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    const key = formatDateStr(mon);
    const done = weekCounts[key] || 0;
    const ddM = String(mon.getDate()).padStart(2, '0');
    const mmM = String(mon.getMonth() + 1).padStart(2, '0');
    recentWeeks.push({
      mondayStr: key,
      label: w === 0 ? 'Aktuell' : `${ddM}.${mmM}.`,
      done,
      goal,
      met: done >= goal,
      isCurrent: w === 0
    });
  }

  return {
    goal,
    doneThisWeek,
    remaining,
    goalReached,
    pct,
    weekDays,
    currentStreak,
    bestStreak,
    recentWeeks
  };
}

function openSportWeeklyGoalModal() {
  const stats = computeSportWeeklyGoalStats();
  const presets = [1, 2, 3, 4, 5, 6, 7];

  const _t = typeof t === 'function' ? t : (k, p) => k;
  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${_t('sp.wkGoalTitle')}</h3>
          <p class="text-[11px] text-zinc-400">${_t('sp.wkGoalSub')}</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="${sportEsc(_t('sp.close'))}" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <div class="space-y-2">
        <div class="text-xs font-medium text-zinc-300">${_t('sp.wkGoalSessions')}</div>
        <div class="grid grid-cols-7 gap-1.5">
          ${presets.map(n => `
            <button type="button" onclick="setSportWeeklyGoal(${n})"
              class="py-2.5 rounded-xl text-xs font-bold border transition ${
                stats.goal === n
                  ? 'bg-cyan-500 border-cyan-400 text-zinc-950'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-border text-zinc-300'
              }">${n}×</button>
          `).join('')}
        </div>
      </div>

      <div class="rounded-2xl bg-zinc-900/80 border border-border p-3.5 space-y-2.5">
        <div class="flex items-center justify-between text-xs">
          <span class="font-semibold text-white">${_t('sp.wkGoalLast6')}</span>
          <span class="text-zinc-400">${_t('sp.wkGoalStreak')} <strong class="text-cyan-400">${stats.currentStreak} Wo.</strong> · ${_t('sp.wkGoalRecord')} <strong class="text-zinc-200">${stats.bestStreak} Wo.</strong></span>
        </div>
        <div class="grid grid-cols-6 gap-1.5">
          ${stats.recentWeeks.map(w => {
            const fillPct = Math.min(100, Math.round((w.done / Math.max(1, w.goal)) * 100));
            return `
              <div class="flex flex-col items-center gap-1.5 rounded-xl bg-zinc-950/70 border ${w.isCurrent ? 'border-cyan-500/40' : 'border-border'} py-2 px-1">
                <div class="w-full h-10 flex items-end justify-center px-1.5">
                  <div class="w-full rounded-md transition-all ${w.met ? 'bg-cyan-400' : (w.done > 0 ? 'bg-sky-400/75' : 'bg-zinc-800')}"
                    style="height:${Math.max(14, fillPct)}%"></div>
                </div>
                <div class="text-[11px] font-bold ${w.met ? 'text-cyan-400' : 'text-zinc-200'}">${w.done}/${w.goal}</div>
                <div class="text-[9px] text-zinc-500 truncate max-w-full">${w.label}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `);
}

function renderSportWeeklyGoalCard() {
  const s = computeSportWeeklyGoalStats();
  const radius = 24;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - s.pct / 100);
  const ringStroke = s.goalReached ? '#22d3ee' : '#0ea5e9';

  const _t = typeof t === 'function' ? t : (k, p) => k;
  const headline = s.goalReached
    ? (s.doneThisWeek > s.goal ? _t('sp.wkGoalExceeded', { n: s.doneThisWeek - s.goal }) : _t('sp.wkGoalReached'))
    : (s.remaining === 1 ? _t('sp.wkGoalRemOne') : _t('sp.wkGoalRemMany', { n: s.remaining }));

  const streakLabel = s.currentStreak > 0
    ? (s.currentStreak === 1 ? _t('sp.wkGoalStreakOne', { n: s.currentStreak }) : _t('sp.wkGoalStreakMany', { n: s.currentStreak }))
    : _t('sp.wkGoalStreakStart');

  return `
    <section id="sec-sport-goal" class="bg-card border ${s.goalReached ? 'border-cyan-500/40' : 'border-border'} rounded-3xl p-4 sm:p-5 space-y-3.5">
      <div class="flex items-center gap-4">
        <!-- Ruhiger Wochen-Ring -->
        <button type="button" onclick="openSportWeeklyGoalModal()" title="${sportEsc(_t('sp.wkGoalEditTitle'))}"
          class="relative w-20 h-20 shrink-0 flex items-center justify-center group">
          <svg class="w-20 h-20 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
            <circle cx="30" cy="30" r="${radius}" fill="none" stroke="currentColor" stroke-width="5" class="text-zinc-800" />
            <circle cx="30" cy="30" r="${radius}" fill="none" stroke="${ringStroke}" stroke-width="5" stroke-linecap="round"
              stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" />
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center leading-none">
            <span class="text-base font-bold ${s.goalReached ? 'text-cyan-400' : 'text-white'} tabular-nums">${s.doneThisWeek}/${s.goal}</span>
          </div>
        </button>

        <div class="min-w-0 flex-1 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs uppercase tracking-wider text-zinc-400 font-semibold">${_spT('sp.wkGoalShortLabel')}</span>
            <button type="button" onclick="openSportWeeklyGoalModal()"
              class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-zinc-300 hover:text-white transition">
              ${_spT('sp.wkGoalPerWeek', { n: s.goal })}
            </button>
          </div>
          <div class="text-base font-semibold ${s.goalReached ? 'text-cyan-400' : 'text-white'} truncate">
            ${headline}
          </div>
          <div class="flex items-center gap-2 flex-wrap pt-0.5">
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold border ${
              s.currentStreak > 0
                ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-300'
                : 'bg-zinc-900 border-border text-zinc-400'
            }">
              ${typeof uiIcon === 'function' ? uiIcon('flame', 'w-3.5 h-3.5 shrink-0') : ''}
              <span>${streakLabel}</span>
            </span>
            ${s.bestStreak > 0 ? `<span class="text-xs text-zinc-500">${_spT('sp.wkGoalRecordWeeks', { n: s.bestStreak })}</span>` : ''}
          </div>
        </div>
      </div>

      <!-- Mo–So Wochenleiste -->
      <div class="grid grid-cols-7 gap-1.5">
        ${s.weekDays.map(d => `
          <div class="flex flex-col items-center gap-1.5 py-2.5 rounded-2xl border ${
            d.trained
              ? 'bg-cyan-500/20 border-cyan-500/45'
              : (d.isToday ? 'bg-zinc-900 border-zinc-500' : 'bg-zinc-900/45 border-transparent')
          }">
            <span class="text-xs font-semibold ${
              d.trained ? 'text-cyan-300' : (d.isToday ? 'text-white' : 'text-zinc-500')
            }">${d.shortDay}</span>
            <span class="w-2.5 h-2.5 rounded-full ${
              d.trained ? 'bg-cyan-400' : (d.isFuture ? 'bg-zinc-800' : 'bg-zinc-700')
            }"></span>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

let sportMobilityRange = 'year'; // '30d' | '90d' | 'year' | 'all'
let sportMobilityMode = 'all';   // 'all' | 'walk' | 'cycle' | 'run'
let sportMobilityTab = 'dashboard'; // 'dashboard' | 'places'
let sportMobilityHideHomeInTop = true;
let sportPlacesDate = '';
let sportPlacesQuery = '';
let sportMobilityBackState = null;
let sportPlacesHistoryPushed = false;

function setSportMobilityRange(val) {
  sportMobilityRange = ['30d', '90d', 'year', 'all'].includes(val) ? val : 'year';
  render();
}

function setSportMobilityMode(val) {
  sportMobilityMode = ['all', 'walk', 'cycle', 'run'].includes(val) ? val : 'all';
  render();
}

function setSportMobilityTab(val) {
  const next = val === 'places' ? 'places' : 'dashboard';
  if (typeof commitNavTransition === 'function') {
    commitNavTransition(() => {
      sportMobilityTab = next;
    });
  } else {
    sportMobilityTab = next;
    if (typeof persistActiveViewState === 'function') persistActiveViewState('none');
  }
  render();
}

function openSportPlacesFromDashboard(opts = {}) {
  const apply = () => {
    if (typeof currentTab !== 'undefined') currentTab = 'sport';
    sportMobilityTab = 'places';
    if (opts.query !== undefined) sportPlacesQuery = String(opts.query || '');
    if (opts.date !== undefined) sportPlacesDate = String(opts.date || '').trim();
  };
  if (typeof commitNavTransition === 'function') {
    commitNavTransition(apply);
  } else {
    apply();
  }
  render();
  if (typeof document !== 'undefined') {
    const sec = document.getElementById('sec-sport-mobility');
    if (sec && typeof sec.scrollIntoView === 'function') {
      sec.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  }
}

function closeSportPlacesToDashboard(fromPopState = false) {
  if (typeof goBack === 'function') {
    goBack(fromPopState);
    return;
  }
  const back = sportMobilityBackState;
  sportMobilityBackState = null;
  sportPlacesHistoryPushed = false;
  sportMobilityTab = 'dashboard';
  if (back) {
    sportPlacesQuery = back.prevQuery || '';
    sportPlacesDate = back.prevDate || '';
  }
  if (typeof persistActiveViewState === 'function') {
    persistActiveViewState('replace');
  }
  render();
}

function toggleSportMobilityHideHome() {
  sportMobilityHideHomeInTop = !sportMobilityHideHomeInTop;
  render();
}

function setSportPlacesDate(val) {
  sportPlacesDate = String(val || '').trim();
  render();
}

function setSportPlacesQuery(val) {
  sportPlacesQuery = String(val || '');
  render();
  const inp = document.getElementById('sportPlacesSearchInput');
  if (inp) {
    inp.focus();
    const len = inp.value.length;
    try { inp.setSelectionRange(len, len); } catch (e) {}
  }
}

function stepSportPlacesDate(dir) {
  const map = (typeof state !== 'undefined' && state && state.timelineVisits) ? state.timelineVisits : {};
  const dates = Object.keys(map).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(map[k]) && map[k].length > 0).sort();
  if (!dates.length) return;
  const cur = /^\d{4}-\d{2}-\d{2}$/.test(sportPlacesDate) ? sportPlacesDate : dates[dates.length - 1];
  const idx = dates.indexOf(cur);
  if (idx !== -1) {
    const nextIdx = Math.max(0, Math.min(dates.length - 1, idx + dir));
    sportPlacesDate = dates[nextIdx];
  } else if (dir < 0) {
    const prev = dates.filter(d => d < cur);
    sportPlacesDate = prev.length ? prev[prev.length - 1] : dates[0];
  } else {
    const next = dates.find(d => d > cur);
    sportPlacesDate = next || dates[dates.length - 1];
  }
  render();
}

function renameTimelinePlace(placeKey, currentName) {
  if (!placeKey || typeof state === 'undefined') return;
  const next = window.prompt('Ortsname festlegen (wird für alle Besuche dieses Orts gespeichert & gesynct):', currentName || '');
  if (next === null) return;
  const trimmed = next.trim();
  if (!state.placeLabels || typeof state.placeLabels !== 'object' || Array.isArray(state.placeLabels)) {
    state.placeLabels = {};
  }
  if (!trimmed) {
    delete state.placeLabels[placeKey];
  } else {
    state.placeLabels[placeKey] = { name: trimmed, updatedAt: new Date().toISOString() };
  }
  if (typeof saveState === 'function') saveState();
  render();
}

let sportPlacesSyncNotice = '';
let sportPlacesResolving = false;
let sportPlacesResolveAbort = false;

function stopTimelinePlaceResolve() {
  sportPlacesResolveAbort = true;
}

async function resolvePlaceNameViaNominatim(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1&accept-language=de`;
  const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const addr = (data && data.address && typeof data.address === 'object') ? data.address : {};
  const city = addr.city || addr.town || addr.village || addr.municipality || addr.suburb || addr.county || '';
  const road = addr.road || addr.pedestrian || addr.footway || addr.path || '';
  const house = addr.house_number ? ` ${addr.house_number}` : '';
  const poi = String(data && data.name ? data.name : '').trim();

  if (poi && poi !== road && !/^\d+[a-zA-Z]?$/.test(poi)) {
    return city ? `${poi} (${city})` : poi;
  }
  if (road) {
    return city ? `${road}${house}, ${city}` : `${road}${house}`;
  }
  if (data && data.display_name) {
    return String(data.display_name).split(',').slice(0, 2).map(s => s.trim()).filter(Boolean).join(', ');
  }
  return '';
}

function getSportPlacesSearchMatches(map, visitDates, query, limit = 60) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const matches = [];
  const deMatch = q.match(/^(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?$/);
  const qDay = deMatch ? Number(deMatch[1]) : 0;
  const qMonth = deMatch ? Number(deMatch[2]) : 0;
  const isDeDayMonth = Boolean(deMatch && qDay >= 1 && qDay <= 31 && qMonth >= 1 && qMonth <= 12);
  const qYear = deMatch && deMatch[3] ? (deMatch[3].length === 2 ? `20${deMatch[3]}` : deMatch[3]) : '';
  const matchVisitDate = (isoDate) => {
    if (isoDate.includes(q)) return true;
    const [y, m, day] = isoDate.split('-');
    if (!y || !m || !day) return false;
    if (isDeDayMonth) {
      if (Number(day) !== qDay || Number(m) !== qMonth) return false;
      return !qYear || y === qYear;
    }
    const dePadded = `${day}.${m}.${y}`;
    const deCompact = `${Number(day)}.${Number(m)}.${y}`;
    return dePadded.includes(q) || deCompact.includes(q);
  };
  for (let i = visitDates.length - 1; i >= 0 && matches.length < limit; i--) {
    const d = visitDates[i];
    const dateMatched = matchVisitDate(d);
    const list = Array.isArray(map[d]) ? map[d] : [];
    for (let j = 0; j < list.length && matches.length < limit; j++) {
      const v = list[j];
      const label = typeof getTimelinePlaceDisplayName === 'function' ? getTimelinePlaceDisplayName(v) : (v.name || '');
      if (dateMatched || label.toLowerCase().includes(q) || String(v.placeId || '').toLowerCase().includes(q)) {
        matches.push({ date: d, v });
      }
    }
  }
  return matches;
}

async function resolveTimelinePlacesBatch(mode = 'day') {
  if (sportPlacesResolving || typeof state === 'undefined') return;
  if (typeof isAppOffline === 'function' ? isAppOffline() : (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    sportPlacesSyncNotice = 'Offline – Ortserkennung nicht möglich.';
    render();
    return;
  }
  const map = (state.timelineVisits && typeof state.timelineVisits === 'object') ? state.timelineVisits : {};
  const labels = (state.placeLabels && typeof state.placeLabels === 'object' && !Array.isArray(state.placeLabels))
    ? state.placeLabels
    : (state.placeLabels = {});
  const skipTypes = new Set(['INFERRED_HOME', 'HOME', 'INFERRED_WORK', 'WORK']);

  const visitDates = Object.keys(map).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(map[k]) && map[k].length > 0).sort();
  if (!visitDates.length) return;

  const hasSearch = Boolean(sportPlacesQuery && sportPlacesQuery.trim());
  const effectiveMode = (mode === 'search' || (mode === 'day' && hasSearch)) ? 'search' : mode;

  const candidates = new Map();
  const missingCoordsKeys = new Set();
  const collectVisit = (v) => {
    if (!v || typeof v !== 'object') return;
    const key = typeof getTimelinePlaceKey === 'function' ? getTimelinePlaceKey(v) : '';
    if (!key || (labels[key] && labels[key].name) || v.name || (v.type && skipTypes.has(v.type))) return;
    if (v.lat == null || v.lng == null) {
      missingCoordsKeys.add(key);
      return;
    }
    missingCoordsKeys.delete(key);
    const cur = candidates.get(key) || { key, lat: v.lat, lng: v.lng, count: 0 };
    cur.count += 1;
    candidates.set(key, cur);
  };

  if (effectiveMode === 'search') {
    getSportPlacesSearchMatches(map, visitDates, sportPlacesQuery, 500).forEach(m => collectVisit(m.v));
  } else if (effectiveMode === 'day' || effectiveMode === 'month') {
    const activeDate = (sportPlacesDate && Array.isArray(map[sportPlacesDate]) && map[sportPlacesDate].length)
      ? sportPlacesDate
      : visitDates[visitDates.length - 1];
    if (effectiveMode === 'day') {
      (map[activeDate] || []).forEach(collectVisit);
    } else {
      const activeMonth = activeDate.slice(0, 7);
      visitDates.filter(d => d.startsWith(activeMonth)).forEach(d => (map[d] || []).forEach(collectVisit));
    }
  } else {
    visitDates.forEach(d => (map[d] || []).forEach(collectVisit));
  }

  if (missingCoordsKeys.size > 0) {
    for (let i = 0; i < visitDates.length && missingCoordsKeys.size > 0; i++) {
      const list = Array.isArray(map[visitDates[i]]) ? map[visitDates[i]] : [];
      for (let j = 0; j < list.length; j++) {
        const v = list[j];
        if (!v || v.lat == null || v.lng == null) continue;
        const key = typeof getTimelinePlaceKey === 'function' ? getTimelinePlaceKey(v) : '';
        if (!key || !missingCoordsKeys.has(key)) continue;
        missingCoordsKeys.delete(key);
        const cur = candidates.get(key) || { key, lat: v.lat, lng: v.lng, count: 0 };
        cur.count += 1;
        candidates.set(key, cur);
      }
    }
  }

  let queue = Array.from(candidates.values());
  if (effectiveMode === 'top') {
    queue = queue.sort((a, b) => b.count - a.count).slice(0, 25);
  } else if (effectiveMode === 'all' || effectiveMode === 'month' || effectiveMode === 'search') {
    queue = queue.sort((a, b) => b.count - a.count);
  }

  if (!queue.length) {
    if (missingCoordsKeys.size > 0) {
      sportPlacesSyncNotice = `${missingCoordsKeys.size} unbenannte${missingCoordsKeys.size === 1 ? 'r Ort hat' : ' Orte haben'} keine Koordinaten (nur manuell per ✏️ benennbar).`;
    } else {
      sportPlacesSyncNotice = effectiveMode === 'search'
        ? 'Alle Orte in den Suchtreffern sind bereits benannt.'
        : (effectiveMode === 'day'
          ? 'Alle Orte an diesem Tag sind bereits benannt.'
          : (effectiveMode === 'month' ? 'Alle Orte in diesem Monat sind bereits benannt.' : 'Alle Orte sind bereits benannt.'));
    }
    render();
    return;
  }

  sportPlacesResolving = true;
  sportPlacesResolveAbort = false;
  let resolved = 0;
  let failed = 0;
  const nowIso = new Date().toISOString();

  sportPlacesSyncNotice = `✨ Erkenne Orte … 0/${queue.length}`;
  render();

  for (let i = 0; i < queue.length; i++) {
    if (sportPlacesResolveAbort) break;
    const item = queue[i];
    const remSec = Math.round((queue.length - i) * 1.1);
    const etaStr = remSec >= 60 ? `~${Math.ceil(remSec / 60)} Min` : `~${remSec} s`;
    sportPlacesSyncNotice = `✨ Erkenne Orte … ${i + 1}/${queue.length} (${etaStr} · ${resolved} erkannt)`;
    const el = document.getElementById('sportPlacesSyncNotice');
    if (el) el.textContent = sportPlacesSyncNotice;
    try {
      const name = await resolvePlaceNameViaNominatim(item.lat, item.lng);
      if (name) {
        labels[item.key] = { name, updatedAt: nowIso };
        resolved += 1;
        if (resolved % 10 === 0 && typeof saveState === 'function') {
          saveState();
        }
      }
    } catch (e) {
      failed += 1;
    }
    if (i < queue.length - 1 && !sportPlacesResolveAbort) {
      await new Promise(r => setTimeout(r, 1100));
    }
  }

  sportPlacesResolving = false;
  if (resolved > 0 && typeof saveState === 'function') saveState();
  sportPlacesSyncNotice = sportPlacesResolveAbort
    ? `Abgebrochen (${resolved} Orte erkannt).`
    : `✓ ${resolved} Ort${resolved === 1 ? '' : 'e'} erkannt${failed ? ` (${failed} fehlgeschlagen)` : ''}.`;
  render();
}

async function syncSportPlacesNow() {
  if (typeof syncTimelineVisitsToCloud !== 'function') return;
  sportPlacesSyncNotice = 'Sichere Orte in Cloud …';
  render();
  const res = await syncTimelineVisitsToCloud(null, (done, total) => {
    sportPlacesSyncNotice = `Sichere Orte … ${done}/${total} Tage`;
    const el = document.getElementById('sportPlacesSyncNotice');
    if (el) el.textContent = sportPlacesSyncNotice;
  });
  if (res.ok) {
    if (typeof syncTimelineVisitsFromCloud === 'function') await syncTimelineVisitsFromCloud();
    sportPlacesSyncNotice = `✓ ${res.uploaded || 0} Tage in timeline_visits gesichert.`;
  } else if (res.reason === 'missing_table') {
    sportPlacesSyncNotice = 'MISSING_TABLE';
  } else {
    sportPlacesSyncNotice = `Fehler: ${res.status || res.reason || res.message || 'Unbekannt'}`;
  }
  render();
}

function copyTimelineVisitsSql() {
  if (typeof TIMELINE_VISITS_SQL === 'undefined' || !navigator.clipboard) return;
  navigator.clipboard.writeText(TIMELINE_VISITS_SQL).then(() => {
    if (typeof showToast === 'function') showToast('SQL kopiert – im Supabase-SQL-Editor einfügen');
  }).catch(() => {});
}

function fmtVisitDurationDe(min) {
  const m = Math.max(0, Math.round(Number(min) || 0));
  if (m < 60) return `${m} Min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r > 0 ? `${h} Std ${r} Min` : `${h} Std`;
}

function renderSportPlacesPanel(visitDates) {
  const map = (typeof state !== 'undefined' && state && state.timelineVisits) ? state.timelineVisits : {};
  if (!visitDates.length) {
    return `
      <div class="rounded-2xl bg-zinc-950/60 border border-border p-3 space-y-2 text-center">
        <p class="text-xs text-zinc-400">Noch keine besuchten Orte importiert.</p>
        <button type="button" onclick="openBackupModal()"
          class="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-[11px] font-semibold transition">
          Timeline.json importieren
        </button>
      </div>
    `;
  }

  const activeDate = /^\d{4}-\d{2}-\d{2}$/.test(sportPlacesDate)
    ? sportPlacesDate
    : visitDates[visitDates.length - 1];
  const canStepPrev = activeDate > visitDates[0];
  const canStepNext = activeDate < visitDates[visitDates.length - 1];
  const q = sportPlacesQuery.trim().toLowerCase();

  const renderVisitRow = (date, v, showDate = false) => {
    const label = typeof getTimelinePlaceDisplayName === 'function' ? getTimelinePlaceDisplayName(v) : (v.name || 'Ort');
    const key = typeof getTimelinePlaceKey === 'function' ? getTimelinePlaceKey(v) : (v.placeId || '');
    const timeRange = (v.start || v.end) ? `${v.start || '??:??'}–${v.end || '??:??'}` : 'Tag';
    const dur = v.durMin > 0 ? fmtVisitDurationDe(v.durMin) : '';
    const hasCoords = v.lat != null && v.lng != null;
    const mapsUrl = hasCoords
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${v.lat},${v.lng}`)}`
      : (v.placeId ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(label)}&query_place_id=${encodeURIComponent(v.placeId)}` : '');
    const dateFmt = showDate ? (typeof formatDisplayDate === 'function' ? formatDisplayDate(date) : date) : '';
    return `
      <div class="flex items-center justify-between gap-2 bg-zinc-900/70 border border-border rounded-xl px-2.5 py-2">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5 flex-wrap">
            ${showDate ? `<button type="button" onclick="setSportPlacesQuery(''); setSportPlacesDate('${date}')" class="text-[10px] font-semibold text-cyan-300 hover:underline">${sportEsc(dateFmt)}</button><span class="text-zinc-600">·</span>` : ''}
            <span class="text-[11px] font-mono text-zinc-300 tabular-nums">${sportEsc(timeRange)}</span>
            ${dur ? `<span class="text-[10px] text-zinc-500">(${sportEsc(dur)})</span>` : ''}
          </div>
          <div class="text-xs font-medium text-white truncate mt-0.5">${sportEsc(label)}</div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          ${mapsUrl ? `<a href="${mapsUrl}" target="_blank" rel="noopener" title="In Google Maps öffnen" class="px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-300 hover:text-white hover:border-zinc-700 inline-flex items-center justify-center transition">${uiIcon('map')}</a>` : ''}
          ${key ? `<button type="button" onclick="renameTimelinePlace('${sportEsc(key).replace(/'/g, "\\'")}', '${sportEsc(label).replace(/'/g, "\\'")}')" title="Ort benennen" class="px-2 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-300 hover:text-white hover:border-zinc-700 inline-flex items-center justify-center transition">${uiIcon('edit')}</button>` : ''}
        </div>
      </div>
    `;
  };

  let bodyHtml = '';
  if (q) {
    const matches = getSportPlacesSearchMatches(map, visitDates, sportPlacesQuery, 60);
    bodyHtml = `
      <div class="space-y-1.5">
        <div class="flex items-center justify-between text-[11px] text-zinc-400">
          <span>Treffer für „${sportEsc(sportPlacesQuery.trim())}“ (${matches.length}${matches.length === 60 ? '+' : ''})</span>
          <button type="button" onclick="setSportPlacesQuery('')" class="text-cyan-300 hover:underline">Zurücksetzen</button>
        </div>
        ${matches.length ? matches.map(m => renderVisitRow(m.date, m.v, true)).join('') : '<p class="text-xs text-zinc-500 py-2">Keine passenden Besuche gefunden.</p>'}
      </div>
    `;
  } else {
    const dayVisits = Array.isArray(map[activeDate]) ? map[activeDate] : [];
    const freqMap = new Map();
    visitDates.forEach(d => {
      (Array.isArray(map[d]) ? map[d] : []).forEach(v => {
        const key = typeof getTimelinePlaceKey === 'function' ? getTimelinePlaceKey(v) : '';
        if (!key) return;
        const label = typeof getTimelinePlaceDisplayName === 'function' ? getTimelinePlaceDisplayName(v) : key;
        const cur = freqMap.get(key) || { key, label, count: 0, min: 0 };
        cur.count += 1;
        cur.min += Math.max(0, Number(v.durMin) || 0);
        freqMap.set(key, cur);
      });
    });
    const topPlaces = Array.from(freqMap.values()).sort((a, b) => b.count - a.count || b.min - a.min).slice(0, 6);

    const [ay, am, ad] = activeDate.split('-').map(Number);
    const activeWeekday = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(ay, am - 1, ad).getDay()];

    bodyHtml = `
      <div class="flex items-center justify-between gap-2 bg-zinc-950/60 border border-border rounded-2xl p-2">
        <button type="button" onclick="stepSportPlacesDate(-1)" ${!canStepPrev ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 disabled:opacity-35 hover:text-white">‹</button>
        <div class="flex items-center justify-center gap-1.5">
          <span class="text-xs font-semibold text-zinc-400">${activeWeekday},</span>
          <input type="date" value="${activeDate}" onchange="setSportPlacesDate(this.value)"
            class="bg-transparent text-xs font-semibold text-white text-center focus:outline-none" />
        </div>
        <button type="button" onclick="stepSportPlacesDate(1)" ${!canStepNext ? 'disabled' : ''}
          class="px-2.5 py-1 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 disabled:opacity-35 hover:text-white">›</button>
      </div>
      <div class="space-y-1.5">
        ${dayVisits.length ? dayVisits.map(v => renderVisitRow(activeDate, v, false)).join('') : '<p class="text-xs text-zinc-500 py-2 text-center">Keine Besuche an diesem Tag gespeichert.</p>'}
      </div>
      ${topPlaces.length ? `
        <div class="pt-1 space-y-1.5">
          <div class="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Häufigste Orte (antippen zum Filtern)</div>
          <div class="flex flex-wrap gap-1.5">
            ${topPlaces.map(p => `
              <button type="button" onclick="setSportPlacesQuery('${sportEsc(p.label).replace(/'/g, "\\'")}')"
                class="px-2.5 py-1 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-zinc-300 transition">
                ${sportEsc(p.label)} <span class="text-zinc-500">· ${p.count}×</span>
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  return `
    <div class="space-y-2.5">
      <div class="flex items-center gap-1.5">
        <input id="sportPlacesSearchInput" type="search" value="${sportEsc(sportPlacesQuery)}"
          oninput="setSportPlacesQuery(this.value)"
          placeholder="Ort oder Datum suchen (z. B. FitX, Arbeit, 2025-11)…"
          class="flex-1 min-w-0 px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500/50" />
        <button type="button" onclick="syncSportPlacesNow()" title="Orte in Supabase (timeline_visits) sichern"
          class="shrink-0 px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-medium text-zinc-300 inline-flex items-center gap-1 transition">${uiIcon('cloud')}<span>Sync</span></button>
      </div>
      <div class="flex items-center gap-1.5 flex-wrap">
        ${sportPlacesResolving ? `
          <button type="button" onclick="stopTimelinePlaceResolve()"
            class="px-2.5 py-1 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-[11px] font-medium text-rose-300 inline-flex items-center gap-1 transition">${uiIcon('stop')}<span>Stopp</span></button>
        ` : `
          ${q ? `
            <button type="button" onclick="resolveTimelinePlacesBatch('search')" title="Unbenannte Orte aus den aktuellen Suchtreffern per OpenStreetMap erkennen"
              class="px-2.5 py-1 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-[11px] font-medium text-cyan-300 inline-flex items-center gap-1 transition">${uiIcon('sparkles')}<span>Treffer erkennen</span></button>
          ` : `
            <button type="button" onclick="resolveTimelinePlacesBatch('day')" title="Unbenannte Orte des gewählten Tages per OpenStreetMap erkennen"
              class="px-2.5 py-1 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-[11px] font-medium text-cyan-300 inline-flex items-center gap-1 transition">${uiIcon('sparkles')}<span>Tag erkennen</span></button>
          `}
          <button type="button" onclick="resolveTimelinePlacesBatch('month')" title="Unbenannte Orte des gewählten Monats per OpenStreetMap erkennen"
            class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-medium text-zinc-300 inline-flex items-center gap-1 transition">${uiIcon('sparkles')}<span>Monat erkennen</span></button>
          <button type="button" onclick="resolveTimelinePlacesBatch('top')" title="Die 25 häufigsten unbenannten Orte per OpenStreetMap erkennen"
            class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-medium text-zinc-300 inline-flex items-center gap-1 transition">${uiIcon('sparkles')}<span>Top 25</span></button>
          <button type="button" onclick="resolveTimelinePlacesBatch('all')" title="Alle unbenannten Orte nacheinander erkennen (speichert laufend zwischen, jederzeit fortsetzbar)"
            class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-medium text-zinc-300 inline-flex items-center gap-1 transition">${uiIcon('sparkles')}<span>Alle erkennen</span></button>
        `}
      </div>
      ${sportPlacesSyncNotice === 'MISSING_TABLE' ? `
        <div id="sportPlacesSyncNotice" class="rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-2.5 text-[11px] text-cyan-200 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span>Tabelle <code class="text-cyan-100">timeline_visits</code> fehlt in Supabase.</span>
            <button type="button" onclick="copyTimelineVisitsSql()" class="px-2 py-0.5 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-100 font-semibold">SQL kopieren</button>
          </div>
          <pre class="text-[10px] text-zinc-300 bg-zinc-950/80 rounded-lg p-2 overflow-x-auto select-all">${typeof TIMELINE_VISITS_SQL !== 'undefined' ? sportEsc(TIMELINE_VISITS_SQL) : ''}</pre>
        </div>
      ` : (sportPlacesSyncNotice ? `<div id="sportPlacesSyncNotice" class="text-[11px] text-zinc-400 px-1">${sportEsc(sportPlacesSyncNotice)}</div>` : '')}
      ${bodyHtml}
    </div>
  `;
}

function mobilityHaversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function classifyMobilityVisitRole(v, label) {
  const t = String((v && v.type) || '').toUpperCase();
  if (t === 'INFERRED_HOME' || t === 'HOME') return 'home';
  if (t === 'INFERRED_WORK' || t === 'WORK') return 'work';
  const low = String(label || '').trim().toLowerCase();
  if (/^(zuhause|home|daheim)$/.test(low)) return 'home';
  if (/^(arbeit|work|büro|office)$/.test(low)) return 'work';
  return 'other';
}

function parseMobilityTimeToMin(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min) || h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function fmtMobilityMinAsTime(totalMin) {
  if (!Number.isFinite(totalMin)) return '—';
  const m = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

function computeMobilityTimelineInsights(allEntries, visitMap, range) {
  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10);
  const curYear = todayStr.slice(0, 4);
  const min30 = typeof getPastDateStr === 'function' ? getPastDateStr(29) : '';
  const min90 = typeof getPastDateStr === 'function' ? getPastDateStr(89) : '';

  const inRange = (dateStr) => {
    if (range === '30d') return dateStr >= min30 && dateStr <= todayStr;
    if (range === '90d') return dateStr >= min90 && dateStr <= todayStr;
    if (range === 'year') return dateStr.startsWith(curYear);
    return true;
  };

  const filteredEntries = (allEntries || []).filter(e => inRange(e.date));
  const entryByDate = Object.fromEntries(filteredEntries.map(e => [e.date, e]));

  const allVisitDates = Object.keys(visitMap || {})
    .filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(visitMap[k]) && visitMap[k].length > 0)
    .sort();
  const filteredVisitDates = allVisitDates.filter(inRange);

  // Home-Koordinaten aus allen Besuchen ableiten (häufigster HOME-Punkt)
  const homeCoordCounts = new Map();
  const firstSeenPlace = new Map();
  allVisitDates.forEach(d => {
    (visitMap[d] || []).forEach(v => {
      const key = typeof getTimelinePlaceKey === 'function' ? getTimelinePlaceKey(v) : '';
      if (key && !firstSeenPlace.has(key)) firstSeenPlace.set(key, d);
      const label = typeof getTimelinePlaceDisplayName === 'function' ? getTimelinePlaceDisplayName(v) : (v.name || '');
      if (classifyMobilityVisitRole(v, label) === 'home' && v.lat != null && v.lng != null) {
        const ck = `${Number(v.lat).toFixed(4)},${Number(v.lng).toFixed(4)}`;
        const cur = homeCoordCounts.get(ck) || { lat: Number(v.lat), lng: Number(v.lng), count: 0 };
        cur.count += 1;
        homeCoordCounts.set(ck, cur);
      }
    });
  });
  let homeCoords = null;
  let maxHomeCount = 0;
  homeCoordCounts.forEach(c => {
    if (c.count > maxHomeCount) {
      maxHomeCount = c.count;
      homeCoords = { lat: c.lat, lng: c.lng };
    }
  });

  // Wochentage Mo(0)..So(6)
  const weekdayNames = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const weekdays = weekdayNames.map(name => ({
    name, walk: 0, cycle: 0, run: 0, totalKm: 0, kmDays: 0, awayMin: 0, visitDays: 0
  }));

  const getWeekdayIdx = (dateStr) => {
    const p = dateStr.split('-').map(Number);
    const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return (d.getUTCDay() + 6) % 7;
  };

  filteredEntries.forEach(e => {
    const wi = getWeekdayIdx(e.date);
    weekdays[wi].walk += e.walk;
    weekdays[wi].cycle += e.cycle;
    weekdays[wi].run += e.run;
    weekdays[wi].totalKm += e.total;
    weekdays[wi].kmDays += 1;
  });

  // Besuchs-Aggregationen
  let homeMin = 0, workMin = 0, otherMin = 0;
  let homeOnlyDays = 0, awayDays = 0;
  let homeOnlyKmSum = 0, homeOnlyKmDays = 0;
  let awayKmSum = 0, awayKmDays = 0;
  let newPlacesInRange = 0;
  const seenInRange = new Set();
  const placeAgg = new Map();
  const slots = { morning: 0, midday: 0, afternoon: 0, evening: 0 };
  let firstDepartSum = 0, firstDepartCnt = 0;
  let lastReturnSum = 0, lastReturnCnt = 0;
  let maxDistKm = 0, maxDistPlace = '', maxDistDate = '';
  let awayDistSum = 0, awayDistCount = 0;
  const radiusBuckets = { local: 0, regional: 0, trip: 0, travel: 0 };
  let maxVisitsDay = null;

  filteredVisitDates.forEach(d => {
    const visits = visitMap[d] || [];
    const wi = getWeekdayIdx(d);
    let dayAwayMin = 0;
    let hasAway = false;
    let firstAwayMin = null;
    let lastAwayEndMin = null;
    const distinctAwayKeys = new Set();

    visits.forEach(v => {
      const key = typeof getTimelinePlaceKey === 'function' ? getTimelinePlaceKey(v) : '';
      const label = typeof getTimelinePlaceDisplayName === 'function' ? getTimelinePlaceDisplayName(v) : (v.name || 'Ort');
      const role = classifyMobilityVisitRole(v, label);
      const dur = Math.max(0, Number(v.durMin) || 0);

      if (role === 'home') homeMin += dur;
      else if (role === 'work') { workMin += dur; dayAwayMin += dur; hasAway = true; }
      else { otherMin += dur; dayAwayMin += dur; hasAway = true; }

      let distKm = null;
      if (homeCoords && v.lat != null && v.lng != null) {
        distKm = mobilityHaversineKm(homeCoords.lat, homeCoords.lng, Number(v.lat), Number(v.lng));
      }

      if (role !== 'home') {
        if (key) distinctAwayKeys.add(key);
        const startM = parseMobilityTimeToMin(v.start);
        const endM = parseMobilityTimeToMin(v.end);
        if (startM !== null) {
          if (firstAwayMin === null || startM < firstAwayMin) firstAwayMin = startM;
          const h = Math.floor(startM / 60);
          if (h >= 6 && h < 11) slots.morning += 1;
          else if (h >= 11 && h < 15) slots.midday += 1;
          else if (h >= 15 && h < 19) slots.afternoon += 1;
          else slots.evening += 1;
        }
        if (endM !== null && (lastAwayEndMin === null || endM > lastAwayEndMin)) {
          lastAwayEndMin = endM;
        }
        if (distKm !== null && Number.isFinite(distKm)) {
          awayDistSum += distKm;
          awayDistCount += 1;
          if (distKm > maxDistKm) {
            maxDistKm = distKm;
            maxDistPlace = label;
            maxDistDate = d;
          }
          if (distKm < 5) radiusBuckets.local += 1;
          else if (distKm < 25) radiusBuckets.regional += 1;
          else if (distKm < 100) radiusBuckets.trip += 1;
          else radiusBuckets.travel += 1;
        }
      }

      if (key) {
        if (!seenInRange.has(key)) {
          seenInRange.add(key);
          const fs = firstSeenPlace.get(key);
          if (fs && inRange(fs)) newPlacesInRange += 1;
        }
        const cur = placeAgg.get(key) || { key, label, role, count: 0, min: 0, distKm, lastDate: d };
        cur.count += 1;
        cur.min += dur;
        if (d > cur.lastDate) cur.lastDate = d;
        if (cur.distKm === null && distKm !== null) cur.distKm = distKm;
        placeAgg.set(key, cur);
      }
    });

    weekdays[wi].awayMin += dayAwayMin;
    weekdays[wi].visitDays += 1;

    if (firstAwayMin !== null) { firstDepartSum += firstAwayMin; firstDepartCnt += 1; }
    if (lastAwayEndMin !== null) { lastReturnSum += lastAwayEndMin; lastReturnCnt += 1; }

    const kmEntry = entryByDate[d];
    if (hasAway) {
      awayDays += 1;
      if (kmEntry) { awayKmSum += kmEntry.total; awayKmDays += 1; }
    } else {
      homeOnlyDays += 1;
      if (kmEntry) { homeOnlyKmSum += kmEntry.total; homeOnlyKmDays += 1; }
    }

    if (distinctAwayKeys.size > 0 && (!maxVisitsDay || distinctAwayKeys.size > maxVisitsDay.count)) {
      maxVisitsDay = { date: d, count: distinctAwayKeys.size };
    }
  });

  // Bewegungs-Streaks (>= 3 km/Tag)
  let bestStreak = 0, curRun = 0, prevDateMs = null;
  let currentStreak = 0;
  const activeDates = filteredEntries.filter(e => e.total >= 3).map(e => e.date).sort();
  activeDates.forEach(d => {
    const p = d.split('-').map(Number);
    const ms = Date.UTC(p[0], p[1] - 1, p[2]);
    if (prevDateMs !== null && ms - prevDateMs === 86400000) {
      curRun += 1;
    } else {
      curRun = 1;
    }
    if (curRun > bestStreak) bestStreak = curRun;
    prevDateMs = ms;
  });
  if (activeDates.length) {
    const lastD = activeDates[activeDates.length - 1];
    const pLast = lastD.split('-').map(Number);
    const pToday = todayStr.split('-').map(Number);
    const diffToday = (Date.UTC(pToday[0], pToday[1] - 1, pToday[2]) - Date.UTC(pLast[0], pLast[1] - 1, pLast[2])) / 86400000;
    if (diffToday <= 1) currentStreak = curRun;
  }

  const weekdayStats = weekdays.map(w => ({
    ...w,
    avgKm: w.kmDays > 0 ? w.totalKm / w.kmDays : 0,
    avgWalk: w.kmDays > 0 ? w.walk / w.kmDays : 0,
    avgCycle: w.kmDays > 0 ? w.cycle / w.kmDays : 0,
    avgRun: w.kmDays > 0 ? w.run / w.kmDays : 0,
    avgAwayMin: w.visitDays > 0 ? w.awayMin / w.visitDays : 0
  }));

  const bestWeekday = weekdayStats.reduce((best, cur) => (!best || cur.avgKm > best.avgKm ? cur : best), null);
  const topPlacesAll = Array.from(placeAgg.values()).sort((a, b) => b.min - a.min || b.count - a.count);
  const totalKmRange = filteredEntries.reduce((s, e) => s + e.total, 0);

  return {
    kmDays: filteredEntries.length,
    visitDays: filteredVisitDates.length,
    totalVisitDaysAll: allVisitDates.length,
    totalKmRange,
    weekdayStats,
    bestWeekday,
    homeMin,
    workMin,
    otherMin,
    homeOnlyDays,
    awayDays,
    avgKmAwayDay: awayKmDays > 0 ? awayKmSum / awayKmDays : null,
    avgKmHomeDay: homeOnlyKmDays > 0 ? homeOnlyKmSum / homeOnlyKmDays : null,
    bestStreak,
    currentStreak,
    topPlacesAll,
    uniquePlacesCount: seenInRange.size,
    newPlacesInRange,
    hasHomeCoords: !!homeCoords,
    maxDistKm,
    maxDistPlace,
    maxDistDate,
    avgAwayDistKm: awayDistCount > 0 ? awayDistSum / awayDistCount : null,
    radiusBuckets,
    awayDistCount,
    slots,
    avgFirstDepart: firstDepartCnt > 0 ? fmtMobilityMinAsTime(firstDepartSum / firstDepartCnt) : null,
    avgLastReturn: lastReturnCnt > 0 ? fmtMobilityMinAsTime(lastReturnSum / lastReturnCnt) : null,
    maxVisitsDay
  };
}

function renderSportMobilityInsightsPanel(allEntries, visitMap, curYear) {
  const ins = computeMobilityTimelineInsights(allEntries, visitMap, sportMobilityRange);
  const fmtKm1 = (n) => Number(n || 0).toFixed(1).replace('.', ',');
  const maxAvgKm = Math.max(0.5, ...ins.weekdayStats.map(w => w.avgKm));

  const totalRoleMin = ins.homeMin + ins.workMin + ins.otherMin;
  const pctHome = totalRoleMin > 0 ? Math.round((ins.homeMin / totalRoleMin) * 100) : 0;
  const pctWork = totalRoleMin > 0 ? Math.round((ins.workMin / totalRoleMin) * 100) : 0;
  const pctOther = Math.max(0, 100 - pctHome - pctWork);

  const topPlaces = (sportMobilityHideHomeInTop
    ? ins.topPlacesAll.filter(p => p.role !== 'home')
    : ins.topPlacesAll
  ).slice(0, 8);
  const maxPlaceMin = Math.max(1, ...topPlaces.map(p => p.min));

  const _t = typeof t === 'function' ? t : (k, p) => k;
  const totalSlotVisits = ins.slots.morning + ins.slots.midday + ins.slots.afternoon + ins.slots.evening;
  const slotList = [
    { key: 'morning', label: _t('sp.slotMorning'), val: ins.slots.morning, cls: 'bg-cyan-400' },
    { key: 'midday', label: _t('sp.slotMidday'), val: ins.slots.midday, cls: 'bg-cyan-400' },
    { key: 'afternoon', label: _t('sp.slotAfternoon'), val: ins.slots.afternoon, cls: 'bg-sky-400' },
    { key: 'evening', label: _t('sp.slotEvening'), val: ins.slots.evening, cls: 'bg-sky-400' }
  ];

  const equatorPct = ((ins.totalKmRange / 40075) * 100);
  const equatorStr = equatorPct >= 1 ? `${equatorPct.toFixed(1).replace('.', ',')}%` : `${equatorPct.toFixed(2).replace('.', ',')}%`;

  return `
    <div class="space-y-3">
      <!-- KPI-Überblick -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div class="bg-zinc-900/70 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400 uppercase tracking-wider">${_t('sp.kpiStreak')}</div>
          <div class="text-base font-bold text-cyan-300 mt-0.5">${ins.bestStreak} <span class="text-[11px] font-normal text-zinc-400">${_t('sp.days')}</span></div>
          <div class="text-[10px] text-zinc-500">${ins.currentStreak > 0 ? _t('sp.streakCur', { n: ins.currentStreak }) : _t('sp.streakMin')}</div>
        </div>
        <div class="bg-zinc-900/70 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400 uppercase tracking-wider">${_t('sp.kpiUniquePlaces')}</div>
          <div class="text-base font-bold text-white mt-0.5">${ins.uniquePlacesCount.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))}</div>
          <div class="text-[10px] text-zinc-500">${ins.visitDays === 0 && ins.totalVisitDaysAll > 0
            ? `<button type="button" onclick="setSportMobilityRange('all')" class="text-cyan-300 hover:underline">${_t('sp.totalDaysLink', { n: ins.totalVisitDaysAll })}</button>`
            : (ins.newPlacesInRange > 0 ? _t('sp.newDiscovered', { n: ins.newPlacesInRange }) : `${ins.visitDays} ${_t('sp.days')}`)}</div>
        </div>
        <div class="bg-zinc-900/70 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400 uppercase tracking-wider">${_t('sp.kpiRadius')}</div>
          <div class="text-base font-bold text-sky-300 mt-0.5">${ins.maxDistKm > 0 ? `${Math.round(ins.maxDistKm).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} km` : '—'}</div>
          <div class="text-[10px] text-zinc-500 truncate" title="${sportEsc(ins.maxDistPlace || '')}">${ins.avgAwayDistKm !== null ? `Ø ${fmtKm1(ins.avgAwayDistKm)} km` : (ins.visitDays === 0 ? _t('sp.noPlacesPeriod') : _t('sp.homePlaceNeeded'))}</div>
        </div>
        <div class="bg-zinc-900/70 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400 uppercase tracking-wider">${_t('sp.kpiEquator')}</div>
          <div class="text-base font-bold text-sky-300 mt-0.5">${equatorStr}</div>
          <div class="text-[10px] text-zinc-500">${Math.round(ins.totalKmRange).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} / 40.075 km</div>
        </div>
      </div>

      ${ins.kmDays > 0 ? `
        <!-- Wochentags-Muster -->
        <div class="bg-zinc-950/60 border border-border rounded-2xl p-3 space-y-2.5">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="text-zinc-200 font-semibold inline-flex items-center gap-1.5">${uiIcon('calendar', 'w-3.5 h-3.5 text-cyan-400')}<span>${_t('sp.weekdayPattern')}</span></span>
            ${ins.bestWeekday && ins.bestWeekday.avgKm > 0 ? `<span class="text-cyan-300 font-medium">Peak: ${ins.bestWeekday.name} (${fmtKm1(ins.bestWeekday.avgKm)} km)</span>` : ''}
          </div>
          <div class="flex items-end gap-1.5 h-24 pt-2">
            ${ins.weekdayStats.map(w => {
              const pctH = w.avgKm > 0 ? Math.max(6, Math.round((w.avgKm / maxAvgKm) * 100)) : 0;
              const wPct = w.avgKm > 0 ? Math.round((w.avgWalk / w.avgKm) * 100) : 0;
              const cPct = w.avgKm > 0 ? Math.round((w.avgCycle / w.avgKm) * 100) : 0;
              const rPct = Math.max(0, 100 - wPct - cPct);
              const tip = `${w.name}: Ø ${fmtKm1(w.avgKm)} km (${fmtKm1(w.avgWalk)}, ${fmtKm1(w.avgCycle)}${w.avgRun > 0 ? `, ${fmtKm1(w.avgRun)}` : ''})${w.visitDays > 0 ? ` · Ø ${fmtVisitDurationDe(w.avgAwayMin)}` : ''}`;
              return `
                <div class="flex-1 min-w-0 h-full flex flex-col items-center justify-end" title="${sportEsc(tip)}">
                  <span class="text-[9px] text-zinc-400 mb-0.5 tabular-nums">${w.avgKm > 0 ? fmtKm1(w.avgKm) : '0'}</span>
                  <div class="w-full max-w-[30px] rounded-t-md overflow-hidden bg-zinc-900/40 flex flex-col-reverse" style="height:${pctH}%">
                    ${w.avgWalk > 0 ? `<div class="w-full bg-sky-400" style="height:${wPct}%"></div>` : ''}
                    ${w.avgCycle > 0 ? `<div class="w-full bg-sky-400" style="height:${cPct}%"></div>` : ''}
                    ${w.avgRun > 0 ? `<div class="w-full bg-cyan-400" style="height:${rPct}%"></div>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="flex gap-1.5">
            ${ins.weekdayStats.map(w => `
              <div class="flex-1 min-w-0 text-center">
                <div class="text-[10px] font-semibold text-zinc-300">${w.name}</div>
                ${w.visitDays > 0 ? `<div class="text-[9px] text-zinc-500">${Math.round(w.avgAwayMin / 60)}h ${_t('sp.awayShort')}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${ins.visitDays > 0 ? `
        <!-- Zuhause vs. Unterwegs & Tagesrhythmus -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div class="bg-zinc-950/60 border border-border rounded-2xl p-3 space-y-2">
            <div class="flex items-center justify-between text-[11px]">
              <span class="text-zinc-200 font-semibold inline-flex items-center gap-1.5">${uiIcon('home', 'w-3.5 h-3.5 text-cyan-400')}<span>${_t('sp.homeVsAway')}</span></span>
              <span class="text-zinc-400">${_t('sp.awayHomeDays', { a: ins.awayDays, h: ins.homeOnlyDays })}</span>
            </div>
            ${totalRoleMin > 0 ? `
              <div class="h-2.5 rounded-full overflow-hidden bg-zinc-900 flex">
                ${pctHome > 0 ? `<div class="bg-zinc-500" style="width:${pctHome}%" title="${sportEsc(_t('sp.home'))} ${pctHome}%"></div>` : ''}
                ${pctWork > 0 ? `<div class="bg-sky-400" style="width:${pctWork}%" title="${sportEsc(_t('sp.work'))} ${pctWork}%"></div>` : ''}
                ${pctOther > 0 ? `<div class="bg-cyan-400" style="width:${pctOther}%" title="${sportEsc(_t('sp.away'))} ${pctOther}%"></div>` : ''}
              </div>
              <div class="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-zinc-400">
                <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-sm bg-zinc-500"></span>${_t('sp.home')} ${pctHome}%</span>
                ${pctWork > 0 ? `<span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-sm bg-sky-400"></span>${_t('sp.work')} ${pctWork}%</span>` : ''}
                <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-sm bg-cyan-400"></span>${_t('sp.otherPlaces')} ${pctOther}%</span>
              </div>
            ` : ''}
            ${ins.avgKmAwayDay !== null || ins.avgKmHomeDay !== null ? `
              <div class="pt-1 border-t border-border/60 flex items-center justify-between text-[10px] text-zinc-400">
                <span>${_t('sp.avgKmAway')} <strong class="text-cyan-300">${ins.avgKmAwayDay !== null ? fmtKm1(ins.avgKmAwayDay) : '—'} km</strong></span>
                <span>${_t('sp.homeDay')} <strong class="text-zinc-200">${ins.avgKmHomeDay !== null ? fmtKm1(ins.avgKmHomeDay) : '—'} km</strong></span>
              </div>
            ` : ''}
          </div>

          <div class="bg-zinc-950/60 border border-border rounded-2xl p-3 space-y-2">
            <div class="flex items-center justify-between text-[11px]">
              <span class="text-zinc-200 font-semibold inline-flex items-center gap-1.5">${uiIcon('clock', 'w-3.5 h-3.5 text-cyan-400')}<span>${_t('sp.timeRhythm')}</span></span>
              ${ins.avgFirstDepart && ins.avgLastReturn ? `<span class="text-zinc-400 font-mono text-[10px]">Ø ${ins.avgFirstDepart}–${ins.avgLastReturn}</span>` : ''}
            </div>
            ${totalSlotVisits > 0 ? `
              <div class="space-y-1.5">
                ${slotList.map(s => {
                  const pct = Math.round((s.val / totalSlotVisits) * 100);
                  return `
                    <div class="flex items-center gap-2 text-[10px]">
                      <span class="w-28 text-zinc-400 shrink-0">${s.label}</span>
                      <div class="flex-1 h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                        <div class="h-full ${s.cls}" style="width:${pct}%"></div>
                      </div>
                      <span class="w-8 text-right text-zinc-300 tabular-nums">${pct}%</span>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `<p class="text-[11px] text-zinc-500">${_t('sp.noAwayTimes')}</p>`}
          </div>
        </div>

        ${ins.awayDistCount > 0 ? `
          <!-- Geografischer Aktionsradius -->
          <div class="bg-zinc-950/60 border border-border rounded-2xl p-3 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span class="text-zinc-200 font-semibold inline-flex items-center gap-1.5">${uiIcon('compass', 'w-3.5 h-3.5 text-cyan-400')}<span>${_t('sp.distProfile')}</span></span>
              ${ins.maxDistPlace ? `<span class="text-sky-300">${_t('sp.farthestPoint')} <strong>${sportEsc(ins.maxDistPlace)}</strong> (${Math.round(ins.maxDistKm).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} km${ins.maxDistDate ? ` · ${typeof formatDisplayDate === 'function' ? formatDisplayDate(ins.maxDistDate) : ins.maxDistDate}` : ''})</span>` : ''}
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px]">
              ${[
                [_t('sp.radLocal'), ins.radiusBuckets.local, 'text-sky-300'],
                [_t('sp.radRegion'), ins.radiusBuckets.regional, 'text-cyan-300'],
                [_t('sp.radTrip'), ins.radiusBuckets.trip, 'text-sky-300'],
                [_t('sp.radTravel'), ins.radiusBuckets.travel, 'text-cyan-300']
              ].map(([lbl, cnt, cls]) => {
                const pct = Math.round((cnt / ins.awayDistCount) * 100);
                return `
                  <div class="bg-zinc-900/70 border border-border rounded-xl px-2.5 py-1.5">
                    <div class="text-zinc-400">${lbl}</div>
                    <div class="text-xs font-bold ${cls} mt-0.5">${pct}% <span class="font-normal text-zinc-500">(${cnt}×)</span></div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        ${topPlaces.length > 0 ? `
          <!-- Top-Orte nach Aufenthaltszeit -->
          <div class="bg-zinc-950/60 border border-border rounded-2xl p-3 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] text-zinc-200 font-semibold inline-flex items-center gap-1.5">${uiIcon('trophy', 'w-3.5 h-3.5 text-cyan-400')}<span>${_t('sp.topPlacesTitle')}</span></span>
              <button type="button" onclick="toggleSportMobilityHideHome()"
                class="px-2 py-0.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-[10px] text-zinc-300 transition">
                ${sportMobilityHideHomeInTop ? _t('sp.showHome') : _t('sp.hideHome')}
              </button>
            </div>
            <div class="space-y-1.5">
              ${topPlaces.map((p, idx) => {
                const pct = Math.max(4, Math.round((p.min / maxPlaceMin) * 100));
                const avgDur = p.count > 0 ? Math.round(p.min / p.count) : 0;
                const safeLabel = sportEsc(p.label).replace(/'/g, "\\'");
                return `
                  <button type="button" onclick="openSportPlacesFromDashboard({ query: '${safeLabel}' })"
                    class="w-full text-left bg-zinc-900/60 hover:bg-zinc-900 border border-border/80 rounded-xl px-2.5 py-1.5 transition space-y-1">
                    <div class="flex items-center justify-between gap-2 text-[11px]">
                      <span class="font-medium text-white truncate">${idx + 1}. ${sportEsc(p.label)}</span>
                      <span class="shrink-0 text-zinc-300 font-semibold tabular-nums">${fmtVisitDurationDe(p.min)}</span>
                    </div>
                    <div class="h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                      <div class="h-full bg-cyan-400/80" style="width:${pct}%"></div>
                    </div>
                    <div class="flex items-center justify-between text-[10px] text-zinc-500">
                      <span>${p.count}× besucht · Ø ${fmtVisitDurationDe(avgDur)}</span>
                      <span>${p.distKm !== null ? `${fmtKm1(p.distKm)} km ab Zuhause` : ''}</span>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        ${ins.maxVisitsDay ? `
          <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400 bg-zinc-900/50 border border-border rounded-2xl px-3 py-2">
            <span class="inline-flex items-center gap-1.5">${uiIcon('map', 'w-3.5 h-3.5 text-cyan-400')}<span>Aktivster Orte-Tag: <strong class="text-white">${typeof formatDisplayDate === 'function' ? formatDisplayDate(ins.maxVisitsDay.date) : ins.maxVisitsDay.date}</strong></span></span>
            <button type="button" onclick="openSportPlacesFromDashboard({ query: '', date: '${ins.maxVisitsDay.date}' })"
              class="text-cyan-300 font-semibold hover:underline">${ins.maxVisitsDay.count} verschiedene Orte ansehen →</button>
          </div>
        ` : ''}
      ` : `
        <div class="rounded-2xl bg-zinc-950/60 border border-border p-3 text-xs text-zinc-400">
          Für tiefere Orts-, Radius- und Rhythmus-Analysen importiere deine <code class="text-zinc-300">Timeline.json</code> inkl. besuchter Orte.
        </div>
      `}
    </div>
  `;
}

function getMobilityIsoWeekKey(dateStr) {
  const parts = String(dateStr || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(n => !Number.isFinite(n))) return dateStr;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const kw = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-KW${String(kw).padStart(2, '0')}`;
}

function renderSportMobilityAnalysisCard() {
  const rawMap = (typeof state !== 'undefined' && state && state.healthMetrics && typeof state.healthMetrics === 'object')
    ? state.healthMetrics
    : {};

  const allEntries = Object.keys(rawMap)
    .filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k))
    .sort()
    .map(date => {
      const r = rawMap[date] || {};
      const walk = Math.max(0, Number(r.walking_km) || 0);
      const cycle = Math.max(0, Number(r.cycling_km) || 0);
      const run = Math.max(0, Number(r.running_km) || 0);
      const steps = Math.max(0, Math.round(Number(r.steps) || 0));
      return { date, walk, cycle, run, steps, total: walk + cycle + run };
    })
    .filter(e => e.total > 0 || e.steps > 0);

  const visitMap = (typeof state !== 'undefined' && state && state.timelineVisits && typeof state.timelineVisits === 'object')
    ? state.timelineVisits
    : {};
  const visitDates = Object.keys(visitMap)
    .filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(visitMap[k]) && visitMap[k].length > 0)
    .sort();

  if (allEntries.length === 0 && visitDates.length === 0) {
    return `
      <section id="sec-sport-mobility" class="bg-card border border-border rounded-3xl p-4 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-sm font-semibold text-white inline-flex items-center gap-1.5">${uiIcon('footprints', 'w-4 h-4 text-cyan-400')}<span>Mobilität &amp; Zeitachse</span></h2>
          <button type="button" onclick="openBackupModal()"
            class="px-2.5 py-1 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-[11px] font-semibold transition">
            Timeline importieren
          </button>
        </div>
        <p class="text-xs text-zinc-500">Noch keine Mobilitätsdaten vorhanden. Importiere deine Google <code class="text-zinc-300">Timeline.json</code> unter <b>Backup &amp; Sync</b> oder aktiviere den Health-Connect-Sync.</p>
      </section>
    `;
  }

  const activeTab = sportMobilityTab === 'places' ? 'places' : 'dashboard';

  if (activeTab === 'places') {
    const totalVisits = visitDates.reduce((acc, d) => acc + (visitMap[d]?.length || 0), 0);
    return `
      <section id="sec-sport-mobility" class="bg-card border border-border rounded-3xl p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <button type="button" onclick="closeSportPlacesToDashboard(false)"
              class="shrink-0 px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] font-semibold text-zinc-200 transition">← ${typeof getPreviousNavLabel === 'function' ? getPreviousNavLabel('Zurück') : 'Zurück'}</button>
            <div class="min-w-0">
              <h2 class="text-sm font-semibold text-white inline-flex items-center gap-1.5">${uiIcon('pin', 'w-4 h-4 text-cyan-400')}<span>Zeitachse &amp; Orte</span></h2>
              <p class="text-[11px] text-zinc-400">${visitDates.length > 0 ? `${totalVisits.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} Besuche an ${visitDates.length.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} Tagen (${visitDates[0].slice(0, 4)}–${visitDates[visitDates.length - 1].slice(0, 4)})` : 'Noch keine Orte importiert'}</p>
            </div>
          </div>
          <div class="flex gap-1 bg-zinc-900 border border-border rounded-xl p-0.5">
            <button type="button" onclick="setSportMobilityTab('dashboard')"
              class="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-200 border border-transparent">${uiIcon('chart', 'w-3 h-3')}<span>Dashboard</span></button>
            <button type="button" onclick="setSportMobilityTab('places')"
              class="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition inline-flex items-center gap-1 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">${uiIcon('pin', 'w-3 h-3')}<span>Orte</span></button>
          </div>
        </div>
        ${renderSportPlacesPanel(visitDates)}
      </section>
    `;
  }

  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10);
  const curYear = todayStr.slice(0, 4);
  const min30 = typeof getPastDateStr === 'function' ? getPastDateStr(29) : '';
  const min90 = typeof getPastDateStr === 'function' ? getPastDateStr(89) : '';

  const filtered = allEntries.filter(e => {
    if (sportMobilityRange === '30d') return e.date >= min30 && e.date <= todayStr;
    if (sportMobilityRange === '90d') return e.date >= min90 && e.date <= todayStr;
    if (sportMobilityRange === 'year') return e.date.startsWith(curYear);
    return true;
  });

  const valForMode = (e) => {
    if (sportMobilityMode === 'walk') return e.walk;
    if (sportMobilityMode === 'cycle') return e.cycle;
    if (sportMobilityMode === 'run') return e.run;
    return e.total;
  };

  let sumWalk = 0, sumCycle = 0, sumRun = 0, sumSteps = 0, stepDays = 0;
  let bestDay = null;
  let bestDayVal = 0;

  filtered.forEach(e => {
    sumWalk += e.walk;
    sumCycle += e.cycle;
    sumRun += e.run;
    if (e.steps > 0) { sumSteps += e.steps; stepDays += 1; }
    const mv = valForMode(e);
    if (mv > bestDayVal) {
      bestDayVal = mv;
      bestDay = e;
    }
  });

  const sumTotal = sumWalk + sumCycle + sumRun;
  const activeKm = sportMobilityMode === 'walk' ? sumWalk
    : sportMobilityMode === 'cycle' ? sumCycle
    : sportMobilityMode === 'run' ? sumRun
    : sumTotal;
  const kmDays = filtered.filter(e => valForMode(e) > 0).length;
  const avgPerKmDay = kmDays > 0 ? activeKm / kmDays : 0;

  const yearsSet = new Set(filtered.map(e => e.date.slice(0, 4)));
  let buckets = [];
  let bucketTitle = '';

  if (sportMobilityRange === '30d') {
    bucketTitle = 'Tagesverlauf (letzte 30 Tage)';
    const byDate = Object.fromEntries(filtered.map(e => [e.date, e]));
    for (let i = 29; i >= 0; i--) {
      const d = typeof getPastDateStr === 'function' ? getPastDateStr(i) : '';
      const e = byDate[d] || { walk: 0, cycle: 0, run: 0, total: 0 };
      buckets.push({
        label: d ? d.slice(8, 10) : '',
        fullLabel: d,
        walk: e.walk,
        cycle: e.cycle,
        run: e.run
      });
    }
  } else if (sportMobilityRange === '90d') {
    bucketTitle = 'Wochenverlauf (90 Tage)';
    const map = {};
    filtered.forEach(e => {
      const k = getMobilityIsoWeekKey(e.date);
      if (!map[k]) map[k] = { label: k.replace(/^\d{4}-/, ''), fullLabel: k, walk: 0, cycle: 0, run: 0 };
      map[k].walk += e.walk;
      map[k].cycle += e.cycle;
      map[k].run += e.run;
    });
    buckets = Object.keys(map).sort().map(k => map[k]);
  } else if (sportMobilityRange === 'year' || yearsSet.size <= 1) {
    const targetYear = sportMobilityRange === 'year' ? curYear : (Array.from(yearsSet)[0] || curYear);
    bucketTitle = `Monatsverlauf (${targetYear})`;
    const months = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
    buckets = months.map((m) => ({
      label: m,
      fullLabel: `${m} ${targetYear}`,
      walk: 0,
      cycle: 0,
      run: 0
    }));
    filtered.forEach(e => {
      const mIdx = Number(e.date.slice(5, 7)) - 1;
      if (buckets[mIdx]) {
        buckets[mIdx].walk += e.walk;
        buckets[mIdx].cycle += e.cycle;
        buckets[mIdx].run += e.run;
      }
    });
  } else {
    bucketTitle = `Jahresvergleich (${Math.min(...Array.from(yearsSet).map(Number))}–${Math.max(...Array.from(yearsSet).map(Number))})`;
    const map = {};
    filtered.forEach(e => {
      const y = e.date.slice(0, 4);
      if (!map[y]) map[y] = { label: y, fullLabel: y, walk: 0, cycle: 0, run: 0 };
      map[y].walk += e.walk;
      map[y].cycle += e.cycle;
      map[y].run += e.run;
    });
    buckets = Object.keys(map).sort().map(k => map[k]);
  }

  const bucketVal = (b) => {
    if (sportMobilityMode === 'walk') return b.walk;
    if (sportMobilityMode === 'cycle') return b.cycle;
    if (sportMobilityMode === 'run') return b.run;
    return b.walk + b.cycle + b.run;
  };
  const maxBucket = Math.max(1, ...buckets.map(bucketVal));
  const fmtKmShort = (n) => n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')}k` : (n >= 100 ? Math.round(n) : n.toFixed(1).replace('.', ','));

  const rangeBtns = [
    ['30d', '30T'],
    ['90d', '90T'],
    ['year', curYear],
    ['all', 'Gesamt']
  ];
  const modeBtns = [
    ['all', 'Alle', null],
    ['walk', 'Gehen', 'footprints'],
    ['cycle', 'Rad', 'bike'],
    ['run', 'Laufen', 'activity']
  ];

  const pctWalk = sumTotal > 0 ? Math.round((sumWalk / sumTotal) * 100) : 0;
  const pctCycle = sumTotal > 0 ? Math.round((sumCycle / sumTotal) * 100) : 0;
  const pctRun = sumTotal > 0 ? Math.round((sumRun / sumTotal) * 100) : 0;

  const subtitleText = allEntries.length > 0
    ? `${allEntries.length.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} Tage erfasst (${allEntries[0].date.slice(0, 4)}–${allEntries[allEntries.length - 1].date.slice(0, 4)})`
    : `${visitDates.length.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} Orts-Tage (${visitDates[0].slice(0, 4)}–${visitDates[visitDates.length - 1].slice(0, 4)})`;

  return `
    <section id="sec-sport-mobility" class="bg-card border border-border rounded-3xl p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-semibold text-white inline-flex items-center gap-1.5">${uiIcon('footprints', 'w-4 h-4 text-cyan-400')}<span>Mobilität &amp; Zeitachse</span></h2>
          <p class="text-[11px] text-zinc-400">${subtitleText}</p>
        </div>
        <div class="flex items-center gap-1.5 flex-wrap">
          <div class="flex gap-1 bg-zinc-900 border border-border rounded-xl p-0.5">
            <button type="button" onclick="setSportMobilityTab('dashboard')"
              class="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition inline-flex items-center gap-1 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">${uiIcon('chart', 'w-3 h-3')}<span>Dashboard</span></button>
            <button type="button" onclick="setSportMobilityTab('places')"
              class="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-200 border border-transparent">${uiIcon('pin', 'w-3 h-3')}<span>Orte${visitDates.length ? ` (${visitDates.length})` : ''}</span></button>
          </div>
          <div class="flex gap-1 bg-zinc-900 border border-border rounded-xl p-0.5">
            ${rangeBtns.map(([k, lbl]) => `
              <button type="button" onclick="setSportMobilityRange('${k}')"
                class="px-2 py-1 rounded-lg text-[11px] font-semibold transition ${sportMobilityRange === k ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-zinc-400 hover:text-zinc-200 border border-transparent'}">${lbl}</button>
            `).join('')}
          </div>
        </div>
      </div>

      ${allEntries.length > 0 ? `
        <div class="flex gap-1.5 overflow-x-auto pb-0.5">
          ${modeBtns.map(([k, lbl, ic]) => `
            <button type="button" onclick="setSportMobilityMode('${k}')"
              class="shrink-0 px-2.5 py-1 rounded-full border text-[11px] font-medium inline-flex items-center gap-1 transition ${sportMobilityMode === k ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300' : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'}">${ic ? uiIcon(ic, 'w-3 h-3') : ''}<span>${lbl}</span></button>
          `).join('')}
        </div>
      ` : ''}

      ${allEntries.length > 0 ? `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div class="bg-zinc-900/70 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400 uppercase tracking-wider">Gesamt</div>
          <div class="text-base font-bold text-white mt-0.5">${Math.round(activeKm).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} <span class="text-[11px] font-normal text-zinc-400">km</span></div>
          <div class="text-[10px] text-zinc-500">${kmDays} aktive Tage · Ø ${avgPerKmDay.toFixed(1).replace('.', ',')} km</div>
        </div>
        <div class="bg-zinc-900/70 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400 inline-flex items-center gap-1">${uiIcon('footprints', 'w-3 h-3 text-sky-300')}<span>Gehen</span></div>
          <div class="text-base font-bold text-sky-300 mt-0.5">${Math.round(sumWalk).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} <span class="text-[11px] font-normal text-zinc-400">km</span></div>
          <div class="text-[10px] text-zinc-500">${pctWalk}% Anteil</div>
        </div>
        <div class="bg-zinc-900/70 border border-border rounded-2xl p-2.5">
          <div class="text-[10px] text-zinc-400 inline-flex items-center gap-1">${uiIcon('bike', 'w-3 h-3 text-sky-300')}<span>Rad</span></div>
          <div class="text-base font-bold text-sky-300 mt-0.5">${Math.round(sumCycle).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} <span class="text-[11px] font-normal text-zinc-400">km</span></div>
          <div class="text-[10px] text-zinc-500">${pctCycle}% Anteil</div>
        </div>
        <div class="bg-zinc-900/70 border border-border rounded-2xl p-2.5">
          ${sumRun > 0 || sportMobilityMode === 'run' ? `
            <div class="text-[10px] text-zinc-400 inline-flex items-center gap-1">${uiIcon('activity', 'w-3 h-3 text-cyan-300')}<span>Laufen</span></div>
            <div class="text-base font-bold text-cyan-300 mt-0.5">${Math.round(sumRun).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} <span class="text-[11px] font-normal text-zinc-400">km</span></div>
            <div class="text-[10px] text-zinc-500">${pctRun}% Anteil</div>
          ` : `
            <div class="text-[10px] text-zinc-400 inline-flex items-center gap-1">${uiIcon('footprints', 'w-3 h-3 text-zinc-300')}<span>Schritte</span></div>
            <div class="text-base font-bold text-white mt-0.5">${stepDays > 0 ? Math.round(sumSteps / stepDays).toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')) : '—'}</div>
            <div class="text-[10px] text-zinc-500">${stepDays > 0 ? `Ø/Tag (${stepDays} Tage)` : 'Nur Timeline-km'}</div>
          `}
        </div>
      </div>

      ${buckets.length > 0 ? `
        <div class="bg-zinc-950/60 border border-border rounded-2xl p-3 space-y-2">
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-zinc-300 font-medium">${bucketTitle}</span>
            ${sportMobilityMode === 'all' ? `
              <span class="flex items-center gap-2 text-[10px] text-zinc-400">
                <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-sm bg-sky-400"></span>Gehen</span>
                <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-sm bg-sky-400"></span>Rad</span>
                ${sumRun > 0 ? `<span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-sm bg-cyan-400"></span>Laufen</span>` : ''}
              </span>
            ` : ''}
          </div>
          <div class="flex items-end gap-1 h-28 pt-3">
            ${buckets.map(b => {
              const total = bucketVal(b);
              const pctH = total > 0 ? Math.max(4, Math.round((total / maxBucket) * 100)) : 0;
              const wPct = total > 0 ? Math.round((b.walk / total) * 100) : 0;
              const cPct = total > 0 ? Math.round((b.cycle / total) * 100) : 0;
              const rPct = Math.max(0, 100 - wPct - cPct);
              const tip = `${b.fullLabel}: ${total.toFixed(1)} km (Gehen ${b.walk.toFixed(1)}, Rad ${b.cycle.toFixed(1)}${b.run > 0 ? `, Laufen ${b.run.toFixed(1)}` : ''})`;
              return `
                <div class="flex-1 min-w-0 h-full flex flex-col items-center justify-end group" title="${sportEsc(tip)}">
                  ${buckets.length <= 14 && total > 0 ? `<span class="text-[9px] text-zinc-400 mb-0.5 tabular-nums">${fmtKmShort(total)}</span>` : ''}
                  <div class="w-full max-w-[26px] rounded-t-md overflow-hidden bg-zinc-900/40 flex flex-col-reverse" style="height:${pctH}%">
                    ${sportMobilityMode === 'all' ? `
                      ${b.walk > 0 ? `<div class="w-full bg-sky-400" style="height:${wPct}%"></div>` : ''}
                      ${b.cycle > 0 ? `<div class="w-full bg-sky-400" style="height:${cPct}%"></div>` : ''}
                      ${b.run > 0 ? `<div class="w-full bg-cyan-400" style="height:${rPct}%"></div>` : ''}
                    ` : `
                      <div class="w-full h-full ${sportMobilityMode === 'walk' ? 'bg-sky-400' : sportMobilityMode === 'cycle' ? 'bg-sky-400' : 'bg-cyan-400'}"></div>
                    `}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="flex gap-1">
            ${buckets.map((b, idx) => {
              const showLabel = buckets.length <= 14 || idx === 0 || idx === buckets.length - 1 || idx % 5 === 0;
              return `<div class="flex-1 min-w-0 text-center text-[9px] text-zinc-500 truncate">${showLabel ? sportEsc(b.label) : ''}</div>`;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${bestDay ? `
        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400 bg-zinc-900/50 border border-border rounded-2xl px-3 py-2">
          <span class="inline-flex items-center gap-1.5">${uiIcon('trophy', 'w-3.5 h-3.5 text-cyan-400')}<span>Rekord-Tag: <strong class="text-white">${typeof formatDisplayDate === 'function' ? formatDisplayDate(bestDay.date) : bestDay.date}</strong></span></span>
          <span class="text-cyan-300 font-semibold">${bestDayVal.toFixed(1).replace('.', ',')} km</span>
        </div>
      ` : ''}
      ` : ''}

      <div class="${allEntries.length > 0 ? 'pt-2 border-t border-border/70' : ''}">
        ${renderSportMobilityInsightsPanel(allEntries, visitMap, curYear)}
      </div>
    </section>
  `;
}

function renderPerformanceKpis() {
  const pinned = getPinnedExercises();
  const cards = pinned.map(getExerciseKpiStats);
  const hasAny = cards.some(c => c.latest);

  return `
    <section id="sec-sport-kpi" class="bg-card border border-border rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <h2 class="text-sm font-semibold text-white">Aktuelle Leistungen</h2>
          ${typeof renderInfoBtn === 'function' ? renderInfoBtn("openSectionInfoModal('sportKpi')", 'Info zu Aktuelle Leistungen') : ''}
        </div>
        <button onclick="openPinnedExercisesModal()" title="Favoriten-Übungen anpassen"
          class="min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 text-xs font-medium inline-flex items-center gap-1.5 transition">
          ${typeof uiIcon === 'function' ? uiIcon('sliders', 'w-3.5 h-3.5') : ''}<span>Auswahl</span>
        </button>
      </div>

      ${!hasAny
        ? `<div class="space-y-2">
             <p class="text-xs text-zinc-500">Auf diesem Gerät sind aktuell 0 Workouts gespeichert.</p>
             <div class="flex flex-wrap gap-2">
               <button onclick="pullStateFromCloud(true)" class="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/35 text-sky-300 text-xs font-semibold inline-flex items-center gap-1.5 transition">
                 ${uiIcon('cloud', 'w-3.5 h-3.5')}<span>Aus Cloud laden</span>
               </button>
               <button onclick="openRepCountImportModal()" class="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 text-xs font-medium transition">
                 CSV importieren
               </button>
             </div>
           </div>`
        : `
          <div class="flex gap-2.5 overflow-x-auto snap-x-cards no-scrollbar pb-1 -mx-1 px-1 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 sm:gap-2 sm:overflow-visible">
            ${cards.map(c => {
              const info = muscleGroupInfo(c.category);
              const safe = c.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
              let headline = '—';
              let subline = 'Noch nicht trainiert';
              let prLine = '';

              if (c.latest) {
                const sets = c.latest.sets;
                const timed = sets.some(s => Number(s.sec) > 0) && sets.every(s => !(Number(s.reps) > 0));
                if (timed) {
                  const maxS = Math.max(...sets.map(s => Number(s.sec) || 0));
                  headline = `${maxS} s`;
                  subline = `${sets.length}× · ${sets.map(s => `${Math.round(Number(s.sec) || 0)}s`).join(' / ')}`;
                  prLine = `PR ${c.prSec} s`;
                } else {
                  const topKg = Math.max(...sets.map(s => Number(s.kg) || 0));
                  const topSets = sets.filter(s => (Number(s.kg) || 0) === topKg);
                  const repsStr = topSets.map(s => Number(s.reps) || 0).join(' / ');
                  headline = topKg > 0 ? `${fmtNum(topKg, 1)} kg` : 'Bodyweight';
                  subline = `${topSets.length} Sätze: ${repsStr} Wdh.`;
                  prLine = c.prKg > 0 ? `PR ${fmtNum(c.prKg, 1)} kg × ${c.prKgReps}` : `PR ${c.prReps} Wdh.`;
                }
              }

              return `
                <button onclick="openExerciseDetail('${safe}')"
                  class="snap-x-card shrink-0 w-[72%] min-w-[215px] max-w-[260px] sm:w-auto sm:min-w-0 sm:max-w-none text-left bg-zinc-900/80 hover:bg-zinc-800/80 border border-border hover:border-cyan-500/35 rounded-2xl p-3.5 sm:p-3 space-y-1.5 sm:space-y-1 transition">
                  <div class="flex items-center justify-between gap-2">
                    <span class="flex items-center gap-1.5 min-w-0">
                      <span class="w-2 h-2 rounded-full shrink-0" style="background:${info.color}"></span>
                      <span class="text-xs font-semibold text-white truncate">${sportEsc(c.name)}</span>
                    </span>
                    <span class="text-[10px] text-zinc-500 shrink-0">${c.latest ? formatDisplayDate(c.latest.date) : '›'}</span>
                  </div>
                  <div class="text-base sm:text-sm font-bold text-cyan-400 leading-tight">${headline}</div>
                  <div class="text-[11px] text-zinc-300 truncate">${subline}</div>
                  ${prLine ? `<div class="text-[10px] text-cyan-300/90 pt-0.5 inline-flex items-center gap-1">${typeof uiIcon === 'function' ? uiIcon('trophy', 'w-3 h-3 shrink-0') : ''}<span>${prLine}</span></div>` : ''}
                </button>
              `;
            }).join('')}
          </div>
        `}
    </section>
  `;
}

function setSportHistoryQuery(val) {
  sportHistoryQuery = val;
  sportHistoryLimit = 25;
  render();
}

// Kategorie eines Verlaufseintrags: Krafttraining oder Name der Aktivität (Joggen, Radfahren …)
function getWorkoutHistoryCategory(w) {
  if (w && w.type === 'strength') return 'Krafttraining';
  return String((w && (getActivityName(w.activityId) || w.title)) || 'Sonstiges').trim() || 'Sonstiges';
}

function setSportHistoryCategory(val) {
  sportHistoryCategory = val || 'ALL';
  sportHistoryLimit = 25;
  render();
}

function setSportHistoryYear(val) {
  sportHistoryYear = val || 'ALL';
  sportHistoryLimit = 25;
  render();
}

function setSportHistoryMonth(val) {
  sportHistoryMonth = val || 'ALL';
  sportHistoryLimit = 25;
  render();
}

function resetSportHistoryFilters() {
  sportHistoryQuery = '';
  sportHistoryCategory = 'ALL';
  sportHistoryYear = 'ALL';
  sportHistoryMonth = 'ALL';
  sportHistoryLimit = 25;
  render();
}

function loadMoreSportHistory() {
  sportHistoryLimit += 30;
  render();
}

function setSportHistoryGroupBy(val) {
  const allowed = ['none', 'title', 'month', 'year'];
  sportHistoryGroupBy = allowed.includes(val) ? val : 'none';
  sportHistoryLimit = 25;
  render();
}

function toggleSportHistoryChart() {
  sportHistoryChartOpen = !sportHistoryChartOpen;
  render();
}

function setSportHistoryChartTab(tab) {
  const allowed = ['years', 'months', 'titles', 'categories', 'heatmap', 'yoy', 'weekdays', 'mix', 'prs'];
  sportHistoryChartTab = allowed.includes(tab) ? tab : 'years';
  render();
}

function setSportHistoryChartMetric(metric) {
  const allowed = ['count', 'duration', 'volume', 'distance'];
  sportHistoryChartMetric = allowed.includes(metric) ? metric : 'count';
  render();
}

function filterSportHistoryByTitle(title) {
  sportHistoryQuery = String(title || '').trim();
  sportHistoryGroupBy = 'none';
  sportHistoryLimit = 25;
  render();
}

function getWorkoutHistoryTitle(w) {
  if (!w) return 'Einheit';
  const raw = w.title || getActivityName(w.activityId) || 'Einheit';
  return String(raw).trim() || 'Einheit';
}

function getWorkoutHistoryTitleKey(w) {
  return getWorkoutHistoryTitle(w).toLowerCase().replace(/\s+/g, ' ');
}

function getFilteredSportHistoryState() {
  const workouts = [...getWorkouts()].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id).localeCompare(String(a.id)));
  const q = sportHistoryQuery.trim().toLowerCase();

  const catCounts = {};
  workouts.forEach(w => { const c = getWorkoutHistoryCategory(w); catCounts[c] = (catCounts[c] || 0) + 1; });
  if (sportHistoryCategory !== 'ALL' && !catCounts[sportHistoryCategory]) sportHistoryCategory = 'ALL';
  const catList = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);
  const catBase = sportHistoryCategory === 'ALL' ? workouts : workouts.filter(w => getWorkoutHistoryCategory(w) === sportHistoryCategory);

  const yearCounts = {};
  catBase.forEach(w => {
    const y = String(w.date || '').slice(0, 4);
    if (/^\d{4}$/.test(y)) yearCounts[y] = (yearCounts[y] || 0) + 1;
  });
  if (sportHistoryYear !== 'ALL' && !yearCounts[sportHistoryYear]) sportHistoryYear = 'ALL';
  const yearList = Object.entries(yearCounts).sort((a, b) => b[0].localeCompare(a[0]));
  const yearBase = sportHistoryYear === 'ALL'
    ? catBase
    : catBase.filter(w => String(w.date || '').slice(0, 4) === sportHistoryYear);

  const monthCounts = {};
  yearBase.forEach(w => {
    const m = String(w.date || '').slice(5, 7);
    if (/^(0[1-9]|1[0-2])$/.test(m)) monthCounts[m] = (monthCounts[m] || 0) + 1;
  });
  if (sportHistoryMonth !== 'ALL' && !monthCounts[sportHistoryMonth]) sportHistoryMonth = 'ALL';
  const monthList = Object.entries(monthCounts).sort((a, b) => a[0].localeCompare(b[0]));
  const monthBase = sportHistoryMonth === 'ALL'
    ? yearBase
    : yearBase.filter(w => String(w.date || '').slice(5, 7) === sportHistoryMonth);

  const filtered = q
    ? monthBase.filter(w => {
        const title = (w.title || getActivityName(w.activityId) || '').toLowerCase();
        const actName = (getActivityName(w.activityId) || '').toLowerCase();
        const notes = (w.notes || '').toLowerCase();
        const location = (w.location || '').toLowerCase();
        const dispDate = (w.date && typeof formatDisplayDate === 'function' ? formatDisplayDate(w.date) : '').toLowerCase();
        const hasEx = (w.exercises || []).some(ex => String(ex.name || '').toLowerCase().includes(q));
        return title.includes(q) || actName.includes(q) || notes.includes(q) || location.includes(q) || hasEx || String(w.date || '').includes(q) || dispDate.includes(q);
      })
    : monthBase;

  const hasActiveHistoryFilters = Boolean(q || sportHistoryCategory !== 'ALL' || sportHistoryYear !== 'ALL' || sportHistoryMonth !== 'ALL');
  return {
    workouts,
    catCounts,
    catList,
    catBase,
    yearCounts,
    yearList,
    yearBase,
    monthCounts,
    monthList,
    monthBase,
    filtered,
    hasActiveHistoryFilters
  };
}

function summarizeWorkoutList(list) {
  let totalMin = 0;
  let totalDist = 0;
  let totalVol = 0;
  let totalSets = 0;
  let totalKcal = 0;
  const weekSet = new Set();
  (list || []).forEach(w => {
    totalMin += Number(w.duration) || 0;
    totalDist += Number(w.distance) || 0;
    totalKcal += Number(w.kcal) || 0;
    if (w.type === 'strength') {
      totalVol += workoutVolume(w);
      totalSets += workoutSetCount(w);
    }
    if (w.date && typeof getIsoWeekKey === 'function') {
      weekSet.add(getIsoWeekKey(w.date));
    } else if (w.date) {
      weekSet.add(String(w.date).slice(0, 7));
    }
  });
  return {
    count: (list || []).length,
    totalMin,
    totalDist,
    totalVol,
    totalSets,
    totalKcal,
    activeWeeks: weekSet.size
  };
}

function groupSportHistoryWorkouts(list, groupBy) {
  const map = new Map();
  (list || []).forEach(w => {
    let key = '';
    let label = '';
    if (groupBy === 'title') {
      key = getWorkoutHistoryTitleKey(w);
      label = getWorkoutHistoryTitle(w);
    } else if (groupBy === 'month') {
      const ym = String(w.date || '').slice(0, 7);
      key = /^\d{4}-\d{2}$/.test(ym) ? ym : 'unknown';
      if (key === 'unknown') {
        label = 'Ohne Datum';
      } else {
        const [y, m] = key.split('-');
        label = `${SPORT_MONTH_NAMES[Number(m) - 1] || m} ${y}`;
      }
    } else if (groupBy === 'year') {
      const y = String(w.date || '').slice(0, 4);
      key = /^\d{4}$/.test(y) ? y : 'unknown';
      label = key === 'unknown' ? 'Ohne Datum' : key;
    } else {
      return;
    }
    let grp = map.get(key);
    if (!grp) {
      grp = { key, label, labelCounts: {}, items: [] };
      map.set(key, grp);
    }
    grp.items.push(w);
    if (groupBy === 'title') {
      grp.labelCounts[label] = (grp.labelCounts[label] || 0) + 1;
    }
  });

  const groups = [...map.values()].map(g => {
    if (groupBy === 'title') {
      const bestLabel = Object.entries(g.labelCounts).sort((a, b) => b[1] - a[1])[0];
      if (bestLabel) g.label = bestLabel[0];
    }
    const stats = summarizeWorkoutList(g.items);
    const dates = g.items.map(x => String(x.date || '')).filter(Boolean).sort();
    return {
      ...g,
      ...stats,
      firstDate: dates[0] || '',
      latestDate: dates[dates.length - 1] || ''
    };
  });

  if (groupBy === 'title') {
    groups.sort((a, b) => b.count - a.count || b.latestDate.localeCompare(a.latestDate) || a.label.localeCompare(b.label, 'de'));
  } else {
    groups.sort((a, b) => b.key.localeCompare(a.key));
  }
  return groups;
}

function downloadSportBlob(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function exportSportHistory(format) {
  const { filtered } = getFilteredSportHistoryState();
  if (!filtered.length) {
    if (typeof showToast === 'function') showToast('Keine Trainings in der aktuellen Auswahl.');
    return;
  }
  const today = typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10);
  const tagParts = [];
  if (sportHistoryCategory !== 'ALL') tagParts.push(sportHistoryCategory.toLowerCase().replace(/[^a-z0-9äöüß]+/gi, '-'));
  if (sportHistoryYear !== 'ALL') tagParts.push(sportHistoryYear);
  if (sportHistoryMonth !== 'ALL') tagParts.push(sportHistoryMonth);
  const tag = tagParts.length ? tagParts.join('_') : 'alle';
  const baseName = `ember-training-${tag}-${today}`;

  if (format === 'json') {
    const payload = {
      exportedAt: new Date().toISOString(),
      count: filtered.length,
      filters: {
        query: sportHistoryQuery || null,
        category: sportHistoryCategory,
        year: sportHistoryYear,
        month: sportHistoryMonth,
        groupBy: sportHistoryGroupBy
      },
      summary: summarizeWorkoutList(filtered),
      workouts: filtered
    };
    downloadSportBlob(`${baseName}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    if (typeof showToast === 'function') showToast(`✅ ${filtered.length} Trainings als JSON exportiert`);
    return;
  }

  if (format === 'csv') {
    const escCsv = val => {
      const s = val === null || val === undefined ? '' : String(val);
      return /[";,\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const headers = [
      'Datum',
      'Ueberschrift',
      'Kategorie',
      'Typ',
      'Dauer_Min',
      'Distanz_km',
      'Hoehenmeter_m',
      'Puls_Avg',
      'Kalorien_kcal',
      'Uebungen',
      'Saetze',
      'Volumen_kg',
      'Ort',
      'Notizen',
      'Details'
    ];
    const rows = [headers.join(';')];
    filtered.forEach(w => {
      const title = getWorkoutHistoryTitle(w);
      const cat = getWorkoutHistoryCategory(w);
      const exCount = w.type === 'strength' ? (w.exercises || []).length : 0;
      const setCount = w.type === 'strength' ? workoutSetCount(w) : 0;
      const vol = w.type === 'strength' ? Math.round(workoutVolume(w)) : 0;
      let details = '';
      if (w.type === 'strength') {
        details = (w.exercises || []).map(ex => {
          const setsTxt = (ex.sets || []).map(fmtSetCompact).join(', ');
          return `${ex.name || 'Übung'}: ${setsTxt}`;
        }).join(' | ');
      } else if (w.type === 'cardio' && w.distance > 0 && w.duration > 0) {
        details = `Pace ${fmtPace(w.duration / w.distance)}`;
      }
      rows.push([
        escCsv(w.date || ''),
        escCsv(title),
        escCsv(cat),
        escCsv(w.type || ''),
        w.duration ? Number(w.duration) : '',
        w.distance ? Number(w.distance) : '',
        w.elev ? Number(w.elev) : '',
        w.hr ? Number(w.hr) : '',
        w.kcal ? Math.round(Number(w.kcal)) : '',
        exCount || '',
        setCount || '',
        vol || '',
        escCsv(w.location || ''),
        escCsv(w.notes || ''),
        escCsv(details)
      ].join(';'));
    });
    downloadSportBlob(`${baseName}.csv`, '\uFEFF' + rows.join('\r\n'), 'text/csv;charset=utf-8;');
    if (typeof showToast === 'function') showToast(`✅ ${filtered.length} Trainings als CSV exportiert`);
  }
}

function getSportChartMetricValue(list, metric) {
  if (metric === 'duration') return Math.round((list || []).reduce((a, w) => a + (Number(w.duration) || 0), 0) / 6) / 10; // hours (1 decimal)
  if (metric === 'volume') return Math.round((list || []).reduce((a, w) => a + (w.type === 'strength' ? workoutVolume(w) : 0), 0) / 100) / 10; // tonnes (1 decimal)
  if (metric === 'distance') return Math.round((list || []).reduce((a, w) => a + (Number(w.distance) || 0), 0) * 10) / 10; // km
  return (list || []).length;
}

function fmtSportChartMetricValue(val, metric) {
  if (!val) return '0';
  if (metric === 'duration') return `${fmtNum(val, 1)} h`;
  if (metric === 'volume') return `${fmtNum(val, 1)} t`;
  if (metric === 'distance') return `${fmtNum(val, 1)} km`;
  return String(Math.round(val));
}

function sportHistoryWeekMondayMs(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const day = (d.getUTCDay() + 6) % 7; // 0=Mon..6=Sun
  d.setUTCDate(d.getUTCDate() - day);
  return d.getTime();
}

function computeSportStreakStats(list) {
  const dateSet = new Set();
  const weekSet = new Set();
  (list || []).forEach(w => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(w.date || ''))) return;
    dateSet.add(w.date);
    const wm = sportHistoryWeekMondayMs(w.date);
    if (wm !== null) weekSet.add(wm);
  });

  const sortedDates = [...dateSet].sort();
  let longestPauseDays = 0;
  for (let i = 1; i < sortedDates.length; i++) {
    const a = Date.parse(sortedDates[i - 1] + 'T00:00:00Z');
    const b = Date.parse(sortedDates[i] + 'T00:00:00Z');
    const diff = Math.round((b - a) / 86400000);
    if (diff > longestPauseDays) longestPauseDays = diff;
  }

  const sortedWeeks = [...weekSet].sort((a, b) => a - b);
  let longestWeekStreak = sortedWeeks.length ? 1 : 0;
  let run = sortedWeeks.length ? 1 : 0;
  const ONE_WEEK = 7 * 86400000;
  for (let i = 1; i < sortedWeeks.length; i++) {
    if (sortedWeeks[i] - sortedWeeks[i - 1] === ONE_WEEK) {
      run++;
      if (run > longestWeekStreak) longestWeekStreak = run;
    } else {
      run = 1;
    }
  }

  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10);
  const thisWeekMs = sportHistoryWeekMondayMs(todayStr);
  let currentWeekStreak = 0;
  if (thisWeekMs !== null && weekSet.size > 0) {
    let cursor = weekSet.has(thisWeekMs) ? thisWeekMs : (weekSet.has(thisWeekMs - ONE_WEEK) ? thisWeekMs - ONE_WEEK : null);
    while (cursor !== null && weekSet.has(cursor)) {
      currentWeekStreak++;
      cursor -= ONE_WEEK;
    }
  }

  return { currentWeekStreak, longestWeekStreak, longestPauseDays };
}

function renderSportHistoryHeatmap(baseList, yearList, metric) {
  const targetYear = sportHistoryYear !== 'ALL'
    ? sportHistoryYear
    : (yearList && yearList.length ? yearList[0][0] : String(new Date().getFullYear()));
  const yNum = Number(targetYear);
  if (!yNum) return '<p class="text-[11px] text-zinc-500">Keine Jahresdaten für die Heatmap vorhanden.</p>';

  const byDay = {};
  (baseList || []).forEach(w => {
    if (String(w.date || '').slice(0, 4) !== targetYear) return;
    if (!byDay[w.date]) byDay[w.date] = [];
    byDay[w.date].push(w);
  });

  const dayVals = {};
  let maxVal = 0;
  let totalYearCount = 0;
  Object.entries(byDay).forEach(([dt, items]) => {
    totalYearCount += items.length;
    const v = getSportChartMetricValue(items, metric);
    dayVals[dt] = v;
    if (v > maxVal) maxVal = v;
  });

  const jan1 = new Date(Date.UTC(yNum, 0, 1));
  const dec31 = new Date(Date.UTC(yNum, 11, 31));
  const startOffset = (jan1.getUTCDay() + 6) % 7;
  const gridStart = new Date(jan1.getTime() - startOffset * 86400000);

  const weeks = [];
  const monthLabels = [];
  let cursor = new Date(gridStart.getTime());
  let lastMonth = -1;
  while (cursor.getTime() <= dec31.getTime() || weeks.length < 52) {
    const col = [];
    let colMonthLabel = '';
    for (let d = 0; d < 7; d++) {
      const iso = cursor.toISOString().slice(0, 10);
      const inYear = cursor.getUTCFullYear() === yNum;
      if (inYear && d === 0 && cursor.getUTCMonth() !== lastMonth) {
        lastMonth = cursor.getUTCMonth();
        colMonthLabel = (SPORT_MONTH_NAMES[lastMonth] || '').slice(0, 3);
      }
      const items = inYear ? (byDay[iso] || []) : [];
      const val = inYear ? (dayVals[iso] || 0) : 0;
      let lvlCls = 'bg-zinc-900/90 border-zinc-800/60';
      if (!inYear) {
        lvlCls = 'bg-transparent border-transparent';
      } else if (val > 0 && maxVal > 0) {
        const ratio = val / maxVal;
        if (ratio >= 0.75) lvlCls = 'bg-cyan-400 border-cyan-300/60';
        else if (ratio >= 0.5) lvlCls = 'bg-cyan-500/85 border-cyan-400/50';
        else if (ratio >= 0.25) lvlCls = 'bg-cyan-600/75 border-cyan-500/40';
        else lvlCls = 'bg-cyan-900/75 border-cyan-700/40';
      }
      col.push({ iso, inYear, count: items.length, val, lvlCls });
      cursor = new Date(cursor.getTime() + 86400000);
    }
    weeks.push(col);
    monthLabels.push(colMonthLabel);
    if (cursor.getUTCFullYear() > yNum && weeks.length >= 52) break;
  }

  return `
    <div class="space-y-2">
      <div class="flex items-center justify-between text-[11px]">
        <span class="text-zinc-300 font-medium">Aktivitäts-Heatmap ${targetYear} <span class="text-zinc-500">(${totalYearCount} Einheiten)</span></span>
        <div class="flex items-center gap-1 text-[10px] text-zinc-500">
          <span>Weniger</span>
          <span class="w-2.5 h-2.5 rounded-[2px] bg-zinc-900 border border-zinc-800/60 inline-block"></span>
          <span class="w-2.5 h-2.5 rounded-[2px] bg-cyan-900/75 inline-block"></span>
          <span class="w-2.5 h-2.5 rounded-[2px] bg-cyan-600/75 inline-block"></span>
          <span class="w-2.5 h-2.5 rounded-[2px] bg-cyan-500/85 inline-block"></span>
          <span class="w-2.5 h-2.5 rounded-[2px] bg-cyan-400 inline-block"></span>
          <span>Mehr</span>
        </div>
      </div>
      <div class="overflow-x-auto pb-1">
        <div class="inline-flex flex-col gap-1 min-w-max">
          <div class="flex gap-[3px] pl-5 text-[9px] text-zinc-500 h-3">
            ${monthLabels.map(lbl => `<div class="w-[10px] shrink-0 overflow-visible whitespace-nowrap">${lbl}</div>`).join('')}
          </div>
          <div class="flex gap-1.5">
            <div class="grid grid-rows-7 gap-[3px] text-[9px] text-zinc-500 w-3.5 text-right pr-0.5 leading-[10px]">
              <span>Mo</span><span></span><span>Mi</span><span></span><span>Fr</span><span></span><span>So</span>
            </div>
            <div class="flex gap-[3px]">
              ${weeks.map(col => `
                <div class="grid grid-rows-7 gap-[3px]">
                  ${col.map(c => c.inYear
                    ? `<button type="button" ${c.count > 0 ? `onclick="filterSportHistoryByTitle('${c.iso}')"` : ''}
                        title="${formatDisplayDate(c.iso)}: ${c.count} ${c.count === 1 ? 'Einheit' : 'Einheiten'}${c.val > 0 ? ` (${fmtSportChartMetricValue(c.val, metric)})` : ''}"
                        class="w-[10px] h-[10px] rounded-[2px] border ${c.lvlCls} ${c.count > 0 ? 'cursor-pointer hover:ring-1 hover:ring-white' : 'cursor-default'}"></button>`
                    : `<div class="w-[10px] h-[10px]"></div>`).join('')}
                </div>`).join('')}
            </div>
          </div>
        </div>
      </div>
      <div class="text-[10px] text-zinc-500">Klick auf ein aktives Feld filtert auf das jeweilige Datum.</div>
    </div>`;
}

function renderSportHistoryYoYChart(baseList, yearList, metric) {
  const curYear = sportHistoryYear !== 'ALL'
    ? sportHistoryYear
    : (yearList && yearList.length ? yearList[0][0] : String(new Date().getFullYear()));
  const prevYear = String(Number(curYear) - 1);

  const todayStr = typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10);
  const nowYear = todayStr.slice(0, 4);
  const nowMonth = Number(todayStr.slice(5, 7)) || 12;
  const maxCurMonth = curYear === nowYear ? nowMonth : 12;

  const bucketYear = y => {
    const arr = Array.from({ length: 12 }, () => []);
    (baseList || []).forEach(w => {
      if (String(w.date || '').slice(0, 4) !== y) return;
      const m = Number(String(w.date || '').slice(5, 7));
      if (m >= 1 && m <= 12) arr[m - 1].push(w);
    });
    let acc = 0;
    return arr.map(items => {
      acc += getSportChartMetricValue(items, metric);
      return Math.round(acc * 10) / 10;
    });
  };

  const curCum = bucketYear(curYear);
  const prevCum = bucketYear(prevYear);
  const curEnd = curCum[maxCurMonth - 1] || 0;
  const prevSamePoint = prevCum[maxCurMonth - 1] || 0;
  const prevEnd = prevCum[11] || 0;
  const maxY = Math.max(1, curEnd, prevEnd);

  const W = 360, H = 115, padL = 8, padR = 8, padT = 10, padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const xAt = idx => padL + (idx / 11) * plotW;
  const yAt = val => padT + plotH - (val / maxY) * plotH;

  const prevPts = prevCum.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
  const curPtsArr = curCum.slice(0, maxCurMonth).map((v, i) => ({ x: xAt(i), y: yAt(v), v }));
  const curPts = curPtsArr.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const delta = prevSamePoint > 0 ? Math.round(((curEnd - prevSamePoint) / prevSamePoint) * 100) : null;
  const deltaBadge = delta !== null
    ? `<span class="px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${delta >= 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}">${delta >= 0 ? '+' : ''}${delta}% vs. ${prevYear} (Stichtag)</span>`
    : '';

  return `
    <div class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div class="flex items-center gap-3">
          <span class="inline-flex items-center gap-1.5 text-cyan-300 font-semibold"><span class="w-2.5 h-0.5 bg-cyan-400 inline-block"></span>${curYear}: ${fmtSportChartMetricValue(curEnd, metric)}</span>
          <span class="inline-flex items-center gap-1.5 text-sky-300"><span class="w-2.5 h-0.5 bg-sky-400 inline-block"></span>${prevYear}: ${fmtSportChartMetricValue(prevEnd, metric)}</span>
        </div>
        ${deltaBadge}
      </div>
      <svg viewBox="0 0 ${W} ${H}" class="w-full h-32 overflow-visible" role="img" aria-label="Jahres-Kumulationsvergleich">
        ${[0, 0.5, 1].map(f => {
          const y = padT + plotH * (1 - f);
          return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#1c2530" stroke-width="1" />`;
        }).join('')}
        ${prevEnd > 0 ? `<polyline fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3" opacity="0.75" points="${prevPts}" />` : ''}
        ${curPtsArr.length > 1 ? `<polyline fill="none" stroke="#06b6d4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${curPts}" />` : ''}
        ${curPtsArr.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.6" fill="#22d3ee" />`).join('')}
        ${SPORT_MONTH_NAMES.map((mName, i) => `<text x="${xAt(i).toFixed(1)}" y="${H - 3}" text-anchor="middle" fill="#64748b" font-size="8.5">${mName.slice(0, 1)}</text>`).join('')}
      </svg>
    </div>`;
}

function renderSportHistoryWeekdayChart(list, metric) {
  const labels = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const buckets = Array.from({ length: 7 }, () => []);
  const timeBuckets = { morning: 0, noon: 0, afternoon: 0, evening: 0 };
  let timedCount = 0;

  (list || []).forEach(w => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(w.date || ''));
    if (m) {
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      const idx = (d.getDay() + 6) % 7;
      buckets[idx].push(w);
    }
    const ts = w.startedAt || w.firstStartedAt;
    if (ts) {
      const dt = new Date(ts);
      if (!Number.isNaN(dt.getTime())) {
        const h = dt.getHours();
        timedCount++;
        if (h >= 5 && h < 11) timeBuckets.morning++;
        else if (h >= 11 && h < 15) timeBuckets.noon++;
        else if (h >= 15 && h < 19) timeBuckets.afternoon++;
        else timeBuckets.evening++;
      }
    }
  });

  const entries = buckets.map((items, i) => ({
    label: labels[i],
    count: items.length,
    val: getSportChartMetricValue(items, metric)
  }));
  const maxVal = Math.max(1, ...entries.map(e => e.val));
  const totalVal = Math.max(1, entries.reduce((a, e) => a + e.val, 0));

  return `
    <div class="space-y-2.5">
      <div class="grid grid-cols-7 gap-1.5 h-32 pt-4">
        ${entries.map(e => {
          const pct = e.val > 0 ? Math.max(6, Math.round((e.val / maxVal) * 100)) : 2;
          const share = Math.round((e.val / totalVal) * 100);
          return `
            <div class="h-full flex flex-col items-center justify-end gap-1" title="${e.label}: ${e.count} Einheiten (${share}%)">
              <span class="text-[10px] font-semibold ${e.val > 0 ? 'text-zinc-200' : 'text-zinc-600'} leading-none">${e.val > 0 ? fmtSportChartMetricValue(e.val, metric) : '0'}</span>
              <div class="w-full max-w-[34px] flex items-end justify-center h-[72px]">
                <div class="w-full rounded-t-lg ${e.val > 0 ? 'bg-cyan-500/80' : 'bg-zinc-800/60'}" style="height:${pct}%"></div>
              </div>
              <span class="text-[10px] text-zinc-400 font-medium">${e.label}</span>
            </div>`;
        }).join('')}
      </div>
      ${timedCount >= 3 ? `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1 border-t border-border/60">
          ${[
            ['Morgens (05–11)', timeBuckets.morning],
            ['Mittags (11–15)', timeBuckets.noon],
            ['Nachmittags (15–19)', timeBuckets.afternoon],
            ['Abends (19–05)', timeBuckets.evening]
          ].map(([lbl, n]) => `
            <div class="bg-zinc-900/70 rounded-lg px-2 py-1 flex items-center justify-between text-[10px]">
              <span class="text-zinc-400">${lbl}</span>
              <span class="font-semibold text-zinc-200">${Math.round((n / timedCount) * 100)}%</span>
            </div>`).join('')}
        </div>` : '<div class="text-[10px] text-zinc-500">Verteilung nach Wochentagen in der aktuellen Auswahl.</div>'}
    </div>`;
}

function renderSportHistoryMixChart(list, metric) {
  const byMonth = Array.from({ length: 12 }, () => ({ strength: [], cardio: [] }));
  let totalStrength = 0;
  let totalCardio = 0;

  (list || []).forEach(w => {
    const m = Number(String(w.date || '').slice(5, 7));
    const isStrength = w.type === 'strength';
    if (isStrength) totalStrength++;
    else totalCardio++;
    if (m >= 1 && m <= 12) {
      if (isStrength) byMonth[m - 1].strength.push(w);
      else byMonth[m - 1].cardio.push(w);
    }
  });

  const rows = byMonth.map((b, i) => {
    const sVal = getSportChartMetricValue(b.strength, metric);
    const cVal = getSportChartMetricValue(b.cardio, metric);
    return { short: SPORT_MONTH_NAMES[i].slice(0, 3), sVal, cVal, sum: sVal + cVal };
  });
  const maxVal = Math.max(1, ...rows.map(r => r.sum));
  const totalAll = Math.max(1, totalStrength + totalCardio);

  return `
    <div class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div class="flex items-center gap-3">
          <span class="inline-flex items-center gap-1.5 text-cyan-300 font-medium"><span class="w-2.5 h-2.5 rounded-sm bg-cyan-500 inline-block"></span>Kraft (${Math.round((totalStrength / totalAll) * 100)}%)</span>
          <span class="inline-flex items-center gap-1.5 text-sky-300 font-medium"><span class="w-2.5 h-2.5 rounded-sm bg-sky-400 inline-block"></span>Ausdauer (${Math.round((totalCardio / totalAll) * 100)}%)</span>
        </div>
        <span class="text-[10px] text-zinc-500">${totalStrength} / ${totalCardio} Einheiten</span>
      </div>
      <div class="grid grid-cols-12 gap-1 h-32 pt-3">
        ${rows.map(r => {
          const sPct = r.sVal > 0 ? Math.max(4, Math.round((r.sVal / maxVal) * 100)) : 0;
          const cPct = r.cVal > 0 ? Math.max(4, Math.round((r.cVal / maxVal) * 100)) : 0;
          return `
            <div class="h-full flex flex-col items-center justify-end gap-1" title="${r.short}: Kraft ${fmtSportChartMetricValue(r.sVal, metric)} · Ausdauer ${fmtSportChartMetricValue(r.cVal, metric)}">
              <div class="w-full flex flex-col-reverse items-center justify-start h-[84px] gap-[1px]">
                ${sPct > 0 ? `<div class="w-full bg-cyan-500/85 ${cPct === 0 ? 'rounded-t-md' : 'rounded-b-sm'}" style="height:${sPct}%"></div>` : ''}
                ${cPct > 0 ? `<div class="w-full bg-sky-400/85 rounded-t-md" style="height:${cPct}%"></div>` : ''}
                ${sPct === 0 && cPct === 0 ? `<div class="w-full bg-zinc-800/50 rounded-t-md" style="height:2%"></div>` : ''}
              </div>
              <span class="text-[9px] text-zinc-400">${r.short}</span>
            </div>`;
        }).join('')}
      </div>
    </div>`;
}

function renderSportHistoryPrTimeline(list) {
  const chrono = [...(list || [])].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  if (!chrono.length) return '<p class="text-[11px] text-zinc-500">Keine Einheiten in der Auswahl.</p>';

  const milestones = [];
  let bestVol = 0;
  let bestDist = 0;
  let bestPace = Infinity;
  const exBest1Rm = {};

  chrono.forEach(w => {
    if (w.type === 'strength') {
      const vol = Math.round(workoutVolume(w));
      if (vol > bestVol && vol > 0) {
        bestVol = vol;
        milestones.push({
          date: w.date,
          workoutId: w.id,
          badge: 'Volumen-PR',
          cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
          title: getWorkoutHistoryTitle(w),
          value: `${fmtNum(vol, 0)} kg`
        });
      }
      (w.exercises || []).forEach(ex => {
        const key = String(ex.name || '').trim().toLowerCase();
        if (!key) return;
        let top1Rm = 0;
        let topKg = 0;
        let topReps = 0;
        (ex.sets || []).forEach(s => {
          const kg = Number(s.kg) || 0;
          const reps = Number(s.reps) || 0;
          const rm = typeof epley1RM === 'function' ? epley1RM(kg, reps) : kg * (1 + reps / 30);
          if (rm > top1Rm) {
            top1Rm = rm;
            topKg = kg;
            topReps = reps;
          }
        });
        if (top1Rm > 0) {
          const prev = exBest1Rm[key] || 0;
          if (prev > 0 && top1Rm > prev + 0.5) {
            milestones.push({
              date: w.date,
              workoutId: w.id,
              badge: 'Kraft-PR',
              cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
              title: ex.name,
              value: `${fmtNum(topKg, 1)} kg × ${topReps} (1RM ${fmtNum(top1Rm, 1)} kg)`
            });
          }
          if (top1Rm > prev) exBest1Rm[key] = top1Rm;
        }
      });
    } else if (w.type === 'cardio') {
      const dist = Number(w.distance) || 0;
      const dur = Number(w.duration) || 0;
      if (dist > bestDist && dist > 0) {
        bestDist = dist;
        milestones.push({
          date: w.date,
          workoutId: w.id,
          badge: 'Distanz-PR',
          cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
          title: getWorkoutHistoryTitle(w),
          value: `${fmtNum(dist, 2)} km`
        });
      }
      if (dist >= 3 && dur > 0) {
        const pace = dur / dist;
        if (pace < bestPace) {
          bestPace = pace;
          milestones.push({
            date: w.date,
            workoutId: w.id,
            badge: 'Pace-PR',
            cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
            title: getWorkoutHistoryTitle(w),
            value: `${fmtPace(pace)} (${fmtNum(dist, 1)} km)`
          });
        }
      }
    }
  });

  const recentPrs = milestones.slice(-14).reverse();
  if (!recentPrs.length) {
    return '<p class="text-[11px] text-zinc-500">Noch keine PR-Meilensteine in der aktuellen Auswahl erkannt.</p>';
  }

  return `
    <div class="space-y-1.5 max-h-56 overflow-y-auto pr-1">
      ${recentPrs.map(m => `
        <button type="button" onclick="openWorkoutModal('${m.workoutId}')"
          class="w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-zinc-900/75 hover:bg-zinc-800/80 border border-border/70 transition">
          <div class="min-w-0 flex items-center gap-2">
            <span class="px-1.5 py-0.5 rounded-md border text-[10px] font-semibold shrink-0 ${m.cls}">${m.badge}</span>
            <span class="text-[11px] font-medium text-white truncate">${sportEsc(m.title)}</span>
          </div>
          <div class="text-right shrink-0">
            <div class="text-[11px] font-semibold text-cyan-300">${sportEsc(m.value)}</div>
            <div class="text-[9px] text-zinc-500">${formatDisplayDate(m.date)}</div>
          </div>
        </button>`).join('')}
    </div>`;
}

function renderSportHistoryDashboard(histState) {
  const { catBase, yearBase, yearList, filtered } = histState;
  if (!catBase.length) return '';

  const stats = summarizeWorkoutList(filtered);
  const streaks = computeSportStreakStats(filtered);
  const metric = sportHistoryChartMetric;
  const tab = sportHistoryChartTab;

  const metricTabs = [
    { key: 'count', label: _spT('sp.hist.metricCount') },
    { key: 'duration', label: _spT('sp.hist.metricDuration') },
    { key: 'volume', label: _spT('sp.hist.metricVolume') },
    { key: 'distance', label: _spT('sp.hist.metricDistance') }
  ];

  const chartTabs = [
    { key: 'years', label: _spT('sp.hist.tabYears') },
    { key: 'months', label: _spT('sp.hist.tabMonths') },
    { key: 'titles', label: _spT('sp.hist.tabTitles') },
    { key: 'categories', label: _spT('sp.hist.tabCategories') },
    { key: 'heatmap', label: _spT('sp.hist.tabHeatmap') },
    { key: 'yoy', label: _spT('sp.hist.tabYoy') },
    { key: 'weekdays', label: _spT('sp.hist.tabWeekdays') },
    { key: 'mix', label: _spT('sp.hist.tabMix') },
    { key: 'prs', label: _spT('sp.hist.tabPrs') }
  ];

  let chartBodyHtml = '';

  if (tab === 'years') {
    const q = sportHistoryQuery.trim().toLowerCase();
    const baseForYears = q ? filtered : catBase;
    const byYear = {};
    baseForYears.forEach(w => {
      const y = String(w.date || '').slice(0, 4);
      if (!/^\d{4}$/.test(y)) return;
      if (!byYear[y]) byYear[y] = [];
      byYear[y].push(w);
    });
    const years = Object.keys(byYear).sort((a, b) => a.localeCompare(b));
    if (!years.length) {
      chartBodyHtml = '<p class="text-[11px] text-zinc-500">Keine Jahresdaten vorhanden.</p>';
    } else {
      const entries = years.map(y => ({
        year: y,
        val: getSportChartMetricValue(byYear[y], metric),
        count: byYear[y].length
      }));
      const maxVal = Math.max(1, ...entries.map(e => e.val));
      chartBodyHtml = `
        <div class="space-y-2">
          <div class="flex items-end gap-1.5 h-32 pt-4 px-1 overflow-x-auto">
            ${entries.map(e => {
              const pct = e.val > 0 ? Math.max(8, Math.round((e.val / maxVal) * 100)) : 2;
              const isSelected = sportHistoryYear === e.year;
              const isDimmed = sportHistoryYear !== 'ALL' && !isSelected;
              const barCls = isSelected
                ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.35)]'
                : (isDimmed ? 'bg-zinc-700/70 hover:bg-cyan-500/50' : 'bg-cyan-500/75 hover:bg-cyan-400');
              return `
                <button type="button" onclick="setSportHistoryYear(sportHistoryYear === '${e.year}' ? 'ALL' : '${e.year}')"
                  title="${e.year}: ${e.count} Einheiten (${fmtSportChartMetricValue(e.val, metric)}) – Klicken zum Filtern"
                  class="flex-1 min-w-[36px] h-full flex flex-col items-center justify-end gap-1 group">
                  <span class="text-[10px] font-semibold ${isSelected ? 'text-cyan-300' : 'text-zinc-300'} leading-none">${fmtSportChartMetricValue(e.val, metric)}</span>
                  <div class="w-full max-w-[36px] flex items-end justify-center h-[74px]">
                    <div class="w-full rounded-t-lg transition-all ${barCls}" style="height:${pct}%"></div>
                  </div>
                  <span class="text-[10px] font-medium ${isSelected ? 'text-cyan-300 font-bold' : 'text-zinc-400'}">${e.year}</span>
                </button>`;
            }).join('')}
          </div>
          <div class="text-[10px] text-zinc-500 flex items-center justify-between gap-2">
            <span>Tipp: Balken antippen, um auf das Jahr zu filtern.</span>
            <span>${years.length} ${years.length === 1 ? 'Jahr' : 'Jahre'}</span>
          </div>
        </div>`;
    }
  } else if (tab === 'months') {
    const q = sportHistoryQuery.trim().toLowerCase();
    const baseForMonths = q ? filtered : yearBase;
    const byMonth = {};
    for (let i = 1; i <= 12; i++) byMonth[String(i).padStart(2, '0')] = [];
    baseForMonths.forEach(w => {
      const m = String(w.date || '').slice(5, 7);
      if (byMonth[m]) byMonth[m].push(w);
    });
    const entries = Object.keys(byMonth).sort().map(m => ({
      m,
      short: getSportMonthName(Number(m) - 1, 'short').replace('.', '').slice(0, 3),
      val: getSportChartMetricValue(byMonth[m], metric),
      count: byMonth[m].length
    }));
    const maxVal = Math.max(1, ...entries.map(e => e.val));
    chartBodyHtml = `
      <div class="space-y-2">
        <div class="grid grid-cols-12 gap-1 h-32 pt-4">
          ${entries.map(e => {
            const pct = e.val > 0 ? Math.max(6, Math.round((e.val / maxVal) * 100)) : 2;
            const isSelected = sportHistoryMonth === e.m;
            const isDimmed = sportHistoryMonth !== 'ALL' && !isSelected;
            const barCls = isSelected
              ? 'bg-cyan-400'
              : (e.val === 0 ? 'bg-zinc-800/60' : (isDimmed ? 'bg-zinc-700/70 hover:bg-cyan-500/50' : 'bg-cyan-500/75 hover:bg-cyan-400'));
            return `
              <button type="button" onclick="setSportHistoryMonth(sportHistoryMonth === '${e.m}' ? 'ALL' : '${e.m}')"
                title="${sportEsc(_spT('sp.hist.monthBarTitle', { month: getSportMonthName(Number(e.m) - 1, 'long'), count: e.count, val: fmtSportChartMetricValue(e.val, metric) }))}"
                class="h-full flex flex-col items-center justify-end gap-1">
                <span class="text-[9px] font-medium ${isSelected ? 'text-cyan-300' : (e.val > 0 ? 'text-zinc-300' : 'text-zinc-600')} leading-none">${e.val > 0 ? (metric === 'count' ? e.val : Math.round(e.val)) : ''}</span>
                <div class="w-full flex items-end justify-center h-[74px]">
                  <div class="w-full rounded-t-md transition-all ${barCls}" style="height:${pct}%"></div>
                </div>
                <span class="text-[9px] ${isSelected ? 'text-cyan-300 font-bold' : 'text-zinc-400'}">${e.short}</span>
              </button>`;
          }).join('')}
        </div>
        <div class="text-[10px] text-zinc-500 flex items-center justify-between gap-2">
          <span>${sportHistoryYear !== 'ALL' ? _spT('sp.hist.monthDistYear', { year: sportHistoryYear }) : _spT('sp.hist.monthDistAll')}</span>
          <span>${_spT('sp.hist.monthDistHint')}</span>
        </div>
      </div>`;
  } else if (tab === 'titles') {
    const groups = groupSportHistoryWorkouts(filtered, 'title')
      .map(g => ({ ...g, val: getSportChartMetricValue(g.items, metric) }))
      .filter(g => g.val > 0)
      .sort((a, b) => b.val - a.val)
      .slice(0, 8);
    if (!groups.length) {
      chartBodyHtml = `<p class="text-[11px] text-zinc-500">${_spT('sp.hist.noDataMetric')}</p>`;
    } else {
      const maxVal = Math.max(1, ...groups.map(g => g.val));
      const totalVal = Math.max(1, groups.reduce((a, g) => a + g.val, 0));
      chartBodyHtml = `
        <div class="space-y-1.5">
          ${groups.map(g => {
            const pct = Math.max(4, Math.round((g.val / maxVal) * 100));
            const share = Math.round((g.val / totalVal) * 100);
            const safeTitle = String(g.label).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            return `
              <button type="button" onclick="filterSportHistoryByTitle('${safeTitle}')"
                class="w-full text-left group space-y-0.5 py-0.5">
                <div class="flex items-center justify-between gap-2 text-[11px]">
                  <span class="text-zinc-200 group-hover:text-cyan-300 font-medium truncate">${sportEsc(g.label)}</span>
                  <span class="text-zinc-400 shrink-0">${fmtSportChartMetricValue(g.val, metric)} <span class="text-zinc-600">(${share}%)</span></span>
                </div>
                <div class="h-2 rounded-full bg-zinc-900 overflow-hidden">
                  <div class="h-full rounded-full bg-cyan-500/80 group-hover:bg-cyan-400 transition-all" style="width:${pct}%"></div>
                </div>
              </button>`;
          }).join('')}
          <div class="text-[10px] text-zinc-500 pt-0.5">Top ${groups.length} Bezeichnungen · Balken antippen zum Filtern</div>
        </div>`;
    }
  } else if (tab === 'heatmap') {
    chartBodyHtml = renderSportHistoryHeatmap(sportHistoryQuery.trim() ? filtered : catBase, yearList, metric);
  } else if (tab === 'yoy') {
    chartBodyHtml = renderSportHistoryYoYChart(sportHistoryQuery.trim() ? filtered : catBase, yearList, metric);
  } else if (tab === 'weekdays') {
    chartBodyHtml = renderSportHistoryWeekdayChart(filtered, metric);
  } else if (tab === 'mix') {
    chartBodyHtml = renderSportHistoryMixChart(filtered, metric);
  } else if (tab === 'prs') {
    chartBodyHtml = renderSportHistoryPrTimeline(filtered);
  } else {
    const byCat = {};
    filtered.forEach(w => {
      const c = getWorkoutHistoryCategory(w);
      if (!byCat[c]) byCat[c] = [];
      byCat[c].push(w);
    });
    const cats = Object.entries(byCat)
      .map(([cat, items]) => ({ cat, items, count: items.length, val: getSportChartMetricValue(items, metric) }))
      .filter(c => c.val > 0)
      .sort((a, b) => b.val - a.val);
    if (!cats.length) {
      chartBodyHtml = '<p class="text-[11px] text-zinc-500">Keine Daten für die gewählte Metrik.</p>';
    } else {
      const maxVal = Math.max(1, ...cats.map(c => c.val));
      const totalVal = Math.max(1, cats.reduce((a, c) => a + c.val, 0));
      chartBodyHtml = `
        <div class="space-y-1.5">
          ${cats.map(c => {
            const pct = Math.max(4, Math.round((c.val / maxVal) * 100));
            const share = Math.round((c.val / totalVal) * 100);
            const safeCat = String(c.cat).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            return `
              <button type="button" onclick="setSportHistoryCategory(sportHistoryCategory === '${safeCat}' ? 'ALL' : '${safeCat}')"
                class="w-full text-left group space-y-0.5 py-0.5">
                <div class="flex items-center justify-between gap-2 text-[11px]">
                  <span class="text-zinc-200 group-hover:text-cyan-300 font-medium truncate">${sportEsc(c.cat)}</span>
                  <span class="text-zinc-400 shrink-0">${fmtSportChartMetricValue(c.val, metric)} <span class="text-zinc-600">(${share}%)</span></span>
                </div>
                <div class="h-2 rounded-full bg-zinc-900 overflow-hidden">
                  <div class="h-full rounded-full bg-sky-500/75 group-hover:bg-sky-400 transition-all" style="width:${pct}%"></div>
                </div>
              </button>`;
          }).join('')}
        </div>`;
    }
  }

  return `
    <div class="bg-zinc-950/70 border border-border rounded-2xl p-3 space-y-3">
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div class="bg-zinc-900/80 border border-border/70 rounded-xl px-2.5 py-2">
          <div class="text-[10px] text-zinc-400">${_spT('sp.hist.kpiUnits')}</div>
          <div class="text-sm font-bold text-white">${stats.count}</div>
        </div>
        <div class="bg-zinc-900/80 border border-border/70 rounded-xl px-2.5 py-2">
          <div class="text-[10px] text-zinc-400">${_spT('sp.hist.kpiTime')}</div>
          <div class="text-sm font-bold text-cyan-300">${stats.totalMin > 0 ? fmtDuration(stats.totalMin) : '—'}</div>
        </div>
        <div class="bg-zinc-900/80 border border-border/70 rounded-xl px-2.5 py-2">
          <div class="text-[10px] text-zinc-400">${stats.totalVol > 0 ? _spT('sp.hist.kpiVolume') : _spT('sp.hist.kpiDistance')}</div>
          <div class="text-sm font-bold text-white">${stats.totalVol > 0 ? `${fmtNum(stats.totalVol / 1000, 1)} t` : (stats.totalDist > 0 ? `${fmtNum(stats.totalDist, 1)} km` : '—')}</div>
        </div>
        <div class="bg-zinc-900/80 border border-border/70 rounded-xl px-2.5 py-2">
          <div class="text-[10px] text-zinc-400">${_spT('sp.hist.kpiActiveWeeks')}</div>
          <div class="text-sm font-bold text-white">${stats.activeWeeks}${stats.activeWeeks > 0 ? ` <span class="text-[10px] font-normal text-zinc-400">${_spT('sp.hist.kpiPerWeek', { n: fmtNum(stats.count / stats.activeWeeks, 1) })}</span>` : ''}</div>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <div class="bg-zinc-900/50 border border-border/50 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1">
          <span class="text-[10px] text-zinc-400 truncate">${_spT('sp.hist.kpiCurrentStreak')}</span>
          <span class="text-xs font-bold ${streaks.currentWeekStreak > 0 ? 'text-emerald-300' : 'text-zinc-500'} shrink-0">${_spT('sp.hist.unitW', { n: streaks.currentWeekStreak })}</span>
        </div>
        <div class="bg-zinc-900/50 border border-border/50 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1">
          <span class="text-[10px] text-zinc-400 truncate">${_spT('sp.hist.kpiLongestStreak')}</span>
          <span class="text-xs font-bold text-cyan-300 shrink-0">${_spT('sp.hist.unitW', { n: streaks.longestWeekStreak })}</span>
        </div>
        <div class="bg-zinc-900/50 border border-border/50 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1">
          <span class="text-[10px] text-zinc-400 truncate">${_spT('sp.hist.kpiLongestPause')}</span>
          <span class="text-xs font-bold text-zinc-200 shrink-0">${_spT('sp.hist.unitD', { n: streaks.longestPauseDays })}</span>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex gap-1 bg-zinc-900 p-0.5 rounded-xl border border-border overflow-x-auto max-w-full">
          ${chartTabs.map(t => `<button type="button" onclick="setSportHistoryChartTab('${t.key}')"
            class="shrink-0 px-2 py-1 rounded-lg text-[11px] font-medium transition ${tab === t.key ? 'bg-cyan-500/20 text-cyan-300' : 'text-zinc-400 hover:text-zinc-200'}">${t.label}</button>`).join('')}
        </div>
        ${tab !== 'prs' ? `
          <select onchange="setSportHistoryChartMetric(this.value)" aria-label="${sportEsc(_spT('sp.hist.metricAria'))}"
            class="px-2 py-1 rounded-xl bg-zinc-900 border border-border text-[11px] text-zinc-200 focus:outline-none focus:border-cyan-500">
            ${metricTabs.map(m => `<option value="${m.key}" ${metric === m.key ? 'selected' : ''}>${m.label}</option>`).join('')}
          </select>
        ` : ''}
      </div>

      ${chartBodyHtml}
    </div>`;
}

function renderSportHistoryGroupedList(groups, groupBy) {
  if (!groups.length) return '';
  return `
    <div class="space-y-2">
      ${groups.map((g, idx) => {
        const metaParts = [];
        if (g.totalMin > 0) metaParts.push(fmtDuration(g.totalMin));
        if (g.totalVol > 0) metaParts.push(`${fmtNum(g.totalVol / 1000, 1)} t Vol.`);
        if (g.totalDist > 0) metaParts.push(`${fmtNum(g.totalDist, 1)} km`);
        const dateRange = g.firstDate && g.latestDate
          ? (g.firstDate === g.latestDate ? formatDisplayDate(g.latestDate) : `${formatDisplayDate(g.firstDate)} – ${formatDisplayDate(g.latestDate)}`)
          : '';
        const safeLabel = String(g.label).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        const previewItems = g.items.slice(0, 40);
        return `
          <details class="bg-zinc-900/70 border border-border rounded-2xl overflow-hidden group" ${groups.length === 1 && idx === 0 ? 'open' : ''}>
            <summary class="px-3.5 py-2.5 cursor-pointer select-none list-none flex items-center justify-between gap-2 hover:bg-zinc-800/40 transition">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-xs font-semibold text-white truncate">${sportEsc(g.label)}</span>
                  <span class="px-1.5 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/35 text-[10px] font-bold text-cyan-300 shrink-0">${g.count}×</span>
                </div>
                <div class="text-[11px] text-zinc-400 mt-0.5 truncate">${[...metaParts, dateRange].filter(Boolean).join(' · ')}</div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                ${groupBy === 'title' ? `<button type="button" onclick="event.preventDefault(); event.stopPropagation(); filterSportHistoryByTitle('${safeLabel}')" title="Nur diese Bezeichnung anzeigen" class="px-2 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-border text-[10px] text-zinc-300 hover:text-cyan-300 transition">Filtern</button>` : ''}
                <span class="text-zinc-500 group-open:rotate-180 transition-transform text-xs">▾</span>
              </div>
            </summary>
            <div class="px-3 pb-3 pt-1 space-y-2 border-t border-border/70">
              ${previewItems.map(renderWorkoutCard).join('')}
              ${g.items.length > previewItems.length ? `<div class="text-[11px] text-zinc-400 text-center pt-1">Es werden die neuesten ${previewItems.length} von ${g.items.length} Einheiten angezeigt. Nutze „Filtern“, um alle zu sehen.</div>` : ''}
            </div>
          </details>`;
      }).join('')}
    </div>`;
}

function resumeSavedWorkoutDraft() {
  const saved = loadSportDraftLocal();
  if (!saved) return;
  sportDraft = saved;
  sportLiveOpen = true;
  sportPickerState = null;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function discardSavedWorkoutDraft() {
  const d = sportDraft || loadSportDraftLocal();
  const exs = (d && d.exercises) || [];
  const totalSets = exs.reduce((a, e) => a + (e.sets || []).length, 0);
  const doneSets = exs.reduce((a, e) => a + (e.sets || []).filter(s => s.done).length, 0);
  const parts = [];
  if (d && d.title) parts.push(d.title);
  if (exs.length) parts.push(`${exs.length} ${exs.length === 1 ? 'Übung' : 'Übungen'}`);
  if (totalSets) parts.push(`${doneSets}/${totalSets} Sätze erledigt`);
  showConfirmDialog({
    title: 'Training verwerfen?',
    message: 'Das laufende Training wird gelöscht und nicht in deinem Verlauf gespeichert. Das lässt sich nicht rückgängig machen.',
    detail: parts.join(' · '),
    confirmLabel: 'Verwerfen',
    cancelLabel: 'Weitertrainieren',
    icon: '🗑️',
    danger: true,
    onConfirm: () => {
      stopSportRestTimer();
      clearSportDraftLocal();
      sportDraft = null;
      sportLiveOpen = false;
      render();
    }
  });
}

function renderSportTab() {
  if (viewingExerciseName) {
    return renderExerciseDetailPage(viewingExerciseName);
  }
  if (sportLiveOpen && sportDraft) {
    setTimeout(() => {
      updateSportRestTimerDom();
      if (sportDraft && sportDraft.type === 'cardio') updateSportLivePace();
    }, 0);
    return renderLiveWorkoutView();
  }

  const histState = getFilteredSportHistoryState();
  const { workouts, catList, catBase, yearList, monthList, filtered, hasActiveHistoryFilters } = histState;
  const templates = getRecentWorkoutTemplates(6);
  const savedDraft = sportDraft && !sportDraft.id ? sportDraft : loadSportDraftLocal();
  const unconsolidated = countUnconsolidatedExercises();
  const groupedList = sportHistoryGroupBy !== 'none' ? groupSportHistoryWorkouts(filtered, sportHistoryGroupBy) : [];

  const shown = filtered.slice(0, sportHistoryLimit);
  const seg = getSportSegment();
  const segControl = `
    <div class="flex gap-1 p-1 rounded-2xl bg-zinc-900/80 border border-border" role="tablist" aria-label="${sportEsc(_spT('sp.seg.aria'))}">
      ${SPORT_SEGMENTS.map(x => `<button type="button" role="tab" aria-selected="${seg === x.key}" onclick="setSportSegment('${x.key}')"
        class="flex-1 py-2.5 sm:py-1.5 rounded-xl text-sm sm:text-xs font-semibold transition ${seg === x.key ? 'bg-card text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'}">${_spT(x.labelKey)}</button>`).join('')}
    </div>`;
  const recent = workouts.slice(0, 5);
  const historyShortHtml = `
    <section id="sec-sport-history" class="bg-card border border-border rounded-3xl p-5 sm:p-4 space-y-4 sm:space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-base sm:text-sm font-semibold text-white">${_spT('sp.recentSessions')}</h2>
        ${workouts.length > 0 ? `<button type="button" onclick="setSportSegment('bibliothek','sec-sport-history')" class="text-xs font-semibold text-cyan-300 hover:text-cyan-200 py-1 transition">${workouts.length > recent.length ? _spT('sp.viewAllCount', { n: workouts.length }) : _spT('sp.historySearch')} ›</button>` : ''}
      </div>
      ${recent.length === 0
        ? `<p class="text-xs text-zinc-500">${_spT('sp.noSessionsYet')}</p>`
        : recent.map(renderWorkoutCard).join('')}
    </section>`;

  return `
    ${segControl}

    ${savedDraft ? `
      <section role="button" tabindex="0" onclick="resumeSavedWorkoutDraft()"
        onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault(); resumeSavedWorkoutDraft();}"
        aria-label="${sportEsc(_spT('sp.openRunningAria'))}"
        class="bg-cyan-500/15 hover:bg-cyan-500/20 active:bg-cyan-500/25 border border-cyan-500/45 rounded-3xl p-3.5 flex items-center justify-between gap-2 cursor-pointer transition">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-cyan-300 truncate inline-flex items-center gap-1.5">${uiIcon('dumbbell', 'w-3.5 h-3.5 shrink-0')}<span class="truncate">${sportEsc(savedDraft.title || _spT('sp.runningTraining'))}</span></span>
          </div>
          <div class="text-[11px] text-zinc-300 mt-0.5">${_spT('sp.exCount', { n: (savedDraft.exercises || []).length })}${savedDraft.firstStartedAt ? _spT('sp.startedAtTime', { time: new Date(savedDraft.firstStartedAt).toLocaleTimeString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { hour: '2-digit', minute: '2-digit' }) }) : ''}</div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button onclick="event.stopPropagation(); discardSavedWorkoutDraft()" title="${sportEsc(_spT('sp.discardTitle'))}" aria-label="${sportEsc(_spT('sp.discardRunningAria'))}" class="px-3 py-2 rounded-xl bg-zinc-900 text-zinc-400 hover:text-rose-400 text-xs border border-border transition">✕</button>
          <span class="text-cyan-300 text-lg leading-none" aria-hidden="true">›</span>
        </div>
      </section>
    ` : ''}

    ${unconsolidated > 0 ? `
      <section class="bg-sky-500/10 border border-sky-500/35 rounded-3xl p-3.5 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-xs font-semibold text-sky-300">${_spT('sp.consolidateTitle')}</div>
          <div class="text-[11px] text-zinc-400">${_spT('sp.consolidateDesc', { n: unconsolidated })}</div>
        </div>
        <button onclick="consolidateAllWorkouts(false)" class="shrink-0 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 text-xs font-semibold transition">${_spT('sp.consolidateBtn')}</button>
      </section>
    ` : ''}

    ${seg === 'training' ? `
    <!-- Training starten (aufgeräumtes Kachel-Layout) -->
    <section id="sec-sport-start" class="bg-card border border-border rounded-3xl p-5 sm:p-4 space-y-4 sm:space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <h2 class="text-base sm:text-sm font-semibold text-white whitespace-nowrap">${_spT('sp.startTitle')}</h2>
          ${typeof renderInfoBtn === 'function' ? renderInfoBtn("openSectionInfoModal('sportStart')", _spT('sp.startInfoTitle')) : ''}
        </div>
        <button type="button" onclick="openSportStartCustomizerModal()" title="${sportEsc(_spT('sp.customizeSports'))}" aria-label="${sportEsc(_spT('sp.customizeSports'))}"
          class="px-3 py-2 sm:px-2.5 sm:py-1.5 flex items-center gap-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 hover:text-white text-xs font-medium transition shrink-0">
          ${typeof uiIcon === 'function' ? uiIcon('sliders', 'w-4 h-4 sm:w-3.5 sm:h-3.5') : ''}<span>${_spT('sp.customizeBtn')}</span>
        </button>
      </div>

      ${(() => {
        const cfg = getSportStartConfig();
        const totalTiles = (cfg.showFitness ? 1 : 0) + cfg.activities.length;
        if (totalTiles === 0) {
          return `<div class="text-xs text-zinc-500">${_spT('sp.noSportsSelected')}</div>`;
        }
        const gridCls = totalTiles === 1
          ? 'grid-cols-1'
          : (totalTiles === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3');
        return `
          <div class="grid ${gridCls} gap-2.5">
            ${cfg.showFitness ? `
              <div class="relative">
                <button type="button" onclick="toggleFitnessStartMenu()" title="${sportEsc(_spT('sp.fitnessOptionsTitle'))}" aria-label="${sportEsc(_spT('sp.fitnessMenuAria'))}" aria-expanded="${sportFitnessMenuOpen ? 'true' : 'false'}"
                  class="w-full h-full py-3.5 sm:py-2.5 px-3.5 sm:px-3 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/45 text-left transition flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-sm sm:text-xs font-bold text-cyan-300 truncate">${_spT('sp.fitnessLabel')}</div>
                    <div class="text-xs sm:text-[10px] text-cyan-200/75 truncate">${_spT('sp.strengthSetsSub')}</div>
                  </div>
                  <span class="text-cyan-300 text-xs font-bold shrink-0">${sportFitnessMenuOpen ? '▴' : '▾'}</span>
                </button>
                ${sportFitnessMenuOpen ? `
                  <div onclick="closeFitnessStartMenu()" class="fixed inset-0 z-20"></div>
                  <div role="menu" class="absolute left-0 top-full mt-1.5 z-30 w-56 bg-card border border-border rounded-2xl p-1.5 shadow-2xl space-y-0.5">
                    <button type="button" role="menuitem" onclick="runFitnessStartAction('new')"
                      class="w-full px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-xs font-semibold flex items-center gap-2 text-left transition">
                      ${ICON_PLUS}<span>${_spT('sp.startFreeTraining')}</span>
                    </button>
                    ${templates.length > 0 ? `
                      <button type="button" role="menuitem" onclick="runFitnessStartAction('template')"
                        class="w-full px-3 py-2 rounded-xl hover:bg-zinc-800/80 text-zinc-200 text-xs font-medium flex items-center gap-2 text-left transition">
                        ${ICON_TEMPLATE}<span>${_spT('sp.startFromTemplate')}</span>
                      </button>
                    ` : ''}
                    <button type="button" role="menuitem" onclick="runFitnessStartAction('voice')"
                      class="w-full px-3 py-2 rounded-xl hover:bg-zinc-800/80 text-zinc-200 text-xs font-medium flex items-center gap-2 text-left transition">
                      ${ICON_MIC}<span>${_spT('sp.dictateVoice')}</span>
                    </button>
                    <div class="border-t border-border my-1"></div>
                    <button type="button" role="menuitem" onclick="runFitnessStartAction('csv')"
                      class="w-full px-3 py-2 rounded-xl hover:bg-zinc-800/80 text-zinc-300 hover:text-white text-xs font-medium flex items-center gap-2 text-left transition">
                      ${ICON_UPLOAD}<span>${_spT('sp.importCsv')}</span>
                    </button>
                  </div>
                ` : ''}
              </div>
            ` : ''}
            ${cfg.activities.map(actId => {
              const def = getSportStartActivityDef(actId);
              const safe = def.id.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
              return `
                <button type="button" onclick="openCardioQuickLogModal('${safe}')"
                  class="py-3.5 sm:py-2.5 px-3.5 sm:px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border hover:border-cyan-500/40 text-left transition flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-sm sm:text-xs font-semibold text-white truncate">${sportEsc(def.label)}</div>
                    <div class="text-xs sm:text-[10px] text-zinc-400 truncate">${def.mode === 'distance' ? _spT('sp.kmPaceSub') : _spT('sp.minutesSub')}</div>
                  </div>
                  <span class="text-cyan-400 text-sm sm:text-xs font-bold shrink-0">+</span>
                </button>
              `;
            }).join('')}
          </div>
        `;
      })()}

      ${getSportStartConfig().showFitness && templates.length > 0 ? `
        <div class="space-y-2 pt-0.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs text-zinc-400 font-medium">${_spT('sp.recentTemplates')}</span>
            <div class="flex items-center gap-3">
              <button type="button" onclick="openSportVoiceDictationModal(true)" class="text-xs text-zinc-400 hover:text-zinc-200 inline-flex items-center gap-1 py-1 transition">
                ${ICON_MIC}<span>${_spT('sp.dictateShort')}</span>
              </button>
              <button type="button" onclick="openTemplatePickerModal()" class="text-xs font-medium text-cyan-400 hover:text-cyan-300 py-1">${_spT('sp.allChevron')}</button>
            </div>
          </div>
          <div class="flex gap-2.5 overflow-x-auto snap-x-cards pb-1.5 -mx-0.5 px-0.5">
            ${templates.map(t => `
              <button onclick="startWorkoutFromTemplate('${t.workout.id}')"
                class="snap-x-card shrink-0 text-left px-4 py-3 sm:px-3.5 sm:py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border hover:border-cyan-500/40 transition w-[224px] sm:w-auto sm:min-w-[175px] sm:max-w-[240px]">
                <div class="text-sm sm:text-xs font-semibold text-white flex items-center gap-1.5 min-w-0">${typeof uiIcon === 'function' ? uiIcon('dumbbell', 'w-4 h-4 sm:w-3.5 sm:h-3.5 text-zinc-400 shrink-0') : ''}<span class="truncate">${sportEsc(t.label)}</span></div>
                <div class="text-xs sm:text-[11px] text-zinc-400 mt-1 tabular-nums whitespace-nowrap">${_spT('sp.exAndSetsCount', { ex: t.workout.exercises.length, sets: workoutSetCount(t.workout) })}</div>
              </button>
            `).join('')}
          </div>
        </div>
      ` : `
        <div class="flex justify-end">
          <button type="button" onclick="openSportVoiceDictationModal(true)" class="text-[11px] text-zinc-400 hover:text-zinc-200 inline-flex items-center gap-1 transition">
            ${ICON_MIC}<span>${_spT('sp.dictateTrainingLong')}</span>
          </button>
        </div>
      `}
    </section>

    ${renderSportWeeklyGoalCard()}

    ${historyShortHtml}
    ` : ''}

    ${seg === 'analyse' ? `
    ${renderPerformanceKpis()}

    ${renderMuscleAnatomyCard(workouts)}

    ${renderSportProgress()}
    ` : ''}

    ${seg === 'bibliothek' ? `
    ${renderExerciseLibrarySection()}

    <!-- Verlaufsanalyse -->
    <section id="sec-sport-history" class="bg-card border border-border rounded-3xl p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <h2 class="text-sm font-semibold text-white">${_spT('sp.hist.title')} <span class="text-xs font-normal text-zinc-500">(${hasActiveHistoryFilters ? `${filtered.length}/${workouts.length}` : filtered.length})</span></h2>
          ${hasActiveHistoryFilters ? `
            <button type="button" onclick="resetSportHistoryFilters()" class="text-[11px] font-medium text-cyan-300 hover:text-cyan-200 transition">${_spT('sp.hist.reset')}</button>
          ` : ''}
        </div>
        ${workouts.length > 0 ? `
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="toggleSportHistoryChart()" aria-pressed="${sportHistoryChartOpen}" title="${sportEsc(_spT('sp.hist.chartToggleTitle'))}"
              class="px-2.5 py-1 rounded-xl border text-[11px] font-medium transition ${sportHistoryChartOpen ? 'bg-cyan-500/20 border-cyan-500/45 text-cyan-300' : 'bg-zinc-900 border-border text-zinc-300 hover:text-white'}">
              ${_spT('sp.hist.chartBtn')}
            </button>
            <button type="button" onclick="exportSportHistory('json')" ${filtered.length === 0 ? 'disabled' : ''} title="${sportEsc(_spT('sp.hist.exportJsonTitle'))}"
              class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 border border-border text-[11px] font-medium text-zinc-200 transition">
              JSON
            </button>
            <button type="button" onclick="exportSportHistory('csv')" ${filtered.length === 0 ? 'disabled' : ''} title="${sportEsc(_spT('sp.hist.exportCsvTitle'))}"
              class="px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 border border-border text-[11px] font-medium text-zinc-200 transition">
              CSV
            </button>
          </div>
        ` : ''}
      </div>
      ${workouts.length > 0 ? `
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <div class="relative sm:col-span-6">
            <input type="search" autocomplete="off" autocorrect="off" spellcheck="false" data-lpignore="true" enterkeyhint="search" value="${sportEsc(sportHistoryQuery)}" placeholder="${sportEsc(_spT('sp.hist.searchPh'))}"
              onchange="setSportHistoryQuery(this.value)"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); setSportHistoryQuery(this.value);}"
              class="w-full pl-3 ${sportHistoryQuery ? 'pr-8' : 'pr-3'} py-1.5 rounded-xl bg-zinc-950 border border-border text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500" />
            ${sportHistoryQuery ? `<button type="button" onclick="setSportHistoryQuery('')" title="${sportEsc(_spT('sp.hist.clearSearch'))}" aria-label="${sportEsc(_spT('sp.hist.clearSearch'))}" class="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white text-xs px-1">✕</button>` : ''}
          </div>
          <div class="grid grid-cols-2 gap-2 sm:col-span-6">
            <select onchange="setSportHistoryYear(this.value)" aria-label="${sportEsc(_spT('sp.hist.filterYearAria'))}"
              class="w-full px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-border text-xs text-white focus:outline-none focus:border-cyan-500">
              <option value="ALL" ${sportHistoryYear === 'ALL' ? 'selected' : ''}>${_spT('sp.hist.allYears', { n: catBase.length })}</option>
              ${yearList.map(([y, n]) => `<option value="${y}" ${sportHistoryYear === y ? 'selected' : ''}>${y} (${n})</option>`).join('')}
            </select>
            <select onchange="setSportHistoryMonth(this.value)" aria-label="${sportEsc(_spT('sp.hist.filterMonthAria'))}"
              class="w-full px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-border text-xs text-white focus:outline-none focus:border-cyan-500">
              <option value="ALL" ${sportHistoryMonth === 'ALL' ? 'selected' : ''}>${_spT('sp.hist.allMonths')}</option>
              ${monthList.map(([m, n]) => {
                const mName = getSportMonthName(Number(m) - 1, 'long') || m;
                return `<option value="${m}" ${sportHistoryMonth === m ? 'selected' : ''}>${mName} (${n})</option>`;
              }).join('')}
            </select>
          </div>
        </div>
      ` : ''}
      ${catList.length > 1 ? `
        <div class="flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-1" role="group" aria-label="${sportEsc(_spT('sp.hist.filterCatAria'))}">
          ${[['ALL', _spT('common.all'), workouts.length], ...catList.map(([c, n]) => [c, c, n])].map(([key, label, n]) => {
            const active = sportHistoryCategory === key;
            const safeKey = String(key).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
            return `<button type="button" onclick="setSportHistoryCategory('${safeKey}')" aria-pressed="${active}"
              class="shrink-0 px-2.5 py-1 rounded-full border text-[11px] font-medium transition ${active ? 'bg-cyan-500/20 border-cyan-500/55 text-cyan-300' : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'}">${sportEsc(label)} <span class="opacity-60">${n}</span></button>`;
          }).join('')}
        </div>
      ` : ''}
      ${workouts.length > 0 ? `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-border" role="group" aria-label="${sportEsc(_spT('sp.hist.groupAria'))}">
            ${[
              { key: 'none', label: _spT('sp.hist.groupNone') },
              { key: 'title', label: _spT('sp.hist.groupTitle') },
              { key: 'month', label: _spT('sp.hist.groupMonth') },
              { key: 'year', label: _spT('sp.hist.groupYear') }
            ].map(g => `<button type="button" onclick="setSportHistoryGroupBy('${g.key}')" aria-pressed="${sportHistoryGroupBy === g.key}"
              class="px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${sportHistoryGroupBy === g.key ? 'bg-card text-cyan-300 shadow-sm' : 'text-zinc-400 hover:text-zinc-200'}">${_spT(g.labelKey || '') || g.label}</button>`).join('')}
          </div>
          ${sportHistoryGroupBy !== 'none' && groupedList.length > 0 ? `<span class="text-[11px] text-zinc-400">${_spT(groupedList.length === 1 ? 'sp.hist.groupOne' : 'sp.hist.groupMany', { n: groupedList.length })}</span>` : ''}
        </div>
      ` : ''}
      ${sportHistoryChartOpen && workouts.length > 0 ? renderSportHistoryDashboard(histState) : ''}
      ${shown.length === 0
        ? (workouts.length === 0
            ? `<p class="text-xs text-zinc-500">${_spT('sp.noSessionsYet')}</p>`
            : `<div class="py-4 text-center space-y-2"><p class="text-xs text-zinc-400">${_spT('sp.hist.noMatch')}</p><button type="button" onclick="resetSportHistoryFilters()" class="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-cyan-300 transition">${_spT('sp.hist.resetFilters')}</button></div>`)
        : (sportHistoryGroupBy === 'none'
            ? shown.map(renderWorkoutCard).join('')
            : renderSportHistoryGroupedList(groupedList, sportHistoryGroupBy))}
      ${sportHistoryGroupBy === 'none' && filtered.length > shown.length ? `
        <button onclick="loadMoreSportHistory()"
          class="w-full py-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-zinc-300 transition">
          ${_spT('sp.hist.loadMore', { n: filtered.length - shown.length })}
        </button>
      ` : ''}
    </section>

    ${typeof saRenderSportSection === 'function' ? saRenderSportSection() : ''}
    ` : ''}
  `;
}

// ---------- ANATOMISCHE MUSKEL-FOKUS-KARTE ----------
let sportAnatomyTarget = 'latest'; // 'latest' | '7d' | '30d' | workoutId

function setSportAnatomyTarget(val) {
  sportAnatomyTarget = val;
  render();
}

function showWorkoutInAnatomy(workoutId) {
  sportAnatomyTarget = workoutId;
  sportSegment = 'analyse';
  render();
  setTimeout(() => {
    const el = document.getElementById('sec-sport-anatomy');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 40);
}

function computeMuscleSetCounts(workoutList) {
  const counts = { Back: 0, Chest: 0, Legs: 0, Shoulders: 0, Triceps: 0, Biceps: 0, Abs: 0 };
  (workoutList || []).forEach(w => {
    (w.exercises || []).forEach(ex => {
      const g = normalizeMuscleGroup(ex.category);
      const n = (ex.sets || []).length;
      if (n > 0 && counts[g] !== undefined) counts[g] += n;
    });
  });
  return counts;
}

const MUSCLE_RECOVERY_BASE_DAYS = {
  Legs: 3.0,
  Back: 2.8,
  Chest: 2.8,
  Shoulders: 2.2,
  Triceps: 2.0,
  Biceps: 2.0,
  Abs: 1.5
};

function computeMuscleRecoveryStatus(workouts, refDateStr) {
  const todayStr = refDateStr || (typeof getTodayStr === 'function' ? getTodayStr() : new Date().toISOString().slice(0, 10));
  const todayParts = todayStr.split('-').map(Number);
  const todayMs = new Date(todayParts[0], (todayParts[1] || 1) - 1, todayParts[2] || 1).getTime();

  const strength = (workouts || [])
    .filter(w => w && w.type === 'strength' && w.date && w.date <= todayStr && Array.isArray(w.exercises))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const groups = ['Chest', 'Back', 'Legs', 'Shoulders', 'Biceps', 'Triceps', 'Abs'];
  const items = groups.map(group => {
    let lastDate = null;
    let lastSets = 0;
    let recentSets3d = 0;

    strength.forEach(w => {
      let wSets = 0;
      (w.exercises || []).forEach(ex => {
        if (normalizeMuscleGroup(ex.category) === group) {
          wSets += (ex.sets || []).length;
        }
      });
      if (wSets <= 0) return;
      const wp = String(w.date).split('-').map(Number);
      const wMs = new Date(wp[0], (wp[1] || 1) - 1, wp[2] || 1).getTime();
      const dAgo = Math.max(0, Math.round((todayMs - wMs) / 86400000));
      if (lastDate === null) {
        lastDate = w.date;
        lastSets = wSets;
      }
      if (dAgo <= 3) recentSets3d += wSets;
    });

    const info = muscleGroupInfo(group);
    if (!lastDate) {
      return {
        group,
        label: info.label,
        daysAgo: null,
        lastDate: null,
        lastSets: 0,
        recoveryPct: 100,
        fatigueScore: 0,
        status: 'ready',
        timeText: 'Bereit'
      };
    }

    const lp = lastDate.split('-').map(Number);
    const lastMs = new Date(lp[0], (lp[1] || 1) - 1, lp[2] || 1).getTime();
    const daysAgo = Math.max(0, Math.round((todayMs - lastMs) / 86400000));
    const baseDays = MUSCLE_RECOVERY_BASE_DAYS[group] || 2.5;
    // Höheres Satzvolumen verlängert die Erholung leicht, sehr leichtes Volumen verkürzt sie
    const volFactor = recentSets3d >= 10 ? 1.2 : (recentSets3d <= 4 ? 0.75 : 1.0);
    const neededDays = Math.max(1.2, baseDays * volFactor);

    let recoveryPct = 100;
    if (daysAgo === 0) {
      recoveryPct = Math.max(10, Math.min(35, Math.round(35 - Math.min(25, lastSets * 2))));
    } else {
      recoveryPct = Math.min(100, Math.round((daysAgo / neededDays) * 100));
    }

    const status = recoveryPct >= 90 ? 'ready' : (recoveryPct >= 60 ? 'almost' : 'recovering');
    const timeText = daysAgo === 0 ? 'Heute' : (daysAgo === 1 ? 'Gestern' : `Vor ${daysAgo} T.`);

    return {
      group,
      label: info.label,
      daysAgo,
      lastDate,
      lastSets,
      recoveryPct,
      fatigueScore: Math.max(0, 100 - recoveryPct),
      status,
      timeText
    };
  });

  const readyGroups = items.filter(it => it.status === 'ready');
  const recoveringGroups = items.filter(it => it.status !== 'ready').sort((a, b) => a.recoveryPct - b.recoveryPct);
  return { items, readyGroups, recoveringGroups };
}

const MUSCLE_HEAT_PALETTE = {
  top: { level: 'top', label: 'Fokus', fill: '#ea580c', glow: '#0ea5e9', badge: '#ea580c', opacity: '0.95', glowOpacity: '0.30' },
  mid: { level: 'mid', label: 'Mittel', fill: '#06b6d4', glow: '#22d3ee', badge: '#06b6d4', opacity: '0.72', glowOpacity: '0.20' },
  low: { level: 'low', label: 'Wenig', fill: '#fde047', glow: '#fef08a', badge: '#38bdf8', opacity: '0.48', glowOpacity: '0.12' },
  idle: { level: 'idle', label: 'Bereit', fill: '#252530', glow: '#06b6d4', badge: '#475569', opacity: '0', glowOpacity: '0' }
};

const MUSCLE_RECOVERY_PALETTE = {
  recovering: { level: 'recovering', label: 'Belastet', fill: '#dc2626', glow: '#ef4444', badge: '#ef4444', textCls: 'text-rose-400', opacity: '0.88', glowOpacity: '0.26' },
  almost: { level: 'almost', label: 'Fast fit', fill: '#0284c7', glow: '#38bdf8', badge: '#38bdf8', textCls: 'text-cyan-300', opacity: '0.82', glowOpacity: '0.22' },
  ready: { level: 'ready', label: 'Erholt', fill: '#059669', glow: '#34d399', badge: '#10b981', textCls: 'text-cyan-400', opacity: '0.68', glowOpacity: '0.18' }
};

function muscleHeatFill(count, maxVal) {
  if (!count || count <= 0 || !maxVal) return MUSCLE_HEAT_PALETTE.idle;
  const ratio = count / maxVal;
  if (ratio >= 0.72) return MUSCLE_HEAT_PALETTE.top;
  if (ratio >= 0.38) return MUSCLE_HEAT_PALETTE.mid;
  return MUSCLE_HEAT_PALETTE.low;
}

function renderAnatomicalBodySvg(counts, customHeatByGroup = null) {
  const vals = Object.values(counts || {}).filter(v => v > 0);
  const maxVal = vals.length ? Math.max(...vals) : 0;
  const uid = 'anat' + Math.floor(Math.random() * 100000);

  const musclePaths = {
    Shoulders: {
      label: 'Schultern',
      d: [
        // Vorderseite links & rechts
        'M216 132 C192 132 174 142 169 162 C167 175 170 189 178 197 C187 188 196 177 201 168 C206 155 212 142 216 132 Z',
        'M304 132 C328 132 346 142 351 162 C353 175 350 189 342 197 C333 188 324 177 319 168 C314 155 308 142 304 132 Z',
        // Rückseite links & rechts
        'M696 144 C680 132 656 132 643 148 C637 159 637 174 644 184 C654 180 666 178 678 182 C692 186 704 185 709 178 C705 166 700 153 696 144 Z',
        'M772 144 C788 132 812 132 825 148 C831 159 831 174 824 184 C814 180 802 178 790 182 C776 186 764 185 759 178 C763 166 768 153 772 144 Z'
      ]
    },
    Chest: {
      label: 'Brust',
      d: [
        'M258 143 C246 138 228 136 214 142 C204 148 199 160 200 176 C202 193 216 203 236 202 C248 201 256 194 258 185 Z',
        'M262 143 C274 138 292 136 306 142 C316 148 321 160 320 176 C318 193 304 203 284 202 C272 201 264 194 262 185 Z'
      ]
    },
    Biceps: {
      label: 'Bizeps',
      d: [
        'M199 174 C188 184 178 194 173 197 C165 210 160 227 161 244 C166 254 176 256 184 251 C193 238 199 216 202 194 Z',
        'M321 174 C332 184 342 194 347 197 C355 210 360 227 359 244 C354 254 344 256 336 251 C327 238 321 216 318 194 Z'
      ]
    },
    Abs: {
      label: 'Bauch/Core',
      d: [
        'M230 200 C244 196 276 196 290 200 L289 278 C286 302 276 324 260 332 C244 324 234 302 231 278 Z',
        'M203 197 C212 202 222 205 230 206 L231 280 C223 284 214 282 209 272 C205 250 203 222 203 197 Z',
        'M317 197 C308 202 298 205 290 206 L289 280 C297 284 306 282 311 272 C315 250 317 222 317 197 Z'
      ]
    },
    Back: {
      label: 'Rücken',
      d: [
        'M718 112 L750 112 L776 138 L764 176 L734 242 L704 176 L692 138 Z',
        'M668 186 C684 184 702 182 710 182 L733 242 L733 295 C714 294 694 288 682 278 C677 248 672 216 668 186 Z',
        'M800 186 C784 184 766 182 758 182 L735 242 L735 295 C754 294 774 288 786 278 C791 248 796 216 800 186 Z'
      ]
    },
    Triceps: {
      label: 'Trizeps',
      d: [
        'M666 172 C652 178 640 188 634 202 C628 220 628 242 634 256 C644 260 654 256 660 245 C668 224 672 198 666 172 Z',
        'M802 172 C816 178 828 188 834 202 C840 220 840 242 834 256 C824 260 814 256 808 245 C800 224 796 198 802 172 Z'
      ]
    },
    Legs: {
      label: 'Beine',
      d: [
        // Quads
        'M208 294 C196 322 193 364 198 408 C202 428 208 444 216 447 C228 446 238 438 243 422 C250 396 255 362 254 338 C242 325 224 306 208 294 Z',
        'M312 294 C324 322 327 364 322 408 C318 428 312 444 304 447 C292 446 282 438 277 422 C270 396 265 362 266 338 C278 325 296 306 312 294 Z',
        // Schienbein / Waden vorn
        'M207 472 C197 498 197 535 206 575 L211 602 L228 602 L232 570 C240 535 243 498 236 472 C226 480 215 480 207 472 Z',
        'M313 472 C323 498 323 535 314 575 L309 602 L292 602 L288 570 C280 535 277 498 284 472 C294 480 305 480 313 472 Z',
        // Glutes
        'M684 290 C704 290 724 300 733 316 L733 352 C722 365 700 370 682 362 C671 348 668 320 684 290 Z',
        'M784 290 C764 290 744 300 735 316 L735 352 C746 365 768 370 786 362 C797 348 800 320 784 290 Z',
        // Hamstrings
        'M673 358 C666 384 669 422 678 462 C688 466 702 464 712 456 C724 426 730 392 729 360 C712 369 688 369 673 358 Z',
        'M795 358 C802 384 799 422 790 462 C780 466 766 464 756 456 C744 426 738 392 739 360 C756 369 780 369 795 358 Z',
        // Waden hinten
        'M682 478 C671 504 669 538 677 568 L684 606 L699 606 L704 568 C716 540 718 506 710 476 C700 492 691 492 682 478 Z',
        'M786 478 C797 504 799 538 791 568 L784 606 L769 606 L764 568 C752 540 750 506 758 476 C768 492 777 492 786 478 Z'
      ]
    }
  };

  const activeMultiply = [];
  const activeGlow = [];
  Object.entries(musclePaths).forEach(([group, def]) => {
    const cnt = (counts && counts[group]) || 0;
    const heat = customHeatByGroup ? (customHeatByGroup[group] || MUSCLE_HEAT_PALETTE.idle) : muscleHeatFill(cnt, maxVal);
    if (!heat || heat.level === 'idle') return;
    const titleTag = `<title>${def.label}: ${cnt}</title>`;
    const pathsHtml = def.d.map(d => `<path d="${d}">${titleTag}</path>`).join('');
    activeMultiply.push(`<g fill="${heat.fill}" fill-opacity="${heat.opacity}" filter="url(#${uid}-soft)">${pathsHtml}</g>`);
    activeGlow.push(`<g fill="${heat.glow}" fill-opacity="${heat.glowOpacity || '0.16'}" filter="url(#${uid}-soft2)">${pathsHtml}</g>`);
  });

  return `
    <div class="relative w-full max-w-[300px] sm:max-w-[380px] mx-auto rounded-2xl overflow-hidden bg-[#151c24] select-none">
      <img src="./assets/anatomy-body.jpg" alt="Muskelfokus Vorder- und Rückseite" class="w-full h-auto block pointer-events-none" />
      <svg viewBox="0 0 1000 670" class="absolute inset-0 w-full h-full pointer-events-none" style="mix-blend-mode:multiply;">
        <defs>
          <filter id="${uid}-soft" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="5"/>
          </filter>
        </defs>
        ${activeMultiply.join('')}
      </svg>
      <svg viewBox="0 0 1000 670" class="absolute inset-0 w-full h-full">
        <defs>
          <filter id="${uid}-soft2" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="6"/>
          </filter>
        </defs>
        ${activeGlow.join('')}
        <text x="260" y="656" text-anchor="middle" font-size="18" letter-spacing="3" fill="#94a3b8" fill-opacity="0.88" font-weight="700">VORDERSEITE</text>
        <text x="734" y="656" text-anchor="middle" font-size="18" letter-spacing="3" fill="#94a3b8" fill-opacity="0.88" font-weight="700">RÜCKSEITE</text>
      </svg>
    </div>
  `;
}

function stepSportAnatomyWorkout(delta) {
  const workouts = [...getWorkouts()]
    .filter(w => w.type === 'strength' && (w.exercises || []).length > 0)
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
  if (!workouts.length) return;
  let curIdx = 0;
  if (sportAnatomyTarget !== 'latest' && sportAnatomyTarget !== '7d' && sportAnatomyTarget !== '30d') {
    const found = workouts.findIndex(w => w.id === sportAnatomyTarget);
    if (found >= 0) curIdx = found;
  }
  const nextIdx = Math.max(0, Math.min(workouts.length - 1, curIdx + delta));
  sportAnatomyTarget = nextIdx === 0 ? 'latest' : workouts[nextIdx].id;
  render();
}

function openAnatomyWorkoutPickerModal() {
  const workouts = [...getWorkouts()]
    .filter(w => w.type === 'strength' && (w.exercises || []).length > 0)
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)))
    .slice(0, 30);
  if (!workouts.length) return;
  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-sm font-semibold text-white">Einheit für Muskel-Fokus wählen</h3>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1 text-xs">✕</button>
      </div>
      <div class="space-y-1.5 max-h-[58vh] overflow-y-auto pr-0.5">
        ${workouts.map((w, idx) => {
          const val = idx === 0 ? 'latest' : w.id;
          const isSel = (sportAnatomyTarget === 'latest' && idx === 0) || sportAnatomyTarget === w.id;
          return `
            <button type="button" onclick="setSportAnatomyTarget('${val}'); closeModal();"
              class="w-full text-left px-3 py-2.5 rounded-2xl border flex items-center justify-between gap-2 transition ${
                isSel
                  ? 'bg-sky-500/15 border-sky-500/45 text-white'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 border-border text-zinc-200'
              }">
              <div class="min-w-0">
                <div class="text-xs font-semibold truncate">${sportEsc(w.title || getActivityName(w.activityId))}</div>
                <div class="text-[11px] text-zinc-400">${formatDisplayDate(w.date)}</div>
              </div>
              <span class="text-[11px] font-medium ${isSel ? 'text-sky-300' : 'text-zinc-400'} shrink-0">${workoutSetCount(w)} Sätze</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `);
}

function renderMuscleAnatomyCard(workouts) {
  const strengthWorkouts = (workouts || []).filter(w => w.type === 'strength' && (w.exercises || []).length > 0);
  if (!strengthWorkouts.length) return '';

  const recovery = computeMuscleRecoveryStatus(strengthWorkouts);
  const isRecoveryMode = sportAnatomyTarget === 'recovery';

  let selectedList = [];
  let subtitle = '';
  let curWorkoutIdx = 0;
  let activeWorkout = strengthWorkouts[0];
  if (isRecoveryMode) {
    subtitle = `Erholungsstatus · ${recovery.readyGroups.length}/7 Muskelgruppen bereit`;
  } else if (sportAnatomyTarget === '7d') {
    const cut = getPastDateStr(6);
    selectedList = strengthWorkouts.filter(w => w.date >= cut);
    subtitle = `Letzte 7 Tage (${selectedList.length} Einheiten)`;
  } else if (sportAnatomyTarget === '30d') {
    const cut = getPastDateStr(29);
    selectedList = strengthWorkouts.filter(w => w.date >= cut);
    subtitle = `Letzte 30 Tage (${selectedList.length} Einheiten)`;
  } else {
    if (sportAnatomyTarget !== 'latest') {
      const idx = strengthWorkouts.findIndex(x => x.id === sportAnatomyTarget);
      if (idx >= 0) curWorkoutIdx = idx;
    }
    activeWorkout = strengthWorkouts[curWorkoutIdx] || strengthWorkouts[0];
    selectedList = activeWorkout ? [activeWorkout] : [];
    subtitle = activeWorkout ? `${activeWorkout.title || getActivityName(activeWorkout.activityId)} · ${formatDisplayDate(activeWorkout.date)}` : '';
  }

  // Im Erholungsmodus färbt die 3D-Figur im Ampel-Farbschema:
  // Sehr belastet (<60 %) = Rot (#dc2626), weniger fit (60–89 %) = Gelb (#0284c7), erholt (>=90 %) = Grün (#0284c7)
  let recoveryHeatMap = null;
  if (isRecoveryMode) {
    recoveryHeatMap = {};
    recovery.items.forEach(it => {
      recoveryHeatMap[it.group] = MUSCLE_RECOVERY_PALETTE[it.status] || MUSCLE_RECOVERY_PALETTE.ready;
    });
  }

  const counts = isRecoveryMode
    ? recovery.items.reduce((acc, it) => {
        acc[it.group] = it.fatigueScore;
        return acc;
      }, { Back: 0, Chest: 0, Legs: 0, Shoulders: 0, Triceps: 0, Biceps: 0, Abs: 0 })
    : computeMuscleSetCounts(selectedList);

  const ranked = Object.entries(counts)
    .filter(([, cnt]) => cnt > 0)
    .sort((a, b) => b[1] - a[1]);
  const isSingleMode = !isRecoveryMode && sportAnatomyTarget !== '7d' && sportAnatomyTarget !== '30d';
  const hasOlder = curWorkoutIdx < strengthWorkouts.length - 1;
  const hasNewer = curWorkoutIdx > 0;

  const readyLabels = recovery.readyGroups.slice(0, 3).map(x => x.label).join(', ');

  return `
    <section id="sec-sport-anatomy" class="bg-card border border-border rounded-3xl p-4 space-y-3">
      <div class="flex items-start justify-between gap-2 flex-wrap">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5">
            <h2 class="text-sm font-semibold text-white">Muskel-Fokus</h2>
            ${typeof renderInfoBtn === 'function' ? renderInfoBtn("openSectionInfoModal('sportMuscle')", 'Legende & Info zum Muskel-Fokus') : ''}
          </div>
          ${!isSingleMode ? `<p class="text-[11px] text-zinc-400 truncate mt-0.5">${sportEsc(subtitle)}</p>` : ''}
        </div>
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap w-full sm:w-auto pb-0.5 sm:pb-0 shrink-0">
          <button onclick="setSportAnatomyTarget('latest')"
            class="shrink-0 min-h-[40px] sm:min-h-0 px-3 sm:px-2 py-2 sm:py-1 rounded-xl sm:rounded-lg text-xs sm:text-[11px] font-medium border transition ${
              isSingleMode
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'bg-zinc-900 text-zinc-400 border-border'
            }">Einheit</button>
          <button onclick="setSportAnatomyTarget('7d')"
            class="shrink-0 min-h-[40px] sm:min-h-0 px-3 sm:px-2 py-2 sm:py-1 rounded-xl sm:rounded-lg text-xs sm:text-[11px] font-medium border transition ${
              sportAnatomyTarget === '7d'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'bg-zinc-900 text-zinc-400 border-border'
            }">7T</button>
          <button onclick="setSportAnatomyTarget('30d')"
            class="shrink-0 min-h-[40px] sm:min-h-0 px-3 sm:px-2 py-2 sm:py-1 rounded-xl sm:rounded-lg text-xs sm:text-[11px] font-medium border transition ${
              sportAnatomyTarget === '30d'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'bg-zinc-900 text-zinc-400 border-border'
            }">30T</button>
          <button onclick="setSportAnatomyTarget('recovery')"
            class="shrink-0 min-h-[40px] sm:min-h-0 px-3 sm:px-2 py-2 sm:py-1 rounded-xl sm:rounded-lg text-xs sm:text-[11px] font-medium border transition ${
              isRecoveryMode
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'bg-zinc-900 text-zinc-400 border-border'
            }">Erholung</button>
        </div>
      </div>

      ${isSingleMode && activeWorkout ? `
        <div class="flex items-center justify-between gap-1 bg-zinc-900/80 border border-border rounded-2xl px-1.5 py-1">
          <button type="button" onclick="stepSportAnatomyWorkout(1)" ${!hasOlder ? 'disabled' : ''} title="Vorherige Einheit" aria-label="Vorherige Einheit"
            class="w-10 h-10 sm:w-7 sm:h-7 rounded-xl flex items-center justify-center text-base sm:text-sm font-semibold transition ${hasOlder ? 'text-zinc-300 hover:bg-zinc-800 hover:text-white' : 'text-zinc-700 cursor-not-allowed'}">‹</button>
          <button type="button" onclick="openAnatomyWorkoutPickerModal()"
            class="flex-1 min-w-0 min-h-[40px] sm:min-h-0 px-2 py-1.5 sm:py-1 rounded-xl hover:bg-zinc-800/70 flex items-center justify-center gap-1.5 transition">
            <span class="text-xs font-semibold text-zinc-100 truncate">${sportEsc(activeWorkout.title || getActivityName(activeWorkout.activityId))}</span>
            <span class="text-[11px] text-zinc-400 shrink-0">· ${formatDisplayDate(activeWorkout.date)}</span>
            <span class="text-[10px] text-zinc-500 shrink-0">▾</span>
          </button>
          <button type="button" onclick="stepSportAnatomyWorkout(-1)" ${!hasNewer ? 'disabled' : ''} title="Neuere Einheit" aria-label="Neuere Einheit"
            class="w-10 h-10 sm:w-7 sm:h-7 rounded-xl flex items-center justify-center text-base sm:text-sm font-semibold transition ${hasNewer ? 'text-zinc-300 hover:bg-zinc-800 hover:text-white' : 'text-zinc-700 cursor-not-allowed'}">›</button>
        </div>
      ` : ''}

      <div class="bg-[#151c24] border border-border rounded-2xl p-2">
        ${renderAnatomicalBodySvg(counts, recoveryHeatMap)}
      </div>

      ${isRecoveryMode ? `
        <div class="space-y-2.5">
          <div class="flex items-center justify-between text-[10px] text-zinc-400 px-0.5 flex-wrap gap-1.5">
            <span>Erholungsstatus</span>
            <div class="flex items-center gap-2.5">
              <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full" style="background:${MUSCLE_RECOVERY_PALETTE.recovering.badge}"></span>Belastet</span>
              <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full" style="background:${MUSCLE_RECOVERY_PALETTE.almost.badge}"></span>Fast fit</span>
              <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full" style="background:${MUSCLE_RECOVERY_PALETTE.ready.badge}"></span>Erholt</span>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            ${recovery.items
              .slice()
              .sort((a, b) => a.recoveryPct - b.recoveryPct)
              .map(it => {
                const pal = MUSCLE_RECOVERY_PALETTE[it.status] || MUSCLE_RECOVERY_PALETTE.ready;
                return `
                  <div class="rounded-2xl bg-zinc-900/80 border border-border px-3 py-2 space-y-1.5">
                    <div class="flex items-center justify-between gap-1">
                      <span class="inline-flex items-center gap-1.5 min-w-0">
                        <span class="w-2 h-2 rounded-full shrink-0" style="background:${pal.badge}"></span>
                        <span class="text-xs font-semibold text-white truncate">${sportEsc(it.label)}</span>
                      </span>
                      <span class="text-[10px] font-bold ${pal.textCls} shrink-0">${it.status === 'ready' ? 'Erholt' : `${it.recoveryPct} %`}</span>
                    </div>
                    <div class="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <div class="h-full rounded-full transition-all" style="width:${it.recoveryPct}%;background:${pal.badge}"></div>
                    </div>
                    <div class="text-[10px] text-zinc-500">${it.timeText}${it.lastSets > 0 ? ` · ${it.lastSets} S.` : ''}</div>
                  </div>
                `;
              }).join('')}
          </div>
        </div>
      ` : (ranked.length > 0 ? `
        <div class="space-y-2">
          <div class="flex items-center justify-between text-[10px] text-zinc-400 px-0.5 flex-wrap gap-1.5">
            <span>Intensität nach Satzanzahl</span>
            <div class="flex items-center gap-2.5">
              <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full" style="background:${MUSCLE_HEAT_PALETTE.top.badge}"></span>Fokus</span>
              <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full" style="background:${MUSCLE_HEAT_PALETTE.mid.badge}"></span>Mittel</span>
              <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full" style="background:${MUSCLE_HEAT_PALETTE.low.badge}"></span>Wenig</span>
            </div>
          </div>
          <button type="button" onclick="setSportAnatomyTarget('recovery')"
            class="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-2xl bg-zinc-900/65 hover:bg-zinc-900 border border-border px-3 py-2.5 sm:py-2 text-left transition">
            <span class="text-[11px] text-zinc-300 truncate">
              <span class="text-cyan-400 font-semibold">Erholung:</span>
              ${readyLabels ? `Frisch für heute: ${sportEsc(readyLabels)}` : `${recovery.readyGroups.length}/7 Gruppen bereit`}
            </span>
            <span class="text-[11px] text-cyan-400 font-semibold shrink-0">Status ›</span>
          </button>
        </div>
      ` : '<p class="text-[11px] text-zinc-500 text-center">Keine Kraftsätze in diesem Zeitraum.</p>')}
    </section>
  `;
}

function renderMuscleGroupBreakdown(periodWorkouts) {
  const counts = {};
  let total = 0;
  periodWorkouts.forEach(w => {
    (w.exercises || []).forEach(ex => {
      const g = normalizeMuscleGroup(ex.category);
      const n = (ex.sets || []).length;
      if (n > 0) {
        counts[g] = (counts[g] || 0) + n;
        total += n;
      }
    });
  });
  const entries = Object.entries(counts)
    .filter(([k]) => k !== 'Other' || Object.keys(counts).length === 1)
    .sort((a, b) => b[1] - a[1]);
  if (!entries.length) return '';

  const maxVal = Math.max(1, entries[0][1]);
  return `
    <div class="pt-2 border-t border-zinc-900 space-y-1.5">
      <div class="flex items-center justify-between text-[11px] text-zinc-400">
        <span>${typeof t === 'function' ? t('sp.setsByMuscle') : 'Sätze nach Muskelgruppe'}</span>
        <span class="text-zinc-500">${typeof t === 'function' ? t('sp.nSets', { n: total }) : `${total} Sätze`}</span>
      </div>
      <div class="space-y-1">
        ${entries.slice(0, 7).map(([id, cnt]) => {
          const info = muscleGroupInfo(id);
          const pct = Math.max(4, Math.round((cnt / maxVal) * 100));
          return `
            <div class="flex items-center gap-2 text-[11px]">
              <span class="w-20 text-zinc-300 truncate">${info.label}</span>
              <div class="flex-1 h-2 rounded-full bg-zinc-900 overflow-hidden">
                <div class="h-full rounded-full" style="width:${pct}%; background:${info.color}"></div>
              </div>
              <span class="w-8 text-right text-zinc-400 tabular-nums">${cnt}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderWorkoutCard(w) {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const displayName = sportEsc(w.title || getActivityName(w.activityId));
  const icon = typeof uiIcon === 'function'
    ? (w.type === 'strength' ? uiIcon('dumbbell', 'w-3.5 h-3.5 text-zinc-400 shrink-0') : uiIcon('activity', 'w-3.5 h-3.5 text-zinc-400 shrink-0'))
    : '';
  let summary = '';
  let details = '';

  if (w.type === 'strength') {
    const exCount = (w.exercises || []).length;
    const setCount = workoutSetCount(w);
    const vol = Math.round(workoutVolume(w));
    summary = `${_t('sp.sumStrength', { ex: exCount, sets: setCount })}${vol > 0 ? _t('sp.volSuffix', { v: vol }) : ''}${w.duration ? ' · ' + fmtDuration(w.duration) : ''}`;
    details = (w.exercises || []).map(ex => {
      const catInfo = ex.category && ex.category !== 'Other' ? muscleGroupInfo(normalizeMuscleGroup(ex.category)) : null;
      const safeEx = String(ex.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      return `
        <div class="flex items-baseline gap-2 text-[11px] py-0.5">
          <button type="button" onclick="openExerciseDetail('${safeEx}')"
            class="text-zinc-200 hover:text-cyan-300 font-medium shrink-0 flex items-center gap-1 text-left transition">
            ${catInfo ? `<span class="w-1.5 h-1.5 rounded-full inline-block" style="background:${catInfo.color}"></span>` : ''}
            <span>${sportEsc(ex.name)}</span>
          </button>
          <span class="text-zinc-400 truncate">${(ex.sets || []).map(fmtSetCompact).join(' · ')}</span>
        </div>`;
    }).join('');
  } else if (w.type === 'cardio') {
    const pace = (w.distance > 0 && w.duration > 0) ? w.duration / w.distance : 0;
    const speed = (w.distance > 0 && w.duration > 0) ? w.distance / (w.duration / 60) : 0;
    summary = `${fmtNum(Number(w.distance) || 0, 2)} km · ${fmtDuration(w.duration)}${pace ? ' · ' + fmtPace(pace) : ''}`;
    details = `
      <div class="text-[11px] text-zinc-400">
        ${speed ? `Ø ${fmtNum(speed, 1)} km/h` : ''}${w.hr ? ` · Puls Ø ${w.hr}` : ''}${w.elev ? ` · ${w.elev} Hm` : ''}
      </div>`;
  } else {
    summary = w.duration ? fmtDuration(w.duration) : _t('sp.session');
  }
  if (w.notes) details += `<div class="text-[11px] text-zinc-500 italic pt-1">${sportEsc(w.notes)}</div>`;

  return `
    <div class="bg-zinc-900/80 border border-border rounded-2xl p-4 sm:p-3">
      <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-2">
        <div class="min-w-0 flex-1 cursor-pointer" role="button" tabindex="0" title="${sportEsc(_t('sp.openWorkoutTitle'))}"
          onclick="openWorkoutModal('${w.id}')"
          onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openWorkoutModal('${w.id}')}">
          <div class="text-sm sm:text-xs font-semibold text-white flex items-center gap-1.5 min-w-0">${icon}<span class="truncate">${displayName}</span>
            <span class="text-zinc-500 font-normal text-xs sm:text-[11px] tabular-nums shrink-0">${formatDisplayDate(w.date)}</span></div>
          <div class="text-xs sm:text-[11px] text-zinc-400 mt-1 tabular-nums">${summary}</div>
        </div>
        <div class="flex items-center justify-end gap-2.5 sm:gap-1.5 shrink-0">
          ${w.type === 'strength' ? `<button onclick="showWorkoutInAnatomy('${w.id}')" title="${sportEsc(_t('sp.showMuscleFocus'))}" aria-label="${sportEsc(_t('sp.muscleFocus'))}" class="${SPORT_ICON_BTN}">${typeof uiIcon === 'function' ? uiIcon('user', 'w-4 h-4 sm:w-3.5 sm:h-3.5') : '•'}</button>` : ''}
          <button onclick="startWorkoutFromTemplate('${w.id}')" title="${sportEsc(_t('sp.useAsTemplateTitle'))}" aria-label="${sportEsc(_t('sp.useAsTemplate'))}"
            class="w-11 h-11 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center rounded-full sm:rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-400 transition">${ICON_COPY}</button>
          <button onclick="openWorkoutModal('${w.id}')" title="${sportEsc(_t('sp.edit'))}" aria-label="${sportEsc(_t('sp.edit'))}" class="${SPORT_ICON_BTN}">${ICON_EDIT}</button>
          <button onclick="deleteWorkout('${w.id}')" title="${sportEsc(_t('sp.delete'))}" aria-label="${sportEsc(_t('sp.delete'))}" class="${SPORT_DEL_BTN}">${ICON_TRASH}</button>
        </div>
      </div>
      ${w.type === 'strength' || w.summary ? `<details class="mt-2 pt-2 border-t border-border group">
          <summary class="text-[11px] font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer select-none list-none flex items-center justify-between">
            <span>${_t('sp.summaryInsights')}</span>
            <span class="text-zinc-500 group-open:rotate-180 transition-transform">▾</span>
          </summary>
          <div class="mt-1.5">${renderWorkoutSummaryCard(w)}</div>
        </details>` : ''}
      ${details ? `
        <details class="mt-2 pt-2 border-t border-border group">
          <summary class="text-[11px] font-medium text-zinc-400 hover:text-zinc-200 cursor-pointer select-none list-none flex items-center justify-between">
            <span>${_t('sp.detailsSets')}</span>
            <span class="text-zinc-500 group-open:rotate-180 transition-transform">▾</span>
          </summary>
          <div class="mt-1.5 space-y-0.5">${details}</div>
        </details>
      ` : ''}
    </div>`;
}

// ---------- FORTSCHRITT ----------
let sportChartPointsMeta = [];

const SPORT_CHART_LINES = [
  { key: 'maxKg',  label: 'Max kg',  color: '#0ea5e9' },
  { key: 'volume', label: 'Volumen', color: '#06b6d4' },
  { key: 'rm',     label: '1RM',     color: '#22d3ee' }
];

function getSportChartMetrics() {
  if (!Array.isArray(state.sportChartMetrics) || state.sportChartMetrics.length === 0) {
    state.sportChartMetrics = ['maxKg', 'volume'];
    state.sportChartMetricsVersion = 2;
  } else if (state.sportChartMetricsVersion !== 2 && state.sportChartMetrics.length === 1 && state.sportChartMetrics[0] === 'maxKg') {
    state.sportChartMetrics = ['maxKg', 'volume'];
    state.sportChartMetricsVersion = 2;
  }
  return state.sportChartMetrics;
}

function toggleSportChartMetric(key) {
  const cur = new Set(getSportChartMetrics());
  if (cur.has(key)) {
    if (cur.size === 1) return; // Mindestens 1 Linie bleibt sichtbar
    cur.delete(key);
  } else {
    cur.add(key);
  }
  state.sportChartMetrics = [...cur];
  state.sportChartMetricsVersion = 2;
  saveState();
  render();
}

function showSportChartPoint(idx) {
  const meta = sportChartPointsMeta[idx];
  if (!meta) return;
  const box = document.getElementById('sport-chart-tooltip');
  if (box) box.innerHTML = meta.html;
  const cursor = document.getElementById('sport-chart-cursor');
  if (cursor) {
    cursor.setAttribute('x1', meta.x.toFixed(1));
    cursor.setAttribute('x2', meta.x.toFixed(1));
    cursor.setAttribute('opacity', '1');
  }
  (meta.dots || []).forEach((d, sIdx) => {
    const dot = document.getElementById(`sport-chart-dot-${sIdx}`);
    if (dot) {
      dot.setAttribute('cx', meta.x.toFixed(1));
      dot.setAttribute('cy', d.y.toFixed(1));
      dot.setAttribute('opacity', '1');
    }
  });
}

let sportChartGeom = { W: 320, pl: 34, pr: 8 };

function scrubSportChart(ev, svg) {
  if (!sportChartPointsMeta.length || !svg) return;
  const touch = ev.touches && ev.touches[0];
  const clientX = touch ? touch.clientX : ev.clientX;
  if (typeof clientX !== 'number') return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return;
  const svgX = ((clientX - rect.left) / rect.width) * sportChartGeom.W;
  const plotW = sportChartGeom.W - sportChartGeom.pl - sportChartGeom.pr;
  const ratio = Math.max(0, Math.min(1, (svgX - sportChartGeom.pl) / Math.max(1, plotW)));
  const idx = Math.round(ratio * (sportChartPointsMeta.length - 1));
  showSportChartPoint(idx);
}

function sportLineChart(series, labels, tooltips, independentScales = false) {
  const hasRightAxis = independentScales && series.length > 1;
  const W = 320, H = 140, pl = 34, pr = hasRightAxis ? 34 : 8, pt = 10, pb = 18;
  sportChartGeom = { W, pl, pr };
  const allYs = series.flatMap(s => s.points.map(p => p.y));
  if (allYs.length === 0) return '';

  const makeScale = (ys) => {
    let min = Math.min(...ys), max = Math.max(...ys);
    if (min === max) { min = Math.max(0, min - 1); max += 1; }
    const pad = (max - min) * 0.1;
    const lo = Math.max(0, min - pad);
    const hi = max + pad;
    return {
      min, max, lo, hi,
      Y: v => pt + (1 - (v - lo) / Math.max(0.001, hi - lo)) * (H - pt - pb)
    };
  };

  const sharedScale = makeScale(allYs);
  const scales = series.map(s => independentScales ? makeScale(s.points.map(p => p.y)) : sharedScale);

  const n = Math.max(1, labels.length - 1);
  const X = i => pl + (labels.length === 1 ? (W - pl - pr) / 2 : (i / n) * (W - pl - pr));
  const showDots = labels.length <= 45;

  sportChartPointsMeta = labels.map((lbl, i) => ({
    x: X(i),
    html: tooltips[i] || '',
    dots: series.map((s, sIdx) => ({ y: scales[sIdx].Y(s.points[i]?.y ?? scales[sIdx].lo), color: s.color }))
  }));

  const lastIdx = labels.length - 1;
  const lastMeta = sportChartPointsMeta[lastIdx];

  const leftScale = scales[0];
  const fmtAxis = v => v >= 1000 ? `${fmtNum(v / 1000, 1)}k` : String(Math.round(v));

  let svg = `<svg viewBox="0 0 ${W} ${H}" class="w-full h-36 select-none overflow-visible" style="touch-action:pan-y" onpointerdown="scrubSportChart(event, this)" onpointermove="if(event.buttons===1||event.pointerType==='mouse') scrubSportChart(event, this)" ontouchstart="scrubSportChart(event, this)" ontouchmove="scrubSportChart(event, this)">`;
  [leftScale.min, (leftScale.min + leftScale.max) / 2, leftScale.max].forEach(v => {
    const y = leftScale.Y(v);
    svg += `<line x1="${pl}" x2="${W - pr}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#1c2530" stroke-width="1"/>`;
    svg += `<text x="${pl - 4}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="${independentScales ? series[0].color : '#64748b'}">${fmtAxis(v)}</text>`;
  });

  if (hasRightAxis) {
    const volIdx = series.findIndex(s => s.key === 'volume');
    const rIdx = volIdx >= 0 ? volIdx : 1;
    const rScale = scales[rIdx];
    [rScale.min, rScale.max].forEach(v => {
      const y = rScale.Y(v);
      svg += `<text x="${W - pr + 4}" y="${(y + 3).toFixed(1)}" text-anchor="start" font-size="9" fill="${series[rIdx].color}">${fmtAxis(v)}</text>`;
    });
  }

  svg += `<line id="sport-chart-cursor" x1="${lastMeta.x.toFixed(1)}" x2="${lastMeta.x.toFixed(1)}" y1="${pt}" y2="${H - pb}" stroke="#475569" stroke-dasharray="3 3" stroke-width="1" opacity="0.8"/>`;

  series.forEach((s, sIdx) => {
    const sc = scales[sIdx];
    const pts = s.points.map(p => `${X(p.x).toFixed(1)},${sc.Y(p.y).toFixed(1)}`).join(' ');
    svg += `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (showDots) {
      s.points.forEach(p => { svg += `<circle cx="${X(p.x).toFixed(1)}" cy="${sc.Y(p.y).toFixed(1)}" r="2.2" fill="${s.color}"/>`; });
    }
  });

  series.forEach((s, sIdx) => {
    const ly = lastMeta.dots[sIdx]?.y ?? pt;
    svg += `<circle id="sport-chart-dot-${sIdx}" cx="${lastMeta.x.toFixed(1)}" cy="${ly.toFixed(1)}" r="4" fill="${s.color}" stroke="#0b1118" stroke-width="1.5" opacity="1"/>`;
  });

  svg += `<text x="${pl}" y="${H - 4}" font-size="9" fill="#64748b">${sportEsc(labels[0])}</text>`;
  if (labels.length > 1) svg += `<text x="${W - pr}" y="${H - 4}" text-anchor="end" font-size="9" fill="#64748b">${sportEsc(labels[labels.length - 1])}</text>`;
  svg += '</svg>';

  return `
    <div id="sport-chart-tooltip" class="bg-zinc-950/80 border border-border rounded-xl px-2.5 py-1.5 text-[11px] text-zinc-300 flex flex-wrap items-center gap-x-2 gap-y-0.5">
      ${lastMeta.html}
    </div>
    ${svg}
  `;
}

const SPORT_PROGRESS_RANGES = [
  ['30', '30T'],
  ['90', '90T'],
  ['180', '6M'],
  ['365', '1J'],
  ['1825', '5J'],
  ['ALL', 'Alle']
];

function getSportProgressRangeCutoff(rangeVal) {
  const days = Number(rangeVal);
  if (!Number.isFinite(days) || days <= 0) return '';
  return getPastDateStr(days - 1);
}

function getActiveSportProgressRange() {
  if (state && typeof state.sportProgressRange === 'string' && SPORT_PROGRESS_RANGES.some(([v]) => v === state.sportProgressRange)) {
    sportProgressRange = state.sportProgressRange;
  }
  return sportProgressRange || 'ALL';
}

function setSportProgressRange(val) {
  sportProgressRange = val;
  if (state && typeof state === 'object') {
    state.sportProgressRange = val;
    saveState();
  }
  render();
}

function renderSportProgressRangeBar(activeRange) {
  return `
    <div class="flex sm:grid sm:grid-cols-6 gap-1 overflow-x-auto no-scrollbar bg-zinc-950/70 border border-border rounded-2xl p-1">
      ${SPORT_PROGRESS_RANGES.map(([val, lbl]) => `
        <button type="button" onclick="setSportProgressRange('${val}')"
          class="shrink-0 min-w-[52px] sm:min-w-0 min-h-[40px] sm:min-h-0 px-2.5 sm:px-1 py-2 sm:py-1.5 rounded-xl text-xs sm:text-[11px] font-semibold whitespace-nowrap transition ${
            activeRange === val
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/45'
              : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
          }">${lbl}</button>
      `).join('')}
    </div>
  `;
}

function getFilteredProgressExerciseNames() {
  const metaMap = getExerciseMetaMap();
  const allTrained = [...metaMap.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'de'));
  const filteredList = sportProgressGroup === 'ALL'
    ? allTrained
    : allTrained.filter(x => x.category === sportProgressGroup);
  return { metaMap, list: filteredList.length ? filteredList : allTrained };
}

function stepSportProgressExercise(delta) {
  const { list } = getFilteredProgressExerciseNames();
  if (!list.length) return;
  const names = list.map(x => x.name);
  let idx = names.indexOf(sportProgressEx);
  if (idx < 0) idx = 0;
  const nextIdx = (idx + delta + names.length) % names.length;
  sportProgressEx = names[nextIdx];
  render();
}

function selectSportProgressExercise(name) {
  sportProgressEx = name;
  closeModal();
  render();
}

function filterProgressExercisePicker(query) {
  const q = String(query || '').trim().toLowerCase();
  const box = document.getElementById('sport-prog-ex-list');
  if (!box) return;
  const { list } = getFilteredProgressExerciseNames();
  const hits = q ? list.filter(x => x.name.toLowerCase().includes(q)) : list;
  if (!hits.length) {
    box.innerHTML = `<p class="text-xs text-zinc-500 text-center py-4">${typeof t === 'function' ? t('sp.progNoMatch') : 'Keine passende Übung gefunden.'}</p>`;
    return;
  }
  box.innerHTML = hits.map(item => {
    const info = muscleGroupInfo(item.category);
    const isSel = item.name === sportProgressEx;
    const safe = item.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    return `
      <button type="button" onclick="selectSportProgressExercise('${safe}')"
        class="w-full text-left px-3 py-2.5 rounded-2xl border flex items-center justify-between gap-2 transition ${
          isSel
            ? 'bg-cyan-500/15 border-cyan-500/45 text-white'
            : 'bg-zinc-900/90 hover:bg-zinc-800 border-border text-zinc-200'
        }">
        <span class="flex items-center gap-2 min-w-0">
          <span class="w-2 h-2 rounded-full shrink-0" style="background:${info.color}"></span>
          <span class="text-xs font-semibold truncate">${sportEsc(item.name)}</span>
        </span>
        <span class="text-[11px] ${isSel ? 'text-cyan-300 font-semibold' : 'text-zinc-400'} shrink-0">${typeof t === 'function' ? t('sp.nSets', { n: item.count }) : `${item.count} Sätze`}</span>
      </button>
    `;
  }).join('');
}

function openProgressExercisePickerModal() {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-sm font-semibold text-white">${_t('sp.progPickTitle')}</h3>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1 text-xs">✕</button>
      </div>
      <input id="sport-prog-ex-search" type="search" autocomplete="off" autocorrect="off" spellcheck="false" data-lpignore="true" enterkeyhint="search"
        oninput="filterProgressExercisePicker(this.value)" placeholder="${sportEsc(_t('sp.progFilterPh'))}"
        class="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-border text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500" />
      <div id="sport-prog-ex-list" class="space-y-1.5 max-h-[54vh] overflow-y-auto pr-0.5"></div>
    </div>
  `);
  filterProgressExercisePicker('');
}

function setSportProgressGroup(grp) {
  sportProgressGroup = grp;
  sportProgressEx = null;
  render();
}

let sportPacePointsMeta = [];
let sportPaceChartGeom = { W: 320, pl: 38, pr: 8 };

function setSportProgressMode(mode) {
  sportProgressMode = mode === 'running' ? 'running' : 'strength';
  render();
}

function setSportRunChartMode(mode) {
  sportRunChartMode = ['pace', 'monthly', 'weekly'].includes(mode) ? mode : 'pace';
  render();
}

function fmtRunTime(totalMin) {
  const mVal = Number(totalMin);
  if (!(mVal > 0) || !isFinite(mVal)) return '—';
  const totalSec = Math.round(mVal * 60);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function fmtPaceShort(minPerKm) {
  if (!(minPerKm > 0) || !isFinite(minPerKm)) return '—';
  let m = Math.floor(minPerKm);
  let s = Math.round((minPerKm - m) * 60);
  if (s === 60) { m++; s = 0; }
  return `${m}:${String(s).padStart(2, '0')}`;
}

function isRunningWorkout(w) {
  if (!w || w.type !== 'cardio' || !(Number(w.distance) > 0)) return false;
  const label = `${w.title || ''} ${typeof getActivityName === 'function' ? getActivityName(w.activityId) : ''}`.toLowerCase();
  if (/(rad|bike|cycl|schwimm|swim|wander|hike|ruder|row|inline|ski)/.test(label)) return false;
  return true;
}

function getRunningProgressWorkouts() {
  const allCardio = getWorkouts()
    .filter(w => w && w.type === 'cardio' && Number(w.distance) > 0)
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id || '').localeCompare(String(b.id || '')));
  const runsOnly = allCardio.filter(isRunningWorkout);
  return {
    runs: runsOnly.length > 0 ? runsOnly : allCardio,
    isRunningOnly: runsOnly.length > 0
  };
}

function getIsoWeekStartStr(dateObj) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const day = (d.getDay() + 6) % 7; // Mo = 0 .. So = 6
  d.setDate(d.getDate() - day);
  return formatDateStr(d);
}

function computeRunningProgressStats(allRuns, cutoffDate, activeRange) {
  const list = Array.isArray(allRuns) ? allRuns : [];
  const filtered = cutoffDate ? list.filter(w => String(w.date || '') >= cutoffDate) : list;

  // All-Time PRs
  const allTimed = list.filter(w => Number(w.duration) > 0 && Number(w.distance) > 0);
  const pacePool = allTimed.filter(w => Number(w.distance) >= 1);
  const paceCandidates = pacePool.length ? pacePool : allTimed;

  let bestPaceRun = null;
  paceCandidates.forEach(w => {
    const pace = Number(w.duration) / Number(w.distance);
    if (!bestPaceRun || pace < bestPaceRun.pace) {
      bestPaceRun = { id: w.id, date: w.date, title: w.title || 'Joggen', distance: Number(w.distance), duration: Number(w.duration), pace };
    }
  });

  let longestRun = null;
  list.forEach(w => {
    const dist = Number(w.distance) || 0;
    if (!longestRun || dist > longestRun.distance) {
      const dur = Number(w.duration) || 0;
      longestRun = { id: w.id, date: w.date, title: w.title || 'Joggen', distance: dist, duration: dur, pace: dur > 0 && dist > 0 ? dur / dist : 0 };
    }
  });

  const bestForDist = (targetKm, minRatio = 0.97) => {
    let best = null;
    allTimed.forEach(w => {
      const dist = Number(w.distance);
      if (dist < targetKm * minRatio) return;
      const pace = Number(w.duration) / dist;
      const estTimeMin = pace * targetKm;
      if (!best || pace < best.pace) {
        best = { id: w.id, date: w.date, title: w.title || 'Joggen', distance: dist, duration: Number(w.duration), pace, estTimeMin };
      }
    });
    return best;
  };

  const best3k = bestForDist(3);
  const best5k = bestForDist(5);
  const best10k = bestForDist(10);
  const bestHm = bestForDist(21.0975);

  // Filtered-range KPIs
  const totalKm = filtered.reduce((a, w) => a + (Number(w.distance) || 0), 0);
  const totalDur = filtered.reduce((a, w) => a + (Number(w.duration) || 0), 0);
  const totalElev = filtered.reduce((a, w) => a + (Number(w.elev) || 0), 0);
  const avgKm = filtered.length > 0 ? totalKm / filtered.length : 0;

  const timedInRange = filtered
    .filter(w => Number(w.duration) > 0 && Number(w.distance) > 0)
    .map(w => ({
      id: w.id,
      date: w.date,
      title: w.title || 'Joggen',
      distance: Number(w.distance),
      duration: Number(w.duration),
      pace: Number(w.duration) / Number(w.distance),
      hr: Number(w.hr) || 0,
      elev: Number(w.elev) || 0
    }));

  const timedKm = timedInRange.reduce((a, r) => a + r.distance, 0);
  const timedDur = timedInRange.reduce((a, r) => a + r.duration, 0);
  const weightedAvgPace = timedKm > 0 && timedDur > 0 ? timedDur / timedKm : 0;

  let longestInRange = null;
  filtered.forEach(w => {
    const dist = Number(w.distance) || 0;
    if (!longestInRange || dist > longestInRange.distance) {
      longestInRange = { id: w.id, date: w.date, distance: dist, duration: Number(w.duration) || 0 };
    }
  });

  // Pace trend (recent runs vs earlier runs in range)
  let paceTrend = null;
  if (timedInRange.length >= 2) {
    let recentPace = 0, prevPace = 0;
    if (timedInRange.length >= 6) {
      const rec = timedInRange.slice(-3);
      const prev = timedInRange.slice(-6, -3);
      recentPace = rec.reduce((a, r) => a + r.duration, 0) / Math.max(0.01, rec.reduce((a, r) => a + r.distance, 0));
      prevPace = prev.reduce((a, r) => a + r.duration, 0) / Math.max(0.01, prev.reduce((a, r) => a + r.distance, 0));
    } else if (timedInRange.length >= 4) {
      const rec = timedInRange.slice(-2);
      const prev = timedInRange.slice(-4, -2);
      recentPace = rec.reduce((a, r) => a + r.duration, 0) / Math.max(0.01, rec.reduce((a, r) => a + r.distance, 0));
      prevPace = prev.reduce((a, r) => a + r.duration, 0) / Math.max(0.01, prev.reduce((a, r) => a + r.distance, 0));
    } else {
      recentPace = timedInRange[timedInRange.length - 1].pace;
      prevPace = timedInRange[0].pace;
    }
    const diffSec = Math.round((recentPace - prevPace) * 60);
    paceTrend = { diffSec, faster: diffSec < -1, slower: diffSec > 1 };
  }

  // Monthly km buckets (6 months, or 12 months when wider range has older runs)
  const monthNames = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const sixMonthsCutoff = `${sixMonthsAgo.getFullYear()}-${String(sixMonthsAgo.getMonth() + 1).padStart(2, '0')}`;
  const hasOlderThan6M = list.some(w => String(w.date || '').slice(0, 7) < sixMonthsCutoff);
  const monthCount = (['365', '1825', 'ALL'].includes(activeRange) && hasOlderThan6M) ? 12 : 6;
  const monthly = [];
  for (let i = monthCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const hits = list.filter(w => String(w.date || '').slice(0, 7) === ym);
    const km = hits.reduce((a, w) => a + (Number(w.distance) || 0), 0);
    monthly.push({
      ym,
      label: monthNames[d.getMonth()],
      km,
      runs: hits.length,
      isCurrent: i === 0
    });
  }

  // Weekly km buckets (last 8 calendar weeks Mo–So)
  const curMondayStr = getIsoWeekStartStr(now);
  const [cy, cm, cd] = curMondayStr.split('-').map(Number);
  const weekly = [];
  for (let i = 7; i >= 0; i--) {
    const start = new Date(cy, cm - 1, cd - i * 7);
    const end = new Date(cy, cm - 1, cd - i * 7 + 6);
    const from = formatDateStr(start);
    const to = formatDateStr(end);
    const hits = list.filter(w => w.date >= from && w.date <= to);
    const km = hits.reduce((a, w) => a + (Number(w.distance) || 0), 0);
    weekly.push({
      from,
      to,
      label: from.slice(5).split('-').reverse().join('.'),
      km,
      runs: hits.length,
      isCurrent: i === 0
    });
  }

  return {
    allCount: list.length,
    allTotalKm: list.reduce((a, w) => a + (Number(w.distance) || 0), 0),
    rangeCount: filtered.length,
    totalKm,
    totalDur,
    totalElev,
    avgKm,
    weightedAvgPace,
    longestInRange,
    timedInRange,
    paceTrend,
    bestPaceRun,
    longestRun,
    best3k,
    best5k,
    best10k,
    bestHm,
    monthly,
    weekly
  };
}

function showSportPacePoint(idx) {
  const meta = sportPacePointsMeta[idx];
  if (!meta) return;
  const box = document.getElementById('sport-pace-tooltip');
  if (box) box.innerHTML = meta.html;
  const cursor = document.getElementById('sport-pace-cursor');
  if (cursor) {
    cursor.setAttribute('x1', meta.x.toFixed(1));
    cursor.setAttribute('x2', meta.x.toFixed(1));
    cursor.setAttribute('opacity', '1');
  }
  const dot = document.getElementById('sport-pace-dot-0');
  if (dot) {
    dot.setAttribute('cx', meta.x.toFixed(1));
    dot.setAttribute('cy', meta.y.toFixed(1));
    dot.setAttribute('opacity', '1');
  }
}

function scrubSportPaceChart(ev, svg) {
  if (!sportPacePointsMeta.length || !svg) return;
  const touch = ev.touches && ev.touches[0];
  const clientX = touch ? touch.clientX : ev.clientX;
  if (typeof clientX !== 'number') return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return;
  const svgX = ((clientX - rect.left) / rect.width) * sportPaceChartGeom.W;
  const plotW = sportPaceChartGeom.W - sportPaceChartGeom.pl - sportPaceChartGeom.pr;
  const ratio = Math.max(0, Math.min(1, (svgX - sportPaceChartGeom.pl) / Math.max(1, plotW)));
  const idx = Math.round(ratio * (sportPacePointsMeta.length - 1));
  showSportPacePoint(idx);
}

function sportPaceLineChart(timedRuns, labels, tooltips) {
  if (!timedRuns.length) return '';
  const W = 320, H = 140, pl = 38, pr = 8, pt = 12, pb = 18;
  sportPaceChartGeom = { W, pl, pr };

  const paces = timedRuns.map(r => r.pace);
  let minP = Math.min(...paces), maxP = Math.max(...paces);
  if (Math.abs(maxP - minP) < 0.15) {
    minP = Math.max(1, minP - 0.35);
    maxP = maxP + 0.35;
  }
  const pad = (maxP - minP) * 0.12;
  const lo = Math.max(0.5, minP - pad); // Schnellste Pace (oben!)
  const hi = maxP + pad;                // Langsamste Pace (unten!)
  // Invertierte Y-Achse: niedrigere Pace (schneller) liegt weiter oben
  const Y = v => pt + ((v - lo) / Math.max(0.001, hi - lo)) * (H - pt - pb);

  const n = Math.max(1, labels.length - 1);
  const X = i => pl + (labels.length === 1 ? (W - pl - pr) / 2 : (i / n) * (W - pl - pr));
  const showDots = labels.length <= 45;

  sportPacePointsMeta = timedRuns.map((r, i) => ({
    x: X(i),
    y: Y(r.pace),
    html: tooltips[i] || ''
  }));

  const lastIdx = sportPacePointsMeta.length - 1;
  const lastMeta = sportPacePointsMeta[lastIdx];

  let svg = `<svg viewBox="0 0 ${W} ${H}" class="w-full h-36 select-none overflow-visible" style="touch-action:pan-y" onpointerdown="scrubSportPaceChart(event, this)" onpointermove="if(event.buttons===1||event.pointerType==='mouse') scrubSportPaceChart(event, this)" ontouchstart="scrubSportPaceChart(event, this)" ontouchmove="scrubSportPaceChart(event, this)">`;
  [minP, (minP + maxP) / 2, maxP].forEach(v => {
    const y = Y(v);
    svg += `<line x1="${pl}" x2="${W - pr}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#1c2530" stroke-width="1"/>`;
    svg += `<text x="${pl - 4}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#64748b">${fmtPaceShort(v)}</text>`;
  });

  svg += `<line id="sport-pace-cursor" x1="${lastMeta.x.toFixed(1)}" x2="${lastMeta.x.toFixed(1)}" y1="${pt}" y2="${H - pb}" stroke="#475569" stroke-dasharray="3 3" stroke-width="1" opacity="0.8"/>`;

  const pts = timedRuns.map((r, i) => `${X(i).toFixed(1)},${Y(r.pace).toFixed(1)}`).join(' ');
  svg += `<polyline points="${pts}" fill="none" stroke="#22d3ee" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  if (showDots) {
    timedRuns.forEach((r, i) => {
      svg += `<circle cx="${X(i).toFixed(1)}" cy="${Y(r.pace).toFixed(1)}" r="2.3" fill="#22d3ee"/>`;
    });
  }
  svg += `<circle id="sport-pace-dot-0" cx="${lastMeta.x.toFixed(1)}" cy="${lastMeta.y.toFixed(1)}" r="4" fill="#22d3ee" stroke="#0b1118" stroke-width="1.5" opacity="1"/>`;

  svg += `<text x="${pl}" y="${H - 4}" font-size="9" fill="#64748b">${sportEsc(labels[0])}</text>`;
  if (labels.length > 1) svg += `<text x="${W - pr}" y="${H - 4}" text-anchor="end" font-size="9" fill="#64748b">${sportEsc(labels[labels.length - 1])}</text>`;
  svg += '</svg>';

  return `
    <div id="sport-pace-tooltip" class="bg-zinc-950/80 border border-border rounded-xl px-2.5 py-1.5 text-[11px] text-zinc-300 flex flex-wrap items-center gap-x-2 gap-y-0.5">
      ${lastMeta.html}
    </div>
    ${svg}
  `;
}

function renderRunningProgressView(runData, activeRange, cutoff) {
  const s = computeRunningProgressStats(runData.runs, cutoff, activeRange);
  const fmtShortDate = d => d ? d.slice(5).split('-').reverse().join('.') + '.' : '';
  const fmtFullDate = d => d ? d.split('-').reverse().join('.') : '';

  const prTile = (label, value, sub, runId, accentClass = 'text-white') => {
    const clickable = Boolean(runId);
    const safeId = clickable ? String(runId).replace(/'/g, "\\'") : '';
    const inner = `
      <div class="flex items-center justify-between gap-1">
        <span class="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold truncate">${label}</span>
        ${clickable ? '<span class="text-[10px] text-zinc-600">›</span>' : ''}
      </div>
      <div class="text-sm font-bold ${clickable ? accentClass : 'text-zinc-600'} tabular-nums mt-0.5">${value}</div>
      <div class="text-[10px] text-zinc-500 truncate mt-0.5">${sub}</div>
    `;
    return clickable
      ? `<button type="button" onclick="openWorkoutModal('${safeId}')" class="text-left rounded-2xl bg-zinc-900/80 hover:bg-zinc-800/80 border border-border px-3 py-2.5 transition">${inner}</button>`
      : `<div class="rounded-2xl bg-zinc-950/50 border border-border/70 px-3 py-2.5">${inner}</div>`;
  };

  // Optional extra PR chips (3 km / Halbmarathon) only when achieved
  const extraPrs = [];
  if (s.best3k) {
    extraPrs.push({
      label: '3 km',
      val: fmtRunTime(s.best3k.estTimeMin),
      id: s.best3k.id
    });
  }
  if (s.bestHm) {
    extraPrs.push({
      label: 'Halbmarathon',
      val: fmtRunTime(s.bestHm.estTimeMin),
      id: s.bestHm.id
    });
  }

  // Trend pill for Pace chart
  let paceTrendHtml = '';
  if (s.paceTrend) {
    const absSec = Math.abs(s.paceTrend.diffSec);
    const dm = Math.floor(absSec / 60);
    const ds = absSec % 60;
    const deltaStr = `${dm}:${String(ds).padStart(2, '0')} /km`;
    if (s.paceTrend.faster) {
      paceTrendHtml = `<span class="text-[11px] font-semibold text-cyan-400">↗ ${deltaStr} schneller</span>`;
    } else if (s.paceTrend.slower) {
      paceTrendHtml = `<span class="text-[11px] text-zinc-400">↘ ${deltaStr} langsamer</span>`;
    } else {
      paceTrendHtml = `<span class="text-[11px] text-zinc-400">Konstante Pace</span>`;
    }
  }

  // Active Chart Body
  let chartHtml = '';
  if (sportRunChartMode === 'pace') {
    if (s.timedInRange.length > 0) {
      const fmtDateLbl = d => s.timedInRange.length > 20 ? `${d.slice(5, 7)}.${d.slice(2, 4)}` : d.slice(5).split('-').reverse().join('.');
      const labels = s.timedInRange.map(r => fmtDateLbl(r.date));
      const tooltips = s.timedInRange.map(r => {
        const parts = [
          `<span class="font-semibold text-white">${fmtFullDate(r.date)}:</span>`,
          `<span class="text-cyan-300 font-semibold">${fmtPace(r.pace)}</span>`,
          `<span class="text-sky-300">${fmtNum(r.distance, 2)} km</span>`,
          `<span class="text-zinc-400">${fmtRunTime(r.duration)}</span>`
        ];
        if (r.hr > 0) parts.push(`<span class="text-rose-300">♥ ${r.hr}</span>`);
        if (r.elev > 0) parts.push(`<span class="text-zinc-500">↑ ${r.elev} hm</span>`);
        return parts.join(' ');
      });
      const _t = typeof t === 'function' ? t : (k, p) => k;
      chartHtml = `
        <div class="flex items-center justify-between gap-2 text-[11px]">
          <span class="text-zinc-400">${_t('sp.runFaster')} · ${s.timedInRange.length} ${s.timedInRange.length === 1 ? _t('sp.runOne') : _t('sp.runMany')}</span>
          ${paceTrendHtml}
        </div>
        ${sportPaceLineChart(s.timedInRange, labels, tooltips)}
      `;
    } else {
      chartHtml = `<p class="text-[11px] text-zinc-500 py-4 text-center">${typeof t === 'function' ? t('sp.runNoTimed') : 'Keine Läufe mit Zeitangabe in diesem Zeitraum.'}</p>`;
    }
  } else if (sportRunChartMode === 'monthly') {
    const _t = typeof t === 'function' ? t : (k, p) => k;
    const maxKm = Math.max(1, ...s.monthly.map(m => m.km));
    const sumKm = s.monthly.reduce((a, m) => a + m.km, 0);
    const sumRuns = s.monthly.reduce((a, m) => a + m.runs, 0);
    chartHtml = `
      <div class="flex items-center justify-between gap-2 text-[11px]">
        <span class="text-zinc-400">${_t('sp.runLastMonths', { n: s.monthly.length })}</span>
        <span class="text-zinc-300 font-medium">${fmtNum(sumKm, 1)} km · ${sumRuns} ${sumRuns === 1 ? _t('sp.runOne') : _t('sp.runMany')}</span>
      </div>
      <div class="flex items-end gap-1.5 h-28 pt-2">
        ${s.monthly.map(m => `
          <div class="flex-1 flex flex-col items-center justify-end h-full gap-1 min-w-0">
            <div class="text-[9px] ${m.isCurrent ? 'text-cyan-300 font-semibold' : 'text-zinc-400'} tabular-nums">${m.km > 0 ? fmtNum(m.km, m.km >= 100 ? 0 : 1) : ''}</div>
            <div class="w-full rounded-t-md ${m.isCurrent ? 'bg-cyan-400' : 'bg-cyan-400/60'}" style="height:${m.km > 0 ? Math.max(6, (m.km / maxKm) * 100) : 2}%"></div>
            <div class="text-[9px] ${m.isCurrent ? 'text-white font-semibold' : 'text-zinc-500'} truncate">${m.label}</div>
          </div>
        `).join('')}
      </div>
    `;
  } else {
    const _t = typeof t === 'function' ? t : (k, p) => k;
    const maxKm = Math.max(1, ...s.weekly.map(w => w.km));
    const sumKm = s.weekly.reduce((a, w) => a + w.km, 0);
    const sumRuns = s.weekly.reduce((a, w) => a + w.runs, 0);
    chartHtml = `
      <div class="flex items-center justify-between gap-2 text-[11px]">
        <span class="text-zinc-400">${_t('sp.runLastWeeks')}</span>
        <span class="text-zinc-300 font-medium">${fmtNum(sumKm, 1)} km · ${sumRuns} ${sumRuns === 1 ? _t('sp.runOne') : _t('sp.runMany')}</span>
      </div>
      <div class="flex items-end gap-1.5 h-28 pt-2">
        ${s.weekly.map(w => `
          <div class="flex-1 flex flex-col items-center justify-end h-full gap-1 min-w-0">
            <div class="text-[9px] ${w.isCurrent ? 'text-cyan-300 font-semibold' : 'text-zinc-400'} tabular-nums">${w.km > 0 ? fmtNum(w.km, 1) : ''}</div>
            <div class="w-full rounded-t-md ${w.isCurrent ? 'bg-cyan-400' : 'bg-cyan-400/60'}" style="height:${w.km > 0 ? Math.max(6, (w.km / maxKm) * 100) : 2}%"></div>
            <div class="text-[9px] ${w.isCurrent ? 'text-white font-semibold' : 'text-zinc-500'}">${w.label}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  const _tRun = typeof t === 'function' ? t : (k, p) => k;
  return `
    <div class="space-y-3">
      ${renderSportProgressRangeBar(activeRange)}

      <!-- Zeitraum-KPIs -->
      <div class="grid grid-cols-3 gap-2">
        <div class="rounded-2xl bg-zinc-900/75 border border-border px-2.5 py-2">
          <div class="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">${_tRun('sp.runDist')}</div>
          <div class="text-sm font-bold text-white tabular-nums mt-0.5">${fmtNum(s.totalKm, 1)} km</div>
          <div class="text-[10px] text-zinc-400">${s.rangeCount} ${s.rangeCount === 1 ? _tRun('sp.runOne') : _tRun('sp.runMany')}</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/75 border border-border px-2.5 py-2">
          <div class="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">${_tRun('sp.runAvgPace')}</div>
          <div class="text-sm font-bold text-cyan-300 tabular-nums mt-0.5">${s.weightedAvgPace > 0 ? fmtPace(s.weightedAvgPace) : '—'}</div>
          <div class="text-[10px] text-zinc-400">${s.avgKm > 0 ? `Ø ${fmtNum(s.avgKm, 1)} km` : '—'}</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/75 border border-border px-2.5 py-2">
          <div class="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">${_tRun('sp.runLongest')}</div>
          <div class="text-sm font-bold text-sky-300 tabular-nums mt-0.5">${s.longestInRange ? `${fmtNum(s.longestInRange.distance, 1)} km` : '—'}</div>
          <div class="text-[10px] text-zinc-400">${s.totalElev > 0 ? `↑ ${Math.round(s.totalElev)} hm` : (s.longestInRange ? fmtShortDate(s.longestInRange.date) : '—')}</div>
        </div>
      </div>

      <!-- Bestzeiten (All-Time) -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-semibold text-zinc-300">${_tRun('sp.runAllTimePbs')}</span>
          <span class="text-[10px] text-zinc-500">${_tRun('sp.runTotalKm', { km: fmtNum(s.allTotalKm, 1) })}</span>
        </div>
        <div class="grid grid-cols-2 gap-2">
          ${prTile(
            _tRun('sp.runBestPace'),
            s.bestPaceRun ? fmtPace(s.bestPaceRun.pace) : '—',
            s.bestPaceRun ? `${fmtNum(s.bestPaceRun.distance, 1)} km · ${fmtShortDate(s.bestPaceRun.date)}` : _tRun('sp.runLogWithTime'),
            s.bestPaceRun?.id,
            'text-cyan-300'
          )}
          ${prTile(
            _tRun('sp.runLongestRun'),
            s.longestRun ? `${fmtNum(s.longestRun.distance, 1)} km` : '—',
            s.longestRun ? `${s.longestRun.duration > 0 ? `${fmtDuration(s.longestRun.duration)} · ` : ''}${fmtShortDate(s.longestRun.date)}` : _tRun('sp.runNoRunYet'),
            s.longestRun?.id,
            'text-sky-300'
          )}
          ${prTile(
            _tRun('sp.run5kPb'),
            s.best5k ? fmtRunTime(s.best5k.estTimeMin) : '—',
            s.best5k ? `${fmtPace(s.best5k.pace)} · ${fmtShortDate(s.best5k.date)}` : _tRun('sp.runFrom5k'),
            s.best5k?.id,
            'text-cyan-300'
          )}
          ${prTile(
            '10 km Bestzeit',
            s.best10k ? fmtRunTime(s.best10k.estTimeMin) : '—',
            s.best10k ? `${fmtPace(s.best10k.pace)} · ${fmtShortDate(s.best10k.date)}` : 'Ab 10 km Lauf',
            s.best10k?.id,
            'text-cyan-300'
          )}
        </div>
        ${extraPrs.length > 0 ? `
          <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
            ${extraPrs.map(p => `
              <button type="button" onclick="openWorkoutModal('${String(p.id).replace(/'/g, "\\'")}')"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-border text-[11px] text-zinc-300 transition">
                <span class="text-zinc-500">${p.label}</span>
                <span class="font-semibold text-cyan-300 tabular-nums">${p.val}</span>
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <!-- Chart-Umschalter: Pace / Monate / Wochen -->
      <div class="space-y-2 pt-1 border-t border-border/70">
        <div class="grid grid-cols-3 gap-1 bg-zinc-950/70 border border-border rounded-2xl p-1">
          ${[
            ['pace', 'Pace-Verlauf'],
            ['monthly', 'Monats-km'],
            ['weekly', 'Wochen-km']
          ].map(([val, lbl]) => `
            <button type="button" onclick="setSportRunChartMode('${val}')"
              class="min-h-[40px] sm:min-h-0 py-2 sm:py-1.5 rounded-xl text-xs sm:text-[11px] font-semibold transition ${
                sportRunChartMode === val
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/45'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }">${lbl}</button>
          `).join('')}
        </div>
        ${chartHtml}
      </div>
    </div>
  `;
}

function renderSportProgress() {
  const metaMap = getExerciseMetaMap();
  const allTrained = [...metaMap.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'de'));
  const runData = getRunningProgressWorkouts();
  const hasCardio = runData.runs.length > 0;
  if (allTrained.length === 0 && !hasCardio) return '';

  const activeRange = getActiveSportProgressRange();
  const cutoff = getSportProgressRangeCutoff(activeRange);
  const effectiveMode = !allTrained.length ? 'running' : (!hasCardio ? 'strength' : sportProgressMode);

  let bodyHtml = '';
  if (effectiveMode === 'strength') {
    const usedGroups = new Set(allTrained.map(x => x.category));
    const filteredList = sportProgressGroup === 'ALL'
      ? allTrained
      : allTrained.filter(x => x.category === sportProgressGroup);
    const names = (filteredList.length ? filteredList : allTrained).map(x => x.name);
    if (!sportProgressEx || !names.includes(sportProgressEx)) sportProgressEx = names[0];

    const key = sportProgressEx.toLowerCase();
    const perDay = {};
    let prKg = 0, pr1rm = 0, prReps = 0, prSec = 0, prVol = 0;
    let allTimedCheck = false, allKgCheck = 0;

    getWorkouts().forEach(w => {
      (w.exercises || []).forEach(ex => {
        if (String(ex.name).trim().toLowerCase() !== key) return;
        (ex.sets || []).forEach(s => {
          if (Number(s.sec) > 0 && !(Number(s.reps) > 0)) allTimedCheck = true;
          allKgCheck = Math.max(allKgCheck, Number(s.kg) || 0);
        });
        if (cutoff && w.date < cutoff) return;
        const d = perDay[w.date] || (perDay[w.date] = { maxKg: 0, rm: 0, volume: 0, maxReps: 0, maxSec: 0, sets: [] });
        let dayVol = 0;
        (ex.sets || []).forEach(s => {
          const kg = Number(s.kg) || 0;
          const reps = Number(s.reps) || 0;
          const sec = Number(s.sec) || 0;
          prKg = Math.max(prKg, kg);
          pr1rm = Math.max(pr1rm, epley1RM(kg, reps));
          prReps = Math.max(prReps, reps);
          prSec = Math.max(prSec, sec);
          dayVol += kg * reps;
          d.maxKg = Math.max(d.maxKg, kg);
          d.rm = Math.max(d.rm, epley1RM(kg, reps));
          d.volume += kg * reps;
          d.maxReps = Math.max(d.maxReps, reps);
          d.maxSec = Math.max(d.maxSec, sec);
          d.sets.push(s);
        });
        prVol = Math.max(prVol, dayVol);
      });
    });

    const dates = Object.keys(perDay).sort();
    const isTimed = (prSec > 0 && prReps === 0) || (dates.length === 0 && allTimedCheck);
    const isBodyweightOnly = !isTimed && prKg === 0 && (dates.length > 0 || allKgCheck === 0);
    const activeChartLines = getSportChartMetrics();
    const bwKg = typeof getLatestWeightKg === 'function' ? Number(getLatestWeightKg()) || 0 : 0;
    const bwLabel = bwKg > 0 ? `BW (${fmtNum(bwKg, 1)} kg)` : 'BW';

    let series = [];
    let controlsLine = '';
    let useIndependent = false;

    const tooltips = dates.map(dt => {
      const p = perDay[dt];
      const dLbl = dt.split('-').reverse().join('.');
      const setsTxt = p.sets.map(fmtSetCompact).join(' · ');
      if (isTimed) {
        return `<span class="font-semibold text-white">${dLbl}:</span> <span class="text-sky-300 font-semibold">${p.maxSec} s</span> <span class="text-zinc-500">(${setsTxt})</span>`;
      }
      if (isBodyweightOnly) {
        return `<span class="font-semibold text-white">${dLbl}:</span> <span class="text-cyan-300 font-semibold">${bwLabel} · ${p.maxReps} Wdh.</span> <span class="text-zinc-500">(${setsTxt})</span>`;
      }
      if (p.maxKg === 0 && p.volume === 0) {
        return `<span class="font-semibold text-white">${dLbl}:</span> <span class="text-sky-300 font-semibold">${bwLabel}</span> <span class="text-cyan-300">${p.maxReps} Wdh.</span> <span class="text-zinc-500">(${setsTxt})</span>`;
      }
      const parts = [
        `<span class="font-semibold text-white">${dLbl}:</span>`,
        `<span class="text-sky-300 font-semibold">${fmtNum(p.maxKg, 1)} kg</span>`,
        `<span class="text-cyan-300">Vol. ${Math.round(p.volume)} kg</span>`
      ];
      if (activeChartLines.includes('rm')) {
        parts.push(`<span class="text-cyan-300">1RM ${fmtNum(p.rm, 1)} kg</span>`);
      }
      parts.push(`<span class="text-zinc-500">(${setsTxt})</span>`);
      return parts.join(' ');
    });

    if (isTimed) {
      series = [{ key: 'sec', color: '#14b8a6', points: dates.map((d, i) => ({ x: i, y: perDay[d].maxSec })) }];
      controlsLine = `
        <span class="flex items-center gap-1.5 text-sky-300"><span class="w-2 h-2 rounded-full bg-sky-400"></span>Max. Dauer (s)</span>
        <span class="ml-auto text-cyan-300 inline-flex items-center gap-1">${uiIcon('trophy', 'w-3.5 h-3.5')}<span>PR ${prSec} s</span></span>`;
    } else if (isBodyweightOnly) {
      series = [{ key: 'reps', color: '#22d3ee', points: dates.map((d, i) => ({ x: i, y: perDay[d].maxReps })) }];
      controlsLine = `
        <span class="flex items-center gap-1.5 text-cyan-300"><span class="w-2 h-2 rounded-full bg-cyan-400"></span>Max. Wdh. · ${bwLabel}</span>
        <span class="ml-auto text-cyan-300 inline-flex items-center gap-1">${uiIcon('trophy', 'w-3.5 h-3.5')}<span>PR ${prReps} Wdh.</span></span>`;
    } else {
      series = SPORT_CHART_LINES
        .filter(l => activeChartLines.includes(l.key))
        .map(l => ({
          key: l.key,
          color: l.color,
          points: dates.map((d, i) => ({ x: i, y: perDay[d][l.key] }))
        }));
      useIndependent = activeChartLines.includes('volume') && activeChartLines.length > 1;
      controlsLine = `
        <div class="flex flex-wrap items-center gap-1.5">
          ${SPORT_CHART_LINES.map(l => {
            const isOn = activeChartLines.includes(l.key);
            return `
              <button type="button" onclick="toggleSportChartMetric('${l.key}')"
                class="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1 rounded-full text-xs sm:text-[11px] font-medium border transition ${
                  isOn ? 'bg-zinc-900 text-white border-zinc-600' : 'bg-zinc-950/60 text-zinc-500 border-zinc-900 hover:text-zinc-300'
                }">
                <span class="w-2 h-2 rounded-full" style="background:${isOn ? l.color : '#475569'}"></span>
                <span>${l.label}</span>
              </button>`;
          }).join('')}
        </div>
        <span class="ml-auto text-[11px] text-cyan-300 shrink-0 inline-flex items-center gap-1">${uiIcon('trophy', 'w-3.5 h-3.5')}<span>${fmtNum(prKg, 1)} kg · Vol. ${Math.round(prVol)} kg</span></span>`;
    }

    const fmtDateLbl = d => dates.length > 20 ? `${d.slice(5, 7)}.${d.slice(2, 4)}` : d.slice(5).split('-').reverse().join('.');

    let runTeaserHtml = '';
    if (hasCardio) {
      const rs = computeRunningProgressStats(runData.runs, '', activeRange);
      runTeaserHtml = `
        <button type="button" onclick="setSportProgressMode('running')"
          class="w-full mt-1 min-h-[44px] px-3 py-2.5 sm:py-2 rounded-2xl bg-zinc-900/75 hover:bg-zinc-800/80 border border-border flex items-center justify-between gap-2 text-left transition">
          <span class="text-[11px] text-zinc-300 truncate">
            <span class="font-semibold text-cyan-300">Laufen</span> · ${fmtNum(rs.allTotalKm, 1)} km gesamt${rs.bestPaceRun ? ` · Best-Pace ${fmtPace(rs.bestPaceRun.pace)}` : ''}${rs.longestRun ? ` · Max ${fmtNum(rs.longestRun.distance, 1)} km` : ''}
          </span>
          <span class="text-[11px] font-medium text-cyan-400 shrink-0">Bestzeiten ›</span>
        </button>
      `;
    }

    bodyHtml = `
      <div class="space-y-2.5">
        ${usedGroups.size > 1 ? `
          <div class="flex gap-1.5 sm:gap-1 overflow-x-auto no-scrollbar whitespace-nowrap -mx-1 px-1 sm:mx-0 sm:px-0 pb-0.5">
            <button onclick="setSportProgressGroup('ALL')"
              class="shrink-0 min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1 rounded-full text-xs sm:text-[11px] font-medium border transition ${
                sportProgressGroup === 'ALL' ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-zinc-900 text-zinc-400 border-border'
              }">Alle</button>
            ${MUSCLE_GROUPS.filter(g => usedGroups.has(g.id)).map(g => `
              <button onclick="setSportProgressGroup('${g.id}')"
                class="shrink-0 min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-2 sm:py-1 rounded-full text-xs sm:text-[11px] font-medium border transition ${
                  sportProgressGroup === g.id ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-zinc-900 text-zinc-400 border-border'
                }">${g.label}</button>
            `).join('')}
          </div>
        ` : ''}

        <div class="flex items-center justify-between gap-1 bg-zinc-900/80 border border-border rounded-2xl px-1.5 py-1">
          <button type="button" onclick="stepSportProgressExercise(-1)" ${names.length <= 1 ? 'disabled' : ''} title="${sportEsc(typeof t === 'function' ? t('sp.progPrevEx') : 'Vorherige Übung')}" aria-label="${sportEsc(typeof t === 'function' ? t('sp.progPrevEx') : 'Vorherige Übung')}"
            class="w-10 h-10 sm:w-7 sm:h-7 rounded-xl flex items-center justify-center text-base sm:text-sm font-semibold transition ${names.length > 1 ? 'text-zinc-300 hover:bg-zinc-800 hover:text-white' : 'text-zinc-700 cursor-not-allowed'}">‹</button>
          <button type="button" onclick="openProgressExercisePickerModal()"
            class="flex-1 min-w-0 min-h-[40px] sm:min-h-0 px-2 py-1.5 sm:py-1 rounded-xl hover:bg-zinc-800/70 flex items-center justify-center gap-1.5 transition">
            <span class="w-2 h-2 rounded-full shrink-0" style="background:${muscleGroupInfo(metaMap.get(sportProgressEx)?.category || 'Other').color}"></span>
            <span class="text-xs font-semibold text-zinc-100 truncate">${sportEsc(sportProgressEx)}</span>
            <span class="text-[11px] text-zinc-400 shrink-0">(${metaMap.get(sportProgressEx)?.count || 0})</span>
            <span class="text-[10px] text-zinc-500 shrink-0">▾</span>
          </button>
          <button type="button" onclick="stepSportProgressExercise(1)" ${names.length <= 1 ? 'disabled' : ''} title="${sportEsc(typeof t === 'function' ? t('sp.progNextEx') : 'Nächste Übung')}" aria-label="${sportEsc(typeof t === 'function' ? t('sp.progNextEx') : 'Nächste Übung')}"
            class="w-10 h-10 sm:w-7 sm:h-7 rounded-xl flex items-center justify-center text-base sm:text-sm font-semibold transition ${names.length > 1 ? 'text-zinc-300 hover:bg-zinc-800 hover:text-white' : 'text-zinc-700 cursor-not-allowed'}">›</button>
        </div>

        ${renderSportProgressRangeBar(activeRange)}

        <div class="flex flex-wrap items-center gap-2 text-[11px]">${controlsLine}</div>
        ${dates.length > 0
          ? sportLineChart(series, dates.map(fmtDateLbl), tooltips, useIndependent)
          : `<p class="text-[11px] text-zinc-500 py-3 text-center">${typeof t === 'function' ? t('sp.progNoEntries') : 'Keine Einträge in diesem Zeitraum.'}</p>`}
        ${runTeaserHtml}
      </div>`;
  } else {
    bodyHtml = renderRunningProgressView(runData, activeRange, cutoff);
  }

  return `
    <section id="sec-sport-progress" class="bg-card border border-border rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <h2 class="text-sm font-semibold text-white truncate">${typeof t === 'function' ? t('sp.progHeading') : 'Fortschritt &amp; Bestleistungen'}</h2>
          ${typeof renderInfoBtn === 'function' ? renderInfoBtn("openSectionInfoModal('sportProgress')", typeof t === 'function' ? t('sp.progInfo') : 'Info zu Fortschritt & Bestleistungen') : ''}
        </div>
        ${allTrained.length > 0 && hasCardio ? `
          <div class="inline-flex items-center bg-zinc-950/75 border border-border rounded-xl p-0.5 shrink-0">
            <button type="button" onclick="setSportProgressMode('strength')"
              class="min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-xs sm:text-[11px] font-semibold transition ${
                effectiveMode === 'strength' ? 'bg-cyan-500/20 text-cyan-300' : 'text-zinc-400 hover:text-zinc-200'
              }">${typeof t === 'function' ? t('sp.progStrength') : 'Kraft'}</button>
            <button type="button" onclick="setSportProgressMode('running')"
              class="min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-xs sm:text-[11px] font-semibold transition ${
                effectiveMode === 'running' ? 'bg-cyan-500/20 text-cyan-300' : 'text-zinc-400 hover:text-zinc-200'
              }">${typeof t === 'function' ? t('sp.progRunning') : 'Laufen'}</button>
          </div>
        ` : ''}
      </div>
      ${bodyHtml}
    </section>`;
}

// ---------- VORLAGEN-PICKER (AUS VERLAUF WÄHLEN) ----------
function openTemplatePickerModal() {
  sportTemplatePickerQuery = '';
  renderTemplatePickerModal();
  setTimeout(() => {
    const inp = document.getElementById('sport-tmpl-search');
    if (inp) inp.focus();
  }, 40);
}

function updateTemplatePickerQuery(val) {
  sportTemplatePickerQuery = val;
  const listEl = document.getElementById('sport-tmpl-list');
  if (listEl) listEl.innerHTML = renderTemplatePickerListHtml();
}

function renderTemplatePickerListHtml() {
  const q = sportTemplatePickerQuery.trim().toLowerCase();
  const list = [...getWorkouts()]
    .filter(w => w.type === 'strength' && (w.exercises || []).length > 0)
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)))
    .filter(w => {
      if (!q) return true;
      const title = (w.title || getActivityName(w.activityId) || '').toLowerCase();
      const exMatch = (w.exercises || []).some(e => String(e.name || '').toLowerCase().includes(q));
      return title.includes(q) || exMatch || w.date.includes(q);
    });

  if (!list.length) {
    return `<p class="text-xs text-zinc-500 text-center py-4">${typeof t === 'function' ? t('sp.tmplNoMatch') : 'Keine passenden Workouts im Verlauf gefunden.'}</p>`;
  }
  return list.slice(0, 40).map(w => `
    <button onclick="closeModal(); startWorkoutFromTemplate('${w.id}')"
      class="w-full text-left p-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border hover:border-cyan-500/40 space-y-1 transition">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-semibold text-white truncate inline-flex items-center gap-1.5">${uiIcon('dumbbell', 'w-3.5 h-3.5 text-cyan-400 shrink-0')}<span class="truncate">${sportEsc(w.title || getActivityName(w.activityId))}</span></span>
        <span class="text-[10px] text-zinc-500 shrink-0">${formatDisplayDate(w.date)}</span>
      </div>
      <div class="text-[11px] text-zinc-400 truncate">
        ${(w.exercises || []).map(e => sportEsc(e.name)).join(' · ')}
      </div>
    </button>
  `).join('');
}

function renderTemplatePickerModal() {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-semibold text-white">${_t('sp.tmplTitle')}</h3>
          <p class="text-[11px] text-zinc-400">${_t('sp.tmplSub')}</p>
        </div>
        <button onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <input id="sport-tmpl-search" type="search" value="${sportEsc(sportTemplatePickerQuery)}"
        placeholder="${sportEsc(_t('sp.tmplSearchPh'))}"
        oninput="updateTemplatePickerQuery(this.value)" class="${SPORT_INPUT}" />
      <div id="sport-tmpl-list" class="space-y-2 max-h-[56vh] overflow-y-auto pr-0.5">
        ${renderTemplatePickerListHtml()}
      </div>
    </div>
  `);
}

// ---------- FLEXIBLE LIVE-TRAININGSANSICHT (VOLLBILD IM SPORT-TAB) ----------
function startWorkoutFromTemplate(sourceId) {
  const src = getWorkouts().find(w => w.id === sourceId);
  if (!src) return;
  const now = Date.now();
  sportDraft = {
    id: null,
    date: state.selectedDate,
    firstStartedAt: now,
    timerRunning: true,
    timerStartedAt: now,
    elapsedMs: 0,
    title: src.title || getActivityName(src.activityId) || '',
    activityId: src.activityId || getDefaultStrengthActivityId(),
    type: src.type || 'strength',
    duration: '',
    notes: '',
    distance: src.distance || '',
    hr: '',
    elev: src.elev || '',
    exercises: (src.exercises || []).map(ex => {
      const c = canonicalizeExercise(ex.name, ex.category);
      const timed = isExerciseTimed(ex);
      return {
        name: c.name,
        category: c.category,
        timed,
        sets: (ex.sets || []).map(s => ({
          kg: Number(s.kg) > 0 ? Number(s.kg) : '',
          reps: Number(s.reps) > 0 ? Number(s.reps) : '',
          sec: Number(s.sec) > 0 ? Number(s.sec) : '',
          t: s.t || '',
          done: false
        }))
      };
    })
  };
  sportLiveOpen = true;
  sportPickerState = null;
  saveSportDraftLocal();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openWorkoutModal(id) {
  sportPickerState = null;
  viewingExerciseName = null;
  exerciseDetailHistoryPushed = false;
  if (id) {
    const found = getWorkouts().find(w => w.id === id);
    if (!found) return;
    sportDraft = JSON.parse(JSON.stringify(found));
    sportDraft.timerRunning = false;
    sportDraft.timerStartedAt = null;
    sportDraft.elapsedMs = (Number(found.duration) || 0) * 60000;
    sportDraft.exercises = (sportDraft.exercises || []).map(ex => {
      const c = canonicalizeExercise(ex.name, ex.category);
      return {
        name: c.name,
        category: c.category,
        timed: isExerciseTimed(ex),
        sets: (ex.sets || []).map(s => ({
          kg: s.kg ?? '',
          reps: s.reps ?? '',
          sec: s.sec ?? '',
          t: s.t || '',
          done: true
        }))
      };
    });
    sportDraft.title = sportDraft.title || '';
  } else {
    const defAct = getDefaultStrengthActivityId();
    sportDraft = {
      id: null,
      date: state.selectedDate,
      firstStartedAt: null,
      timerRunning: false,
      timerStartedAt: null,
      elapsedMs: 0,
      title: '',
      activityId: defAct,
      type: defAct ? sportKindFromName(getActivityName(defAct)) : 'strength',
      duration: '',
      notes: '',
      exercises: [],
      distance: '',
      hr: '',
      elev: ''
    };
    saveSportDraftLocal();
  }
  sportLiveOpen = true;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeWorkoutModalKeepDraft() {
  if (sportDraft && !sportDraft.id) saveSportDraftLocal();
  else sportDraft = null;
  sportLiveOpen = false;
  sportPickerState = null;
  closeModal();
  render();
}

function sportDraftSet(field, val) {
  sportDraft[field] = val;
  saveSportDraftLocal();
  if (field === 'distance' || field === 'duration') updateSportLivePace();
}

function updateSportLivePace() {
  const el = document.getElementById('sport-live-pace');
  if (!el) return;
  const d = Number(sportDraft.distance), t = Number(sportDraft.duration);
  el.textContent = (d > 0 && t > 0) ? `${fmtPace(t / d)} · Ø ${fmtNum(d / (t / 60), 1)} km/h` : '—';
}

function sportSetActivity(id) {
  sportDraft.activityId = id;
  sportDraft.type = sportKindFromName(getActivityName(id));
  saveSportDraftLocal();
  render();
}

function sportSetType(type) {
  sportDraft.type = type;
  saveSportDraftLocal();
  render();
}

function sportMoveExercise(i, delta) {
  const j = i + delta;
  if (j < 0 || j >= sportDraft.exercises.length) return;
  const arr = sportDraft.exercises;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  saveSportDraftLocal();
  render();
}

function sportReorderExercise(fromIndex, toIndex) {
  if (!sportDraft || !Array.isArray(sportDraft.exercises)) return;
  const arr = sportDraft.exercises;
  if (fromIndex < 0 || fromIndex >= arr.length || toIndex < 0 || toIndex >= arr.length || fromIndex === toIndex) return;
  const [moved] = arr.splice(fromIndex, 1);
  arr.splice(toIndex, 0, moved);
  saveSportDraftLocal();
  render();
}

function scrollToWorkoutExercise(idx) {
  const el = typeof document !== 'undefined' ? document.getElementById(`sport-ex-card-${idx}`) : null;
  if (!el) return;
  el.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  el.classList.add('ring-2', 'ring-cyan-400');
  setTimeout(() => {
    try { el.classList.remove('ring-2', 'ring-cyan-400'); } catch (e) {}
  }, 1100);
}

let sportDragState = null;
let sportOverviewSortMode = false;

function toggleSportOverviewSort() {
  sportOverviewSortMode = !sportOverviewSortMode;
  render();
}

function startSportExerciseDrag(event, fromIndex) {
  if (!sportDraft || !Array.isArray(sportDraft.exercises) || sportDraft.exercises.length < 2) return;
  if (event.button !== undefined && event.button !== 0) return;
  const handle = event.currentTarget;
  const card = handle && typeof handle.closest === 'function' ? handle.closest('[data-sport-ex-idx]') : null;
  if (!card) return;

  event.preventDefault();
  try { handle.setPointerCapture?.(event.pointerId); } catch (e) {}
  try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}

  const listEl = card.parentElement;
  const cards = listEl ? Array.from(listEl.children).filter(el => el.hasAttribute('data-sport-ex-idx')) : [];

  sportDragState = {
    pointerId: event.pointerId,
    fromIndex,
    targetIndex: fromIndex,
    startY: event.clientY,
    currentY: event.clientY,
    startScrollY: typeof window !== 'undefined' ? (window.scrollY || 0) : 0,
    card,
    cards,
    rafId: null
  };

  card.style.position = 'relative';
  card.style.zIndex = '30';
  card.style.transition = 'none';
  card.style.willChange = 'transform';
  card.style.boxShadow = '0 18px 40px rgba(0, 0, 0, 0.55)';
  card.classList.add('ring-2', 'ring-cyan-400', 'opacity-95');

  const clearIndicators = () => {
    cards.forEach(el => {
      el.style.borderTopColor = '';
      el.style.borderBottomColor = '';
      el.style.boxShadow = el === card ? '0 18px 40px rgba(0, 0, 0, 0.55)' : '';
    });
  };

  const updateDragLayout = () => {
    if (!sportDragState) return;
    const st = sportDragState;
    const curScrollY = typeof window !== 'undefined' ? (window.scrollY || 0) : 0;
    const dy = (st.currentY - st.startY) + (curScrollY - st.startScrollY);
    st.card.style.transform = `translate3d(0, ${dy}px, 0) scale(1.015)`;

    // Live-Bounding-Rects aller nicht gezogenen Karten berechnen (bleibt auch beim Scrollen 100% präzise!)
    const liveRects = st.cards.map((el, idx) => {
      const r = el.getBoundingClientRect();
      return { idx, el, mid: r.top + r.height / 2 };
    });

    let nextIdx = st.fromIndex;
    for (let k = 0; k < liveRects.length; k++) {
      if (k === st.fromIndex) continue;
      if (st.currentY < liveRects[k].mid) {
        nextIdx = k > st.fromIndex ? k - 1 : k;
        break;
      }
      nextIdx = k < st.fromIndex ? k + 1 : k;
    }
    nextIdx = Math.max(0, Math.min(liveRects.length - 1, nextIdx));
    st.targetIndex = nextIdx;

    clearIndicators();
    if (nextIdx !== st.fromIndex && liveRects[nextIdx]) {
      const targetEl = liveRects[nextIdx].el;
      if (nextIdx < st.fromIndex) {
        targetEl.style.borderTopColor = '#22d3ee';
        targetEl.style.boxShadow = '0 -3px 0 0 #22d3ee';
      } else {
        targetEl.style.borderBottomColor = '#22d3ee';
        targetEl.style.boxShadow = '0 3px 0 0 #22d3ee';
      }
    }
  };

  // Kontinuierliche 60fps Autoscroll-Schleife (scrollt flüssig weiter, auch wenn der Finger am Rand ruhig gehalten wird!)
  const tickAutoscroll = () => {
    if (!sportDragState) return;
    const vh = typeof window !== 'undefined' ? (window.innerHeight || 800) : 800;
    const edgeTop = 120;
    const edgeBottom = 145;
    let deltaScroll = 0;
    if (sportDragState.currentY < edgeTop) {
      const ratio = Math.min(1, (edgeTop - sportDragState.currentY) / edgeTop);
      deltaScroll = -Math.round(8 + ratio * 22);
    } else if (sportDragState.currentY > vh - edgeBottom) {
      const ratio = Math.min(1, (sportDragState.currentY - (vh - edgeBottom)) / edgeBottom);
      deltaScroll = Math.round(8 + ratio * 24);
    }
    if (deltaScroll !== 0 && typeof window !== 'undefined' && typeof window.scrollBy === 'function') {
      window.scrollBy(0, deltaScroll);
      updateDragLayout();
    }
    if (typeof requestAnimationFrame === 'function') {
      sportDragState.rafId = requestAnimationFrame(tickAutoscroll);
    }
  };

  const onMove = (ev) => {
    if (!sportDragState || ev.pointerId !== sportDragState.pointerId) return;
    ev.preventDefault();
    sportDragState.currentY = ev.clientY;
    updateDragLayout();
  };

  const onEnd = (ev) => {
    if (!sportDragState || (ev && ev.pointerId !== undefined && ev.pointerId !== sportDragState.pointerId)) return;
    if (sportDragState.rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(sportDragState.rafId);
    }
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
    clearIndicators();
    const { fromIndex: srcIdx, targetIndex: dstIdx, card: draggedCard } = sportDragState;
    sportDragState = null;

    draggedCard.style.transform = '';
    draggedCard.style.position = '';
    draggedCard.style.zIndex = '';
    draggedCard.style.transition = '';
    draggedCard.style.willChange = '';
    draggedCard.style.boxShadow = '';
    draggedCard.classList.remove('ring-2', 'ring-cyan-400', 'opacity-95');

    if (dstIdx !== srcIdx) {
      try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) {}
      sportReorderExercise(srcIdx, dstIdx);
    }
  };

  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onEnd);
  window.addEventListener('pointercancel', onEnd);
  if (typeof requestAnimationFrame === 'function') {
    sportDragState.rafId = requestAnimationFrame(tickAutoscroll);
  }
}

function sportRemoveExercise(i) {
  sportDraft.exercises.splice(i, 1);
  saveSportDraftLocal();
  render();
}

function sportToggleExTimed(i) {
  const ex = sportDraft.exercises[i];
  ex.timed = !ex.timed;
  saveSportDraftLocal();
  render();
}

function sportSetExCategory(i, val) {
  sportDraft.exercises[i].category = normalizeMuscleGroup(val);
  saveSportDraftLocal();
}

function sportCycleSetType(i, j) {
  const s = sportDraft.exercises[i].sets[j];
  s.t = s.t === '' ? 'w' : (s.t === 'w' ? 'd' : '');
  saveSportDraftLocal();
  render();
}

function getExerciseHistoricalPrs(exName, excludeWorkoutId) {
  const out = {
    hasHistory: false,
    bestKg: 0,
    best1rm: 0,
    bestReps: 0,
    bestSec: 0,
    lastBestKg: 0,
    lastBestReps: 0,
    lastBestSec: 0
  };
  if (!exName) return out;
  const key = canonicalizeExercise(exName, 'Other').name.toLowerCase();
  const sorted = [...getWorkouts()].sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
  let capturedLast = false;

  for (const w of sorted) {
    if (excludeWorkoutId && w.id === excludeWorkoutId) continue;
    const ex = (w.exercises || []).find(e => canonicalizeExercise(e.name, e.category).name.toLowerCase() === key);
    if (!ex || !(ex.sets || []).length) continue;
    out.hasHistory = true;
    ex.sets.forEach(s => {
      const kg = Number(s.kg) || 0;
      const reps = Number(s.reps) || 0;
      const sec = Number(s.sec) || 0;
      out.bestKg = Math.max(out.bestKg, kg);
      out.best1rm = Math.max(out.best1rm, epley1RM(kg, reps));
      out.bestReps = Math.max(out.bestReps, reps);
      out.bestSec = Math.max(out.bestSec, sec);
      if (!capturedLast) {
        out.lastBestKg = Math.max(out.lastBestKg, kg);
        out.lastBestReps = Math.max(out.lastBestReps, reps);
        out.lastBestSec = Math.max(out.lastBestSec, sec);
      }
    });
    capturedLast = true;
  }
  return out;
}

function detectLiveSetPr(ex, s, hist) {
  if (!s || !s.done || !hist || !hist.hasHistory) return null;
  const timed = Boolean(ex && ex.timed);
  const kg = Number(s.kg) || 0;
  const reps = Number(s.reps) || 0;
  const sec = Number(s.sec) || 0;

  if (timed) {
    if (sec > 0 && hist.bestSec > 0 && sec > hist.bestSec) {
      const diff = Math.round(sec - hist.bestSec);
      return { kind: 'time', badge: 'PR · Bestzeit', detail: `+${diff} s`, headline: `${sec} s (+${diff} s)` };
    }
    return null;
  }

  if (kg > 0 && reps > 0) {
    if (hist.bestKg > 0 && kg > hist.bestKg) {
      const diff = Math.round((kg - hist.bestKg) * 10) / 10;
      return { kind: 'weight', badge: 'PR · Bestgewicht', detail: `+${fmtNum(diff, 1)} kg`, headline: `${fmtNum(kg, 1)} kg (+${fmtNum(diff, 1)} kg)` };
    }
    const rm = epley1RM(kg, reps);
    if (hist.best1rm > 0 && rm > hist.best1rm + 0.15) {
      return { kind: '1rm', badge: 'PR · Neues 1RM', detail: `1RM ${fmtNum(rm, 1)} kg`, headline: `1RM ${fmtNum(rm, 1)} kg` };
    }
    return null;
  }

  if (kg === 0 && reps > 0 && hist.bestKg === 0 && hist.bestReps > 0 && reps > hist.bestReps) {
    const diff = reps - hist.bestReps;
    return { kind: 'reps', badge: 'PR · Max Wdh.', detail: `+${diff} Wdh.`, headline: `${reps} Wdh. (+${diff})` };
  }
  return null;
}

// Vergleicht den abgehakten Satz mit dem gleichen Satz (gleicher Index) des letzten Trainings.
// Gibt es dort weniger Sätze, dient der letzte Satz als Referenz (z. B. beim zusätzlichen Satz).
function getLiveSetDeltaLabel(ex, s, hist, prevSets, setIdx) {
  if (!s || !s.done || !hist || !hist.hasHistory) return '';
  const timed = Boolean(ex && ex.timed);
  const kg = Number(s.kg) || 0;
  const reps = Number(s.reps) || 0;
  const sec = Number(s.sec) || 0;

  const refSets = Array.isArray(prevSets) ? prevSets : [];
  const ref = refSets.length ? refSets[Math.min(Math.max(0, setIdx || 0), refSets.length - 1)] : null;
  const refKg = ref ? Number(ref.kg) || 0 : hist.lastBestKg;
  const refReps = ref ? Number(ref.reps) || 0 : hist.lastBestReps;
  const refSec = ref ? Number(ref.sec) || 0 : hist.lastBestSec;

  if (timed) {
    if (sec > 0 && refSec > 0 && sec > refSec) {
      return `+${Math.round(sec - refSec)} s vs. letztes Mal`;
    }
    return '';
  }
  if (kg > 0 && refKg > 0 && kg > refKg + 0.001) {
    return `+${fmtNum(Math.round((kg - refKg) * 10) / 10, 1)} kg vs. letztes Mal`;
  }
  if (Math.abs(kg - refKg) < 0.001 && reps > 0 && refReps > 0 && reps > refReps) {
    return `+${reps - refReps} Wdh. vs. letztes Mal`;
  }
  return '';
}

function playPrCelebrationChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ac = new AudioCtx();
    const now = ac.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.1 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.1 + 0.22);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.24);
    });
  } catch (e) {}
}

function celebrateLiveSetPrIfAny(exIdx, setIdx) {
  if (!sportDraft || !sportDraft.exercises || !sportDraft.exercises[exIdx]) return null;
  const ex = sportDraft.exercises[exIdx];
  const s = ex.sets && ex.sets[setIdx];
  if (!s || !s.done || !ex.name) return null;
  const hist = getExerciseHistoricalPrs(ex.name, sportDraft.id);
  const pr = detectLiveSetPr(ex, s, hist);
  if (!pr) return null;

  // Nur feiern, wenn kein anderer bereits abgehakter Satz derselben Übung heute schon gleich gut/besser war
  const kg = Number(s.kg) || 0;
  const reps = Number(s.reps) || 0;
  const sec = Number(s.sec) || 0;
  const rm = epley1RM(kg, reps);
  const beatenToday = ex.sets.some((other, idx) => {
    if (idx === setIdx || !other || !other.done) return false;
    if (pr.kind === 'weight') return (Number(other.kg) || 0) >= kg;
    if (pr.kind === '1rm') return epley1RM(Number(other.kg) || 0, Number(other.reps) || 0) >= rm;
    if (pr.kind === 'time') return (Number(other.sec) || 0) >= sec;
    if (pr.kind === 'reps') return (Number(other.reps) || 0) >= reps;
    return false;
  });
  if (beatenToday) return pr;

  playPrCelebrationChime();
  try { if (navigator.vibrate) navigator.vibrate([60, 40, 100]); } catch (e) {}
  if (typeof showToast === 'function') {
    showToast(`Neuer PR bei ${ex.name}: ${pr.headline}!`);
  }
  return pr;
}

// Direkte Bearbeitung in der Satz-Zeile (ohne Modal). Schreibt nur in den Entwurf, kein Re-Render,
// damit Fokus und Tastatur beim Tippen erhalten bleiben.
function sportInlineSetField(i, j, field, el) {
  const s = sportDraft && sportDraft.exercises[i] && sportDraft.exercises[i].sets[j];
  if (!s || !el) return;
  sanitizeSportNumInput(el, field === 'kg');
  const raw = String(el.value || '').trim();
  const n = raw !== '' && !isNaN(Number(raw)) ? Number(raw) : 0;
  s[field] = n > 0 ? (field === 'kg' ? Math.round(n * 100) / 100 : Math.round(n)) : '';
  saveSportDraftLocal();
}

// + / − direkt in der Satz-Zeile: kg in 2,5er-Schritten, Wdh. in 1er-, Sekunden in 5er-Schritten.
// Startet beim leeren Feld mit dem grau angezeigten Vorschlagswert (letztes Training).
function sportStepSet(i, j, field, delta) {
  const ex = sportDraft && sportDraft.exercises[i];
  const s = ex && ex.sets[j];
  if (!s) return;
  let base = Number(s[field]) || 0;
  if (!(base > 0)) {
    const def = getDefaultSetValuesForExercise(ex.name, j, sportDraft.id);
    const d = Number(def[field]);
    if (d > 0) base = d;
  }
  let next = Math.max(0, base + delta);
  next = field === 'kg' ? Math.round(next * 100) / 100 : Math.round(next);
  s[field] = next > 0 ? next : '';
  const input = document.getElementById('sport-in-' + i + '-' + j + '-' + (field === 'kg' ? 'kg' : 'rs'));
  if (input) input.value = next > 0 ? (field === 'kg' ? fmtNum(next, 1) : String(next)) : '';
  saveSportDraftLocal();
}

// Eingabefeld per Tippen komplett markieren (schnelles Überschreiben)
function sportInlineFocus(el) {
  try { el.select(); } catch (e) {}
}

// Einklappbare Vorschläge (pro Übung, standardmäßig eingeklappt)
let sportOpenSuggestions = new Set();
let sportLegendOpen = false;
function sportToggleLegend() {
  sportLegendOpen = !sportLegendOpen;
  render();
}
function sportToggleSuggestion(name) {
  const key = String(name || '').toLowerCase();
  if (sportOpenSuggestions.has(key)) sportOpenSuggestions.delete(key); else sportOpenSuggestions.add(key);
  render();
}

function sportToggleSetDone(i, j) {
  const s = sportDraft.exercises[i].sets[j];
  const wasDone = Boolean(s.done);
  s.done = !wasDone;
  if (s.done && !wasDone) {
    // Angezeigte Vorschlagswerte (grau) beim Abhaken übernehmen, wenn nichts eingetragen wurde
    const exI = sportDraft.exercises[i];
    const def = getDefaultSetValuesForExercise(exI.name, j, sportDraft.id);
    if (!(Number(s.kg) > 0) && def.kg !== '') s.kg = def.kg;
    if (exI.timed) { if (!(Number(s.sec) > 0) && def.sec !== '') s.sec = def.sec; }
    else if (!(Number(s.reps) > 0) && def.reps !== '') s.reps = def.reps;
  }
  if (s.done && !sportDraft.id && !sportDraft.timerRunning && !sportDraft.firstStartedAt) {
    const now = Date.now();
    sportDraft.firstStartedAt = now;
    sportDraft.timerRunning = true;
    sportDraft.timerStartedAt = now;
  }
  if (s.done && !wasDone) {
    celebrateLiveSetPrIfAny(i, j);
    if (!sportDraft.id) {
      triggerAutoRestForCompletedSet();
    }
  }
  saveSportDraftLocal();
  render();
}

function getDefaultSetValuesForExercise(exName, setIdx, excludeId) {
  const prev = exName ? lastSetsFor(exName, excludeId) : null;
  if (!prev || !Array.isArray(prev.sets) || !prev.sets.length) {
    return { kg: '', reps: '', sec: '' };
  }
  const ref = prev.sets[Math.min(Math.max(0, setIdx), prev.sets.length - 1)] || prev.sets[0];
  return {
    kg: Number(ref?.kg) > 0 ? Number(ref.kg) : '',
    reps: Number(ref?.reps) > 0 ? Number(ref.reps) : '',
    sec: Number(ref?.sec) > 0 ? Number(ref.sec) : ''
  };
}

function sportAddSet(i) {
  const ex = sportDraft.exercises[i];
  const sets = ex.sets;
  const last = sets[sets.length - 1];
  if (last) {
    sets.push({
      kg: Number(last.kg) > 0 ? Number(last.kg) : '',
      reps: Number(last.reps) > 0 ? Number(last.reps) : '',
      sec: Number(last.sec) > 0 ? Number(last.sec) : '',
      t: '',
      done: false
    });
  } else {
    const def = getDefaultSetValuesForExercise(ex.name, 0, sportDraft.id);
    sets.push({ kg: def.kg, reps: ex.timed ? '' : def.reps, sec: ex.timed ? def.sec : '', t: '', done: false });
  }
  saveSportDraftLocal();
  render();
}

function sportRemoveSet(i, j) {
  sportDraft.exercises[i].sets.splice(j, 1);
  saveSportDraftLocal();
  render();
}

function sportSetField(i, j, field, val) {
  sportDraft.exercises[i].sets[j][field] = val === '' ? '' : Number(val);
  saveSportDraftLocal();
}

let sportSetInputCtx = null;

function sanitizeSportNumInput(el, allowDecimal = false) {
  if (!el) return;
  let v = String(el.value || '').replace(',', '.');
  if (allowDecimal) {
    v = v.replace(/[^0-9.]/g, '');
    if (/^0\d/.test(v)) v = v.replace(/^0+(?=\d)/, '');
  } else {
    v = v.replace(/[^0-9]/g, '');
    if (/^0\d/.test(v)) v = v.replace(/^0+(?=\d)/, '');
  }
  if (el.value !== v) el.value = v;
}

function stepSportSetModalField(field, delta) {
  const id = field === 'kg' ? 'sport-set-modal-kg' : 'sport-set-modal-repsec';
  const inp = document.getElementById(id);
  if (!inp) return;
  const cur = Number(String(inp.value || '').replace(',', '.')) || 0;
  const next = Math.max(0, Math.round((cur + delta) * 100) / 100);
  inp.value = next > 0 ? String(next) : '';
  inp.focus();
  inp.select?.();
}

function clearSportSetModalKg() {
  const inp = document.getElementById('sport-set-modal-kg');
  if (!inp) return;
  inp.value = '';
  inp.focus();
}

function openSportSetInputModal(exIdx, setIdx, focusField = 'kg') {
  if (!sportDraft || !sportDraft.exercises[exIdx] || !sportDraft.exercises[exIdx].sets[setIdx]) return;
  const ex = sportDraft.exercises[exIdx];
  const s = ex.sets[setIdx];
  const timed = Boolean(ex.timed);
  const def = getDefaultSetValuesForExercise(ex.name, setIdx, sportDraft.id);

  // Letzten Wert der Übung als Default nehmen (und niemals eine störende "0" voranstellen)
  const initKg = (s.kg !== '' && Number(s.kg) > 0) ? Number(s.kg) : (def.kg !== '' ? def.kg : '');
  const rawSecond = timed ? s.sec : s.reps;
  const defSecond = timed ? def.sec : def.reps;
  const initSecond = (rawSecond !== '' && Number(rawSecond) > 0) ? Number(rawSecond) : (defSecond !== '' ? defSecond : '');
  const prevLabel = (def.kg !== '' || defSecond !== '')
    ? `${def.kg !== '' ? `${fmtNum(Number(def.kg), 1)} kg` : 'BW'} × ${defSecond !== '' ? `${defSecond}${timed ? ' s' : ' Wdh.'}` : '—'}`
    : '';

  sportSetInputCtx = { exIdx, setIdx, timed };

  const _t = typeof t === 'function' ? t : (k, p) => k;
  openModal(`
    <form onsubmit="saveSportSetInputModal(event, true)" class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">${_t('sp.setEnterTitle', { n: setIdx + 1 })}</div>
          <h3 class="text-base font-bold text-white truncate mt-0.5">${sportEsc(ex.name || _t('sp.cardExercises'))}</h3>
          ${prevLabel ? `<div class="text-[11px] text-cyan-400 mt-0.5">${_t('sp.lastTime', { v: prevLabel })}</div>` : ''}
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1 text-base">✕</button>
      </div>

      <!-- Großes Fokus-Feld: Gewicht (kg) -->
      <div class="rounded-2xl bg-zinc-950/80 border ${focusField === 'kg' ? 'border-cyan-500/60' : 'border-border'} p-3.5 space-y-2.5">
        <div class="flex items-center justify-between">
          <label for="sport-set-modal-kg" class="text-xs font-semibold text-zinc-300">${_t('sp.weightKg')}</label>
          <button type="button" onclick="clearSportSetModalKg()"
            class="px-2 py-0.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-border text-[10px] font-medium text-zinc-400 hover:text-zinc-200 transition">
            ${_t('sp.bodyweight0')}
          </button>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" onclick="stepSportSetModalField('kg', -2.5)"
            class="px-3 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-sm font-bold text-zinc-200 shrink-0 transition">−2,5</button>
          <div class="flex-1 flex items-center justify-center bg-zinc-900 border border-zinc-700 focus-within:border-cyan-500 rounded-2xl px-3 py-2">
            <input id="sport-set-modal-kg" type="text" inputmode="decimal" value="${initKg}" placeholder="BW"
              onfocus="this.select()" oninput="sanitizeSportNumInput(this, true)"
              class="w-full bg-transparent text-3xl font-bold text-white text-center focus:outline-none tabular-nums" />
            <span class="text-xs font-semibold text-zinc-400 shrink-0">kg</span>
          </div>
          <button type="button" onclick="stepSportSetModalField('kg', 2.5)"
            class="px-3 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-sm font-bold text-zinc-200 shrink-0 transition">+2,5</button>
        </div>
        <div class="grid grid-cols-4 gap-1.5">
          ${[-5, -1, 1, 5].map(delta => `
            <button type="button" onclick="stepSportSetModalField('kg', ${delta})"
              class="py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300 transition">
              ${delta > 0 ? `+${delta}` : `${delta}`} kg
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Großes Fokus-Feld: Wiederholungen / Zeit -->
      <div class="rounded-2xl bg-zinc-950/80 border ${focusField !== 'kg' ? 'border-cyan-500/60' : 'border-border'} p-3.5 space-y-2.5">
        <label for="sport-set-modal-repsec" class="block text-xs font-semibold text-zinc-300">${timed ? _t('sp.holdSec') : _t('sp.reps')}</label>
        <div class="flex items-center gap-2">
          <button type="button" onclick="stepSportSetModalField('repsec', ${timed ? -5 : -1})"
            class="px-3.5 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-sm font-bold text-zinc-200 shrink-0 transition">${timed ? '−5' : '−1'}</button>
          <div class="flex-1 flex items-center justify-center bg-zinc-900 border border-zinc-700 focus-within:border-cyan-500 rounded-2xl px-3 py-2">
            <input id="sport-set-modal-repsec" type="text" inputmode="numeric" value="${initSecond}" placeholder="${sportEsc(timed ? _t('sp.secShort') : _t('sp.repsShort'))}"
              onfocus="this.select()" oninput="sanitizeSportNumInput(this, false)"
              class="w-full bg-transparent text-3xl font-bold text-white text-center focus:outline-none tabular-nums" />
            <span class="text-xs font-semibold text-zinc-400 shrink-0">${timed ? 's' : _t('sp.repsShort')}</span>
          </div>
          <button type="button" onclick="stepSportSetModalField('repsec', ${timed ? 5 : 1})"
            class="px-3.5 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-sm font-bold text-zinc-200 shrink-0 transition">${timed ? '+5' : '+1'}</button>
        </div>
        <div class="grid grid-cols-4 gap-1.5">
          ${(timed ? [-15, -10, 10, 15] : [-3, -2, 2, 3]).map(delta => `
            <button type="button" onclick="stepSportSetModalField('repsec', ${delta})"
              class="py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-semibold text-zinc-300 transition">
              ${delta > 0 ? `+${delta}` : `${delta}`}${timed ? 's' : ''}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="flex gap-2 pt-1">
        <button type="button" onclick="saveSportSetInputModal(null, false)"
          class="px-4 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-200 font-semibold text-xs transition">
          ${_t('sp.save')}
        </button>
        <button type="submit"
          class="flex-1 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-xs transition">
          ${_t('sp.applyCheckSet')}
        </button>
      </div>
    </form>
  `);

  setTimeout(() => {
    const targetId = focusField === 'kg' ? 'sport-set-modal-kg' : 'sport-set-modal-repsec';
    const inp = document.getElementById(targetId);
    if (inp) {
      inp.focus();
      inp.select?.();
    }
  }, 40);
}

function saveSportSetInputModal(event, markDone = true) {
  if (event) event.preventDefault();
  if (!sportSetInputCtx || !sportDraft) return;
  const { exIdx, setIdx, timed } = sportSetInputCtx;
  const ex = sportDraft.exercises[exIdx];
  const s = ex && ex.sets[setIdx];
  if (!s) return;

  const kgRaw = String(document.getElementById('sport-set-modal-kg')?.value || '').replace(',', '.').trim();
  const secondRaw = String(document.getElementById('sport-set-modal-repsec')?.value || '').replace(',', '.').trim();
  const parsedKg = kgRaw !== '' && !isNaN(Number(kgRaw)) ? Math.max(0, Math.round(Number(kgRaw) * 100) / 100) : 0;
  const parsedSecond = secondRaw !== '' && !isNaN(Number(secondRaw)) ? Math.max(0, Math.round(Number(secondRaw))) : 0;

  s.kg = parsedKg > 0 ? parsedKg : '';
  if (timed) {
    s.sec = parsedSecond > 0 ? parsedSecond : '';
  } else {
    s.reps = parsedSecond > 0 ? parsedSecond : '';
  }

  const wasDone = Boolean(s.done);
  if (markDone) {
    s.done = true;
    if (!sportDraft.id && !sportDraft.timerRunning && !sportDraft.firstStartedAt) {
      const now = Date.now();
      sportDraft.firstStartedAt = now;
      sportDraft.timerRunning = true;
      sportDraft.timerStartedAt = now;
    }
    if (!wasDone) {
      celebrateLiveSetPrIfAny(exIdx, setIdx);
      if (!sportDraft.id) {
        triggerAutoRestForCompletedSet();
      }
    }
  }

  sportSetInputCtx = null;
  saveSportDraftLocal();
  closeModal();
  render();
}

// ---------- ÜBUNGS-PICKER (SCHICKES MODAL ZUM HINZUFÜGEN & AUSTAUSCHEN) ----------
function openSportExercisePicker(targetIndex) {
  const existingGroup = typeof targetIndex === 'number' && sportDraft.exercises[targetIndex]
    ? sportDraft.exercises[targetIndex].category
    : 'ALL';
  sportPickerState = {
    targetIndex,
    query: '',
    group: existingGroup && existingGroup !== 'Other' ? existingGroup : 'ALL'
  };
  renderSportExercisePickerModal();
  setTimeout(() => {
    const inp = document.getElementById('sport-picker-search');
    if (inp) inp.focus();
  }, 40);
}

function closeSportExercisePicker() {
  sportPickerState = null;
  closeModal();
}

function setSportPickerGroup(grp) {
  if (!sportPickerState) return;
  sportPickerState.group = grp;
  renderSportExercisePickerModal();
}

function updateSportPickerQuery(val) {
  if (!sportPickerState) return;
  sportPickerState.query = val;
  const listEl = document.getElementById('sport-picker-list');
  if (listEl) listEl.innerHTML = renderSportPickerListHtml();
}

function pickSportExercise(name, category, timedHint) {
  if (!sportDraft || !sportPickerState) return;
  const c = canonicalizeExercise(name, category);
  if (!c.name) return;
  const prev = lastSetsFor(c.name, sportDraft.id);
  const resolvedCat = c.category !== 'Other' ? c.category : (prev ? prev.category : 'Other');
  const resolvedTimed = prev ? prev.timed : Boolean(timedHint);
  const nextSets = prev
    ? prev.sets
    : [{ kg: '', reps: resolvedTimed ? '' : 10, sec: resolvedTimed ? 30 : '', t: '', done: false }];

  if (sportPickerState.targetIndex === 'add') {
    sportDraft.exercises.push({
      name: c.name,
      category: resolvedCat,
      timed: resolvedTimed,
      sets: nextSets
    });
  } else if (typeof sportPickerState.targetIndex === 'number') {
    const idx = sportPickerState.targetIndex;
    sportDraft.exercises[idx] = {
      name: c.name,
      category: resolvedCat,
      timed: resolvedTimed,
      sets: nextSets
    };
  }
  sportPickerState = null;
  closeModal();
  saveSportDraftLocal();
  render();
}

function pickCustomSportExercise() {
  if (!sportPickerState) return;
  const raw = String(sportPickerState.query || '').trim();
  if (!raw) return;
  const grp = sportPickerState.group !== 'ALL' ? sportPickerState.group : 'Other';
  pickSportExercise(raw, grp, false);
}

function renderSportPickerListHtml() {
  const st = sportPickerState;
  const q = String(st.query || '').trim().toLowerCase();
  const all = getAllCatalogExercises();
  const filtered = all.filter(item => {
    if (st.group !== 'ALL' && item.category !== st.group) return false;
    if (q && !item.name.toLowerCase().includes(q)) return false;
    return true;
  });

  const _t = typeof t === 'function' ? t : (k, p) => k;
  const exactMatch = q && all.some(item => item.name.toLowerCase() === q);
  const customBtn = (q && !exactMatch) ? `
    <button onclick="pickCustomSportExercise()"
      class="w-full text-left px-3 py-2.5 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-semibold flex items-center justify-between transition">
      <span>${_t('sp.newExBtn', { name: sportEsc(st.query.trim()) })}</span>
      <span class="text-[10px] opacity-80">${st.group !== 'ALL' ? muscleGroupInfo(st.group).label : _t('sp.other')}</span>
    </button>
  ` : '';

  const rows = filtered.slice(0, 80).map(item => {
    const info = muscleGroupInfo(item.category);
    const safeName = item.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    return `
      <button onclick="pickSportExercise('${safeName}', '${item.category}', ${item.timed ? 'true' : 'false'})"
        class="w-full text-left px-3 py-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-border flex items-center justify-between gap-2 transition">
        <div class="min-w-0 flex items-center gap-2">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${info.color}"></span>
          <span class="text-xs font-medium text-white truncate">${sportEsc(item.name)}</span>
        </div>
        <div class="flex items-center gap-1.5 shrink-0 text-[10px] text-zinc-400">
          ${item.count > 0 ? `<span class="px-1.5 py-0.5 rounded-md bg-zinc-950 text-zinc-300">${item.count} S.</span>` : ''}
          <span>${info.label}</span>
        </div>
      </button>
    `;
  }).join('');

  return `${customBtn}${rows || `<p class="text-xs text-zinc-500 text-center py-4">${_t('sp.noExFound')}</p>`}`;
}

function renderSportExercisePickerModal() {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const isSwap = typeof sportPickerState.targetIndex === 'number';
  openModal(`
    <div class="space-y-3.5">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white">${isSwap ? _t('sp.swapEx') : _t('sp.pickEx')}</h3>
          <p class="text-[11px] text-zinc-400">${_t('sp.pickExSub')}</p>
        </div>
        <button onclick="closeSportExercisePicker()" class="px-2.5 py-1 rounded-xl bg-zinc-900 border border-border text-xs text-zinc-300 hover:text-white">✕</button>
      </div>

      <input id="sport-picker-search" type="search" value="${sportEsc(sportPickerState.query)}"
        placeholder="${sportEsc(_t('sp.phPickEx'))}"
        oninput="updateSportPickerQuery(this.value)"
        class="${SPORT_INPUT}" />

      <div class="flex gap-1 overflow-x-auto pb-0.5">
        <button onclick="setSportPickerGroup('ALL')"
          class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
            sportPickerState.group === 'ALL' ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-zinc-900 text-zinc-400 border-border'
          }">${_t('sp.all')}</button>
        ${MUSCLE_GROUPS.map(g => `
          <button onclick="setSportPickerGroup('${g.id}')"
            class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
              sportPickerState.group === g.id ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-zinc-900 text-zinc-400 border-border'
            }">${g.label}</button>
        `).join('')}
      </div>

      <div id="sport-picker-list" class="space-y-1.5 max-h-[55vh] overflow-y-auto pr-0.5">
        ${renderSportPickerListHtml()}
      </div>
    </div>
  `);
}

function renderLiveWorkoutView() {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const d = sportDraft;
  const isEdit = Boolean(d.id);
  const typeBtn = (t, icon, label) => `
    <button onclick="sportSetType('${t}')" title="${label}" aria-label="${label}"
      class="flex-1 py-2 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition ${d.type === t ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40' : 'bg-zinc-900 border border-border text-zinc-400 hover:text-zinc-200'}">${icon}<span>${label}</span></button>`;

  const totalSets = (d.exercises || []).reduce((a, e) => a + (e.sets || []).length, 0);
  const doneSets = (d.exercises || []).reduce((a, e) => a + (e.sets || []).filter(s => s.done).length, 0);
  const elapsedMs = getDraftElapsedMs(d);
  const startClockStr = d.firstStartedAt
    ? new Date(d.firstStartedAt).toLocaleTimeString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'), { hour: '2-digit', minute: '2-digit' })
    : null;

  let body = '';
  if (d.type === 'strength') {
    const autoRest = getSportAutoRestConfig();
    body = `
      <!-- Pausen-Timer: manuell per Pause-Button, Länge in 30s-Schritten -->
      <section class="bg-card border border-border rounded-3xl p-3.5 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            ${uiIcon('timer', 'w-4 h-4 text-cyan-400')}
            <span id="sport-rest-display" class="text-xs font-medium text-zinc-400 tabular-nums truncate">${_t('sp.restTimer')}</span>
            ${totalSets > 0 ? `<span class="text-[11px] text-zinc-500 shrink-0">· ${doneSets}/${totalSets} ✓</span>` : ''}
          </div>
        </div>

        <!-- Pausenlänge in 30s-Schritten -->
        <div class="flex items-stretch gap-2">
          <button type="button" onclick="adjustSportRestSeconds(-30)" aria-label="${sportEsc(_t('sp.restShorter'))}"
            class="w-14 shrink-0 rounded-2xl bg-zinc-900 hover:bg-zinc-800 active:scale-95 border border-border text-2xl font-bold text-zinc-200 transition">−</button>
          <div class="flex-1 flex items-center justify-center rounded-2xl bg-zinc-950 border border-border py-2">
            <span class="text-xl font-bold tabular-nums text-cyan-300">${fmtRestClock(autoRest.seconds)}</span>
          </div>
          <button type="button" onclick="adjustSportRestSeconds(30)" aria-label="${sportEsc(_t('sp.restLonger'))}"
            class="w-14 shrink-0 rounded-2xl bg-zinc-900 hover:bg-zinc-800 active:scale-95 border border-border text-2xl font-bold text-zinc-200 transition">+</button>
        </div>

        <!-- Prominenter Pause-Button -->
        <div class="flex items-stretch gap-2">
          <button type="button" onclick="startSportRestTimer(${autoRest.seconds})"
            class="flex-1 py-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 shadow-cyan-500/25 text-zinc-950 font-bold text-lg shadow-lg active:scale-[0.98] transition flex items-center justify-center gap-2">
            ${uiIcon('timer', 'w-5 h-5')}
            <span>${_t('sp.pauseBtn')}</span>
          </button>
          <button id="sportRestPipBtn" type="button" onclick="openRestPip(true)" title="${sportEsc(_t('sp.pipTitle'))}" aria-label="${sportEsc(_t('sp.pipAria'))}" class="${sportRestEndMs && isRestPipSupported() && !isRestPipActive() ? '' : 'hidden '}px-3.5 shrink-0 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-cyan-500/35 text-cyan-300 text-xs font-bold">PiP</button>
          ${sportRestEndMs ? `<button type="button" onclick="stopSportRestTimer()" title="${sportEsc(_t('sp.resetTimer'))}" aria-label="${sportEsc(_t('sp.cancelRest'))}" class="w-14 shrink-0 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-base font-bold">✕</button>` : ''}
        </div>

        <label class="flex items-center justify-between gap-3 px-1 cursor-pointer">
          <span class="text-[11px] text-zinc-400">${_t('sp.autoRestLbl')}</span>
          <input type="checkbox" ${autoRest.autoStart ? 'checked' : ''} onchange="toggleSportAutoRestStart()" class="w-5 h-5 shrink-0 accent-cyan-500" />
        </label>

        ${(() => {
          const st = typeof getRestNotifStatusInfo === 'function' ? getRestNotifStatusInfo() : null;
          if (!st) return '';
          if (st.canRequest) {
            return `<div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border ${st.cls}">
              <span class="text-[11px] font-medium truncate">${_t('sp.notifDenied')}</span>
              <button type="button" onclick="requestRestNotifPermissionFromSport()" class="shrink-0 px-2.5 py-1 rounded-lg bg-amber-400 text-zinc-950 text-[10px] font-bold hover:bg-amber-300 transition">${_t('sp.allowBtn')}</button>
            </div>`;
          }
          return `<div class="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl border ${st.cls}">
            <span class="text-[10px] font-medium truncate">${st.label}</span>
            <button type="button" onclick="openReminderSettingsModal('settings')" class="shrink-0 text-[10px] underline opacity-80 hover:opacity-100">${_t('sp.testBtn')}</button>
          </div>`;
        })()}
      </section>

      <!-- Sprachdiktat für Übungen, Gewichte & Wiederholungen -->
      <button type="button" onclick="openSportVoiceDictationModal(false)"
        class="w-full py-2.5 px-4 rounded-2xl bg-card hover:bg-cardHover border border-border text-zinc-200 hover:text-white flex items-center justify-center gap-2 text-xs font-semibold transition">
        ${ICON_MIC}<span>${_t('sp.dictateBtn')}</span>
      </button>

      <!-- Übungs-Liste -->
      <div id="sport-exercises-list" class="space-y-3">
        ${d.exercises.length > 1 ? `
          <div class="text-[10px] text-zinc-500 px-1 flex items-center justify-end gap-1">
            <span>${_t('sp.dragHint')}</span><span>⠿</span>
          </div>
        ` : ''}
        ${d.exercises.length === 0 ? `
          <div class="bg-card border border-dashed border-border rounded-3xl p-5 text-center space-y-2.5">
            <p class="text-xs text-zinc-400">${_t('sp.noExYet')}</p>
            <button type="button" onclick="openTemplatePickerModal()"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-zinc-200 hover:text-white transition">
              ${ICON_TEMPLATE}<span>${_t('sp.loadTemplateBtn')}</span>
            </button>
          </div>
        ` : d.exercises.map((ex, i) => {
          const prev = ex.name ? lastSetsFor(ex.name, d.id) : null;
          const histPr = ex.name ? getExerciseHistoricalPrs(ex.name, d.id) : null;
          const setPrs = (ex.sets || []).map(s => detectLiveSetPr(ex, s, histPr));
          const hasExercisePr = setPrs.some(Boolean);
          const catInfo = muscleGroupInfo(ex.category);
          const timed = Boolean(ex.timed);
          const safeExName = String(ex.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
          return `
          <section id="sport-ex-card-${i}" data-sport-ex-idx="${i}" class="sport-ex-card bg-card border ${hasExercisePr ? 'border-cyan-400/50' : 'border-border'} rounded-3xl p-3.5 space-y-2.5 transition-colors">
            <div class="flex items-center justify-between gap-1.5">
              <button type="button" onclick="openExerciseDetail('${safeExName}')" title="${sportEsc(_t('sp.exDetailTitle'))}"
                class="min-w-0 flex items-center gap-2 flex-1 text-left group">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${catInfo.color}"></span>
                <span class="text-sm font-semibold text-white group-hover:text-cyan-300 truncate transition">${sportEsc(ex.name || _t('sp.pickEx'))}</span>
                ${hasExercisePr ? `<span class="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-cyan-400/20 border border-cyan-400/45 text-cyan-300 text-[10px] font-bold">${typeof uiIcon === 'function' ? uiIcon('trophy', 'w-3 h-3 shrink-0') : ''}PR</span>` : ''}
                <span class="text-xs text-zinc-500 group-hover:text-cyan-400 shrink-0 transition">›</span>
              </button>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" onclick="sportRemoveExercise(${i})" title="${sportEsc(_t('sp.removeExTitle'))}"
                  class="w-8 h-8 flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-border text-zinc-400 hover:text-rose-400 transition">${ICON_TRASH}</button>
                ${d.exercises.length > 1 ? `
                  <button type="button" onpointerdown="startSportExerciseDrag(event, ${i})" style="touch-action:none"
                    title="${sportEsc(_t('sp.dragTitle'))}" aria-label="${sportEsc(_t('sp.dragAria'))}"
                    class="w-9 h-8 shrink-0 flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-cyan-500/20 border border-zinc-700 hover:border-cyan-500/50 text-zinc-300 hover:text-cyan-300 cursor-grab active:cursor-grabbing select-none transition">
                    ${ICON_GRIP}
                  </button>
                ` : ''}
              </div>
            </div>

            <div class="flex items-center justify-between gap-2">
              <select onchange="sportSetExCategory(${i}, this.value)" class="px-2 py-1 rounded-lg bg-zinc-950 border border-border text-[11px] text-zinc-300 focus:outline-none">
                ${MUSCLE_GROUPS.map(g => `<option value="${g.id}" ${g.id === ex.category ? 'selected' : ''}>${g.label}</option>`).join('')}
              </select>
              <button type="button" onclick="sportToggleExTimed(${i})"
                class="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-border text-[11px] text-zinc-300 inline-flex items-center gap-1 transition">
                ${timed ? `${uiIcon('timer', 'w-3 h-3')}<span>${_t('sp.timeSec')}</span>` : `${uiIcon('hash', 'w-3 h-3')}<span>${_t('sp.weightReps')}</span>`}
              </button>
            </div>

            ${prev ? (() => {
              const sugHtml = ex.name && !timed ? overloadSuggestionHtml(ex.name, d.id) : '';
              const sugOpen = sugHtml && sportOpenSuggestions.has(String(ex.name).toLowerCase());
              return `<div class="flex items-stretch gap-1.5">
                <div class="flex-1 min-w-0 text-[11px] text-zinc-400 bg-zinc-950/70 rounded-xl px-2.5 py-1.5 truncate">${_t('sp.lastTimeShort')} ${prev.sets.map(fmtSetCompact).join(' · ')}</div>
                ${sugHtml ? `<button type="button" onclick="sportToggleSuggestion('${safeExName}')" aria-expanded="${sugOpen ? 'true' : 'false'}" title="${sportEsc(sugOpen ? _t('sp.hideSug') : _t('sp.showSug'))}"
                  class="shrink-0 px-2.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1 transition ${sugOpen ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300' : 'bg-zinc-950/70 border-border text-zinc-400 hover:text-cyan-300'}">${uiIcon('lightbulb', 'w-3 h-3')}<span>${sugOpen ? '▴' : '▾'}</span></button>` : ''}
              </div>${sugOpen ? sugHtml : ''}`;
            })() : ''}

            <div class="flex items-center justify-between gap-2 text-[10px] text-zinc-500 px-0.5">
              <span class="hidden sm:inline-flex sm:items-center sm:gap-2">
                <span class="w-11 text-center cursor-help" title="${sportEsc(_t('sp.setColTitle'))}">${_t('sp.setCol')}</span>
                <span>${_t('sp.weightKgLbl')} ${timed ? _t('sp.timeS') : _t('sp.repsShort')}</span>
              </span>
              <span class="sm:hidden cursor-help" title="${sportEsc(_t('sp.setColTitle'))}">${_t('sp.setsMobileHdr')}</span>
              <button type="button" onclick="sportToggleLegend()" aria-expanded="${sportLegendOpen ? 'true' : 'false'}" aria-label="${sportEsc(_t('sp.wdAria'))}" title="${sportEsc(_t('sp.wdTitle'))}"
                class="w-6 h-6 shrink-0 rounded-full border text-[10px] font-bold leading-none flex items-center justify-center transition ${sportLegendOpen ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300' : 'border-zinc-600 text-zinc-400 hover:text-zinc-200'}">i</button>
            </div>
            ${sportLegendOpen ? `<div class="text-[10px] text-zinc-400 bg-zinc-950/70 rounded-xl px-2.5 py-1.5 leading-snug">${_t('sp.wdLegend')}</div>` : ''}

            <div class="space-y-2">
            ${ex.sets.map((s, j) => {
              const badgeLbl = s.t === 'w' ? 'W' : (s.t === 'd' ? 'D' : String(j + 1));
              const badgeText = s.t === 'w' ? 'Warm-up' : (s.t === 'd' ? 'Drop-Set' : _t('sp.setN', { n: j + 1 }));
              const badgeCls = s.t === 'w'
                ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                : (s.t === 'd' ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-zinc-900 text-zinc-300 border-border');
              const defSet = getDefaultSetValuesForExercise(ex.name, j, d.id);
              const hasKg = s.kg !== '' && Number(s.kg) > 0;
              const secondVal = timed ? s.sec : s.reps;
              const hasSecond = secondVal !== '' && Number(secondVal) > 0;
              const defSecond = timed ? defSet.sec : defSet.reps;
              const setPr = setPrs[j];
              const setDelta = !setPr ? getLiveSetDeltaLabel(ex, s, histPr, prev ? prev.sets : null, j) : '';
              const fieldBorder = setPr ? 'border-cyan-400/55' : (s.done ? 'border-cyan-500/35' : 'border-border');
              const cardBorder = setPr ? 'border-cyan-400/50 bg-cyan-500/[0.06]' : (s.done ? 'border-cyan-500/30 bg-cyan-500/[0.04]' : 'border-border/80 bg-zinc-950/55');
              const secondField = timed ? 'sec' : 'reps';
              const secondStep = timed ? 5 : 1;
              const secondLabel = timed ? _t('sp.timeSec') : _t('sp.repsShort');
              const secondShortLabel = timed ? _t('sp.timeS') : _t('sp.repsShort');
              return `
              <div class="rounded-2xl border p-2 sm:p-2.5 space-y-2 transition-colors ${cardBorder}">
                <div class="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <!-- Mobile: Satz-Badge + PR/Delta + Haken/Löschen in Kopfzeile; Desktop: links in einer Zeile -->
                  <button type="button" onclick="sportCycleSetType(${i}, ${j})" title="${sportEsc((s.t === 'w' ? _t('sp.setWarmupTitle') : (s.t === 'd' ? 'D = Drop-Set' : _t('sp.setNormalTitle'))) + _t('sp.setCycleSuffix'))}"
                    class="sport-set-action order-1 px-2.5 sm:px-0 sm:w-11 shrink-0 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1 ${badgeCls}">
                    <span class="sm:hidden">${badgeText}</span>
                    <span class="hidden sm:inline">${badgeLbl}</span>
                  </button>

                  ${setPr ? `
                    <div class="order-2 sm:hidden flex-1 min-w-0 flex items-center gap-1 text-[10px] font-semibold text-cyan-300 truncate">
                      ${typeof uiIcon === 'function' ? uiIcon('trophy', 'w-3 h-3 shrink-0') : ''}
                      <span class="truncate">${setPr.badge} (${setPr.detail})</span>
                    </div>
                  ` : (setDelta ? `
                    <div class="order-2 sm:hidden flex-1 min-w-0 text-[10px] font-medium text-cyan-400/90 truncate">${setDelta}</div>
                  ` : '<div class="order-2 sm:hidden flex-1"></div>')}

                  <!-- Zwei ergonomische Inline-Stepper [- | Wert | +] -->
                  <div class="order-4 sm:order-2 w-full sm:w-auto sm:flex-1 grid grid-cols-2 gap-1.5 sm:gap-2 min-w-0">
                    <div class="min-w-0 space-y-1">
                      <div class="sm:hidden text-[10px] font-medium text-zinc-500 px-0.5 leading-none">${_t('sp.weightKgMobile')}</div>
                      <div class="flex items-stretch h-12 rounded-xl overflow-hidden bg-zinc-950 border ${fieldBorder} focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-500/25 transition-colors">
                        <button type="button" onclick="sportStepSet(${i}, ${j}, 'kg', -2.5)" aria-label="${sportEsc(_t('sp.weightDec'))}"
                          class="sport-step-btn shrink-0 bg-zinc-900/90 hover:bg-zinc-800 border-r border-border text-zinc-200 text-lg font-semibold leading-none">−</button>
                        <input id="sport-in-${i}-${j}-kg" type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="${sportEsc(_t('sp.weightAria', { n: j + 1 }))}" value="${hasKg ? fmtNum(Number(s.kg), 1) : ''}" placeholder="${defSet.kg !== '' ? fmtNum(Number(defSet.kg), 1) : 'BW'}"
                          onfocus="sportInlineFocus(this)" oninput="sportInlineSetField(${i}, ${j}, 'kg', this)" onchange="sportInlineSetField(${i}, ${j}, 'kg', this)" onblur="sportInlineSetField(${i}, ${j}, 'kg', this)"
                          class="min-w-0 flex-1 w-full px-1 bg-transparent text-[15px] font-bold tabular-nums text-center text-white placeholder:text-zinc-500 focus:outline-none caret-amber-400" />
                        <button type="button" onclick="sportStepSet(${i}, ${j}, 'kg', 2.5)" aria-label="${sportEsc(_t('sp.weightInc'))}"
                          class="sport-step-btn shrink-0 bg-zinc-900/90 hover:bg-zinc-800 border-l border-border text-zinc-200 text-lg font-semibold leading-none">+</button>
                      </div>
                    </div>

                    <div class="min-w-0 space-y-1">
                      <div class="sm:hidden text-[10px] font-medium text-zinc-500 px-0.5 leading-none">${secondShortLabel}</div>
                      <div class="flex items-stretch h-12 rounded-xl overflow-hidden bg-zinc-950 border ${fieldBorder} focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-500/25 transition-colors">
                        <button type="button" onclick="sportStepSet(${i}, ${j}, '${secondField}', -${secondStep})" aria-label="${sportEsc(_t('sp.decAria', { lbl: secondLabel }))}"
                          class="sport-step-btn shrink-0 bg-zinc-900/90 hover:bg-zinc-800 border-r border-border text-zinc-200 text-lg font-semibold leading-none">−</button>
                        <input id="sport-in-${i}-${j}-rs" type="text" inputmode="numeric" enterkeyhint="done" autocomplete="off" aria-label="${sportEsc(_t('sp.valAria', { lbl: secondLabel, n: j + 1 }))}" value="${hasSecond ? secondVal : ''}" placeholder="${defSecond !== '' ? defSecond : '—'}"
                          onfocus="sportInlineFocus(this)" oninput="sportInlineSetField(${i}, ${j}, '${secondField}', this)" onchange="sportInlineSetField(${i}, ${j}, '${secondField}', this)" onblur="sportInlineSetField(${i}, ${j}, '${secondField}', this)"
                          class="min-w-0 flex-1 w-full px-1 bg-transparent text-[15px] font-bold tabular-nums text-center text-white placeholder:text-zinc-500 focus:outline-none caret-amber-400" />
                        <button type="button" onclick="sportStepSet(${i}, ${j}, '${secondField}', ${secondStep})" aria-label="${sportEsc(_t('sp.incAria', { lbl: secondLabel }))}"
                          class="sport-step-btn shrink-0 bg-zinc-900/90 hover:bg-zinc-800 border-l border-border text-zinc-200 text-lg font-semibold leading-none">+</button>
                      </div>
                    </div>
                  </div>

                  <div class="order-3 flex items-center gap-1.5 shrink-0">
                    <button type="button" onclick="sportToggleSetDone(${i}, ${j})" title="${sportEsc(_t('sp.checkSetTitle'))}" aria-label="${sportEsc(_t('sp.checkSetAria', { n: j + 1 }))}"
                      class="sport-set-action w-12 h-11 rounded-xl border flex items-center justify-center ${
                        s.done
                          ? (setPr ? 'bg-cyan-400 text-zinc-950 border-cyan-300' : 'bg-cyan-500 text-zinc-950 border-cyan-400')
                          : 'bg-zinc-900 text-zinc-400 border-border hover:text-zinc-200'
                      }">${ICON_CHECK}</button>
                    <button type="button" onclick="sportRemoveSet(${i}, ${j})" title="${sportEsc(_t('sp.removeSetTitle'))}" aria-label="${sportEsc(_t('sp.removeSetAria', { n: j + 1 }))}"
                      class="sport-set-action w-11 h-11 rounded-xl border border-transparent hover:border-rose-500/30 hover:bg-rose-500/10 flex items-center justify-center text-zinc-500 hover:text-rose-400">${ICON_X}</button>
                  </div>
                </div>
                ${setPr ? `
                  <div class="hidden sm:flex pl-13 items-center gap-1.5 text-[10px] font-semibold text-cyan-300">
                    ${typeof uiIcon === 'function' ? uiIcon('trophy', 'w-3 h-3 shrink-0') : ''}
                    <span>${setPr.badge}</span>
                    <span class="text-cyan-200/80">(${setPr.detail})</span>
                  </div>
                ` : (setDelta ? `
                  <div class="hidden sm:block pl-13 text-[10px] font-medium text-cyan-400/90">${setDelta}</div>
                ` : '')}
              </div>`;
            }).join('')}
            </div>

            <button type="button" onclick="sportAddSet(${i})"
              class="w-full py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-dashed border-border text-zinc-300 hover:text-cyan-400 flex items-center justify-center gap-1 text-xs font-medium transition">${ICON_PLUS} ${_t('sp.addSetBtn')}</button>
          </section>`;
        }).join('')}

        <button type="button" onclick="openSportExercisePicker('add')"
          class="w-full py-3 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 flex items-center justify-center gap-1.5 text-xs font-semibold transition">
          ${ICON_PLUS} ${_t('sp.addExBtn')}
        </button>
      </div>`;
  } else if (d.type === 'cardio') {
    body = `
      <section class="bg-card border border-border rounded-3xl p-4 space-y-3">
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="text-[11px] text-zinc-400">${_t('sp.lblDistKm')}</label>
            <input type="number" inputmode="decimal" step="0.01" min="0" value="${d.distance}" oninput="sportDraftSet('distance', this.value === '' ? '' : Number(this.value))" class="${SPORT_INPUT} mt-1" />
          </div>
          <div>
            <label class="text-[11px] text-zinc-400">${_t('sp.lblTimeMin')}</label>
            <input type="number" inputmode="decimal" step="0.1" min="0" value="${d.duration}" oninput="sportDraftSet('duration', this.value === '' ? '' : Number(this.value))" class="${SPORT_INPUT} mt-1" />
          </div>
          <div>
            <label class="text-[11px] text-zinc-400">${_t('sp.lblAvgHrOpt')}</label>
            <input type="number" inputmode="numeric" min="0" value="${d.hr}" oninput="sportDraftSet('hr', this.value === '' ? '' : Number(this.value))" class="${SPORT_INPUT} mt-1" />
          </div>
          <div>
            <label class="text-[11px] text-zinc-400">${_t('sp.lblElevOpt')}</label>
            <input type="number" inputmode="numeric" min="0" value="${d.elev}" oninput="sportDraftSet('elev', this.value === '' ? '' : Number(this.value))" class="${SPORT_INPUT} mt-1" />
          </div>
        </div>
        <div class="bg-zinc-900/80 border border-border rounded-2xl px-3 py-2 flex items-center justify-between">
          <span class="text-[11px] text-zinc-400">${_t('sp.lblPaceSpeed')}</span>
          <span id="sport-live-pace" class="text-xs font-semibold text-cyan-400">—</span>
        </div>
      </section>`;
  } else {
    body = `
      <section class="bg-card border border-border rounded-3xl p-4">
        <label class="text-[11px] text-zinc-400">${_t('sp.lblDurMinShort')}</label>
        <input type="number" inputmode="numeric" min="0" value="${d.duration}" oninput="sportDraftSet('duration', this.value === '' ? '' : Number(this.value))" class="${SPORT_INPUT} mt-1" />
      </section>`;
  }

  return `
    ${isEdit ? renderWorkoutSummaryCard(getWorkouts().find(x => x.id === d.id)) : ''}
    <!-- Live-Trainings-Kopf mit Start/Pause & Stoppuhr -->
    <section class="bg-card border ${d.timerRunning ? 'border-cyan-500/50' : 'border-border'} rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <button onclick="closeWorkoutModalKeepDraft()" class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs text-zinc-300">
          ← ${isEdit ? _t('common.cancel') : _t('sp.backOverview')}
        </button>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="openSportVoiceDictationModal(false)" title="${sportEsc(_t('sp.dictateShortTitle'))}"
            class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs text-zinc-200 hover:text-white font-medium inline-flex items-center gap-1.5 transition">
            ${ICON_MIC}<span>${_t('sp.dictateShort')}</span>
          </button>
          ${!isEdit ? `
            <button onclick="openTemplatePickerModal()"
              class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs text-zinc-200 hover:text-white font-medium inline-flex items-center gap-1.5 transition">
              ${ICON_TEMPLATE}<span>${_t('sp.templateShort')}</span>
            </button>
          ` : `
            <button type="button" onclick="startWorkoutFromTemplate('${d.id}')" title="${sportEsc(_t('sp.copySessionTitle'))}" aria-label="${sportEsc(_t('sp.copySessionAria'))}"
              class="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs text-zinc-200 hover:text-white font-medium inline-flex items-center gap-1.5 transition">
              ${ICON_COPY}<span>${_t('sp.copyShort')}</span>
            </button>
          `}
        </div>
      </div>

      ${!isEdit && startClockStr ? `
        <div class="text-[11px] text-zinc-400 px-0.5">${_t('sp.startedAtHint', { t: startClockStr })}</div>
      ` : ''}

      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="text-[11px] text-zinc-400">${_t('sp.lblWorkoutName')}</label>
          <input type="text" value="${sportEsc(d.title)}" placeholder="${sportEsc(_t('sp.phWorkoutName'))}" oninput="sportDraftSet('title', this.value)" class="${SPORT_INPUT} mt-1" />
        </div>
        <div>
          <label class="text-[11px] text-zinc-400">${_t('sp.lblDate')}</label>
          <input type="date" value="${d.date}" onchange="sportDraftSet('date', this.value)" class="${SPORT_INPUT} mt-1" />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="text-[11px] text-zinc-400">${_t('sp.lblActivityBonus')}</label>
          <select onchange="sportSetActivity(this.value)" class="${SPORT_INPUT} mt-1">
            ${(state.sportHabits || []).map(sp => `<option value="${sp.id}" ${sp.id === d.activityId ? 'selected' : ''}>${sportEsc(sp.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="text-[11px] text-zinc-400">${_t('sp.lblManualDur')}</label>
          <input type="number" inputmode="numeric" min="0" value="${d.duration}" placeholder="${sportEsc(_t('sp.phAutoTimer'))}"
            oninput="sportDraftSet('duration', this.value === '' ? '' : Number(this.value))" class="${SPORT_INPUT} mt-1" />
        </div>
      </div>

      <div class="flex gap-1.5">
        ${typeBtn('strength', uiIcon('dumbbell', 'w-3.5 h-3.5'), _t('sp.typeStrength'))}${typeBtn('cardio', uiIcon('activity', 'w-3.5 h-3.5'), _t('sp.typeCardio'))}${typeBtn('other', uiIcon('zap', 'w-3.5 h-3.5'), _t('sp.typeOther'))}
      </div>

      ${d.type === 'strength' && (d.exercises || []).length > 0 ? (() => {
        const doneExCount = d.exercises.filter(ex => (ex.sets || []).length > 0 && (ex.sets || []).every(s => s.done)).length;
        return `
          <div id="sport-workout-overview" class="pt-2.5 border-t border-border space-y-2">
            <div class="flex items-center justify-between gap-2 text-[11px]">
              <span class="font-semibold text-zinc-200">${_t('sp.exInWorkout', { n: d.exercises.length })}</span>
              <span class="flex items-center gap-2">
                <span class="text-[10px] text-zinc-400">${_t('sp.doneCount', { d: doneExCount, t: d.exercises.length })}${sportOverviewSortMode ? '' : _t('sp.tapToJump')}</span>
                ${d.exercises.length > 1 ? `
                  <button type="button" onclick="toggleSportOverviewSort()" aria-pressed="${sportOverviewSortMode}"
                    class="px-2 py-1 rounded-lg text-[10px] font-semibold border transition ${sportOverviewSortMode ? 'bg-cyan-500 border-cyan-400 text-zinc-950' : 'bg-zinc-900 border-border text-zinc-300 hover:text-white'}">${sportOverviewSortMode ? _t('sp.doneBtn') : _t('sp.sortBtn')}</button>
                ` : ''}
              </span>
            </div>
            ${sportOverviewSortMode && d.exercises.length > 1 ? `
            <div id="sport-overview-sort-list" class="space-y-1.5">
              ${d.exercises.map((ex, i) => {
                const catInfo = muscleGroupInfo(ex.category);
                return `
                  <div data-sport-ex-idx="${i}" class="flex items-center gap-2 px-2 py-1.5 rounded-xl bg-zinc-900 border border-border transition-colors">
                    <button type="button" onpointerdown="startSportExerciseDrag(event, ${i})" style="touch-action:none"
                      title="${sportEsc(_t('sp.dragShort'))}" aria-label="${sportEsc(_t('sp.dragAria'))}"
                      class="w-9 h-8 shrink-0 flex items-center justify-center rounded-xl bg-zinc-950 hover:bg-cyan-500/20 border border-zinc-700 text-zinc-300 hover:text-cyan-300 cursor-grab active:cursor-grabbing select-none transition">${ICON_GRIP}</button>
                    <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${catInfo.color}"></span>
                    <span class="text-zinc-500 text-[11px] font-semibold">${i + 1}.</span>
                    <span class="flex-1 min-w-0 truncate text-xs font-medium text-zinc-200">${sportEsc(ex.name || _t('sp.exWord'))}</span>
                  </div>
                `;
              }).join('')}
            </div>
            ` : `
            <div class="flex flex-wrap gap-1.5">
              ${d.exercises.map((ex, i) => {
                const sets = ex.sets || [];
                const exDone = sets.filter(s => s.done).length;
                const allDone = sets.length > 0 && exDone === sets.length;
                const partial = exDone > 0 && !allDone;
                const catInfo = muscleGroupInfo(ex.category);
                return `
                  <button type="button" onclick="scrollToWorkoutExercise(${i})"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-medium border transition max-w-full ${
                      allDone
                        ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-300'
                        : (partial
                          ? 'bg-sky-500/15 border-sky-500/40 text-sky-200'
                          : 'bg-zinc-900 hover:bg-zinc-800 border-border text-zinc-200')
                    }">
                    <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${catInfo.color}"></span>
                    <span class="text-zinc-500 font-semibold">${i + 1}.</span>
                    <span class="truncate max-w-[140px]">${sportEsc(ex.name || _t('sp.exWord'))}</span>
                    <span class="text-[10px] shrink-0 ${allDone ? 'text-cyan-400 font-bold' : 'text-zinc-400'}">${allDone ? '✓' : `${exDone}/${sets.length}`}</span>
                  </button>
                `;
              }).join('')}
            </div>
            `}
          </div>
        `;
      })() : ''}
    </section>

    ${body}

    <!-- Notiz & Beenden -->
    <section class="bg-card border border-border rounded-3xl p-4 space-y-3">
      <div>
        <label class="text-[11px] text-zinc-400">${_t('sp.lblNotesOpt')}</label>
        <input type="text" value="${sportEsc(d.notes)}" placeholder="${sportEsc(_t('sp.phNotes'))}" oninput="sportDraftSet('notes', this.value)" class="${SPORT_INPUT} mt-1" />
      </div>

      <div class="flex gap-2">
        ${!isEdit ? `
          <button onclick="discardSavedWorkoutDraft()" class="px-3.5 py-3 rounded-2xl bg-zinc-900 hover:bg-rose-500/15 border border-border text-zinc-400 hover:text-rose-400 text-xs font-medium transition">${_t('sp.discardBtn')}</button>
        ` : `
          <button onclick="closeWorkoutModalKeepDraft()" class="px-3.5 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 text-xs font-medium transition">${_t('common.cancel')}</button>
        `}
        <button onclick="saveWorkout()"
          class="flex-1 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 transition">
          ${ICON_CHECK} <span>${isEdit ? _t('sp.saveChangesBtn') : _t('sp.finishSaveBtn')}</span>
        </button>
      </div>
    </section>
  `;
}

// ---------- TRAININGS-ZUSAMMENFASSUNG (Key Insights, persistiert in workout.summary) ----------
function computeWorkoutInsights(w, prHits) {
  const title = w.title || getActivityName(w.activityId) || 'Training';
  const out = { v: 1, prHits: Array.isArray(prHits) ? prHits.map(p => ({ exercise: p.exercise, label: p.label, deltaText: p.deltaText || '' })) : [] };
  const dur = Number(w.duration) || 0;
  const prev = getWorkouts()
    .filter(x => x.id !== w.id && x.type === w.type && x.date <= w.date && (x.date < w.date || String(x.id) < String(w.id)))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  ;
  const prevSame = prev.find(x => x.activityId === w.activityId) || prev[0] || null;
  const parts = [];
  const _t = typeof t === 'function' ? t : (k, p) => k;
  if (w.type === 'strength') {
    out.exCount = (w.exercises || []).length;
    out.sets = workoutSetCount(w);
    out.volKg = Math.round(workoutVolume(w));
    const mc = computeMuscleSetCounts([w]);
    out.muscles = Object.entries(mc).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
    parts.push(_t('sp.insStrength', { ex: out.exCount, sets: out.sets }) + (out.volKg > 0 ? _t('sp.insTotalVol', { v: out.volKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE')) }) : '') + (dur > 0 ? _t('sp.insInMin', { m: Math.round(dur) }) : ''));
    if (prevSame) {
      const pv = Math.round(workoutVolume(prevSame));
      if (pv > 0 && out.volKg > 0) {
        out.volDeltaPct = Math.round((out.volKg - pv) / pv * 100);
        out.prevDate = prevSame.date;
        parts.push(_t('sp.insVolDelta', { s: out.volDeltaPct >= 0 ? '+' : '', p: out.volDeltaPct, d: formatDisplayDate(prevSame.date) }));
      }
    }
    if (out.muscles.length) parts.push(_t('sp.insFocus', { m: out.muscles.slice(0, 3).map(([g]) => muscleGroupInfo(g).label).join(', ') }));
  } else if (w.type === 'cardio') {
    out.dist = Number(w.distance) || 0;
    parts.push(`${out.dist > 0 ? fmtNum(out.dist, 2) + ' km' : _t('sp.insCardio')}${dur > 0 ? _t('sp.insInMin', { m: Math.round(dur) }) : ''}`);
    if (out.dist > 0 && dur > 0) parts.push(`Pace ${fmtPace(dur / out.dist)}`);
    if (prevSame && Number(prevSame.distance) > 0 && out.dist > 0) {
      out.distDeltaPct = Math.round((out.dist - prevSame.distance) / prevSame.distance * 100);
      parts.push(_t('sp.insDistDelta', { s: out.distDeltaPct >= 0 ? '+' : '', p: out.distDeltaPct }));
    }
  } else {
    parts.push(dur > 0 ? `${Math.round(dur)} min ${title}` : title);
  }
  if (out.prHits.length) parts.push(_t(out.prHits.length === 1 ? 'sp.insNewPbOne' : 'sp.insNewPbMany', { n: out.prHits.length }));
  out.text = parts.join(' · ');
  return out;
}

function attachWorkoutSummary(w, prHits) {
  try { w.summary = computeWorkoutInsights(w, prHits); } catch (e) { /* Zusammenfassung ist optional */ }
}

// Kompakte Karte: direkt nach Abschluss und dauerhaft in Einzelansicht/Verlauf (ältere Workouts ohne gespeicherte Insights werden berechnet)
function renderWorkoutSummaryCard(w) {
  if (!w) return '';
  let sm = w.summary && typeof w.summary === 'object' ? w.summary : null;
  if (!sm) { try { sm = computeWorkoutInsights(w, []); } catch (e) { return ''; } }
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const chips = [];
  if (w.type === 'strength') {
    chips.push([_t('sp.cardExercises'), sm.exCount], [_t('sp.cardSets'), sm.sets], [_t('sp.cardVolume'), sm.volKg > 0 ? (sm.volKg >= 1000 ? fmtNum(sm.volKg / 1000, 1) + ' t' : sm.volKg + ' kg') : '—']);
  }
  if (Number(w.duration) > 0) chips.push([_t('sp.cardDuration'), Math.round(w.duration) + ' min']);
  const delta = sm.volDeltaPct !== undefined ? sm.volDeltaPct : sm.distDeltaPct;
  const deltaHtml = delta !== undefined
    ? `<span class="${delta >= 0 ? 'text-cyan-400' : 'text-cyan-400'} font-semibold">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)} % ${_t('sp.cardVsLast')}</span>` : '';
  return `
    <section class="rounded-2xl bg-zinc-900/80 border border-cyan-500/25 p-3 space-y-2" data-workout-summary="${sportEsc(String(w.id || ''))}">
      <div class="text-[11px] font-bold text-cyan-300">${_t('sp.cardSummary')}</div>
      ${chips.length ? `<div class="grid grid-cols-${Math.min(4, chips.length)} gap-1.5 text-center">
        ${chips.map(([l, v]) => `<div class="rounded-xl bg-zinc-950/70 border border-border py-1.5"><div class="text-[9px] text-zinc-400">${l}</div><div class="text-xs font-bold text-white">${sportEsc(String(v))}</div></div>`).join('')}
      </div>` : ''}
      ${deltaHtml ? `<div class="text-[11px]">${deltaHtml}</div>` : ''}
      ${(sm.muscles || []).length ? `<div class="flex flex-wrap gap-1">${sm.muscles.map(([g, n]) => `<span class="px-2 py-0.5 rounded-full bg-zinc-950 border border-border text-[10px] text-zinc-200">${sportEsc(muscleGroupInfo(g).label)} · ${n} S.</span>`).join('')}</div>` : ''}
      ${(sm.prHits || []).length ? `<div class="flex flex-wrap gap-1">${sm.prHits.map(p => `<span class="px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-[10px] font-semibold text-cyan-200 inline-flex items-center gap-1">${uiIcon('trophy', 'w-3 h-3')}<span>${sportEsc(p.exercise)} · ${sportEsc(p.label)}${p.deltaText ? ' (' + sportEsc(p.deltaText) + ')' : ''}</span></span>`).join('')}</div>` : ''}
      ${sm.text ? `<p class="text-[11px] text-zinc-300 leading-snug">${sportEsc(sm.text)}</p>` : ''}
    </section>`;
}

function openWorkoutSummaryModal(workout, prHits = []) {
  if (!workout) return;
  const stats = computeSportWeeklyGoalStats(workout.date);
  const title = workout.title || getActivityName(workout.activityId) || 'Training';
  const radius = 20;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - stats.pct / 100);
  const ringStroke = stats.goalReached ? '#22d3ee' : '#0ea5e9';

  const _t = typeof t === 'function' ? t : (k, p) => k;
  let kpisHtml = '';
  let extraHtml = '';

  if (workout.type === 'strength') {
    const setsCount = workoutSetCount(workout);
    const volKg = Math.round(workoutVolume(workout));
    const volLabel = volKg >= 1000 ? `${(volKg / 1000).toFixed(1).replace('.', ',')} t` : `${volKg.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} kg`;
    kpisHtml = `
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">${_t('sp.cardDuration')}</div>
          <div class="text-sm font-bold text-white mt-0.5">${workout.duration > 0 ? `${Math.round(workout.duration)} min` : '—'}</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">${_t('sp.cardSets')}</div>
          <div class="text-sm font-bold text-cyan-400 mt-0.5">${setsCount}</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">${_t('sp.cardVolume')}</div>
          <div class="text-sm font-bold text-sky-400 mt-0.5">${volKg > 0 ? volLabel : '—'}</div>
        </div>
      </div>
    `;
    const mCounts = computeMuscleSetCounts([workout]);
    const topM = Object.entries(mCounts).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (topM.length > 0) {
      extraHtml += `
        <div class="flex flex-wrap gap-1.5">
          ${topM.map(([g, n]) => `
            <span class="px-2.5 py-1 rounded-full bg-zinc-900 border border-border text-[11px] font-medium text-zinc-200">
              ${sportEsc(muscleGroupInfo(g).label)} <span class="text-zinc-400">${n} S.</span>
            </span>
          `).join('')}
        </div>
      `;
    }
  } else if (workout.type === 'cardio') {
    const dist = Number(workout.distance) || 0;
    const dur = Number(workout.duration) || 0;
    const paceStr = (dist > 0 && dur > 0) ? fmtPace(dur / dist) : '—';
    const estKcal = estimateCardioKcal(title, dur, dist);
    kpisHtml = `
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">${_t('sp.runDist')}</div>
          <div class="text-sm font-bold text-cyan-400 mt-0.5">${dist > 0 ? `${fmtNum(dist, 2)} km` : '—'}</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">${_t('sp.cardTime')}</div>
          <div class="text-sm font-bold text-white mt-0.5">${dur > 0 ? `${Math.round(dur)} min` : '—'}</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">${paceStr !== '—' ? 'Pace' : _t('sp.cardBurn')}</div>
          <div class="text-sm font-bold text-sky-400 mt-0.5">${paceStr !== '—' ? paceStr : (estKcal > 0 ? `~${estKcal} kcal` : '—')}</div>
        </div>
      </div>
    `;
  } else {
    const dur = Number(workout.duration) || 0;
    const estKcal = estimateCardioKcal(title, dur, 0);
    kpisHtml = `
      <div class="grid grid-cols-2 gap-2 text-center">
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">${_t('sp.cardDuration')}</div>
          <div class="text-sm font-bold text-cyan-400 mt-0.5">${dur > 0 ? `${Math.round(dur)} min` : '—'}</div>
        </div>
        <div class="rounded-2xl bg-zinc-900/90 border border-border p-2.5">
          <div class="text-[10px] text-zinc-400">${_t('sp.cardEstBurn')}</div>
          <div class="text-sm font-bold text-sky-400 mt-0.5">${estKcal > 0 ? `~${estKcal.toLocaleString((typeof getAppLocale === 'function' ? getAppLocale() : 'de-DE'))} kcal` : '—'}</div>
        </div>
      </div>
    `;
  }

  const prHtml = Array.isArray(prHits) && prHits.length > 0 ? `
    <div class="rounded-2xl bg-cyan-500/10 border border-cyan-500/35 p-3 space-y-1.5">
      <div class="text-xs font-bold text-cyan-300 inline-flex items-center gap-1.5">
        ${typeof uiIcon === 'function' ? uiIcon('trophy', 'w-3.5 h-3.5 shrink-0') : ''}
        <span>${_t(prHits.length === 1 ? 'sp.sumPrBrokenOne' : 'sp.sumPrBrokenMany', { n: prHits.length })}</span>
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${prHits.map(p => `
          <span class="px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-[11px] font-semibold text-cyan-200">
            ${sportEsc(p.exercise)} · ${sportEsc(p.label)}${p.deltaText ? ` (${sportEsc(p.deltaText)})` : ''}
          </span>
        `).join('')}
      </div>
    </div>
  ` : '';

  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[10px] font-bold">
            ${_t('sp.sumDoneBadge')}
          </span>
          <h3 class="text-base font-bold text-white mt-1.5">${sportEsc(title)}</h3>
          <p class="text-[11px] text-zinc-400">${formatDisplayDate(workout.date)}</p>
        </div>
        <button type="button" onclick="closeModal()" aria-label="${sportEsc(_t('sp.close'))}" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      ${kpisHtml}
      ${prHtml}
      ${extraHtml}
      ${renderWorkoutSummaryCard(workout)}

      <!-- Aktualisiertes Wochenziel & Streak -->
      <div class="rounded-2xl bg-zinc-900/75 border ${stats.goalReached ? 'border-cyan-500/40' : 'border-border'} p-3 flex items-center gap-3">
        <div class="relative w-12 h-12 shrink-0 flex items-center justify-center">
          <svg class="w-12 h-12 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="${radius}" fill="none" stroke="currentColor" stroke-width="4.5" class="text-zinc-800" />
            <circle cx="24" cy="24" r="${radius}" fill="none" stroke="${ringStroke}" stroke-width="4.5" stroke-linecap="round"
              stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" />
          </svg>
          <span class="absolute text-xs font-bold ${stats.goalReached ? 'text-cyan-400' : 'text-white'} tabular-nums">${stats.doneThisWeek}/${stats.goal}</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-xs font-semibold ${stats.goalReached ? 'text-cyan-400' : 'text-white'}">
            ${stats.goalReached ? _t('sp.sumGoalDone') : _t(stats.remaining === 1 ? 'sp.sumGoalRemOne' : 'sp.sumGoalRemMany', { n: stats.remaining })}
          </div>
          <div class="text-[11px] text-zinc-400 mt-0.5">
            ${stats.currentStreak > 0 ? `${_t(stats.currentStreak === 1 ? 'sp.wkGoalStreakOne' : 'sp.wkGoalStreakMany', { n: stats.currentStreak })} · ` : ''}${_t('sp.sumKcalBonus')}
          </div>
        </div>
      </div>

      <button type="button" onclick="closeModal()"
        class="w-full py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold text-xs transition">
        ${_t('sp.done')}
      </button>
    </div>
  `);
}

function saveWorkout() {
  const d = sportDraft;
  if (!d) return;
  if (!d.date) return alert(typeof t === 'function' ? t('sp.errNoDate') : 'Bitte ein Datum wählen.');
  if (!d.activityId) return alert(typeof t === 'function' ? t('sp.errNoActivity') : 'Bitte zuerst unter Habits eine Aktivität anlegen.');

  let dur = Number(d.duration) || 0;
  if (!dur) {
    const totalMs = getDraftElapsedMs(d);
    if (totalMs >= 30000) {
      dur = Math.max(1, Math.round(totalMs / 60000));
    }
  }

  const w = {
    id: d.id || 'wo_' + Date.now(),
    date: d.date,
    activityId: d.activityId,
    type: d.type,
    duration: dur,
    notes: (d.notes || '').trim()
  };
  if (d.source) w.source = d.source;
  if (d.title && d.title.trim()) w.title = d.title.trim();

  if (d.type === 'strength') {
    w.exercises = d.exercises
      .map(ex => {
        const c = canonicalizeExercise(ex.name, ex.category);
        return {
          name: c.name,
          category: c.category,
          sets: (ex.sets || [])
            .filter(s => Number(s.reps) > 0 || Number(s.sec) > 0)
            .map(s => {
              const out = { kg: Number(s.kg) || 0, reps: ex.timed ? 0 : (Number(s.reps) || 0) };
              if (Number(s.sec) > 0) out.sec = Number(s.sec);
              if (s.t) out.t = s.t;
              return out;
            })
        };
      })
      .filter(ex => ex.name && ex.sets.length > 0);
    if (w.exercises.length === 0) return alert(typeof t === 'function' ? t('sp.errNoExSet') : 'Bitte mindestens eine Übung mit einem gültigen Satz (Wdh. oder Sek. > 0) erfassen.');
  } else if (d.type === 'cardio') {
    w.distance = Number(d.distance) || 0;
    w.hr = Number(d.hr) || 0;
    w.elev = Number(d.elev) || 0;
    if (!(w.distance > 0) && !(w.duration > 0)) return alert(typeof t === 'function' ? t('sp.errNoDistTime') : 'Bitte Distanz oder Zeit angeben.');
  } else if (!(w.duration > 0) && !w.notes) {
    return alert(typeof t === 'function' ? t('sp.errNoDurNote') : 'Bitte Dauer oder Notiz angeben.');
  }

  // Neue PRs dieses Trainings vor dem Speichern ermitteln
  const savedPrHits = [];
  if (w.type === 'strength' && Array.isArray(w.exercises)) {
    w.exercises.forEach(ex => {
      const hist = getExerciseHistoricalPrs(ex.name, w.id);
      const isTimedEx = ex.sets.every(x => Number(x.sec) > 0 && !(Number(x.reps) > 0));
      let bestPr = null;
      ex.sets.forEach(s => {
        const hit = detectLiveSetPr({ timed: isTimedEx }, { ...s, done: true }, hist);
        if (hit && !bestPr) bestPr = hit;
      });
      if (bestPr) {
        savedPrHits.push({ exercise: ex.name, label: bestPr.label, deltaText: bestPr.deltaText });
      }
    });
  }

  attachWorkoutSummary(w, savedPrHits);
  const list = getWorkouts();
  const idx = list.findIndex(x => x.id === w.id);
  const wasNewWorkout = idx < 0;
  if (idx >= 0) {
    list[idx] = w;
  } else {
    list.push(w);
  }

  if (typeof saSyncWorkout === 'function') saSyncWorkout(w);

  stopSportRestTimer();
  clearSportDraftLocal();
  saveState();
  closeModal();
  sportDraft = null;
  sportLiveOpen = false;
  sportPickerState = null;
  render();
  if (wasNewWorkout) {
    openWorkoutSummaryModal(w, savedPrHits);
  } else if (savedPrHits.length > 0 && typeof showToast === 'function') {
    showToast(typeof t === 'function' ? t('sp.woUpdatedPr', { n: savedPrHits.length, u: savedPrHits.length === 1 ? 'PR' : 'PRs' }) : `Workout aktualisiert · ${savedPrHits.length} ${savedPrHits.length === 1 ? 'PR' : 'PRs'}`);
  }
}

function deleteWorkout(id) {
  const w = getWorkouts().find(x => x.id === id);
  if (!w) return;
  const _t = typeof t === 'function' ? t : (k, p) => k;
  showConfirmDialog({
    title: _t('sp.delTitle'),
    message: _t('sp.delMsg'),
    detail: `${w.title || getActivityName(w.activityId) || _t('sp.session')} · ${formatDisplayDate(w.date)}`,
    confirmLabel: _t('sp.delete'), cancelLabel: _t('sp.keep'), icon: uiIcon('trash', 'w-6 h-6 text-rose-400'), danger: true,
    onConfirm: () => {
      state.workouts = getWorkouts().filter(x => x.id !== id);
      if (typeof saReverseWorkout === 'function') saReverseWorkout(id);
      if (typeof markDeletedId === 'function') markDeletedId(id);
      saveState();
      render();
    }
  });
}

// ---------- SPRACHDIKTAT FÜR TRAINING (ÜBUNGEN, SÄTZE, GEWICHTE, WDH.) ----------
let sportVoiceRec = null;
let sportVoiceActive = false;
let sportVoiceFinalText = '';
let sportVoiceInterimText = '';
let sportVoiceMediaRecorder = null;
let sportVoiceAudioStream = null;
let sportVoiceAudioChunks = [];
let sportVoiceAudioBase64 = null;
let sportVoiceAudioMime = null;
let sportVoiceTimer = null;
let sportVoiceSeconds = 0;
let sportVoiceAbortController = null;

function stopSportVoiceStreamOnly() {
  clearInterval(sportVoiceTimer);
  sportVoiceTimer = null;
  sportVoiceActive = false;
  if (sportVoiceRec) {
    try {
      sportVoiceRec.onresult = null;
      sportVoiceRec.onend = null;
      sportVoiceRec.onerror = null;
      sportVoiceRec.abort();
    } catch (e) {}
    sportVoiceRec = null;
  }
  if (sportVoiceMediaRecorder && sportVoiceMediaRecorder.state !== 'inactive') {
    try { sportVoiceMediaRecorder.onstop = null; sportVoiceMediaRecorder.stop(); } catch (e) {}
  }
  sportVoiceMediaRecorder = null;
  if (sportVoiceAudioStream) {
    sportVoiceAudioStream.getTracks().forEach(t => t.stop());
    sportVoiceAudioStream = null;
  }
  if (sportVoiceAbortController) {
    try { sportVoiceAbortController.abort(); } catch (e) {}
    sportVoiceAbortController = null;
  }
}

function resetSportVoiceBtnUi() {
  const btn = document.getElementById('sportVoiceMicBtn');
  if (!btn) return;
  btn.className = 'w-full py-3 px-4 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-sm flex items-center justify-center gap-2 transition';
  btn.innerHTML = `${uiIcon('mic', 'w-4 h-4')}<span>${_spT('sp.voiceStartRec')}</span>`;
}

function startSportVoiceRecUi(statusMsg) {
  sportVoiceSeconds = 0;
  const btn = document.getElementById('sportVoiceMicBtn');
  const statusEl = document.getElementById('sportVoiceStatus');
  if (btn) {
    btn.className = 'w-full py-3 px-4 rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-semibold text-sm flex items-center justify-center gap-2 animate-pulse transition';
    btn.innerHTML = `${uiIcon('stop', 'w-4 h-4')}<span id="sportVoiceTimerLbl">Stopp &amp; Auswerten (00:00)</span>`;
  }
  if (statusEl) {
    statusEl.textContent = statusMsg;
    statusEl.className = 'text-xs text-cyan-300';
  }
  clearInterval(sportVoiceTimer);
  sportVoiceTimer = setInterval(() => {
    sportVoiceSeconds++;
    const mm = String(Math.floor(sportVoiceSeconds / 60)).padStart(2, '0');
    const ss = String(sportVoiceSeconds % 60).padStart(2, '0');
    const lbl = document.getElementById('sportVoiceTimerLbl');
    if (lbl) lbl.textContent = `Stopp & Auswerten (${mm}:${ss})`;
  }, 1000);
}

function openSportVoiceDictationModal(startNewIfNeeded = false) {
  stopSportVoiceStreamOnly();
  sportVoiceFinalText = '';
  sportVoiceInterimText = '';
  sportVoiceAudioBase64 = null;
  sportVoiceAudioMime = null;

  if (startNewIfNeeded && !sportDraft) {
    openWorkoutModal();
  }

  const curExNames = (sportDraft?.exercises || []).map(e => e.name).filter(Boolean);
  openModal(`
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-white inline-flex items-center gap-2">${uiIcon('mic', 'w-4 h-4 text-sky-400')}<span>${_spT('sp.voiceModalTitle')}</span></h3>
          <p class="text-[11px] text-zinc-400">${_spT('sp.voiceModalSub')}</p>
        </div>
        <button type="button" onclick="stopSportVoiceStreamOnly(); closeModal();" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>

      <button type="button" id="sportVoiceMicBtn" onclick="toggleSportVoiceRecording()"
        class="w-full py-3 px-4 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-sm flex items-center justify-center gap-2 transition">
        ${uiIcon('mic', 'w-4 h-4')}<span>Aufnahme starten</span>
      </button>

      <div class="space-y-1.5">
        <label class="text-[11px] text-zinc-400">${_spT('sp.voiceTextLabel')}</label>
        <textarea id="sportVoiceTextInput" rows="3"
          placeholder="${sportEsc(_spT('sp.voicePlaceholder'))}"
          class="w-full px-3 py-2.5 rounded-2xl bg-zinc-950 border border-border text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-sky-400"></textarea>
      </div>

      ${curExNames.length > 0 ? `
        <div class="text-[10px] text-zinc-400 bg-zinc-900/70 border border-border rounded-xl px-2.5 py-2">
          ${_spT('sp.voiceCurrentEx')} <span class="text-zinc-200">${sportEsc(curExNames.join(', '))}</span>
          <span class="block text-zinc-500 mt-0.5">${_spT('sp.voiceCurrentExHint')}</span>
        </div>
      ` : ''}

      <div id="sportVoiceStatus" class="text-xs text-zinc-400">${_spT('sp.voiceStatusInit')}</div>

      ${typeof renderGeminiKeyGuideTrigger === 'function' ? `
        <div class="flex items-center justify-between gap-2 pt-0.5">
          ${renderGeminiKeyGuideTrigger(typeof hasSavedGeminiKey === 'function' && hasSavedGeminiKey() ? _spT('sp.voiceGeminiActive') : _spT('sp.voiceGeminiOpt'))}
        </div>
      ` : ''}

      <div class="flex gap-2">
        <button type="button" onclick="stopSportVoiceStreamOnly(); closeModal();"
          class="px-4 py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-zinc-300 text-xs font-semibold transition">
          ${_spT('common.cancel')}
        </button>
        <button type="button" id="sportVoiceAnalyzeBtn" onclick="analyzeSportVoiceDictation()"
          class="flex-1 py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition">
          ${uiIcon('sparkles', 'w-3.5 h-3.5')}<span>${_spT('sp.voiceDetectBtn')}</span>
        </button>
      </div>
    </div>
  `);
}

async function startSportVoiceAudioFallback() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error(_spT('sp.voiceMicUnsupported'));
  }
  sportVoiceAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = typeof pickSupportedAudioMime === 'function' ? pickSupportedAudioMime() : '';
  sportVoiceAudioChunks = [];
  const opts = mime ? { mimeType: mime, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 };
  try {
    sportVoiceMediaRecorder = new MediaRecorder(sportVoiceAudioStream, opts);
  } catch (e) {
    sportVoiceMediaRecorder = mime ? new MediaRecorder(sportVoiceAudioStream, { mimeType: mime }) : new MediaRecorder(sportVoiceAudioStream);
  }
  sportVoiceMediaRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) sportVoiceAudioChunks.push(ev.data);
  };
  sportVoiceMediaRecorder.onstop = async () => {
    const actualMime = (sportVoiceMediaRecorder && sportVoiceMediaRecorder.mimeType) || mime || 'audio/webm';
    if (sportVoiceAudioStream) {
      sportVoiceAudioStream.getTracks().forEach(t => t.stop());
      sportVoiceAudioStream = null;
    }
    sportVoiceMediaRecorder = null;
    clearInterval(sportVoiceTimer);
    sportVoiceTimer = null;
    resetSportVoiceBtnUi();
    const blob = new Blob(sportVoiceAudioChunks, { type: actualMime });
    if (!blob.size) return;
    sportVoiceAudioBase64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || '').split(',')[1] || '');
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    sportVoiceAudioMime = actualMime.split(';')[0];
    analyzeSportVoiceDictation();
  };
  sportVoiceMediaRecorder.start();
  startSportVoiceRecUi(_spT('sp.voiceRecRunning'));
}

async function toggleSportVoiceRecording() {
  const statusEl = document.getElementById('sportVoiceStatus');

  if (sportVoiceActive && sportVoiceRec) {
    sportVoiceActive = false;
    clearInterval(sportVoiceTimer);
    sportVoiceTimer = null;
    try { sportVoiceRec.stop(); } catch (e) {}
    sportVoiceRec = null;
    resetSportVoiceBtnUi();
    const captured = `${sportVoiceFinalText} ${sportVoiceInterimText}`.trim();
    const inp = document.getElementById('sportVoiceTextInput');
    if (inp && captured) inp.value = captured;
    if ((inp?.value || captured).trim()) {
      analyzeSportVoiceDictation();
    }
    return;
  }

  if (sportVoiceMediaRecorder && sportVoiceMediaRecorder.state === 'recording') {
    sportVoiceMediaRecorder.stop();
    return;
  }

  sportVoiceAudioBase64 = null;
  sportVoiceAudioMime = null;

  const SpeechRec = typeof getSpeechRecognitionCtor === 'function' ? getSpeechRecognitionCtor() : null;
  if (SpeechRec) {
    try {
      const existing = (document.getElementById('sportVoiceTextInput')?.value || '').trim();
      sportVoiceFinalText = existing ? existing + ' ' : '';
      sportVoiceInterimText = '';
      const rec = new SpeechRec();
      rec.lang = (typeof appLang !== 'undefined' && appLang === 'es') ? 'es-ES' : 'de-DE';
      rec.continuous = true;
      rec.interimResults = true;
      sportVoiceRec = rec;
      sportVoiceActive = true;

      rec.onresult = (ev) => {
        let fin = existing ? existing + ' ' : '';
        let interim = '';
        for (let i = 0; i < ev.results.length; i++) {
          const t = ev.results[i][0]?.transcript || '';
          if (ev.results[i].isFinal) fin += t + ' ';
          else interim += t;
        }
        sportVoiceFinalText = fin.trim();
        sportVoiceInterimText = interim.trim();
        const combined = `${sportVoiceFinalText} ${sportVoiceInterimText}`.trim();
        const inp = document.getElementById('sportVoiceTextInput');
        if (inp) inp.value = combined;
      };

      rec.onerror = async (ev) => {
        const code = ev?.error || '';
        if (code === 'aborted' || code === 'no-speech') return;
        stopSportVoiceStreamOnly();
        try {
          await startSportVoiceAudioFallback();
        } catch (fallbackErr) {
          resetSportVoiceBtnUi();
          if (statusEl) {
            statusEl.textContent = `Mikrofon-Fehler: ${fallbackErr.message || fallbackErr}`;
            statusEl.className = 'text-xs text-rose-400';
          }
        }
      };

      rec.onend = () => {
        if (!sportVoiceActive) return;
        sportVoiceActive = false;
        clearInterval(sportVoiceTimer);
        sportVoiceTimer = null;
        sportVoiceRec = null;
        resetSportVoiceBtnUi();
      };

      rec.start();
      startSportVoiceRecUi('🔴 Hört live zu… Sprich z. B. „Bankdrücken 80 Kilo, 10, 9, 8 Wiederholungen“.');
      return;
    } catch (e) {
      stopSportVoiceStreamOnly();
    }
  }

  try {
    await startSportVoiceAudioFallback();
  } catch (err) {
    stopSportVoiceStreamOnly();
    resetSportVoiceBtnUi();
    if (statusEl) {
      statusEl.textContent = `Mikrofon-Fehler: ${err.message || err}`;
      statusEl.className = 'text-xs text-rose-400';
    }
  }
}

function parseWorkoutTextLocally(rawText) {
  const clean = String(rawText || '').trim();
  if (!clean) return null;
  const segments = clean
    .split(/(?:\.|;|\n|\bdanach\b|\bdann\b|\baußerdem\b|\bzum schluss\b)/i)
    .map(s => s.trim())
    .filter(s => s.length >= 3);

  const exercises = [];
  const catalogNames = getAllCatalogExercises().map(x => x.name).sort((a, b) => b.length - a.length);
  const aliasKeys = Object.keys(EXERCISE_ALIASES).sort((a, b) => b.length - a.length);

  segments.forEach(seg => {
    const low = seg.toLowerCase();
    let matchedName = '';
    for (const cName of catalogNames) {
      if (low.includes(cName.toLowerCase())) { matchedName = cName; break; }
    }
    if (!matchedName) {
      for (const aKey of aliasKeys) {
        if (low.includes(aKey)) { matchedName = EXERCISE_ALIASES[aKey].name; break; }
      }
    }
    if (!matchedName) {
      const m = seg.match(/^([a-zA-ZäöüÄÖÜß\- ]{3,32}?)(?=\s+\d|\s+mit\s+\d)/);
      if (m) matchedName = m[1].trim();
    }
    if (!matchedName) return;

    const canon = canonicalizeExercise(matchedName, 'Other');
    const kgMatch = seg.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|kilo|kilogramm)\b/i);
    const kg = kgMatch ? Number(kgMatch[1].replace(',', '.')) : 0;
    const setType = /aufwärm|warm[\s-]?up/i.test(seg) ? 'w' : (/drop[\s-]?set|reduktion/i.test(seg) ? 'd' : '');
    const secMatches = [...seg.matchAll(/(\d+)\s*(?:sek(?:unden)?|s)\b/gi)].map(m => Number(m[1]));

    const sets = [];
    if (secMatches.length > 0) {
      secMatches.forEach(sec => {
        if (sec > 0) sets.push({ kg, reps: 0, sec, t: setType });
      });
    } else {
      const multMatch = seg.match(/(\d+)\s*(?:x|×|mal|sätze?(?:\s*(?:à|a|je|mit))?)\s*(\d+)/i);
      if (multMatch) {
        const count = Math.min(12, Math.max(1, Number(multMatch[1])));
        const reps = Number(multMatch[2]);
        for (let k = 0; k < count; k++) sets.push({ kg, reps, sec: 0, t: setType });
      } else {
        const cleanedForReps = seg
          .replace(/(\d+(?:[.,]\d+)?)\s*(?:kg|kilo|kilogramm)\b/gi, '')
          .replace(/\b\d+\s*sätze?\b/gi, '');
        const nums = [...cleanedForReps.matchAll(/\b(\d{1,3})\b/g)].map(m => Number(m[1])).filter(n => n > 0 && n <= 200);
        nums.forEach(reps => sets.push({ kg, reps, sec: 0, t: setType }));
      }
    }

    if (sets.length > 0) {
      exercises.push({
        name: canon.name,
        category: canon.category,
        timed: secMatches.length > 0,
        sets
      });
    }
  });

  if (!exercises.length) return null;
  return { workoutType: 'strength', exercises };
}

function applyVoiceWorkoutResult(parsed) {
  if (!parsed || typeof parsed !== 'object') return { exCount: 0, setCount: 0 };
  if (!sportDraft) {
    openWorkoutModal();
  }
  const d = sportDraft;

  if (parsed.workoutTitle && !d.title) {
    d.title = String(parsed.workoutTitle).trim();
  }
  if (parsed.notes && String(parsed.notes).trim()) {
    const note = String(parsed.notes).trim();
    d.notes = d.notes ? `${d.notes} · ${note}` : note;
  }
  if (Number(parsed.duration) > 0 && !Number(d.duration)) {
    d.duration = Math.round(Number(parsed.duration));
  }

  let addedExercises = 0;
  let addedSets = 0;

  if (parsed.workoutType === 'cardio' && (!(parsed.exercises && parsed.exercises.length))) {
    d.type = 'cardio';
    if (Number(parsed.distance) > 0) d.distance = Math.round(Number(parsed.distance) * 100) / 100;
    if (Number(parsed.hr) > 0) d.hr = Math.round(Number(parsed.hr));
    if (Number(parsed.elev) > 0) d.elev = Math.round(Number(parsed.elev));
    saveSportDraftLocal();
    render();
    return { exCount: 0, setCount: 0, cardio: true };
  }

  const incoming = Array.isArray(parsed.exercises) ? parsed.exercises : [];
  if (incoming.length > 0) {
    d.type = 'strength';
    if (!Array.isArray(d.exercises)) d.exercises = [];

    incoming.forEach(rawEx => {
      const canon = canonicalizeExercise(rawEx?.name, rawEx?.category);
      if (!canon.name) return;
      const rawSets = Array.isArray(rawEx.sets) ? rawEx.sets : [];
      const cleanSets = rawSets
        .map(s => {
          const kg = Math.max(0, Math.round((Number(s?.kg) || 0) * 100) / 100);
          const reps = Math.max(0, Math.round(Number(s?.reps) || 0));
          const sec = Math.max(0, Math.round(Number(s?.sec) || 0));
          const t = s?.t === 'w' || s?.t === 'd' ? s.t : '';
          return { kg, reps, sec, t };
        })
        .filter(s => s.reps > 0 || s.sec > 0);
      if (!cleanSets.length) return;

      const isTimed = Boolean(rawEx.timed) || (cleanSets.some(s => s.sec > 0) && cleanSets.every(s => s.reps === 0));
      const existingEx = d.exercises.find(e => canonicalizeExercise(e.name, e.category).name.toLowerCase() === canon.name.toLowerCase());

      if (existingEx) {
        if (isTimed) existingEx.timed = true;
        if (existingEx.category === 'Other' && canon.category !== 'Other') existingEx.category = canon.category;
        let pendingIdx = 0;
        cleanSets.forEach(ns => {
          const slotIdx = existingEx.sets.findIndex((es, idx) => idx >= pendingIdx && !es.done);
          const builtSet = {
            kg: ns.kg > 0 ? ns.kg : '',
            reps: isTimed ? '' : ns.reps,
            sec: isTimed ? ns.sec : (ns.sec > 0 ? ns.sec : ''),
            t: ns.t,
            done: true
          };
          if (slotIdx >= 0) {
            existingEx.sets[slotIdx] = builtSet;
            pendingIdx = slotIdx + 1;
          } else {
            existingEx.sets.push(builtSet);
          }
          addedSets++;
        });
      } else {
        const prevMeta = lastSetsFor(canon.name, d.id);
        const resolvedCat = canon.category !== 'Other' ? canon.category : (prevMeta ? prevMeta.category : 'Other');
        d.exercises.push({
          name: canon.name,
          category: resolvedCat,
          timed: isTimed,
          sets: cleanSets.map(ns => ({
            kg: ns.kg > 0 ? ns.kg : '',
            reps: isTimed ? '' : ns.reps,
            sec: isTimed ? ns.sec : (ns.sec > 0 ? ns.sec : ''),
            t: ns.t,
            done: true
          }))
        });
        addedExercises++;
        addedSets += cleanSets.length;
      }
    });
  }

  if ((addedSets > 0 || addedExercises > 0) && !d.id && !d.timerRunning && !d.firstStartedAt) {
    const now = Date.now();
    d.firstStartedAt = now;
    d.timerRunning = true;
    d.timerStartedAt = now;
  }

  saveSportDraftLocal();
  render();
  return { exCount: addedExercises, setCount: addedSets };
}

async function analyzeSportVoiceDictation() {
  const inp = document.getElementById('sportVoiceTextInput');
  const statusEl = document.getElementById('sportVoiceStatus');
  const btn = document.getElementById('sportVoiceAnalyzeBtn');

  if (sportVoiceActive && sportVoiceRec) {
    sportVoiceActive = false;
    clearInterval(sportVoiceTimer);
    sportVoiceTimer = null;
    try { sportVoiceRec.stop(); } catch (e) {}
    sportVoiceRec = null;
    resetSportVoiceBtnUi();
    const captured = `${sportVoiceFinalText} ${sportVoiceInterimText}`.trim();
    if (inp && captured && !inp.value.trim()) inp.value = captured;
  }

  const spokenText = (inp?.value || '').trim();
  if (!spokenText && !sportVoiceAudioBase64) {
    if (statusEl) {
      statusEl.textContent = typeof t === 'function' ? t('sp.voiceEmpty') : 'Bitte zuerst einsprechen oder deine Übungen eintippen.';
      statusEl.className = 'text-xs text-rose-400';
    }
    return;
  }

  const apiKey = (typeof GEMINI_KEY_STORAGE !== 'undefined' ? (localStorage.getItem(GEMINI_KEY_STORAGE) || '') : '').trim();

  // Offline oder ohne Gemini Key -> lokaler Sofort-Parser für Textdiktat
  if ((!apiKey || (typeof navigator !== 'undefined' && navigator.onLine === false)) && spokenText) {
    const localParsed = parseWorkoutTextLocally(spokenText);
    if (localParsed) {
      const res = applyVoiceWorkoutResult(localParsed);
      stopSportVoiceStreamOnly();
      closeModal();
      if (typeof showToast === 'function') {
        showToast(typeof t === 'function' ? t('sp.voiceApplied', { n: res.setCount }) : `🎙️ ${res.setCount} Satz/Sätze direkt ins Training übernommen`);
      }
      return;
    }
    if (statusEl) {
      statusEl.textContent = !apiKey
        ? (typeof t === 'function' ? t('sp.voiceNeedKey') : 'Für komplexe Spracheingaben bitte deinen Gemini API Key (unter KI-Analyse) hinterlegen.')
        : (typeof t === 'function' ? t('sp.voiceOfflineFail') : 'Offline nicht eindeutig erkannt – z. B. „Bankdrücken 80kg 3x10“ versuchen.');
      statusEl.className = 'text-xs text-cyan-300';
    }
    return;
  }

  if (!apiKey) {
    if (statusEl) {
      statusEl.textContent = typeof t === 'function' ? t('sp.voiceNeedKeyFood') : 'Bitte zuerst deinen Gemini API Key (unter Food → KI-Analyse) speichern.';
      statusEl.className = 'text-xs text-rose-400';
    }
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = typeof t === 'function' ? t('sp.voiceAnalyzing') : '⏳ KI erkennt Sätze…';
  }
  if (statusEl) {
    statusEl.textContent = typeof t === 'function' ? t('sp.voiceParsing') : '⚡ Werte Übungen, Gewichte & Wiederholungen aus…';
    statusEl.className = 'text-xs text-zinc-300';
  }

  const activeExList = (sportDraft?.exercises || []).map(e => e.name).filter(Boolean).join(', ');
  const catalogSample = EXERCISE_CATALOG.map(c => c.name).slice(0, 60).join(', ');
  const promptText = `Du bist ein präziser Trainings-Logger für eine Kraft- und Ausdauer-App.
Extrahiere alle diktierten Übungen, Sätze, Gewichte (in kg, 0 für Bodyweight/Eigengewicht), Wiederholungen (reps) oder Haltezeiten in Sekunden (sec) sowie Satztypen ("w" für Aufwärmsatz/Warmup, "d" für Dropset, "" für normal).
Regeln:
- Bei "3 Sätze à 10 Wiederholungen mit 80 Kilo" erzeuge 3 einzelne Einträge in "sets".
- Bei "10, 9 und 8 Wiederholungen mit 80 Kilo" erzeuge 3 Einträge in "sets" mit je kg=80 und reps=10, 9, 8.
- Nutze bevorzugt passende Übungsnamen aus dem aktuellen Training (${activeExList || 'noch leer'}) oder aus dem Katalog: ${catalogSample}.
- Ordne "category" immer einem dieser Werte zu: Back, Chest, Legs, Shoulders, Triceps, Biceps, Abs, Other.
- Bei Ausdauer (Laufen, Radfahren, Distanz in km) setze workoutType="cardio" mit distance, duration, hr, elev.
${spokenText ? `Diktierter Text: "${spokenText}"` : 'Analysiere die angehängte Sprachaufnahme.'}`;

  const parts = [{ text: promptText }];
  if (sportVoiceAudioBase64) {
    parts.push({
      inlineData: {
        mimeType: sportVoiceAudioMime || 'audio/webm',
        data: sportVoiceAudioBase64
      }
    });
  }

  const requestBody = JSON.stringify({
    contents: [{ parts }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object',
        properties: {
          workoutTitle: { type: 'string' },
          workoutType: { type: 'string' },
          duration: { type: 'number' },
          distance: { type: 'number' },
          hr: { type: 'number' },
          elev: { type: 'number' },
          notes: { type: 'string' },
          exercises: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                category: { type: 'string' },
                timed: { type: 'boolean' },
                sets: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      kg: { type: 'number' },
                      reps: { type: 'number' },
                      sec: { type: 'number' },
                      t: { type: 'string' }
                    },
                    required: ['kg', 'reps']
                  }
                }
              },
              required: ['name', 'category', 'sets']
            }
          }
        },
        required: ['workoutType', 'exercises']
      }
    }
  });

  const timeoutMs = typeof GEMINI_FETCH_TIMEOUT_MS !== 'undefined' ? GEMINI_FETCH_TIMEOUT_MS : 25000;

  try {
    const controller = new AbortController();
    sportVoiceAbortController = controller;
    let res;
    try {
      res = await aiGenerate({
        parts,
        jsonMode: true,
        responseJsonSchema: JSON.parse(requestBody).generationConfig.responseJsonSchema,
        temperature: 0.1,
        maxTokens: 2048,
        timeoutMs,
        signal: controller.signal
      });
    } finally {
      if (sportVoiceAbortController === controller) sportVoiceAbortController = null;
    }
    const raw = typeof aiExtractJson === 'function' ? aiExtractJson(res.text) : String(res.text || '');
    const parsed = JSON.parse(raw);

    const applied = applyVoiceWorkoutResult(parsed);
    if (!applied.cardio && applied.setCount === 0) {
      throw new Error(typeof t === 'function' ? t('sp.voiceNoMatch') : 'Keine Übungen oder Sätze erkannt – bitte kurz deutlicher wiederholen.');
    }

    stopSportVoiceStreamOnly();
    closeModal();
    if (typeof showToast === 'function') {
      showToast(applied.cardio
        ? (typeof t === 'function' ? t('sp.voiceCardioOk') : '🎙️ Ausdauer-Einheit per Sprache übernommen')
        : (typeof t === 'function' ? t('sp.voiceStrengthOk', { n: applied.setCount }) : `🎙️ ${applied.setCount} Satz/Sätze automatisch ins Training eingetragen`));
    }
  } catch (err) {
    // Letzter Fallback: lokaler Parser bei Netzwerkproblemen
    if (spokenText) {
      const localParsed = parseWorkoutTextLocally(spokenText);
      if (localParsed) {
        const applied = applyVoiceWorkoutResult(localParsed);
        stopSportVoiceStreamOnly();
        closeModal();
        if (typeof showToast === 'function') {
          showToast(typeof t === 'function' ? t('sp.voiceOfflineOk', { n: applied.setCount }) : `🎙️ ${applied.setCount} Satz/Sätze (offline erkannt) eingetragen`);
        }
        return;
      }
    }
    if (statusEl) {
      statusEl.textContent = `Fehler: ${err.message || err}`;
      statusEl.className = 'text-xs text-rose-400';
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `${uiIcon('sparkles', 'w-3.5 h-3.5')}<span>${typeof t === 'function' ? t('sp.voiceDetectBtn') : 'Erkennen &amp; eintragen'}</span>`;
    }
  }
}


// ---------- ÜBUNGEN ALS EIGENE ENTITÄT (BIBLIOTHEK & DETAILSEITE MIT MUSKELFOKUS) ----------
function ensureExerciseMetaStore() {
  if (!state.exerciseMeta || typeof state.exerciseMeta !== 'object' || Array.isArray(state.exerciseMeta)) {
    state.exerciseMeta = {};
  }
  return state.exerciseMeta;
}

function getDefaultSecondaryMuscles(exName, primaryCategory) {
  const n = String(exName || '').toLowerCase();
  const out = [];
  if (/bankdrück|brustpresse|liegestütz|push[\s-]?up|fliegende|butterfly|cable crossover/.test(n)) {
    out.push('Triceps', 'Shoulders');
  } else if (/klimmzug|klimmzüge|pull[\s-]?up|chin[\s-]?up|muscle[\s-]?up|latzug|rudern|row/.test(n)) {
    out.push('Biceps', 'Abs');
  } else if (/kreuzheben|deadlift/.test(n)) {
    out.push('Legs', 'Abs');
  } else if (/kniebeug|squat|beinpresse|ausfallschritt|lunge|hip thrust|box jump/.test(n)) {
    out.push('Abs', 'Back');
  } else if (/schulterdrück|overhead|pike push|planche|shoulder walk/.test(n)) {
    out.push('Triceps', 'Abs');
  } else if (/face pull|reverse butterfly|vorgebeugtes seitheben/.test(n)) {
    out.push('Back');
  } else if (/dip/.test(n)) {
    out.push('Chest', 'Shoulders');
  } else if (/plank|lever|l-sit|rollout|dragon flag|toes to bar|wiper|hollow/.test(n)) {
    out.push('Shoulders');
  } else if (/curl|21s/.test(n)) {
    out.push('Back');
  }
  return [...new Set(out)].filter(g => g !== primaryCategory && g !== 'Other');
}

function getExerciseMeta(rawName) {
  const canon = canonicalizeExercise(rawName, 'Other');
  const displayName = canon.name || String(rawName || '').trim();
  const key = displayName.toLowerCase();
  const store = ensureExerciseMetaStore();
  const saved = store[key] || {};
  const catHit = EXERCISE_CATALOG.find(c => c.name.toLowerCase() === key);
  const kpi = getExerciseKpiStats(displayName);
  const primary = saved.category
    ? normalizeMuscleGroup(saved.category)
    : (canon.category !== 'Other' ? canon.category : (kpi.category || 'Other'));
  const secondary = Array.isArray(saved.secondaryCategories)
    ? [...new Set(saved.secondaryCategories.map(normalizeMuscleGroup))].filter(g => g !== primary && g !== 'Other')
    : getDefaultSecondaryMuscles(displayName, primary);
  const photos = Array.isArray(saved.photos)
    ? saved.photos.filter(p => p && typeof p.dataUrl === 'string' && p.dataUrl.startsWith('data:image/'))
    : [];
  const timed = saved.timed !== undefined
    ? Boolean(saved.timed)
    : Boolean((catHit && catHit.timed) || (kpi.prSec > 0 && kpi.prReps === 0));

  return {
    key,
    name: displayName,
    category: primary,
    secondaryCategories: secondary,
    notes: String(saved.notes || ''),
    photos,
    timed
  };
}

function upsertExerciseMeta(rawName, patch) {
  const cur = getExerciseMeta(rawName);
  if (!cur.key) return null;
  const store = ensureExerciseMetaStore();
  const next = {
    name: cur.name,
    category: cur.category,
    secondaryCategories: cur.secondaryCategories,
    notes: cur.notes,
    photos: cur.photos,
    timed: cur.timed,
    ...patch,
    updatedAt: new Date().toISOString()
  };
  next.category = normalizeMuscleGroup(next.category);
  next.secondaryCategories = [...new Set((next.secondaryCategories || []).map(normalizeMuscleGroup))]
    .filter(g => g !== next.category && g !== 'Other');
  store[cur.key] = next;
  return next;
}

function getExerciseMuscleFocusCounts(rawName) {
  const meta = getExerciseMeta(rawName);
  const counts = { Back: 0, Chest: 0, Legs: 0, Shoulders: 0, Triceps: 0, Biceps: 0, Abs: 0 };
  if (counts[meta.category] !== undefined) counts[meta.category] = 10; // Hauptmuskel (Top-Fokus)
  (meta.secondaryCategories || []).forEach(sec => {
    if (counts[sec] !== undefined && counts[sec] === 0) counts[sec] = 5; // Hilfsmuskel (Mittel)
  });
  return counts;
}

let exerciseDetailBackStack = [];

function openExerciseDetail(rawName) {
  const clean = canonicalizeExercise(rawName, 'Other').name || String(rawName || '').trim();
  if (!clean) return;
  if (typeof closeModal === 'function') closeModal();
  const apply = () => {
    viewingExerciseName = clean;
    if (typeof currentTab !== 'undefined') currentTab = 'sport';
  };
  if (typeof commitNavTransition === 'function') {
    commitNavTransition(apply);
  } else {
    apply();
  }
  render();
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function closeExerciseDetail(fromPopState = false) {
  if (typeof goBack === 'function') {
    goBack(fromPopState);
    return;
  }
  const ret = exerciseDetailBackStack.pop() || null;
  viewingExerciseName = null;
  exerciseDetailHistoryPushed = false;
  if (ret && typeof restoreAppViewSnapshot === 'function') {
    restoreAppViewSnapshot(ret);
  }
  if (typeof persistActiveViewState === 'function') {
    persistActiveViewState('replace');
  }
  render();
  if (typeof restoreAppScrollY === 'function') restoreAppScrollY(ret);
}

function setExercisePrimaryMuscle(exName, newCat) {
  upsertExerciseMeta(exName, { category: normalizeMuscleGroup(newCat) });
  saveState();
  render();
}

function toggleExerciseSecondaryMuscle(exName, muscleId) {
  const cur = getExerciseMeta(exName);
  const norm = normalizeMuscleGroup(muscleId);
  if (norm === 'Other' || norm === cur.category) return;
  const list = [...cur.secondaryCategories];
  const idx = list.indexOf(norm);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(norm);
  upsertExerciseMeta(exName, { secondaryCategories: list });
  saveState();
  render();
}

function toggleExerciseTimedMeta(exName) {
  const cur = getExerciseMeta(exName);
  upsertExerciseMeta(exName, { timed: !cur.timed });
  saveState();
  render();
}

function saveExerciseNotes(exName, noteVal) {
  upsertExerciseMeta(exName, { notes: String(noteVal || '').trim() });
  saveState();
}

function toggleExercisePinFromDetail(exName) {
  const cur = [...getPinnedExercises()];
  const idx = cur.indexOf(exName);
  if (idx >= 0) {
    if (cur.length <= 1) {
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.pinMinOne') : 'Mindestens eine Übung bleibt unter „Aktuelle Leistungen“ angepinnt.');
      return;
    }
    cur.splice(idx, 1);
  } else {
    cur.push(exName);
  }
  state.pinnedExercises = cur;
  saveState();
  render();
  if (typeof showToast === 'function') {
    showToast(idx >= 0
      ? (typeof t === 'function' ? t('sp.pinRemoved') : 'Aus „Aktuelle Leistungen“ (Sport-Übersicht) entfernt')
      : (typeof t === 'function' ? t('sp.pinAdded') : '★ Unter „Aktuelle Leistungen“ (Sport-Übersicht) angepinnt'));
  }
}

async function handleExercisePhotoUpload(event, exName) {
  const input = event?.target;
  const files = input?.files ? Array.from(input.files) : [];
  if (!files.length) return;
  const meta = getExerciseMeta(exName);
  const MAX_PHOTOS = 4;
  const remaining = MAX_PHOTOS - meta.photos.length;
  if (remaining <= 0) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.photoMax', { n: MAX_PHOTOS }) : `Maximal ${MAX_PHOTOS} Fotos pro Übung möglich.`);
    try { input.value = ''; } catch (e) {}
    return;
  }

  const nextPhotos = [...meta.photos];
  let added = 0;
  try {
    for (let i = 0; i < Math.min(files.length, remaining); i++) {
      const prepared = await prepareAiPhotoFile(files[i], 720, 0.72);
      if (prepared && prepared.previewUrl) {
        nextPhotos.unshift({
          id: 'eph_' + (Date.now() + i) + '_' + Math.floor(Math.random() * 1000),
          dataUrl: prepared.previewUrl,
          addedAt: new Date().toISOString()
        });
        added++;
      }
    }
    if (added > 0) {
      upsertExerciseMeta(exName, { photos: nextPhotos });
      try {
        if (typeof flushPhotosToIdb === 'function') await flushPhotosToIdb(state);
        persistStateLocal();
      } catch (quotaErr) {
        upsertExerciseMeta(exName, { photos: meta.photos });
        if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.photoQuota') : 'Speicherplatz voll – bitte ältere Fotos entfernen.');
        render();
        return;
      }
      saveState();
      render();
      if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.photoSaved') : '📸 Übungsfoto gespeichert');
    }
  } catch (err) {
    if (typeof showToast === 'function') showToast(typeof t === 'function' ? t('sp.photoErr', { msg: err?.message || t('sp.photoLoadErr') }) : `Foto-Fehler: ${err?.message || 'Konnte nicht geladen werden'}`);
  } finally {
    if (input) {
      try { input.value = ''; } catch (e) {}
    }
  }
}

function deleteExercisePhoto(exName, photoId) {
  const _t = typeof t === 'function' ? t : (k, p) => k;
  showConfirmDialog({
    title: _t('sp.photoDelTitle'),
    message: _t('sp.photoDelMsg'),
    detail: exName,
    confirmLabel: _t('sp.remove'), cancelLabel: _t('sp.keep'), icon: uiIcon('trash', 'w-6 h-6 text-rose-400'), danger: true,
    onConfirm: () => {
      const meta = getExerciseMeta(exName);
      upsertExerciseMeta(exName, { photos: meta.photos.filter(p => p.id !== photoId) });
      saveState();
      render();
      if (typeof showToast === 'function') showToast(_t('sp.photoRemoved'));
    }
  });
}

function openExercisePhotoLightbox(exName, photoId) {
  const meta = getExerciseMeta(exName);
  const ph = meta.photos.find(p => p.id === photoId);
  if (!ph) return;
  const safeEx = meta.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  openModal(`
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-sm font-semibold text-white truncate">${sportEsc(meta.name)}</h3>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div class="rounded-2xl overflow-hidden bg-zinc-950 border border-border">
        <img src="${ph.dataUrl}" alt="${sportEsc(meta.name)}" class="w-full max-h-[68vh] object-contain mx-auto" />
      </div>
      <div class="flex gap-2">
        <button type="button" onclick="closeModal(); deleteExercisePhoto('${safeEx}', '${ph.id}')"
          class="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-border text-zinc-400 hover:text-rose-300 text-xs font-semibold transition">
          ${typeof t === 'function' ? t('sp.photoDeleteBtn') : 'Foto löschen'}
        </button>
        <button type="button" onclick="closeModal()" class="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold transition">
          ${typeof t === 'function' ? t('sp.close') : 'Schließen'}
        </button>
      </div>
    </div>
  `);
}

function startOrAddExerciseToWorkout(exName) {
  const meta = getExerciseMeta(exName);
  const prev = lastSetsFor(meta.name, sportDraft ? sportDraft.id : null);
  const nextSets = prev
    ? prev.sets
    : [{ kg: '', reps: meta.timed ? '' : 10, sec: meta.timed ? 30 : '', t: '', done: false }];

  viewingExerciseName = null;
  exerciseDetailHistoryPushed = false;

  if (!sportDraft) {
    openWorkoutModal();
  }
  sportDraft.type = 'strength';
  const already = (sportDraft.exercises || []).some(e => canonicalizeExercise(e.name, e.category).name.toLowerCase() === meta.key);
  if (!already) {
    sportDraft.exercises.push({
      name: meta.name,
      category: meta.category,
      timed: meta.timed,
      sets: nextSets
    });
  }
  sportLiveOpen = true;
  saveSportDraftLocal();
  render();
  if (typeof showToast === 'function') {
    showToast(already
      ? (typeof t === 'function' ? t('sp.exAlreadyInWo', { name: meta.name }) : `🏋️ „${meta.name}“ ist bereits im Training`)
      : (typeof t === 'function' ? t('sp.exAddedToWo', { name: meta.name }) : `🏋️ „${meta.name}“ ins Training übernommen`));
  }
}

function setSportExLibQuery(val) {
  sportExLibQuery = val;
  sportExLibLimit = 12;
  render();
}

function setSportExLibGroup(grp) {
  sportExLibGroup = grp;
  sportExLibLimit = 12;
  render();
}

function loadMoreSportExLib() {
  sportExLibLimit += 18;
  render();
}

function openCreateExerciseModal() {
  openModal(`
    <form onsubmit="saveNewExerciseEntity(event)" class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-semibold text-white">${typeof t === 'function' ? t('sp.newExTitle') : '+ Neue Übung anlegen'}</h3>
          <p class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('sp.newExSub') : 'Als eigene Übung mit Muskelfokus, Notizen &amp; Verlauf speichern'}</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-400 hover:text-white px-2 py-1">✕</button>
      </div>
      <div>
        <label class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('sp.newExNameLbl') : 'Übungsname'}</label>
        <input id="new-ex-name" type="text" required placeholder="${sportEsc(typeof t === 'function' ? t('sp.phNewExName') : 'z. B. Kabel-Seitheben, Bulgarian Split Squats…')}" class="${SPORT_INPUT} mt-1" />
      </div>
      <div>
        <label class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('sp.lblMainMuscle') : 'Hauptmuskelgruppe'}</label>
        <select id="new-ex-cat" class="${SPORT_INPUT} mt-1">
          ${MUSCLE_GROUPS.map(g => `<option value="${g.id}">${g.label}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="text-[11px] text-zinc-400">${typeof t === 'function' ? t('sp.lblTechNotesOpt') : 'Technik-Notiz / Einstellung (optional)'}</label>
        <input id="new-ex-notes" type="text" placeholder="${sportEsc(typeof t === 'function' ? t('sp.phTechNotes') : 'z. B. Griffbreite, Sitzhöhe, Ausführung…')}" class="${SPORT_INPUT} mt-1" />
      </div>
      <button type="submit" class="w-full py-2.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold text-xs transition">
        ${typeof t === 'function' ? t('sp.createOpenExBtn') : '✓ Übung anlegen &amp; öffnen'}
      </button>
    </form>
  `);
  setTimeout(() => document.getElementById('new-ex-name')?.focus(), 40);
}

function saveNewExerciseEntity(event) {
  if (event) event.preventDefault();
  const rawName = (document.getElementById('new-ex-name')?.value || '').trim();
  if (!rawName) return;
  const cat = normalizeMuscleGroup(document.getElementById('new-ex-cat')?.value || 'Other');
  const notes = (document.getElementById('new-ex-notes')?.value || '').trim();
  const saved = upsertExerciseMeta(rawName, { name: rawName, category: cat, notes });
  saveState();
  closeModal();
  if (saved) openExerciseDetail(saved.name);
}

function renderExerciseLibrarySection() {
  const all = getAllCatalogExercises();
  const q = sportExLibQuery.trim().toLowerCase();
  const filtered = all.filter(item => {
    if (sportExLibGroup !== 'ALL' && item.category !== sportExLibGroup) return false;
    if (q && !item.name.toLowerCase().includes(q)) return false;
    return true;
  });
  const shown = filtered.slice(0, sportExLibLimit);

  const _t = typeof t === 'function' ? t : (k, p) => k;
  return `
    <section id="sec-sport-exercises" class="bg-card border border-border rounded-3xl p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <h2 class="text-sm font-semibold text-white">${_t('sp.myExercises')}</h2>
          ${typeof renderInfoBtn === 'function' ? renderInfoBtn("openSectionInfoModal('sportExercises')", _t('sp.myExInfo')) : ''}
        </div>
        <button type="button" onclick="openCreateExerciseModal()"
          class="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold shrink-0 transition">
          ${_t('sp.addExShort')}
        </button>
      </div>

      <input type="search" autocomplete="off" autocorrect="off" spellcheck="false" data-lpignore="true" enterkeyhint="search" value="${sportEsc(sportExLibQuery)}" placeholder="${sportEsc(_t('sp.phSearchExLib'))}"
        onchange="setSportExLibQuery(this.value)" class="${SPORT_INPUT}" />

      <div class="flex gap-1 overflow-x-auto pb-0.5">
        <button type="button" onclick="setSportExLibGroup('ALL')"
          class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
            sportExLibGroup === 'ALL' ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-zinc-900 text-zinc-400 border-border'
          }">${_t('sp.all')} (${all.length})</button>
        ${MUSCLE_GROUPS.filter(g => g.id !== 'Other').map(g => `
          <button type="button" onclick="setSportExLibGroup('${g.id}')"
            class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
              sportExLibGroup === g.id ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-zinc-900 text-zinc-400 border-border'
            }">${g.label}</button>
        `).join('')}
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${shown.map(item => {
          const info = muscleGroupInfo(item.category);
          const meta = getExerciseMeta(item.name);
          const safe = item.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
          return `
            <button type="button" onclick="openExerciseDetail('${safe}')"
              class="text-left p-3 rounded-2xl bg-zinc-900/85 hover:bg-zinc-800/90 border border-border hover:border-cyan-500/40 flex items-center justify-between gap-2 transition">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full shrink-0" style="background:${info.color}"></span>
                  <span class="text-xs font-semibold text-white truncate">${sportEsc(item.name)}</span>
                </div>
                <div class="text-[10px] text-zinc-400 mt-0.5 flex items-center gap-1.5">
                  <span>${info.label}</span>
                  ${item.count > 0 ? `<span>${_t('sp.setsCount', { n: item.count })}</span>` : ''}
                  ${meta.photos.length > 0 ? `<span class="inline-flex items-center gap-1">· ${uiIcon('camera', 'w-3 h-3')}<span>${meta.photos.length}</span></span>` : ''}
                </div>
              </div>
              <span class="text-xs text-zinc-500 shrink-0">›</span>
            </button>
          `;
        }).join('')}
      </div>

      ${filtered.length > shown.length ? `
        <button type="button" onclick="loadMoreSportExLib()"
          class="w-full py-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-zinc-300 transition">
          ${_t('sp.showMoreEx', { n: filtered.length - shown.length })}
        </button>
      ` : ''}
    </section>
  `;
}

function renderExerciseDetailPage(rawName) {
  const meta = getExerciseMeta(rawName);
  const safeName = meta.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const primaryInfo = muscleGroupInfo(meta.category);
  const muscleCounts = getExerciseMuscleFocusCounts(meta.name);
  const isPinned = getPinnedExercises().includes(meta.name);

  // Historie & Statistiken dieser Übung sammeln (gefiltert nach aktivem Zeitraum für Bestleistungen & Graph)
  const activeRange = getActiveSportProgressRange();
  const rangeCutoff = getSportProgressRangeCutoff(activeRange);
  const sessions = [];
  let filteredSessionsCount = 0;
  let totalSets = 0;
  let prKg = 0;
  let prKgReps = 0;
  let pr1rm = 0;
  let prReps = 0;
  let prSec = 0;
  const perDay = {};

  [...getWorkouts()]
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)))
    .forEach(w => {
      const ex = (w.exercises || []).find(e => canonicalizeExercise(e.name, e.category).name.toLowerCase() === meta.key);
      if (!ex || !(ex.sets || []).length) return;
      sessions.push({ date: w.date, title: w.title || getActivityName(w.activityId), sets: ex.sets, workoutId: w.id });
      if (rangeCutoff && w.date < rangeCutoff) return;
      filteredSessionsCount++;
      const d = perDay[w.date] || (perDay[w.date] = { maxKg: 0, rm: 0, maxReps: 0, maxSec: 0, sets: [] });
      ex.sets.forEach(s => {
        totalSets++;
        const kg = Number(s.kg) || 0;
        const reps = Number(s.reps) || 0;
        const sec = Number(s.sec) || 0;
        if (kg > prKg || (kg === prKg && reps > prKgReps)) { prKg = kg; prKgReps = reps; }
        pr1rm = Math.max(pr1rm, epley1RM(kg, reps));
        prReps = Math.max(prReps, reps);
        prSec = Math.max(prSec, sec);
        d.maxKg = Math.max(d.maxKg, kg);
        d.rm = Math.max(d.rm, epley1RM(kg, reps));
        d.maxReps = Math.max(d.maxReps, reps);
        d.maxSec = Math.max(d.maxSec, sec);
        d.sets.push(s);
      });
    });

  const dates = Object.keys(perDay).sort();
  let chartHtml = '';
  if (dates.length > 0) {
    const isTimedChart = meta.timed || (prSec > 0 && prReps === 0);
    const isBwChart = !isTimedChart && prKg === 0;
    const fmtDateLbl = d => dates.length > 20 ? `${d.slice(5, 7)}.${d.slice(2, 4)}` : d.slice(5).split('-').reverse().join('.');
    const tooltips = dates.map(dt => {
      const p = perDay[dt];
      const dLbl = dt.split('-').reverse().join('.');
      const setsTxt = p.sets.map(fmtSetCompact).join(' · ');
      if (isTimedChart) return `<span class="font-semibold text-white">${dLbl}:</span> <span class="text-sky-300 font-semibold">${p.maxSec} s</span> <span class="text-zinc-500">(${setsTxt})</span>`;
      if (isBwChart) return `<span class="font-semibold text-white">${dLbl}:</span> <span class="text-cyan-300 font-semibold">${p.maxReps} Wdh.</span> <span class="text-zinc-500">(${setsTxt})</span>`;
      return `<span class="font-semibold text-white">${dLbl}:</span> <span class="text-sky-300 font-semibold">${fmtNum(p.maxKg, 1)} kg</span> <span class="text-cyan-300">1RM ${fmtNum(p.rm, 1)} kg</span> <span class="text-zinc-500">(${setsTxt})</span>`;
    });
    const series = isTimedChart
      ? [{ key: 'sec', color: '#14b8a6', points: dates.map((d, i) => ({ x: i, y: perDay[d].maxSec })) }]
      : isBwChart
        ? [{ key: 'reps', color: '#22d3ee', points: dates.map((d, i) => ({ x: i, y: perDay[d].maxReps })) }]
        : [{ key: 'maxKg', color: '#0ea5e9', points: dates.map((d, i) => ({ x: i, y: perDay[d].maxKg })) }];
    chartHtml = sportLineChart(series, dates.map(fmtDateLbl), tooltips, false);
  }

  const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(meta.name + ' Technik Ausführung')}`;
  const imgUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(meta.name + ' Übung Muskeln')}`;
  const _t = typeof t === 'function' ? t : (k, p) => k;
  const exSections = [
    { id: 'ex-sec-focus', label: _t('sp.exFocus') },
    { id: 'ex-sec-progress', label: _t('sp.exProgress') },
    { id: 'ex-sec-notes', label: `${_t('sp.exNotesPhotos')}${meta.photos.length ? ` (${meta.photos.length})` : ''}` },
    ...(sessions.length > 0 ? [{ id: 'ex-sec-history', label: _t('sp.exHistory', { n: sessions.length }) }] : [])
  ];

  return `
    <div class="space-y-4">
      <!-- Detail-Navigation -->
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="closeExerciseDetail()"
          class="px-3 py-2 rounded-2xl bg-card hover:bg-cardHover border border-border text-zinc-200 text-xs font-semibold inline-flex items-center gap-1.5 transition">
          <span>←</span><span>${typeof getPreviousNavLabel === 'function' ? getPreviousNavLabel(sportLiveOpen && sportDraft ? _t('sp.backToWorkout') : _t('sp.sportOverview')) : ((exerciseDetailBackStack.length && exerciseDetailBackStack[exerciseDetailBackStack.length - 1].tab !== 'sport') ? (exerciseDetailBackStack[exerciseDetailBackStack.length - 1].label || _t('common.back')) : (sportLiveOpen && sportDraft ? _t('sp.backToWorkout') : _t('sp.sportOverview')))}</span>
        </button>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="toggleExercisePinFromDetail('${safeName}')" title="${sportEsc(_t('sp.pinTitle'))}"
            class="px-3 py-2 rounded-2xl text-xs font-semibold border transition ${
              isPinned
                ? 'bg-cyan-400/20 border-cyan-400/45 text-cyan-300'
                : 'bg-card hover:bg-cardHover border-border text-zinc-300'
            }">
            ${isPinned ? _t('sp.favOn') : _t('sp.favOff')}
          </button>
          <button type="button" onclick="startOrAddExerciseToWorkout('${safeName}')"
            class="px-3 py-2 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-zinc-950 text-xs font-bold inline-flex items-center gap-1 transition">
            ${sportDraft ? `<span>${_t('sp.addToWorkout')}</span>` : `${uiIcon('play', 'w-3 h-3')}<span>${_t('sp.trainBtn')}</span>`}
          </button>
        </div>
      </div>

      <!-- Fiori-artige Section-Ankerleiste -->
      ${typeof renderFioriAnchorBar === 'function' ? renderFioriAnchorBar('exercise-detail-anchor-bar', exSections) : ''}

      <!-- Section 1: Kopfkarte + Muskelfokus-Abbildung -->
      <section id="ex-sec-focus" class="scroll-mt-28 bg-card border border-border rounded-3xl p-4 space-y-4">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded-full shrink-0" style="background:${primaryInfo.color}"></span>
              <h2 class="text-lg font-bold text-white leading-snug truncate">${sportEsc(meta.name)}</h2>
            </div>
            <p class="text-xs text-zinc-400 mt-0.5">
              ${_t('sp.primaryMuscleLbl')} <strong class="text-zinc-200">${primaryInfo.label}</strong>
              ${meta.secondaryCategories.length ? `${_t('sp.secondaryMuscleLbl')}${meta.secondaryCategories.map(g => muscleGroupInfo(g).label).join(', ')}` : ''}
            </p>
            ${isPinned ? `
              <div class="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-lg bg-cyan-400/15 border border-cyan-400/35 text-[10px] font-medium text-cyan-300">
                <span>★</span><span>${_t('sp.pinnedBadge')}</span>
              </div>
            ` : ''}
          </div>
          <button type="button" onclick="toggleExerciseTimedMeta('${safeName}')"
            class="shrink-0 px-2.5 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-[11px] text-zinc-300 inline-flex items-center gap-1 transition">
            ${meta.timed ? `${uiIcon('timer', 'w-3 h-3')}<span>${_t('sp.timeSec')}</span>` : `${uiIcon('hash', 'w-3 h-3')}<span>${_t('sp.weightReps')}</span>`}
          </button>
        </div>

        <!-- Anatomische Muskelfokus-Abbildung für diese Übung -->
        <div class="bg-[#151c24] border border-border rounded-2xl p-3 space-y-2.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-semibold text-zinc-200">${_t('sp.muscleMapTitle')}</span>
            <div class="flex items-center gap-3 text-[10px] text-zinc-400">
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-sky-600"></span>${_t('sp.primaryMuscle')}</span>
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-sky-300"></span>${_t('sp.secondaryMuscles')}</span>
            </div>
          </div>
          ${renderAnatomicalBodySvg(muscleCounts)}
        </div>

        <!-- Muskelgruppen flexibel feinjustieren -->
        <div class="space-y-2 pt-1 border-t border-border">
          <div class="flex items-center justify-between gap-2">
            <label class="text-[11px] text-zinc-400">${_t('sp.adjustPrimary')}</label>
            <select onchange="setExercisePrimaryMuscle('${safeName}', this.value)"
              class="px-2.5 py-1 rounded-xl bg-zinc-950 border border-border text-xs text-zinc-200 focus:outline-none focus:border-cyan-500">
              ${MUSCLE_GROUPS.map(g => `<option value="${g.id}" ${g.id === meta.category ? 'selected' : ''}>${g.label}</option>`).join('')}
            </select>
          </div>
          <div class="space-y-1">
            <div class="text-[11px] text-zinc-400">${_t('sp.secondaryHint')}</div>
            <div class="flex flex-wrap gap-1.5">
              ${MUSCLE_GROUPS.filter(g => g.id !== 'Other' && g.id !== meta.category).map(g => {
                const isOn = meta.secondaryCategories.includes(g.id);
                return `
                  <button type="button" onclick="toggleExerciseSecondaryMuscle('${safeName}', '${g.id}')"
                    class="px-2.5 py-1 rounded-xl text-[11px] font-medium border transition ${
                      isOn
                        ? 'bg-cyan-400/20 border-cyan-400/50 text-cyan-300'
                        : 'bg-zinc-900 border-border text-zinc-400 hover:text-zinc-200'
                    }">
                    ${isOn ? '✓ ' : '+ '}${g.label}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </section>

      <!-- Section 2: Leistungs-KPIs & Fortschrittskurve -->
      <section id="ex-sec-progress" class="scroll-mt-28 bg-card border border-border rounded-3xl p-4 space-y-3">
        <h3 class="text-sm font-semibold text-white">${_t('sp.prProgressTitle')}</h3>
        ${renderSportProgressRangeBar(activeRange)}
        <div class="grid grid-cols-4 gap-2 text-center">
          <div class="bg-zinc-900/90 border border-border rounded-2xl p-2.5">
            <div class="text-[10px] text-zinc-400">${meta.timed ? _t('sp.kpiMaxTime') : _t('sp.kpiBestWeight')}</div>
            <div class="text-sm font-bold text-cyan-400 mt-0.5">
              ${meta.timed ? (prSec ? `${prSec} s` : '—') : (prKg > 0 ? `${fmtNum(prKg, 1)} kg` : (prReps ? 'BW' : '—'))}
            </div>
          </div>
          <div class="bg-zinc-900/90 border border-border rounded-2xl p-2.5">
            <div class="text-[10px] text-zinc-400">${meta.timed ? _t('sp.kpiSessions') : (prKg > 0 ? 'Est. 1RM' : _t('sp.kpiMaxReps'))}</div>
            <div class="text-sm font-bold text-sky-400 mt-0.5">
              ${meta.timed ? filteredSessionsCount : (prKg > 0 ? `${fmtNum(pr1rm, 1)} kg` : (prReps ? `${prReps}` : '—'))}
            </div>
          </div>
          <div class="bg-zinc-900/90 border border-border rounded-2xl p-2.5">
            <div class="text-[10px] text-zinc-400">${_t('sp.kpiSetsTotal')}</div>
            <div class="text-sm font-bold text-cyan-400 mt-0.5">${totalSets}</div>
          </div>
          <div class="bg-zinc-900/90 border border-border rounded-2xl p-2.5">
            <div class="text-[10px] text-zinc-400">${_t('sp.kpiSessions')}</div>
            <div class="text-sm font-bold text-zinc-100 mt-0.5">${filteredSessionsCount}</div>
          </div>
        </div>
        ${chartHtml || `<p class="text-xs text-zinc-500 text-center py-2">${_t('sp.noSetsPeriod')}</p>`}
      </section>

      <!-- Section 3: Technik-Notizen & Eigene Fotos -->
      <section id="ex-sec-notes" class="scroll-mt-28 bg-card border border-border rounded-3xl p-4 space-y-3">
        <h3 class="text-sm font-semibold text-white">${_t('sp.notesPhotosTitle')}</h3>
        <textarea rows="2" placeholder="${sportEsc(_t('sp.phDetailNotes'))}"
          onchange="saveExerciseNotes('${safeName}', this.value)"
          class="${SPORT_INPUT} leading-relaxed">${sportEsc(meta.notes)}</textarea>

        ${meta.photos.length > 0 ? `
          <div class="grid grid-cols-3 gap-2">
            ${meta.photos.map(ph => `
              <div class="relative aspect-square rounded-2xl overflow-hidden bg-zinc-950 border border-border">
                <button type="button" onclick="openExercisePhotoLightbox('${safeName}', '${ph.id}')" class="block w-full h-full">
                  <img src="${ph.dataUrl}" alt="${sportEsc(meta.name)}" class="w-full h-full object-cover" />
                </button>
                <button type="button" onclick="deleteExercisePhoto('${safeName}', '${ph.id}')" title="${sportEsc(_t('sp.delPhotoTitle'))}"
                  class="absolute top-1 right-1 w-6 h-6 rounded-lg bg-black/70 hover:bg-rose-500/85 text-zinc-200 text-[10px] flex items-center justify-center">✕</button>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${meta.photos.length < 4 ? (typeof emberCaptureRenderBar === 'function' ? emberCaptureRenderBar({
          key: `ex_photo_${exName}`,
          allowPdf: false,
          multiple: true,
          compact: true,
          ariaLabel: _t('sp.addPhotoAria'),
          onFiles: (files, ev) => handleExercisePhotoUpload(ev, exName)
        }) : `
          <div class="flex gap-2">
            <label class="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-zinc-200 cursor-pointer transition">
              ${typeof uiIcon === 'function' ? uiIcon('camera') : ''}<span>${_t('sp.cameraBtn')}</span>
              <input type="file" accept="image/*" capture="environment" onchange="handleExercisePhotoUpload(event, '${safeName}')" class="hidden" />
            </label>
            <label class="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-border text-xs font-medium text-zinc-200 cursor-pointer transition">
              ${typeof uiIcon === 'function' ? uiIcon('image') : ''}<span>${_t('sp.addPhotoBtn')}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif" multiple onchange="handleExercisePhotoUpload(event, '${safeName}')" class="hidden" />
            </label>
          </div>
        `) : ''}

        <div class="flex flex-wrap gap-1.5 pt-1 border-t border-border">
          <a href="${ytUrl}" target="_blank" rel="noopener noreferrer"
            class="px-2.5 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-medium text-rose-300 inline-flex items-center gap-1 transition">
            ${uiIcon('play', 'w-3 h-3')}<span>${_t('sp.techVideo')}</span>
          </a>
          <a href="${imgUrl}" target="_blank" rel="noopener noreferrer"
            class="px-2.5 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-medium text-sky-300 inline-flex items-center gap-1 transition">
            ${uiIcon('image', 'w-3 h-3')}<span>${_t('sp.viewForm')}</span>
          </a>
        </div>
      </section>

      <!-- Section 4: Letzte Einheiten dieser Übung -->
      ${sessions.length > 0 ? `
        <section id="ex-sec-history" class="scroll-mt-28 bg-card border border-border rounded-3xl p-4 space-y-2.5">
          <h3 class="text-sm font-semibold text-white">${_t('sp.exHistory', { n: sessions.length })}</h3>
          <div class="space-y-1.5">
            ${sessions.slice(0, 15).map(s => `
              <div class="bg-zinc-900/80 border border-border rounded-2xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <div class="min-w-0">
                  <div class="font-medium text-zinc-200 truncate">${formatDisplayDate(s.date)} · ${sportEsc(s.title)}</div>
                  <div class="text-[11px] text-zinc-400 truncate mt-0.5">${s.sets.map(fmtSetCompact).join(' · ')}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      ` : ''}
    </div>
  `;
}

// Wiederherstellung der Sport-/Übungs-Detailansicht nach einem Pull-to-Refresh-Reload
if (typeof window !== 'undefined' && (window.__pendingViewingExerciseName || window.__pendingSportMobilityTab || (typeof currentTab !== 'undefined' && currentTab === 'sport'))) {
  if (window.__pendingViewingExerciseName) {
    viewingExerciseName = window.__pendingViewingExerciseName;
    delete window.__pendingViewingExerciseName;
  }
  if (window.__pendingSportMobilityTab) {
    sportMobilityTab = window.__pendingSportMobilityTab;
    delete window.__pendingSportMobilityTab;
  }
  if (typeof refreshInitialNavSnapshot === 'function') refreshInitialNavSnapshot();
  if (typeof render === 'function') render();
} else if (typeof currentTab !== 'undefined' && currentTab === 'dashboard' && typeof render === 'function') {
  // Heute-Kachel „Sport“ braucht die Sport-Helfer, die erst nach app.js geladen werden
  render();
}

// Laufende/überfällige Pause beim App-Start wiederherstellen
if (typeof restoreSportRestTimerFromStorage === 'function') {
  restoreSportRestTimerFromStorage();
}
