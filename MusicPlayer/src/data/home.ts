import type { ImageSourcePropType } from "react-native";
import { z } from "zod";

const ArtworkSourceSchema = z.union([
  z.number(),
  z.object({ uri: z.string().min(1) }),
]);

export const TrackSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  artist: z.string().min(1),
  duration: z.string().min(1),
  artwork: ArtworkSourceSchema,
  provider: z.enum(["youtube", "audius", "jamendo", "local"]).optional(),
  providerId: z.string().min(1).optional(),
});

export const AlbumPlaylistSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  artwork: ArtworkSourceSchema,
});

export const CategorySchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
});

export const HomeFeedSchema = z.object({
  greeting: z.string().min(1),
  profileAvatar: ArtworkSourceSchema,
  categories: z.array(CategorySchema).min(1),
  recentlyPlayed: z.array(TrackSchema).min(1),
  trendingSpotlight: TrackSchema,
  trendingAlbums: z.array(TrackSchema).min(1),
  recommendedSongs: z.array(TrackSchema).min(1),
  albumsAndPlaylists: z.array(AlbumPlaylistSchema).min(1),
});

export type Track = z.infer<typeof TrackSchema>;
export type AlbumPlaylist = z.infer<typeof AlbumPlaylistSchema>;
export type Category = z.infer<typeof CategorySchema>;
export type HomeFeed = z.infer<typeof HomeFeedSchema>;

const ARTWORK_NOCTURNE: ImageSourcePropType = require("@/assets/images/stitch/artwork_2.jpg");
const ARTWORK_VELVET: ImageSourcePropType = require("@/assets/images/stitch/artwork_3.jpg");
const ARTWORK_TERRACOTTA: ImageSourcePropType = require("@/assets/images/stitch/artwork_4.jpg");
const ARTWORK_AVATAR: ImageSourcePropType = require("@/assets/images/stitch/artwork_1.jpg");

const ARTWORK_SOLSTICE = {
  uri: "https://lh3.googleusercontent.com/aida/ALJJyrCJdeunwnzVrNxXwqqjqoxRf1yDRL7F9MvS2FCRAZftXbk54GJInlbS-_QaZPdUvE7sze-zFpYXspkMRFFgbNuRrjGbwdQ8K7el39bxp3oOFrluDjMn48RxvS9TLsLvxjS7_6Pz0omGsKZD8S4EAcThgJRCly08OFqPpgcqEnQx2y04HRjzylYbKxszXa6gyr3ObP81FqjCdOFWoZfaYkb3LBEu6itsckCYmoQjwjV9LSLXeiOtL1oI",
};

const ARTWORK_MONOLITH = {
  uri: "https://lh3.googleusercontent.com/aida/ALJJyrC-sLgp8Pgjz9F6HJY_1K9P-K0Yb9jYGzGo9yNbUeuVdiCWYXXJPb-VgMMFHcKAHm_c00mTSvIgV_5fAk-o5XKpchh8NY1hELa1GNBv-Tlz3rO4h1q7IcWOYcAw27w5eaQ4swCLg9r-QYp21HRrhJDq4rX-ZiYr66-8rbe1BHlRPB9fXVuSbD0glHMGmGAFWWKbG2zOFVfdW71YGc0yEhvY8DwhDvyYSvCK9wo7A58nu8DYgemUUdWZ",
};

const ARTWORK_ANALOG = {
  uri: "https://lh3.googleusercontent.com/aida/ALJJyrBivckvJpYvQkzh1plSfp8_7GrEd5jksLiOtM1oR00QgrzEjb2N3izGpfUoXGfO60p-S57MgyXp5dzaJrkorRkgTvXM9TV_rqY8g1VTbE53s26IhMnVdpeLDoAvc6UbOZC7sUH0D5GhB9XjHBlhoYlOQniFlj22LFJMokvyAZYQFwM3x8hqEnMB0h_IEKLiTbkVCqOzdKqPZjp7fl58gd_mq_HSkzPIbgOYuhInpyWpB9dGZcY",
};

export const HOME_FEED: HomeFeed = HomeFeedSchema.parse({
  greeting: "Good evening",
  profileAvatar: ARTWORK_AVATAR,
  categories: [
    { id: "all", label: "All" },
    { id: "late-night", label: "Late Night" },
    { id: "focus", label: "Focus" },
    { id: "jazz", label: "Jazz" },
    { id: "electronic", label: "Electronic" },
    { id: "acoustic", label: "Acoustic" },
  ],
  recentlyPlayed: [
    {
      id: "pine-and-mist",
      title: "Pine & Mist",
      artist: "Nils Frahm",
      duration: "4:12",
      artwork: ARTWORK_NOCTURNE,
    },
    {
      id: "golden-concrete",
      title: "Golden Concrete",
      artist: "Rival Consoles",
      duration: "4:35",
      artwork: ARTWORK_VELVET,
    },
    {
      id: "smoked-amber",
      title: "Smoked Amber",
      artist: "Kiasmos",
      duration: "5:18",
      artwork: ARTWORK_SOLSTICE,
    },
    {
      id: "dusk-ridge",
      title: "Dusk Ridge",
      artist: "Khruangbin",
      duration: "3:49",
      artwork: ARTWORK_TERRACOTTA,
    },
  ],
  trendingSpotlight: {
    id: "monolith",
    title: "Monolith",
    artist: "Bicep",
    duration: "4:42",
    artwork: ARTWORK_MONOLITH,
  },
  trendingAlbums: [
    {
      id: "sunlit-form",
      title: "Sunlit Form",
      artist: "Caribou",
      duration: "3:58",
      artwork: ARTWORK_VELVET,
    },
    {
      id: "amber-drift",
      title: "Amber Drift",
      artist: "Four Tet",
      duration: "4:27",
      artwork: ARTWORK_TERRACOTTA,
    },
    {
      id: "smoked-amber-trending",
      title: "Smoked Amber",
      artist: "Kiasmos",
      duration: "5:18",
      artwork: ARTWORK_SOLSTICE,
    },
  ],
  recommendedSongs: [
    {
      id: "brass-and-tape",
      title: "Brass & Tape",
      artist: "GoGo Penguin",
      duration: "4:18",
      artwork: ARTWORK_ANALOG,
    },
    {
      id: "tidal-silence",
      title: "Tidal Silence",
      artist: "Ólafur Arnalds",
      duration: "3:52",
      artwork: ARTWORK_MONOLITH,
    },
    {
      id: "warm-refraction",
      title: "Warm Refraction",
      artist: "Floating Points",
      duration: "5:04",
      artwork: ARTWORK_SOLSTICE,
    },
    {
      id: "still-water",
      title: "Still Water",
      artist: "Hania Rani",
      duration: "3:41",
      artwork: ARTWORK_NOCTURNE,
    },
  ],
  albumsAndPlaylists: [
    {
      id: "late-night-analog",
      title: "Late Night Analog",
      subtitle: "Vesper Curated",
      artwork: ARTWORK_ANALOG,
    },
    {
      id: "nocturne-studies",
      title: "Nocturne Studies",
      subtitle: "Album · Max Richter",
      artwork: ARTWORK_NOCTURNE,
    },
    {
      id: "deep-focus",
      title: "Deep Focus",
      subtitle: "42 tracks · 2h 48m",
      artwork: ARTWORK_SOLSTICE,
    },
  ],
});
