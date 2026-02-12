const mongoose = require('mongoose');

const LectureSchema = new mongoose.Schema({
  title: { type: String, required: true },
  instructor: { type: String, default: "Anonymous" },
  audioUrl: { type: String, required: true },
  
  events: [
    {
      time: Number,
      type: { type: String }, 
      
      page: Number, 
      
      x: Number,
      y: Number,
      color: String,
      width: Number
    }
  ],
  duration: Number,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Lecture', LectureSchema);