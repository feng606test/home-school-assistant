/**
 * localStorage data persistence layer
 * All keys prefixed with 'hsc_'
 */

const KEYS = {
  settings: 'hsc_settings',
  students: 'hsc_students',
  records: 'hsc_records',
  duty: 'hsc_duty'
};

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// ========== Settings ==========

const DEFAULT_SETTINGS = {
  apiKey: '',
  baseUrl: 'https://api.openai.com/v1',
  modelName: 'gpt-3.5-turbo',
  className: ''
};

export function getSettings() {
  return { ...DEFAULT_SETTINGS, ...read(KEYS.settings) };
}

export function saveSettings(settings) {
  write(KEYS.settings, settings);
}

// ========== Students ==========

export function getStudents() {
  return read(KEYS.students) || [];
}

export function addStudent(student) {
  const students = getStudents();
  const exists = students.find(s => s.id === student.id && s.name === student.name);
  if (!exists) {
    students.push(student);
    write(KEYS.students, students);
  }
  return students;
}

export function findStudentByName(name) {
  return getStudents().find(s => s.name === name);
}

// ========== Performance Records ==========

export function getRecords() {
  return read(KEYS.records) || [];
}

export function addRecord(record) {
  const records = getRecords();
  records.push(record);
  write(KEYS.records, records);
  return records;
}

export function deleteRecord(id) {
  const records = getRecords().filter(r => r.id !== id);
  write(KEYS.records, records);
  return records;
}

export function getRecordsByStudent(studentName) {
  return getRecords().filter(r => r.studentName === studentName);
}

export function getFilteredRecords({ search, dateFrom, dateTo, nature } = {}) {
  let records = getRecords();

  if (search) {
    const q = search.toLowerCase();
    records = records.filter(r =>
      r.studentName.toLowerCase().includes(q) ||
      (r.studentId && r.studentId.toString().includes(q))
    );
  }

  if (dateFrom) {
    records = records.filter(r => r.date >= dateFrom);
  }

  if (dateTo) {
    records = records.filter(r => r.date <= dateTo);
  }

  if (nature) {
    records = records.filter(r => r.nature === nature);
  }

  // Sort by date descending
  records.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));

  return records;
}

/** Get unique student names from records */
export function getRecordStudentNames() {
  const records = getRecords();
  return [...new Set(records.map(r => r.studentName))].sort();
}

// ========== Duty Schedules ==========

export function getDutySchedules() {
  return read(KEYS.duty) || [];
}

export function saveDutySchedule(schedule) {
  const schedules = getDutySchedules();
  schedules.push(schedule);
  write(KEYS.duty, schedules);
  return schedules;
}

// ========== Data Management ==========

export function exportAllData() {
  const settings = getSettings();
  // Exclude API key from export for security
  const { apiKey, ...safeSettings } = settings;
  return {
    version: '1.0',
    exportDate: new Date().toISOString(),
    data: {
      settings: safeSettings,
      students: getStudents(),
      records: getRecords(),
      dutySchedules: getDutySchedules()
    }
  };
}

export function importAllData(jsonData) {
  if (!jsonData || !jsonData.data) {
    throw new Error('无效的数据格式');
  }

  const { data } = jsonData;

  if (data.settings) {
    const current = getSettings();
    // Keep existing apiKey, merge other settings
    saveSettings({ ...current, ...data.settings, apiKey: current.apiKey });
  }

  if (Array.isArray(data.students)) {
    write(KEYS.students, data.students);
  }

  if (Array.isArray(data.records)) {
    write(KEYS.records, data.records);
  }

  if (Array.isArray(data.dutySchedules)) {
    write(KEYS.duty, data.dutySchedules);
  }
}

export function clearAllData() {
  Object.values(KEYS).forEach(key => localStorage.removeItem(key));
}
