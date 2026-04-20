import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ghost, Plus, LogIn, RotateCcw } from 'lucide-react';
import { db, signIn, auth } from '../firebase';
import { doc, setDoc, updateDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { playClickSound, playJoinSound } from '../lib/sounds';
import { getLocalPlayerName, setLocalPlayerName, getLocalGameCode, setLocalGameCode } from '../lib/store';

export default function Home() {
  const [name, setName] = useState(getLocalPlayerName());
  const [code, setCode] = useState('');
  const [savedCode, setSavedCode] = useState(getLocalGameCode());
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    signIn().catch((error: any) => {
      if (error.code === 'auth/operation-not-allowed') {
        setErrorMsg('Please enable Anonymous Auth in the Firebase Console (Authentication -> Sign-in method -> Anonymous).');
      } else if (error.code === 'auth/unauthorized-domain') {
        setErrorMsg('This domain is not authorized for Firebase Auth. Please add it in the Firebase Console.');
      }
    });
  }, []);

  const [errorMsg, setErrorMsg] = useState('');

  const handleCreate = async () => {
    if (!name.trim()) return setErrorMsg('Please enter a name');
    setLoading(true);
    setErrorMsg('');
    playClickSound();
    
    try {
      if (!auth.currentUser) await signIn();
      const uid = auth.currentUser!.uid;
      
      const gameCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      
      await setDoc(doc(db, 'games', gameCode), {
        hostId: uid,
        status: 'waiting',
        createdAt: serverTimestamp(),
        roles: ['Mafia', 'Doctor', 'Police/Inspector', 'Villager', 'Villager']
      });

      await setDoc(doc(db, `games/${gameCode}/players`, uid), {
        name,
        isAlive: true,
        joinedAt: serverTimestamp()
      });

      setLocalPlayerName(name);
      setLocalGameCode(gameCode);
      playJoinSound();
      navigate(`/lobby/${gameCode}`);
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/operation-not-allowed') {
        setErrorMsg('Please enable Anonymous Auth in the Firebase Console (Authentication -> Sign-in method).');
      } else if (error.code === 'auth/unauthorized-domain') {
        setErrorMsg('This domain is not authorized for Firebase Auth. Please add it in the Firebase Console.');
      } else {
        setErrorMsg(error.message || 'Failed to create game');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (joinCode: string = code) => {
    if (!name.trim()) return setErrorMsg('Please enter a name');
    if (!joinCode.trim()) return setErrorMsg('Please enter a game code');
    setLoading(true);
    setErrorMsg('');
    playClickSound();

    try {
      if (!auth.currentUser) await signIn();
      const uid = auth.currentUser!.uid;
      const gameCode = joinCode.toUpperCase();

      const gameDoc = await getDoc(doc(db, 'games', gameCode));
      if (!gameDoc.exists()) {
        setErrorMsg('Game not found or has ended.');
        if (joinCode === savedCode) {
          setLocalGameCode('');
          setSavedCode('');
        }
        setLoading(false);
        return;
      }

      const playerDocRef = doc(db, `games/${gameCode}/players`, uid);
      const playerDoc = await getDoc(playerDocRef);
      if (!playerDoc.exists()) {
        await setDoc(playerDocRef, {
          name,
          isAlive: true,
          joinedAt: serverTimestamp()
        });
      } else {
        await updateDoc(playerDocRef, {
          name
        });
      }

      setLocalPlayerName(name);
      setLocalGameCode(gameCode);
      playJoinSound();
      navigate(`/lobby/${gameCode}`);
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/operation-not-allowed') {
        setErrorMsg('Please enable Anonymous Auth in the Firebase Console (Authentication -> Sign-in method).');
      } else if (error.code === 'auth/unauthorized-domain') {
        setErrorMsg('This domain is not authorized for Firebase Auth. Please add it in the Firebase Console.');
      } else {
        setErrorMsg(error.message || 'Failed to join game');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center min-h-[80vh] p-4 font-mono"
    >
      <div className="w-full max-w-md bg-white border-4 border-black p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
        <div className="flex justify-center mb-8">
          <Ghost className="w-24 h-24" />
        </div>
        
        <h1 className="text-5xl font-black uppercase text-center mb-8 tracking-tighter">
          Pixel Mafia
        </h1>

        {errorMsg && (
          <div className="bg-red-100 border-2 border-red-500 text-red-700 p-3 mb-6 font-bold uppercase text-center">
            {errorMsg}
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label className="block text-xl font-bold uppercase mb-2">Your Name</label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-3 border-4 border-black focus:outline-none focus:bg-gray-100 uppercase font-bold text-xl"
              placeholder="PLAYER 1"
              maxLength={15}
            />
          </div>

          <div className="pt-4 border-t-4 border-black border-dashed">
            <button 
              onClick={handleCreate}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-black text-white p-4 font-bold uppercase text-xl hover:bg-gray-800 transition-colors disabled:opacity-50"
            >
              <Plus className="w-6 h-6" />
              Create New Game
            </button>
          </div>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t-4 border-black border-dashed"></div>
            <span className="flex-shrink-0 mx-4 font-bold uppercase text-xl">OR</span>
            <div className="flex-grow border-t-4 border-black border-dashed"></div>
          </div>

          <div className="flex gap-2">
            <input 
              type="text" 
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="flex-1 p-3 border-4 border-black focus:outline-none focus:bg-gray-100 uppercase font-bold text-center tracking-widest text-xl"
              placeholder="CODE"
              maxLength={6}
            />
            <button 
              onClick={() => handleJoin(code)}
              disabled={loading}
              className="flex items-center justify-center gap-2 bg-black text-white px-6 font-bold uppercase text-xl hover:bg-gray-800 transition-colors disabled:opacity-50"
            >
              <LogIn className="w-6 h-6" />
              Join
            </button>
          </div>

          {savedCode && (
            <div className="pt-4 border-t-4 border-black border-dashed">
              <button 
                onClick={() => handleJoin(savedCode)}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-white text-black border-4 border-black p-4 font-bold uppercase text-xl hover:bg-gray-100 transition-colors disabled:opacity-50 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 hover:shadow-none"
              >
                <RotateCcw className="w-6 h-6" />
                Rejoin {savedCode}
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
