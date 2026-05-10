import { create } from "zustand";
import { persist } from "zustand/middleware";

type ItineraryView = "timeline" | "list";

type TripUiState = {
  itineraryView: ItineraryView;
  tripFilter: string;
  tripSearch: string;
  setItineraryView: (view: ItineraryView) => void;
  setTripFilter: (filter: string) => void;
  setTripSearch: (search: string) => void;
};

export const useTripUiStore = create<TripUiState>()(
  persist(
    (set) => ({
      itineraryView: "timeline",
      tripFilter: "all",
      tripSearch: "",
      setItineraryView: (itineraryView) => set({ itineraryView }),
      setTripFilter: (tripFilter) => set({ tripFilter }),
      setTripSearch: (tripSearch) => set({ tripSearch })
    }),
    {
      name: "traveloop-ui"
    }
  )
);
