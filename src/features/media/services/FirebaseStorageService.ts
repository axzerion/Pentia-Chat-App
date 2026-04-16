import storage from '@react-native-firebase/storage';
import { StorageService } from './StorageService';

function normalizeUploadUri(uri: string): string {
  return uri.startsWith('file://') ? uri.replace('file://', '') : uri;
}

// Uploads chat images to Firebase Storage and returns their public URL.
export class FirebaseStorageService implements StorageService {
  async uploadImage(localUri: string, storagePath: string): Promise<string> {
    const localFilePath = normalizeUploadUri(localUri);
    const reference = storage().ref(storagePath);

    try {
      console.log('IMAGE UPLOAD START', {
        localUri,
        localFilePath,
        storagePath,
      });

      const result = await reference.putFile(localFilePath);

      console.log('IMAGE UPLOAD SUCCESS', {
        fullPath: reference.fullPath,
        state: result.state,
        metadata: result.metadata,
      });

      const downloadUrl = await reference.getDownloadURL();

      console.log('IMAGE DOWNLOAD URL SUCCESS', {
        fullPath: reference.fullPath,
        downloadUrl,
      });

      return downloadUrl;
    } catch (error) {
      console.error('Firebase Storage upload failed', {
        localUri,
        localFilePath,
        storagePath,
        error,
      });
      throw error;
    }
  }

  async deleteFile(path: string): Promise<void> {
    await storage().ref(path).delete();
  }
}

export const firebaseStorageService = new FirebaseStorageService();
