/* Kid-friendly multiple-choice questions for all 54 parshiyot,
   plus holiday and general Torah questions (6+ per parsha and holiday).
   Facts are the well-known ones from the text. Nothing frightening. */
(function (root) {
  function pack(groups) {
    var out = [];
    Object.keys(groups).forEach(function (parsha) {
      groups[parsha].forEach(function (item, index) {
        var wrongs = item[3];
        out.push({
          id: parsha + "-" + (index + 1),
          parsha: parsha,
          level: item[0],
          q: item[1],
          choices: [item[2]].concat(wrongs),
          answer: item[2],
          explain: item[4]
        });
      });
    });
    return out;
  }

  /* Each item: [level, question, answer, [wrong, wrong, wrong], explain] */
  var questions = pack({
    bereshit: [
      [1, "In Bereshit, what did Hashem do on the seventh day?", "He rested", ["He made the sun", "He made the fish", "He made the trees"], "Hashem made the world in six days and rested on the seventh day. That day is Shabbat."],
      [2, "Who are the first man and woman in Bereshit?", "Adam and Chava", ["Noach and Naama", "Avraham and Sarah", "Moshe and Miriam"], "Bereshit tells about Adam and Chava, the first people."],
      [3, "How many days of creating come before the day of rest?", "Six", ["Seven", "Three", "Ten"], "There are six days of creating. The seventh day is Shabbat, the day of rest."],
      [1, "What did Hashem create on the very first day?", "Light", ["Stars", "Fish", "Animals"], "Hashem said, Let there be light, on day one."],
      [2, "Who gave names to all the animals in Gan Eden?", "Adam", ["Noach", "Avraham", "Yosef"], "Hashem brought the animals to Adam to name."],
      [3, "What does the word Bereshit mean?", "In the beginning", ["These are the names", "In the desert", "And He called"], "Bereshit opens the entire Torah with the story of creation."]
    ],
    noach: [
      [1, "What did Noach build so his family and the animals could be safe?", "An ark", ["A tall tower", "A stone house", "A raft"], "Hashem told Noach to build an ark. His family and the animals went inside."],
      [2, "After the flood, what sign did Hashem put in the sky?", "A rainbow", ["A new moon", "A flock of birds", "A bright star only"], "Hashem set a rainbow in the clouds as a promise to care for the world."],
      [3, "What did the dove bring back to Noach?", "An olive leaf", ["A fish", "A bunch of grapes", "A stick from the ark"], "The dove came back with an olive leaf. That showed the water was going down."],
      [1, "How many days and nights did it rain during the flood?", "Forty", ["Seven", "Ten", "Three"], "The rain fell for forty days and forty nights."],
      [2, "Which bird did Noach send out BEFORE the dove?", "A raven", ["An owl", "A duck", "A robin"], "Noach sent out a raven first, then a dove."],
      [3, "What did people try to build in Bavel near the end of Parashat Noach?", "A tall tower reaching the sky", ["A golden ark", "A huge boat", "A stone bridge across the sea"], "They built the Tower of Bavel, and Hashem mixed up their languages."]
    ],
    "lech-lecha": [
      [1, "In Lech-Lecha, what did Hashem tell Avram to do?", "Go to a land Hashem would show him", ["Stay in his old house forever", "Build a boat", "Go down to Egypt to be king"], "Hashem said, go, and I will show you the land."],
      [2, "What new name did Avram get in this parsha?", "Avraham", ["Yitzchak", "Yaakov", "Yosef"], "Hashem changed Avram's name to Avraham."],
      [3, "What new name did Sarai get?", "Sarah", ["Rivkah", "Rachel", "Leah"], "Hashem changed Sarai's name to Sarah."],
      [1, "What did Hashem promise Avram when He told him to count the stars?", "His family would be as many as the stars", ["He would fly to the moon", "He would live on an island", "He would never travel"], "Hashem promised Avram a great family and blessing."],
      [2, "Which nephew traveled with Avram and later chose to live in Sedom?", "Lot", ["Esav", "Yosef", "Aharon"], "Avram kindly let his nephew Lot choose the land he wanted first."],
      [3, "What does Lech-Lecha mean?", "Go forth (for yourself)", ["Look up", "Stay home", "Hear and listen"], "Hashem called Avram to begin a journey of faith."]
    ],
    vayera: [
      [1, "When guests came to Avraham's tent, what did he do?", "He hurried to give them food and a place to rest", ["He told them to go away", "He hid inside the tent", "He sent them to the river"], "Avraham welcomed the guests. He brought them water and a meal."],
      [2, "What news made Sarah laugh?", "She would have a baby", ["She would move to the sea", "She would build an ark", "She would become a queen that day"], "The guest said Sarah would have a son. She laughed, because it felt surprising."],
      [3, "What is the name of Sarah's baby in Vayera?", "Yitzchak", ["Yishmael", "Yaakov", "Yosef"], "Sarah and Avraham had a son. They named him Yitzchak."],
      [1, "How many guests appeared outside Avraham's tent?", "Three", ["One", "Seven", "Twelve"], "Three visitors came, and Avraham ran to greet them."],
      [2, "What does the name Yitzchak mean?", "He will laugh", ["Peace", "Strong", "Water"], "They named him Yitzchak because Sarah laughed with joy."],
      [3, "Why did Avraham leave his tent open on all four sides, according to our Sages?", "So guests coming from any direction could feel welcome", ["To fly kites inside", "To watch the ocean", "Because he had no roof"], "Avraham is our model for welcoming guests (hachnasat orchim)."]
    ],
    "chayei-sara": [
      [1, "Where did Avraham's helper meet Rivkah?", "At a well", ["On a mountain", "In a market", "By the sea"], "The helper waited by a well, and Rivkah came to draw water."],
      [2, "What kind thing did Rivkah do?", "She gave water to the helper and to the camels", ["She ran away", "She hid the water", "She sold the camels"], "Rivkah was kind. She watered the helper and all the camels."],
      [3, "Rivkah became the wife of which son of Avraham?", "Yitzchak", ["Yaakov", "Yosef", "Moshe"], "Rivkah went with the helper and became Yitzchak's wife."],
      [1, "How many camels did Avraham's helper bring on his journey?", "Ten", ["Two", "Four", "Fifty"], "Rivkah kindly drew water for all ten camels."],
      [2, "What cave did Avraham buy in Chevron for Sarah's burial place?", "Machpelah", ["Sinai", "Bavel", "Carmel"], "The Cave of Machpelah became the family burial place."],
      [3, "What does Chayei Sara mean?", "The life of Sarah", ["The well of Rivkah", "The song of Miriam", "The tents of Yaakov"], "The parsha honors Sarah's life and kindness."]
    ],
    toldot: [
      [1, "Who were the twin sons of Yitzhak and Rivkah?", "Yaakov and Esav", ["Yosef and Binyamin", "Moshe and Aharon", "Calev and Yehoshua"], "Rivkah had twins. Their names were Yaakov and Esav."],
      [2, "When Yaakov was born, what was he holding?", "Esav's heel", ["A bowl of soup", "A bow", "A lamb"], "Yaakov was born holding Esav's heel. That is why he is called Yaakov."],
      [3, "How does the parsha describe the two brothers?", "Esav knew hunting, and Yaakov stayed by the tents", ["Both brothers were sailors", "Both brothers were kings", "Yaakov hunted and Esav stayed inside"], "Esav was a hunter. Yaakov was a quiet man who stayed by the tents."],
      [1, "What warm food did Yaakov cook in Toldot?", "Red lentil stew", ["Challah", "Fish soup", "Apple cake"], "Esav came home hungry and asked for the red lentil stew."],
      [2, "What did Yitzchak dig again so people and animals would have water?", "Wells", ["Tunnels", "Ponds of honey", "Boats"], "Yitzchak dug wells peacefully in the land."],
      [3, "What does the name Toldot mean?", "Generations", ["Dreams", "Blessings", "Mountains"], "Toldot tells the story of Yitzchak's growing family."]
    ],
    vayetzei: [
      [1, "What did Yaakov see in his dream?", "A ladder with angels going up and down", ["A boat on the sea", "A rainbow only", "A burning bush"], "Yaakov dreamed of a ladder reaching to heaven, with angels on it."],
      [2, "Which sister did Yaakov want to marry?", "Rachel", ["Sarah", "Rivkah", "Miriam"], "Yaakov loved Rachel and wanted to marry her."],
      [3, "Who else became Yaakov's wife in this parsha?", "Leah", ["Dinah", "Rivkah", "Chava"], "Leah became Yaakov's wife in this parsha, and Rachel did too."],
      [1, "What did Yaakov put under his head before falling asleep?", "A stone", ["A golden pillow", "A wooden basket", "A folded coat"], "Yaakov slept outdoors with a stone beneath his head."],
      [2, "How many years did Yaakov work for Lavan to marry Rachel?", "Seven years", ["Two years", "One month", "Forty years"], "The Torah says the seven years felt like a few days because he loved her."],
      [3, "What did Yaakov name the place where he saw the dream ladder?", "Beit El (House of God)", ["Yerushalayim", "Egypt", "Sinai"], "Yaakov felt how close Hashem was in that place."]
    ],
    vayishlach: [
      [1, "What new name did Yaakov receive?", "Yisrael", ["Avraham", "Yosef", "Yehuda"], "Yaakov's new name was Yisrael."],
      [2, "Which brother did Yaakov go to meet?", "Esav", ["Yosef", "Binyamin", "Aharon"], "Yaakov prepared to meet his brother Esav."],
      [3, "The name Yisrael became the name of what?", "Yaakov's family, the people of Israel", ["A river only", "A kind of bread", "A new city in Egypt"], "Yisrael is the name of Yaakov and of the family that comes from him."],
      [1, "How did Esav greet Yaakov when they finally met?", "He ran to hug and kiss him", ["He sailed away", "He hid in a tent", "He turned back immediately"], "The two brothers reunited warmly and made peace."],
      [2, "Which son of Yaakov was born in Vayishlach, making twelve sons in total?", "Binyamin", ["Reuven", "Yosef", "Yehuda"], "Binyamin was Yaakov's youngest son."],
      [3, "How did Yaakov prepare before meeting Esav?", "He prayed, sent gifts, and divided his camp carefully", ["He went to sleep and did nothing", "He built a boat", "He traveled back to Egypt"], "Yaakov prepared thoughtfully with prayer and kindness."]
    ],
    vayeshev: [
      [1, "What special gift did Yaakov give Yosef?", "A colorful coat", ["A gold crown", "A pair of shoes", "A wooden boat"], "Yaakov gave Yosef a special colorful coat."],
      [2, "Why were the brothers upset with Yosef?", "They were jealous of him", ["He lost their sheep", "He forgot their names", "He broke the coat"], "The brothers saw that Yaakov loved Yosef, and they felt jealous."],
      [3, "Where was Yosef taken?", "To Egypt", ["To the sea", "Back to Avraham's tent", "To Mount Sinai"], "Yosef was brought down to Egypt."],
      [1, "What did Yosef dream about in the field with his brothers?", "Sheaves of wheat bowing down to his sheaf", ["Seven fat cows", "A ladder of angels", "A rainbow"], "Yosef dreamed of sheaves and also of the sun, moon, and eleven stars."],
      [2, "How many stars bowed to Yosef in his second dream?", "Eleven", ["Three", "Seven", "Forty"], "Eleven stars represented his eleven brothers."],
      [3, "Whose dreams did Yosef explain while in Egypt's prison?", "The butler and the baker", ["Pharaoh and Yitro", "Moshe and Aharon", "Two spies"], "Yosef helped Pharaoh's butler and baker understand their dreams."]
    ],
    miketz: [
      [1, "What dream did Pharaoh have?", "Seven fat cows and seven thin cows", ["A ladder of angels", "A talking donkey", "A rainbow"], "Pharaoh dreamed about seven fat cows and seven thin cows."],
      [2, "Who explained Pharaoh's dream?", "Yosef", ["Esav", "The baker", "Bilam"], "Yosef explained the dream. He said Hashem was showing what would happen."],
      [3, "What did the seven fat cows stand for?", "Seven good years of food", ["Seven days of Shabbat", "Seven sons", "Seven rivers"], "Yosef said there would be seven good years, and then seven hard years."],
      [1, "What did Pharaoh also dream about right after the cows?", "Seven full ears of grain and seven thin ears", ["Seven clouds", "Seven fish", "Seven ladders"], "Both dreams had the exact same message from Hashem."],
      [2, "What big job did Pharaoh give Yosef?", "Leader in charge of storing food for Egypt", ["Captain of a boat", "Baker of cakes", "Shepherd of sheep"], "Yosef wisely saved grain during the seven good years."],
      [3, "What special cup was hidden in Binyamin's sack?", "Yosef's silver cup", ["A golden crown", "A wooden bowl", "A copper spoon"], "Yosef tested his brothers to see if they would protect Binyamin."]
    ],
    vayigash: [
      [1, "What did Yosef tell his brothers when he could not hide anymore?", "I am Yosef", ["I am Pharaoh", "I am Esav", "I am a stranger"], "Yosef said, I am Yosef. Is my father still alive?"],
      [2, "Yosef hugged which younger brother?", "Binyamin", ["Esav", "Reuven", "Yehuda only from far away"], "Yosef hugged his brother Binyamin and cried."],
      [3, "Where did Yaakov's family go to live?", "Egypt", ["Canaan only, and they never left", "Babylon", "The desert by Sinai"], "Yosef brought his father and his family to live in Egypt."],
      [1, "Which brother stepped forward bravely to speak for Binyamin?", "Yehuda", ["Dan", "Gad", "Asher"], "Yehuda's caring speech moved Yosef to reveal himself."],
      [2, "In which part of Egypt did Yaakov's family settle?", "Goshen", ["By the Tower of Bavel", "On Mount Sinai", "In Shushan"], "Goshen was a peaceful area with good grass for their sheep."],
      [3, "What does Vayigash mean?", "And he drew near", ["And he built", "And he rested", "And he sang"], "Yehuda drew close to Yosef to ask for kindness for Binyamin."]
    ],
    vayechi: [
      [1, "Before he died, Yaakov blessed which group?", "His twelve sons", ["Only Yosef", "The people of Egypt", "Pharaoh's helpers"], "Yaakov blessed his twelve sons, each with his own words."],
      [2, "Where did Yaakov ask to be buried?", "In the land of Canaan, with his family", ["In Pharaoh's palace", "At the sea", "In a new city"], "Yaakov asked to be buried in Canaan, in the family burial place."],
      [3, "What promise did Yosef remind his brothers about?", "Hashem would bring them back to their land", ["They would stay in Egypt forever", "They would build a tower", "They would forget the family"], "Yosef said Hashem would remember them and bring them up from Egypt."],
      [1, "Which two sons of Yosef did Yaakov bless specially?", "Ephraim and Menashe", ["Moshe and Aharon", "Nadav and Avihu", "Reuven and Gad"], "Parents still bless children on Shabbat to be like Ephraim and Menashe."],
      [2, "Which book of the Torah finishes with Parashat Vayechi?", "Bereshit", ["Shemot", "Vayikra", "Devarim"], "When we finish Bereshit we call out: Chazak, chazak, venitchazek!"],
      [3, "How did Yosef speak to his brothers when they worried after Yaakov passed away?", "Kindly, reassuring them he forgave them", ["Angrily, sending them away", "Quietly ignoring them", "Asking them to leave Goshen"], "Yosef spoke warmly to comfort their hearts."]
    ],
    shemot: [
      [1, "Where did baby Moshe ride on the river?", "In a basket", ["In a wooden cart", "On a camel", "In a big ship"], "Moshe's mother put him in a basket on the river so he would be safe."],
      [2, "Who found the baby?", "Pharaoh's daughter", ["Sarah", "Rivkah", "A fisherman"], "Pharaoh's daughter found the basket and cared for the baby."],
      [3, "What was special about the bush Moshe saw?", "It burned but it was not used up", ["It was made of gold", "It walked toward him", "It grew grapes"], "The bush was on fire, but the fire did not burn it up. Hashem spoke from it."],
      [1, "Who went with Moshe to help him speak?", "Aharon", ["Yosef", "Pharaoh", "Esav"], "Aharon was Moshe's brother. He helped Moshe speak."],
      [2, "Who watched the basket from nearby to make sure baby Moshe was safe?", "His sister Miriam", ["Queen Esther", "Rachel", "Rivkah"], "Miriam watched bravely and offered to bring Moshe's mother to care for him."],
      [3, "What does the name Shemot mean?", "Names", ["Journeys", "Blessings", "Judges"], "Shemot opens by listing the names of Yaakov's family."]
    ],
    vaera: [
      [1, "Hashem sent Moshe to tell Pharaoh to let the people do what?", "Leave Egypt", ["Build a bigger palace", "Stay forever", "Forget Shabbat"], "Hashem said the people should go out of Egypt."],
      [2, "Who did Moshe and Aharon speak to?", "Pharaoh", ["Avraham", "Yosef", "Bilam"], "Moshe and Aharon went to Pharaoh with Hashem's message."],
      [3, "Which sign in this parsha filled the houses and the river?", "Frogs", ["Snow", "Olive leaves", "Ladders"], "Hashem sent frogs as a sign so Pharaoh would listen."],
      [1, "What was the very first plague in Vaera?", "Water turning to blood", ["Hail", "Darkness", "Locusts"], "The Nile river turned to blood as the first sign."],
      [2, "How many plagues happen in Parashat Vaera (before the last three in Bo)?", "Seven", ["One", "Three", "Ten"], "Vaera tells of the first seven plagues, and Bo tells of the final three."],
      [3, "Which four promises of freedom in Vaera give us the four cups at the Pesach Seder?", "I will take you out, save you, redeem you, and bring you close", ["Sleep, eat, walk, sing", "Build, count, plant, rest", "Swim, fly, jump, run"], "We drink four cups on Pesach to celebrate Hashem's four promises."]
    ],
    bo: [
      [1, "Why was the bread flat when the people left Egypt?", "They left quickly, so it had no time to rise", ["They forgot the water", "The oven was too big", "They wanted soup instead"], "They hurried out. The dough did not rise. That flat bread is matzah."],
      [2, "Which holiday remembers the leaving of Egypt?", "Pesach", ["Chanukah", "Purim", "Shavuot only"], "Pesach remembers the day Hashem took the people out of Egypt."],
      [3, "In Bo, the people finally get to do what?", "Leave Egypt", ["Return to the ark", "Build the Mishkan", "Cross the Jordan"], "After the signs, Pharaoh told them to go, and they left Egypt."],
      [1, "Which plague made Egypt completely dark for three days?", "Darkness", ["Frogs", "Hail", "Blood"], "In the ninth plague, darkness covered Egypt while Jewish homes had light."],
      [2, "Which plague brought swarms of bugs that ate the plants?", "Locusts", ["Darkness", "Blood", "Frogs"], "Locusts were the eighth plague, told at the start of Bo."],
      [3, "Which first mitzvah was given to the whole Jewish people in Bo?", "Rosh Chodesh (keeping track of the new moon and months)", ["Building a sukkah", "Lighting Chanukah candles", "Blowing a shofar"], "Hashem gave us our Hebrew lunar calendar."]
    ],
    beshalach: [
      [1, "How did the people cross the sea?", "Hashem split the sea and they walked through", ["They swam all night", "They went around for a year", "A bridge of boats was waiting"], "Hashem split the sea. The people walked across on dry ground."],
      [2, "What food did Hashem send from the sky?", "Manna", ["Olives", "Fish", "Bread from Egypt"], "Each morning the people found manna, food Hashem sent."],
      [3, "What happened with manna on Shabbat?", "None fell on Shabbat. A double amount fell on Friday", ["It fell only on Shabbat", "It turned into water", "The people had to cook a new kind"], "On Friday they gathered for two days, so they could rest on Shabbat."],
      [1, "What instrument did Miriam lead the women with as they sang by the sea?", "Tambourines (drums)", ["Shofars", "Violins", "Whistles"], "Miriam led joyful singing and dancing to thank Hashem."],
      [2, "What did the song Moshe and the people sang by the sea celebrate?", "Hashem saving them at the sea (Az Yashir)", ["Building the ark", "Harvesting grapes", "Finding a lost sheep"], "We still say Az Yashir (Shirat HaYam) in morning prayers."],
      [3, "When the people reached water that tasted bitter at Marah, what did Hashem show Moshe to make it sweet?", "A piece of wood (a tree)", ["A bag of honey", "A bowl of milk", "A silver coin"], "Moshe threw the wood into the water and it became sweet."]
    ],
    yitro: [
      [1, "Who was Moshe's father-in-law?", "Yitro", ["Pharaoh", "Bilam", "Korach"], "Yitro, Moshe's father-in-law, came to visit him."],
      [2, "How many commandments did Hashem speak at Sinai?", "Ten", ["Two", "Seven", "Forty"], "At Mount Sinai, Hashem gave the Ten Commandments."],
      [3, "Where did Hashem give the Ten Commandments?", "Mount Sinai", ["The Nile river", "Yaakov's ladder", "Pharaoh's palace"], "The people stood by Mount Sinai when Hashem spoke the commandments."],
      [1, "What wise advice did Yitro give Moshe?", "Choose good helpers to share the work of judging", ["Go back to Egypt", "Stop reading Torah", "Build a giant ship"], "With helpers, Moshe would not get too tired and everyone got fair help."],
      [2, "Which commandment teaches how we treat our mom and dad?", "Honor your father and your mother", ["Build an ark", "Plant a garden", "Count the stars"], "It is the fifth of the Ten Commandments."],
      [3, "Which holiday celebrates receiving the Torah at Mount Sinai?", "Shavuot", ["Purim", "Chanukah", "Sukkot"], "On Shavuot we read the Ten Commandments from Parashat Yitro."]
    ],
    mishpatim: [
      [1, "Mishpatim says to be kind to a stranger. Why?", "Because the people were strangers in Egypt", ["Because strangers bring gold", "Because there are no neighbors", "Because the sea is salty"], "The Torah says you know how it feels to be a stranger, so you must be kind."],
      [2, "What kind of rules are in Mishpatim?", "Fair rules for how people treat each other", ["Rules for building a boat", "A list of kings", "Songs only"], "Mishpatim teaches fair rules for everyday life."],
      [3, "If you find a lost animal, even one that belongs to someone you do not like, what should you do?", "Bring it back", ["Keep it", "Hide it", "Send it into the sea"], "The Torah says to return a lost animal, even an enemy's animal."],
      [1, "What famous words did the people answer Hashem at Sinai in Mishpatim?", "Na'aseh v'nishma (We will do and we will listen)", ["No thank you", "Maybe next year", "Wait until tomorrow"], "The people eagerly said yes to Hashem's Torah."],
      [2, "What does Mishpatim tell us about speaking the truth?", "Stay far from a false word", ["Tell stories to trick friends", "Hide the truth in a box", "Never speak to anyone"], "Honesty helps everyone trust one another."],
      [3, "Which three joyful pilgrimage festivals are named in Mishpatim?", "Pesach, Shavuot, and Sukkot", ["Purim, Chanukah, and Tu BiShvat", "Rosh Hashanah, Yom Kippur, and Purim", "Shabbat only"], "The three Shalosh Regalim appear together in Mishpatim."]
    ],
    terumah: [
      [1, "What special place does Terumah tell the people to make?", "The Mishkan", ["Noach's ark", "A palace for Pharaoh", "A tower"], "Terumah gives the command and the plan for the Mishkan. The building itself is told later, in Vayakhel."],
      [2, "What was the Aron, the ark, for?", "It held the tablets", ["It held food for the camels", "It was a drum", "It was Pharaoh's chair"], "The Aron was a special box for the tablets."],
      [3, "Terumah says the gifts for the Mishkan should come from whom?", "People whose hearts want to give", ["People who find them in the sea", "A king who sells them", "Trees in the camp"], "Hashem says to take a gift from every person whose heart moves them. The people actually bring those gifts in Vayakhel."],
      [1, "What golden lampstand with seven branches was planned for the Mishkan?", "The menorah", ["A shofar", "A dreidel", "A ladder"], "The menorah was hammered from one piece of pure gold."],
      [2, "What stood on the golden Shulchan (table) in the Mishkan?", "Twelve loaves of special bread (lechem hapanim)", ["Twelve apples", "Seven candles", "A bowl of soup"], "There were twelve loaves, one for each tribe."],
      [3, "What does the word Terumah mean?", "Gift or offering (something lifted up)", ["Journey", "Song", "River"], "People gave from their hearts to build a home for Hashem."]
    ],
    tetzaveh: [
      [1, "Who was the first kohen gadol, the high priest?", "Aharon", ["Pharaoh", "Bilam", "Esav"], "Aharon, Moshe's brother, was the first kohen gadol."],
      [2, "The ner tamid, the lamp that stays lit, uses what?", "Olive oil", ["Sea water", "Honey", "Milk"], "The lamp in the Mishkan was lit with pure olive oil."],
      [3, "Aharon's sons also served as what?", "Kohanim, priests", ["Kings of Egypt", "Spies", "Sailors"], "Aharon and his sons served as the kohanim."],
      [1, "How many colorful stones sat on the Kohen Gadol's choshen (breastplate)?", "Twelve, one for each tribe", ["Two", "Five", "Forty"], "Each tribe's name was engraved on a precious stone."],
      [2, "What little decorations hung along the bottom of the Kohen Gadol's robe?", "Tiny golden bells and cloth pomegranates", ["Silver stars", "Olive leaves", "Wooden beads"], "The bells rang gently as he walked inside the Mishkan."],
      [3, "Which leader's name does NOT appear in Parashat Tetzaveh (the only parsha after he is born)?", "Moshe", ["Aharon", "Betzalel", "Yaakov"], "Even though Moshe is spoken to, his name isn't written in Tetzaveh."]
    ],
    "ki-tisa": [
      [1, "How does Ki Tisa tell us to spend the week?", "Six days of work, and Shabbat for rest", ["Work every day", "Rest on day three only", "Build all through Shabbat"], "Six days you work. On the seventh day you rest."],
      [2, "The people made a golden calf. What was that?", "A big mistake, and Moshe asked Hashem to forgive them", ["A gift Hashem had asked for", "The Aron", "A new fruit"], "The calf was a mistake. Moshe prayed, and Hashem stayed with the people."],
      [3, "How many tablets did Moshe bring?", "Two", ["Ten tablets", "One tiny stone", "Seven tablets"], "The Ten Commandments were written on two tablets."],
      [1, "Who was named in Ki Tisa as the wise leader to craft the Mishkan?", "Betzalel", ["Bilam", "Korach", "Esav"], "Hashem filled Betzalel with wisdom and skill."],
      [2, "How were the people counted in Ki Tisa?", "By each giving a half-shekel coin", ["By raising their hands", "By counting shadows", "By standing on rocks"], "Everyone gave the same half-shekel to show every person matters equally."],
      [3, "What glowing sign shone on Moshe's face when he came down from Sinai?", "Rays of bright light", ["A blue hat", "A golden crown", "Silver dust"], "Moshe's face glowed from speaking with Hashem."]
    ],
    vayakhel: [
      [1, "What did Moshe remind the people about before they built?", "Keep Shabbat", ["Forget the Mishkan", "Leave the camp", "Stop giving water"], "Moshe gathered the people and told them to keep Shabbat, and then to build."],
      [2, "Who led the building work?", "Betzalel", ["Pharaoh", "Bilam", "Esav"], "Betzalel was filled with wisdom to lead the work of the Mishkan."],
      [3, "The people brought so many gifts that Moshe said what?", "Stop. We have enough", ["Bring even more gold tomorrow", "Take the gifts back", "Sell the gifts"], "The gifts were more than enough, so Moshe asked the people to stop bringing them."],
      [1, "Who worked right alongside Betzalel to help build the Mishkan?", "Oholiav", ["Pharaoh", "Bilam", "Balak"], "Betzalel and Oholiav taught and led the skilled builders."],
      [2, "What does Vayakhel mean?", "And he gathered together", ["And he rested", "And he counted", "And he sang"], "Moshe gathered the whole community to build together."],
      [3, "Did women also help make the Mishkan?", "Yes! Wise women spun yarn and wove beautiful cloth", ["No, only birds helped", "Only Pharaoh's bakers helped", "Nobody wove cloth"], "Men and women both brought their skills and gifts."]
    ],
    pekudei: [
      [1, "What covered the Mishkan to show Hashem's presence?", "A cloud", ["A rainbow only", "A flock of doves", "Snow"], "A cloud rested on the Mishkan. That showed Hashem was with them."],
      [2, "Who counted the materials of the Mishkan in Pekudei?", "The Levites, under Itamar", ["The fish in the sea", "The stars", "Pharaoh's horses"], "The count was at Moshe's command. The Levites did the counting, under Itamar, Aharon's son."],
      [3, "Who set up the Mishkan when the work was finished?", "Moshe", ["Pharaoh", "Yitro", "Korach"], "Moshe set up the Mishkan, just as Hashem had said."],
      [1, "At night, what appeared over the Mishkan to guide the camp?", "A glow of fire inside the cloud", ["A rainbow", "A giant moon", "Snowflakes"], "Cloud by day and fire by night showed Hashem was with them."],
      [2, "Which book of the Torah ends with Parashat Pekudei?", "Shemot", ["Bereshit", "Vayikra", "Bamidbar"], "When we finish Shemot, the Mishkan is complete!"],
      [3, "When the cloud lifted off the Mishkan, what did the people do?", "Packed up and traveled onward", ["Went to sleep for a month", "Stayed forever", "Built a new river"], "The cloud guided every journey in the desert."]
    ],
    vayikra: [
      [1, "What does the word Vayikra mean?", "And He called", ["And he ran", "And he sang", "And he built"], "Vayikra means And He called. Hashem called to Moshe."],
      [2, "Who did Hashem call at the start of this book?", "Moshe", ["Pharaoh", "Bilam", "Noach"], "Hashem called Moshe from the Mishkan."],
      [3, "Offerings at the Mishkan helped the people do what?", "Feel close to Hashem and say thank you", ["Forget Shabbat", "Leave the Torah", "Hide from the kohanim"], "A person could bring an offering to feel close to Hashem and to say thank you."],
      [1, "What did people sprinkle on every grain and meal offering?", "Salt", ["Sugar", "Pepper", "Honey"], "Salt was a lasting sign of Hashem's covenant."],
      [2, "What is the Hebrew word for an offering, meaning 'to come close'?", "Korban", ["Shofar", "Sukkah", "Matzah"], "Korban comes from the root karov, meaning near or close."],
      [3, "Which book of the Torah is the third book, starting with this parsha?", "Vayikra", ["Bereshit", "Shemot", "Devarim"], "Vayikra is the middle book of the Five Books of Moshe."]
    ],
    tzav: [
      [1, "What stayed burning on the mizbeach, the altar?", "A fire", ["A bowl of water", "A rainbow", "A pile of snow"], "The fire on the altar was kept going. It was not put out."],
      [2, "The kohanim come from whose family?", "Aharon's family", ["Pharaoh's family", "Bilam's family", "Esav's family"], "The kohanim are from Aharon and his sons."],
      [3, "A korban, an offering, can be a way to say what?", "Thank you", ["Goodbye forever", "I will not come back", "I forgot the mitzvah"], "Some offerings were a way to say thank you to Hashem."],
      [1, "What special thank-you offering is called a todah?", "Thanksgiving offering", ["Flood offering", "Travel offering", "Dream offering"], "People brought a todah after staying safe on a journey or getting better."],
      [2, "How many days were Aharon and his sons prepared to begin serving in the Mishkan?", "Seven days", ["One day", "Thirty days", "Forty days"], "They trained carefully for seven days before beginning."],
      [3, "What does the word Tzav mean?", "Command (with encouragement)", ["Sleep", "Sing", "Count"], "Hashem encourages Aharon and his sons to serve with care."]
    ],
    shmini: [
      [1, "A kosher land animal must do which two things?", "Chew its cud and have split hooves", ["Fly and swim", "Have fins and live in a tree", "Roar and have a mane"], "The Torah says a kosher land animal chews its cud and has split hooves."],
      [2, "Why is a pig not kosher?", "It has split hooves but does not chew its cud", ["It is too small", "It lives by water", "It has fins"], "Both signs are needed. A pig has only one of them."],
      [3, "A kosher fish needs what?", "Fins and scales", ["Legs and fur", "A shell only", "Wings"], "Fish that have fins and scales are kosher."],
      [1, "In Shmini, who began the service of the Mishkan?", "Aharon", ["Pharaoh", "Bilam", "Korach"], "Aharon began to serve as kohen gadol in the Mishkan."],
      [2, "Which of these is a kosher land animal (chews cud AND split hooves)?", "A cow", ["A camel", "A pig", "A rabbit"], "Cows, sheep, and goats have both kosher signs."],
      [3, "What does the name Shmini mean?", "Eighth", ["First", "Seventh", "Twelfth"], "It is the eighth day, when the Mishkan service officially began."]
    ],
    tazria: [
      [1, "On which day does the Torah say a baby boy has a brit milah?", "The eighth day", ["The first day", "The thirtieth day", "The day he turns three"], "The Torah says the brit milah is on the eighth day."],
      [2, "If someone had a mark on the skin, who examined it?", "A kohen", ["A king of Egypt", "A hunter", "A sailor"], "The kohen examined the mark and told the person what to do."],
      [3, "The rules about a skin mark were there so the camp could do what?", "Stay cared for and know when someone was well", ["Forget the person", "Send every person away forever", "Close the Mishkan"], "The kohen checked the mark so people knew when it was time to return."],
      [1, "Who checks a white mark on clothing too?", "A kohen", ["A baker", "A sailor", "A king"], "The kohen carefully looked after the camp's health and purity."],
      [2, "What Jewish lesson do our Sages teach about careful speech in Tazria?", "Use kind words and avoid gossip (lashon hara)", ["Shout loudly", "Never greet friends", "Tell silly rumors"], "Our words have power to build up or hurt."],
      [3, "When a baby boy is eight days old, his family celebrates a special covenant called what?", "Brit milah", ["Bar mitzvah", "Havdalah", "Kiddush"], "Friends and family gather with joy for a brit milah."]
    ],
    metzora: [
      [1, "When the kohen said a person was well, what could that person do?", "Rejoin the camp", ["Leave the Torah", "Become the king", "Stay outside forever"], "When the person was well, the kohen said they could come back."],
      [2, "The kohen also checked marks on what?", "A house", ["A cloud", "A rainbow", "The sea"], "Sometimes a mark showed up on a house, and the kohen checked that too."],
      [3, "What is the happy idea in Metzora?", "People can heal and come back", ["People must hide", "Houses can never be used", "The camp stays closed"], "Healing is possible. A person who is well returns to the community."],
      [1, "What two little birds were brought when someone healed?", "Two kosher birds", ["Two lions", "Two camels", "Two whales"], "One bird flew free into the open sky to celebrate a fresh start."],
      [2, "What cedar branch and red string reminded the healed person to stay humble?", "Cedar wood, hyssop, and crimson thread", ["Gold crowns", "Heavy stones", "Salt and pepper"], "Tall cedar and tiny hyssop remind us to be humble."],
      [3, "How did the community help someone returning after healing?", "Welcomed them warmly back home", ["Closed the gates", "Ignored them", "Sent them to Egypt"], "Community means caring for one another."]
    ],
    "achrei-mot": [
      [1, "Which holy day is the main day in Achrei Mot?", "Yom Kippur", ["Purim", "Chanukah", "Pesach only"], "Achrei Mot teaches about Yom Kippur, the day of coming close to Hashem."],
      [2, "On Yom Kippur, what do we try to do?", "Say sorry and start fresh", ["Build a sukkah", "Read the Esther story only", "Plant a new field"], "Yom Kippur is a day to say sorry and begin again."],
      [3, "Who did the special service on that day?", "The kohen gadol", ["Pharaoh", "A spy", "The king of Moav"], "The kohen gadol served in a special way on Yom Kippur."],
      [1, "What color clothes did the Kohen Gadol wear inside the Holy of Holies on Yom Kippur?", "Simple white linen", ["Heavy purple velvet", "Bright red armor", "Green wool"], "White symbolizes purity and a fresh clean start."],
      [2, "On Yom Kippur, which special Torah reading do we hear in synagogue?", "Achrei Mot", ["Noach", "Vayigash", "Pekudei"], "We read about the Yom Kippur service from Achrei Mot."],
      [3, "What sweet prayer do we say before Yom Kippur to forgive each other?", "Saying 'I'm sorry' and forgiving from the heart", ["Forgetting our friends", "Keeping grudges", "Never talking again"], "Peace with people prepares us for Yom Kippur."]
    ],
    kedoshim: [
      [1, "Which famous words are in Kedoshim?", "Love your neighbor as yourself", ["Build a tall tower", "Forget the stranger", "Hunt every day"], "The Torah says, love your neighbor as yourself."],
      [2, "What does Kedoshim mean?", "Holy ones", ["Hunters", "Sailors", "Builders only"], "Hashem says the people should be holy."],
      [3, "Kedoshim says weights in the market must be what?", "Honest", ["Hidden", "Extra heavy on purpose", "Different every hour"], "Use honest weights and honest measures. Do not cheat."],
      [1, "Who does Kedoshim remind us to stand up and show respect for?", "Older people and grandparents", ["Only kings", "Only rich merchants", "Only loud speakers"], "Respecting elders brings honor to everyone."],
      [2, "When farmers harvested a field, what did Kedoshim tell them to leave at the corners?", "Grain for people who are hungry (pe'ah)", ["Nothing at all", "Only rocks", "Water bottles"], "Sharing food with those in need is a mitzvah of holiness."],
      [3, "What does Kedoshim tell us about respecting mom and dad?", "Honor and respect your mother and father", ["Ignore them", "Only listen on Shabbat", "Never thank them"], "Kedoshim begins with honoring parents and keeping Shabbat."]
    ],
    emor: [
      [1, "Emor lists the special days of the year. A sukkah belongs to which holiday?", "Sukkot", ["Purim", "Chanukah", "Shavuot only"], "On Sukkot we sit in a sukkah. Emor lists that holiday."],
      [2, "Emor says the sukkah helps us remember what?", "Hashem brought the people out of Egypt", ["Yom Kippur", "A market day", "Shabbat only"], "Emor says the people should know that Hashem brought them out of Egypt and had them live in sukkot."],
      [3, "Emor teaches that the holidays are days to do what?", "Come close to Hashem together", ["Forget the calendar", "Work extra hours", "Stay silent all year"], "The holidays are meeting times with Hashem."],
      [1, "Which four plants for Sukkot are named in Parashat Emor?", "Etrog, lulav, hadas (myrtle), and aravah (willow)", ["Apple, pear, grape, fig", "Wheat, barley, olive, date", "Rose, tulip, daisy, pine"], "We hold these four species together on Sukkot."],
      [2, "Which holiday in Emor tells us to count seven weeks (49 days) from Pesach?", "Shavuot", ["Purim", "Chanukah", "Rosh Hashanah"], "Counting the Omer connects freedom (Pesach) to Torah (Shavuot)."],
      [3, "What holiday in Emor is celebrated with the sound of a shofar?", "Rosh Hashanah", ["Purim", "Pesach", "Tu BiShvat"], "Emor describes the first day of the seventh month as a day of shofar blasts."]
    ],
    behar: [
      [1, "In the seventh year, what does the land do?", "It rests", ["It is sold to Egypt", "It is planted day and night", "It becomes a sea"], "The seventh year is shmita. The land rests."],
      [2, "What is the fiftieth year called?", "Yovel", ["Pesach", "Purim", "Chanukah"], "After seven groups of years, the fiftieth year is the Yovel."],
      [3, "Behar teaches the land really belongs to whom?", "Hashem", ["Pharaoh", "The highest bidder only", "No one, so rules do not matter"], "The land is Hashem's. We use it with care and let it rest."],
      [1, "On which mountain did Hashem teach Moshe the laws of Shmita?", "Mount Sinai", ["Mount Carmel", "Mount Hermon", "Mount of Olives"], "Behar means 'on the mountain' — Mount Sinai!"],
      [2, "During Shmita, who is welcome to eat fruit growing in the resting fields?", "Everyone, including neighbors and animals", ["Only the king", "Nobody at all", "Only sailors"], "Shmita teaches kindness and sharing."],
      [3, "What instrument was blown on Yom Kippur of the Yovel (fiftieth) year?", "A shofar", ["A flute", "A drum", "A harp"], "The shofar announced freedom and a fresh start across the land."]
    ],
    bechukotai: [
      [1, "If the people follow Hashem, Bechukotai says the rain will come how?", "In its right time", ["Never", "Only at night once a year", "As snow in the desert every day"], "One blessing is rain at the right time, so the land can grow food."],
      [2, "The blessings in this parsha are for people who do what?", "Follow Hashem's ways", ["Forget the mitzvot", "Leave the land empty of kindness", "Ignore Shabbat"], "Hashem promises care and blessing when the people walk in the mitzvot."],
      [3, "A land that gets rain in its time can grow what?", "Food", ["Only stones", "Salt", "Nothing at all"], "Rain in its time helps the fields grow food for the people."],
      [1, "What peaceful blessing does Bechukotai promise?", "Peace in the land and restful sleep", ["Endless storms", "No gardens", "Lost keys"], "Shalom is one of the greatest blessings in the Torah."],
      [2, "Which book of the Torah finishes with Parashat Bechukotai?", "Vayikra", ["Bereshit", "Shemot", "Devarim"], "When we finish Vayikra we say: Chazak, chazak, venitchazek!"],
      [3, "According to Rashi, what does 'walking in Hashem's ways' mean at the start of Bechukotai?", "Working hard to learn Torah", ["Running laps around Sinai", "Building boats", "Counting clouds"], "Learning Torah brings blessings and kindness."]
    ],
    bamidbar: [
      [1, "What does Bamidbar mean?", "In the desert", ["By the sea", "On the mountain", "In Egypt"], "Bamidbar means in the desert. That is where the people were camped."],
      [2, "What did Moshe do with the people in this parsha?", "He counted them", ["He sent them back to Egypt", "He built boats", "He closed the camp"], "Hashem told Moshe to count the people."],
      [3, "How did the families camp?", "Around the Mishkan, each group with its flag", ["In one long line with no order", "Inside the Aron", "Far from the Mishkan, with no flags"], "The camps sat around the Mishkan. Each group had its own flag."],
      [1, "Which building stood right in the center of the camp?", "The Mishkan", ["Pharaoh's palace", "A tall tower", "A lighthouse"], "Every tribe camped facing the Mishkan in the middle."],
      [2, "How many sides of the Mishkan did the tribes camp around?", "Four sides (three tribes on each side)", ["One side", "Two sides", "Ten sides"], "North, south, east, and west each had three tribes."],
      [3, "Which special tribe camped closest around the Mishkan to care for it?", "The Levites (Levi)", ["Dan", "Gad", "Asher"], "The Levites took apart, carried, and set up the Mishkan."]
    ],
    nasso: [
      [1, "The Birkat Kohanim begins with which words?", "May Hashem bless you and keep you", ["Go back to Egypt", "Build a golden calf", "Forget your neighbor"], "The kohanim say, May Hashem bless you and keep you."],
      [2, "Who says this blessing?", "The kohanim", ["Pharaoh", "Bilam", "The spies"], "Hashem told the kohanim to bless the people with these words."],
      [3, "The blessing asks Hashem to do what?", "Bless the people and give them peace", ["Send them away", "Hide from them", "Make them forget the Torah"], "The priestly blessing ends by asking Hashem for peace."],
      [1, "What wonderful gift did the leaders of all twelve tribes bring to celebrate the Mishkan?", "Matching silver and gold gifts", ["Wooden boats", "Bricks of straw", "Only feathers"], "Even though they were different tribes, every leader gave the same gift."],
      [2, "What is the longest parsha in the entire Torah (176 verses)?", "Nasso", ["Noach", "Vayelech", "Ha'azinu"], "Nasso has 176 verses, the most of any weekly portion!"],
      [3, "What does the last word of the Birkat Kohanim bless us with?", "Shalom (peace)", ["Gold", "Snow", "Crowns"], "Peace is the best vessel to hold every blessing."]
    ],
    behaalotecha: [
      [1, "What did Aharon light in this parsha?", "The menorah", ["A bonfire on the sea", "Pharaoh's palace", "A rainbow"], "Aharon lit the lamps of the menorah."],
      [2, "What showed the people when to travel?", "The cloud, and the silver trumpets", ["A talking donkey", "The moon only", "Birds"], "When the cloud lifted, they traveled. The trumpets called them too."],
      [3, "The cloud resting on the Mishkan meant what?", "Hashem was with the people", ["It was time to go back to Egypt", "The Mishkan was empty", "Shabbat was canceled"], "The cloud was a sign that Hashem's presence was there."],
      [1, "How many silver trumpets did Hashem tell Moshe to make?", "Two", ["Seven", "Twelve", "One"], "The two trumpets called the people together and signaled journeys."],
      [2, "What special 'second chance' holiday appears in Beha'alotcha for people who couldn't bring the Pesach offering on time?", "Pesach Sheni", ["Purim Katan", "Tu BiShvat", "Shmini Atzeret"], "Pesach Sheni teaches it's never too late to do a mitzvah!"],
      [3, "What special quality is Moshe praised for in Beha'alotcha?", "Being very humble", ["Being the loudest speaker", "Owning the most gold", "Being the fastest runner"], "True leaders care kindly about everyone."]
    ],
    shlach: [
      [1, "How many spies went to see the land?", "Twelve", ["Two", "Seven", "Forty"], "Moshe sent twelve spies, one from each tribe."],
      [2, "Which two spies trusted Hashem?", "Yehoshua and Calev", ["Bilam and Balak", "Korach and Datan", "Pharaoh and his helper"], "Yehoshua and Calev said, Hashem can bring us into the land."],
      [3, "What huge fruit did the spies carry back?", "Grapes", ["Olives the size of a house", "A pumpkin", "Apples from Sinai"], "They carried a cluster of grapes so big that two people held the pole."],
      [1, "Which mitzvah of fringes on four-cornered clothes appears at the end of Sh'lach?", "Tzitzit", ["Shofar", "Sukkah", "Matzah"], "Tzitzit help us remember all of Hashem's mitzvot."],
      [2, "What mitzvah when baking bread is also taught in Sh'lach?", "Separating challah", ["Blowing a trumpet", "Planting olives", "Reading Megillah"], "We still take a small piece of dough (challah) with a blessing!"],
      [3, "What other fruits besides grapes did the spies bring back from the land?", "Pomegranates and figs", ["Bananas and pineapples", "Apples and pears", "Strawberries and plums"], "The land was full of sweet, rich fruit."]
    ],
    korach: [
      [1, "What did Korach do?", "He argued with Moshe about who should lead", ["He built the ark", "He blessed the people", "He lit the menorah"], "Korach argued with Moshe and Aharon about leadership."],
      [2, "What happened to Aharon's staff?", "It sprouted flowers and almonds", ["It sank in the sea", "It broke", "It became a trumpet"], "Aharon's staff budded, flowered, and grew almonds. That showed Hashem had chosen him."],
      [3, "The almonds on Aharon's staff showed what?", "Hashem chose Aharon to serve as kohen", ["Korach should be king", "The people should stop Shabbat", "The staff was only a walking stick"], "Hashem made Aharon's staff blossom so everyone could see his choice."],
      [1, "How many staffs were placed overnight inside the Tent of Meeting?", "Twelve (one for each tribe)", ["Two", "Seven", "One"], "Only Aharon's staff bloomed by the next morning."],
      [2, "What important lesson does Korach teach us about arguments?", "Don't start unfair fights — seek peace and kindness", ["Argue louder to win", "Never share your toys", "Ignore wise leaders"], "Our Sages teach we should disagree gently for the sake of learning."],
      [3, "Whose name was written on the staff representing the tribe of Levi?", "Aharon", ["Korach", "Bilam", "Pharaoh"], "Hashem clearly showed that Aharon was chosen to serve."]
    ],
    chukat: [
      [1, "Our Sages teach that a special well traveled with the people. In whose merit?", "Miriam", ["Pharaoh", "Bilam", "Esav"], "Our Sages teach that a well of water went with the people in Miriam's merit. The Torah tells us that after Miriam died, the people had no water."],
      [2, "What did Hashem tell Moshe to do at the rock?", "Speak to the rock", ["Hit the sea", "Build a new ark", "Leave the people"], "Hashem told Moshe to speak to the rock so it would give water."],
      [3, "Water from the rock was there so the people could do what?", "Drink", ["Build a boat", "Fill the Aron", "Put out the menorah forever"], "The people and their animals needed water to drink."],
      [1, "What rare animal is discussed at the start of Chukat?", "The red heifer (parah adumah)", ["A white camel", "A golden lion", "A blue bird"], "Its laws are called a chok — a mitzvah we trust Hashem for."],
      [2, "What did the people do when they finally reached the well of Be'er?", "They sang a joyful song to thank Hashem", ["They went back to Egypt", "They broke their cups", "They walked away"], "They sang, Spring up, O well!"],
      [3, "Who peacefully passed away on Mount Hor during Parashat Chukat?", "Aharon", ["Yosef", "Avraham", "Noach"], "Aharon's son Elazar became the next Kohen Gadol."]
    ],
    balak: [
      [1, "Who spoke to Bilam on the road?", "His donkey", ["A camel", "Pharaoh", "A spy"], "Hashem opened the donkey's mouth, and she spoke to Bilam."],
      [2, "What did Balak want Bilam to say about the people?", "Unkind words", ["A blessing only", "The Ten Commandments", "A bedtime song"], "Balak wanted Bilam to speak against the people of Israel."],
      [3, "What did Bilam say instead?", "How good are your tents, Yaakov", ["Go back to Egypt", "The tents are empty", "Forget the Torah"], "Hashem put a blessing in Bilam's mouth: How good are your tents, Yaakov."],
      [1, "Who was Balak?", "The king of Moav", ["A Jewish judge", "A baker in Egypt", "Moshe's cousin"], "King Balak hired Bilam, but Hashem turned every curse into blessing."],
      [2, "How many times did Bilam try to speak against the people, and instead bless them?", "Three times", ["One time", "Seven times", "Ten times"], "Every time Bilam opened his mouth, Hashem put blessings in it!"],
      [3, "Where do we still say Bilam's blessing 'Mah Tovu' today?", "When entering a synagogue for prayer", ["Before bedtime only", "When baking challah", "At Havdalah"], "Mah Tovu means: How good are your tents, O Yaakov!"]
    ],
    pinchas: [
      [1, "What did the daughters of Tzelofechad ask for?", "A share of the land for their family", ["A golden calf", "A ship", "To be spies"], "Their father had died, and they asked for the family's share of the land."],
      [2, "What did Hashem answer them?", "Yes. They should receive a share", ["No. Go away", "Only a king can own land", "Ask again in Egypt"], "Hashem told Moshe that the daughters were right and should get a share."],
      [3, "Who did Hashem choose to lead after Moshe?", "Yehoshua", ["Bilam", "Korach", "Balak"], "Hashem told Moshe to place his hands on Yehoshua, the next leader."],
      [1, "How many daughters of Tzelofechad came forward to speak to Moshe?", "Five", ["Two", "Three", "Seven"], "Machlah, Noah, Choglah, Milcah, and Tirtzah spoke wisely and respectfully."],
      [2, "What did Hashem give Pinchas for standing up to protect the camp?", "A covenant of peace", ["A golden boat", "A palace in Egypt", "A flock of camels"], "Hashem rewarded Pinchas with peace."],
      [3, "Which calendar of holidays and Shabbat offerings is reviewed near the end of Pinchas?", "Shabbat, Rosh Chodesh, and all the yearly festivals", ["Only Purim", "Only Chanukah", "Only birthdays"], "Pinchas reminds us of the special times throughout the Jewish year."]
    ],
    matot: [
      [1, "Reuven and Gad wanted to live on which side of the Jordan?", "The east side", ["Across the sea", "In Egypt", "On a mountain in Sinai"], "They had many animals and asked to settle east of the Jordan."],
      [2, "What did they promise the other tribes?", "We will help you get your land first", ["We will not help", "We will go back to Egypt", "We will hide"], "They promised to go and help the others before they settled down."],
      [3, "Matot teaches that when you make a promise you should do what?", "Keep your word", ["Forget it", "Change it in secret", "Let someone else worry"], "They made a promise to help, and they were expected to keep it."],
      [1, "Which half-tribe joined Reuven and Gad east of the Jordan?", "Half of Menashe", ["Dan", "Yehuda", "Binyamin"], "Reuven, Gad, and half of Menashe settled there."],
      [2, "What did Reuven and Gad build first for their families and flocks?", "Pens for their sheep and safe homes for their children", ["Giant towers", "Golden boats", "Market stalls"], "Moshe reminded them to put children and people first!"],
      [3, "What does Matot mean?", "Tribes (or staffs)", ["Journeys", "Judges", "Songs"], "Moshe spoke to the leaders of the tribes."]
    ],
    masei: [
      [1, "What does Masei mean?", "Journeys", ["Songs", "Judges", "Gates"], "Masei means the journeys of the people."],
      [2, "How many stops does the Torah list on the way?", "42", ["7", "10", "12"], "The Torah lists 42 places where the people camped."],
      [3, "A city of refuge was a place to do what?", "Be safe and get a fair hearing after an accident", ["Hide from Shabbat", "Store the manna", "Crown a king"], "If someone hurt a person by accident, the city kept them safe while the case was heard fairly."],
      [1, "How many cities of refuge (arei miklat) did the Torah command?", "Six", ["Two", "Ten", "Twelve"], "Three on the east side and three on the west side of the Jordan."],
      [2, "Which book of the Torah finishes with Parashat Masei?", "Bamidbar", ["Bereshit", "Shemot", "Vayikra"], "Finishing Bamidbar brings us right to the border of the land!"],
      [3, "Why did the Torah list all 42 stops, even hard ones?", "To remember how Hashem stayed with the people every step of the way", ["To make a long list", "To test spelling", "To forget the desert"], "Looking back helps us feel thankful for our journey."]
    ],
    devarim: [
      [1, "What does Devarim mean?", "Words", ["Journeys", "Holy ones", "In the desert"], "Devarim means words. These are the words Moshe spoke."],
      [2, "What did Moshe do in this parsha?", "He retold the story of the journey", ["He built a new ark", "He met Pharaoh again", "He counted the stars"], "Moshe began to retell what the people had lived through."],
      [3, "Devarim is which book of the Torah?", "The fifth book", ["The first book", "The second book", "A book of the Prophets"], "Devarim is the fifth and last book of the Torah."],
      [1, "What kind of judges did Moshe remind the people to pick?", "Wise, understanding, and honest leaders", ["Loudest singers", "Fastest runners", "Richest kings"], "Good judges listen carefully to everyone equally."],
      [2, "Which Shabbat of the year do we always read Parashat Devarim?", "Shabbat Chazon, right before Tisha B'Av", ["Shabbat Chanukah", "Purim Shabbat", "Shavuot"], "The calendar connects Devarim to remembering Jerusalem."],
      [3, "How did Moshe describe the number of Jewish people in Devarim?", "As many as the stars in the sky", ["As few as three tents", "Less than twelve", "Only one family"], "Hashem's promise to Avraham came true!"]
    ],
    vaetchanan: [
      [1, "What does the word Shema tell us to do?", "Listen", ["Run", "Build", "Forget"], "Shema means listen, or hear. Shema Yisrael, listen Israel."],
      [2, "Which commandments are said again in Vaetchanan?", "The Ten Commandments", ["Only the rules of the ark", "The list of 42 stops", "The names of the spies only"], "Moshe repeats the Ten Commandments for the people."],
      [3, "The Shema says to love Hashem with what?", "All your heart", ["Only your gold", "A loud drum", "Half a heart"], "Love Hashem with all your heart, all your soul, and all your might."],
      [1, "Which small scroll on our doorway comes from the Shema in Vaetchanan?", "A mezuzah", ["A dreidel", "A shofar", "A menorah"], "We write the words on the doorposts of our homes and gates."],
      [2, "What does the Shema tell parents to do with Torah words?", "Teach them to their children every day", ["Hide them in a cave", "Read them only once a year", "Keep them a secret"], "Torah is shared from parents to kids across generations."],
      [3, "Which Shabbat right after Tisha B'Av is always Parashat Vaetchanan?", "Shabbat Nachamu (Shabbat of Comfort)", ["Shabbat Shuvah", "Shabbat Hagadol", "Shabbat Chanukah"], "Nachamu means 'be comforted' — hopeful words from Isaiah."]
    ],
    eikev: [
      [1, "What does Eikev say to do after you eat and feel full?", "Thank Hashem", ["Forget the meal", "Leave the table sadly", "Hide the food"], "When you have eaten and are full, thank Hashem for the good land."],
      [2, "The seven kinds of food in the land include which sweet one?", "Honey", ["Salt", "Water only", "Sand"], "The special foods include wheat, barley, grapes, figs, pomegranates, olives, and honey."],
      [3, "Eikev says Hashem cared for the people in the desert by giving what?", "Food and clothes that did not wear out", ["A palace", "Ships", "A map of Egypt"], "Their clothes did not wear out, and they had manna to eat."],
      [1, "What blessing after eating a meal comes from Parashat Eikev?", "Birkat HaMazon (Grace After Meals)", ["Kiddush", "Havdalah", "Kol Nidrei"], "Saying thank you after meals is a mitzvah right from the Torah!"],
      [2, "Which two grains begin the list of the seven special species (Shivat HaMinim)?", "Wheat and barley", ["Corn and rice", "Oats and rye", "Beans and peas"], "Wheat, barley, grapes, figs, pomegranates, olives, and date honey!"],
      [3, "What did Moshe carve and place inside the Aron after coming down from Sinai?", "The second set of tablets", ["A silver flute", "A basket of figs", "A bronze mirror"], "The Aron held the tablets safely with the people."]
    ],
    reeh: [
      [1, "What does Re'eh mean?", "See", ["Hear", "Journey", "Count"], "Re'eh means see. Moshe says, see, I set before you a blessing and a curse."],
      [2, "What does Moshe set before the people at the start of Re'eh?", "A blessing and a curse", ["Only a curse", "A map of the sea", "A golden calf"], "Re'eh says, See, I set before you a blessing and a curse."],
      [3, "Which holiday of booths is named among the festivals?", "Sukkot", ["Purim", "Chanukah", "A new holiday with no name"], "Re'eh tells about Pesach, Shavuot, and Sukkot."],
      [1, "What important mitzvah does Re'eh teach about helping someone in need?", "Open your hand generously (give tzedakah)", ["Close your door", "Walk away", "Keep everything locked"], "Give tzedakah with a happy, generous heart."],
      [2, "Which food signs are reviewed again in Re'eh?", "Kosher animals, fish, and birds", ["Only soup recipes", "How to bake cakes", "How to salt fish"], "Re'eh reminds us which foods are kosher."],
      [3, "Re'eh teaches us to rejoice on holidays with whom?", "Our family AND neighbors who need company or help", ["Nobody else", "Only kings", "Only travelers"], "Everyone should feel joyful and included on a holiday."]
    ],
    shoftim: [
      [1, "What does Shoftim mean?", "Judges", ["Songs", "Tents", "Clouds"], "Shoftim means judges."],
      [2, "What must a judge do?", "Be fair", ["Help only friends", "Take gifts to change the answer", "Ignore the case"], "A judge must not twist justice. Pursue what is fair."],
      [3, "A king of Israel must write for himself what?", "A copy of the Torah", ["A book of wars only", "Pharaoh's laws", "A list of ships"], "The king writes his own copy of the Torah and reads it all his life."],
      [1, "Complete the famous line from Shoftim: Justice, justice shall you ___.", "Pursue", ["Forget", "Hide", "Sell"], "Tzedek, tzedek tirdof — always chase what is fair and right!"],
      [2, "What does Shoftim say about fruit trees?", "Do not waste or destroy fruit trees (bal tashchit)", ["Cut down every tree", "Only grow stones", "Hide all apples"], "Caring for nature and not wasting things is a Torah mitzvah."],
      [3, "What does the phrase 'bal tashchit' remind us to do?", "Take care of things and don't waste them", ["Break toys quickly", "Throw food away", "Leave lights on"], "We protect the trees, water, and world Hashem gave us."]
    ],
    "ki-teitzei": [
      [1, "If you see something your neighbor lost, what should you do?", "Return it", ["Keep it", "Hide it", "Sell it"], "The Torah says to return a lost animal or a lost object."],
      [2, "If you see your neighbor's animal fallen on the road, what should you do?", "Help it get up", ["Walk away", "Add more weight", "Send it to the sea"], "Ki Teitzei says not to hide from an animal that has fallen on the road. Help it up."],
      [3, "Ki Teitzei is full of mitzvot about what?", "Everyday kindness and fairness", ["Building the ark", "The ten plagues", "The dreams of Pharaoh"], "This parsha teaches many everyday ways to be fair and kind."],
      [1, "Why does Ki Teitzei say to build a guard rail (ma'akeh) around a flat roof?", "To keep people safe", ["To dry laundry", "To hide toys", "To catch birds"], "Safety at home is a Torah mitzvah!"],
      [2, "What kind rule does Ki Teitzei give about a mother bird and her chicks?", "Send the mother bird away gently first (shiluach haken)", ["Take the mother and eggs together", "Climb the tree loudly", "Paint the nest"], "The Torah cares about kindness to animals too."],
      [3, "Which parsha has the MOST mitzvot of any weekly portion (74 mitzvot)?", "Ki Teitzei", ["Noach", "Vayechi", "Ha'azinu"], "Ki Teitzei teaches 74 mitzvot about everyday life."]
    ],
    "ki-tavo": [
      [1, "What are bikkurim?", "The first fruits, brought in a basket", ["The last snow", "A kind of drum", "A lost sheep"], "Farmers put the first fruits in a basket and brought them to Hashem."],
      [2, "When they brought the basket, what did they say?", "Thank you to Hashem for the land", ["We want to go back to Egypt", "The land is empty", "We forgot the story"], "They told the story of the family and thanked Hashem for the land and the fruit."],
      [3, "The first fruits came from what?", "The land Hashem gave them", ["The sea only", "Egypt's palace", "The ark"], "The fruit grew in the land, and the first of it was a gift of thanks."],
      [1, "How did farmers bring bikkurim to Jerusalem?", "Happily in a parade with music and songs", ["Secretly in the dark", "Sadly and alone", "By throwing them in a river"], "Bringing first fruits was a joyful celebration of gratitude."],
      [2, "Which holiday Seder uses the short family story from Ki Tavo ('My father was a wandering Aramean...')?", "Pesach", ["Purim", "Chanukah", "Shavuot"], "The Haggadah tells the Exodus story using verses from Ki Tavo!"],
      [3, "What does Ki Tavo teach us to feel when good things happen?", "Joy and gratitude (hakarat hatov)", ["Grumpiness", "Forgetting Hashem", "Staying quiet"], "Saying thank you brings even more joy."]
    ],
    nitzavim: [
      [1, "What does Nitzavim mean?", "Standing", ["Running", "Sleeping", "Sailing"], "Nitzavim means you are standing. The people stood together."],
      [2, "Who stood there with the grown-ups?", "The children too", ["Only the king", "Only Moshe", "No one else"], "Moshe said everyone stood there, from the leaders to the small children."],
      [3, "The Torah is described as what?", "Close to you, not too hard and far away", ["Hidden across the sea where no one can reach it", "Only for angels", "Too heavy to learn"], "The Torah is not in heaven or across the sea. It is very close to you."],
      [1, "What big choice does Moshe invite the people to make in Nitzavim?", "Choose life and goodness", ["Choose to forget Torah", "Choose to go back to Egypt", "Choose to stop listening"], "Moshe encourages everyone to choose good ways."],
      [2, "When do we always read Parashat Nitzavim?", "Right before Rosh Hashanah", ["Right before Pesach", "During Chanukah", "On Purim"], "Nitzavim gets us ready to start a fresh, sweet new year."],
      [3, "According to Nitzavim, where is the Torah?", "Very close to you — in your mouth and heart", ["Locked on the moon", "At the bottom of the sea", "Only in a palace"], "Everyone — even young children — can live Torah!"]
    ],
    vayelech: [
      [1, "How old was Moshe in Vayelech?", "120", ["40", "70", "10"], "Moshe said, I am 120 years old today."],
      [2, "Who would lead the people next?", "Yehoshua", ["Bilam", "Korach", "Pharaoh"], "Yehoshua would go with the people into the land."],
      [3, "What did Moshe write?", "The Torah", ["A letter to Pharaoh", "A book of ships", "The dreams of Yosef only"], "Moshe wrote this Torah and gave it to the people to keep and read."],
      [1, "What encouraging words did Moshe tell Yehoshua and the people?", "Be strong and brave (chazak v'ematz)", ["Be afraid and hide", "Go back to Egypt", "Stop learning"], "Hashem would go right beside them into the land."],
      [2, "In Hakhel, how often did ALL the people — men, women, and children — gather after Sukkot to hear Torah?", "Every seven years (after Shmita)", ["Once a century", "Never", "Every Tuesday"], "Even little children came to listen and learn together!"],
      [3, "What does Vayelech mean?", "And he went", ["And he slept", "And he painted", "And he rested"], "Moshe went out to speak warmly to all the people."]
    ],
    haazinu: [
      [1, "What does Ha'azinu mean?", "Listen", ["Build", "Count", "Journey"], "Ha'azinu means listen. Moshe called heaven and earth to listen."],
      [2, "What did Moshe teach the people in this parsha?", "A song", ["A new map of Egypt", "How to build an ark", "The names of the cows"], "Moshe spoke a song so the people would remember Hashem's care."],
      [3, "Who did Moshe call to listen to the song?", "The heavens and the earth", ["Only Pharaoh", "Only the fish", "Only the spies"], "He said, listen, heavens, and let the earth hear."],
      [1, "What does Moshe compare his Torah words to in Ha'azinu?", "Gentle rain and morning dew on fresh grass", ["Heavy rocks", "Cold ice", "Loud thunder only"], "Torah helps our hearts grow just like rain helps grass grow."],
      [2, "What kind image describes Hashem caring for the people like a parent bird?", "An eagle watching over its young", ["A fish swimming away", "A wolf howling", "A turtle hiding"], "The eagle carries its little ones safely on its wings."],
      [3, "Which mountain did Hashem tell Moshe to climb at the end of Ha'azinu to see the land?", "Mount Nevo", ["Mount Sinai", "Mount Carmel", "Mount Hermon"], "From the top of Mount Nevo, Moshe saw the whole beautiful land."]
    ],
    "vzot-haberachah": [
      [1, "When do we read V'Zot HaBerachah?", "On Simchat Torah", ["On Purim", "On Tisha B'Av", "On Shmini Atzeret Shabbat"], "In the diaspora, V'Zot HaBerachah is read on Simchat Torah, the day after Shmini Atzeret. The Shabbat reading is the holiday portion in Devarim."],
      [2, "What did Moshe do for the tribes in this parsha?", "He blessed them", ["He sent them back to Egypt", "He counted only the animals", "He closed the book forever"], "Moshe blessed the tribes. We read this on Simchat Torah, the day after Shmini Atzeret."],
      [3, "What did Moshe see at the end?", "The land, from far away", ["The sea splitting again", "A new golden calf", "Egypt's palace"], "Hashem showed Moshe the land. We read this on Simchat Torah, then start the Torah again."],
      [1, "What does V'Zot HaBerachah mean?", "And this is the blessing", ["And these are the names", "And this is the song", "And He called"], "Moshe's final words to the tribes are warm blessings."],
      [2, "What special Torah portion do we read right AFTER finishing V'Zot HaBerachah on Simchat Torah?", "Bereshit", ["Shemot", "Noach", "Yitro"], "We finish the Torah and immediately start right over at creation!"],
      [3, "Who is honored to finish reading V'Zot HaBerachah on Simchat Torah?", "Chatan Torah", ["Chatan Bereishit", "The king of Moav", "A spy"], "And Chatan Bereishit begins the very first verses of Bereshit!"]
    ],
    "rosh-hashanah": [
      [1, "What do we blow on Rosh Hashanah?", "A shofar", ["A silver trumpet from the Mishkan only", "A drum", "A flute"], "On Rosh Hashanah we hear the shofar."],
      [2, "Rosh Hashanah is the start of what?", "The Jewish year", ["Pesach", "The week of Chanukah", "Shabbat only"], "Rosh Hashanah is the new year. We ask Hashem for a good year."],
      [3, "The sound of the shofar helps us do what?", "Wake up and come close to Hashem", ["Forget the day", "Start a race", "Call the animals"], "The shofar is a wake-up call for the new year."],
      [1, "What sweet food do we dip in honey on Rosh Hashanah?", "Apples", ["Carrots", "Pickles", "Potatoes"], "We wish each other a Shanah Tovah u'Metukah — a good, sweet year!"],
      [2, "What shape is the challah on Rosh Hashanah?", "Round", ["Triangle", "Square", "Star"], "A round challah reminds us of the circle of the new year."],
      [3, "What custom by water lets us toss crumbs to symbolize starting fresh?", "Tashlich", ["Havdalah", "Kiddush", "Hakafot"], "On Rosh Hashanah afternoon we visit flowing water for Tashlich."]
    ],
    "yom-kippur": [
      [1, "Yom Kippur is a day to do what?", "Say sorry and start fresh", ["Build a sukkah", "Read the megillah", "Plant trees only"], "On Yom Kippur we say sorry to Hashem and to people."],
      [2, "A good thing to do before Yom Kippur is what?", "Ask a person you hurt to forgive you", ["Hide from your family", "Forget every promise", "Skip the prayers"], "We try to make up with people, not only say words."],
      [3, "The day is about coming back. Come back to whom?", "Hashem", ["Egypt", "A far mountain with no path", "No one"], "Teshuvah means coming back. Hashem wants us close."],
      [1, "What color do many people wear on Yom Kippur?", "White", ["Black", "Orange", "Purple"], "White reminds us of purity and a clean fresh start."],
      [2, "What final long shofar blast ends Yom Kippur?", "Tekiah gedolah", ["Hallel", "Megillah", "Seder"], "After the final prayer Ne'ilah, one joyful long shofar blast rings out!"],
      [3, "Which book of a prophet riding on a ship and inside a big fish do we read on Yom Kippur afternoon?", "Yonah (Jonah)", ["Esther", "Ruth", "Kohelet"], "Yonah teaches that Hashem always hears us when we say sorry."]
    ],
    sukkot: [
      [1, "On Sukkot, where do we eat and sit?", "In a sukkah", ["In a cave only", "On a boat", "Inside the Aron"], "A sukkah is a hut. We sit there on Sukkot."],
      [2, "Which two plants do we hold with the myrtle and the willow?", "A lulav and an etrog", ["A shofar and a dreidel", "Matzah and maror", "A menorah and a candle only"], "We hold the lulav and the etrog, together with myrtle and willow."],
      [3, "Our Sages teach that the sukkah can remind us of what?", "Clouds of glory that sheltered the people", ["The palace of Pharaoh", "The ark of Noach only", "A market day"], "The Torah says the people lived in sukkot when they left Egypt. Our Sages teach that those sukkot were clouds of glory."],
      [1, "What is the leafy roof of a sukkah called?", "Schach", ["Matzah", "Tallit", "Megillah"], "Schach is made from cut plants, branches, or bamboo."],
      [2, "How many special guests (ushpizin) do we welcome over the seven days of Sukkot?", "Seven (one each night)", ["One", "Three", "Twelve"], "Avraham, Yitzhak, Yaakov, Yosef, Moshe, Aharon, and David!"],
      [3, "On which day of Sukkot do we NOT shake the lulav and etrog?", "Shabbat", ["Sunday", "Tuesday", "Thursday"], "We shake the four species every day of Sukkot except Shabbat."]
    ],
    "shmini-atzeret": [
      [1, "Shmini Atzeret comes at the end of which holiday?", "Sukkot", ["Pesach", "Purim", "Chanukah"], "After the days of Sukkot comes Shmini Atzeret, a special extra day."],
      [2, "On Shmini Atzeret we begin to pray for what?", "Rain", ["Snow in the sukkah", "A new sea", "More frogs"], "We pray for rain in its time, so the land can drink."],
      [3, "In the diaspora, the next day is Simchat Torah. What do we do then?", "Dance with the Torah and start it again", ["Blow the shofar all night", "Build Noach's ark", "Close the Torah for a year"], "On Shmini Atzeret Shabbat the reading is the holiday portion in Devarim. The next day, Simchat Torah, we read V'Zot HaBerachah, dance, and start the Torah again."],
      [1, "What does Shmini mean in Shmini Atzeret?", "Eighth", ["First", "Fourth", "Tenth"], "It is the joyful eighth day right after the seven days of Sukkot."],
      [2, "What special prayer for rain begins on Shmini Atzeret?", "Tefillat Geshem", ["Tefillat Tal", "Kol Nidrei", "Birkat HaMazon"], "Geshem means rain — a blessing for the land to grow food."],
      [3, "On Simchat Torah, how many joyful circles (hakafot) do we dance with the Torah scrolls?", "Seven", ["Two", "Four", "Twelve"], "Everyone — kids included — dances with flags and joy!"]
    ],
    pesach: [
      [1, "What special bread do we eat on Pesach?", "Matzah", ["Challah with raisins only", "Cake", "Bread that rose all day"], "Matzah is flat bread. It reminds us that the people left Egypt quickly."],
      [2, "Pesach remembers what?", "Leaving Egypt", ["Building the Mishkan only", "The rainbow", "The twelve spies"], "On Pesach we tell how Hashem took us out of Egypt."],
      [3, "At the seder we do what?", "Tell the story", ["Stay silent", "Forget the past", "Only count the stars"], "We tell the story so children can hear it and ask questions."],
      [1, "What song of four questions do kids often sing at the Seder?", "Mah Nishtanah", ["Ma'oz Tzur", "Dayenu only", "Adon Olam"], "Mah Nishtanah asks why tonight is different from all other nights!"],
      [2, "How many cups of wine or grape juice do we drink at the Seder?", "Four", ["One", "Three", "Eight"], "Four cups celebrate Hashem's four promises of freedom."],
      [3, "What sweet fruit-and-nut mixture on the Seder plate reminds us of mortar?", "Charoset", ["Maror", "Karpas", "Zeroah"], "Charoset tastes sweet like freedom!"]
    ],
    shavuot: [
      [1, "What do we remember on Shavuot?", "Hashem giving the Torah", ["Noach's rainbow only", "The golden calf", "A harvest of fish"], "Shavuot is the day of the giving of the Torah at Sinai."],
      [2, "Shavuot comes after we count seven weeks from when?", "Pesach", ["Chanukah", "Purim", "Yom Kippur"], "We count seven weeks from Pesach, and then it is Shavuot."],
      [3, "On the first day of Shavuot, the Torah reading is what?", "The Ten Commandments", ["The story of the golden calf only", "A list of ships", "Pharaoh's dream only"], "The Torah reading for the first day of Shavuot is the giving of the Ten Commandments at Sinai."],
      [1, "What kind of food is traditional to eat on Shavuot?", "Dairy foods like cheesecake and blintzes", ["Matzah balls only", "Hamantaschen", "Latkes"], "Milk and honey remind us how sweet the Torah is!"],
      [2, "Which megillah about kindness and loyalty do we read on Shavuot?", "Ruth", ["Esther", "Kohelet", "Eichah"], "Ruth was King David's great-grandmother."],
      [3, "How do many families decorate their homes and synagogues for Shavuot?", "With fresh green plants and flowers", ["With dreidels", "With costumes", "With shofars"], "Midrash tells that Mount Sinai bloomed with flowers when Torah was given."]
    ],
    general: [
      [1, "How many books are in the Torah?", "Five", ["One", "Twelve", "Twenty-four"], "The Torah has five books: Bereshit, Shemot, Vayikra, Bamidbar, and Devarim."],
      [1, "What is the first book of the Torah?", "Bereshit", ["Devarim", "Esther", "Tehillim"], "We start at the very beginning, in Bereshit."],
      [2, "The Torah is written in which language?", "Hebrew", ["English", "Russian", "Greek"], "The holy Torah is written in Hebrew."],
      [2, "How many tribes came from Yaakov's sons?", "Twelve", ["Two", "Seven", "Forty"], "Yaakov had twelve sons, and they became the twelve tribes."],
      [1, "Shabbat is which day?", "The seventh day", ["The first day", "The third day", "A different day each week"], "Shabbat is the seventh day, the day of rest."],
      [2, "How many nights do we light candles on Chanukah?", "Eight", ["One", "Three", "Forty"], "Chanukah lasts eight nights. We add a light each night."],
      [2, "On Purim we read the story of whom?", "Esther", ["Noach", "Bilam", "Pharaoh"], "The megillah tells how Esther helped save the Jewish people."],
      [3, "On Simchat Torah we do what with the Torah?", "Finish it and start it again", ["Close it for a year", "Bury it", "Send it away"], "We read the last parsha, dance, and begin again at Bereshit."],
      [1, "How many weekly parshiyot are in the Torah?", "54", ["12", "30", "100"], "We read all 54 portions over the course of a Jewish year."],
      [1, "What is the second book of the Torah, telling the story of leaving Egypt?", "Shemot", ["Bereshit", "Bamidbar", "Devarim"], "Shemot tells of baby Moshe, the plagues, and the Exodus."],
      [2, "What is the third book of the Torah?", "Vayikra", ["Shemot", "Bamidbar", "Devarim"], "Vayikra teaches about the Mishkan, kosher food, and holiness."],
      [2, "What is the fourth book of the Torah, about the desert journey?", "Bamidbar", ["Bereshit", "Vayikra", "Devarim"], "Bamidbar means in the desert."],
      [2, "What is the fifth and last book of the Torah?", "Devarim", ["Shemot", "Vayikra", "Bamidbar"], "Devarim holds Moshe's final speeches and blessings."],
      [1, "What special sweet braided bread do we eat on Shabbat?", "Challah", ["Matzah", "Cracker", "Bagel"], "We cover two loaves of challah and say Hamotzi."],
      [1, "What ceremony with wine, spices, and a braided candle ends Shabbat?", "Havdalah", ["Kiddush", "Tashlich", "Seder"], "Havdalah welcomes the new week with a sweet smell and warm light."],
      [2, "What is the name of the helper candle on a Chanukah menorah?", "Shamash", ["Lulav", "Schach", "Gragger"], "We use the shamash to light all the other candles."],
      [2, "What three-cornered cookies do we eat on Purim?", "Hamantaschen (oznei haman)", ["Latkes", "Matzah", "Blintzes"], "People fill them with jam, chocolate, or poppy seeds!"],
      [2, "What holiday is the New Year for Trees?", "Tu BiShvat", ["Lag BaOmer", "Purim", "Shavuot"], "On 15 Shevat we celebrate trees and eat fruits of Israel."],
      [3, "What does Tzedakah mean?", "Giving fairly to help people in need", ["Singing a song", "Building a boat", "Lighting a lamp"], "Tzedakah comes from the Hebrew word tzedek, meaning justice."],
      [3, "What does Chesed mean?", "Loving kindness", ["Counting", "Sleeping", "Marching"], "Avraham and Sarah are famous for welcoming guests with chesed."],
      [3, "What does Kibbud Av v'Em mean?", "Honoring your father and mother", ["Reading the Megillah", "Counting the Omer", "Blowing the shofar"], "It is one of the Ten Commandments."],
      [3, "What little box on our doorpost holds the Shema scroll?", "Mezuzah", ["Menorah", "Dreidel", "Challah cover"], "The mezuzah reminds us of Hashem when we enter and leave home."],
      [1, "Which Jewish king wrote many Psalms (Tehillim)?", "King David", ["Pharaoh", "Bilam", "Esav"], "King David was also a shepherd and a wonderful musician."],
      [3, "What special pointer is used so our fingers don't touch the Torah parchment?", "A yad (hand pointer)", ["A spoon", "A pencil", "A feather"], "Yad means hand in Hebrew, and it helps keep the scroll clean."]
    ]
  });

  root.BB_PARSHA_QUESTIONS = questions;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = questions;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
