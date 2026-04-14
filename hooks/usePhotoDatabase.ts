import { useState, useEffect, useCallback } from 'react';
import * as db from '../database/db';

export function usePhotoDatabase() {
  const [isReady, setIsReady] = useState(false);
  const [seenCount, setSeenCount] = useState(0);

  useEffect(() => {
    initDatabase();
  }, []);

  const initDatabase = async () => {
    try {
      // Initialize database by getting it (creates tables if needed)
      await db.getDatabase();
      const count = await db.getSeenCount();
      setSeenCount(count);
      setIsReady(true);
    } catch (e) {
      console.log('Database init error:', e);
      setIsReady(true); // Continue anyway
    }
  };

  const markSeen = useCallback(async (
    id: string,
    action: 'delete' | 'keep' | 'fave',
    albumId: string | null = null,
    creationTime?: number
  ) => {
    await db.markPhotoSeen(id, action, albumId, creationTime);
    setSeenCount(prev => prev + 1);
  }, []);

  const getSeenIds = useCallback(async (albumId?: string | null) => {
    return await db.getSeenPhotoIds(albumId);
  }, []);

  const getSeenIdsInRange = useCallback(async (
    startTime: number,
    endTime: number,
    albumId?: string | null
  ) => {
    return await db.getSeenPhotoIdsInRange(startTime, endTime, albumId);
  }, []);

  const resetHistory = useCallback(async () => {
    await db.resetSeenHistory();
    setSeenCount(0);
  }, []);

  const getStats = useCallback(async () => {
    return await db.getSeenStats();
  }, []);

  const removeFromSeen = useCallback(async (id: string) => {
    await db.removeFromSeen(id);
    setSeenCount(prev => Math.max(0, prev - 1));
  }, []);

  const refreshCount = useCallback(async () => {
    const count = await db.getSeenCount();
    setSeenCount(count);
  }, []);

  return {
    isReady,
    seenCount,
    markSeen,
    getSeenIds,
    getSeenIdsInRange,
    resetHistory,
    getStats,
    removeFromSeen,
    refreshCount,
  };
}
