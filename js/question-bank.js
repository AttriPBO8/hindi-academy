/*
 * QUESTION BANK — Games for All Graders (free preview)
 * ----------------------------------------------------
 * One entry per game, 5 levels per game.
 *
 * Two kinds of level:
 *   qs:  a fixed pool of questions. Each question is
 *        ["Question", "Correct answer", "Wrong 1", "Wrong 2", "Wrong 3"]
 *        or, when the answer depends on the country,
 *        { q: "Question with {country}", by: { ca: [correct, w1, w2, w3], us: [...], uk: [...], au: [...], nz: [...], in: [...] } }
 *   gen: a small function that builds a fresh maths question every time
 *        (new numbers on every attempt). It returns { q, a, w: [three wrong answers] }.
 *
 * Each attempt picks 3 questions from the level at random and shuffles the answer order,
 * so a re-attempt never looks exactly the same.
 *
 * Words in {braces} are swapped per country, e.g. {colour} -> "color" (USA) or "colour" (UK, Canada,
 * Australia, New Zealand). See SPELLING in quiz-engine.js for the full list.
 */
(function () {
  const R = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[R(0, arr.length - 1)];
  const WORDS = ["zero", "one", "two", "three", "four", "five"];
  const sign = (n) => (n < 0 ? "− " + Math.abs(n) : "+ " + n);
  const term = (m) => (m === 1 ? "x" : m === -1 ? "−x" : m + "x");
  const lin = (m, b) => "y = " + term(m) + (b === 0 ? "" : " " + sign(b));
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

  /* ---------- money helpers (Market Day Coins) ---------- */
  // m.whole (India): prices are whole rupees, written ₹45 and ₹150, with no paise.
  const minor = (c, m) => (m.whole ? m.sym + c : c >= 100 ? major(c, m) : c + m.minor);
  const major = (c, m) => (m.whole ? m.sym + c : m.sym + (c / 100).toFixed(2));
  const coinL = (v, m) => (m.whole ? m.sym + v : v + m.minor);
  function moneyWrong(ans, step, m, fmt) {
    const out = new Set();
    for (const d of [step, -step, 2 * step, -2 * step, 10, -10, 3 * step]) {
      const v = ans + d;
      if (v > 0 && v !== ans) out.add(fmt(v, m));
      if (out.size === 6) break;
    }
    return [...out];
  }

  window.QUESTION_BANK = {
    /* =============================== GRADES 1–4 =============================== */

    "pebble-bridge": [
      { name: "Counting on", gen: () => {
          const s = R(1, 40);
          return { v: [`p:${s}`, `p:${s + 1}`, `p:${s + 2}`, "p:?"], q: `Which number comes next? ${s}, ${s + 1}, ${s + 2}, ___`, a: s + 3, w: [s + 2, s + 4, s + 5] };
        } },
      { name: "Adding within 20", gen: () => {
          const a = R(1, 10), b = R(1, 10);
          return { v: ["🦔", "🪨".repeat(a), "op:+", "🪨".repeat(b)], q: `A critter has ${a} pebbles and finds ${b} more. How many pebbles now?`, a: a + b, w: [a + b + 1, a + b - 1, Math.abs(a - b)] };
        } },
      { name: "Taking away", gen: () => {
          const a = R(8, 20), b = R(1, a - 2);
          return { v: ["🪨".repeat(a - b), "f:" + "🪨".repeat(b), "🌊"], q: `There are ${a} pebbles on the bridge. ${b} roll into the stream. How many are left?`, a: a - b, w: [a + b, a - b + 1, a - b - 1] };
        } },
      { name: "Tens and ones", gen: () => {
          const t = R(1, 9), o = R(0, 9);
          return { v: ["🔟".repeat(t), "🪨".repeat(o)].filter(Boolean), q: `Which number has ${t} tens and ${o} ones?`, a: 10 * t + o, w: [10 * o + t, t + o, 10 * t + o + 10] };
        } },
      { name: "Bigger bridges", gen: () => {
          const a = R(12, 59), b = R(11, 39);
          return { v: [`p:${a}`, "op:+", `p:${b}`], q: `What is ${a} + ${b}?`, a: a + b, w: [a + b + 10, a + b - 10, a + b + 1] };
        } }
    ],

    "market-day-coins": [
      { name: "Counting coins", gen: (c) => {
          const m = c.money, coins = m.coins.slice();
          const c1 = pick(coins); let c2 = pick(coins); while (c2 === c1) c2 = pick(coins);
          const n1 = R(1, 3), n2 = R(1, 2), tot = n1 * c1 + n2 * c2;
          return { v: [...Array(n1).fill(`coin:${coinL(c1, m)}`), ...Array(n2).fill(`coin:${coinL(c2, m)}`)], q: `You have ${WORDS[n1]} ${coinL(c1, m)} coin${n1 > 1 ? "s" : ""} and ${WORDS[n2]} ${coinL(c2, m)} coin${n2 > 1 ? "s" : ""}. How much is that altogether?`,
                   a: minor(tot, m), w: moneyWrong(tot, m.step, m, minor) };
        } },
      { name: "Adding prices", gen: (c) => {
          const m = c.money, items = ["an apple", "a pear", "a banana", "a carrot", "a lemon", "a peach", "a bunch of grapes"];
          const ico = { "an apple": "🍎", "a pear": "🍐", "a banana": "🍌", "a carrot": "🥕", "a lemon": "🍋", "a peach": "🍑", "a bunch of grapes": "🍇" };
          const i1 = pick(items); let i2 = pick(items); while (i2 === i1) i2 = pick(items);
          const a = R(2, 9) * m.step, b = R(2, 9) * m.step;
          return { v: [ico[i1], `tag:${minor(a, m)}`, "op:+", ico[i2], `tag:${minor(b, m)}`], q: `At the fruit stall, ${i1} costs ${minor(a, m)} and ${i2} costs ${minor(b, m)}. What do they cost together?`,
                   a: minor(a + b, m), w: moneyWrong(a + b, m.step, m, minor) };
        } },
      { name: "Giving change", gen: (c) => {
          const m = c.money, price = R(1, Math.floor(95 / m.step)) * m.step;
          const ch = 100 - price;
          const w = [minor(price, m), ...moneyWrong(ch, m.step, m, minor)];
          return { v: ["🧃", `tag:${minor(price, m)}`, "op:→", m.whole ? `tag:${m.sym}100 note` : `coin:${m.sym}1`], q: `A juice box costs ${minor(price, m)}. You pay with ${m.one}. How much change do you get?`, a: minor(ch, m), w };
        } },
      { name: "Big money", gen: (c) => {
          if (c.money.whole) {   // India: count notes and coins
            const m = c.money, h = R(1, 5), t = R(1, 9), o = pick([0, 2, 5]), tot = 100 * h + 10 * t + o;
            return { v: [`tag:${h} × ${m.sym}100`, "op:+", `tag:${t} × ${m.sym}10`, ...(o ? ["op:+", `coin:${m.sym}${o}`] : [])],
                     q: `You have ${h} ${m.sym}100 note${h > 1 ? "s" : ""}, ${t} ${m.sym}10 coin${t > 1 ? "s" : ""}${o ? ` and one ${m.sym}${o} coin` : ""}. How much money is that?`,
                     a: m.sym + tot, w: [m.sym + (tot + 100), m.sym + (tot + 10), m.sym + (h + 10 * t + o)] };
          }
          const m = c.money, amt = R(1, 9) * 100 + R(1, 19) * m.step;
          return { v: ["💰", `tag:${amt}${m.minor}`, "op:=", "tag:?"], q: `Which amount is the same as ${amt}${m.minor}?`, a: major(amt, m),
                   w: [major(amt * 10, m), major(Math.round(amt / 10), m), major(amt + 100, m)] };
        } },
      { name: "Shopping trip", gen: (c) => {
          const m = c.money, k = m.scale || 1, n = R(2, 5), d = R(2, 6) * k, e = R(1, 5) * k, tot = n * d + e;
          const things = pick([["notebooks", "a pen", "📓", "🖊️"], ["stickers", "a ruler", "⭐", "📏"], ["seed packets", "a watering can", "🌱", "🪴"], ["muffins", "a juice", "🧁", "🧃"]]);
          return { v: [things[2].repeat(n), `tag:${m.sym}${d} each`, "op:+", things[3], `tag:${m.sym}${e}`], q: `You buy ${n} ${things[0]} at ${m.sym}${d} each and ${things[1]} for ${m.sym}${e}. What is the total?`,
                   a: m.sym + tot, w: [m.sym + (n + d + e), m.sym + n * (d + e), m.sym + (tot + k)] };
        } }
    ],

    "seed-to-sunflower": [
      { name: "Parts of a plant", qs: [
        ["Which part of a plant takes in water from the soil?", "The roots", "The petals", "The flower", "The seeds"],
        ["Which part of a plant uses sunlight to make food?", "The leaves", "The roots", "The petals", "The seeds"],
        ["What holds a plant up and carries water to the leaves?", "The stem", "The petals", "The seeds", "The soil"],
        ["Which part of a plant is often brightly {colour}ed to attract bees?", "The flower", "The root", "The stem", "The seed"]
      ] },
      { name: "What plants need", qs: [
        ["What do most plants need to grow?", "Water, light and air", "Only sugar", "Only darkness", "Sand and salt"],
        ["Where does a plant growing outdoors get its light from?", "The Sun", "The Moon", "The soil", "The rain"],
        ["A plant is left in a dark cupboard for two weeks. What will most likely happen?", "It grows weak and pale", "It grows faster and greener", "It turns into a tree", "It makes more flowers"],
        ["Why do we water plants?", "Plants need water to live and grow", "Water makes plants sleep", "Water turns plants blue", "Plants only like wet leaves"]
      ] },
      { name: "Life cycle", qs: [
        ["What does a sunflower grow from?", "A seed", "A rock", "An egg", "A leaf"],
        ["What is it called when a seed starts to grow?", "Germination", "Hibernation", "Evaporation", "Migration"],
        ["Which is the right order for a plant's life cycle?", "Seed, seedling, adult plant, flower", "Flower, rock, seed, seedling", "Adult plant, egg, seed, flower", "Seedling, seed, rock, flower"],
        ["Where are new seeds made on a sunflower?", "In the flower head", "In the roots", "In the soil", "In the stem"]
      ] },
      { name: "Pollen and seeds", qs: [
        ["Which animal helps carry pollen from flower to flower?", "Bee", "Fish", "Worm", "Crab"],
        ["How can seeds travel to new places?", "By wind, water or animals", "Only by car", "They never move", "By hiding in clouds"],
        ["Why do many flowers make sweet nectar?", "To attract insects and birds", "To scare animals away", "To keep the plant warm", "To make the roots longer"],
        ["A dandelion seed has a fluffy top. How does it travel?", "It is blown by the wind", "It rolls along the ground", "It is carried by fish", "It digs a tunnel"]
      ] },
      { name: "Plants and us", qs: [
        ["Which of these foods is a root?", "Carrot", "Apple", "Lettuce", "Broccoli"],
        ["Which gas do plants give out that we breathe in?", "Oxygen", "Smoke", "Steam", "Helium"],
        ["Which of these is a seed we can eat?", "A pea", "A potato", "A carrot", "A celery stick"],
        ["What do plants take in from the air to help make their food?", "Carbon dioxide", "Oxygen only", "Helium", "Smoke"]
      ] }
    ],

    "critter-homes": [
      { name: "Animal groups", qs: [
        ["Which animal is a mammal?", "Dog", "Frog", "Shark", "Eagle"],
        ["Which animal has feathers?", "Owl", "Cat", "Snake", "Turtle"],
        ["Which animal is an insect?", "Ant", "Spider", "Worm", "Mouse"],
        ["Which animal starts life as a tadpole in water?", "Frog", "Rabbit", "Horse", "Lizard"]
      ] },
      { name: "Habitats", qs: [
        ["Which animal lives in the ocean?", "Dolphin", "Camel", "Squirrel", "Deer"],
        ["Where would a camel feel most at home?", "Desert", "Rainforest", "Polar ice", "Coral reef"],
        ["Which habitat is very cold and icy?", "The polar regions", "The desert", "The rainforest", "The grassland"],
        ["Which animal lives in and around a pond?", "Duck", "Polar bear", "Lion", "Camel"]
      ] },
      { name: "Built for their home", qs: [
        ["Why does a polar bear have thick fur?", "To keep warm in the cold", "To swim in hot water", "To hide in the desert", "To climb trees"],
        ["How do a duck's webbed feet help it?", "They help it swim", "They help it dig tunnels", "They keep it warm", "They help it see at night"],
        ["How does a giraffe's long neck help it?", "It can reach leaves high in trees", "It can dig in the ground", "It can swim deep", "It can keep cool in snow"],
        ["How does a chameleon changing its skin {colour} help it?", "It blends in with its surroundings", "It can fly", "It can breathe underwater", "It grows taller"]
      ] },
      { name: "Who eats what", qs: [
        ["What do herbivores eat?", "Plants", "Only meat", "Rocks", "Nothing"],
        ["Which animal is a carnivore?", "Lion", "Cow", "Rabbit", "Koala"],
        ["In the food chain grass → rabbit → fox, what does the rabbit eat?", "Grass", "Fox", "Nothing", "Other rabbits"],
        ["Where does the energy in a food chain start?", "The Sun", "The fox", "The soil", "The rain"]
      ] },
      { name: "Growing up", qs: [
        ["What does a caterpillar turn into?", "A butterfly", "A spider", "A bee", "A worm"],
        ["Which animal has live babies and feeds them milk?", "Whale", "Penguin", "Crocodile", "Salmon"],
        ["What is a baby kangaroo called?", "A joey", "A calf", "A kitten", "A chick"],
        ["How can we help wild animals near our homes?", "Keep their habitats clean and safe", "Take their eggs home", "Chase them for fun", "Leave litter in parks"]
      ] }
    ],

    "compass-kite": [
      { name: "The four directions", qs: [
        ["What are the four main compass directions?", "North, South, East, West", "Up, Down, Left, Right", "Front, Back, Side, Middle", "Hot, Cold, Wet, Dry"],
        ["Which direction is opposite to North?", "South", "East", "West", "Up"],
        ["Which direction is opposite to East?", "West", "North", "South", "Down"],
        ["On most maps, which direction is at the top?", "North", "South", "East", "West"]
      ] },
      { name: "Turning the kite", qs: [
        ["In which direction does the Sun rise?", "East", "West", "North", "South"],
        ["In which direction does the Sun set?", "West", "East", "North", "South"],
        ["You face North and make a quarter turn to the right. Which way are you facing now?", "East", "West", "South", "North"],
        ["You face North and make a half turn. Which way are you facing now?", "South", "East", "West", "North"]
      ] },
      { name: "In-between directions", qs: [
        ["Which direction is halfway between North and East?", "North-east", "South-west", "North-west", "South-east"],
        ["Which direction is halfway between South and West?", "South-west", "North-east", "South-east", "North-west"],
        ["Which direction is opposite to North-west?", "South-east", "North-east", "South-west", "West"],
        ["You face East and make a quarter turn to the left. Which way are you facing now?", "North", "South", "West", "East"]
      ] },
      { name: "Map keys and symbols", qs: [
        ["What is a map key (or legend) for?", "It explains what the symbols mean", "It unlocks the map", "It shows the weather", "It tells the time"],
        ["On a map, blue is usually used to show…", "Water, like rivers and lakes", "Roads", "Mountains", "Buildings"],
        ["A map drawn as if looking down from above shows a…", "Bird's-eye view", "Side view", "Underground view", "Inside view"],
        ["Which tool has a needle that points North?", "A compass", "A ruler", "A clock", "A thermometer"]
      ] },
      { name: "Scale and grids", qs: [
        ["On a map, 1 cm stands for 1 km. Two towns are 5 cm apart on the map. How far apart are they really?", "5 km", "1 km", "50 km", "10 km"],
        ["On a grid map, what does square B3 mean?", "Column B, row 3", "3 squares from the top", "Blue square number 3", "Page 3 of map B"],
        ["Why do maps use a scale?", "To show how real distances have been shrunk", "To weigh the map", "To show the weather", "To make the map {colour}ful"],
        ["Which would be best for finding your way around a new town?", "A street map", "A world globe", "A weather chart", "A calendar"]
      ] }
    ],

    "seven-continents-postcard": [
      { name: "Our big world", qs: [
        ["How many continents are there?", "7", "5", "9", "12"],
        ["How many oceans are there on Earth?", "5", "2", "8", "10"],
        ["Which is the largest continent?", "Asia", "Europe", "Oceania", "Antarctica"],
        ["Which continent is covered in ice and has penguins?", "Antarctica", "Africa", "Europe", "Asia"]
      ] },
      { name: "Starting at home", qs: [
        { q: "Which continent is {country} part of?", by: {
            ca: ["North America", "South America", "Europe", "Africa"],
            us: ["North America", "South America", "Europe", "Asia"],
            uk: ["Europe", "Asia", "North America", "Africa"],
            au: ["Oceania", "Asia", "Africa", "South America"],
            nz: ["Oceania", "Europe", "Asia", "North America"],
            in: ["Asia", "Africa", "Europe", "Oceania"] } },
        ["Which is the largest ocean?", "Pacific Ocean", "Atlantic Ocean", "Indian Ocean", "Arctic Ocean"],
        ["Which continent is Egypt in?", "Africa", "Asia", "Europe", "South America"],
        ["Which continent is Brazil in?", "South America", "Africa", "Asia", "Europe"]
      ] },
      { name: "Oceans", qs: [
        ["Which ocean lies between Europe and North America?", "Atlantic Ocean", "Pacific Ocean", "Indian Ocean", "Southern Ocean"],
        ["Which ocean surrounds Antarctica?", "Southern Ocean", "Arctic Ocean", "Atlantic Ocean", "Indian Ocean"],
        ["Which ocean is around the North Pole?", "Arctic Ocean", "Indian Ocean", "Southern Ocean", "Pacific Ocean"],
        ["Which ocean lies between Africa and Australia?", "Indian Ocean", "Arctic Ocean", "Atlantic Ocean", "Southern Ocean"]
      ] },
      { name: "Postcards from countries", qs: [
        ["Which continent is Japan in?", "Asia", "Europe", "Africa", "South America"],
        ["Which continent is France in?", "Europe", "Asia", "Africa", "North America"],
        ["Which continent is Mexico in?", "North America", "South America", "Europe", "Africa"],
        ["Which continent is Kenya in?", "Africa", "Asia", "Europe", "Oceania"]
      ] },
      { name: "Wonders and wildlife", qs: [
        ["The pyramids of Giza are on which continent?", "Africa", "Asia", "Europe", "South America"],
        ["In which country do kangaroos live in the wild?", "Australia", "Canada", "Brazil", "India"],
        ["The Amazon rainforest is mostly on which continent?", "South America", "Africa", "Asia", "Europe"],
        ["In which country do giant pandas live in the wild?", "China", "Mexico", "Kenya", "Norway"]
      ] }
    ],

    /* =============================== GRADES 5–8 =============================== */

    "equation-balance-island": [
      { name: "Missing numbers", gen: () => {
          const x = R(2, 20), a = R(2, 15);
          return { v: ["tag:x", "op:+", `tag:${a}`, "⚖️", `tag:${x + a}`], q: `Keep the boat level: x + ${a} = ${x + a}. What is x?`, a: x, w: [x + a, x + 1, a] };
        } },
      { name: "One-step equations", gen: () => {
          const x = R(2, 12), a = R(2, 9);
          return Math.random() < 0.5
            ? { q: `Solve: ${a}x = ${a * x}`, a: x, w: [a * x - a, x + a, a * x] }
            : { q: `Solve: x ÷ ${a} = ${x}`, a: a * x, w: [x, a + x, a * x + a] };
        } },
      { name: "Two-step equations", gen: () => {
          const x = R(1, 10), a = R(2, 6), b = R(1, 15);
          return { q: `Solve: ${a}x + ${b} = ${a * x + b}`, a: x, w: [x + 1, a * x, x + b] };
        } },
      { name: "Order of operations", gen: () => {
          const a = R(2, 9), b = R(2, 9), c = R(2, 6);
          return { q: `What is ${a} + ${b} × ${c}?`, a: a + b * c, w: [(a + b) * c, a * b + c, a + b + c] };
        } },
      { name: "Both sides of the scale", gen: () => {
          const x = R(1, 9), c = R(1, 4), a = c + R(1, 4), b = R(1, 12), d = (a - c) * x + b;
          return { q: `Solve: ${term(a)} + ${b} = ${term(c)} + ${d}`, a: x, w: [x + 1, x + 2, d - b] };
        } }
    ],

    "fraction-forge": [
      { name: "Equivalent fractions", gen: () => {
          const [n, d] = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [1, 6]]), k = R(2, 5);
          return { v: [`bar:${n}/${d}`], q: `Which fraction is equal to ${n}/${d}?`, a: `${n * k}/${d * k}`, w: [`${n + k}/${d + k}`, `${n * k}/${d}`, `${n}/${d * k}`] };
        } },
      { name: "Adding fractions", gen: () => {
          const d = R(5, 12), a = R(1, d - 3), b = R(1, d - a - 1);
          return { v: [`bar:${a}/${d}`, "op:+", `bar:${b}/${d}`], q: `What is ${a}/${d} + ${b}/${d}?`, a: `${a + b}/${d}`, w: [`${a + b}/${2 * d}`, `${a + b + 1}/${d}`, `${a * b === a + b ? a + b - 1 : a * b}/${d}`] };
        } },
      { name: "Fractions to decimals", gen: () => {
          const all = [["1/2", "0.5"], ["1/4", "0.25"], ["3/4", "0.75"], ["1/5", "0.2"], ["2/5", "0.4"], ["3/5", "0.6"], ["4/5", "0.8"], ["1/10", "0.1"], ["3/10", "0.3"], ["7/10", "0.7"], ["1/8", "0.125"], ["3/8", "0.375"]];
          const p = pick(all), others = all.filter((x) => x !== p).sort(() => Math.random() - 0.5).slice(0, 3).map((x) => x[1]);
          return { v: [`bar:${p[0]}`], q: `Which decimal is equal to ${p[0]}?`, a: p[1], w: others };
        } },
      { name: "Percentages", gen: () => {
          const p = pick([10, 20, 25, 50, 75]), n = 20 * R(1, 10), ans = (p * n) / 100;
          return { v: [p % 10 ? `bar:${p / 25}/4` : `bar:${p / 10}/10`, `tag:of ${n}`], q: `What is ${p}% of ${n}?`, a: ans, w: [ans + 5, ans * 2 === ans + 5 ? ans + 10 : ans * 2, n - ans === ans ? ans + 2 : n - ans] };
        } },
      { name: "Fraction of an amount", gen: () => {
          const d = R(3, 8), n = R(2, d - 1), k = R(2, 9), whole = d * k, ans = n * k;
          return { v: ["⚙️", `bar:${n}/${d}`], q: `A gear plate weighs ${whole} g. What is ${n}/${d} of ${whole} g?`, a: ans + " g", w: [k + " g", (ans + k) + " g", (whole - ans === ans ? ans + 1 : whole - ans) + " g"] };
        } }
    ],

    "food-web-weaver": [
      { name: "Producers and consumers", qs: [
        ["In an ecosystem, what is a producer?", "An organism that makes its own food, like a plant", "An animal that eats plants", "An organism that breaks down dead things", "A rock that stores heat"],
        ["What is a consumer?", "An organism that gets energy by eating other organisms", "An organism that makes food from sunlight", "A non-living part of a habitat", "A type of soil"],
        ["Which of these is a decomposer?", "A mushroom (fungus)", "A hawk", "Grass", "A deer"],
        ["A herbivore eats…", "Only plants", "Only animals", "Both plants and animals", "Only dead material"]
      ] },
      { name: "Food chains", qs: [
        ["In the chain algae → small fish → heron, the heron is a…", "Secondary consumer", "Producer", "Primary consumer", "Decomposer"],
        ["The arrows in a food chain show…", "The direction energy flows", "Which animal is biggest", "Where animals sleep", "Which animals are friends"],
        ["An omnivore eats…", "Both plants and animals", "Only plants", "Only animals", "Only fungi"],
        ["What is a food web?", "Many food chains linked together", "A spider's home", "A single food chain", "A list of plant names"]
      ] },
      { name: "Energy pyramids", qs: [
        ["About how much energy passes from one level of a food chain to the next?", "About 10%", "About 90%", "All of it", "None of it"],
        ["Why are there usually fewer top predators than plants?", "Less energy is available at higher levels", "Predators need no energy", "Plants eat predators", "Predators live longer than plants"],
        ["Where does most energy go between levels of a food chain?", "It is used for life processes and lost as heat", "It goes into the Moon", "It turns into rocks", "It is never used"],
        ["What is the original source of energy in most ecosystems?", "The Sun", "Wind", "The soil", "Water"]
      ] },
      { name: "Living together", qs: [
        ["Bees get nectar and flowers get pollinated. This relationship is called…", "Mutualism", "Predation", "Competition", "Parasitism"],
        ["A tick feeding on a deer is an example of…", "Parasitism", "Mutualism", "Pollination", "Photosynthesis"],
        ["Two plant species growing toward the same patch of sunlight is an example of…", "Competition", "Mutualism", "Decomposition", "Migration"],
        ["An owl catching a mouse is an example of…", "Predation", "Mutualism", "Pollination", "Parasitism"]
      ] },
      { name: "Restoring balance", qs: [
        ["If all the frogs in a wetland disappeared, what might happen to the insects they eat?", "Their numbers might increase", "They would all disappear too", "Nothing could change", "They would turn into frogs"],
        ["Which action helps a wetland ecosystem recover?", "Planting native plants and reducing pollution", "Draining the water", "Dumping rubbish", "Removing all the plants"],
        ["What is biodiversity?", "The variety of living things in an area", "The number of rocks in a river", "The temperature of a habitat", "The amount of rain in a year"],
        ["Why is high biodiversity good for an ecosystem?", "It makes the ecosystem more stable", "It makes the water salty", "It stops plants growing", "It removes all predators"]
      ] }
    ],

    "force-lab-racers": [
      { name: "What is a force?", qs: [
        ["A force is a…", "Push or a pull", "Type of light", "Kind of rock", "Sound wave"],
        ["Which force pulls objects towards Earth?", "Gravity", "Friction", "Magnetism", "Air resistance"],
        ["What is the unit of force?", "Newton (N)", "Kilogram (kg)", "{Metre} (m)", "Joule (J)"],
        ["Which force slows a cart rolling on carpet?", "Friction", "Gravity", "Magnetism", "Upthrust"]
      ] },
      { name: "Friction and air", qs: [
        ["Which surface gives the most friction for a cart's wheels?", "Rough gravel", "Smooth ice", "A polished floor", "Wet glass"],
        ["Why are racing cars shaped to be smooth and streamlined?", "To reduce air resistance", "To increase air resistance", "To be heavier", "To make more noise"],
        ["A parachute slows a falling object by increasing…", "Air resistance", "Gravity", "Mass", "Speed"],
        ["How do bike brakes slow you down?", "They create friction on the wheels", "They switch off gravity", "They push the air away", "They make the bike lighter"]
      ] },
      { name: "Speed trials", qs: [
        ["A cart travels 100 m in 20 s. What is its average speed?", "5 m/s", "2000 m/s", "80 m/s", "0.2 m/s"],
        ["How is speed calculated?", "Distance ÷ time", "Time ÷ distance", "Distance × time", "Mass ÷ time"],
        ["A cart moves at 4 m/s for 10 s. How far does it travel?", "40 m", "2.5 m", "14 m", "400 m"],
        ["Which cart is the fastest?", "60 m in 10 s", "30 m in 10 s", "60 m in 20 s", "20 m in 10 s"]
      ] },
      { name: "Balanced forces", qs: [
        ["If the forces on a cart are balanced, the cart will…", "Stay still or keep moving at the same speed", "Always speed up", "Always slow down", "Float upwards"],
        ["A heavier cart needs a ___ force to speed up at the same rate as a lighter one.", "Bigger", "Smaller", "Equal", "Zero"],
        ["When you push on a wall, the wall…", "Pushes back on you with an equal force", "Does nothing at all", "Pulls you towards it", "Gets lighter"],
        ["A 10 N push to the right and a 4 N push to the left act on a cart. What is the overall force?", "6 N to the right", "14 N to the right", "6 N to the left", "4 N to the right"]
      ] },
      { name: "Energy on the track", qs: [
        ["A solar cart changes light energy into…", "Electrical energy, then movement (kinetic) energy", "Only sound energy", "Nuclear energy", "Chemical energy in rocks"],
        ["A cart waiting at the top of a ramp has stored…", "Gravitational potential energy", "Sound energy", "Light energy", "No energy"],
        ["Energy cannot be created or destroyed. It can only be…", "Changed from one form to another", "Lost forever", "Made from nothing", "Hidden in shadows"],
        ["Which is a renewable energy source for a cart?", "Sunlight", "Coal", "Oil", "Natural gas"]
      ] }
    ],

    "river-engineer": [
      { name: "The water cycle", qs: [
        ["When the Sun heats water and it turns into water {vapour}, this is called…", "Evaporation", "Condensation", "Precipitation", "Erosion"],
        ["When water {vapour} cools and forms clouds, this is called…", "Condensation", "Evaporation", "Precipitation", "Deposition"],
        ["Rain, snow and hail are all types of…", "Precipitation", "Evaporation", "Condensation", "Transpiration"],
        ["Water that flows over the land into rivers is called…", "Surface runoff", "Groundwater", "Evaporation", "An ice sheet"]
      ] },
      { name: "Parts of a river", qs: [
        ["Where does a river begin?", "At its source", "At its mouth", "At its delta", "In the ocean"],
        ["Where a river meets the sea is called its…", "Mouth", "Source", "Tributary", "Watershed"],
        ["A smaller river that joins a bigger one is a…", "Tributary", "Delta", "Meander", "Estuary"],
        ["The area of land drained by a river and its tributaries is a…", "Drainage basin", "Delta", "Oasis", "Glacier"]
      ] },
      { name: "River landforms", qs: [
        ["A big bend in a river is called a…", "Meander", "Delta", "Waterfall", "Source"],
        ["A fan of sediment where a river enters the sea is a…", "Delta", "Gorge", "Meander", "Spring"],
        ["Flat land beside a river that sometimes floods is a…", "Floodplain", "Plateau", "Mountain", "Desert"],
        ["An oxbow lake forms when…", "A meander is cut off from the river", "A glacier melts in one day", "A volcano erupts", "The sea freezes"]
      ] },
      { name: "Erosion and deposition", qs: [
        ["Which part of a river usually cuts down fastest, making V-shaped valleys?", "The upper course", "The mouth", "The delta", "The floodplain"],
        ["Erosion means…", "Wearing away and carrying off rock and soil", "Building new mountains", "Water turning to ice", "Plants growing on rocks"],
        ["When a river drops the sediment it carries, this is called…", "Deposition", "Evaporation", "Erosion", "Condensation"],
        ["Waterfalls often form where…", "Hard rock lies on top of softer rock", "The river is flat and slow", "The sea is frozen", "There is no water"]
      ] },
      { name: "Caring for rivers", qs: [
        ["Why do engineers build levees along rivers?", "To help stop flooding", "To make rivers saltier", "To dry up the river", "To speed up erosion"],
        ["Planting trees in a river's drainage basin can…", "Reduce flooding by slowing runoff", "Make floods bigger", "Stop rain from falling", "Make the river flow uphill"],
        ["A dam across a river can be used to…", "Store water and make electricity", "Make the river longer", "Turn river water salty", "Stop the water cycle"],
        ["Which is a good way to keep a river healthy?", "Keep rubbish and pollution out of it", "Pour paint into drains", "Remove all the plants", "Fill it with plastic"]
      ] }
    ],

    "latitude-lighthouse": [
      { name: "Latitude", qs: [
        ["Lines of latitude run…", "East to west, around the globe", "North to south, pole to pole", "Only around Antarctica", "Diagonally"],
        ["The Equator is at latitude…", "0°", "90°", "180°", "45°"],
        ["The North Pole is at latitude…", "90° N", "0°", "45° N", "180° N"],
        ["Which imaginary line divides Earth into the Northern and Southern Hemispheres?", "The Equator", "The Prime Meridian", "The Tropic of Cancer", "The Arctic Circle"]
      ] },
      { name: "Longitude", qs: [
        ["Lines of longitude run…", "From pole to pole", "East to west along the Equator", "Only across the oceans", "Only across Europe"],
        ["The Prime Meridian is at longitude…", "0°", "90°", "180°", "45°"],
        ["The Prime Meridian passes through…", "Greenwich, London", "Paris", "New York", "Sydney"],
        ["Longitude is measured east or west of…", "The Prime Meridian", "The Equator", "The North Pole", "The Moon"]
      ] },
      { name: "Reading coordinates", qs: [
        { q: "Is {country} north or south of the Equator?", by: {
            ca: ["North of the Equator", "South of the Equator", "Exactly on the Equator", "At the South Pole"],
            us: ["North of the Equator", "South of the Equator", "Exactly on the Equator", "At the South Pole"],
            uk: ["North of the Equator", "South of the Equator", "Exactly on the Equator", "At the South Pole"],
            au: ["South of the Equator", "North of the Equator", "Exactly on the Equator", "At the North Pole"],
            nz: ["South of the Equator", "North of the Equator", "Exactly on the Equator", "At the North Pole"],
            in: ["North of the Equator", "South of the Equator", "Exactly on the Equator", "At the South Pole"] } },
        ["Coordinates are usually written as…", "Latitude first, then longitude", "Longitude first, then latitude", "Longitude only", "The country name only"],
        ["A ship at 0° latitude, 0° longitude is in which ocean?", "Atlantic Ocean", "Pacific Ocean", "Indian Ocean", "Arctic Ocean"],
        ["Which line of latitude is at about 23.5° N?", "Tropic of Cancer", "Tropic of Capricorn", "Arctic Circle", "Equator"]
      ] },
      { name: "Latitude and climate", qs: [
        ["Places near the Equator are usually…", "Warm all year", "Frozen all year", "Dark all year", "Snowy every day"],
        ["When it is summer in the Northern Hemisphere, what season is it in the Southern Hemisphere?", "Winter", "Summer", "Spring", "The same season"],
        ["Why are the poles colder than the Equator?", "Sunlight hits them at a low angle and spreads out", "They are millions of km further from the Sun", "They have no air", "The Moon blocks the Sun"],
        ["Which line of latitude is at about 66.5° N?", "Arctic Circle", "Tropic of Cancer", "Equator", "Antarctic Circle"]
      ] },
      { name: "Harbour capitals", qs: [
        { q: "What is the capital city of {country}?", by: {
            ca: ["Ottawa", "Toronto", "Vancouver", "Montreal"],
            us: ["Washington, D.C.", "New York City", "Los Angeles", "Chicago"],
            uk: ["London", "Manchester", "Birmingham", "Liverpool"],
            au: ["Canberra", "Sydney", "Melbourne", "Perth"],
            nz: ["Wellington", "Auckland", "Christchurch", "Queenstown"],
            in: ["New Delhi", "Mumbai", "Kolkata", "Bengaluru"] } },
        ["What is the capital of Japan?", "Tokyo", "Osaka", "Kyoto", "Beijing"],
        ["What is the capital of France?", "Paris", "Lyon", "Marseille", "Rome"],
        ["What is the capital of Kenya?", "Nairobi", "Mombasa", "Cairo", "Lagos"]
      ] }
    ],

    /* =============================== HIGH SCHOOL =============================== */

    "function-forge": [
      { name: "Evaluating functions", gen: () => {
          const a = R(2, 7), b = R(-9, 9), k = R(-4, 6), ans = a * k + b;
          return { q: `If f(x) = ${term(a)}${b === 0 ? "" : " " + sign(b)}, what is f(${k})?`, a: ans, w: [a + k + b, ans + a, a * (k + b)] };
        } },
      { name: "Slope", gen: () => {
          let m = R(-4, 4); if (m === 0) m = 2;
          const x1 = R(-5, 5), y1 = R(-5, 5), dx = R(1, 4), x2 = x1 + dx, y2 = y1 + m * dx;
          return { q: `What is the slope of the line through (${x1}, ${y1}) and (${x2}, ${y2})?`, a: m, w: [-m, m + 1, m === 1 || m === -1 ? m * 2 : (m < 0 ? `−1/${-m}` : `1/${m}`)] };
        } },
      { name: "Writing linear equations", gen: () => {
          let m = R(-5, 5); if (m === 0) m = 3; let b = R(-8, 8); if (b === 0 || b === m) b = m + 4 || 5;
          return { q: `A balloon's path has slope ${m} and y-intercept ${b}. Which equation describes it?`, a: lin(m, b), w: [lin(b, m), lin(-m, b), lin(m, -b)] };
        } },
      { name: "Solving quadratics", gen: () => {
          const p = R(-6, 6), q = R(-6, 6) || 1;
          const B = -(p + q), C = p * q;
          const poly = "x² " + (B === 0 ? "" : sign(B) + "x ") + (C === 0 ? "" : sign(C) + " ") + "= 0";
          const roots = (u, v) => (u === v ? `x = ${u}` : `x = ${Math.min(u, v)} or x = ${Math.max(u, v)}`);
          return { q: `Solve: ${poly.replace("  ", " ")}`, a: roots(p, q), w: [roots(-p, -q), roots(p, -q), roots(p + 1, q + 1)] };
        } },
      { name: "Vertex of a parabola", gen: () => {
          let h = R(-6, 6) || 2, k = R(-6, 6) || -3; if (h === k) k = -k || 5;
          const hs = h < 0 ? `(x + ${-h})²` : `(x − ${h})²`;
          return { q: `What is the vertex of y = ${hs} ${sign(k)}?`, a: `(${h}, ${k})`, w: [`(${-h}, ${k})`, `(${h}, ${-k})`, `(${k}, ${h})`] };
        } }
    ],

    "trig-tower-survey": [
      { name: "Angle facts", gen: () => {
          if (Math.random() < 0.5) {
            const a = R(30, 80), b = R(20, 150 - a), ans = 180 - a - b;
            return { q: `Two angles of a triangle are ${a}° and ${b}°. What is the third angle?`, a: ans + "°", w: [(360 - a - b) + "°", (a + b) + "°", (ans + 10) + "°"] };
          }
          const a = R(25, 155);
          return { q: `Two angles sit on a straight line. One is ${a}°. What is the other?`, a: (180 - a) + "°", w: [(360 - a) + "°", (90 - a > 0 ? 90 - a : a - 90) + "°", (190 - a) + "°"] };
        } },
      { name: "Pythagoras", gen: () => {
          const [a, b, c] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [12, 16, 20]]);
          return Math.random() < 0.5
            ? { q: `A right triangle has legs of ${a} m and ${b} m. How long is the hypotenuse?`, a: c + " m", w: [(a + b) + " m", (c + 1) + " m", (b + 1) + " m"] }
            : { q: `A right triangle has a hypotenuse of ${c} m and one leg of ${a} m. How long is the other leg?`, a: b + " m", w: [(c - a) + " m", (b + 2) + " m", c + " m"] };
        } },
      { name: "SOH CAH TOA", gen: () => {
          const [o, a, h] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]);
          const fns = { sin: `${o}/${h}`, cos: `${a}/${h}`, tan: `${o}/${a}` }, fn = pick(["sin", "cos", "tan"]);
          const wrong = [`${o}/${h}`, `${a}/${h}`, `${o}/${a}`, `${a}/${o}`, `${h}/${o}`].filter((x) => x !== fns[fn]).sort(() => Math.random() - 0.5).slice(0, 3);
          return { q: `In a right triangle, the side opposite angle A is ${o}, the side adjacent is ${a} and the hypotenuse is ${h}. What is ${fn} A?`, a: fns[fn], w: wrong };
        } },
      { name: "Special angles", gen: () => {
          const t = [["sin 30°", "1/2"], ["cos 60°", "1/2"], ["tan 45°", "1"], ["sin 90°", "1"], ["cos 0°", "1"], ["sin 0°", "0"], ["cos 90°", "0"],
                     ["sin 60°", "√3/2"], ["cos 30°", "√3/2"], ["tan 60°", "√3"], ["tan 30°", "1/√3"], ["sin 45°", "√2/2"], ["cos 45°", "√2/2"]];
          const p = pick(t), vals = [...new Set(t.map((x) => x[1]))].filter((v) => v !== p[1]).sort(() => Math.random() - 0.5).slice(0, 3);
          return { q: `What is the exact value of ${p[0]}?`, a: p[1], w: vals };
        } },
      { name: "Surveying the tower", gen: () => {
          const type = R(0, 2), L = 10 * R(2, 9);
          if (type === 0) return { q: `You stand ${L} m from the base of a tower. The angle of elevation to the top is 45°. How tall is the tower?`, a: L + " m", w: [L / 2 + " m", L * 2 + " m", (L + 45) + " m"] };
          if (type === 1) return { q: `A straight cable runs ${L} m from the top of a mast to the ground at an angle of 30° to the ground. How tall is the mast?`, a: L / 2 + " m", w: [L + " m", L * 2 + " m", (L + 10) + " m"] };
          return { q: `A ramp is ${L} m long and makes a 60° angle with the ground. How far along the ground does it reach?`, a: L / 2 + " m", w: [L + " m", L * 2 + " m", (L - 10) + " m"] };
        } }
    ],

    "outbreak-lab": [
      { name: "Meet the microbes", qs: [
        ["What usually causes the common cold?", "A virus", "A fungus", "Cold weather alone", "A vitamin"],
        ["Which type of microbe can be treated with antibiotics?", "Bacteria", "Viruses", "Pollen", "Vitamins"],
        ["A microorganism that causes disease is called a…", "Pathogen", "Antibody", "Vaccine", "Enzyme"],
        ["Viruses can only reproduce…", "Inside living host cells", "In salt water", "On their own in the air", "In sunlight"]
      ] },
      { name: "How germs spread", qs: [
        ["Which is the best way to reduce the spread of a cold?", "Washing hands with soap and covering coughs", "Sharing cups", "Touching your face often", "Skipping sleep"],
        ["Diseases spread by tiny droplets in the air are described as…", "Airborne", "Waterborne", "Inherited", "Foodborne"],
        ["An organism, like a mosquito, that carries a pathogen between hosts is a…", "Vector", "Vaccine", "Antibody", "Host cell"],
        ["Why does staying home when you are sick help others?", "It reduces contact with people who could catch it", "It makes the virus stronger", "It spreads the virus faster", "It has no effect"]
      ] },
      { name: "The immune system", qs: [
        ["Which blood cells help fight infection?", "White blood cells", "Red blood cells", "Platelets", "Skin cells"],
        ["Antibodies are proteins that…", "{Recognise} and bind to specific pathogens", "Carry oxygen", "Digest food", "Make bones stronger"],
        ["What is the body's first line of {defence}?", "Skin and mucous membranes", "Antibodies", "Bones", "The heart"],
        ["Why do most people catch chickenpox only once?", "Memory cells remember the pathogen", "The virus disappears from Earth", "Their skin gets thicker", "Bones block the virus"]
      ] },
      { name: "Vaccines and medicines", qs: [
        ["How does a vaccine work?", "It safely trains the immune system to {recognise} a pathogen", "It kills all bacteria in the body", "It replaces white blood cells", "It works like a painkiller"],
        ["Herd immunity happens when…", "Enough people are immune that a disease struggles to spread", "Only animals are vaccinated", "Nobody can ever get sick again", "Everyone stays home forever"],
        ["Why should antibiotics be taken exactly as prescribed?", "To help prevent antibiotic resistance", "To make viruses stronger", "Because they cure colds", "To grow more bacteria"],
        ["Antibiotics do not work against colds because colds are caused by…", "Viruses", "Bacteria", "Fungi", "Vitamins"]
      ] },
      { name: "Reading outbreak data", qs: [
        ["In a fictional town, each person with a cold passes it to 2 others. With no changes, what happens to cases?", "They grow quickly", "They stay exactly the same", "They drop to zero at once", "They halve each week"],
        ["If the reproduction number (R) falls below 1, the outbreak is…", "Shrinking", "Growing quickly", "Staying the same", "Impossible to measure"],
        ["The science of how diseases spread through populations is called…", "Epidemiology", "Geology", "Astronomy", "Botany"],
        ["Which is a fair test of a new hand gel?", "Compare two similar groups, one using the gel and one not", "Ask one friend what they think", "Test it on one person with nothing to compare", "Guess the result"]
      ] }
    ],

    "reaction-rush": [
      { name: "Atoms", qs: [
        ["What are the three main particles in an atom?", "Protons, neutrons and electrons", "Atoms, molecules and cells", "Ions, isotopes and gases", "Quarks, cells and photons"],
        ["Which particle has a negative charge?", "Electron", "Proton", "Neutron", "Nucleus"],
        ["The atomic number of an element tells you the number of…", "Protons", "Neutrons", "Molecules", "Isotopes"],
        ["What is the chemical symbol for sodium?", "Na", "So", "S", "Sd"]
      ] },
      { name: "The periodic table", qs: [
        ["Elements in the same group (column) of the periodic table have…", "Similar chemical properties", "Exactly the same mass", "The same {colour}", "The same melting point"],
        ["Which group holds the unreactive noble gases?", "Group 18 (Group 0)", "Group 1", "Group 2", "Group 17"],
        ["Which of these elements is a metal?", "Iron", "Oxygen", "Sulfur", "Neon"],
        ["What is H₂O?", "Water", "Hydrogen peroxide", "Oxygen gas", "Salt"]
      ] },
      { name: "Bonds and formulas", qs: [
        ["Sodium chloride (table salt) is held together by which kind of bonding?", "Ionic", "Covalent", "Metallic", "None"],
        ["How many atoms are in one molecule of CO₂?", "3", "2", "1", "4"],
        ["A covalent bond forms when atoms…", "Share electrons", "Swap protons", "Lose neutrons", "Melt together"],
        ["What is the formula of methane?", "CH₄", "CO₂", "H₂O", "NH₃"]
      ] },
      { name: "Balancing reactions", qs: [
        ["In a chemical reaction, how does the total mass of the products compare with the reactants?", "It is the same", "It is always bigger", "It is always smaller", "It is zero"],
        ["Balance it: __H₂ + O₂ → 2H₂O. What number goes in the blank?", "2", "1", "3", "4"],
        ["Which is a sign that a chemical reaction has happened?", "A gas is given off or a new {colour} appears", "A substance is cut in half", "Ice melts into water", "Sugar dissolves in tea"],
        ["In the reaction 2Mg + O₂ → 2MgO, the reactants are…", "Magnesium and oxygen", "Magnesium oxide only", "Oxygen only", "Water and carbon"]
      ] },
      { name: "Green chemistry lab", qs: [
        ["A solution with pH 2 is…", "Strongly acidic", "Neutral", "Strongly alkaline", "Pure water"],
        ["Acid + alkali → salt + …", "Water", "Oxygen", "Carbon", "Iron"],
        ["Which change usually makes a reaction go faster?", "Raising the temperature", "Using bigger lumps", "Cooling it down", "Using a weaker solution"],
        ["A catalyst is a substance that…", "Speeds up a reaction without being used up", "Is always used up in the reaction", "Stops all reactions", "Makes reactions colder"]
      ] }
    ],

    "gis-field-office": [
      { name: "GIS basics", qs: [
        ["What does GIS stand for?", "Geographic Information System", "Global Internet Service", "Ground Inspection Survey", "Geology In Schools"],
        ["In GIS, a layer is…", "One set of map data, like roads or rivers, that can be stacked", "A type of rock", "The top of a mountain", "A satellite"],
        ["Which type of data best shows rivers on a GIS map?", "Lines", "Points", "Text only", "Sounds"],
        ["Which features are best shown as points on a map?", "Locations of schools", "Areas of forest", "The path of a river", "Country borders"]
      ] },
      { name: "Scale and contours", qs: [
        ["On a 1:50 000 map, 2 cm on the map is how far on the ground?", "1 km", "100 m", "10 km", "2 km"],
        ["A map with a scale of 1:1 000 000 shows…", "A large area with little detail", "A small area with lots of detail", "Only one building", "The inside of a house"],
        ["Contour lines that are very close together show…", "Steep slopes", "Flat land", "Water", "Forest"],
        ["A contour line joins points of equal…", "Height above sea level", "Temperature", "Population", "Rainfall"]
      ] },
      { name: "Data from above", qs: [
        ["Collecting information about Earth from satellites or aircraft is called…", "Remote sensing", "Field sketching", "Interviewing", "Surveying on foot"],
        ["GPS works out your position by…", "Receiving signals from several satellites", "Measuring wind speed", "Reading street signs", "Listening to radio music"],
        ["A choropleth map shows data by…", "Shading areas in different {colour}s", "Using only arrows", "Drawing cartoons", "Building 3D models"],
        ["Which of these is primary data?", "Measurements you collect yourself in the field", "A chart in a textbook", "A map in a newspaper", "Statistics on a website"]
      ] },
      { name: "Analysing layers", qs: [
        ["A buffer zone in GIS is…", "An area drawn a set distance around a feature", "A type of soil", "A satellite orbit", "A map title"],
        ["To find homes at risk of flooding, which two layers are most useful?", "Flood zones and housing locations", "Bus routes and school names", "Shop opening hours and parks", "Mountain names and roads"],
        ["Overlaying map layers helps planners…", "See how different features relate in the same place", "Make maps blank", "Delete old data", "Change the weather"],
        ["In a six-figure grid reference like 345 672, which value comes first?", "The easting (across)", "The northing (up)", "The height", "The scale"]
      ] },
      { name: "Solving community problems", qs: [
        ["A town wants a new park that everyone can walk to. Which GIS analysis helps most?", "Mapping walking distance from homes", "Counting cloud types", "Measuring rock hardness", "Sorting street names alphabetically"],
        ["Why should GIS data be kept up to date?", "Old data can lead to poor decisions", "New data is always wrong", "Places never change", "It makes maps heavier"],
        ["Which layer helps choose a site for a new school away from heavy traffic?", "Road traffic volumes", "Average shoe size", "{Favourite} foods", "Phone brands"],
        ["A heat map of a city's surface temperatures can help planners decide where to…", "Plant trees to cool hot areas", "Move the city's rivers", "Stop the sunrise", "Build in volcano craters"]
      ] }
    ],

    "plate-hazard-observatory": [
      { name: "Inside the Earth", qs: [
        ["What are Earth's layers, from the outside in?", "Crust, mantle, outer core, inner core", "Core, crust, mantle, sky", "Mantle, crust, core, ocean", "Crust, core, mantle, crust"],
        ["Earth's outer layer is broken into large pieces called…", "Tectonic plates", "Continents", "Tiles", "Islands"],
        ["What mainly drives plate movement?", "Convection currents in the mantle", "The Moon's light", "Ocean waves", "Wind"],
        ["Plates move at about the speed that…", "Fingernails grow (a few cm per year)", "A car drives on a highway", "A person walks", "Light travels"]
      ] },
      { name: "Plate boundaries", qs: [
        ["Where two plates move apart, the boundary is…", "Divergent (constructive)", "Convergent (destructive)", "Transform (conservative)", "Frozen"],
        ["Where two plates push together, the boundary is…", "Convergent (destructive)", "Divergent (constructive)", "Transform (conservative)", "Neutral"],
        ["The San Andreas Fault in California is an example of a…", "Transform boundary", "Divergent boundary", "Hotspot", "Ocean trench"],
        ["Mid-ocean ridges form at…", "Divergent boundaries", "Transform boundaries", "Convergent boundaries", "The poles"]
      ] },
      { name: "Volcano watch", qs: [
        ["Molten rock below Earth's surface is called…", "Magma", "Lava", "Ash", "Basalt"],
        ["The Ring of Fire surrounds which ocean?", "Pacific", "Atlantic", "Indian", "Arctic"],
        ["Hawaii's volcanoes formed over a…", "Hotspot", "Transform boundary", "Glacier", "Ocean trench"],
        ["Which instrument detects the ground swelling as magma rises under a volcano?", "Tiltmeter", "Barometer", "Rain gauge", "Anemometer"]
      ] },
      { name: "Earthquake station", qs: [
        ["The point on the surface directly above where an earthquake starts is the…", "Epi{centre}", "Focus", "Fault line", "Crater"],
        ["Earthquakes are recorded with a…", "Seismometer", "Thermometer", "Telescope", "Barometer"],
        ["Which seismic waves arrive at a station first?", "P-waves", "S-waves", "Surface waves", "Tsunami waves"],
        ["Each step of 1 on the moment magnitude scale releases about how much more energy?", "About 32 times", "Exactly 2 times", "The same amount", "100 000 times"]
      ] },
      { name: "Keeping people safe", qs: [
        ["Disaster risk depends on the hazard and…", "How vulnerable people and places are", "The day of the week", "The {colour} of buildings", "Nothing else"],
        ["Which design helps buildings survive earthquakes?", "Flexible frames and deep foundations", "Heavy loose bricks on roofs", "Walls made only of glass", "Building on loose sand"],
        ["During an earthquake indoors, the safest action is to…", "Drop, cover and hold on", "Run outside under power lines", "Stand next to windows", "Use the {lift}"],
        ["How do earthquake early warning systems save lives?", "They give people seconds to take cover", "They stop earthquakes", "They move plates apart", "They cool volcanoes down"]
      ] }
    ]
  };
})();

/*
 * LOCAL QUESTIONS — extra questions for one country only. They join that level's pool, so players in that
 * country sometimes get them. Format: LOCAL_QUESTIONS[country][gameId][levelIndex] = [questions as above].
 * India: examples drawn from the NCERT EVS, Science and Social Science (Geography) books for the same topics.
 */
window.LOCAL_QUESTIONS = {
  in: {
    "seed-to-sunflower": {
      1: [["Most of India's rain falls in which season, helping crops grow?", "The monsoon", "Winter", "Spring", "Autumn"]],
      4: [["Which plant gives us tea leaves, grown in Assam and Darjeeling?", "The tea plant", "The mango tree", "The banyan tree", "The lotus"]]
    },
    "critter-homes": {
      0: [["What is India's national animal?", "Tiger", "Lion", "Elephant", "Camel"]],
      1: [["Which animal lives high in the snowy Himalayas?", "Snow leopard", "Camel", "Crocodile", "Dolphin"]]
    },
    "compass-kite": {
      0: [["On a map of India, the Arabian Sea is to the…", "West", "East", "North", "South"]],
      3: [["On a map of India, in which direction are the Himalayas from Chennai?", "North", "South", "East", "West"]]
    },
    "seven-continents-postcard": {
      2: [["Which ocean lies to the south of India?", "Indian Ocean", "Arctic Ocean", "Atlantic Ocean", "Southern Ocean"]],
      4: [["The Taj Mahal is in which country?", "India", "China", "Egypt", "Japan"]]
    },
    "food-web-weaver": {
      1: [["India's national bird, the peacock, eats seeds, insects and small snakes. It is a…", "Omnivore", "Herbivore", "Producer", "Decomposer"]],
      4: [["The Sundarbans mangrove forest is home to which big cat?", "Bengal tiger", "Snow leopard", "Cheetah", "Jaguar"]]
    },
    "force-lab-racers": {
      1: [["Why do bicycle tyres have grooves?", "To increase friction with the road", "To make the cycle heavier", "To reduce gravity", "To make more noise"]],
      4: [["Which renewable energy source powers many homes and farms in sunny Rajasthan?", "Solar energy", "Coal", "Diesel", "Kerosene"]]
    },
    "river-engineer": {
      1: [["Where does the river Ganga begin?", "At the Gangotri Glacier in the Himalayas", "In the Thar Desert", "In the Arabian Sea", "In the Western Ghats"]],
      2: [["Where the Ganga and Brahmaputra reach the sea, they form the world's largest…", "Delta", "Glacier", "Desert", "Volcano"]]
    },
    "latitude-lighthouse": {
      1: [["Indian Standard Time (IST) is set by which line of longitude?", "82.5° E", "0°", "180°", "45° W"]],
      2: [["Which line of latitude passes through the middle of India?", "Tropic of Cancer", "Equator", "Arctic Circle", "Tropic of Capricorn"]]
    },
    "outbreak-lab": {
      1: [["Mosquitoes can spread which disease, common in the monsoon?", "Dengue", "Chickenpox", "The common cold", "Measles"]],
      3: [["India's huge vaccination drive helped it become free of which disease in 2014?", "Polio", "The common cold", "Diabetes", "Asthma"]]
    },
    "reaction-rush": {
      0: [["In ancient India, who suggested that matter is made of tiny particles called 'parmanu'?", "Acharya Kanad", "Aryabhata", "C. V. Raman", "Homi Bhabha"]],
      4: [["Turmeric (haldi) turns red in soapy water. This shows the soap solution is…", "Basic (alkaline)", "Acidic", "Neutral", "A metal"]]
    },
    "gis-field-office": {
      1: [["Which organisation makes the official topographic maps of India?", "Survey of India", "Indian Railways", "India Post", "The Reserve Bank of India"]],
      2: [["What is India's own satellite navigation system, like GPS, called?", "NavIC", "Chandrayaan", "Mangalyaan", "Aadhaar"]]
    },
    "plate-hazard-observatory": {
      1: [["The Himalayas formed when the Indian Plate pushed into which plate?", "Eurasian Plate", "Pacific Plate", "African Plate", "Nazca Plate"]],
      2: [["India's only active volcano is on which island?", "Barren Island", "Sri Lanka", "Majuli", "Elephanta"]]
    }
  }
};
