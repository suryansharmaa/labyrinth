import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";
export const WS_URL = import.meta.env.VITE_WS_URL || `${API_BASE}/ws`;

const API = axios.create({
  baseURL: `${API_BASE}/api/rooms`,
  timeout: 10000,
});

const tokenKey = (roomCode) => `labyrinth-token:${roomCode}`;
const userKey = (roomCode) => `labyrinth-user:${roomCode}`;
const hostKey = (roomCode) => `labyrinth-host:${roomCode}`;

export const saveRoomSession = ({ roomCode, userName, playerToken, host }) => {
  try {
    if (userName) sessionStorage.setItem(userKey(roomCode), userName);
    if (playerToken) sessionStorage.setItem(tokenKey(roomCode), playerToken);
    sessionStorage.setItem(hostKey(roomCode), host ? "1" : "0");
  } catch {
    // ignore storage errors
  }
};

export const loadRoomSession = (roomCode) => {
  try {
    return {
      userName: sessionStorage.getItem(userKey(roomCode)),
      playerToken: sessionStorage.getItem(tokenKey(roomCode)),
      isHost: sessionStorage.getItem(hostKey(roomCode)) === "1",
    };
  } catch {
    return { userName: null, playerToken: null, isHost: false };
  }
};

export const clearRoomSession = (roomCode) => {
  try {
    sessionStorage.removeItem(userKey(roomCode));
    sessionStorage.removeItem(tokenKey(roomCode));
    sessionStorage.removeItem(hostKey(roomCode));
  } catch {
    // ignore storage errors
  }
};

/**
 * Returns a clean, user-friendly error message without exposing internal
 * infrastructure, stack traces, or server implementation details.
 */
export const getFriendlyErrorMessage = (err, fallback) => {
  if (!err?.response) {
    return "Couldn't reach the game service right now. Please try again in a moment.";
  }

  const status = err.response.status;
  const serverError = err.response.data?.error;

  if (status >= 400 && status < 500 && typeof serverError === "string" && serverError.trim()) {
    return serverError.trim();
  }

  if (status === 404) {
    return "Room not found. Double-check the code and try again.";
  }

  if (status === 403) {
    return "You don't have permission to perform that action.";
  }

  if (status === 409) {
    return "That action isn't available right now. Please refresh and try again.";
  }

  return fallback || "Something went wrong. Please try again.";
};

export const createRoom = async (hostUserName) => {
  const response = await API.post("", { hostUserName });
  return response.data;
};

export const joinRoom = async (roomCode, userName) => {
  const safeCode = encodeURIComponent(roomCode);
  const response = await API.post(`/${safeCode}/join`, { userName });
  return response.data;
};

export const getRoomState = async (roomCode) => {
  const safeCode = encodeURIComponent(roomCode);
  const response = await API.get(`/${safeCode}`);
  return response.data;
};

export const startGame = async (roomCode, playerToken) => {
  const safeCode = encodeURIComponent(roomCode);
  const response = await API.post(
    `/${safeCode}/start`,
    null,
    playerToken ? { headers: { "X-Player-Token": playerToken } } : undefined
  );
  return response.data;
};

export const submitAnswer = async (roomCode, userName, answer, playerToken) => {
  const safeCode = encodeURIComponent(roomCode);
  const response = await API.post(
    `/${safeCode}/submit`,
    { userName, answer },
    playerToken ? { headers: { "X-Player-Token": playerToken } } : undefined
  );
  return response.data;
};

export const leaveRoom = async (roomCode, playerToken) => {
  const safeCode = encodeURIComponent(roomCode);
  const response = await API.post(
    `/${safeCode}/leave`,
    null,
    playerToken ? { headers: { "X-Player-Token": playerToken } } : undefined
  );
  return response.data;
};
