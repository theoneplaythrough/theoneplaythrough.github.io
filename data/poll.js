// Current "vote for the next game" poll.
// To start a new poll: give it a NEW id (votes are stored per id) and change the options.
// Keep at most 10 options; their order decides the vote keys o0, o1, o2, ...
window.POLL = {
  id: "2026-12-next-game",
  question: "What should I play next?",
  options: [
    // thumb: optional image URL (here: the game's Steam header art)
    { name: "Cyberpunk 2077", thumb: "https://cdn.cloudflare.steamstatic.com/steam/apps/1091500/header.jpg" },
    { name: "Far Cry Primal", thumb: "https://cdn.cloudflare.steamstatic.com/steam/apps/371660/header.jpg" },
    { name: "Tom Clancy's Ghost Recon Wildlands", thumb: "https://cdn.cloudflare.steamstatic.com/steam/apps/460930/header.jpg" },
  ],
};
