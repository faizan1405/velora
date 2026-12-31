import { create } from "zustand";

type UIState = {
  /** the last scene of the film is on screen, so the bottle can be dragged */
  buyActive: boolean;
  set: (p: Partial<Omit<UIState, "set">>) => void;
};

export const useUI = create<UIState>((set) => ({
  buyActive: false,
  set: (p) => set(p),
}));
