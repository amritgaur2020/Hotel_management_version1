import { ApiError } from './api';

export const handleError = (error: unknown): string => {
    if (error instanceof ApiError) {
        if (error.errors && error.errors.length > 0) {
            return error.errors.map(e => e.message).join(', ');
        }
        return error.message;
    }
    
    if (error instanceof Error) {
        return error.message;
    }
    
    return 'An unexpected error occurred';
};

export const showErrorToast = (error: unknown) => {
    const message = handleError(error);
    alert(message); // In production, use a toast library like react-toastify
};

export const showSuccessToast = (message: string) => {
    alert(message); // In production, use a toast library
};
