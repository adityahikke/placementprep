/**
 * api.js
 * If token starts with "demo." → return mock data (no backend needed).
 * When a real backend is ready, remove the demo check and it works as-is.
 */

const API_BASE = 'http://localhost:5000/api';

const DEMO_CHAPTERS = [
  { chapterKey:'time-and-distance',       chapterName:'Time and Distance',           description:'Speed, distance, relative motion' },
  { chapterKey:'time-and-work',           chapterName:'Time and Work',               description:'Work efficiency, pipes & cisterns' },
  { chapterKey:'profit-and-loss',         chapterName:'Profit and Loss',             description:'Cost price, selling price, discounts' },
  { chapterKey:'percentages',             chapterName:'Percentages',                 description:'Percentage change and applications' },
  { chapterKey:'ratio-and-proportion',    chapterName:'Ratio and Proportion',        description:'Ratios, mixtures, alligation' },
  { chapterKey:'permutation-combination', chapterName:'Permutation and Combination', description:'Counting principles, arrangements' },
  { chapterKey:'probability',             chapterName:'Probability',                 description:'Basic probability, events, outcomes' },
];

// 10 questions for any chapter
function makeDemoQuestions(chapterName) {
  const bank = {
    'Time and Distance': [
      { q:'A car travels 240 km in 4 hours. Average speed?',                         opts:['50 km/h','60 km/h','70 km/h','80 km/h'], ans:'B', exp:'Speed = 240/4 = 60 km/h.' },
      { q:'Train 200 m long crosses a pole in 10 s. Speed?',                          opts:['15 m/s','20 m/s','25 m/s','30 m/s'],  ans:'B', exp:'Speed = 200/10 = 20 m/s.' },
      { q:'Two trains at 60 & 40 km/h towards each other, 200 km apart. Meet in?',    opts:['1 h','1.5 h','2 h','2.5 h'],          ans:'C', exp:'Relative speed = 100. Time = 200/100 = 2 h.' },
      { q:'300 m train crosses 200 m bridge in 25 s. Speed in km/h?',                 opts:['54','72','90','108'],                  ans:'B', exp:'Speed = 500/25 = 20 m/s = 72 km/h.' },
      { q:'Walk 3/4 speed → 20 min late. Normal travel time?',                        opts:['40 min','50 min','60 min','75 min'],   ans:'C', exp:'Extra time = 1/3 normal = 20 min → normal = 60 min.' },
      { q:'A and B opposite dirs at 4 & 6 m/s. Distance after 10 s?',                 opts:['40 m','60 m','80 m','100 m'],          ans:'D', exp:'Relative speed = 10 m/s. 10×10 = 100 m.' },
      { q:'Speed ratio A:B = 3:4. B takes 20 min. A takes?',                          opts:['15 min','25 min','26.7 min','30 min'], ans:'C', exp:'Time ∝ 1/speed → A = (4/3)×20 = 26.7 min.' },
      { q:'Boat: 12 km upstream in 4 h, 18 km downstream in 3 h. Stream speed?',      opts:['0.5','1','1.5','2'], ans:'C', exp:'Up=3, Down=6. Stream=(6-3)/2=1.5 km/h.' },
      { q:'1/3 at 40 km/h, rest at 60 km/h. Average speed?',                          opts:['48','50','52','54'], ans:'A', exp:'3/(1/40+2/60) ≈ 48 km/h.' },
      { q:'10 min late at 3 km/h, 10 min early at 4 km/h. Distance?',                 opts:['3 km','4 km','5 km','6 km'],           ans:'B', exp:'d = 3×4×(1/6+1/6)/(4-3) = 4 km.' },
    ],
    'Profit and Loss': [
      { q:'Bought ₹500, sold ₹600. Profit %?',                               opts:['15%','20%','25%','30%'],     ans:'B', exp:'100/500×100=20%.' },
      { q:'Mark 40% above cost, 20% discount. Profit %?',                    opts:['8%','10%','12%','16%'],      ans:'C', exp:'SP=140×0.8=112 → 12%.' },
      { q:'CP=₹800, loss 12.5%. SP?',                                        opts:['₹680','₹700','₹720','₹750'], ans:'B', exp:'800×0.875=₹700.' },
      { q:'SP of 10 = CP of 12. Profit %?',                                  opts:['15%','20%','22%','25%'],     ans:'B', exp:'SP/CP=1.2 → 20%.' },
      { q:'2 items at ₹990 each; +10% and −10%. Net?',                       opts:['No change','₹20 loss','₹20 gain','₹18 loss'], ans:'B', exp:'Net loss=(10)²/100=1% ≈ ₹20.' },
      { q:'800 g weights used for 1 kg. Profit %?',                          opts:['20%','22%','25%','28%'],     ans:'C', exp:'200/800×100=25%.' },
      { q:'CP=₹640, profit 25%. SP?',                                        opts:['₹780','₹800','₹820','₹850'], ans:'B', exp:'640×1.25=₹800.' },
      { q:'Sold at 10% loss; ₹9 more → 5% gain. CP?',                       opts:['₹50','₹55','₹60','₹65'],    ans:'C', exp:'15% of CP=9 → ₹60.' },
      { q:'25% discount, gains 12.5%. Mark-up % over CP?',                   opts:['40%','45%','50%','55%'],     ans:'C', exp:'0.75MP=1.125CP → MP=1.5CP → 50%.' },
      { q:'Sell 12 for ₹144; gain = CP of 2. CP per article?',               opts:['₹10','₹12','₹14','₹15'],   ans:'B', exp:'10 CP=144 → ₹12.' },
    ],
  };

  const pool = bank[chapterName] || bank['Time and Distance'];
  // shuffle and pick 10
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 10).map((item, i) => ({
    _id: `dq_${i}_${Date.now()}`,
    questionText: item.q,
    options: item.opts.map((t, idx) => ({ label: ['A','B','C','D'][idx], text: t })),
    correctAnswer: item.ans,
    explanation: item.exp,
    difficulty: ['easy','medium','hard'][i % 3],
    chapterName,
  }));
}

// In-memory store for the current session
const _store = { tests: {}, attempts: {} };

// ── Mock handlers ────────────────────────────────────────
function demoUser() {
  try { return JSON.parse(localStorage.getItem('pp_user')) || {}; } catch { return {}; }
}

const MOCK = {

  // Profile
  'GET /profile': () => {
    const u = demoUser();
    return {
      student: {
        studentId: u.studentId, name: u.name, email: u.email,
        branch: u.branch, year: u.year,
        createdAt: new Date(Date.now() - 60*86400000).toISOString(),
        aptitude: {
          totalTestsAttempted: 8,
          overallHighestScore: 9,
          overallAverageScore: 7.3,
          chapterStats: [
            { chapterName:'Time and Distance', attempts:3, highestScore:9, lastScore:8, totalScore:25, fastestTime:192 },
            { chapterName:'Profit and Loss',   attempts:3, highestScore:8, lastScore:7, totalScore:22, fastestTime:214 },
            { chapterName:'Percentages',       attempts:2, highestScore:7, lastScore:7, totalScore:14, fastestTime:228 },
          ],
        },
        rankHistory: [
          { chapterName:'Time and Distance', rank:3, score:9, recordedAt: new Date(Date.now()-3*86400000).toISOString() },
          { chapterName:'Profit and Loss',   rank:5, score:8, recordedAt: new Date(Date.now()-7*86400000).toISOString() },
          { chapterName:'Percentages',       rank:8, score:7, recordedAt: new Date(Date.now()-12*86400000).toISOString() },
        ],
      },
    };
  },

  'PUT /profile': (body) => {
    const u = { ...demoUser(), ...body };
    localStorage.setItem('pp_user', JSON.stringify(u));
    return { student: u };
  },

  // Aptitude
  'GET /aptitude/chapters': () => ({ chapters: DEMO_CHAPTERS }),

  'GET /aptitude/chapters/:key': (_, p) => {
    const ch = DEMO_CHAPTERS.find(c => c.chapterKey === p.key);
    if (!ch) throw new Error('Chapter not found');
    return {
      chapter: {
        ...ch,
        conceptContent: `<h2>${ch.chapterName}</h2>
          <p>This chapter covers essential concepts for placement exams.</p>
          <div class="formula">Key Formula: Refer to your study material</div>
          <h3>Tips</h3>
          <ul>
            <li>Read each question carefully before solving.</li>
            <li>Eliminate obviously wrong options first.</li>
            <li>Practice speed — you have 30 seconds per question.</li>
          </ul>`,
        solvedExamples: Array.from({length:5}, (_,i) => ({
          order: i+1,
          problem: `Example ${i+1}: A standard ${ch.chapterName} problem.`,
          solution: 'Step 1: Identify known values. Step 2: Apply formula. Step 3: Compute.',
          explanation: `This is a classic pattern seen in campus placement tests.`,
        })),
      },
    };
  },

  // Test generate
  'POST /test/generate': (body) => {
    const questions = makeDemoQuestions(body.chapterName);
    const testId = 'dt_' + Date.now();
    _store.tests[testId] = { testId, chapterName: body.chapterName, questions };
    // strip answers before sending
    const safe = questions.map(({ correctAnswer, explanation, ...q }) => q);
    return { test: { testId, chapterName: body.chapterName, timeLimitSeconds: 300, questions: safe } };
  },

  // Test submit
  'POST /test/:id/submit': (body, p) => {
    const snapshot = _store.tests[p.id] || {};
    const full = snapshot.questions || makeDemoQuestions('Time and Distance');
    const qMap = Object.fromEntries(full.map(q => [q._id, q]));

    let correct=0, wrong=0, skipped=0;
    const answers = (body.answers || []).map(a => {
      const q = qMap[a.questionId] || full[0];
      const isCorrect = !!a.selectedAnswer && a.selectedAnswer === q.correctAnswer;
      if (!a.selectedAnswer) skipped++; else if (isCorrect) correct++; else wrong++;
      return { questionId:q._id, questionText:q.questionText, options:q.options,
               selectedAnswer:a.selectedAnswer||null, correctAnswer:q.correctAnswer,
               explanation:q.explanation, isCorrect };
    });

    const attemptId = 'da_' + Date.now();
    const attempt = {
      _id: attemptId, chapterName: snapshot.chapterName || 'Aptitude',
      score: correct, totalQuestions: 10,
      correctCount: correct, wrongCount: wrong, skippedCount: skipped,
      timeTakenSeconds: Math.min(body.timeTakenSeconds || 120, 300),
      answers, attemptDate: new Date().toISOString(), status:'completed',
    };
    _store.attempts[attemptId] = attempt;
    return { attemptId, score: correct };
  },

  // Test history
  'GET /test/history': () => {
    const live = Object.values(_store.attempts);
    const history = live.length ? live : [
      { _id:'dh1', chapterName:'Time and Distance', score:9, totalQuestions:10, timeTakenSeconds:192, attemptDate: new Date(Date.now()-2*86400000).toISOString() },
      { _id:'dh2', chapterName:'Profit and Loss',   score:7, totalQuestions:10, timeTakenSeconds:240, attemptDate: new Date(Date.now()-5*86400000).toISOString() },
      { _id:'dh3', chapterName:'Percentages',       score:8, totalQuestions:10, timeTakenSeconds:215, attemptDate: new Date(Date.now()-9*86400000).toISOString() },
    ];
    return { attempts: [...history].reverse() };
  },

  // Attempt detail
  'GET /test/attempt/:id': (_, p) => {
    if (_store.attempts[p.id]) return { attempt: _store.attempts[p.id] };
    // fallback demo result
    const questions = makeDemoQuestions('Time and Distance');
    const answers = questions.map((q, i) => {
      const sel = i===3 ? null : (i%3===0 ? q.correctAnswer : ['A','B','C','D'][(i+1)%4]);
      return { questionId:q._id, questionText:q.questionText, options:q.options,
               selectedAnswer:sel, correctAnswer:q.correctAnswer,
               explanation:q.explanation, isCorrect: sel===q.correctAnswer };
    });
    const correct = answers.filter(a=>a.isCorrect).length;
    return { attempt: { _id:p.id, chapterName:'Time and Distance',
      score:correct, totalQuestions:10,
      correctCount:correct, wrongCount:10-correct-1, skippedCount:1,
      timeTakenSeconds:198, answers, attemptDate:new Date().toISOString() } };
  },

  // Leaderboard
  'GET /leaderboard/aptitude': () => ({ leaderboard: { scope:'aptitude-overall', chapterName:null, rankings:_ranks() } }),
  'GET /leaderboard/chapter/:key': () => ({ leaderboard: { scope:'chapter', rankings:_ranks() } }),
  'GET /leaderboard/my-rank': () => ({ overallRank:3, chapterRanks:{} }),
};

function _ranks() {
  const u = demoUser();
  const people = [
    { name:'Kavya Reddy',         sid:'CS2021010', branch:'CSE', year:3, score:10, time:145 },
    { name:'Amit Singh',          sid:'IT2020015',  branch:'IT',  year:4, score:9,  time:162 },
    { name: u.name||'Arjun Sharma', sid:u.studentId||'CS2021001', branch:u.branch||'CSE', year:u.year||3, score:9, time:192 },
    { name:'Divya Menon',         sid:'EC2021022', branch:'ECE', year:3, score:8,  time:205 },
    { name:'Rahul Gupta',         sid:'CS2022008', branch:'CSE', year:2, score:8,  time:218 },
    { name:'Sneha Patil',         sid:'ME2020031', branch:'MECH',year:4, score:7,  time:231 },
    { name:'Kiran Kumar',         sid:'IT2021019', branch:'IT',  year:3, score:7,  time:246 },
    { name:'Pooja Iyer',          sid:'CS2022044', branch:'CSE', year:2, score:6,  time:258 },
  ];
  return people.map((p,i) => ({
    rank:i+1, studentId:'id_'+p.sid, studentIdStr:p.sid,
    studentName:p.name, branch:p.branch, year:p.year,
    highestScore:p.score, fastestTime:p.time, attempts:i+2,
  }));
}

// ── Route matcher ────────────────────────────────────────
function matchRoute(method, endpoint) {
  const direct = MOCK[`${method} ${endpoint}`];
  if (direct) return { fn: direct, params:{} };
  for (const route of Object.keys(MOCK)) {
    const [rm, rp] = route.split(' ');
    if (rm !== method) continue;
    const rparts = rp.split('/'), eparts = endpoint.split('/');
    if (rparts.length !== eparts.length) continue;
    const params = {};
    let ok = true;
    rparts.forEach((seg,i) => {
      if (seg.startsWith(':')) params[seg.slice(1)] = eparts[i];
      else if (seg !== eparts[i]) ok = false;
    });
    if (ok) return { fn: MOCK[route], params };
  }
  return null;
}

// ── Unified request ──────────────────────────────────────
async function request(method, endpoint, body=null) {
  const token = localStorage.getItem('pp_token');
  const isDemo = token && token.startsWith('demo.');

  if (isDemo) {
    await new Promise(r => setTimeout(r, 250 + Math.random()*200));
    const m = matchRoute(method, endpoint);
    if (m) {
      try { return await Promise.resolve(m.fn(body||{}, m.params)); }
      catch(e) { throw { message: e.message }; }
    }
    throw { message: 'Not available in demo mode.' };
  }

  // Real backend
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers: { 'Content-Type':'application/json', ...(token ? {'Authorization':`Bearer ${token}`} : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (res.status === 401) { localStorage.clear(); location.href='index.html'; return; }
  const data = await res.json();
  if (!res.ok) throw { message: data.message || 'Request failed' };
  return data;
}

// ── Public API object ────────────────────────────────────
const api = {
  auth: {
    logout: () => request('POST', '/auth/logout'),
    me:     () => request('GET',  '/auth/me'),
  },
  profile: {
    get:    ()     => request('GET', '/profile'),
    update: (data) => request('PUT', '/profile', data),
  },
  aptitude: {
    getChapters: ()    => request('GET', '/aptitude/chapters'),
    getChapter:  (key) => request('GET', `/aptitude/chapters/${key}`),
  },
  test: {
    generate:   (chapterName)                       => request('POST', '/test/generate', { chapterName }),
    get:        (id)                                => request('GET',  `/test/${id}`),
    submit:     (id, answers, timeTakenSeconds)     => request('POST', `/test/${id}/submit`, { answers, timeTakenSeconds }),
    history:    ()                                  => request('GET',  '/test/history'),
    getAttempt: (id)                                => request('GET',  `/test/attempt/${id}`),
  },
  leaderboard: {
    getChapter: (key) => request('GET', `/leaderboard/chapter/${key}`),
    getOverall: ()    => request('GET', '/leaderboard/aptitude'),
    myRank:     ()    => request('GET', '/leaderboard/my-rank'),
  },
};

window.api = api;