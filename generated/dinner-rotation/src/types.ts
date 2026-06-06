// Domain model for the dinner-rotation app.
//
// Product DNA: a friend group of six keeps losing track of who chose dinner.
// We record who picked last and surface whose turn it is next.

export type Friend = {
  id: string;
  name: string;
  emoji: string;
};

export type DinnerPick = {
  id: string;
  // The friend who chose dinner for this outing.
  pickerId: string;
  // Where the group ate (restaurant, cuisine, "home cooked", ...).
  place: string;
  // Optional context ("birthday", "too spicy", ...).
  note?: string;
  // ISO timestamp of when the pick happened. History is ordered oldest -> newest.
  date: string;
};

export type RotationState = {
  roster: Friend[];
  history: DinnerPick[];
};
