const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  register: (name, email, password) =>
    request('/auth/register', { method: 'POST', body: { name, email, password } }),
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  me: (token) => request('/auth/me', { token }),

  getHotels: (params = {}) => {
    const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();
    return request(`/hotels${qs ? `?${qs}` : ''}`);
  },
  getCities: () => request('/hotels/cities'),
  getHotel: (id) => request(`/hotels/${id}`),
  createHotel: (payload, token) => request('/hotels', { method: 'POST', body: payload, token }),

  getRooms: (params = {}) => {
    const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v))).toString();
    return request(`/rooms${qs ? `?${qs}` : ''}`);
  },
  createRoom: (payload, token) => request('/rooms', { method: 'POST', body: payload, token }),

  createBooking: (payload, token) => request('/bookings', { method: 'POST', body: payload, token }),
  myBookings: (token) => request('/bookings/me', { token }),
  cancelBooking: (id, token) => request(`/bookings/${id}/cancel`, { method: 'PATCH', token }),
  allBookings: (token) => request('/bookings', { token }),

  customerDashboard: (token) => request('/dashboard/customer', { token }),
  adminDashboard: (token) => request('/dashboard/admin', { token }),
};
