/**
 * One full-screen view at a time can own the keyboard (the 3D core). The game and the desktop listen on window in the
 * capture phase, ahead of anything a view can stop, so they ask here first and stay out of the way.
 */
let owned = 0;

export function ownKeys(): () => void {
  owned += 1;
  let mine = true;
  return () => {
    if (mine) owned -= 1;
    mine = false;
  };
}

export const keysOwned = () => owned > 0;
