export interface AuthData {
  token: string | null;
  role: string | null;
  username: string | null;
}

// ✅ Export API Base URL
export const API_BASE_URL = 'http://localhost:3001/api';

export const setAuthData = (token: string, role: string, username: string): void => {
  localStorage.setItem('jwtToken', token);
  localStorage.setItem('userRole', role);
  localStorage.setItem('username', username);
};

export const getAuthData = (): AuthData => {
  return {
    token: localStorage.getItem('jwtToken'),
    role: localStorage.getItem('userRole'),
    username: localStorage.getItem('username')
  };
};

export const clearAuthData = (): void => {
  localStorage.removeItem('jwtToken');
  localStorage.removeItem('userRole');
  localStorage.removeItem('username');
};

export const authFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
  const { token } = getAuthData();
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(url, { ...options, headers });
  
  if (response.status === 401 || response.status === 403) {
    clearAuthData();
    window.location.reload();
  }
  
  return response;
};

export const handleLogout = (): void => {
  clearAuthData();
  window.location.reload();
};
