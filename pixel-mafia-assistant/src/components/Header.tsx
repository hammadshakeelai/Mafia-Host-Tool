import { Link } from 'react-router-dom';
import { Ghost, BookOpen, LogOut } from 'lucide-react';
import { playClickSound } from '../lib/sounds';
import { setLocalGameCode } from '../lib/store';

export default function Header() {
  const handleLeave = () => {
    playClickSound();
    setLocalGameCode('');
    window.location.href = '/';
  };

  return (
    <header className="flex items-center justify-between p-4 border-b-4 border-black bg-white sticky top-0 z-10">
      <Link to="/" onClick={playClickSound} className="flex items-center gap-2 font-mono text-xl font-bold uppercase tracking-tighter">
        <Ghost className="w-6 h-6" />
        <span>Pixel Mafia</span>
      </Link>
      <nav className="flex items-center gap-4">
        <Link to="/rules" onClick={playClickSound} className="flex items-center gap-1 font-mono text-sm uppercase hover:bg-black hover:text-white px-2 py-1 transition-colors border-2 border-transparent hover:border-black">
          <BookOpen className="w-4 h-4" />
          <span className="hidden sm:inline">Rules</span>
        </Link>
        <button onClick={handleLeave} className="flex items-center gap-1 font-mono text-sm uppercase hover:bg-black hover:text-white px-2 py-1 transition-colors border-2 border-transparent hover:border-black">
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Leave</span>
        </button>
      </nav>
    </header>
  );
}
