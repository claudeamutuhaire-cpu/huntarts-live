require('dotenv').config();
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const { pool } = require('./db');
const { hashPassword, checkPassword, signSession, verifySession, ADMIN_EMAIL } = require('./auth');

const app = express();
const PORT = process.env.PORT || 8080;
const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: 12 * 60 * 60 * 1000
};

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

// Attach logged-in user (if any) to every request
app.use((req, res, next) => {
  const token = req.cookies.session;
  req.user = token ? verifySession(token) : null;
  next();
});

function requireAuth(req, res, next){
  if(!req.user) return res.redirect('/login');
  next();
}
function requireAdmin(req, res, next){
  if(!req.user || req.user.role!=='admin') return res.redirect('/');
  next();
}

/* ---------------- Public pages ---------------- */

app.get('/', async (req, res) => {
  const subjects = (await pool.query('SELECT * FROM subjects ORDER BY type, name')).rows;
  const feed = (await pool.query('SELECT * FROM feed_posts ORDER BY created_at DESC LIMIT 4')).rows;
  res.render('home', { user: req.user, subjects, feed });
});

app.get('/subjects', async (req, res) => {
  const subjects = (await pool.query('SELECT * FROM subjects ORDER BY type, name')).rows;
  res.render('subjects', { user: req.user, subjects });
});

app.get('/subject/:id', async (req, res) => {
  const subj = (await pool.query('SELECT * FROM subjects WHERE id=$1', [req.params.id])).rows[0];
  if(!subj) return res.status(404).send('Subject not found');
  const feed = (await pool.query('SELECT * FROM feed_posts WHERE subject_id=$1 ORDER BY created_at DESC', [req.params.id])).rows;
  const assignments = (await pool.query('SELECT * FROM assignments WHERE subject_id=$1 ORDER BY due_at', [req.params.id])).rows;

  let doneTopics = [];
  let submittedAssignmentIds = [];
  if(req.user){
    doneTopics = (await pool.query(
      'SELECT topic_index FROM topic_progress WHERE user_id=$1 AND subject_id=$2',
      [req.user.id, req.params.id]
    )).rows.map(r=>r.topic_index);
    submittedAssignmentIds = (await pool.query(
      `SELECT assignment_id FROM submissions WHERE user_id=$1`, [req.user.id]
    )).rows.map(r=>r.assignment_id);
  }

  res.render('subject', { user: req.user, subject: subj, feed, assignments, doneTopics, submittedAssignmentIds });
});

// Simple keyword search across subjects/topics/tactics/feed
app.get('/api/search', async (req, res) => {
  const q = (req.query.q || '').toLowerCase().trim();
  if(q.length < 2) return res.json([]);
  const subjects = (await pool.query('SELECT * FROM subjects')).rows;
  const feed = (await pool.query('SELECT * FROM feed_posts')).rows;
  let results = [];

  subjects.forEach(s => {
    if(s.name.toLowerCase().includes(q)) results.push({label:s.name, sub:'Subject · '+s.type, url:`/subject/${s.id}`});
    (s.topics||[]).forEach(t => { if(t.toLowerCase().includes(q)) results.push({label:t, sub:'Topic in '+s.name, url:`/subject/${s.id}`}); });
    (s.tactics||[]).forEach(tc => { if((tc.t+tc.d).toLowerCase().includes(q)) results.push({label:tc.t, sub:'Tactic · '+s.name, url:`/subject/${s.id}`}); });
  });
  feed.forEach(f => { if((f.title+f.body).toLowerCase().includes(q)) results.push({label:f.title, sub:'Feed post', url:`/subject/${f.subject_id}`}); });

  res.json(results.slice(0, 8));
});

/* ---------------- Auth ---------------- */

app.get('/login', (req, res) => res.render('login', { user: req.user, error: null }));
app.get('/signup', (req, res) => res.render('signup', { user: req.user, error: null }));

app.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;
  const emailLower = (email || '').toLowerCase().trim();
  if(!name || !emailLower || !password || password.length < 6){
    return res.render('signup', { user: req.user, error: 'Fill all fields — password needs 6+ characters.' });
  }
  const existing = await pool.query('SELECT id FROM users WHERE email=$1', [emailLower]);
  if(existing.rows.length){
    return res.render('signup', { user: req.user, error: 'An account with this email already exists.' });
  }
  const role = emailLower === ADMIN_EMAIL ? 'admin' : 'student';
  const result = await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING *',
    [name, emailLower, hashPassword(password), role]
  );
  const user = result.rows[0];
  res.cookie('session', signSession(user), SESSION_COOKIE_OPTIONS);
  res.redirect(role==='admin' ? '/admin' : '/dashboard');
});

app.post('/login', async (req, res) => {
  const emailLower = (req.body.email || '').toLowerCase().trim();
  const password = req.body.password || '';
  const result = await pool.query('SELECT * FROM users WHERE email=$1', [emailLower]);
  const user = result.rows[0];
  if(!user || !checkPassword(password, user.password_hash)){
    return res.render('login', { user: req.user, error: 'Incorrect email or password.' });
  }
  await pool.query('UPDATE users SET visits = visits + 1, last_seen = NOW() WHERE id=$1', [user.id]);
  res.cookie('session', signSession(user), SESSION_COOKIE_OPTIONS);
  res.redirect(user.role==='admin' ? '/admin' : '/dashboard');
});

app.get('/logout', (req, res) => {
  res.clearCookie('session', { httpOnly:true, secure: process.env.NODE_ENV === 'production', sameSite:'lax', path:'/' });
  res.redirect('/');
});

/* ---------------- Student dashboard ---------------- */

app.get('/dashboard', requireAuth, async (req, res) => {
  const subjects = (await pool.query('SELECT * FROM subjects ORDER BY type, name')).rows;
  const assignments = (await pool.query(
    `SELECT a.*, s.name as subject_name FROM assignments a JOIN subjects s ON a.subject_id=s.id ORDER BY a.due_at`
  )).rows;
  const progressRows = (await pool.query('SELECT subject_id, topic_index FROM topic_progress WHERE user_id=$1', [req.user.id])).rows;
  const submissions = (await pool.query('SELECT assignment_id FROM submissions WHERE user_id=$1', [req.user.id])).rows.map(r=>r.assignment_id);

  const progressBySubject = {};
  progressRows.forEach(r => {
    progressBySubject[r.subject_id] = progressBySubject[r.subject_id] || [];
    progressBySubject[r.subject_id].push(r.topic_index);
  });

  const totalTopics = subjects.reduce((sum,s)=>sum+(s.topics||[]).length,0);
  const doneTopics = progressRows.length;
  const overallPct = totalTopics ? Math.round((doneTopics/totalTopics)*100) : 0;

  res.render('dashboard', {
    user: req.user, subjects, assignments, progressBySubject, submissions,
    overallPct, doneTopics
  });
});

app.post('/topic/:subjectId/:topicIndex/mark', requireAuth, async (req, res) => {
  await pool.query(
    `INSERT INTO topic_progress (user_id, subject_id, topic_index) VALUES ($1,$2,$3)
     ON CONFLICT (user_id, subject_id, topic_index) DO NOTHING`,
    [req.user.id, req.params.subjectId, req.params.topicIndex]
  );
  res.redirect(req.get('referer') || '/dashboard');
});

app.post('/assignment/:id/submit', requireAuth, async (req, res) => {
  await pool.query(
    `INSERT INTO submissions (assignment_id, user_id) VALUES ($1,$2)
     ON CONFLICT (assignment_id, user_id) DO NOTHING`,
    [req.params.id, req.user.id]
  );
  res.redirect(req.get('referer') || '/dashboard');
});

/* ---------------- Admin portal ---------------- */

app.get('/admin', requireAdmin, async (req, res) => {
  const subjects = (await pool.query('SELECT * FROM subjects ORDER BY type, name')).rows;
  res.render('admin', { user: req.user, subjects, tab: 'post', data: null });
});

app.get('/admin/:tab', requireAdmin, async (req, res) => {
  const subjects = (await pool.query('SELECT * FROM subjects ORDER BY type, name')).rows;
  let data = null;

  if(req.params.tab === 'assign'){
    data = (await pool.query(
      `SELECT a.*, s.name as subject_name FROM assignments a JOIN subjects s ON a.subject_id=s.id ORDER BY a.due_at DESC`
    )).rows;
  }
  if(req.params.tab === 'students'){
    data = (await pool.query(`SELECT * FROM users WHERE role != 'admin' ORDER BY joined_at DESC`)).rows;
  }
  if(req.params.tab === 'feed'){
    data = (await pool.query(
      `SELECT f.*, s.name as subject_name FROM feed_posts f JOIN subjects s ON f.subject_id=s.id ORDER BY f.created_at DESC`
    )).rows;
  }

  res.render('admin', { user: req.user, subjects, tab: req.params.tab, data });
});

app.post('/admin/post', requireAdmin, async (req, res) => {
  const { subjectId, type, title, body, mediaUrl } = req.body;
  await pool.query(
    'INSERT INTO feed_posts (subject_id, type, title, body, media_url, author) VALUES ($1,$2,$3,$4,$5,$6)',
    [subjectId, type, title, body, mediaUrl || null, req.user.name]
  );
  res.redirect('/admin/feed');
});

app.post('/admin/assignment', requireAdmin, async (req, res) => {
  const { subjectId, title, days } = req.body;
  const dueAt = new Date(Date.now() + (parseInt(days)||7) * 86400000);
  await pool.query(
    'INSERT INTO assignments (subject_id, title, due_at) VALUES ($1,$2,$3)',
    [subjectId, title, dueAt]
  );
  res.redirect('/admin/assign');
});

app.post('/admin/assignment/:id/delete', requireAdmin, async (req, res) => {
  await pool.query('DELETE FROM assignments WHERE id=$1', [req.params.id]);
  res.redirect('/admin/assign');
});

app.post('/admin/feed/:id/delete', requireAdmin, async (req, res) => {
  await pool.query('DELETE FROM feed_posts WHERE id=$1', [req.params.id]);
  res.redirect('/admin/feed');
});

app.listen(PORT, () => console.log(`HuntArts running on port ${PORT}`));
