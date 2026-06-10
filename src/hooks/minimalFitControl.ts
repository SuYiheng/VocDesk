let paused = false;

export const minimalFitControl = {
  pause: () => {
    if (paused) return;
    paused = true;
    void window.electronAPI?.beginMinimalDrag?.();
  },
  resume: () => {
    if (!paused) return;
    paused = false;
    void window.electronAPI?.endMinimalDrag?.();
  },
  forceResume: () => {
    paused = false;
    void window.electronAPI?.endMinimalDrag?.();
  },
  isPaused: () => paused,
};
