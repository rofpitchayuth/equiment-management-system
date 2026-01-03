import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:5000/api',
});

// Add auth token to requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle auth errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export const authAPI = {
    login: (username: string, password: string) =>
        api.post('/auth/login', { username, password }),
    me: () => api.get('/auth/me'),
};

export const duidAPI = {
    getAll: () => api.get('/duid'),
    getOne: (duid: string) => api.get(`/duid/${duid}`),
    getEquipment: (duid: string) => api.get(`/duid/${duid}/equipment`),
    checkEquipment: (duid: string, checks: any) =>
        api.post(`/duid/${duid}/check`, { equipment_checks: checks }),
};

export const matchAPI = {
    validate: (duid: string) => api.post('/match/validate', { duid }),
    getStatus: (duid: string) => api.get(`/match/status/${duid}`),
};

export const borrowAPI = {
    getRecommendations: (duid: string, itemCode: string) =>
        api.get(`/borrow/recommendations/${duid}/${itemCode}`),
    createRequest: (data: any) => api.post('/borrow/request', data),
    approve: (id: number) => api.patch(`/borrow/${id}/approve`),
    returnEquipment: (id: number) => api.patch(`/borrow/${id}/return`),
    getAll: () => api.get('/borrow/all'),
};

export const reportsAPI = {
    getSummary: () => api.get('/reports/summary'),
    getDiscrepancies: () => api.get('/reports/discrepancies'),
};

export const fieldAdjustmentsAPI = {
    submit: (data: any) => api.post('/field-adjustments/submit', data),
    getMyRequests: () => api.get('/field-adjustments/my-requests'),
    getAll: (status?: string) => api.get(`/field-adjustments/all${status ? `?status=${status}` : ''}`),
    review: (id: number, status: string, admin_notes?: string) =>
        api.put(`/field-adjustments/${id}/review`, { status, admin_notes }),
    getHistory: (duidId: number) => api.get(`/field-adjustments/history/${duidId}`),
};

export default api;
