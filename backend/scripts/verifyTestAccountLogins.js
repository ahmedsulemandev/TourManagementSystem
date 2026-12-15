import 'dotenv/config';
import { promptPassword } from './secureInput.js';

const accounts = [
  { label: 'Admin', email: 'admin.test@mountainmate.local', role: 'Admin' },
  { label: 'Staff', email: 'staff.test@mountainmate.local', role: 'Staff' }
];

const isLocalHost = (host) => {
  const normalized = String(host || '').trim().toLowerCase();
  return normalized === 'localhost' || normalized === '::1' || /^127(?:\.\d{1,3}){3}$/.test(normalized);
};

const getApiBaseUrl = () => {
  const baseUrl = process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}/api`;
  const parsed = new URL(baseUrl);
  if (parsed.protocol !== 'http:' || !isLocalHost(parsed.hostname)) {
    throw new Error('API_BASE_URL must use HTTP and point to a local host.');
  }
  return baseUrl.replace(/\/$/, '');
};

const verify = async (account, apiBaseUrl) => {
  let password = await promptPassword(`${account.label} (${account.email})`);
  try {
    const response = await fetch(`${apiBaseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: account.email, password })
    });
    let result = null;
    try { result = await response.json(); } catch { /* Keep response details private. */ }
    if (!response.ok || result?.success !== true || result?.user?.role !== account.role) {
      throw new Error(`${account.label} login verification failed (HTTP ${response.status}).`);
    }
    console.log(`Verified ${account.label} login for ${account.email}. Token was not displayed.`);
  } catch (error) {
    if (error.message.endsWith('Token was not displayed.')) throw error;
    if (error.message.startsWith(`${account.label} login verification failed`)) throw error;
    throw new Error(`Could not reach the local login endpoint for ${account.label}.`);
  } finally {
    password = '';
  }
};

try {
  const apiBaseUrl = getApiBaseUrl();
  for (const account of accounts) await verify(account, apiBaseUrl);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
