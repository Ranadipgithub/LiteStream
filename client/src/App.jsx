import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Recorder from './components/Recorder';
import Player from './components/Player';

const Home = () => {
  const [lectures, setLectures] = useState([]);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_BACKEND_URL}/api/lectures`)
      .then(res => res.json())
      .then(data => setLectures(data));
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-10">
      <h1 className="text-4xl font-bold mb-8 text-center text-blue-500">LiteStream</h1>
      
      <div className="text-center mb-10">
        <Link to="/record" className="bg-green-600 px-6 py-3 rounded-full text-lg font-bold hover:bg-green-700">
          + Create New Class
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        {lectures.map(lecture => (
          <div key={lecture._id} className="bg-gray-800 p-6 rounded-lg border border-gray-700 hover:border-blue-500 transition">
            <h3 className="text-xl font-bold mb-2">{lecture.title}</h3>
            <p className="text-gray-400 text-sm mb-4">Duration: {(lecture.duration / 1000).toFixed(1)}s</p>
            <Link to={`/play/${lecture._id}`} className="text-blue-400 hover:underline">
              ▶ Watch Class
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/record" element={<Recorder />} />
        <Route path="/play/:id" element={<Player />} />
      </Routes>
    </Router>
  );
}

export default App;