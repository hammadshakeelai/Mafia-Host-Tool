import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, Play, Settings, Copy, Check, Plus, Minus } from 'lucide-react';
import { db, auth } from '../firebase';
import { doc, onSnapshot, collection, updateDoc, setDoc, getDoc, writeBatch } from 'firebase/firestore';
import { playClickSound, playStartSound } from '../lib/sounds';
import { assignRoles, DEFAULT_ROLES, RoleConfig } from '../lib/gameLogic';

export default function Lobby() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [game, setGame] = useState<any>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [roleConfigs, setRoleConfigs] = useState<RoleConfig[]>(DEFAULT_ROLES);
  const [customRoleName, setCustomRoleName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [hostPlaying, setHostPlaying] = useState(true);
  const [manualAssignments, setManualAssignments] = useState<Record<string, string>>({});

  const handleAddCustomRole = () => {
    if (!customRoleName.trim()) return;
    const newRoleName = customRoleName.trim();
    if (roleConfigs.some(r => r.name.toLowerCase() === newRoleName.toLowerCase())) {
      setErrorMsg('Role already exists');
      return;
    }
    setErrorMsg('');
    playClickSound();
    setRoleConfigs([...roleConfigs, { name: newRoleName, count: 1 }]);
    setCustomRoleName('');
  };

  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    if (!code || !auth.currentUser) return;

    const unsubGame = onSnapshot(doc(db, 'games', code), (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setGame(data);
        if (data.status === 'playing' && !isStarting) {
          navigate(`/game/${code}`);
        }
      } else {
        navigate('/');
      }
      setLoading(false);
    }, (error) => {
      console.error("Game snapshot error:", error);
      setErrorMsg(error.message);
    });

    const unsubPlayers = onSnapshot(collection(db, `games/${code}/players`), (snapshot) => {
      const p = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPlayers(p);
    }, (error) => {
      console.error("Players snapshot error:", error);
      setErrorMsg(error.message);
    });

    return () => {
      unsubGame();
      unsubPlayers();
    };
  }, [code, navigate]);

  const handleCopy = () => {
    playClickSound();
    navigator.clipboard.writeText(code || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const updateRoleCount = (index: number, delta: number) => {
    playClickSound();
    const newConfigs = [...roleConfigs];
    newConfigs[index].count = Math.max(0, newConfigs[index].count + delta);
    setRoleConfigs(newConfigs);
  };

  const handleStart = async () => {
    if (!game || !code || !auth.currentUser) return;
    
    let activePlayers = players;
    if (!hostPlaying) {
      activePlayers = players.filter(p => p.id !== game.hostId);
    }
    
    if (activePlayers.length < 1) return setErrorMsg('Need at least 1 player to start');
    
    setErrorMsg('');
    playStartSound();
    setIsStarting(true);
    
    try {
      // Fetch previous roles for all active players
      const playersWithHistory = await Promise.all(activePlayers.map(async (p) => {
        const roleDoc = await getDoc(doc(db, `games/${code}/roles`, p.id));
        let previousRoles: string[] = [];
        if (roleDoc.exists()) {
          const data = roleDoc.data();
          previousRoles = data.previousRoles || [];
          if (data.role) {
            previousRoles.push(data.role);
          }
        }
        return { ...p, previousRoles };
      }));

      // Separate players for manual vs random assignment
      const manuallyAssignedPlayers = playersWithHistory.filter(p => manualAssignments[p.id]);
      const randomlyAssignedPlayers = playersWithHistory.filter(p => !manualAssignments[p.id]);

      // Adjust role pool for random assignment
      const adjustedRoleConfigs = roleConfigs.map(rc => ({ ...rc }));
      for (const p of manuallyAssignedPlayers) {
        const role = manualAssignments[p.id];
        const config = adjustedRoleConfigs.find(rc => rc.name === role);
        if (config && config.count > 0) {
          config.count--;
        }
      }

      // Assign roles
      const randomAssignments = assignRoles(randomlyAssignedPlayers, adjustedRoleConfigs);
      
      const assignments = { ...randomAssignments };
      for (const p of manuallyAssignedPlayers) {
        assignments[p.id] = manualAssignments[p.id];
      }
      
      // Save roles to database using a batch
      const batch = writeBatch(db);

      for (const [playerId, role] of Object.entries(assignments)) {
        const playerHistory = playersWithHistory.find(p => p.id === playerId)?.previousRoles || [];
        
        batch.set(doc(db, `games/${code}/roles`, playerId), {
          role,
          previousRoles: playerHistory
        });
      }

      for (const p of players) {
        if (!hostPlaying && p.id === game.hostId) {
          batch.update(doc(db, `games/${code}/players`, p.id), {
            isPlaying: false,
            isAlive: false
          });
        } else {
          batch.update(doc(db, `games/${code}/players`, p.id), {
            isPlaying: true,
            isAlive: true
          });
        }
      }

      batch.update(doc(db, 'games', code), {
        status: 'playing',
        roles: roleConfigs.filter(r => r.count > 0).map(r => r.name),
        hostPlaying: hostPlaying
      });

      await batch.commit();
      navigate(`/game/${code}`);
      
    } catch (error: any) {
      console.error(error);
      setIsStarting(false);
      setErrorMsg(`Failed to start game: ${error.message}`);
    }
  };

  if (loading) return <div className="p-8 font-mono text-center uppercase font-bold text-2xl">Loading...</div>;

  const isHost = auth.currentUser?.uid === game?.hostId;
  const totalRolesAssigned = roleConfigs.reduce((sum, r) => sum + r.count, 0);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto p-4 font-mono"
    >
      {errorMsg && (
        <div className="bg-red-100 border-2 border-red-500 text-red-700 p-3 mb-6 font-bold uppercase text-center">
          {errorMsg}
        </div>
      )}

      <div className="bg-white border-4 border-black p-6 mb-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black uppercase tracking-tighter mb-2">Game Code</h2>
            <div className="flex items-center gap-2">
              <span className="text-4xl font-bold bg-gray-100 px-4 py-2 border-2 border-dashed border-black tracking-widest">
                {code}
              </span>
              <button 
                onClick={handleCopy}
                className="p-3 bg-black text-white hover:bg-gray-800 transition-colors"
              >
                {copied ? <Check className="w-6 h-6" /> : <Copy className="w-6 h-6" />}
              </button>
            </div>
          </div>
          
          <div className="text-center md:text-right">
            <div className="text-sm font-bold uppercase mb-1">Status</div>
            <div className="text-xl font-bold uppercase text-green-600 border-2 border-green-600 px-3 py-1 inline-block">
              Waiting for players
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          <div className="flex items-center justify-between mb-4 border-b-4 border-black pb-2">
            <h3 className="text-2xl font-black uppercase flex items-center gap-2">
              <Users className="w-6 h-6" />
              Players ({players.length})
            </h3>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {players.map(p => (
              <motion.div 
                key={p.id}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`bg-white border-2 border-black p-3 text-center font-bold uppercase shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between ${!hostPlaying && p.id === game?.hostId ? 'opacity-50' : ''}`}
              >
                <div className="truncate text-xl mb-2">
                  {p.name}
                  {p.id === game?.hostId && <span className="block text-sm text-gray-500 mt-1">(Host)</span>}
                  {!hostPlaying && p.id === game?.hostId && <span className="block text-xs text-red-500 mt-1">NOT PLAYING</span>}
                </div>
                {isHost && (hostPlaying || p.id !== game?.hostId) && (
                  <select
                    value={manualAssignments[p.id] || ''}
                    onChange={(e) => setManualAssignments(prev => ({ ...prev, [p.id]: e.target.value }))}
                    className="w-full mt-auto p-1 border-2 border-black text-xs uppercase font-bold focus:outline-none bg-gray-50"
                  >
                    <option value="">Random Role</option>
                    <option value="Villager">Villager</option>
                    {roleConfigs.filter(r => r.count > 0).map(r => (
                      <option key={r.name} value={r.name}>{r.name}</option>
                    ))}
                  </select>
                )}
              </motion.div>
            ))}
            {players.length === 0 && (
              <div className="col-span-full text-center p-8 border-4 border-dashed border-gray-300 text-gray-500 font-bold uppercase text-xl">
                Waiting for players to join...
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="bg-gray-100 border-4 border-black p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
            <h3 className="text-xl font-black uppercase mb-4 flex items-center gap-2 border-b-2 border-black pb-2">
              <Settings className="w-5 h-5" />
              Role Settings
            </h3>
            
            {isHost && (
              <div className="mb-6 flex items-center justify-between border-b-2 border-dashed border-black pb-4">
                <span className="font-bold uppercase text-sm">Host is playing</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="sr-only peer" 
                    checked={hostPlaying}
                    onChange={(e) => setHostPlaying(e.target.checked)}
                  />
                  <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-black rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-black"></div>
                </label>
              </div>
            )}

            <div className="space-y-4 mb-8">
              {roleConfigs.map((role, i) => (
                <div key={role.name} className="flex items-center justify-between">
                  <span className="font-bold uppercase text-lg">{role.name}</span>
                  {isHost ? (
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateRoleCount(i, -1)} className="p-1 bg-black text-white hover:bg-gray-800"><Minus className="w-4 h-4" /></button>
                      <span className="font-bold text-xl w-6 text-center">{role.count}</span>
                      <button onClick={() => updateRoleCount(i, 1)} className="p-1 bg-black text-white hover:bg-gray-800"><Plus className="w-4 h-4" /></button>
                    </div>
                  ) : (
                    <span className="font-bold text-xl">{role.count}</span>
                  )}
                </div>
              ))}
              
              <div className="pt-4 border-t-2 border-black border-dashed">
                <div className="flex justify-between text-sm font-bold uppercase text-gray-600">
                  <span>Total Specific Roles:</span>
                  <span>{totalRolesAssigned}</span>
                </div>
                <div className="flex justify-between text-sm font-bold uppercase text-gray-600 mt-1">
                  <span>Villagers (Auto-fill):</span>
                  <span>{Math.max(0, players.length - totalRolesAssigned)}</span>
                </div>
              </div>

              {isHost && (
                <div className="pt-4 border-t-2 border-black border-dashed flex gap-2">
                  <input 
                    type="text" 
                    value={customRoleName}
                    onChange={(e) => setCustomRoleName(e.target.value)}
                    placeholder="CUSTOM ROLE"
                    className="flex-1 p-2 border-2 border-black focus:outline-none focus:bg-gray-100 uppercase font-bold text-sm"
                    maxLength={20}
                  />
                  <button 
                    onClick={handleAddCustomRole}
                    className="bg-black text-white px-3 font-bold uppercase hover:bg-gray-800 transition-colors"
                  >
                    Add
                  </button>
                </div>
              )}
            </div>

            {isHost ? (
              <button 
                onClick={handleStart}
                disabled={players.length < 3 || isStarting}
                className="w-full flex items-center justify-center gap-2 bg-black text-white p-4 font-black uppercase text-xl hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Play className="w-6 h-6 fill-current" />
                {isStarting ? 'Starting...' : 'Start Game'}
              </button>
            ) : (
              <div className="text-center p-4 border-2 border-dashed border-black font-bold uppercase animate-pulse text-lg">
                Waiting for host to start...
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
