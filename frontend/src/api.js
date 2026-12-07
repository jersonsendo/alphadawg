async function request(path, init) {
  const method = init?.method?.toUpperCase() ?? "GET";
  const headers = new Headers(init?.headers);
  if (init?.body) headers.set("Content-Type", "application/json");
  if (!["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)) {
    const csrf = await csrfToken();
    headers.set("X-CSRF-TOKEN", csrf);
  }
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (response.status === 401 && !path.startsWith("/api/auth/")) {
      window.dispatchEvent(new Event("clinic:unauthorized"));
    }
    if (response.status === 403 && error.message === "Change your temporary password before continuing.") {
      window.dispatchEvent(new Event("clinic:password-change-required"));
    }
    throw new Error(error.message ?? error.detail ?? `Request failed (${response.status})`);
  }
  if (response.status === 204) return void 0;
  return response.json();
}
async function csrfToken() {
  const response = await fetch("/api/auth/csrf", { credentials: "same-origin" });
  if (!response.ok) throw new Error(`Could not initialize secure request (${response.status}).`);
  const cookie = document.cookie.split("; ").find((entry) => entry.startsWith("XSRF-TOKEN="));
  if (!cookie) throw new Error("The security token cookie was not set.");
  return decodeURIComponent(cookie.slice("XSRF-TOKEN=".length));
}
async function downloadFile(path, filename) {
  const response = await fetch(path, { credentials: "same-origin" });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (response.status === 401) window.dispatchEvent(new Event("clinic:unauthorized"));
    if (response.status === 403 && error.message === "Change your temporary password before continuing.") {
      window.dispatchEvent(new Event("clinic:password-change-required"));
    }
    throw new Error(error.message ?? error.detail ?? `Request failed (${response.status})`);
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1e3);
}
const api = {
  currentUser: () => request("/api/auth/me"),
  register: (payload) => request("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) => request("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  staffLogin: (payload) => request("/api/auth/staff/login", { method: "POST", body: JSON.stringify(payload) }),
  customerLogin: (payload) => request("/api/auth/customer/login", { method: "POST", body: JSON.stringify(payload) }),
  customerRegister: (payload) => request("/api/auth/customer/register", { method: "POST", body: JSON.stringify(payload) }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  changePassword: (payload) => request("/api/account/password", { method: "PUT", body: JSON.stringify(payload) }),
  staff: () => request("/api/staff"),
  createStaff: (payload) => request("/api/staff", {
    method: "POST",
    body: JSON.stringify(payload)
  }),
  updateStaff: (id, payload) => request(`/api/staff/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  resetStaffPassword: (id) => request(`/api/staff/${id}/password-reset`, { method: "POST" }),
  audit: () => request("/api/audit"),
  downloadPaymentReport: (from, to) => downloadFile(
    `/api/reports/payments.csv?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    `clinic-payments-${from}-to-${to}.csv`
  ),
  dashboard: () => request("/api/dashboard"),
  notifications: () => request("/api/notifications"),
  pets: (includeArchived = false) => request(`/api/pets${includeArchived ? "?includeArchived=true" : ""}`),
  pet: (id) => request(`/api/pets/${id}`),
  addPet: (payload) => request("/api/pets", { method: "POST", body: JSON.stringify(payload) }),
  updatePet: (id, payload) => request(`/api/pets/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  archivePet: (id) => request(`/api/pets/${id}/archive`, { method: "PATCH" }),
  restorePet: (id) => request(`/api/pets/${id}/restore`, { method: "PATCH" }),
  owners: () => request("/api/owners"),
  addOwner: (payload) => request("/api/owners", { method: "POST", body: JSON.stringify(payload) }),
  updateOwner: (id, payload) => request(`/api/owners/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  appointments: () => request("/api/appointments"),
  appointmentStaff: () => request("/api/appointment-staff"),
  addAppointment: (payload) => request("/api/appointments", { method: "POST", body: JSON.stringify(payload) }),
  reschedule: (id, appointmentTime) => request(`/api/appointments/${id}/reschedule`, {
    method: "PUT",
    body: JSON.stringify({ appointmentTime })
  }),
  confirmAppointment: (id) => request(`/api/appointments/${id}/confirm`, { method: "PATCH" }),
  cancelAppointment: (id) => request(`/api/appointments/${id}/cancel`, { method: "PATCH" }),
  records: (petId) => request(`/api/pets/${petId}/records`),
  downloadMedicalRecordPdf: (petId, recordId) => downloadFile(`/api/pets/${petId}/records/${recordId}/pdf`, `medical-record-${recordId}.pdf`),
  downloadMedicalHistoryPdf: (petId) => downloadFile(`/api/pets/${petId}/records/pdf`, `medical-history-pet-${petId}.pdf`),
  addRecord: (petId, payload) => request(`/api/pets/${petId}/records`, {
    method: "POST",
    body: JSON.stringify(payload)
  }),
  updateRecord: (id, payload) => request(`/api/records/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  payments: () => request("/api/payments"),
  addPayment: (payload) => request("/api/payments", { method: "POST", body: JSON.stringify(payload) }),
  inventory: () => request("/api/inventory"),
  addInventoryProduct: (payload) => request("/api/inventory", { method: "POST", body: JSON.stringify(payload) }),
  updateInventoryProduct: (id, payload) => request(`/api/inventory/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  adjustStock: (id, adjustment, reason) => request(`/api/inventory/${id}/adjustment`, {
    method: "POST",
    body: JSON.stringify({ adjustment, reason })
  }),
  pay: (id, method) => request(`/api/payments/${id}/pay`, {
    method: "POST",
    body: JSON.stringify({ method })
  }),
  receipt: (id) => request(`/api/payments/${id}/receipt`),
  downloadPaymentPdf: (payment) => downloadFile(
    `/api/payments/${payment.id}/pdf`,
    `${payment.status === "PAID" ? "receipt" : "invoice"}-${payment.id}.pdf`
  ),
  portal: {
    overview: () => request("/api/portal/overview"),
    updateProfile: (payload) => request("/api/portal/profile", { method: "PUT", body: JSON.stringify(payload) }),
    pets: () => request("/api/portal/pets"),
    pet: (petId) => request(`/api/portal/pets/${petId}`),
    addPet: (payload) => request("/api/portal/pets", { method: "POST", body: JSON.stringify(payload) }),
    staff: () => request("/api/portal/staff"),
    appointments: () => request("/api/portal/appointments"),
    addAppointment: (payload) => request("/api/portal/appointments", { method: "POST", body: JSON.stringify(payload) }),
    reschedule: (id, appointmentTime) => request(`/api/portal/appointments/${id}/reschedule`, {
      method: "PUT",
      body: JSON.stringify({ appointmentTime })
    }),
    cancelAppointment: (id) => request(`/api/portal/appointments/${id}/cancel`, { method: "PATCH" }),
    records: (petId) => request(`/api/portal/pets/${petId}/records`),
    downloadMedicalRecordPdf: (petId, recordId) => downloadFile(`/api/portal/pets/${petId}/records/${recordId}/pdf`, `medical-record-${recordId}.pdf`),
    downloadMedicalHistoryPdf: (petId) => downloadFile(`/api/portal/pets/${petId}/records/pdf`, `medical-history-pet-${petId}.pdf`),
    payments: () => request("/api/portal/payments"),
    receipt: (id) => request(`/api/portal/payments/${id}/receipt`),
    downloadPaymentPdf: (payment) => downloadFile(
      `/api/portal/payments/${payment.id}/pdf`,
      `${payment.status === "PAID" ? "receipt" : "invoice"}-${payment.id}.pdf`
    )
  }
};
export {
  api
};
