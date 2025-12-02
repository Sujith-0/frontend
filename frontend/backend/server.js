require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
app.use(express.json());
app.use(cors());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.error(err));

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  bio: { type: String, default: "Frontend Developer Intern" } // Profile field
});
const User = mongoose.model('User', userSchema);

const noteSchema = new mongoose.Schema({
  content: { type: String, required: true },
  category: { type: String, default: 'General' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});
const Note = mongoose.model('Note', noteSchema);


const auth = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).send('Access Denied');
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).send('Invalid Token');
    req.user = user;
    next();
  });
};


app.post('/api/auth/register', async (req, res) => {
  const { username, password } = req.body;
  const hashed = await bcrypt.hash(password, 10); // Password hashing [cite: 27]
  try {
    const user = new User({ username, password: hashed });
    await user.save();
    res.status(201).json({ message: 'Registered' });
  } catch (e) { res.status(500).json({ error: 'User exists' }); }
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(400).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
  res.json({ token, user: { username: user.username, bio: user.bio } });
});


app.get('/api/profile', auth, async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  res.json(user);
});

app.put('/api/profile', auth, async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, { bio: req.body.bio }, { new: true }).select('-password');
  res.json(user);
});


app.get('/api/notes', auth, async (req, res) => {
  const { search } = req.query;
  const query = { userId: req.user.id };
  if (search) {
    query.content = { $regex: search, $options: 'i' }; // Basic search logic
  }
  const notes = await Note.find(query);
  res.json(notes);
});

app.post('/api/notes', auth, async (req, res) => {
  const note = new Note({ ...req.body, userId: req.user.id });
  await note.save();
  res.json(note);
});

app.delete('/api/notes/:id', auth, async (req, res) => {
  await Note.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  res.json({ message: 'Deleted' });
});

app.listen(5000, () => console.log('Server running on 5000'));