/* Avatar Universe catalogs. Ids stored on saved people, houses, planets, and games. */
(function (root) {
  function byId(list, id) {
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  var api = {
    byId: byId,
    skins: [
      { id: "peach", label: "Peach", color: "#fdc9a3" },
      { id: "ivory", label: "Ivory", color: "#fde3cf" },
      { id: "sand", label: "Sand", color: "#e7b48a" },
      { id: "honey", label: "Honey", color: "#dfa06c" },
      { id: "amber", label: "Amber", color: "#d08a55" },
      { id: "bronze", label: "Bronze", color: "#a86b3c" },
      { id: "cocoa", label: "Cocoa", color: "#6f4128" },
      { id: "umber", label: "Umber", color: "#4a2c1c" },
      { id: "rose", label: "Rose", color: "#f3b7c8" },
      { id: "lavender", label: "Lilac", color: "#d8c4f8" },
      { id: "sky", label: "Sky", color: "#b6dcf8" },
      { id: "mint", label: "Mint", color: "#b7e0c2" }
    ],
    hairs: [
      { id: "bald", label: "Bald" },
      { id: "short", label: "Short" },
      { id: "pixie", label: "Pixie" },
      { id: "bob", label: "Bob" },
      { id: "layered", label: "Layered" },
      { id: "long", label: "Long" },
      { id: "waves", label: "Waves" },
      { id: "curly", label: "Curly" },
      { id: "puffs", label: "Puffs" },
      { id: "bun", label: "Bun" },
      { id: "ponytail", label: "Ponytail" },
      { id: "braids", label: "Braids" },
      { id: "bangs", label: "Bangs Bob" }
    ],
    bangs: [
      { id: "none", label: "No Bangs" },
      { id: "straight", label: "Straight" },
      { id: "side", label: "Side Sweep" },
      { id: "curtain", label: "Curtain" },
      { id: "wispy", label: "Wispy" }
    ],
    hairColors: [
      { id: "ink", label: "Ink", color: "#2b2118" },
      { id: "brown", label: "Brown", color: "#7a4324" },
      { id: "chestnut", label: "Chestnut", color: "#a45a33" },
      { id: "gold", label: "Gold", color: "#e6b325" },
      { id: "red", label: "Red", color: "#e23b4a" },
      { id: "violet", label: "Violet", color: "#7b4bff" },
      { id: "aqua", label: "Aqua", color: "#14a3c4" },
      { id: "pink", label: "Pink", color: "#f48fb8" },
      { id: "mint", label: "Mint", color: "#4ed6a6" },
      { id: "snow", label: "Snow", color: "#f4f1ea" }
    ],
    eyes: [
      { id: "happy", label: "Happy" },
      { id: "wink", label: "Wink" },
      { id: "wow", label: "Wow" },
      { id: "sleepy", label: "Sleepy" },
      { id: "starry", label: "Starry" },
      { id: "cool", label: "Cool" }
    ],
    outfits: [
      { id: "dress", label: "Dress" },
      { id: "jumpsuit", label: "Jumpsuit" },
      { id: "hoodie", label: "Hoodie" },
      { id: "cape", label: "Cape" },
      { id: "spacesuit", label: "Suit" },
      { id: "overalls", label: "Overalls" }
    ],
    tops: [
      { id: "none", label: "Outfit Base" },
      { id: "tee", label: "T-Shirt" },
      { id: "sweater", label: "Sweater" },
      { id: "blouse", label: "Blouse" },
      { id: "crop", label: "Sport Top" },
      { id: "tank", label: "Tank Top" },
      { id: "sparkleTee", label: "Star Tee" }
    ],
    bottoms: [
      { id: "none", label: "Outfit Base" },
      { id: "jeans", label: "Jeans" },
      { id: "skirt", label: "Skirt" },
      { id: "tutu", label: "Tutu" },
      { id: "shorts", label: "Shorts" },
      { id: "joggers", label: "Joggers" }
    ],
    jackets: [
      { id: "none", label: "No Jacket" },
      { id: "denim", label: "Denim Jacket" },
      { id: "cardigan", label: "Cardigan" },
      { id: "bomber", label: "Bomber" },
      { id: "vest", label: "Puffer Vest" },
      { id: "capelet", label: "Capelet" }
    ],
    shoes: [
      { id: "sneakers", label: "Sneakers" },
      { id: "boots", label: "Boots" },
      { id: "flats", label: "Flats" },
      { id: "sandals", label: "Sandals" },
      { id: "stars", label: "Star Kicks" }
    ],
    clothColors: [
      { id: "blue", label: "Blue", color: "#3d7eff" },
      { id: "pink", label: "Pink", color: "#ff5d8f" },
      { id: "green", label: "Green", color: "#3cba6a" },
      { id: "gold", label: "Gold", color: "#ffb703" },
      { id: "purple", label: "Purple", color: "#9b5de5" },
      { id: "aqua", label: "Aqua", color: "#00bbf9" },
      { id: "orange", label: "Orange", color: "#ff6b35" },
      { id: "coral", label: "Coral", color: "#ff7f7f" },
      { id: "navy", label: "Navy", color: "#273b7a" },
      { id: "white", label: "White", color: "#fffdf8" }
    ],
    hats: [
      { id: "none", label: "None" },
      { id: "crown", label: "Crown" },
      { id: "bow", label: "Bow" },
      { id: "cap", label: "Cap" },
      { id: "flower", label: "Flower" },
      { id: "phones", label: "Phones" },
      { id: "antenna", label: "Antenna" }
    ],
    pets: [
      { id: "none", label: "None" },
      { id: "cat", label: "Cat" },
      { id: "dog", label: "Dog" },
      { id: "bunny", label: "Bunny" },
      { id: "dragon", label: "Dragon" },
      { id: "owl", label: "Owl" },
      { id: "star", label: "Star" }
    ],
    houseStyles: [
      { id: "cottage", label: "Cottage" },
      { id: "tree", label: "Treehouse" },
      { id: "castle", label: "Castle" },
      { id: "ship", label: "Ship" },
      { id: "candy", label: "Candy" },
      { id: "cloud", label: "Cloud" }
    ],
    walls: [
      { id: "cream", label: "Cream", color: "#fff6e8" },
      { id: "blush", label: "Blush", color: "#ffe0f0" },
      { id: "sky", label: "Sky", color: "#d9f1ff" },
      { id: "mint", label: "Mint", color: "#daf8e4" },
      { id: "lilac", label: "Lilac", color: "#efe4ff" },
      { id: "peach", label: "Peach", color: "#ffe3cf" },
      { id: "night", label: "Night", color: "#3a2d78" },
      { id: "butter", label: "Butter", color: "#fff3b0" }
    ],
    trims: [
      { id: "berry", label: "Berry", color: "#e85d8c" },
      { id: "ocean", label: "Ocean", color: "#2f7de1" },
      { id: "leaf", label: "Leaf", color: "#2f9e57" },
      { id: "grape", label: "Grape", color: "#7c5cff" },
      { id: "sunset", label: "Sunset", color: "#ff8a3d" },
      { id: "cocoa", label: "Cocoa", color: "#8a5a3b" },
      { id: "slate", label: "Slate", color: "#5d6b8a" },
      { id: "gold", label: "Gold", color: "#f0b429" }
    ],
    furniture: [
      { id: "bed", label: "Bed" },
      { id: "couch", label: "Couch" },
      { id: "lamp", label: "Lamp" },
      { id: "rug", label: "Rug" },
      { id: "plant", label: "Plant" },
      { id: "window", label: "Window" },
      { id: "shelf", label: "Books" },
      { id: "table", label: "Table" },
      { id: "chair", label: "Chair" },
      { id: "art", label: "Art" },
      { id: "flowers", label: "Flowers" },
      { id: "petbed", label: "Pet bed" }
    ],
    biomes: [
      { id: "ocean", label: "Ocean", sky: "#8fd4ff", ground: "#1d6fd4", accent: "#b8f4ff", deep: "#0d4e9c" },
      { id: "crystal", label: "Crystal", sky: "#e4d8ff", ground: "#6d4aff", accent: "#c8fff4", deep: "#3d22a8" },
      { id: "forest", label: "Forest", sky: "#c6f0ff", ground: "#2f8f45", accent: "#b6f29a", deep: "#1d5c32" },
      { id: "candy", label: "Candy", sky: "#ffd6f2", ground: "#ff7ab8", accent: "#fff1a8", deep: "#e4548f" },
      { id: "desert", label: "Desert", sky: "#ffe6b0", ground: "#f0b429", accent: "#fff6d4", deep: "#d4842c" },
      { id: "cloud", label: "Cloud", sky: "#d9eeff", ground: "#f7fbff", accent: "#ffffff", deep: "#b9d4f5" },
      { id: "galaxy", label: "Galaxy", sky: "#1b1448", ground: "#3a2280", accent: "#ff8ad4", deep: "#120c30" }
    ],
    templates: [
      { id: "star", label: "Star Dash", hint: "Run and jump around your 3D planet! Grab treats and dodge trouble." },
      { id: "sky", label: "Cloud Hopper", hint: "Hop across floating 3D clouds, collect treats, and reach the finish star!" },
      { id: "maze", label: "3D Maze Run", hint: "Explore a 3D biome maze, gather treats, and race to the flag!" }
    ],
    treats: [
      { id: "star", label: "Star", color: "#ffe14a" },
      { id: "gem", label: "Gem", color: "#49d6ff" },
      { id: "candy", label: "Candy", color: "#ff5d8f" },
      { id: "flower", label: "Flower", color: "#ff8bd2" },
      { id: "coin", label: "Coin", color: "#ffb703" }
    ],
    hazards: [
      { id: "rock", label: "Rock" },
      { id: "comet", label: "Comet" },
      { id: "spike", label: "Spike" },
      { id: "storm", label: "Storm" },
      { id: "cactus", label: "Cactus" }
    ],
    speeds: [
      { id: "slow", label: "Slow", level: 1 },
      { id: "medium", label: "Medium", level: 2 },
      { id: "fast", label: "Fast", level: 3 }
    ],
    targets: [
      { id: 5, label: "5" },
      { id: 8, label: "8" },
      { id: 12, label: "12" },
      { id: 16, label: "16" }
    ],
    presets: [
      { id: "preset-star", label: "Star", skin: "peach", hair: "long", hairColor: "violet", eyes: "starry", outfit: "cape", outfitColor: "gold", hat: "crown", pet: "star" },
      { id: "preset-pilot", label: "Pilot", skin: "amber", hair: "short", hairColor: "aqua", eyes: "cool", outfit: "spacesuit", outfitColor: "aqua", hat: "antenna", pet: "dragon" },
      { id: "preset-flower", label: "Flower", skin: "rose", hair: "puffs", hairColor: "pink", eyes: "happy", outfit: "dress", outfitColor: "pink", hat: "flower", pet: "bunny" },
      { id: "preset-bear", label: "Bear", skin: "bronze", hair: "curly", hairColor: "brown", eyes: "sleepy", outfit: "hoodie", outfitColor: "orange", hat: "none", pet: "dog" },
      { id: "preset-moon", label: "Moon", skin: "mint", hair: "bun", hairColor: "snow", eyes: "wow", outfit: "jumpsuit", outfitColor: "purple", hat: "phones", pet: "owl" }
    ],
    badges: [
      { id: "star", label: "Star" },
      { id: "heart", label: "Heart" },
      { id: "rocket", label: "Rocket" },
      { id: "moon", label: "Moon" },
      { id: "flower", label: "Flower" }
    ],
    themes: [
      { id: "violet", label: "Violet", color: "#7b4bff", ink: "#ffffff" },
      { id: "ocean", label: "Ocean", color: "#2f7de1", ink: "#ffffff" },
      { id: "rose", label: "Rose", color: "#ff5d8f", ink: "#24185c" },
      { id: "leaf", label: "Leaf", color: "#2f9e57", ink: "#ffffff" },
      { id: "gold", label: "Gold", color: "#f0b429", ink: "#24185c" }
    ],
    blankAvatar: function () {
      return {
        id: "",
        name: "",
        skin: "peach",
        hair: "bob",
        hairColor: "violet",
        hairHighlight: "",
        hairLength: 1,
        hairVolume: 1,
        bangs: "none",
        eyes: "happy",
        outfit: "dress",
        outfitColor: "pink",
        top: "none",
        topColor: "",
        bottom: "none",
        bottomColor: "",
        jacket: "none",
        jacketColor: "",
        shoeStyle: "sneakers",
        shoeColor: "#2c225a",
        hat: "none",
        hatColor: "",
        pet: "none"
      };
    },
    blankHouse: function () {
      return {
        id: "",
        name: "",
        style: "cottage",
        wall: "blush",
        trim: "grape",
        items: [],
        guests: []
      };
    },
    blankPlanet: function () {
      return {
        id: "",
        name: "",
        biome: "candy",
        rings: true,
        moons: 1,
        glow: true,
        stars: true,
        houses: [],
        people: []
      };
    },
    blankGame: function () {
      return {
        id: "",
        name: "",
        avatarId: "",
        planetId: "",
        template: "star",
        treat: "star",
        hazard: "comet",
        speed: "medium",
        target: 8
      };
    }
  };

  root.AUCatalog = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
