async function request(url, options = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const res = await fetch(url, {
    headers: isFormData ? {} : { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.message || 'Something went wrong');
    error.status = res.status;
    throw error;
  }
  return data;
}

export const STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Assessment',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Offer Received',
  'Wishlist',
  'Interview',
  'Offer',
];

export const api = {
  getCurrentUser: () => request('/api/auth/me'),
  register: (account) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(account) }),
  login: (credentials) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  adminLogin: (credentials) => request('/api/auth/admin/login', { method: 'POST', body: JSON.stringify(credentials) }),
  getAdminSignupAvailability: () => request('/api/auth/admin/signup-availability'),
  registerAdminAccount: (account) => request('/api/auth/admin/register', {
    method: 'POST',
    body: JSON.stringify(account),
  }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  getDashboard: () => request('/api/dashboard'),
  getAnalytics: () => request('/api/dashboard/analytics'),
  getJobs: ({ status, q } = {}) => {
    const p = new URLSearchParams();
    if (status) p.set('status', status);
    if (q) p.set('q', q);
    return request(`/api/jobs?${p}`);
  },
  getStats: () => request('/api/jobs/stats'),
  createJob: (job) => request('/api/jobs', { method: 'POST', body: JSON.stringify(job) }),
  updateJob: (id, job) => request(`/api/jobs/${id}`, { method: 'PUT', body: JSON.stringify(job) }),
  deleteJob: (id) => request(`/api/jobs/${id}`, { method: 'DELETE' }),
  getListings: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '' && value != null) params.set(key, value);
    });
    return request(`/api/listings?${params}`);
  },
  getListing: (id) => request(`/api/listings/${id}`),
  applyToListing: (id) => request(`/api/listings/${id}/apply`, { method: 'POST' }),
  getAdminListings: (filters = {}) => {
    const params = new URLSearchParams(filters);
    return request(`/api/listings/admin?${params}`);
  },
  createListing: (listing) => request('/api/listings', { method: 'POST', body: JSON.stringify(listing) }),
  updateListing: (id, listing) => request(`/api/listings/${id}`, { method: 'PUT', body: JSON.stringify(listing) }),
  deleteListing: (id) => request(`/api/listings/${id}`, { method: 'DELETE' }),
  permanentlyDeleteListing: (id) => request(`/api/listings/${id}/permanent`, { method: 'DELETE' }),
  getSavedJobs: () => request('/api/saved-jobs'),
  saveJob: (listingId) => request('/api/saved-jobs', { method: 'POST', body: JSON.stringify({ listingId }) }),
  removeSavedJob: (listingId) => request(`/api/saved-jobs/${listingId}`, { method: 'DELETE' }),
  applyToSavedJob: (listingId) => request(`/api/saved-jobs/${listingId}/apply`, { method: 'POST' }),
  getProfile: () => request('/api/profile'),
  updateProfile: (profile) => request('/api/profile', { method: 'PUT', body: JSON.stringify(profile) }),
  changePassword: (passwords) => request('/api/profile/password', { method: 'PUT', body: JSON.stringify(passwords) }),
  updateNotifications: (preferences) => request('/api/profile/notifications', { method: 'PUT', body: JSON.stringify(preferences) }),
  getInterviews: () => request('/api/interviews'),
  createInterview: (interview) => request('/api/interviews', { method: 'POST', body: JSON.stringify(interview) }),
  updateInterview: (id, interview) => request(`/api/interviews/${id}`, { method: 'PUT', body: JSON.stringify(interview) }),
  deleteInterview: (id) => request(`/api/interviews/${id}`, { method: 'DELETE' }),
  getResumes: () => request('/api/resumes'),
  uploadResume: (formData) => request('/api/resumes', { method: 'POST', body: formData }),
  setPreferredResume: (id) => request(`/api/resumes/${id}/preferred`, { method: 'PUT' }),
  deleteResume: (id) => request(`/api/resumes/${id}`, { method: 'DELETE' }),
  getQuestions: (filters = {}) => {
    const params = new URLSearchParams(filters);
    return request(`/api/prep/questions?${params}`);
  },
  getSavedQuestions: () => request('/api/prep/saved'),
  saveQuestion: (questionId) => request('/api/prep/saved', { method: 'POST', body: JSON.stringify({ questionId }) }),
  removeQuestion: (questionId) => request(`/api/prep/saved/${encodeURIComponent(questionId)}`, { method: 'DELETE' }),
  getAdminDashboard: () => request('/api/admin/dashboard'),
  getAdminUsers: (filters = {}) => {
    const params = new URLSearchParams(filters);
    return request(`/api/admin/users?${params}`);
  },
  getAdminUser: (id) => request(`/api/admin/users/${id}`),
  updateAdminUserStatus: (id, active) => request(`/api/admin/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ active }),
  }),
  deleteAdminUser: (id) => request(`/api/admin/users/${id}`, { method: 'DELETE' }),
  getAdminApplications: (filters = {}) => {
    const params = new URLSearchParams(filters);
    return request(`/api/admin/applications?${params}`);
  },
  getAdminAnalytics: () => request('/api/admin/analytics'),
  getCompanies: () => request('/api/admin/companies'),
  createCompany: (company) => request('/api/admin/companies', { method: 'POST', body: JSON.stringify(company) }),
  updateCompany: (id, company) => request(`/api/admin/companies/${id}`, { method: 'PUT', body: JSON.stringify(company) }),
  deleteCompany: (id) => request(`/api/admin/companies/${id}`, { method: 'DELETE' }),
  getCategories: () => request('/api/admin/categories'),
  createCategory: (category) => request('/api/admin/categories', { method: 'POST', body: JSON.stringify(category) }),
  updateCategory: (id, category) => request(`/api/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(category) }),
  deleteCategory: (id) => request(`/api/admin/categories/${id}`, { method: 'DELETE' }),
  getAdminSettings: () => request('/api/admin/settings'),
  updateAdminSettings: (settings) => request('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settings) }),
  updateAdminPassword: (passwords) => request('/api/admin/settings/password', { method: 'PUT', body: JSON.stringify(passwords) }),
};
