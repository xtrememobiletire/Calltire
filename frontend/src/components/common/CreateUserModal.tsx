import { useState } from 'react';
import {
  UserPlus,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  Copy,
  Check,
  User,
  Phone,
  Globe2,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { userService, type UserItem } from '../../services/userService';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Dialog from '../ui/Dialog';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: UserItem) => void;
  defaultRegion?: 'CA' | 'US' | 'UK';
}

const ALL_ROLES = [
  { value: 'CALL_AGENT', label: 'Call Agent (Internal)' },
  { value: 'DISPATCHER', label: 'Dispatcher (Internal)' },
  { value: 'DRIVER', label: 'Technician / Driver (Internal)' },
  { value: 'ADMIN', label: 'Administrator (Internal)' },
  { value: 'GENERAL_MANAGER', label: 'General Manager (Internal)' },
  { value: 'ACCOUNTANT', label: 'Accountant (Internal)' },
  { value: 'VIRTUAL_ASSISTANT', label: 'Virtual Assistant (Internal)' },
  { value: 'DEVELOPER', label: 'Developer (Internal)' },
  { value: 'FLEET_MANAGER', label: 'Fleet Manager (Client Portal)' },
  { value: 'CUSTOMER_MEMBER', label: 'Customer Member (Client Portal)' },
];

export default function CreateUserModal({
  isOpen,
  onClose,
  onSuccess,
  defaultRegion = 'CA',
}: CreateUserModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('CALL_AGENT');
  const [countryCode, setCountryCode] = useState<'CA' | 'US' | 'UK'>(defaultRegion);
  const [phone, setPhone] = useState('');
  
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const resetForm = () => {
    setFullName('');
    setEmail('');
    setPassword('');
    setRole('CALL_AGENT');
    setCountryCode(defaultRegion);
    setPhone('');
    setShowPassword(false);
    setCopied(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const generateSecurePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
    let result = '';
    const randomValues = new Uint32Array(14);
    crypto.getRandomValues(randomValues);
    for (let i = 0; i < 14; i++) {
      result += chars[randomValues[i] % chars.length];
    }
    setPassword(result);
    setShowPassword(true);
    toast.info('Secure temporary password generated');
  };

  const copyToClipboard = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      toast.success('Password copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy to clipboard');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!trimmedName) {
      toast.error('Full name is required');
      return;
    }

    if (!trimmedEmail) {
      toast.error('Email address is required');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    if (!trimmedPassword || trimmedPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await userService.createUser({
        fullName: trimmedName,
        email: trimmedEmail,
        password: trimmedPassword,
        role,
        countryCode,
        phone: phone.trim() || undefined,
      });

      toast.success(`User ${created.fullName || trimmedName} created successfully!`);
      resetForm();
      onSuccess(created);
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to create user account';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      title="Create User Account"
      description="Developers only. Adds a staff member or portal client."
      onClose={handleClose}
      busy={isSubmitting}
    >
      {/* Modal Body / Form */}
      <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
        {/* Full Name */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <User size={13} className="text-slate-400" />
            <span>Full Name</span>
            <span className="text-red-500">*</span>
          </label>
          <Input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. John Doe"
          />
        </div>

        {/* Email Address */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Mail size={13} className="text-slate-400" />
            <span>Account Email Address</span>
            <span className="text-red-500">*</span>
          </label>
          <Input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. john.doe@calltire.net"
          />
        </div>

        {/* Role and Region in Two Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Role */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-slate-400" />
              <span>Assigned Role</span>
              <span className="text-red-500">*</span>
            </label>
            <Select
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {ALL_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Select>
          </div>

          {/* Region Silo */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Globe2 size={13} className="text-slate-400" />
              <span>Operating Region</span>
              <span className="text-red-500">*</span>
            </label>
            <Select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value as 'CA' | 'US' | 'UK')}
            >
              <option value="CA">Canada (CA)</option>
              <option value="US">United States (US)</option>
              <option value="UK">United Kingdom (UK)</option>
            </Select>
          </div>
        </div>

        {/* Phone (Optional) */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Phone size={13} className="text-slate-400" />
            <span>Contact Phone</span>
            <span className="text-xs text-slate-400 font-normal">(Optional)</span>
          </label>
          <Input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. +1 416-555-0199"
          />
        </div>

        {/* Password with Generator & Visibility Toggle */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Lock size={13} className="text-slate-400" />
              <span>Temporary Password</span>
              <span className="text-red-500">*</span>
            </label>
            <Button
              type="button"
              onClick={generateSecurePassword}
              size="sm"
            >
              <Sparkles size={11} className="text-purple-600" />
              <span>Auto-Generate</span>
            </Button>
          </div>

          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter at least 6 characters..."
              className="pr-20"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {password && (
                <button
                  type="button"
                  onClick={copyToClipboard}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer"
                  title="Copy password"
                >
                  {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Minimum 6 characters. The user can log in immediately with these credentials.
          </p>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
          <Button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            variant="primary"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                <span>Creating Account...</span>
              </>
            ) : (
              <>
                <UserPlus size={13} />
                <span>Create Account</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
