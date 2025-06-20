import { UploadManagerService } from './upload-manager'
import { useStore } from '@/store/store'

export class UploadRecoveryService {
  private static hasInitialized = false

  public static initialize() {
    if (this.hasInitialized) return
    
    try {
      // Initialize upload manager
      const uploadManager = UploadManagerService.getInstance()
      
      // Recover any interrupted uploads
      uploadManager.recoverUploads()
      
      // Cleanup old tasks on startup
      const store = useStore.getState()
      store.cleanupOldTasks()
      
      this.hasInitialized = true
      
      // Upload recovery service initialized
    } catch {
      // Failed to initialize upload recovery service
    }
  }

  public static reset() {
    this.hasInitialized = false
  }
}