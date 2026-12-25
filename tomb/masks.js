// Mask database. Edit freely: everything after "=" is plain JSON.
//
// bonusPerLevel  percentage points added to every bonus for each level above 1
// masks          listed in in-game order: to reorder, move a mask's line
//
// Each mask:
//   id             never change it once you have saved progress, it links to your save
//   unlock         type: starter | coins (cost, level) | purchase (cost, currency) | ads (count)
//                        | wheel | subscription | event (event) | unknown
//   abilities      level 1 percentages, or true for noSnakes / noMonkeys
//                  keys: coins, magnets, coinAddicts, freezes, bonusLevels, scoreBoosters
//   bonusPerLevel  optional, overrides the value above for this mask only
//   note           optional free text, shown when hovering over the unlock method
//
// Source: https://tomb-of-the-mask.fandom.com/wiki/Masks (CC BY-SA), Dec 2026. EUR prices as of Jan 2026.
window.MASK_DATA = {
"bonusPerLevel": 0.1,
"masks": [
  {"id": "travelboy", "name": "Travelboy", "unlock": {"type": "starter"}, "abilities": {"coins": 0}},
  {"id": "santa", "name": "Santa", "unlock": {"type": "event", "event": "Christmas 2026"}, "abilities": {"coins": 50}},
  {"id": "cyclop", "name": "Cyclop", "unlock": {"type": "coins", "cost": 200, "level": 2}, "abilities": {"coins": 20}},
  {"id": "spaceman", "name": "Spaceman", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"magnets": 30, "coinAddicts": 20}},
  {"id": "agent", "name": "Agent", "unlock": {"type": "subscription"}, "abilities": {"coins": 40, "magnets": 20, "freezes": 20}},
  {"id": "monkey", "name": "Monkey", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"coins": 30, "bonusLevels": 10, "noMonkeys": true}},
  {"id": "chef", "name": "Chef", "unlock": {"type": "ads", "count": 5}, "abilities": {"coins": 10, "scoreBoosters": 20}},
  {"id": "bull", "name": "Bull", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"bonusLevels": 20, "scoreBoosters": 30}},
  {"id": "crow", "name": "Crow", "unlock": {"type": "coins", "cost": 500, "level": 4}, "abilities": {"bonusLevels": 20}},
  {"id": "plague", "name": "Plague", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"freezes": 25, "bonusLevels": 35}},
  {"id": "koala", "name": "Koala", "unlock": {"type": "subscription"}, "abilities": {"coins": 10, "bonusLevels": 35}},
  {"id": "bear", "name": "Bear", "unlock": {"type": "ads", "count": 10}, "abilities": {"freezes": 20, "noSnakes": true}},
  {"id": "samurai", "name": "Samurai", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"magnets": 30, "coinAddicts": 30}},
  {"id": "dog", "name": "Dog", "unlock": {"type": "coins", "cost": 1000, "level": 6}, "abilities": {"coins": 20, "noSnakes": true}},
  {"id": "demon", "name": "Demon", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"coinAddicts": 30, "scoreBoosters": 20}},
  {"id": "pumpkin", "name": "Pumpkin", "unlock": {"type": "ads", "count": 10}, "abilities": {"freezes": 15, "bonusLevels": 20}},
  {"id": "spectrum", "name": "Spectrum", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"magnets": 20, "scoreBoosters": 30}},
  {"id": "robot", "name": "Robot", "unlock": {"type": "wheel"}, "abilities": {"coins": 30, "coinAddicts": 20}},
  {"id": "alien", "name": "Alien", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"magnets": 30, "noSnakes": true}},
  {"id": "kitty", "name": "Kitty", "unlock": {"type": "coins", "cost": 1000, "level": 8}, "abilities": {"coins": 20, "magnets": 10}},
  {"id": "assassin", "name": "Assassin", "unlock": {"type": "wheel"}, "abilities": {"freezes": 15, "noMonkeys": true}},
  {"id": "cowboy", "name": "Cowboy", "unlock": {"type": "ads", "count": 10}, "abilities": {"magnets": 20, "scoreBoosters": 20}},
  {"id": "zombie", "name": "Zombie", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"coins": 10, "freezes": 35, "noSnakes": true}},
  {"id": "piggy", "name": "Piggy", "unlock": {"type": "subscription"}, "abilities": {"coins": 50, "coinAddicts": 10}},
  {"id": "anonym", "name": "Anonym", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"coins": 35, "scoreBoosters": 35}},
  {"id": "hippo", "name": "Hippo", "unlock": {"type": "wheel"}, "abilities": {"coins": 25, "scoreBoosters": 20}},
  {"id": "pirate", "name": "Pirate", "unlock": {"type": "coins", "cost": 1000, "level": 10}, "abilities": {"coins": 20, "noMonkeys": true}},
  {"id": "spider", "name": "Spider", "unlock": {"type": "purchase", "cost": 6.99, "currency": "EUR"}, "abilities": {"coinAddicts": 35, "bonusLevels": 35}},
  {"id": "viking", "name": "Viking", "unlock": {"type": "ads", "count": 10}, "abilities": {"coins": 10, "bonusLevels": 30}},
  {"id": "eagle", "name": "Eagle", "unlock": {"type": "purchase", "cost": 6.99, "currency": "EUR"}, "abilities": {"magnets": 35, "freezes": 35}},
  {"id": "mouse", "name": "Mouse", "unlock": {"type": "wheel"}, "abilities": {"freezes": 30, "bonusLevels": 10}},
  {"id": "rabbit", "name": "Rabbit", "unlock": {"type": "coins", "cost": 2000, "level": 12}, "abilities": {"coins": 30, "freezes": 10}},
  {"id": "creepy", "name": "Creepy", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"coins": 20, "freezes": 30}},
  {"id": "froggy", "name": "Froggy", "unlock": {"type": "subscription"}, "abilities": {"magnets": 10, "scoreBoosters": 40}},
  {"id": "diver", "name": "Diver", "unlock": {"type": "ads", "count": 10}, "abilities": {"coinAddicts": 15, "bonusLevels": 25}},
  {"id": "robin", "name": "Robin", "unlock": {"type": "purchase", "cost": 6.99, "currency": "EUR"}, "abilities": {"coinAddicts": 35, "freezes": 35}},
  {"id": "knight", "name": "Knight", "unlock": {"type": "wheel"}, "abilities": {"coins": 20, "scoreBoosters": 20}},
  {"id": "sponge", "name": "Sponge", "unlock": {"type": "purchase", "cost": 6.99, "currency": "EUR"}, "abilities": {"coinAddicts": 40, "noMonkeys": true}},
  {"id": "shapito", "name": "Shapito", "unlock": {"type": "coins", "cost": 3000, "level": 14}, "abilities": {"magnets": 10, "freezes": 10, "bonusLevels": 10}},
  {"id": "king", "name": "King", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"coins": 20, "coinAddicts": 30}},
  {"id": "frankie", "name": "Frankie", "unlock": {"type": "ads", "count": 15}, "abilities": {"magnets": 30, "scoreBoosters": 10, "noSnakes": true}},
  {"id": "slime", "name": "Slime", "unlock": {"type": "wheel"}, "abilities": {"magnets": 15, "noSnakes": true}},
  {"id": "black", "name": "Black", "unlock": {"type": "purchase", "cost": 6.99, "currency": "EUR"}, "abilities": {"bonusLevels": 35, "scoreBoosters": 35}},
  {"id": "skull", "name": "Skull", "unlock": {"type": "coins", "cost": 4000, "level": 17}, "abilities": {"coins": 35, "coinAddicts": 15, "freezes": 15}},
  {"id": "jester", "name": "Jester", "unlock": {"type": "ads", "count": 10}, "abilities": {"bonusLevels": 15, "scoreBoosters": 15, "noMonkeys": true}},
  {"id": "screamy", "name": "Screamy", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"coins": 10, "freezes": 30}},
  {"id": "voodoo", "name": "Voodoo", "unlock": {"type": "coins", "cost": 5000, "level": 20}, "abilities": {"coins": 40, "coinAddicts": 20, "freezes": 20}},
  {"id": "gas", "name": "Gas", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"freezes": 25, "bonusLevels": 20}},
  {"id": "wizard", "name": "Wizard", "unlock": {"type": "wheel"}, "abilities": {"coinAddicts": 15, "freezes": 15, "scoreBoosters": 15}},
  {"id": "vampire", "name": "Vampire", "unlock": {"type": "ads", "count": 20}, "abilities": {"magnets": 30, "noMonkeys": true}},
  {"id": "nerd", "name": "Nerd", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"bonusLevels": 30, "scoreBoosters": 30}},
  {"id": "nikandr", "name": "Nikandr", "unlock": {"type": "ads", "count": 1}, "abilities": {"coins": 0}},
  {"id": "mad-mask", "name": "Mad Mask", "unlock": {"type": "purchase", "cost": 4.99, "currency": "EUR"}, "abilities": {"coinAddicts": 35, "scoreBoosters": 35}},
  {"id": "cup", "name": "Cup", "unlock": {"type": "purchase", "cost": 5.49, "currency": "EUR"}, "abilities": {"magnets": 20, "coinAddicts": 40}},
  {"id": "smile", "name": "Smile", "unlock": {"type": "purchase", "cost": 5.49, "currency": "EUR"}, "abilities": {"bonusLevels": 35, "scoreBoosters": 30}},
  {"id": "eye", "name": "Eye", "unlock": {"type": "purchase", "cost": 5.49, "currency": "EUR"}, "abilities": {"coins": 40, "freezes": 25}},
  {"id": "sleepy", "name": "Sleepy", "unlock": {"type": "ads", "count": 10}, "abilities": {"coinAddicts": 15, "freezes": 15, "noSnakes": true}},
  {"id": "fire", "name": "Fire", "unlock": {"type": "purchase", "cost": 5.49, "currency": "EUR"}, "abilities": {"bonusLevels": 35, "noMonkeys": true}},
  {"id": "a4", "name": "A4", "unlock": {"type": "purchase", "cost": 5.49, "currency": "EUR"}, "abilities": {"coinAddicts": 30, "freezes": 40}},
  {"id": "leopard", "name": "Leopard", "unlock": {"type": "purchase", "cost": 5.49, "currency": "EUR"}, "abilities": {"coins": 30, "scoreBoosters": 40}},
  {"id": "piranha", "name": "Piranha", "unlock": {"type": "purchase", "cost": 5.49, "currency": "EUR"}, "abilities": {"magnets": 25, "freezes": 50}},
  {"id": "octopus", "name": "Octopus", "unlock": {"type": "purchase", "cost": 5.49, "currency": "EUR"}, "abilities": {"coinAddicts": 25, "bonusLevels": 50}},
  {"id": "spooky", "name": "Spooky", "unlock": {"type": "purchase", "cost": 6.99, "currency": "EUR"}, "abilities": {"coins": 25, "freezes": 25, "noMonkeys": true}}
]
};
