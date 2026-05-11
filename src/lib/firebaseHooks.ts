import { useState, useEffect } from "react";
import { auth, db } from "./firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { collection, doc, onSnapshot, setDoc, updateDoc, serverTimestamp, getDoc, arrayUnion } from "firebase/firestore";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  return { user, loading };
}

export type GameState = "setup" | "playing" | "final" | "finished";

export interface RoomData {
  hostId: string;
  gameState: GameState;
  maxPlayers: number;
  createdAt: any;
  startTime?: any;
  calledNumbers: number[];
  currentTurnUserId?: string;
  lastCalledTime?: any;
  winnerId?: string;
  id: string; // Document ID
}

export interface PlayerData {
  userId: string;
  name: string;
  ready: boolean;
  board: number[];
  bangCount: number;
  joinedAt: any;
  finalBangTime?: any;
}

export function useRoom(roomId: string | null) {
  const [room, setRoom] = useState<RoomData | null>(null);
  const [players, setPlayers] = useState<PlayerData[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId) return;
    
    const unsubRoom = onSnapshot(
      doc(db, "rooms", roomId),
      (snap) => {
        if (snap.exists()) {
          setRoom({ id: snap.id, ...snap.data() } as RoomData);
        } else {
          setRoom(null);
          setError("Room not found");
        }
      },
      (err) => setError(err.message)
    );

    const unsubPlayers = onSnapshot(
      collection(db, "rooms", roomId, "players"),
      (snap) => {
        const ps = snap.docs.map(d => ({ ...d.data(), userId: d.id } as PlayerData));
        setPlayers(ps);
      },
      (err) => setError(err.message)
    );

    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [roomId]);

  return { room, players, error };
}
