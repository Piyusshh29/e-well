export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export function isTeacher(user = getStoredUser()) {
  return user?.role === "teacher";
}

export function homePath(user = getStoredUser()) {
  return isTeacher(user) ? "/teacher" : "/dashboard";
}
