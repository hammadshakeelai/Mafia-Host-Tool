export const getLocalDeviceId = () => {
  let id = localStorage.getItem('deviceId');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('deviceId', id);
  }
  return id;
};

export const getLocalPlayerName = () => {
  return localStorage.getItem('playerName') || '';
};

export const setLocalPlayerName = (name: string) => {
  localStorage.setItem('playerName', name);
};

export const getLocalGameCode = () => {
  return localStorage.getItem('gameCode') || '';
};

export const setLocalGameCode = (code: string) => {
  if (code) {
    localStorage.setItem('gameCode', code);
  } else {
    localStorage.removeItem('gameCode');
  }
};
