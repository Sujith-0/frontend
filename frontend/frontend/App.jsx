import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null); 
  const [notes, setNotes] = useState([]);
  
 
  const [authMode, setAuthMode] = useState('login');
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [newNote, setNewNote] = useState('');
  const [search, setSearch] = useState('');
  const [editingBio, setEditingBio] = useState(false);
  const [bioInput, setBioInput] = useState('');

  
  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const url = authMode === 'login' ? '/auth/login' : '/auth/register';
      const res = await axios.post(`${API}${url}`, formData);
      if (authMode === 'login') {
        setToken(res.data.token);
        localStorage.setItem('token', res.data.token);
        fetchProfile(res.data.token);
        fetchNotes(res.data.token);
      } else {
        alert('Registered! Please login.');
        setAuthMode('login');
      }
    } catch (err) { alert('Auth failed. Check credentials.'); }
  };

  const fetchProfile = async (t) => {
    const res = await axios.get(`${API}/profile`, { headers: { Authorization: `Bearer ${t}` } });
    setUser(res.data);
    setBioInput(res.data.bio);
  };

  const updateProfile = async () => {
    const res = await axios.put(`${API}/profile`, { bio: bioInput }, authHeader);
    setUser(res.data);
    setEditingBio(false);
  };

  const fetchNotes = async (t = token, query = '') => {
    const res = await axios.get(`${API}/notes?search=${query}`, { headers: { Authorization: `Bearer ${t}` } });
    setNotes(res.data);
  };

  const addNote = async (e) => {
    e.preventDefault();
    if (!newNote) return; 
    await axios.post(`${API}/notes`, { content: newNote }, authHeader);
    setNewNote('');
    fetchNotes();
  };

  const deleteNote = async (id) => {
    await axios.delete(`${API}/notes/${id}`, authHeader);
    fetchNotes();
  };

  const logout = () => { 
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  
  useEffect(() => {
    if (token) {
      fetchProfile(token);
      fetchNotes(token);
    }
  }, [token]);



 
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded shadow-md w-96">
          <h2 className="text-2xl font-bold mb-4">{authMode === 'login' ? 'Login' : 'Register'}</h2>
          <form onSubmit={handleAuth} className="space-y-4">
            <input 
              className="w-full p-2 border rounded"
              placeholder="Username" 
              required
              onChange={e => setFormData({...formData, username: e.target.value})} 
            />
            <input 
              className="w-full p-2 border rounded"
              type="password" placeholder="Password" 
              required
              onChange={e => setFormData({...formData, password: e.target.value})} 
            />
            <button className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700">
              {authMode === 'login' ? 'Login' : 'Sign Up'}
            </button>
          </form>
          <button onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} className="mt-4 text-blue-500 text-sm">
            {authMode === 'login' ? 'Need an account? Register' : 'Have an account? Login'}
          </button>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
          <button onClick={logout} className="bg-red-500 text-white px-4 py-2 rounded">Logout</button>
        </div>

        {/* Profile Section  */}
        <div className="bg-white p-6 rounded shadow mb-6">
          <h2 className="text-xl font-bold mb-2">My Profile</h2>
          {user && (
            <div>
              <p><strong>Username:</strong> {user.username}</p>
              <div className="mt-2 flex items-center gap-2">
                <strong>Bio:</strong> 
                {editingBio ? (
                  <>
                    <input className="border p-1" value={bioInput} onChange={e => setBioInput(e.target.value)} />
                    <button onClick={updateProfile} className="text-green-600 text-sm">Save</button>
                  </>
                ) : (
                  <>
                    <span>{user.bio}</span>
                    <button onClick={() => setEditingBio(true)} className="text-blue-600 text-xs ml-2">Edit</button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Notes CRUD & Search Section [cite: 23, 24] */}
        <div className="bg-white p-6 rounded shadow">
          <h2 className="text-xl font-bold mb-4">My Notes</h2>
          
          <div className="flex gap-2 mb-6">
            <input 
              className="flex-1 p-2 border rounded"
              placeholder="Search notes..." 
              value={search}
              onChange={(e) => { setSearch(e.target.value); fetchNotes(token, e.target.value); }} 
            />
          </div>

          <form onSubmit={addNote} className="mb-6 flex gap-2">
            <input 
              className="flex-1 p-2 border rounded bg-gray-50"
              placeholder="Write a new note..." 
              value={newNote}
              onChange={e => setNewNote(e.target.value)}
            />
            <button className="bg-green-600 text-white px-6 py-2 rounded">Add</button>
          </form>

          <ul className="space-y-3">
            {notes.map(note => (
              <li key={note._id} className="p-3 border rounded flex justify-between items-center bg-gray-50">
                <span>{note.content}</span>
                <button onClick={() => deleteNote(note._id)} className="text-red-500 hover:text-red-700">Delete</button>
              </li>
            ))}
            {notes.length === 0 && <p className="text-gray-400">No notes found.</p>}
          </ul>
        </div>
      </div>
    </div>
  );
}