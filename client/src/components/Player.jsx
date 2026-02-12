import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";

const Player = () => {
  const { id } = useParams();

  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const animationRef = useRef(null);

  const eventsRef = useRef([]);
  const processedIndexRef = useRef(0);
  const activePageRef = useRef(0);

  const [lecture, setLecture] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const fetchLecture = async () => {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_BACKEND_URL}/api/lectures/${id}`,
        );
        const data = await res.json();
        setLecture(data);
        eventsRef.current = data.events;
        setLoading(false);
      } catch (err) {
        console.error("Error:", err);
        setLoading(false);
      }
    };
    fetchLecture();
  }, [id]);

  const restorePage = (ctx, targetPage, limitIndex) => {
    const width = 800;
    const height = 600;

    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);

    ctx.beginPath();

    for (let i = 0; i < limitIndex; i++) {
      const e = eventsRef.current[i];
      if (e.page === targetPage) {
        if (e.type === "start") {
          ctx.beginPath();
          ctx.moveTo(e.x * width, e.y * height);
        } else if (e.type === "draw") {
          ctx.lineTo(e.x * width, e.y * height);
          ctx.stroke();
        }
      }
    }
  };

  const renderLoop = () => {
    if (!audioRef.current || !canvasRef.current) return;

    const currentTime = audioRef.current.currentTime * 1000;
    const events = eventsRef.current;
    const ctx = canvasRef.current.getContext("2d");
    const width = 800;
    const height = 600;

    let index = processedIndexRef.current;

    while (index < events.length && events[index].time <= currentTime) {
      const event = events[index];

      if (event.type === "PAGE_CHANGE") {
        activePageRef.current = event.page;

        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, width, height);
        ctx.beginPath();

        restorePage(ctx, event.page, index);
      } else {
        const eventPage = event.page !== undefined ? event.page : 0;

        if (eventPage === activePageRef.current) {
          if (event.type === "start") {
            ctx.beginPath();
            ctx.moveTo(event.x * width, event.y * height);
          } else if (event.type === "draw") {
            ctx.lineTo(event.x * width, event.y * height);
            ctx.stroke();
          }
        }
      }
      index++;
    }

    processedIndexRef.current = index;

    if (!audioRef.current.paused) {
      animationRef.current = requestAnimationFrame(renderLoop);
    }
  };

  const handlePlay = () => {
    setIsPlaying(true);
    if (audioRef.current.paused) audioRef.current.play();
    renderLoop();
  };

  const handlePause = () => {
    setIsPlaying(false);
    if (!audioRef.current.paused) audioRef.current.pause();
    cancelAnimationFrame(animationRef.current);
  };

  const handleSeek = (e) => {
    processedIndexRef.current = 0;
    activePageRef.current = 0;

    const ctx = canvasRef.current.getContext("2d");
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 800, 600);

    renderLoop();
  };

  useEffect(() => {
    if (!loading && canvasRef.current) {
      const canvas = canvasRef.current;

      canvas.width = 800;
      canvas.height = 600;

      const ctx = canvas.getContext("2d");
      ctx.strokeStyle = "white";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, 800, 600);

      console.log("Canvas Initialized with Resolution: 800x600");
    }
  }, [loading]);

  if (loading)
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
        <p className="text-slate-400 font-mono animate-pulse">
          Loading Class...
        </p>
      </div>
    );

  return (
    <div className="flex flex-col items-center min-h-screen bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black text-white p-6">
      <div className="w-full max-w-212.5 mb-8 flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-3xl font-bold bg-linear-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            {lecture.title}
          </h1>
          <p className="text-slate-500 text-sm mt-1 font-mono">
            Recorded Session • ID:{" "}
            <span className="text-slate-400">{id.slice(-6)}</span>
          </p>
        </div>
        <div
          className={`px-4 py-1.5 rounded-full text-xs font-bold border ${isPlaying ? "bg-green-500/10 border-green-500/50 text-green-400" : "bg-yellow-500/10 border-yellow-500/50 text-yellow-400"}`}
        >
          {isPlaying ? "● LIVE SYNC" : "⏸ PAUSED"}
        </div>
      </div>

      {/* Main Stage (Canvas) */}
      <div className="relative group">
        <div className="absolute -inset-1 bg-linear-to-r from-blue-600 to-purple-600 rounded-xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>

        <div className="relative rounded-xl overflow-hidden shadow-2xl shadow-black border border-slate-800 bg-black">
          <canvas
            ref={canvasRef}
            className="block cursor-crosshair touch-none"
            style={{ width: "800px", height: "600px" }}
          />

          <div className="absolute top-4 right-4 backdrop-blur-md bg-white/10 border border-white/20 px-3 py-1.5 rounded-lg flex items-center gap-2 shadow-lg">
            <div
              className={`w-2 h-2 rounded-full ${isPlaying ? "bg-red-500 animate-pulse" : "bg-slate-400"}`}
            ></div>
            <span className="text-xs font-medium text-slate-200 tracking-wide">
              {isPlaying ? "Playing" : "Ready"}
            </span>
          </div>
        </div>
      </div>

      {/* Control Deck */}
      <div className="w-full max-w-200 mt-8 p-4 bg-slate-900/50 backdrop-blur-sm rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-xs text-slate-400 font-medium px-1">
            <span>AUDIO CONTROLS</span>
            <span>LITESTREAM PLAYER v1.0</span>
          </div>
          <audio
            ref={audioRef}
            src={lecture.audioUrl}
            controls
            className="w-full h-10 accent-blue-500 hover:accent-blue-400 transition-colors"
            onPlay={handlePlay}
            onPause={handlePause}
            onSeeked={handleSeek}
          />
        </div>
      </div>
    </div>
  );
};

export default Player;
