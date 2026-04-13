import { useState, useEffect, useCallback } from 'react';
import * as MediaLibrary from 'expo-media-library';
import { CONFIG } from '../constants/config';
import { Photo } from '../types';

interface UsePhotosReturn {
  photos: Photo[];
  isLoading: boolean;
  hasMore: boolean;
  error: string | null;
  permissionStatus: MediaLibrary.PermissionStatus | null;
  requestPermission: () => Promise<boolean>;
  loadPhotos: () => Promise<void>;
  loadMore: () => Promise<void>;
  refreshPhotos: () => Promise<void>;
}

export function usePhotos(): UsePhotosReturn {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [endCursor, setEndCursor] = useState<string | undefined>(undefined);
  const [permissionStatus, setPermissionStatus] = useState<MediaLibrary.PermissionStatus | null>(null);
  
  // Check permission on mount
  useEffect(() => {
    checkPermission();
  }, []);
  
  const checkPermission = async () => {
    const { status } = await MediaLibrary.getPermissionsAsync();
    setPermissionStatus(status);
    return status === 'granted';
  };
  
  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      setPermissionStatus(status);
      return status === 'granted';
    } catch (e) {
      setError('Failed to request permission');
      return false;
    }
  }, []);
  
  const loadPhotos = useCallback(async () => {
    if (permissionStatus !== 'granted') {
      const granted = await requestPermission();
      if (!granted) {
        setError('Photo library permission required');
        return;
      }
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await MediaLibrary.getAssetsAsync({
        mediaType: MediaLibrary.MediaType.photo,
        first: CONFIG.PHOTOS_PER_BATCH,
        sortBy: [[MediaLibrary.SortBy.creationTime, false]], // Newest first
      });
      
      setPhotos(result.assets);
      setEndCursor(result.endCursor);
      setHasMore(result.hasNextPage);
    } catch (e) {
      setError('Failed to load photos');
      console.error('loadPhotos error:', e);
    } finally {
      setIsLoading(false);
    }
  }, [permissionStatus, requestPermission]);
  
  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading || !endCursor) return;
    
    setIsLoading(true);
    
    try {
      const result = await MediaLibrary.getAssetsAsync({
        mediaType: MediaLibrary.MediaType.photo,
        first: CONFIG.PHOTOS_PER_BATCH,
        after: endCursor,
        sortBy: [[MediaLibrary.SortBy.creationTime, false]],
      });
      
      setPhotos(prev => [...prev, ...result.assets]);
      setEndCursor(result.endCursor);
      setHasMore(result.hasNextPage);
    } catch (e) {
      setError('Failed to load more photos');
      console.error('loadMore error:', e);
    } finally {
      setIsLoading(false);
    }
  }, [hasMore, isLoading, endCursor]);
  
  const refreshPhotos = useCallback(async () => {
    setEndCursor(undefined);
    setHasMore(true);
    await loadPhotos();
  }, [loadPhotos]);
  
  return {
    photos,
    isLoading,
    hasMore,
    error,
    permissionStatus,
    requestPermission,
    loadPhotos,
    loadMore,
    refreshPhotos,
  };
}

// Hook to delete a photo
export function useDeletePhoto() {
  const [isDeleting, setIsDeleting] = useState(false);
  
  const deletePhoto = useCallback(async (photo: Photo): Promise<boolean> => {
    setIsDeleting(true);
    
    try {
      // Note: This moves to "Recently Deleted" on iOS, not permanent delete
      await MediaLibrary.deleteAssetsAsync([photo.id]);
      return true;
    } catch (e) {
      console.error('deletePhoto error:', e);
      return false;
    } finally {
      setIsDeleting(false);
    }
  }, []);
  
  return { deletePhoto, isDeleting };
}
