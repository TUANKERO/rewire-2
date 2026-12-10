// Data input bersama antara UIScene (joystick sentuh) dan WorldScene (gerak pemain).
export const controls = {
  x: 0, // -1..1 dari joystick
  y: 0,
  blocked: false, // true saat dialog / menu terbuka -> pemain tidak bisa bergerak
};
