const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const Lecture = require('./models/Lecture'); 
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './uploads';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `audio-${Date.now()}${path.extname(file.originalname)}`);
  }
});
const upload = multer({ storage });

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/litestream')
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.log('DB Error:', err));

app.post('/api/upload', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).send("No Audio File Uploaded");

    console.log("Received Upload Request");

    let events;
    let meta;
    
    try {
      events = JSON.parse(req.body.events); 
      meta = JSON.parse(req.body.meta);
    } catch (parseErr) {
      console.error("JSON Parse Error:", parseErr);
      return res.status(400).send("Invalid JSON format in events or meta");
    }

    const newLecture = new Lecture({
      title: req.body.title || "Untitled Lecture",
      audioUrl: `${process.env.BACKEND_URL}/uploads/${req.file.filename}`,
      events: events,
      duration: meta.duration
    });

    await newLecture.save();

    console.log("Lecture Saved Successfully:", newLecture.title);
    res.status(201).json({ message: "Upload Successful", id: newLecture._id });

  } catch (error) {
    console.error("Server Error:", error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/lectures', async (req, res) => {
  try {
    const lectures = await Lecture.find().sort({ createdAt: -1 });
    res.json(lectures);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/lectures/:id', async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.id);
    if (!lecture) return res.status(404).json({ message: 'Lecture not found' });
    res.json(lecture);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));