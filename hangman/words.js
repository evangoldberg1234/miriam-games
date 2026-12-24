/* Curated kid-friendly word bank for Miriam's Rainbow Hangman.
   6 themed categories x 3 difficulty tiers (Easy 3-5, Medium 5-7, Challenge 7-10).
   Every word is uppercase A-Z only, unique across the entire bank, with a friendly
   hint and matching emoji. Zero external dependencies. */
(function (root) {
  "use strict";

  var CATEGORIES = [
    { id: "all", label: "All Mix", emoji: "🌈", color: "violet" },
    { id: "cats", label: "Cats & Animals", emoji: "🐱", color: "orange" },
    { id: "food", label: "Yummy Food", emoji: "🍓", color: "red" },
    { id: "nature", label: "Nature & Space", emoji: "🌟", color: "blue" },
    { id: "school", label: "School & Music", emoji: "🎵", color: "green" },
    { id: "jewish", label: "Holidays & Shabbat", emoji: "🕎", color: "indigo" },
    { id: "magic", label: "Rainbow & Magic", emoji: "✨", color: "yellow" }
  ];

  var DIFFICULTIES = [
    { id: "easy", label: "Easy", range: "3–5 letters", minLen: 3, maxLen: 5 },
    { id: "medium", label: "Medium", range: "5–7 letters", minLen: 5, maxLen: 7 },
    { id: "challenge", label: "Challenge", range: "7–10 letters", minLen: 7, maxLen: 10 }
  ];

  var WORDS = [
    /* ---------- Cats & Animals ---------- */
    { word: "CAT", category: "cats", difficulty: "easy", emoji: "🐱", hint: "A cozy pet that purrs and chases yarn." },
    { word: "DOG", category: "cats", difficulty: "easy", emoji: "🐶", hint: "A friendly pet that wags its tail and barks." },
    { word: "PUP", category: "cats", difficulty: "easy", emoji: "🐕", hint: "A very young, playful baby dog." },
    { word: "FOX", category: "cats", difficulty: "easy", emoji: "🦊", hint: "A clever orange animal with a bushy tail." },
    { word: "OWL", category: "cats", difficulty: "easy", emoji: "🦉", hint: "A night bird that says whoo-whoo!" },
    { word: "BEE", category: "cats", difficulty: "easy", emoji: "🐝", hint: "A fuzzy yellow bug that makes sweet honey." },
    { word: "FROG", category: "cats", difficulty: "easy", emoji: "🐸", hint: "A green jumper that sits on lily pads." },
    { word: "DUCK", category: "cats", difficulty: "easy", emoji: "🦆", hint: "A water bird that loves to quack." },
    { word: "BEAR", category: "cats", difficulty: "easy", emoji: "🐻", hint: "A big furry animal that takes long winter naps." },
    { word: "PAW", category: "cats", difficulty: "easy", emoji: "🐾", hint: "A kitty's soft little foot with tiny toe beans." },

    { word: "KITTEN", category: "cats", difficulty: "medium", emoji: "🐈", hint: "A tiny fluffy baby cat that loves to play." },
    { word: "WHISKER", category: "cats", difficulty: "medium", emoji: "😺", hint: "A tickly feeler on a cat's cheeks." },
    { word: "TABBY", category: "cats", difficulty: "medium", emoji: "🐯", hint: "A striped cat with a cute M on its forehead." },
    { word: "BUNNY", category: "cats", difficulty: "medium", emoji: "🐰", hint: "A floppy-eared hopper that munches carrots." },
    { word: "PANDA", category: "cats", difficulty: "medium", emoji: "🐼", hint: "A black-and-white bear that loves bamboo." },
    { word: "TURTLE", category: "cats", difficulty: "medium", emoji: "🐢", hint: "A slow friend who carries its house on its back." },
    { word: "GIRAFFE", category: "cats", difficulty: "medium", emoji: "🦒", hint: "The tallest spotted animal with a very long neck." },
    { word: "DOLPHIN", category: "cats", difficulty: "medium", emoji: "🐬", hint: "A smart, smiling swimmer who leaps over waves." },
    { word: "HAMSTER", category: "cats", difficulty: "medium", emoji: "🐹", hint: "A round little pet who runs on a spinning wheel." },
    { word: "PARROT", category: "cats", difficulty: "medium", emoji: "🦜", hint: "A bright tropical bird that can repeat words." },

    { word: "BUTTERFLY", category: "cats", difficulty: "challenge", emoji: "🦋", hint: "It starts as a caterpillar and gets painted wings." },
    { word: "ELEPHANT", category: "cats", difficulty: "challenge", emoji: "🐘", hint: "A huge gray animal with a super long trunk." },
    { word: "PENGUIN", category: "cats", difficulty: "challenge", emoji: "🐧", hint: "A chilly bird in a tuxedo that slides on its belly." },
    { word: "FLAMINGO", category: "cats", difficulty: "challenge", emoji: "🦩", hint: "A tall pink bird that likes standing on one leg." },
    { word: "HEDGEHOG", category: "cats", difficulty: "challenge", emoji: "🦔", hint: "A tiny spiky animal that curls into a cozy ball." },
    { word: "KANGAROO", category: "cats", difficulty: "challenge", emoji: "🦘", hint: "A bouncy animal that carries its baby in a pouch." },
    { word: "SQUIRREL", category: "cats", difficulty: "challenge", emoji: "🐿️", hint: "A tree climber with a fluffy tail who hides acorns." },
    { word: "SEAHORSE", category: "cats", difficulty: "challenge", emoji: "🌊", hint: "A tiny curly-tailed ocean creature that swims upright." },
    { word: "CHIPMUNK", category: "cats", difficulty: "challenge", emoji: "🌰", hint: "A striped woodland friend who stuffs snacks in its cheeks." },
    { word: "LADYBUG", category: "cats", difficulty: "challenge", emoji: "🐞", hint: "A tiny shiny red garden beetle with black polka dots." },

    /* ---------- Yummy Food ---------- */
    { word: "APPLE", category: "food", difficulty: "easy", emoji: "🍎", hint: "A crunchy red or green fruit great with honey." },
    { word: "CAKE", category: "food", difficulty: "easy", emoji: "🎂", hint: "A sweet birthday treat topped with candles." },
    { word: "PIZZA", category: "food", difficulty: "easy", emoji: "🍕", hint: "A warm cheesy circle cut into triangle slices." },
    { word: "MILK", category: "food", difficulty: "easy", emoji: "🥛", hint: "A cool white drink that goes great with cookies." },
    { word: "PEAR", category: "food", difficulty: "easy", emoji: "🍐", hint: "A sweet juicy fruit shaped like a little bell." },
    { word: "TACO", category: "food", difficulty: "easy", emoji: "🌮", hint: "A folded crunchy shell full of yummy fillings." },
    { word: "SOUP", category: "food", difficulty: "easy", emoji: "🍲", hint: "A warm cozy meal you eat with a spoon." },
    { word: "CORN", category: "food", difficulty: "easy", emoji: "🌽", hint: "Bright yellow kernels growing neatly on a cob." },
    { word: "BAGEL", category: "food", difficulty: "easy", emoji: "🥯", hint: "A chewy round bread with a hole in the middle." },
    { word: "GRAPE", category: "food", difficulty: "easy", emoji: "🍇", hint: "A tiny sweet fruit that grows in a purple bunch." },

    { word: "COOKIE", category: "food", difficulty: "medium", emoji: "🍪", hint: "A sweet baked circle with chocolate chips." },
    { word: "BANANA", category: "food", difficulty: "medium", emoji: "🍌", hint: "A curved yellow fruit you peel before eating." },
    { word: "WAFFLE", category: "food", difficulty: "medium", emoji: "🧇", hint: "A breakfast square with pockets for maple syrup." },
    { word: "PRETZEL", category: "food", difficulty: "medium", emoji: "🥨", hint: "A salty baked snack twisted into a fun knot." },
    { word: "MUFFIN", category: "food", difficulty: "medium", emoji: "🧁", hint: "A soft little bakery cake baked in a paper cup." },
    { word: "CHERRY", category: "food", difficulty: "medium", emoji: "🍒", hint: "A shiny small red fruit with a stem on top." },
    { word: "NOODLE", category: "food", difficulty: "medium", emoji: "🍜", hint: "A long wiggly strand you twirl on a fork." },
    { word: "POPCORN", category: "food", difficulty: "medium", emoji: "🍿", hint: "A crunchy puffy snack that pops for movie night." },
    { word: "CHEESE", category: "food", difficulty: "medium", emoji: "🧀", hint: "A yummy golden slice that mice love to nibble." },
    { word: "HONEY", category: "food", difficulty: "medium", emoji: "🍯", hint: "A sticky golden sweetener made by busy bees." },

    { word: "PANCAKE", category: "food", difficulty: "challenge", emoji: "🥞", hint: "A flat fluffy breakfast stack drizzled with syrup." },
    { word: "CUPCAKE", category: "food", difficulty: "challenge", emoji: "🧁", hint: "A mini party cake swirled high with frosting." },
    { word: "BLUEBERRY", category: "food", difficulty: "challenge", emoji: "🫐", hint: "A tiny round indigo berry delicious in muffins." },
    { word: "SANDWICH", category: "food", difficulty: "challenge", emoji: "🥪", hint: "Yummy lunch fillings tucked between two bread slices." },
    { word: "CHOCOLATE", category: "food", difficulty: "challenge", emoji: "🍫", hint: "A sweet brown treat that melts happily in your mouth." },
    { word: "PINEAPPLE", category: "food", difficulty: "challenge", emoji: "🍍", hint: "A sweet yellow tropical fruit wearing a leafy crown." },
    { word: "SPAGHETTI", category: "food", difficulty: "challenge", emoji: "🍝", hint: "Long thin Italian pasta topped with red sauce." },
    { word: "SMOOTHIE", category: "food", difficulty: "challenge", emoji: "🥤", hint: "A cold fruity drink whirred up in a blender." },
    { word: "RASPBERRY", category: "food", difficulty: "challenge", emoji: "🍓", hint: "A soft pink-red berry that fits on your fingertip." },
    { word: "CINNAMON", category: "food", difficulty: "challenge", emoji: "🥐", hint: "A cozy warm spice sprinkled on swirls and toast." },

    /* ---------- Nature & Space ---------- */
    { word: "SUN", category: "nature", difficulty: "easy", emoji: "☀️", hint: "The bright warm star that wakes up the daytime." },
    { word: "MOON", category: "nature", difficulty: "easy", emoji: "🌙", hint: "It glows softly in the night sky like a crescent." },
    { word: "STAR", category: "nature", difficulty: "easy", emoji: "⭐", hint: "A tiny twinkling light high up in outer space." },
    { word: "CLOUD", category: "nature", difficulty: "easy", emoji: "☁️", hint: "A fluffy white puff drifting across the sky." },
    { word: "RAIN", category: "nature", difficulty: "easy", emoji: "🌧️", hint: "Gentle water drops falling from gray clouds." },
    { word: "TREE", category: "nature", difficulty: "easy", emoji: "🌳", hint: "A tall plant with a woody trunk and shady leaves." },
    { word: "LEAF", category: "nature", difficulty: "easy", emoji: "🍃", hint: "Green in summer, orange and red in the fall." },
    { word: "LAKE", category: "nature", difficulty: "easy", emoji: "🏞️", hint: "A calm big pool of water surrounded by land." },
    { word: "SNOW", category: "nature", difficulty: "easy", emoji: "❄️", hint: "Soft chilly white flakes you can build into a friend." },
    { word: "MARS", category: "nature", difficulty: "easy", emoji: "🪐", hint: "The dusty red planet next door to Earth." },

    { word: "PLANET", category: "nature", difficulty: "medium", emoji: "🪐", hint: "A giant round world orbiting around a star." },
    { word: "ROCKET", category: "nature", difficulty: "medium", emoji: "🚀", hint: "A fast zooming ship that blasts off to space." },
    { word: "FLOWER", category: "nature", difficulty: "medium", emoji: "🌸", hint: "A pretty garden bloom with colorful petals." },
    { word: "FOREST", category: "nature", difficulty: "medium", emoji: "🌲", hint: "A magical shady place packed with tall trees." },
    { word: "OCEAN", category: "nature", difficulty: "medium", emoji: "🌊", hint: "Huge salty blue water where whales like to swim." },
    { word: "COMET", category: "nature", difficulty: "medium", emoji: "☄️", hint: "An icy space traveler with a glowing bright tail." },
    { word: "GARDEN", category: "nature", difficulty: "medium", emoji: "🌻", hint: "A sunny patch where flowers and veggies grow." },
    { word: "PUDDLE", category: "nature", difficulty: "medium", emoji: "💧", hint: "A shallow splash spot left behind after a storm." },
    { word: "BREEZE", category: "nature", difficulty: "medium", emoji: "🌬️", hint: "A soft gentle wind that tickles your hair." },
    { word: "MEADOW", category: "nature", difficulty: "medium", emoji: "🌼", hint: "A sunny open field carpeted with soft grass." },

    { word: "ASTRONAUT", category: "nature", difficulty: "challenge", emoji: "👩‍🚀", hint: "A brave space explorer wearing a puffy white suit." },
    { word: "SUNSHINE", category: "nature", difficulty: "challenge", emoji: "🌞", hint: "Bright golden warmth pouring down from the sky." },
    { word: "MOUNTAIN", category: "nature", difficulty: "challenge", emoji: "⛰️", hint: "A super tall rocky peak reaching near the clouds." },
    { word: "WATERFALL", category: "nature", difficulty: "challenge", emoji: "💦", hint: "A sparkling river tumbling right over a cliff." },
    { word: "SUNFLOWER", category: "nature", difficulty: "challenge", emoji: "🌻", hint: "A tall happy yellow flower that faces the light." },
    { word: "TELESCOPE", category: "nature", difficulty: "challenge", emoji: "🔭", hint: "A long spyglass tool for peeking closely at stars." },
    { word: "LIGHTNING", category: "nature", difficulty: "challenge", emoji: "⚡", hint: "A bright zigzag flash across a stormy sky." },
    { word: "SNOWFLAKE", category: "nature", difficulty: "challenge", emoji: "❄️", hint: "A lacy tiny ice crystal where every one is unique." },
    { word: "VOLCANO", category: "nature", difficulty: "challenge", emoji: "🌋", hint: "A cone-shaped mountain that can bubble with lava." },
    { word: "RAINFOREST", category: "nature", difficulty: "challenge", emoji: "🌴", hint: "A lush wet jungle full of toucans and tall ferns." },

    /* ---------- School & Music ---------- */
    { word: "BOOK", category: "school", difficulty: "easy", emoji: "📚", hint: "Pages full of stories and pictures you love to read." },
    { word: "DRUM", category: "school", difficulty: "easy", emoji: "🥁", hint: "A round musical instrument you tap for a beat." },
    { word: "SONG", category: "school", difficulty: "easy", emoji: "🎵", hint: "Pretty words and a melody you hum or sing out loud." },
    { word: "MATH", category: "school", difficulty: "easy", emoji: "➕", hint: "The fun puzzle subject with numbers and shapes." },
    { word: "READ", category: "school", difficulty: "easy", emoji: "📖", hint: "What you do with letters to discover a great tale." },
    { word: "BELL", category: "school", difficulty: "easy", emoji: "🔔", hint: "It rings ding-dong when recess or music begins." },
    { word: "DESK", category: "school", difficulty: "easy", emoji: "🪑", hint: "The little table in your classroom where you draw." },
    { word: "GLUE", category: "school", difficulty: "easy", emoji: "🧴", hint: "A sticky craft helper that holds paper together." },
    { word: "NOTE", category: "school", difficulty: "easy", emoji: "🎶", hint: "A tiny musical dot that tells you which sound to play." },
    { word: "PAINT", category: "school", difficulty: "easy", emoji: "🎨", hint: "Bright colors you swirl onto paper with a brush." },

    { word: "PENCIL", category: "school", difficulty: "medium", emoji: "✏️", hint: "A wooden writing stick with a pink eraser tip." },
    { word: "CRAYON", category: "school", difficulty: "medium", emoji: "🖍️", hint: "A waxy colorful stick made for drawing rainbows." },
    { word: "GUITAR", category: "school", difficulty: "medium", emoji: "🎸", hint: "A wooden instrument with strings you can strum." },
    { word: "PIANO", category: "school", difficulty: "medium", emoji: "🎹", hint: "An instrument with lots of black and white keys." },
    { word: "VIOLIN", category: "school", difficulty: "medium", emoji: "🎻", hint: "A small string instrument you play with a bow." },
    { word: "RECESS", category: "school", difficulty: "medium", emoji: "🛝", hint: "The sunny outdoor break for swings and giggles." },
    { word: "SCHOOL", category: "school", difficulty: "medium", emoji: "🏫", hint: "The cheerful place where you learn with friends." },
    { word: "PUZZLE", category: "school", difficulty: "medium", emoji: "🧩", hint: "Lots of curvy pieces that snap together into art." },
    { word: "MARKER", category: "school", difficulty: "medium", emoji: "🖊️", hint: "A bold juicy art pen that makes super bright lines." },
    { word: "MELODY", category: "school", difficulty: "medium", emoji: "🎼", hint: "The catchy tune of a song that makes you smile." },

    { word: "BACKPACK", category: "school", difficulty: "challenge", emoji: "🎒", hint: "The cozy zippered bag you carry on your shoulders." },
    { word: "NOTEBOOK", category: "school", difficulty: "challenge", emoji: "📓", hint: "A stack of lined pages for writing bright ideas." },
    { word: "XYLOPHONE", category: "school", difficulty: "challenge", emoji: "🎶", hint: "Rainbow bars you tap with mallets for bell sounds." },
    { word: "SCISSORS", category: "school", difficulty: "challenge", emoji: "✂️", hint: "A snip-snip craft tool used for cutting shapes." },
    { word: "ALPHABET", category: "school", difficulty: "challenge", emoji: "🔤", hint: "All twenty-six letters lined up from A to Z." },
    { word: "TEACHER", category: "school", difficulty: "challenge", emoji: "👩‍🏫", hint: "The kind grown-up who helps your class learn." },
    { word: "HOMEWORK", category: "school", difficulty: "challenge", emoji: "📝", hint: "A short practice sheet you finish at home." },
    { word: "LIBRARY", category: "school", difficulty: "challenge", emoji: "📚", hint: "A quiet treasure room filled with rows of stories." },
    { word: "TRUMPET", category: "school", difficulty: "challenge", emoji: "🎺", hint: "A shiny golden horn you toot by buzzing your lips." },
    { word: "CALENDAR", category: "school", difficulty: "challenge", emoji: "📅", hint: "A chart showing days, weeks, months, and birthdays." },

    /* ---------- Jewish Holidays & Shabbat ---------- */
    { word: "TORAH", category: "jewish", difficulty: "easy", emoji: "📜", hint: "The special scroll read each week on Shabbat." },
    { word: "SHUL", category: "jewish", difficulty: "easy", emoji: "🏛️", hint: "A cozy place where families gather to pray together." },
    { word: "LATKE", category: "jewish", difficulty: "easy", emoji: "🥔", hint: "A crispy golden potato pancake eaten on Chanukah." },
    { word: "ETROG", category: "jewish", difficulty: "easy", emoji: "🍋", hint: "A fragrant yellow fruit we shake during Sukkot." },
    { word: "LULAV", category: "jewish", difficulty: "easy", emoji: "🌴", hint: "A tall palm branch bundled with myrtle and willow." },
    { word: "PURIM", category: "jewish", difficulty: "easy", emoji: "🎭", hint: "The cheerful costume holiday with Queen Esther." },
    { word: "SEDER", category: "jewish", difficulty: "easy", emoji: "🍽️", hint: "The special Passover dinner full of songs and questions." },
    { word: "NOAH", category: "jewish", difficulty: "easy", emoji: "🚢", hint: "He built a giant ark and saw the very first rainbow." },
    { word: "MOSES", category: "jewish", difficulty: "easy", emoji: "🌊", hint: "The brave leader who parted the big sea." },
    { word: "ARK", category: "jewish", difficulty: "easy", emoji: "⛵", hint: "The cozy wooden home that kept pairs of animals dry." },

    { word: "CHALLAH", category: "jewish", difficulty: "medium", emoji: "🍞", hint: "A sweet braided loaf served warm on Friday night." },
    { word: "MENORAH", category: "jewish", difficulty: "medium", emoji: "🕎", hint: "It holds glowing candles for eight bright nights." },
    { word: "DREIDEL", category: "jewish", difficulty: "medium", emoji: "🌀", hint: "A four-sided spinning top we play with for chocolate coins." },
    { word: "SHABBAT", category: "jewish", difficulty: "medium", emoji: "🕯️", hint: "The peaceful day of rest starting Friday at sunset." },
    { word: "SHOFAR", category: "jewish", difficulty: "medium", emoji: "📯", hint: "A ram's horn blown loudly for Rosh Hashanah." },
    { word: "SUKKAH", category: "jewish", difficulty: "medium", emoji: "🌿", hint: "A cozy leafy booth where we peek up at the stars." },
    { word: "MATZAH", category: "jewish", difficulty: "medium", emoji: "🫓", hint: "Crunchy flat cracker-like bread eaten on Passover." },
    { word: "ESTHER", category: "jewish", difficulty: "medium", emoji: "👑", hint: "The brave queen who saved her people on Purim." },
    { word: "KIDDUSH", category: "jewish", difficulty: "medium", emoji: "🍷", hint: "The sweet blessing sung over grape juice on Shabbat." },
    { word: "MEZUZAH", category: "jewish", difficulty: "medium", emoji: "🚪", hint: "A tiny scroll mounted carefully on a doorway." },

    { word: "CHANUKAH", category: "jewish", difficulty: "challenge", emoji: "🕎", hint: "The happy Festival of Lights that shines for eight days." },
    { word: "PASSOVER", category: "jewish", difficulty: "challenge", emoji: "🌸", hint: "The spring holiday telling the story of freedom." },
    { word: "AFIKOMEN", category: "jewish", difficulty: "challenge", emoji: "🔎", hint: "The hidden piece of matzah kids search for at dinner." },
    { word: "HAVDALAH", category: "jewish", difficulty: "challenge", emoji: "🕯️", hint: "A braided-candle ceremony saying goodbye to Shabbat." },
    { word: "HAGGADAH", category: "jewish", difficulty: "challenge", emoji: "📖", hint: "The story book read aloud around the Passover table." },
    { word: "TZEDAKAH", category: "jewish", difficulty: "challenge", emoji: "🪙", hint: "Dropping coins in a box to help someone in need." },
    { word: "GROGGER", category: "jewish", difficulty: "challenge", emoji: "🎉", hint: "A loud spinny noisemaker shaken during the Megillah." },
    { word: "MEGILLAH", category: "jewish", difficulty: "challenge", emoji: "📜", hint: "The scrolled story of brave Queen Esther on Purim." },
    { word: "SHAVUOT", category: "jewish", difficulty: "challenge", emoji: "🌸", hint: "A sunny holiday when we enjoy yummy cheesecake." },
    { word: "SYNAGOGUE", category: "jewish", difficulty: "challenge", emoji: "🏛️", hint: "The big word for a shul where the community prays." },

    /* ---------- Rainbow & Magic ---------- */
    { word: "WAND", category: "magic", difficulty: "easy", emoji: "🪄", hint: "A sparkly stick you wave to make wishes glow." },
    { word: "CROWN", category: "magic", difficulty: "easy", emoji: "👑", hint: "A golden jewel hat worn by a queen or princess." },
    { word: "FAIRY", category: "magic", difficulty: "easy", emoji: "🧚", hint: "A tiny winged friend who sprinkles glittering dust." },
    { word: "GLOW", category: "magic", difficulty: "easy", emoji: "✨", hint: "A soft bright shine like a happy firefly." },
    { word: "WISH", category: "magic", difficulty: "easy", emoji: "🌠", hint: "A hopeful dream you make on a falling star." },
    { word: "GEM", category: "magic", difficulty: "easy", emoji: "💎", hint: "A shiny colorful jewel tucked inside a treasure chest." },
    { word: "RING", category: "magic", difficulty: "easy", emoji: "💍", hint: "A sparkly circle you wear right on your finger." },
    { word: "MAGIC", category: "magic", difficulty: "easy", emoji: "🎩", hint: "Wonder-filled tricks that feel just like a dream." },
    { word: "CAPE", category: "magic", difficulty: "easy", emoji: "🦸", hint: "A swishy hero cloak that flutters as you zoom." },
    { word: "CHARM", category: "magic", difficulty: "easy", emoji: "🍀", hint: "A tiny lucky treasure dangling on a bracelet." },

    { word: "RAINBOW", category: "magic", difficulty: "medium", emoji: "🌈", hint: "Seven bright colors curving across the sky after rain." },
    { word: "UNICORN", category: "magic", difficulty: "medium", emoji: "🦄", hint: "A sweet magical horse with a shiny rainbow horn." },
    { word: "SPARKLE", category: "magic", difficulty: "medium", emoji: "✨", hint: "Little dancing dots of light that twinkle and gleam." },
    { word: "CASTLE", category: "magic", difficulty: "medium", emoji: "🏰", hint: "A grand stone palace with tall towers and flags." },
    { word: "DRAGON", category: "magic", difficulty: "medium", emoji: "🐉", hint: "A big storybook creature with wings and glowing scales." },
    { word: "WIZARD", category: "magic", difficulty: "medium", emoji: "🧙", hint: "A silly spell-maker wearing a starry pointy hat." },
    { word: "POTION", category: "magic", difficulty: "medium", emoji: "🧪", hint: "A bubbly colorful swirl mixed inside a glass jar." },
    { word: "CRYSTAL", category: "magic", difficulty: "medium", emoji: "🔮", hint: "A clear rainbow-catching rock that gleams in the sun." },
    { word: "RIBBON", category: "magic", difficulty: "medium", emoji: "🎀", hint: "A silky shiny strip tied into a pretty bow." },
    { word: "BUBBLE", category: "magic", difficulty: "medium", emoji: "🫧", hint: "A floaty rainbow sphere that goes pop in the air." },

    { word: "PRINCESS", category: "magic", difficulty: "challenge", emoji: "👸", hint: "A kind royal friend who lives in a bright castle." },
    { word: "TREASURE", category: "magic", difficulty: "challenge", emoji: "💎", hint: "Hidden sparkling jewels marked by an X on a map." },
    { word: "GLITTER", category: "magic", difficulty: "challenge", emoji: "✨", hint: "Tiny shiny rainbow specks that love craft time." },
    { word: "STARLIGHT", category: "magic", difficulty: "challenge", emoji: "🌟", hint: "The twinkling silver glow shining down at bedtime." },
    { word: "FIREWORK", category: "magic", difficulty: "challenge", emoji: "🎆", hint: "Colorful blooming sparks popping high in the night sky." },
    { word: "MERMAID", category: "magic", difficulty: "challenge", emoji: "🧜‍♀️", hint: "A gentle ocean swimmer with a sparkling fish tail." },
    { word: "PINWHEEL", category: "magic", difficulty: "challenge", emoji: "🌀", hint: "A bright spinning toy that dances in the breeze." },
    { word: "CAROUSEL", category: "magic", difficulty: "challenge", emoji: "🎠", hint: "A joyful spinning ride with painted musical horses." },
    { word: "LANTERN", category: "magic", difficulty: "challenge", emoji: "🏮", hint: "A glowing hanging light that chases away the dark." },
    { word: "DIAMOND", category: "magic", difficulty: "challenge", emoji: "💠", hint: "The brightest sparkly four-cornered jewel shape." }
  ];

  var api = {
    CATEGORIES: CATEGORIES,
    DIFFICULTIES: DIFFICULTIES,
    WORDS: WORDS,
    filterWords: function (categoryId, difficultyId) {
      return WORDS.filter(function (entry) {
        var catOk = !categoryId || categoryId === "all" || entry.category === categoryId;
        var diffOk = !difficultyId || difficultyId === "all" || entry.difficulty === difficultyId;
        return catOk && diffOk;
      });
    },
    categoryById: function (id) {
      var i;
      for (i = 0; i < CATEGORIES.length; i++) {
        if (CATEGORIES[i].id === id) return CATEGORIES[i];
      }
      return CATEGORIES[0];
    }
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.HangmanWords = api;
})(typeof window !== "undefined" ? window : global);
