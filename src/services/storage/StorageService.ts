export interface StorageService {
  uploadImage(uri: string, path: string): Promise<string>;
  deleteFile(path: string): Promise<void>;
}
