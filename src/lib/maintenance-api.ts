import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 5034;

export type MaintenanceCase = {
  id: number;
  name: string;
  date: string;
  description: string;
  address: string;
};

function getApiOrigin() {
  if (Platform.OS === 'web') {
    return '';
  }

  const devServerHost = Constants.expoConfig?.hostUri?.split(':')[0];
  const apiHost = devServerHost ? devServerHost : 'localhost';
  return `http://${apiHost}:${API_PORT}`;
}

export function getMaintenanceCasesCollectionUrl() {
  return `${getApiOrigin()}/api/maintenance-cases`;
}

export function getMaintenanceCasesUrl() {
  return `${getMaintenanceCasesCollectionUrl()}?sort=date&order=asc`;
}

export function getMaintenanceCaseUrl(id: number) {
  return `${getApiOrigin()}/api/maintenance-cases/${id}`;
}

export function formatCaseDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('sv-SE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function matchesSearch(maintenanceCase: MaintenanceCase, query: string) {
  const terms = query.toLocaleLowerCase('sv-SE').split(/\s+/).filter(Boolean);
  if (terms.length === 0) {
    return true;
  }

  const haystack = [
    String(maintenanceCase.id),
    maintenanceCase.name,
    maintenanceCase.address,
    maintenanceCase.description,
    maintenanceCase.date,
    formatCaseDate(maintenanceCase.date),
    toDateInputValue(maintenanceCase.date),
  ]
    .join('\n')
    .toLocaleLowerCase('sv-SE');

  return terms.every((term) => haystack.includes(term));
}

export function toDateInputValue(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function parseDateInput(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null;
  }

  return date.toISOString();
}
