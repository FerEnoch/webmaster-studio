import { appUrl } from "./urls";

// Unsplash originals. Responsive variants, retouching and credits: README.md.
export const VERIFIED = {
  concesionario: {
    videos: [4207, 4189, 4191],
    photos: [
      "1549317661-bd32c8ce0db2",
      "1573502699297-3b91e5cab3f6",
      "1575090536203-2a6193126514",
      "1653813893853-be3e6ecfe061",
      "1560958089-b8a1929cea89",
      "1600661653561-629509216228",
      "1728839130827-9172e5cee8c3",
      "1449965408869-eaa3f722e40d",
    ],
  },
};
export const img = (key: string, small = false) => appUrl(`/garage/${key}${small ? "-sm" : ""}.webp`);
