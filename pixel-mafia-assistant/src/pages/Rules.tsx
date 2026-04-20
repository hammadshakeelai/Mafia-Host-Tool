import { motion } from 'framer-motion';
import { BookOpen, AlertTriangle, ShieldCheck, Skull } from 'lucide-react';
import { ROLE_INFO } from '../lib/gameLogic';

export default function Rules() {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto p-4 font-mono"
    >
      <div className="bg-white border-4 border-black p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] mb-8">
        <div className="flex items-center gap-4 mb-8 border-b-4 border-black pb-4">
          <BookOpen className="w-12 h-12" />
          <h1 className="text-4xl font-black uppercase tracking-tighter">How to Play</h1>
        </div>

        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-black uppercase mb-4 flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-yellow-500" />
              The Basics
            </h2>
            <p className="font-bold leading-relaxed mb-4">
              Mafia is a game of deception, deduction, and survival. The town is divided into two main factions: the uninformed majority (Villagers) and the informed minority (Mafia).
            </p>
            <p className="font-bold leading-relaxed">
              The game alternates between two phases: <span className="bg-black text-white px-2 py-1 uppercase">Night</span> and <span className="bg-yellow-300 border-2 border-black px-2 py-1 uppercase">Day</span>.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-black uppercase mb-4 flex items-center gap-2">
              <Skull className="w-6 h-6 text-red-500" />
              Night Phase
            </h2>
            <ul className="list-disc list-inside space-y-2 font-bold ml-4">
              <li>Everyone closes their eyes ("goes to sleep").</li>
              <li>The Host wakes up specific roles one by one.</li>
              <li>The Mafia wakes up together and silently chooses one person to eliminate.</li>
              <li>The Doctor wakes up and chooses one person to protect.</li>
              <li>The Police/Inspector wakes up and points to one person to investigate. The Host nods if they are Mafia.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-black uppercase mb-4 flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-blue-500" />
              Day Phase
            </h2>
            <ul className="list-disc list-inside space-y-2 font-bold ml-4">
              <li>Everyone opens their eyes.</li>
              <li>The Host announces who was eliminated during the night (if anyone).</li>
              <li>The town discusses and debates who they think the Mafia is.</li>
              <li>Players can nominate someone to be voted out.</li>
              <li>If a majority votes to eliminate someone, they are removed from the game and their role is revealed.</li>
            </ul>
          </section>
        </div>
      </div>

      <div className="bg-gray-100 border-4 border-black p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
        <h2 className="text-3xl font-black uppercase mb-8 border-b-4 border-black pb-4">Roles</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Object.entries(ROLE_INFO).map(([role, info]) => (
            <div key={role} className="bg-white border-2 border-black p-4 flex gap-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <div className="w-24 h-24 border-2 border-black flex-shrink-0 bg-gray-50">
                <img src={info.image} alt={role} className="w-full h-full object-cover" style={{ imageRendering: 'pixelated' }} />
              </div>
              <div>
                <h3 className="text-xl font-black uppercase mb-1">{role}</h3>
                <p className="text-sm font-bold text-gray-600 mb-2">{info.description}</p>
                <p className="text-xs font-bold leading-tight">{info.rules}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
