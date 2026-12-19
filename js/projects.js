// Every project shown on the site. Edit here; the runway, the HUD card and
// the phone list all read from this one list.
// shot: a screenshot in assets/shots/ (optional). motif: the drawing used on
// the runway screen when there is no screenshot.

export const projects = [
  {
    id: 'engine-doctor',
    title: 'Engine Doctor',
    kind: 'Acoustic fault diagnosis for jet engines',
    year: '2026',
    summary:
      'Record four seconds of engine sound and get a diagnosis, then follow the repair on an AR-style engine overlay. A dependency-free FFT pipeline scores five faults plus healthy, fully offline.',
    note: 'Prototype on simulated engine sounds',
    tags: ['JavaScript', 'FFT', 'Signal processing', 'AR overlay', 'GitHub Actions'],
    links: [
      { label: 'Live demo', href: 'https://aayushbhardwaj2506.github.io/engine-doctor/' },
      { label: 'Code', href: 'https://github.com/aayushbhardwaj2506/engine-doctor' },
    ],
    motif: 'wave',
    shot: 'assets/shots/engine-doctor.jpg',
  },
  {
    id: 'cyber-defense',
    title: 'Autonomous Cyber Defense',
    kind: 'Cooperative multi-agent RL for network defence',
    year: '2026',
    summary:
      'AI defender agents learn to alert, block or isolate on a simulated, segmented network, trained together with MAPPO. An optional LLM may only propose actions, and each one must pass a schema and allow-list check first.',
    note: 'VIT Chennai course project · code private',
    tags: ['PyTorch', 'MAPPO', 'FastAPI', 'React 19', 'Firestore'],
    links: [],
    motif: 'graph',
  },
  {
    id: 'silentspeak',
    title: 'SilentSpeak AI',
    kind: 'Gesture-to-speech assistant',
    year: '2026',
    award: '3rd Prize · InterpretX, TechnoVIT 2026',
    summary:
      'Reads hands, face and body through a webcam with MediaPipe, right in the browser. An LLM agent then decides to speak, confirm or ignore, so it never guesses.',
    tags: ['React', 'TypeScript', 'MediaPipe', 'FastAPI', 'Gemini', 'Groq'],
    links: [
      { label: 'Live demo', href: 'https://silentspeak-ai-27313.web.app' },
      { label: 'Code', href: 'https://github.com/aayushbhardwaj2506/SilentSpeak-AI' },
    ],
    motif: 'hand',
    shot: 'assets/shots/silentspeak.jpg',
  },
  {
    id: 'codeygen',
    title: 'Code Y Gen Portal & Website',
    kind: 'The system that runs a student tech club',
    year: '2026',
    summary:
      'A member portal with tasks, points, leaderboards, chat and email, plus a motion-first public website that reads the same database, so both stay in sync.',
    tags: ['Next.js', 'React', 'TypeScript', 'Firebase', 'Brevo', 'anime.js'],
    links: [
      { label: 'Website', href: 'https://codeygen-site.vercel.app' },
      { label: 'Portal', href: 'https://codeygen-portal.vercel.app' },
    ],
    motif: 'grid',
    shot: 'assets/shots/codeygen.jpg',
  },
  {
    id: 'campus-connect',
    title: 'Campus Connect',
    kind: 'Social and academic network for campus',
    year: '2026',
    summary:
      'A 36-relation SQL design with a Neo4j graph layer for connections, people you may know and shortest paths. Server-rendered, so it works even with JavaScript off.',
    tags: ['Node.js', 'Express', 'SQLite', 'Neo4j', 'Cypher'],
    links: [
      { label: 'Live demo', href: 'https://campus-connect-neo4j.onrender.com' },
      { label: 'Code', href: 'https://github.com/aayushbhardwaj2506/CAMPUS-CONNECT' },
    ],
    motif: 'graph',
    shot: 'assets/shots/campus-connect.jpg',
  },
  {
    id: 'hostelspace',
    title: 'HostelSpace',
    kind: 'AI room organiser for hostel students',
    year: '2026',
    summary:
      'Interactive maps of 2, 4 and 6-seater rooms where every shelf is searchable, plus a vision-AI scanner that names an object from a photo and suggests where to keep it.',
    tags: ['JavaScript', 'Node.js', 'Vision LLM', 'Firebase'],
    links: [
      { label: 'Live demo', href: 'https://hostelspace-ai.onrender.com' },
      { label: 'Code', href: 'https://github.com/aayushbhardwaj2506/HostelSpace2' },
    ],
    motif: 'grid',
    shot: 'assets/shots/hostelspace.jpg',
  },
  {
    id: 'campusassist',
    title: 'CampusAssist',
    kind: 'Peer-to-peer campus errands',
    year: '2026',
    summary:
      'Students post an errand, a classmate picks it up and earns credits and ratings. Real-time chat for each request, protected by Firebase security rules.',
    tags: ['React', 'TypeScript', 'Firebase', 'Tailwind CSS'],
    links: [
      { label: 'Live demo', href: 'https://campusassist-9c37c.web.app' },
      { label: 'Code', href: 'https://github.com/aayushbhardwaj2506/campusassist' },
    ],
    motif: 'grid',
    shot: 'assets/shots/campusassist.jpg',
  },
  {
    id: 'charge-up',
    title: '3-Minute Charge-Up',
    kind: 'AI mood-reset Android app',
    year: '2026',
    summary:
      'Gemini scripts a three-minute session of visuals, synthesised music and guided breathing around how you feel, with an offline fallback so a session always starts.',
    tags: ['Kotlin', 'Jetpack Compose', 'Room', 'Gemini'],
    links: [{ label: 'Code', href: 'https://github.com/aayushbhardwaj2506/3min-charge-up' }],
    motif: 'pulse',
  },
  {
    id: 'radar',
    title: 'Arduino Radar Launcher',
    kind: 'Non-lethal animal control prototype',
    year: '2025',
    award: "Selected for VIT Chennai's NAAC project showcase",
    summary:
      'An ultrasonic sensor sweeps 0–180°. When it finds a target, the Arduino aims a servo-mounted launcher at that angle and fires once. Team project.',
    tags: ['Arduino', 'C++', 'Servos', 'Processing'],
    links: [{ label: 'Write-up', href: 'https://github.com/aayushbhardwaj2506/arduino-radar-launcher' }],
    motif: 'radar',
    shot: 'assets/shots/arduino-radar.jpg',
  },
  {
    id: 'ionic-boat',
    title: 'Ionic Thrust Boat',
    kind: 'SolidWorks hull design',
    year: '2025',
    summary:
      'CAD of a boat hull meant to be pushed by ionic wind instead of a propeller, with a 1:1 engineering drawing. Design only, not built.',
    tags: ['SolidWorks', 'Engineering drawing'],
    links: [{ label: 'Drawing', href: 'https://github.com/aayushbhardwaj2506/ionic-thrust-boat' }],
    motif: 'hull',
    shot: 'assets/shots/ionic-boat.jpg',
  },
];
