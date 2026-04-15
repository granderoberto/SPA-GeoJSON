import { get } from './apiClient';

const getHealth = () => get('/health');

// Endpoint gia presente nel backend attuale, utile per test connettivita DB.
const getDbStatus = () => get('/test-db');

export { getHealth, getDbStatus };