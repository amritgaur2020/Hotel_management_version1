import { authFetch } from './auth';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    message?: string;
    errors?: Array<{ field: string; message: string }>;
}

class ApiError extends Error {
    constructor(public statusCode: number, message: string, public errors?: any[]) {
        super(message);
        this.name = 'ApiError';
    }
}

// Generic API call wrapper with error handling
async function apiCall<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    try {
        const response = await authFetch(`${API_BASE_URL}${endpoint}`, options);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new ApiError(
                response.status,
                errorData.message || `HTTP Error ${response.status}`,
                errorData.errors
            );
        }
        
        return await response.json();
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        
        // Network or other errors
        console.error('API call failed:', error);
        throw new ApiError(0, 'Network error. Please check your connection.');
    }
}

// API methods
export const api = {
    // Rooms
    rooms: {
        getAll: () => apiCall('/rooms'),
        getById: (id: number) => apiCall(`/rooms/${id}`),
        create: (data: any) => apiCall('/rooms', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        update: (id: number, data: any) => apiCall(`/rooms/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        delete: (id: number) => apiCall(`/rooms/${id}`, { method: 'DELETE' })
    },
    
    // Guests
    guests: {
        getAll: () => apiCall('/guests'),
        getById: (id: number) => apiCall(`/guests/${id}`),
        create: (data: any) => apiCall('/guests', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        update: (id: number, data: any) => apiCall(`/guests/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
        delete: (id: number) => apiCall(`/guests/${id}`, { method: 'DELETE' })
    },
    
    // Bookings
    bookings: {
        getAll: () => apiCall('/bookings'),
        getActive: () => apiCall('/bookings/active'),
        checkIn: (data: any) => apiCall('/bookings/check-in', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
        checkOut: (id: number, data: any) => apiCall(`/bookings/${id}/check-out`, {
            method: 'POST',
            body: JSON.stringify(data)
        })
    },
    
    // Dashboard
    dashboard: {
        getSummary: () => apiCall('/dashboard/summary'),
        getUpcomingBookings: () => apiCall('/dashboard/upcoming-bookings')
    },
    
    // Billing
    billing: {
        getAll: () => apiCall('/billing'),
        getById: (id: number) => apiCall(`/billing/${id}`),
        updateStatus: (id: number, status: string) => apiCall(`/billing/${id}/status`, {
            method: 'PUT',
            body: JSON.stringify({ payment_status: status })
        })
    },
    
    // Settings
    settings: {
        getHotel: () => apiCall('/settings/hotel'),
        updateHotel: (data: any) => apiCall('/settings/hotel', {
            method: 'PUT',
            body: JSON.stringify(data)
        })
    }
};

export { ApiError };
