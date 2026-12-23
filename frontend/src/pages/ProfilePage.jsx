import { useState } from 'react';
import { toast } from 'react-toastify';
import { authApi, customerApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/FormField';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import { getErrorMessage } from '../utils/format';

export default function ProfilePage() {
  const { user, updateUser, saveSession } = useAuth();
  const [profile, setProfile] = useState({ name: user.name, email: user.email, phone: user.phone || '', address: user.address || '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    if (profile.name.trim().length < 2) return toast.error('Name must be at least 2 characters');
    setSavingProfile(true);
    try {
      const res = await customerApi.update(user._id, profile);
      updateUser(res.data);
      toast.success(res.message);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingProfile(false);
    }
    return undefined;
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 6) return toast.error('New password must be at least 6 characters');
    if (passwords.newPassword !== passwords.confirm) return toast.error('Passwords do not match');
    setSavingPassword(true);
    try {
      const res = await authApi.changePassword({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword });
      saveSession(res.data.token, user);
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success(res.message);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingPassword(false);
    }
    return undefined;
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="My profile" action={<StatusBadge status={user.role} />} />
      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={saveProfile} className="card space-y-4 p-6">
          <h2 className="font-semibold">Profile details</h2>
          <Input label="Name" name="name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          <Input label="Email" name="email" type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
          <Input label="Phone" name="phone" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
          <Input label="Address" name="address" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
          <button type="submit" className="btn-primary w-full" disabled={savingProfile}>{savingProfile ? 'Saving...' : 'Save profile'}</button>
        </form>
        <form onSubmit={savePassword} className="card space-y-4 p-6">
          <h2 className="font-semibold">Change password</h2>
          <Input label="Current password" name="currentPassword" type="password" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
          <Input label="New password" name="newPassword" type="password" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
          <Input label="Confirm new password" name="confirm" type="password" value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} />
          <button type="submit" className="btn-primary w-full" disabled={savingPassword}>{savingPassword ? 'Updating...' : 'Update password'}</button>
        </form>
      </div>
    </div>
  );
}
