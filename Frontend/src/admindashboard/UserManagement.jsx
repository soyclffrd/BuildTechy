import { useState, useEffect } from 'react';
import apiService from '../services/api';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('all'); // 'all', 'worker', 'trainer', 'admin'
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'approved', 'pending', 'rejected'
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [viewingUser, setViewingUser] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    role: 'worker',
    status: 'approved',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      // Load all user types
      const [workersData, trainersData] = await Promise.all([
        apiService.request('/admin/workers', { includeAuth: true }).catch(() => []),
        apiService.request('/admin/trainers', { includeAuth: true }).catch(() => []),
      ]);

      // Get admins from localStorage since admin endpoints don't exist in backend
      // This prevents 404 errors in console
      let adminsData = [];
      try {
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (currentUser.role === 'admin' && currentUser.id) {
          adminsData = [currentUser];
        }
      } catch (e) {
        // Ignore localStorage parsing errors
        adminsData = [];
      }

      // Combine all users, ensuring role is set correctly
      const allUsers = [
        ...(workersData || []).map(u => ({ ...u, role: u.role || 'worker' })),
        ...(trainersData || []).map(u => ({ ...u, role: u.role || 'trainer' })),
        ...(adminsData || []).map(u => ({ 
          ...u, 
          role: 'admin', 
          status: u.status || 'approved' 
        })),
      ];

      // Remove duplicates based on user ID
      const uniqueUsers = Array.from(
        new Map(allUsers.map(user => [user.id, user])).values()
      );

      setUsers(uniqueUsers);
    } catch (error) {
      setError(error.message || 'Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      name: user.name || '',
      email: user.email || '',
      password: '',
      password_confirmation: '',
      role: user.role || 'worker',
      status: user.status || 'approved',
    });
    setShowModal(true);
    setErrors({});
  };

  const handleView = (user) => {
    setViewingUser(user);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setErrors({});

    try {
      if (editingUser) {
        // Update existing user
        const updateData = {
          name: formData.name,
          email: formData.email,
        };
        
        if (formData.password) {
          updateData.password = formData.password;
          updateData.password_confirmation = formData.password_confirmation;
        }

        // Determine endpoint based on user role
        let endpoint;
        if (formData.role === 'trainer') {
          endpoint = `/admin/trainers/${editingUser.id}`;
        } else if (formData.role === 'admin') {
          // For admins, try admin-specific endpoint or use a generic user update
          endpoint = `/admin/admins/${editingUser.id}`;
        } else {
          endpoint = `/admin/workers/${editingUser.id}`;
        }

        try {
          await apiService.request(endpoint, {
            method: 'PUT',
            body: updateData,
            includeAuth: true,
          });
        } catch (adminError) {
          // If admin endpoint doesn't exist, try generic user profile update
          if (formData.role === 'admin') {
            await apiService.request('/user/profile', {
              method: 'PUT',
              body: updateData,
              includeAuth: true,
            });
          } else {
            throw adminError;
          }
        }

        setSuccess('User updated successfully!');
        setShowModal(false);
        resetForm();
        loadUsers();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        // Create new user based on selected role
        if (formData.role === 'trainer') {
          await apiService.request('/admin/trainers', {
            method: 'POST',
            body: {
              name: formData.name,
              email: formData.email,
              password: formData.password,
              password_confirmation: formData.password_confirmation,
            },
            includeAuth: true,
          });
          setSuccess('Trainer created successfully!');
          setShowModal(false);
          resetForm();
          loadUsers();
          setTimeout(() => setSuccess(''), 3000);
        } else if (formData.role === 'worker') {
          await apiService.request('/admin/workers', {
            method: 'POST',
            body: {
              name: formData.name,
              email: formData.email,
              password: formData.password,
              password_confirmation: formData.password_confirmation,
            },
            includeAuth: true,
          });
          setSuccess('Worker created successfully!');
          setShowModal(false);
          resetForm();
          loadUsers();
          setTimeout(() => setSuccess(''), 3000);
        } else if (formData.role === 'admin') {
          await apiService.request('/admin/admins', {
            method: 'POST',
            body: {
              name: formData.name,
              email: formData.email,
              password: formData.password,
              password_confirmation: formData.password_confirmation,
            },
            includeAuth: true,
          });
          setSuccess('Admin created successfully!');
          setShowModal(false);
          resetForm();
          loadUsers();
          setTimeout(() => setSuccess(''), 3000);
        }
      }
    } catch (error) {
      if (error.errors) {
        setErrors(error.errors);
      }
      setError(error.message || 'Failed to save user');
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Are you sure you want to delete ${user.name}? This action cannot be undone.`)) {
      return;
    }

    try {
      setError('');
      setSuccess('');
      
      // Determine endpoint based on user role
      let endpoint;
      if (user.role === 'trainer') {
        endpoint = `/admin/trainers/${user.id}`;
      } else if (user.role === 'admin') {
        // Try admin-specific endpoint, fallback to generic if not available
        endpoint = `/admin/admins/${user.id}`;
      } else {
        endpoint = `/admin/workers/${user.id}`;
      }

      try {
        await apiService.request(endpoint, {
          method: 'DELETE',
          includeAuth: true,
        });
      } catch (adminError) {
        // If admin endpoint doesn't exist, show error
        if (user.role === 'admin') {
          setError('Admin users cannot be deleted through this interface. Please use backend admin tools.');
          setTimeout(() => setError(''), 5000);
          return;
        }
        throw adminError;
      }

      setSuccess('User deleted successfully!');
      loadUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.message || 'Failed to delete user');
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleApprove = async (user) => {
    if (user.role !== 'trainer') return;

    try {
      setError('');
      setSuccess('');
      await apiService.request(`/admin/trainers/${user.id}/approve`, {
        method: 'POST',
        includeAuth: true,
      });
      setSuccess('Trainer approved successfully!');
      loadUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.message || 'Failed to approve trainer');
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleReject = async (user) => {
    if (user.role !== 'trainer') return;

    if (!window.confirm(`Are you sure you want to reject ${user.name}?`)) {
      return;
    }

    try {
      setError('');
      setSuccess('');
      await apiService.request(`/admin/trainers/${user.id}/reject`, {
        method: 'POST',
        includeAuth: true,
      });
      setSuccess('Trainer rejected successfully!');
      loadUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.message || 'Failed to reject trainer');
      setTimeout(() => setError(''), 5000);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      password_confirmation: '',
      role: 'worker',
      status: 'approved',
    });
    setEditingUser(null);
    setErrors({});
  };

  const filteredUsers = users.filter(user => {
    const matchesRole = filterRole === 'all' || user.role === filterRole;
    const matchesStatus = filterStatus === 'all' || (user.status || 'approved') === filterStatus;
    const matchesSearch = searchQuery === '' || 
      user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRole && matchesStatus && matchesSearch;
  });

  // Pagination
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, startIndex + itemsPerPage);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterRole, filterStatus, searchQuery]);

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading users...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-5 md:p-6 lg:p-8">
      <div className="flex flex-col gap-4 mb-5 sm:mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1 sm:mb-2">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-800">User Management</h2>
              <span className="px-3 py-1 bg-gradient-to-r from-red-600 to-pink-600 text-white text-xs sm:text-sm font-semibold rounded-full shadow-md">
                Total: {users.length}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-600">Manage all users: workers, trainers, and admins</p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="px-4 py-2 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-lg hover:from-red-700 hover:to-pink-700 transition-all duration-200 font-medium shadow-md hover:shadow-lg"
          >
            + Add User
          </button>
        </div>
        
        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 pl-10 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
            />
            <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 bg-white shadow-sm"
          >
            <option value="all">All Roles</option>
            <option value="worker">Workers</option>
            <option value="trainer">Trainers</option>
            <option value="admin">Admins</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 bg-white shadow-sm"
          >
            <option value="all">All Status</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 rounded">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-green-50 border-l-4 border-green-500 text-green-700 rounded">
          {success}
        </div>
      )}

      {filteredUsers.length === 0 ? (
        <div className="text-center py-12">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
          <p className="text-gray-600">{searchQuery ? 'No users found matching your search.' : 'No users found.'}</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto bg-white rounded-lg shadow-md">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                <tr>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Name</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Email</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Role</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Status</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Details</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedUsers.map((user) => {
                  const status = user.status || 'approved';
                  return (
                    <tr 
                      key={user.id} 
                      onClick={() => handleView(user)}
                      className="hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-900 font-medium">{user.name}</td>
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-600">{user.email}</td>
                      <td className="px-3 sm:px-4 py-3">
                        <span className={`px-2 py-1 text-xs font-medium rounded ${
                          user.role === 'admin'
                            ? 'bg-purple-100 text-purple-800'
                            : user.role === 'trainer'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {user.role?.toUpperCase() || 'WORKER'}
                        </span>
                      </td>
                      <td className="px-3 sm:px-4 py-3">
                        <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                          status === 'approved'
                            ? 'bg-green-100 text-green-800'
                            : status === 'rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {status}
                        </span>
                      </td>
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-600">
                        {user.role === 'trainer' && (
                          <span className="text-xs">Courses: {user.courses_count || 0}</span>
                        )}
                        {user.role === 'worker' && (
                          <span className="text-xs">
                            Enrollments: {user.enrollments_count || 0} | Certificates: {user.certificates_count || 0}
                          </span>
                        )}
                        {user.role === 'admin' && (
                          <span className="text-xs text-purple-600 font-medium">System Administrator</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-start gap-1.5 sm:gap-2 flex-wrap">
                          <button
                            onClick={() => handleEdit(user)}
                            className="px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors font-medium whitespace-nowrap"
                            title="Edit user"
                          >
                            Edit
                          </button>
                          {user.role === 'trainer' && status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleApprove(user)}
                                className="px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium whitespace-nowrap"
                                title="Approve trainer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleReject(user)}
                                className="px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium whitespace-nowrap"
                                title="Reject trainer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleDelete(user)}
                            className="px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium whitespace-nowrap"
                            title="Delete user"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 px-2">
              <div className="text-sm text-gray-600">
                Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, filteredUsers.length)} of {filteredUsers.length} users
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                <div className="flex gap-1">
                  {[...Array(totalPages)].map((_, i) => {
                    const page = i + 1;
                    if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                      return (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`px-3 py-2 text-sm rounded-lg transition-colors ${
                            currentPage === page
                              ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white'
                              : 'border border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {page}
                        </button>
                      );
                    } else if (page === currentPage - 2 || page === currentPage + 2) {
                      return <span key={page} className="px-2 py-2 text-sm text-gray-400">...</span>;
                    }
                    return null;
                  })}
                </div>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Edit/Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">
                  {editingUser ? 'Edit User' : 'Add New User'}
                </h3>
                <p className="text-sm text-gray-600">
                  {editingUser ? 'Update user information' : 'Create a new user account'}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                    errors.name ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'
                  }`}
                  required
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">
                    {Array.isArray(errors.name) ? errors.name[0] : errors.name}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                    errors.email ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'
                  }`}
                  required
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">
                    {Array.isArray(errors.email) ? errors.email[0] : errors.email}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  disabled={!!editingUser}
                  required
                >
                  <option value="worker">Worker</option>
                  <option value="trainer">Trainer</option>
                  <option value="admin">Admin</option>
                </select>
                {editingUser && (
                  <p className="mt-1 text-xs text-gray-500">Role cannot be changed after creation</p>
                )}
                {!editingUser && (
                  <p className="mt-1 text-xs text-gray-500">Select the role for the new user</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {editingUser ? 'New Password (leave blank to keep current)' : 'Password'}
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                    errors.password ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'
                  }`}
                  required={!editingUser}
                  minLength={8}
                />
                {errors.password && (
                  <p className="mt-1 text-sm text-red-600">
                    {Array.isArray(errors.password) ? errors.password[0] : errors.password}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-500">Password must be at least 8 characters</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
                <input
                  type="password"
                  name="password_confirmation"
                  value={formData.password_confirmation}
                  onChange={handleChange}
                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${
                    errors.password_confirmation ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'
                  }`}
                  required={!editingUser}
                />
                {errors.password_confirmation && (
                  <p className="mt-1 text-sm text-red-600">
                    {Array.isArray(errors.password_confirmation) ? errors.password_confirmation[0] : errors.password_confirmation}
                  </p>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-lg hover:from-red-700 hover:to-pink-700 transition-all duration-200 font-medium shadow-md hover:shadow-lg"
                >
                  {editingUser ? 'Update User' : 'Create User'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View User Details Modal */}
      {viewingUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">User Details</h3>
                <p className="text-sm text-gray-600">View complete user information</p>
              </div>
              <button
                onClick={() => setViewingUser(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Name</p>
                  <p className="text-base text-gray-900 mt-1">{viewingUser.name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Email</p>
                  <p className="text-base text-gray-900 mt-1">{viewingUser.email}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Role</p>
                  <span className={`inline-block mt-1 px-2 py-1 text-xs font-medium rounded ${
                    viewingUser.role === 'admin'
                      ? 'bg-purple-100 text-purple-800'
                      : viewingUser.role === 'trainer'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-green-100 text-green-800'
                  }`}>
                    {viewingUser.role?.toUpperCase() || 'WORKER'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Status</p>
                  <span className={`inline-block mt-1 px-2.5 py-1 text-xs font-medium rounded-full ${
                    (viewingUser.status || 'approved') === 'approved'
                      ? 'bg-green-100 text-green-800'
                      : (viewingUser.status || 'approved') === 'rejected'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {viewingUser.status || 'approved'}
                  </span>
                </div>
                {viewingUser.role === 'trainer' && (
                  <div>
                    <p className="text-sm font-medium text-gray-600">Courses Created</p>
                    <p className="text-base text-gray-900 mt-1">{viewingUser.courses_count || 0}</p>
                  </div>
                )}
                {viewingUser.role === 'worker' && (
                  <>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Enrollments</p>
                      <p className="text-base text-gray-900 mt-1">{viewingUser.enrollments_count || 0}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Certificates</p>
                      <p className="text-base text-gray-900 mt-1">{viewingUser.certificates_count || 0}</p>
                    </div>
                  </>
                )}
                {viewingUser.role === 'admin' && (
                  <div>
                    <p className="text-sm font-medium text-gray-600">Role Description</p>
                    <p className="text-base text-gray-900 mt-1">System Administrator</p>
                  </div>
                )}
              </div>
              <div className="pt-4 border-t">
                <button
                  onClick={() => {
                    setViewingUser(null);
                    handleEdit(viewingUser);
                  }}
                  className="w-full px-6 py-3 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-lg hover:from-red-700 hover:to-pink-700 transition-all duration-200 font-medium"
                >
                  Edit User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;

