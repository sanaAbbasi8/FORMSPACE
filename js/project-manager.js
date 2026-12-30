// Async interface so LocalStorage can later be replaced by Supabase without changing callers
const KEY = 'formspace.projects';

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (Array.isArray(data)) return data;
  } catch { /* reported below */ }
  throw new Error('Saved projects could not be read in this browser.');
}

function write(projects) {
  try {
    localStorage.setItem(KEY, JSON.stringify(projects));
  } catch {
    throw new Error('Could not save. Browser storage is full or blocked.');
  }
}

const cleanName = name => name?.trim() || 'Untitled project';

function find(projects, id) {
  const project = projects.find(p => p.id === id);
  if (!project) throw new Error('That project no longer exists.');
  return project;
}

export const projects = {
  async list() {
    return read().sort((a, b) => b.updated - a.updated);
  },
  async get(id) {
    return find(read(), id);
  },
  // Creates a project when id is empty, otherwise overwrites it
  async save({ id, name, template, design }) {
    const all = read(), now = Date.now();
    let project = all.find(p => p.id === id);
    if (!project) all.push(project = { id: now.toString(36) + Math.random().toString(36).slice(2, 7), created: now });
    Object.assign(project, { name: cleanName(name), template, design, updated: now });
    write(all);
    return project;
  },
  async rename(id, name) {
    const all = read();
    Object.assign(find(all, id), { name: cleanName(name), updated: Date.now() });
    write(all);
  },
  async duplicate(id) {
    const source = find(read(), id);
    return this.save({ ...source, id: null, name: `${source.name} copy` });
  },
  async remove(id) {
    write(read().filter(p => p.id !== id));
  }
};

export const profile = {
  get() {
    try {
      return JSON.parse(localStorage.getItem('formspace.profile')) ?? {};
    } catch {
      return {};
    }
  },
  save(data) {
    try {
      localStorage.setItem('formspace.profile', JSON.stringify(data));
    } catch {
      throw new Error('Could not save. Browser storage is full or blocked.');
    }
  }
};
