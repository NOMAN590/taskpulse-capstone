import React, { useState, useEffect } from 'react';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [isRegistering, setIsRegistering] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('member');

  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [tasks, setTasks] = useState([]);

  const [projectTitle, setProjectTitle] = useState('');
  const [taskTitle, setTaskTitle] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    const endpoint = isRegistering ? '/api/auth/register' : '/api/auth/login';
    const body = isRegistering ? { name, email, password, role } : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    setToken('');
    setUser(null);
    setProjects([]);
    setSelectedProject(null);
  };

  const fetchProjects = () => {
    if (!token) return;
    fetch('/api/projects', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(data => setProjects(Array.isArray(data) ? data : []))
      .catch(() => setError('Failed to load projects'));
  };

  useEffect(() => {
    fetchProjects();
  }, [token]);

  const fetchTasks = (projectId) => {
    fetch(`/api/projects/${projectId}/tasks`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(data => setTasks(Array.isArray(data) ? data : []));
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projectTitle.trim()) return;
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title: projectTitle }),
      });
      const newProj = await res.json();
      if (!res.ok) throw new Error(newProj.error);
      setProjects([...projects, newProj]);
      setProjectTitle('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteProject = async (id, e) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setProjects(projects.filter(p => p.id !== id));
      if (selectedProject?.id === id) setSelectedProject(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim() || !selectedProject) return;
    const res = await fetch(`/api/projects/${selectedProject.id}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title: taskTitle }),
    });
    const newTask = await res.json();
    setTasks([...tasks, newTask]);
    setTaskTitle('');
  };

  const handleUpdateTaskStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'todo' ? 'in_progress' : currentStatus === 'in_progress' ? 'done' : 'todo';
    const res = await fetch(`/api/tasks/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    const updated = await res.json();
    setTasks(tasks.map(t => (t.id === id ? updated : t)));
  };

  const handleDeleteTask = async (id) => {
    await fetch(`/api/tasks/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setTasks(tasks.filter(t => t.id !== id));
  };

  if (!token) {
    return (
      <div style={styles.authContainer}>
        <div style={styles.authCard}>
          <h1 style={styles.logo}>TaskPulse</h1>
          <p style={styles.subText}>{isRegistering ? 'Create your workspace account' : 'Sign in to access projects'}</p>
          
          {error && <div style={styles.errorBox}>{error}</div>}

          <form onSubmit={handleAuth} style={styles.form}>
            {isRegistering && (
              <>
                <input
                  type="text"
                  placeholder="Full Name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  style={styles.input}
                  required
                />
                <select value={role} onChange={e => setRole(e.target.value)} style={styles.input}>
                  <option value="member">Role: Member</option>
                  <option value="admin">Role: Admin</option>
                </select>
              </>
            )}
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={styles.input}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              style={styles.input}
              required
            />
            <button type="submit" disabled={loading} style={styles.primaryBtn}>
              {loading ? 'Processing...' : isRegistering ? 'Register' : 'Sign In'}
            </button>
          </form>

          <button onClick={() => setIsRegistering(!isRegistering)} style={styles.switchBtn}>
            {isRegistering ? 'Already have an account? Sign In' : "Don't have an account? Register"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.appLayout}>
      <aside style={styles.sidebar}>
        <div>
          <h2 style={styles.logo}>TaskPulse</h2>
          <nav style={{ marginTop: '20px' }}>
            <button onClick={() => setSelectedProject(null)} style={styles.navBtn}>
              📊 Dashboard
            </button>
          </nav>
        </div>

        <div style={styles.userProfile}>
          <div style={{ fontSize: '13px', color: '#94a3b8' }}>Logged in as:</div>
          <div style={{ fontWeight: '600' }}>{user?.name || user?.email}</div>
          <div style={{ fontSize: '12px', color: '#6366f1', textTransform: 'uppercase', fontWeight: 'bold' }}>
            Role: {user?.role}
          </div>
          <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
        </div>
      </aside>

      <main style={styles.mainContent}>
        {error && <div style={styles.errorBox}>{error}</div>}

        {!selectedProject ? (
          <div>
            <div style={styles.header}>
              <h2>Projects Dashboard</h2>
            </div>

            <form onSubmit={handleCreateProject} style={styles.inlineForm}>
              <input
                type="text"
                placeholder="New Project Title..."
                value={projectTitle}
                onChange={e => setProjectTitle(e.target.value)}
                style={styles.input}
              />
              <button type="submit" style={styles.primaryBtn}>Create Project</button>
            </form>

            <div style={styles.grid}>
              {projects.map(p => (
                <div
                  key={p.id}
                  onClick={() => { setSelectedProject(p); fetchTasks(p.id); }}
                  style={styles.card}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, color: '#f8fafc' }}>{p.title}</h3>
                    {user?.role === 'admin' && (
                      <button onClick={(e) => handleDeleteProject(p.id, e)} style={styles.deleteBtn}>
                        Delete
                      </button>
                    )}
                  </div>
                  <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '10px' }}>Click to view tasks →</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <button onClick={() => setSelectedProject(null)} style={styles.backBtn}>← Back to Projects</button>
            <div style={styles.header}>
              <h2>Project: {selectedProject.title}</h2>
            </div>

            <form onSubmit={handleCreateTask} style={styles.inlineForm}>
              <input
                type="text"
                placeholder="New Task Title..."
                value={taskTitle}
                onChange={e => setTaskTitle(e.target.value)}
                style={styles.input}
              />
              <button type="submit" style={styles.primaryBtn}>Add Task</button>
            </form>

            <div style={styles.taskList}>
              {tasks.map(t => (
                <div key={t.id} style={styles.taskItem}>
                  <div>
                    <div style={{ fontWeight: '600' }}>{t.title}</div>
                    <span style={styles.statusBadge(t.status)}>{t.status.replace('_', ' ')}</span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => handleUpdateTaskStatus(t.id, t.status)} style={styles.actionBtn}>
                      Next Status
                    </button>
                    <button onClick={() => handleDeleteTask(t.id)} style={styles.deleteBtn}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  authContainer: { minHeight: '100vh', backgroundColor: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' },
  authCard: { width: '100%', maxWidth: '400px', backgroundColor: '#1e293b', padding: '32px', borderRadius: '12px', color: '#fff' },
  logo: { color: '#6366f1', margin: '0 0 8px 0', fontSize: '28px', fontWeight: 'bold' },
  subText: { color: '#94a3b8', fontSize: '14px', marginBottom: '24px' },
  form: { display: 'flex', flexDirection: 'column', gap: '12px' },
  input: { padding: '12px', borderRadius: '6px', border: '1px solid #334155', backgroundColor: '#0f172a', color: '#fff', outline: 'none' },
  primaryBtn: { backgroundColor: '#6366f1', color: '#fff', border: 'none', padding: '12px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' },
  switchBtn: { marginTop: '16px', background: 'none', border: 'none', color: '#818cf8', cursor: 'pointer', fontSize: '13px' },
  errorBox: { backgroundColor: '#ef444420', border: '1px solid #ef4444', color: '#fca5a5', padding: '10px', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' },
  appLayout: { display: 'flex', minHeight: '100vh', backgroundColor: '#0f172a', color: '#fff', fontFamily: 'sans-serif' },
  sidebar: { width: '240px', backgroundColor: '#1e293b', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRight: '1px solid #334155' },
  navBtn: { width: '100%', padding: '10px', backgroundColor: '#334155', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer', textAlign: 'left' },
  userProfile: { borderTop: '1px solid #334155', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '4px' },
  logoutBtn: { marginTop: '10px', backgroundColor: '#ef444420', color: '#fca5a5', border: '1px solid #ef4444', padding: '6px', borderRadius: '4px', cursor: 'pointer' },
  mainContent: { flex: 1, padding: '32px' },
  header: { marginBottom: '24px' },
  inlineForm: { display: 'flex', gap: '12px', marginBottom: '24px', maxWidth: '500px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' },
  card: { backgroundColor: '#1e293b', padding: '20px', borderRadius: '8px', border: '1px solid #334155', cursor: 'pointer' },
  taskList: { display: 'flex', flexDirection: 'column', gap: '10px', maxWidth: '600px' },
  taskItem: { backgroundColor: '#1e293b', padding: '16px', borderRadius: '8px', border: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  actionBtn: { backgroundColor: '#334155', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' },
  deleteBtn: { backgroundColor: '#ef444420', color: '#fca5a5', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' },
  backBtn: { backgroundColor: 'transparent', color: '#818cf8', border: 'none', cursor: 'pointer', padding: 0, marginBottom: '16px' },
  statusBadge: (status) => ({
    display: 'inline-block',
    marginTop: '6px',
    padding: '2px 8px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    backgroundColor: status === 'done' ? '#22c55e20' : status === 'in_progress' ? '#eab30820' : '#64748b20',
    color: status === 'done' ? '#4ade80' : status === 'in_progress' ? '#fde047' : '#cbd5e1',
  }),
};