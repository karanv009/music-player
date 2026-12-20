import type { ImageSourcePropType } from "react-native";
import { z } from "zod";
import { TrackSchema, type Category } from "@/data/home";

const ArtworkSourceSchema = z.union([
  z.number(),
  z.object({ uri: z.string().min(1) }),
]);

export const RecentSearchItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  query: z.string().min(1),
  isArtist: z.boolean().default(false),
  artwork: ArtworkSourceSchema,
});

export const GenreMoodItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  featured: z.boolean().default(false),
  artwork: ArtworkSourceSchema,
});

export const SearchScreenDataSchema = z.object({
  recentSearches: z.array(RecentSearchItemSchema),
  genres: z.array(GenreMoodItemSchema).min(1),
  resultFilters: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
      })
    )
    .min(1),
  resultsCatalog: z.array(TrackSchema).min(1),
});

export type RecentSearchItem = z.infer<typeof RecentSearchItemSchema>;
export type GenreMoodItem = z.infer<typeof GenreMoodItemSchema>;
export type SearchFilter = Category;

const ART_NOCTURNE: ImageSourcePropType = require("@/assets/images/stitch/search_1.jpg");
const ART_MONOLITH: ImageSourcePropType = require("@/assets/images/stitch/search_2.jpg");
const ART_ANALOG: ImageSourcePropType = require("@/assets/images/stitch/search_3.jpg");
const ART_VELVET: ImageSourcePropType = require("@/assets/images/stitch/search_4.jpg");
const ART_SOLSTICE: ImageSourcePropType = require("@/assets/images/stitch/search_6.jpg");
const ART_TERRACOTTA: ImageSourcePropType = require("@/assets/images/stitch/search_10.jpg");

export const SEARCH_DATA = SearchScreenDataSchema.parse({
  recentSearches: [
    {
      id: "recent-pine-mist",
      title: "Pine & Mist",
      subtitle: "Song · Nils Frahm",
      query: "Pine & Mist",
      isArtist: false,
      artwork: ART_NOCTURNE,
    },
    {
      id: "recent-olafur",
      title: "Ólafur Arnalds",
      subtitle: "Artist",
      query: "Ólafur Arnalds",
      isArtist: true,
      artwork: ART_MONOLITH,
    },
    {
      id: "recent-late-night",
      title: "Late Night Analog",
      subtitle: "Playlist · Vesper Curated",
      query: "Late Night",
      isArtist: false,
      artwork: ART_ANALOG,
    },
    {
      id: "recent-golden",
      title: "Golden Concrete",
      subtitle: "Song · Rival Consoles",
      query: "Golden Concrete",
      isArtist: false,
      artwork: ART_VELVET,
    },
  ],
  genres: [
    {
      id: "late-night",
      title: "Late Night",
      subtitle: "Ambient & soul",
      featured: true,
      artwork: ART_NOCTURNE,
    },
    {
      id: "focus",
      title: "Focus",
      subtitle: "Deep work",
      featured: false,
      artwork: ART_SOLSTICE,
    },
    {
      id: "jazz",
      title: "Jazz",
      subtitle: "Vinyl sessions",
      featured: false,
      artwork: ART_ANALOG,
    },
    {
      id: "electronic",
      title: "Electronic",
      subtitle: "Analog synth",
      featured: false,
      artwork: ART_VELVET,
    },
    {
      id: "classical",
      title: "Classical",
      subtitle: "Modern piano",
      featured: false,
      artwork: ART_MONOLITH,
    },
    {
      id: "acoustic",
      title: "Acoustic",
      subtitle: "Warm strings",
      featured: false,
      artwork: ART_TERRACOTTA,
    },
  ],
  resultFilters: [
    { id: "all", label: "All" },
    { id: "songs", label: "Songs" },
    { id: "artists", label: "Artists" },
    { id: "albums", label: "Albums" },
  ],
  resultsCatalog: [
    {
      id: "pine-and-mist",
      title: "Pine & Mist",
      artist: "Nils Frahm",
      duration: "4:12",
      artwork: require("@/assets/images/stitch/searchresults_1.jpg"),
    },
    {
      id: "pine-and-mist-acoustic",
      title: "Pine & Mist (Acoustic)",
      artist: "Nils Frahm",
      duration: "3:48",
      artwork: require("@/assets/images/stitch/searchresults_2.jpg"),
    },
    {
      id: "still-water",
      title: "Still Water",
      artist: "Hania Rani",
      duration: "3:41",
      artwork: require("@/assets/images/stitch/searchresults_3.jpg"),
    },
    {
      id: "tidal-silence",
      title: "Tidal Silence",
      artist: "Ólafur Arnalds",
      duration: "3:52",
      artwork: require("@/assets/images/stitch/searchresults_4.jpg"),
    },
    {
      id: "warm-refraction",
      title: "Warm Refraction",
      artist: "Floating Points",
      duration: "5:04",
      artwork: require("@/assets/images/stitch/searchresults_5.jpg"),
    },
    {
      id: "dusk-ridge",
      title: "Dusk Ridge",
      artist: "Khruangbin",
      duration: "4:26",
      artwork: require("@/assets/images/stitch/searchresults_6.jpg"),
    },
  ],
});
