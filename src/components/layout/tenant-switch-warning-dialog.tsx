import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { AlertTriangle } from 'lucide-react'

interface TenantSwitchWarningDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  activeUploadsCount: number
  targetTenantName: string
}

export function TenantSwitchWarningDialog({
  open,
  onOpenChange,
  onConfirm,
  activeUploadsCount,
  targetTenantName,
}: TenantSwitchWarningDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <AlertDialogTitle>Switch Tenant with Active Uploads?</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="space-y-2">
            <p>
              You have <strong>{activeUploadsCount}</strong> file{activeUploadsCount !== 1 ? 's' : ''} currently uploading.
            </p>
            <p>
              Switching to <strong>{targetTenantName}</strong> will:
            </p>
            <ul className="list-disc list-inside text-sm space-y-1 mt-2">
              <li>Stop all current uploads</li>
              <li>Clear the upload queue</li>
              <li>Reload the page</li>
            </ul>
            <p className="text-sm text-muted-foreground mt-3">
              You may need to re-upload any incomplete files after switching.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-amber-600 hover:bg-amber-700"
          >
            Switch Anyway
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}