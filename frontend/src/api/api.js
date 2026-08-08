import axios from "axios";

const api = axios.create({ baseURL: "/api" });

export const createProject = (name) => api.post("/projects", { name }).then((r) => r.data);
export const listProjects = () => api.get("/projects").then((r) => r.data);
export const getProject = (id) => api.get(`/projects/${id}`).then((r) => r.data);

export const uploadDocuments = (projectId, files) => {
  const form = new FormData();
  files.forEach((f) => form.append("documents", f));
  return api
    .post(`/projects/${projectId}/documents`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((r) => r.data);
};

export const analyzeProject = (projectId) => api.post(`/projects/${projectId}/analyze`).then((r) => r.data);

export const getProjectItems = (projectId) => api.get(`/projects/${projectId}/items`).then((r) => r.data);

export const updateItem = (itemId, patch) => api.patch(`/projects/items/${itemId}`, patch).then((r) => r.data);

export const deleteItem = (itemId) => api.delete(`/projects/items/${itemId}`).then((r) => r.data);

export const saveProjectSummary = (projectId) => api.post(`/projects/${projectId}/save`).then((r) => r.data);

export const getProjectSummary = (projectId) => api.get(`/projects/${projectId}/summary`).then((r) => r.data);

export default api;
