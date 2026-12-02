export function getCurrentUser() {
  try {
    const userStr = localStorage.getItem('user');
    if (userStr) return JSON.parse(userStr);
  } catch (e) {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  }
  return null;
}

export function login(userData) {
  localStorage.setItem('token', userData.token);
  localStorage.setItem('user', JSON.stringify(userData.user));
}

export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}