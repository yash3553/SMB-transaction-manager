import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { userApi } from '../api';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import { formatDate, getRoleBadgeClass } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';

const UserForm = ({ initial, onSubmit, loading }) => {
  const { register, handleSubmit, formState: { errors }, reset } = useForm({ defaultValues: initial || { role: 'viewer' } });
  useEffect(() => { if (initial) reset(initial); }, [initial]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Full Name</label>
          <input {...register('name', { required: 'Name required' })} className="input" placeholder="John Smith" />
          {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label">Role</label>
          <select {...register('role', { required: true })} className="input">
            <option value="viewer">Viewer</option>
            <option value="accountant">Accountant</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>

      <div>
        <label className="label">Email</label>
        <input {...register('email', { required: 'Email required', pattern: { value: /^\S+@\S+$/i, message: 'Invalid email' } })}
          type="email" className="input" placeholder="user@company.com" />
        {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
      </div>

      {!initial && (
        <div>
          <label className="label">Password</label>
          <input {...register('password', { required: 'Password required', minLength: { value: 8, message: 'Min 8 chars' } })}
            type="password" className="input" placeholder="Min. 8 characters" />
          {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
        </div>
      )}

      {initial && (
        <div>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input {...register('is_active')} type="checkbox" className="w-4 h-4 accent-primary-600" />
            <span className="text-sm text-gray-700 dark:text-gray-300">Active</span>
          </label>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Saving...' : initial ? 'Update User' : 'Create User'}
        </button>
      </div>
    </form>
  );
};

const Users = () => {
  const { user: currentUser } = useAuth();
  const [users,       setUsers]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [showModal,   setShowModal]   = useState(false);
  const [editUser,    setEditUser]    = useState(null);
  const [deleteUser,  setDeleteUser]  = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await userApi.getAll();
      setUsers(res.data);
    } catch (err) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (data) => {
    setFormLoading(true);
    try {
      if (editUser) {
        await userApi.update(editUser.id, data);
        toast.success('User updated');
      } else {
        await userApi.create(data);
        toast.success('User created');
      }
      setShowModal(false);
      setEditUser(null);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    setFormLoading(true);
    try {
      await userApi.remove(deleteUser.id);
      toast.success('User deleted');
      setDeleteUser(null);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Team Members</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Manage user access and roles</p>
        </div>
        <button onClick={() => { setEditUser(null); setShowModal(true); }} className="btn-primary">
          + Add User
        </button>
      </div>

      <div className="card overflow-hidden">
        {loading ? <LoadingSpinner fullPage /> : users.length === 0 ? (
          <EmptyState icon="👥" title="No users yet" description="Add team members to collaborate" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800/60 text-left">
                <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">User</th>
                <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Role</th>
                <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Status</th>
                <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Last Login</th>
                <th className="px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Joined</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/40 rounded-full flex items-center justify-center text-primary-700 dark:text-primary-300 font-semibold text-sm">
                        {u.name[0]?.toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {u.name}
                          {u.id === currentUser.id && <span className="ml-2 text-xs text-primary-600 dark:text-primary-400">(you)</span>}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${getRoleBadgeClass(u.role)}`}>{u.role}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.is_active ? 'badge-success' : 'badge-gray'}`}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400 text-xs">{u.last_login ? formatDate(u.last_login) : 'Never'}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400 text-xs">{formatDate(u.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-end">
                      <button onClick={() => { setEditUser({ ...u }); setShowModal(true); }} className="p-1.5 text-gray-400 hover:text-primary-600 rounded-lg">✏️</button>
                      {u.id !== currentUser.id && (
                        <button onClick={() => setDeleteUser(u)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg">🗑️</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditUser(null); }} title={editUser ? 'Edit User' : 'Add User'}>
        <UserForm initial={editUser} onSubmit={handleSubmit} loading={formLoading} />
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteUser}
        onClose={() => setDeleteUser(null)}
        onConfirm={handleDelete}
        loading={formLoading}
        title="Delete User"
        message={`Remove ${deleteUser?.name} from your team? This cannot be undone.`}
      />
    </div>
  );
};

export default Users;
