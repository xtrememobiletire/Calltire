import { useState } from 'react';
import {
  Trash2,
  AlertTriangle,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { userService, type UserItem } from '../../services/userService';
import Button from '../ui/Button';
import Dialog from '../ui/Dialog';

interface DeleteUserModalProps {
  user: UserItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentUserId?: string;
}

export default function DeleteUserModal({
  user,
  isOpen,
  onClose,
  onSuccess,
  currentUserId,
}: DeleteUserModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen || !user) return null;

  const isSelf = Boolean(currentUserId && currentUserId === user.id);

  const handleDelete = async () => {
    if (isSelf) {
      toast.error('You cannot delete your own account');
      return;
    }

    setIsDeleting(true);
    try {
      await userService.deleteUser(user.id);
      toast.success(`User "${user.fullName}" deleted successfully`);
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to delete user';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog
      title="Delete User Account"
      description="Permanent deactivation & session revocation"
      onClose={onClose}
      busy={isDeleting}
      className="max-w-md"
    >
      {/* Content */}
      <div className="p-6 space-y-4">
        {/* Target User Card */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900">{user.fullName}</span>
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-200 text-slate-700 whitespace-nowrap">
              {user.role}
            </span>
          </div>
          <div className="text-xs font-mono text-slate-600">{user.email}</div>
          <div className="text-xs text-slate-400">
            Region Silo: <strong className="text-slate-600 font-mono">{user.countryCode}</strong>
          </div>
        </div>

        {/* Self Deletion Guard Alert */}
        {isSelf ? (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold">Self-Deletion Prevented:</strong> You are currently signed in as this account. Developers cannot delete their own profile to prevent platform lockout.
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              Are you sure you want to delete this account? This will immediately revoke active login tokens and softly remove them from user listings.
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <Button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting || isSelf}
            variant="primary"
          >
            {isDeleting ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                <span>Deleting Account...</span>
              </>
            ) : (
              <>
                <Trash2 size={13} />
                <span>Confirm Delete</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
