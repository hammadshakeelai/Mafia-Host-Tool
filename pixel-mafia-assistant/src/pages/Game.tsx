import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Skull, Heart, Shield, Eye, Settings, Play, RefreshCw, Users } from 'lucide-react';
import { db, auth } from '../firebase';
import { doc, onSnapshot, collection, updateDoc, getDoc } from 'firebase/firestore';
import { playClickSound, playDeathSound, playRoleRevealSound } from '../lib/sounds';
import { ROLE_INFO } from '../lib/gameLogic';

export default function Game() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [game, setGame] = useState<any>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [myRole, setMyRole] = useState<string | null>(null);
  const [allRoles, setAllRoles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [showRole, setShowRole] = useState(false);

  useEffect(() => {
    if (!code || !auth.currentUser) return;

    const uid = auth.currentUser.uid;

    const unsubGame = onSnapshot(doc(db, 'games', code), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setGame(data);
        if (data.status === 'waiting' || data.status === 'finished') {
          navigate(`/lobby/${code}`);
        }
      } else {
        navigate('/');
      }
    }, (error) => console.error("Game snapshot error:", error));

    const unsubPlayers = onSnapshot(collection(db, `games/${code}/players`), (snapshot) => {
      const p = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPlayers(p);
    }, (error) => console.error("Players snapshot error:", error));

    const unsubMyRole = onSnapshot(doc(db, `games/${code}/roles`, uid), (doc) => {
      if (doc.exists()) {
        setMyRole(doc.data().role);
      }
    }, (error) => console.error("Role snapshot error:", error));

    // If host, fetch all roles
    let unsubAllRoles = () => {};
    if (game?.hostId === uid) {
      unsubAllRoles = onSnapshot(collection(db, `games/${code}/roles`), (snapshot) => {
        const roles: Record<string, string> = {};
        snapshot.docs.forEach(doc => {
          roles[doc.id] = doc.data().role;
        });
        setAllRoles(roles);
      }, (error) => console.error("All roles snapshot error:", error));
    }

    setLoading(false);

    return () => {
      unsubGame();
      unsubPlayers();
      unsubMyRole();
      unsubAllRoles();
    };
  }, [code, navigate, game?.hostId]);

  const handleToggleAlive = async (playerId: string, currentAlive: boolean) => {
    if (!game || !code || auth.currentUser?.uid !== game.hostId) return;
    playDeathSound();
    await updateDoc(doc(db, `games/${code}/players`, playerId), {
      isAlive: !currentAlive
    });
  };

  const [showEndConfirm, setShowEndConfirm] = useState(false);

  const handleEndGame = async () => {
    if (!game || !code || auth.currentUser?.uid !== game.hostId) return;
    playClickSound();
    await updateDoc(doc(db, 'games', code), {
      status: 'waiting'
    });
  };

  const handleRevealRole = () => {
    playRoleRevealSound();
    setShowRole(true);
  };

  if (loading) return <div className="p-8 font-mono text-center uppercase font-bold">Loading...</div>;

  const isHost = auth.currentUser?.uid === game?.hostId;
  const defaultRoleInfo = {
    image: `https://api.dicebear.com/9.x/pixel-art/svg?seed=${myRole}&backgroundColor=e5e7eb`,
    description: 'A custom role created by the host.',
    rules: 'Follow the instructions given by the host.'
  };
  const roleInfo = myRole ? (ROLE_INFO[myRole] || defaultRoleInfo) : null;
  const activePlayers = players.filter(p => p.isPlaying !== false);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto p-4 font-mono"
    >
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Player Role Section */}
        <div className="flex-1">
          <div className="bg-white border-4 border-black p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] h-full flex flex-col items-center justify-center text-center">
            {isHost && game?.hostPlaying === false ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Eye className="w-24 h-24 mb-6 text-gray-400" />
                <h2 className="text-3xl font-black uppercase mb-4">Moderator</h2>
                <p className="text-gray-500 font-bold uppercase mb-8 max-w-xs">
                  You are not playing this round. Guide the players through the game!
                </p>
              </div>
            ) : !showRole ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Eye className="w-24 h-24 mb-6 animate-pulse" />
                <h2 className="text-3xl font-black uppercase mb-4">Secret Role</h2>
                <p className="text-gray-500 font-bold uppercase mb-8 max-w-xs">
                  Make sure no one is looking at your screen!
                </p>
                <button 
                  onClick={handleRevealRole}
                  className="bg-black text-white px-8 py-4 font-black uppercase text-xl hover:bg-gray-800 transition-colors shadow-[4px_4px_0px_0px_rgba(200,200,200,1)]"
                >
                  Reveal Role
                </button>
              </div>
            ) : (
              <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full flex flex-col items-center"
              >
                <h2 className="text-4xl font-black uppercase mb-6 tracking-tighter border-b-4 border-black pb-2 w-full text-center">
                  {myRole}
                </h2>
                
                {roleInfo && (
                  <>
                    <div className="w-48 h-48 border-4 border-black mb-6 bg-gray-100 overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                      <img src={roleInfo.image} alt={myRole || 'Role'} className="w-full h-full object-cover pixelated" style={{ imageRendering: 'pixelated' }} />
                    </div>
                    
                    <div className="bg-gray-100 border-2 border-black p-4 w-full text-left mb-4">
                      <h3 className="font-black uppercase mb-2">Description</h3>
                      <p className="font-bold">{roleInfo.description}</p>
                    </div>
                    
                    <div className="bg-gray-100 border-2 border-black p-4 w-full text-left">
                      <h3 className="font-black uppercase mb-2">Rules</h3>
                      <p className="font-bold">{roleInfo.rules}</p>
                    </div>
                  </>
                )}
                
                <button 
                  onClick={() => { playClickSound(); setShowRole(false); }}
                  className="mt-8 text-sm font-bold uppercase underline hover:text-gray-600"
                >
                  Hide Role
                </button>
              </motion.div>
            )}
          </div>
        </div>

        {/* Host Controls / Player List */}
        <div className="flex-1">
          <div className="bg-gray-100 border-4 border-black p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] h-full">
            <div className="flex items-center justify-between mb-6 border-b-4 border-black pb-2">
              <h3 className="text-2xl font-black uppercase flex items-center gap-2">
                <Users className="w-6 h-6" />
                Town ({activePlayers.filter(p => p.isAlive).length}/{activePlayers.length})
              </h3>
              {isHost && (
                <button 
                  onClick={() => setShowEndConfirm(true)}
                  className="bg-red-600 text-white px-3 py-1 font-bold uppercase text-sm border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 hover:shadow-none transition-all"
                >
                  End Game
                </button>
              )}
            </div>

            {showEndConfirm && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white border-4 border-black p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] max-w-sm w-full text-center">
                  <h3 className="text-xl font-black uppercase mb-4">End Game?</h3>
                  <p className="font-bold mb-6">Are you sure you want to end the game and return to the lobby?</p>
                  <div className="flex gap-4 justify-center">
                    <button 
                      onClick={() => setShowEndConfirm(false)}
                      className="px-4 py-2 border-2 border-black font-bold uppercase hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleEndGame}
                      className="px-4 py-2 bg-red-600 text-white border-2 border-black font-bold uppercase hover:bg-red-700"
                    >
                      End Game
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {activePlayers.map(p => (
                <div 
                  key={p.id} 
                  className={`flex items-center justify-between p-3 border-2 border-black bg-white ${!p.isAlive ? 'opacity-50 grayscale' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full border border-black ${p.isAlive ? 'bg-green-500' : 'bg-red-500'}`}></div>
                    <span className={`font-bold uppercase ${!p.isAlive ? 'line-through' : ''}`}>
                      {p.name}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {isHost && allRoles[p.id] && (
                      <span className="text-xs font-bold uppercase bg-yellow-200 px-2 py-1 border border-black mr-2">
                        {allRoles[p.id]}
                      </span>
                    )}
                    
                    {isHost && (
                      <button 
                        onClick={() => handleToggleAlive(p.id, p.isAlive)}
                        className={`p-2 border-2 border-black transition-colors ${p.isAlive ? 'hover:bg-red-100 text-red-600' : 'hover:bg-green-100 text-green-600'}`}
                        title={p.isAlive ? "Kill Player" : "Revive Player"}
                      >
                        {p.isAlive ? <Skull className="w-4 h-4" /> : <Heart className="w-4 h-4" />}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            {!isHost && (
              <div className="mt-8 text-center text-sm font-bold uppercase text-gray-500">
                Only the host can manage player status and see all roles.
              </div>
            )}
          </div>
        </div>
        
      </div>
    </motion.div>
  );
}
