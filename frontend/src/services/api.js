const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

function extractErrorMessage(data, status) {
  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string') {
      return data.detail;
    }
    if (Array.isArray(data.detail) && data.detail.length > 0) {
      const first = data.detail[0];
      if (first && typeof first.msg === 'string') {
        return first.msg.replace(/^Value error,\s*/i, '');
      }
    }
  }
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'The requested resource was not found.';
  if (status === 409) return 'This action conflicts with existing data.';
  if (status === 422) return 'Please check your input and try again.';
  return 'Something went wrong. Please try again.';
}

async function request(path, { method = 'GET', body, token, params } = {}) {
  let url = `${API_BASE_URL}${path}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        searchParams.set(key, String(value).trim());
      }
    });
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }

  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const authToken = token ?? localStorage.getItem('eventhub_token');
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    if (response.status === 401 && unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new ApiError(extractErrorMessage(data, response.status), response.status, data);
  }

  return data;
}

export function registerUser(payload) {
  return request('/api/auth/register', { method: 'POST', body: payload });
}

export function loginUser(payload) {
  return request('/api/auth/login', { method: 'POST', body: payload });
}

export function fetchUpcomingEvents() {
  return request('/api/events');
}

export function searchEvents(filters) {
  return request('/api/events/search', { params: filters });
}

export function createEvent(payload) {
  return request('/api/events', { method: 'POST', body: payload });
}

export function updateEvent(eventId, payload) {
  return request(`/api/events/${eventId}`, { method: 'PUT', body: payload });
}

export function deleteEvent(eventId) {
  return request(`/api/events/${eventId}`, { method: 'DELETE' });
}

export function addEventSeats(eventId, seats) {
  return request(`/api/events/${eventId}/add-seats`, {
    method: 'POST',
    body: { seats },
  });
}

export function bookEventTickets(eventId, tickets) {
  return request(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
  });
}

export function fetchMyBookings() {
  return request('/api/bookings/me');
}

export function cancelBooking(bookingId) {
  return request(`/api/bookings/${bookingId}/cancel`, { method: 'POST' });
}
