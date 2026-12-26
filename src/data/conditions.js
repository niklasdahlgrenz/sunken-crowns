// What the people of the world know about the journey so far. Each is a function that makes a `when(campaign)`, for lines of
// data/townsfolk.js, for data/stories.js, and for whatever else depends on what Tala has done.

export const cleared = (chapterId) => (camp) => camp.completedChapters.includes(chapterId);
export const contractDone = (contractId) => (camp) => camp.isContractCleared(contractId);
export const eventIs = (eventId) => (camp) => camp.getActiveWorldEvent().id === eventId;
export const hasBeaten = (challengerId) => (camp) => camp.triad.beatenChallengers.includes(challengerId);
export const hasFound = (secretId) => (camp) => camp.world.discoveredSecrets.includes(secretId);
export const hasWon = (tournamentId) => (camp) => camp.world.tournamentsWon.includes(tournamentId);
export const hasVisited = (cityId) => (camp) => camp.world.visitedCities.includes(cityId);
export const isHour = (hour) => (camp) => camp.world.hour === hour;

/** Whether the player gave this answer in a side story, during the story and after it. */
export const chose = (storyId, option) => (camp) => Boolean(camp.world.stories?.[storyId]?.chosen.includes(option));

export const not = (condition) => (camp) => !condition(camp);
export const both = (first, second) => (camp) => first(camp) && second(camp);
