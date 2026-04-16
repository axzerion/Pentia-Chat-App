export interface StorageService {
  uploadImage(localUri: string, storagePath: string): Promise<string>;
  deleteFile(path: string): Promise<void>;
}
