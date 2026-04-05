import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { authApi, categoryApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Modal from '../components/common/Modal';
import EmptyState from '../components/common/EmptyState';

const Settings = () => {
  const { user, updateUser } = useAuth();
  const { dark, toggle } = useTheme();
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [catsLoaded, setCatsLoaded] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [catLoading, setCatLoading] = useState(false);

  const { register: rProfile, handleSubmit: hProfile, formState: { errors: eProfile } } = useForm({
    defaultValues: { name: user?.name, email: user?.email }
  });
  const { register: rPwd, handleSubmit: hPwd, watch, formState: { errors: ePwd }, reset: resetPwd } = useForm();
  const { register: rCat, handleSubmit: hCat, reset: resetCat, formState: { errors: eCat } } = useForm({ defaultValues: { type: 'expense', color: '#6366f1' } });

  const newPwd = watch('newPassword');

  const loadCategories = async () => {
    if (catsLoaded) return;
    try {
      const res = await categoryApi.getAll();
      setCategories(res.data.filter(c => !c.is_predefined));
      setCatsLoaded(true);
    } catch { toast.error('Failed to load categories'); }
  };

  const updateProfile = async (data) => {
    setProfileLoading(true);
    try {
      const res = await authApi.updateProfile(data);
      updateUser(res.data);
      toast.success('Profile updated');
    } catch (err) { toast.error(err.message || 'Failed to update'); }
    finally { setProfileLoading(false); }
  };

  const changePassword = async (data) => {
    setPasswordLoading(true);
    try {
      await authApi.changePassword(data);
      toast.success('Password changed');
      resetPwd();
    } catch (err) { toast.error(err.message || 'Failed to change password'); }
    finally { setPasswordLoading(false); }
  };

  const createCategory = async (data) => {
    setCatLoading(true);
    try {
      const res = await categoryApi.create(data);
      setCategories(c => [...c, res.data]);
      toast.success('Category created');
      setShowCatModal(false);
      resetCat({ type: 'expense', color: '#6366f1' });
    } catch (err) { toast.error(err.message || 'Failed to create'); }
    finally { setCatLoading(false); }
  };

  const deleteCategory = async (id) => {
    try {
      await categoryApi.remove(id);
      setCategories(c => c.filter(x => x.id !== id));
      toast.success('Category deleted');
    } catch (err) { toast.error(err.message || 'Failed to delete'); }
  };

  return (
    <div className="p-6 space-y-6 max-w-2xl mx-auto">
      {/* Profile */}
      <div className="card p-6">
        <h2 className="font-semibold text-base text-gray-900 dark:text-white mb-4">Profile</h2>
        <form onSubmit={hProfile(updateProfile)} className="space-y-4">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/40 rounded-2xl flex items-center justify-center text-primary-700 dark:text-primary-300 font-bold text-2xl">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white">{user?.name}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">{user?.role} · {user?.company_name}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input {...rProfile('name', { required: 'Name required' })} className="input" />
              {eProfile.name && <p className="text-red-500 text-xs mt-1">{eProfile.name.message}</p>}
            </div>
            <div>
              <label className="label">Email</label>
              <input {...rProfile('email', { required: 'Email required' })} type="email" className="input" />
              {eProfile.email && <p className="text-red-500 text-xs mt-1">{eProfile.email.message}</p>}
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-primary" disabled={profileLoading}>
              {profileLoading ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>

      {/* Password */}
      <div className="card p-6">
        <h2 className="font-semibold text-base text-gray-900 dark:text-white mb-4">Change Password</h2>
        <form onSubmit={hPwd(changePassword)} className="space-y-4">
          <div>
            <label className="label">Current Password</label>
            <input {...rPwd('currentPassword', { required: 'Required' })} type="password" className="input" />
            {ePwd.currentPassword && <p className="text-red-500 text-xs mt-1">{ePwd.currentPassword.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">New Password</label>
              <input {...rPwd('newPassword', { required: 'Required', minLength: { value: 8, message: 'Min 8 chars' } })} type="password" className="input" />
              {ePwd.newPassword && <p className="text-red-500 text-xs mt-1">{ePwd.newPassword.message}</p>}
            </div>
            <div>
              <label className="label">Confirm New Password</label>
              <input {...rPwd('confirmPassword', { validate: v => v === newPwd || 'Passwords do not match' })} type="password" className="input" />
              {ePwd.confirmPassword && <p className="text-red-500 text-xs mt-1">{ePwd.confirmPassword.message}</p>}
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-primary" disabled={passwordLoading}>
              {passwordLoading ? 'Updating...' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Appearance */}
      <div className="card p-6">
        <h2 className="font-semibold text-base text-gray-900 dark:text-white mb-4">Appearance</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-white">Dark Mode</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Switch between light and dark theme</p>
          </div>
          <button
            onClick={toggle}
            className={`relative w-12 h-6 rounded-full transition-colors ${dark ? 'bg-primary-600' : 'bg-gray-300 dark:bg-gray-600'}`}
          >
            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${dark ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>
      </div>

      {/* Custom Categories */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-base text-gray-900 dark:text-white">Custom Categories</h2>
          <div className="flex gap-2">
            <button onClick={loadCategories} className="btn-outline text-xs px-3 py-1.5">Load</button>
            <button onClick={() => { loadCategories(); setShowCatModal(true); }} className="btn-primary text-xs">+ Add</button>
          </div>
        </div>
        {catsLoaded && (
          categories.length === 0 ? (
            <EmptyState icon="🏷️" title="No custom categories" description="Add your own income and expense categories" />
          ) : (
            <div className="space-y-2">
              {categories.map(c => (
                <div key={c.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="w-4 h-4 rounded-full flex-shrink-0" style={{ backgroundColor: c.color }} />
                  <span className="text-sm font-medium text-gray-900 dark:text-white flex-1">{c.name}</span>
                  <span className={`badge ${c.type === 'income' ? 'badge-success' : c.type === 'expense' ? 'badge-danger' : 'badge-gray'}`}>{c.type}</span>
                  <button onClick={() => deleteCategory(c.id)} className="p-1 text-gray-400 hover:text-red-500 rounded">🗑️</button>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* Category Modal */}
      <Modal isOpen={showCatModal} onClose={() => setShowCatModal(false)} title="Add Custom Category" size="sm">
        <form onSubmit={hCat(createCategory)} className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input {...rCat('name', { required: 'Name required' })} className="input" placeholder="e.g. Freelance Income" />
            {eCat.name && <p className="text-red-500 text-xs mt-1">{eCat.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Type</label>
              <select {...rCat('type')} className="input">
                <option value="income">Income</option>
                <option value="expense">Expense</option>
                <option value="both">Both</option>
              </select>
            </div>
            <div>
              <label className="label">Color</label>
              <input {...rCat('color')} type="color" className="input h-10 p-1 cursor-pointer" />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-primary" disabled={catLoading}>
              {catLoading ? 'Creating...' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Settings;
