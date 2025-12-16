// public/js/utils/auth.js

/**
 * Stores JWT token, user role, and username in local storage.
 * @param {string} token - The JWT token.
 * @param {string} role - The user's role (Admin, Receptionist).
 * @param {string} username - The user's username.
 */
const setAuthData = (token, role, username) => {
    localStorage.setItem('jwtToken', token);
    localStorage.setItem('userRole', role);
    localStorage.setItem('username', username);
};

/**
 * Retrieves JWT token, user role, and username from local storage.
 * @returns {{token: string|null, role: string|null, username: string|null}}
 */
const getAuthData = () => {
    return {
        token: localStorage.getItem('jwtToken'),
        role: localStorage.getItem('userRole'),
        username: localStorage.getItem('username')
    };
};

/**
 * Clears all authentication data from local storage.
 */
const clearAuthData = () => {
    localStorage.removeItem('jwtToken');
    localStorage.removeItem('userRole');
    localStorage.removeItem('username');
};

/**
 * Generic fetch function that includes the JWT token in the Authorization header.
 * Automatically handles 401/403 responses by logging out.
 * @param {string} url - The API endpoint URL.
 * @param {object} [options={}] - Fetch options (method, body, headers, etc.).
 * @returns {Promise<Response>} The fetch response.
 */
const authFetch = async (url, options = {}) => {
    const { token } = getAuthData();
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401 || response.status === 403) {
        clearAuthData();
        location.reload(); // Force re-login if token is invalid or unauthorized
    }
    return response;
};

/**
 * Handles user logout by clearing auth data and reloading the page.
 */
const handleLogout = () => {
    clearAuthData();
    location.reload();
};