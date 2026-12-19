const SESSION_KEY = "auth-session";

let cachedSession: boolean | null = null;

function readSession(): boolean {
    return localStorage.getItem(SESSION_KEY) === "true";
}

function getSession(): boolean {
    if (cachedSession === null) {
        cachedSession = readSession();
    }

    return cachedSession;
}

function setSession(): void {
    localStorage.setItem(SESSION_KEY, "true");
    cachedSession = true;
}

function clearSession(): void {
    localStorage.removeItem(SESSION_KEY);
    cachedSession = false;
}

// Keep the cache in step with other tabs logging in or out.
if (typeof window !== "undefined") {
    window.addEventListener("storage", (event) => {
        if (event.key === SESSION_KEY || event.key === null) {
            cachedSession = readSession();
        }
    });
}

export const authClient = {
    isAuthenticated: getSession,
    setSession,
    clearSession,
};
