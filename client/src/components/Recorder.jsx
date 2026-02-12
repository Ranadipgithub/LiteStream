import React, { useRef, useState, useEffect } from 'react';

const Recorder = () => {
  const canvasRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const eventsRef = useRef([]); 
  const startTimeRef = useRef(null);
  const historyRef = useRef({}); 

  const [isRecording, setIsRecording] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPage, setCurrentPage] = useState(0); 
  const [audioUrl, setAudioUrl] = useState(null);

  useEffect(() => {
    initCanvas();
  }, []);

  const initCanvas = () => {
    const canvas = canvasRef.current;
    canvas.width = 800; 
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const changePage = (direction) => {
    if (!isRecording) return;
    const newPage = currentPage + direction;
    if (newPage < 0) return;
    eventsRef.current.push({ type: 'PAGE_CHANGE', page: newPage, time: Date.now() - startTimeRef.current });
    setCurrentPage(newPage);
    redrawCanvas(newPage);
  };

  const redrawCanvas = (targetPage) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();
    const pageStrokes = historyRef.current[targetPage] || [];
    pageStrokes.forEach(stroke => {
      const x = stroke.x * 800;
      const y = stroke.y * 600;
      if (stroke.type === 'start') { ctx.beginPath(); ctx.moveTo(x, y); }
      else if (stroke.type === 'draw') { ctx.lineTo(x, y); ctx.stroke(); }
    });
  };

  const uploadLecture = async (audioBlob, events, meta) => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');
    formData.append('events', JSON.stringify(events));
    formData.append('meta', JSON.stringify(meta));
    formData.append('title', `Class with ${currentPage + 1} Pages`);
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/upload`, { method: 'POST', body: formData });
      if (response.ok) alert("✅ Class Saved!");
      else alert("❌ Upload Failed");
    } catch (error) { alert("❌ Server Error"); }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      mediaRecorderRef.current.start();
      eventsRef.current = [];
      historyRef.current = {}; 
      startTimeRef.current = Date.now();
      setCurrentPage(0);
      setIsRecording(true);
      setAudioUrl(null);
      initCanvas(); 
    } catch (err) { alert("Microphone Error"); }
  };

  const stopRecording = () => {
    if (!mediaRecorderRef.current) return;
    mediaRecorderRef.current.stop();
    setIsRecording(false);
    mediaRecorderRef.current.onstop = () => {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      setAudioUrl(URL.createObjectURL(audioBlob));
      const meta = { duration: Date.now() - startTimeRef.current, canvasWidth: 800, canvasHeight: 600, totalPages: currentPage + 1 };
      uploadLecture(audioBlob, eventsRef.current, meta);
    };
  };

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height)
    };
  };

  const recordStroke = (type, x, y) => {
    const event = { type, x: x / 800, y: y / 600, time: Date.now() - startTimeRef.current, page: currentPage, color: 'white' };
    eventsRef.current.push(event);
    if (!historyRef.current[currentPage]) historyRef.current[currentPage] = [];
    historyRef.current[currentPage].push(event);
  };

  const startDrawing = (e) => {
    if (!isRecording) return;
    setIsDrawing(true);
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath(); ctx.moveTo(x, y);
    recordStroke('start', x, y);
  };

  const draw = (e) => {
    if (!isDrawing || !isRecording) return;
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.lineTo(x, y); ctx.stroke();
    recordStroke('draw', x, y);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    recordStroke('end', 0, 0);
  };

  // --- NEW LAYOUT: Full Screen Sidebar ---
  return (
    <div className="flex h-screen bg-slate-950 text-white overflow-hidden">
      
      {/* 1. LEFT SIDEBAR (Fills the blank space) */}
      <div className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col p-4 z-10 shadow-xl">
        <h1 className="text-xl font-bold text-blue-400 mb-6 tracking-tight">LiteStream Studio</h1>
        
        {/* Page Controls */}
        <div className="mb-8">
          <p className="text-xs font-bold text-slate-500 uppercase mb-3 tracking-wider">Pages</p>
          <div className="flex items-center justify-between bg-slate-800 p-2 rounded-lg mb-2">
             <button disabled={!isRecording} onClick={() => changePage(-1)} className="p-2 hover:bg-slate-700 rounded disabled:opacity-30">←</button>
             <span className="font-mono font-bold">Page {currentPage + 1}</span>
             <button disabled={!isRecording} onClick={() => changePage(1)} className="p-2 hover:bg-slate-700 rounded disabled:opacity-30">→</button>
          </div>
          <p className="text-[10px] text-slate-500 text-center">Use arrows to flip pages</p>
        </div>

        {/* Recording Controls */}
        <div className="mb-auto">
          <p className="text-xs font-bold text-slate-500 uppercase mb-3 tracking-wider">Session</p>
          {!isRecording ? (
            <button onClick={startRecording} className="w-full py-3 bg-red-600 hover:bg-red-700 rounded-lg font-bold flex items-center justify-center gap-2 transition-all">
               <div className="w-3 h-3 bg-white rounded-full"></div> Start Rec
            </button>
          ) : (
            <button onClick={stopRecording} className="w-full py-3 bg-slate-700 hover:bg-slate-600 border border-red-500/50 rounded-lg font-bold flex items-center justify-center gap-2 animate-pulse">
               <div className="w-3 h-3 bg-red-500 rounded-sm"></div> Stop Rec
            </button>
          )}
        </div>

        {/* Status Footer */}
        <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-500">
           {isRecording ? "System Recording..." : "⚪System Ready"}
        </div>
      </div>

      {/* 2. MAIN AREA (Canvas) */}
      <div className="flex-1 bg-slate-950 flex flex-col relative">
        {/* Top Bar */}
        <div className="h-14 border-b border-slate-800 bg-slate-900/50 flex items-center px-6 justify-between">
            <span className="text-sm text-slate-400">Untitled Session</span>
            <div className="flex gap-2">
                <span className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50"></span>
                <span className="w-3 h-3 rounded-full bg-yellow-500/20 border border-yellow-500/50"></span>
                <span className="w-3 h-3 rounded-full bg-green-500/20 border border-green-500/50"></span>
            </div>
        </div>

        {/* Canvas Stage - Centered in the remaining space */}
        <div className="flex-1 flex items-center justify-center p-8 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]">
           <div className="relative shadow-2xl shadow-black border border-slate-700 rounded-lg overflow-hidden">
             <canvas 
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                className="block cursor-crosshair bg-black"
                style={{ width: '800px', height: '600px' }}
             />
             {/* "Live" Badge */}
             {isRecording && (
                <div className="absolute top-4 right-4 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded animate-pulse pointer-events-none">
                  REC
                </div>
             )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default Recorder;