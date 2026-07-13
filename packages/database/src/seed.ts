import { createDatabase } from "./index.js";
import {
  users,
  media,
  series,
  seasons,
  episodes,
  watchEvents,
  userMediaState,
  watchlistEntries,
  ratings
} from "./schema.js";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run the seed script.");
}

console.log("Connecting to database for seeding...");
const db = createDatabase({ databaseUrl });

async function seed() {
  try {
    // 1. Clear existing data
    console.log("Cleaning up existing tables...");
    await db.pool.query("truncate table ratings cascade");
    await db.pool.query("truncate table watchlist_entries cascade");
    await db.pool.query("truncate table user_media_state cascade");
    await db.pool.query("truncate table watch_events cascade");
    await db.pool.query("truncate table episodes cascade");
    await db.pool.query("truncate table seasons cascade");
    await db.pool.query("truncate table series cascade");
    await db.pool.query("truncate table media cascade");
    await db.pool.query("truncate table sessions cascade");
    await db.pool.query("truncate table auth_identities cascade");
    await db.pool.query("truncate table users cascade");

    console.log("Seeding users...");
    // Pre-calculated bcrypt hashes for password: 'password123'
    const passwordHash = "$2a$12$N9qo8uLOqpGC129Q5uqR2.e85eO./t2JgTeq.R8k6R3.q/kK8w7tG";

    const adminUser = {
      id: "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
      email: "admin@watchtime.dev",
      username: "admin",
      displayName: "Administrator",
      passwordHash,
      role: "admin",
      status: "active"
    };

    const regularUser = {
      id: "f1e2d3c4-b5a6-7988-9766-5e4d3c2b1a0f",
      email: "user@watchtime.dev",
      username: "viewer",
      displayName: "Movie Buff",
      passwordHash,
      role: "user",
      status: "active"
    };

    await db.orm.insert(users).values([adminUser, regularUser]);

    console.log("Seeding media (Movies)...");
    const inceptionId = "00000000-0000-0000-0000-000000000001";
    const interstellarId = "00000000-0000-0000-0000-000000000002";
    const matrixId = "00000000-0000-0000-0000-000000000003";

    await db.orm.insert(media).values([
      {
        id: inceptionId,
        mediaType: "movie",
        title: "Inception",
        originalTitle: "Inception",
        overview: "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.",
        releaseYear: 2010,
        originalLanguage: "en",
        runtimeMinutes: 148,
        metadataStatus: "completed"
      },
      {
        id: interstellarId,
        mediaType: "movie",
        title: "Interstellar",
        originalTitle: "Interstellar",
        overview: "The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.",
        releaseYear: 2014,
        originalLanguage: "en",
        runtimeMinutes: 169,
        metadataStatus: "completed"
      },
      {
        id: matrixId,
        mediaType: "movie",
        title: "The Matrix",
        originalTitle: "The Matrix",
        overview: "When a beautiful stranger leads computer hacker Neo to a forbidding underworld, he discovers the shocking truth--the life he knows is the elaborate deception of an evil cyber-intelligence.",
        releaseYear: 1999,
        originalLanguage: "en",
        runtimeMinutes: 136,
        metadataStatus: "completed"
      }
    ]);

    console.log("Seeding media (Series)...");
    const breakingBadId = "10000000-0000-0000-0000-000000000001";
    const strangerThingsId = "10000000-0000-0000-0000-000000000002";

    await db.orm.insert(media).values([
      {
        id: breakingBadId,
        mediaType: "series",
        title: "Breaking Bad",
        originalTitle: "Breaking Bad",
        overview: "Walter White, a New Mexico chemistry teacher, is diagnosed with Stage III cancer and given a prognosis of two years left to live. To secure his family's financial future, he decides to enter the world of drug abuse and drug trafficking.",
        releaseYear: 2008,
        originalLanguage: "en",
        runtimeMinutes: 49,
        metadataStatus: "completed"
      },
      {
        id: strangerThingsId,
        mediaType: "series",
        title: "Stranger Things",
        originalTitle: "Stranger Things",
        overview: "When a young boy vanishes, a town uncovers a mystery involving secret experiments, terrifying supernatural forces and one strange little girl.",
        releaseYear: 2016,
        originalLanguage: "en",
        runtimeMinutes: 51,
        metadataStatus: "completed"
      }
    ]);

    await db.orm.insert(series).values([
      {
        mediaId: breakingBadId,
        status: "Ended",
        firstAirDate: "2008-01-20",
        lastAirDate: "2013-09-29"
      },
      {
        mediaId: strangerThingsId,
        status: "Returning Series",
        firstAirDate: "2016-07-15",
        lastAirDate: "2022-07-01"
      }
    ]);

    console.log("Seeding seasons...");
    const bbSeason1Id = "20000000-0000-0000-0000-000000000001";
    const stSeason1Id = "20000000-0000-0000-0000-000000000002";

    await db.orm.insert(seasons).values([
      {
        id: bbSeason1Id,
        seriesId: breakingBadId,
        seasonNumber: 1,
        title: "Season 1",
        overview: "Walter White struggles with his cancer diagnosis and begins cooking methamphetamine with former student Jesse Pinkman.",
        airDate: "2008-01-20"
      },
      {
        id: stSeason1Id,
        seriesId: strangerThingsId,
        seasonNumber: 1,
        title: "Season 1",
        overview: "The disappearance of Will Byers triggers a search that leads to secret government labs and the Upside Down.",
        airDate: "2016-07-15"
      }
    ]);

    console.log("Seeding episodes...");
    const bbEp1Id = "30000000-0000-0000-0000-000000000001";
    const bbEp2Id = "30000000-0000-0000-0000-000000000002";
    const stEp1Id = "30000000-0000-0000-0000-000000000003";

    await db.orm.insert(episodes).values([
      {
        id: bbEp1Id,
        seasonId: bbSeason1Id,
        episodeNumber: 1,
        title: "Pilot",
        overview: "Diagnosed with terminal lung cancer, chemistry teacher Walter White teams up with former student Jesse Pinkman to cook and sell crystal meth.",
        airDate: "2008-01-20",
        runtimeMinutes: 58
      },
      {
        id: bbEp2Id,
        seasonId: bbSeason1Id,
        episodeNumber: 2,
        title: "Cat's in the Bag...",
        overview: "Walt and Jesse clean up after the drug deal gone wrong. Walt tries to handle Krazy-8.",
        airDate: "2008-01-27",
        runtimeMinutes: 48
      },
      {
        id: stEp1Id,
        seasonId: stSeason1Id,
        episodeNumber: 1,
        title: "Chapter One: The Vanishing of Will Byers",
        overview: "On his way home from a friend's house, young Will sees something terrifying. Nearby, a sinister secret lurks in the depths of a government lab.",
        airDate: "2016-07-15",
        runtimeMinutes: 47
      }
    ]);

    console.log("Seeding user media states, ratings, and watch lists...");
    await db.orm.insert(userMediaState).values([
      {
        userId: regularUser.id,
        mediaId: inceptionId,
        status: "completed",
        lastWatchedAt: new Date("2026-01-01T20:00:00Z")
      },
      {
        userId: regularUser.id,
        mediaId: breakingBadId,
        status: "watching",
        lastWatchedAt: new Date("2026-07-10T22:30:00Z")
      },
      {
        userId: regularUser.id,
        mediaId: interstellarId,
        status: "plan_to_watch"
      }
    ]);

    await db.orm.insert(watchlistEntries).values([
      {
        userId: regularUser.id,
        mediaId: interstellarId
      }
    ]);

    await db.orm.insert(ratings).values([
      {
        userId: regularUser.id,
        mediaId: inceptionId,
        rating: 9
      },
      {
        userId: regularUser.id,
        mediaId: breakingBadId,
        rating: 10
      }
    ]);

    console.log("Seeding watch events...");
    await db.orm.insert(watchEvents).values([
      {
        id: "40000000-0000-0000-0000-000000000001",
        userId: regularUser.id,
        entityType: "movie",
        entityId: inceptionId,
        watchedAt: new Date("2026-01-01T20:00:00Z"),
        source: "manual"
      },
      {
        id: "40000000-0000-0000-0000-000000000002",
        userId: regularUser.id,
        entityType: "episode",
        entityId: bbEp1Id,
        watchedAt: new Date("2026-07-09T21:00:00Z"),
        source: "manual"
      },
      {
        id: "40000000-0000-0000-0000-000000000003",
        userId: regularUser.id,
        entityType: "episode",
        entityId: bbEp2Id,
        watchedAt: new Date("2026-07-10T22:30:00Z"),
        source: "manual"
      }
    ]);

    console.log("Database seeded successfully!");
  } catch (error) {
    console.error("Error during seeding:", error);
    throw error;
  } finally {
    await db.close();
  }
}

seed();
