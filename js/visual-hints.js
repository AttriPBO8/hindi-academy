/*
 * VISUAL HINTS — picture clues for questions and answer choices.
 * Each row is [pattern, emoji]. The first rows that match a question's words become the picture
 * shown above it (up to 3). An answer choice gets the first emoji whose pattern matches it.
 * Add rows here to give more questions or answers a picture. More specific words go first.
 */
window.VISUAL_HINTS = [
  // directions
  [/\bnorth-east\b/i, "↗️"], [/\bnorth-west\b/i, "↖️"], [/\bsouth-east\b/i, "↘️"], [/\bsouth-west\b/i, "↙️"],
  [/^north$/i, "⬆️"], [/^south$/i, "⬇️"], [/^east$/i, "➡️"], [/^west$/i, "⬅️"],
  [/\bcompass\b/i, "🧭"], [/\bturn\b/i, "🔄"], [/\bkite\b/i, "🪁"],
  // maps and geography
  [/\bmap\b|\bmaps\b|\blegend\b|\bgrid\b/i, "🗺️"], [/\bscale\b/i, "📏"], [/\bcontour/i, "⛰️"], [/\bsatellite|remote sensing|\bgps\b/i, "🛰️"],
  [/\bgis\b|\blayer/i, "🗂️"], [/\bpark\b/i, "🌳"], [/\bschool/i, "🏫"], [/\bhomes?\b|\bhousing\b/i, "🏠"], [/\btraffic|\broads?\b|\bbus\b/i, "🚦"],
  [/\bheat map|\bhot areas/i, "🌡️"], [/\bstreet\b|\btown\b|\bcity\b|\bcities\b/i, "🏙️"], [/\bcapital/i, "🏛️"],
  [/\bequator\b/i, "🌐"], [/\blatitude|\blongitude|\bmeridian|\bcoordinates?\b|\bhemisphere/i, "🌐"], [/\btropic|\barctic circle|\bantarctic circle/i, "🌐"],
  [/\bnorth pole\b|\bpoles\b|\bpolar\b|\bicy\b/i, "🧊"], [/\bship\b|\bharbour|\bharbor/i, "🚢"], [/\blighthouse/i, "🗼"],
  [/\bantarctica\b/i, "🧊"], [/\bafrica\b|\beurope\b/i, "🌍"], [/\bnorth america\b|\bsouth america\b/i, "🌎"], [/\basia\b|\boceania\b|\baustralia\b/i, "🌏"],
  [/\bcontinent/i, "🌍"], [/\bocean\b|\bsea\b|\bcoral reef\b/i, "🌊"], [/\bpostcard|\bletters?\b/i, "✉️"],
  [/\bpyramid/i, "🔺"], [/\bkangaroo|\bjoey\b/i, "🦘"], [/\bpanda/i, "🐼"], [/\bamazon|\brainforest/i, "🌴"], [/\bdesert\b/i, "🏜️"], [/\bgrassland/i, "🌾"],
  [/\bmountains?\b|\bplateau\b|\bsteep\b/i, "⛰️"], [/\bglacier|\bice sheet\b/i, "🧊"],
  // rivers and water
  [/\bwaterfall/i, "💦"], [/\bdam\b|\blevee/i, "🧱"], [/\bdelta\b|\bmeander|\boxbow|\btributar|\briver/i, "🏞️"], [/\bflood/i, "🌊"],
  [/\bevaporat|\bvapou?r\b|\bsteam\b/i, "♨️"], [/\bcondensation|\bclouds?\b/i, "☁️"], [/\bprecipitation|\brain\b|\bsnow\b|\bhail\b/i, "🌧️"],
  [/\bwater\b|\bdrink|\bjuice\b/i, "💧"], [/\berosion|\bsediment|\bdeposition|\bsoil\b/i, "🪨"], [/\bplastic|\brubbish|\bpollution|\blitter\b|\bpaint\b/i, "🗑️"],
  // earth and hazards
  [/\bvolcan|\bmagma|\blava\b|\bring of fire|\bhotspot/i, "🌋"], [/\bearthquake|\bseismic|\bseismometer|\bepicent|\bmagnitude|\bp-waves/i, "📈"],
  [/\bplates?\b|\btectonic|\bfault\b|\bboundar|\bridge/i, "🧩"], [/\bmantle|\bcrust\b|\bcore\b|\blayers\b/i, "🌏"], [/\bbuildings?\b|\bfoundations\b/i, "🏢"],
  [/\bdrop, cover/i, "🛡️"], [/\bwarning/i, "🚨"], [/\blift\b|\belevator\b/i, "🛗"], [/\bwindows?\b/i, "🪟"],
  // weather and sky
  [/\bsun\b|\bsunlight|\bsolar\b|\blight\b/i, "☀️"], [/\bmoon\b/i, "🌙"], [/\bwinter\b/i, "❄️"], [/\bsummer\b|\bwarm\b/i, "☀️"], [/\bspring\b/i, "🌱"],
  [/\bcold\b|\bfrozen|\bfreez/i, "🥶"], [/\bwind\b|\bblown|\bair\b/i, "💨"], [/\bdark\b|\bdarkness\b|\bcupboard/i, "🌑"],
  // plants
  [/\bsunflower/i, "🌻"], [/\bdandelion|\bfluffy/i, "🌼"], [/\bflowers?\b|\bpetals?\b|\bnectar|\bpollen|\bpollinat/i, "🌸"],
  [/\broots?\b/i, "🫚"], [/\bleaf\b|\bleaves\b/i, "🍃"], [/\bstem\b/i, "🌿"], [/\bseedling|\bgerminat|\bgrow/i, "🌱"], [/\bseeds?\b/i, "🌰"],
  [/\btrees?\b|\bforest/i, "🌳"], [/\bplants?\b|\bproducer|\bgrass\b|\balgae\b/i, "🌿"], [/\bmushroom|\bfung/i, "🍄"],
  // foods
  [/\bcarrot/i, "🥕"], [/\bapple/i, "🍎"], [/\bpear\b/i, "🍐"], [/\bbanana/i, "🍌"], [/\blemon/i, "🍋"], [/\bpeach/i, "🍑"], [/\bgrapes/i, "🍇"],
  [/\blettuce/i, "🥬"], [/\bbroccoli/i, "🥦"], [/\bpea\b/i, "🫛"], [/\bpotato/i, "🥔"], [/\bcelery/i, "🥬"], [/\bpizza/i, "🍕"], [/\bmuffin/i, "🧁"],
  [/\bsugar\b/i, "🍬"], [/\bsalt\b/i, "🧂"], [/\bmilk\b/i, "🥛"], [/\bfoods?\b|\bcook/i, "🍽️"],
  // animals
  [/\bdog\b/i, "🐶"], [/\bcat\b/i, "🐱"], [/\bfrogs?\b|\btadpole/i, "🐸"], [/\bshark/i, "🦈"], [/\beagle/i, "🦅"], [/\bowl\b/i, "🦉"],
  [/\bsnakes?\b/i, "🐍"], [/\bturtle/i, "🐢"], [/\bants?\b/i, "🐜"], [/\bspider/i, "🕷️"], [/\bworms?\b/i, "🪱"], [/\bmouse\b|\bmice\b/i, "🐭"],
  [/\brabbits?\b/i, "🐰"], [/\bhorse/i, "🐴"], [/\blizard/i, "🦎"], [/\bdolphin/i, "🐬"], [/\bcamel/i, "🐪"], [/\bsquirrel/i, "🐿️"], [/\bdeer\b/i, "🦌"],
  [/\bduck/i, "🦆"], [/\bpolar bear/i, "🐻‍❄️"], [/\blions?\b/i, "🦁"], [/\bcow\b/i, "🐄"], [/\bkoala/i, "🐨"], [/\bfox\b/i, "🦊"],
  [/\bgiraffe/i, "🦒"], [/\bchameleon/i, "🦎"], [/\bcaterpillar|\bbutterfl/i, "🦋"], [/\bbees?\b/i, "🐝"], [/\bwhale/i, "🐋"], [/\bpenguin/i, "🐧"],
  [/\bcrocodile/i, "🐊"], [/\bsalmon|\bfish\b/i, "🐟"], [/\bheron|\bhawk|\bbirds?\b/i, "🐦"], [/\bcrab/i, "🦀"], [/\bmosquito|\binsects?\b/i, "🦟"],
  [/\btick\b/i, "🪲"], [/\bcalf\b/i, "🐄"], [/\bkitten/i, "🐱"], [/\bchick\b/i, "🐥"], [/\bfeathers?\b/i, "🪶"], [/\bfur\b/i, "🧥"], [/\bwebbed|\bswim/i, "🏊"],
  [/\beggs?\b/i, "🥚"], [/\bmammal/i, "🐾"], [/\bpredat|\bcarnivore|\bmeat\b/i, "🥩"], [/\bherbivore/i, "🌿"], [/\bomnivore/i, "🍽️"],
  [/\bfood (chain|web)|\becosystem|\bwetland|\bbiodiversity|\bhabitat/i, "🕸️"], [/\banimals?\b|\bcritter/i, "🐾"],
  // body, health, microbes
  [/\bvirus|\bpathogen|\bmicrob|\bbacteri|\bgerms?\b|\boutbreak|\bcold-like|\bcommon cold|\bchickenpox/i, "🦠"],
  [/\bwash|\bsoap|\bhand gel/i, "🧼"], [/\bcough|\bsick\b|\bdroplets/i, "🤧"], [/\bvaccin/i, "💉"], [/\bantibiotic|\bmedicine|\bprescribed|\bpainkiller/i, "💊"],
  [/\bblood|\bwhite blood|\bplatelets/i, "🩸"], [/\bantibod|\bimmun|\bdefen[cs]e/i, "🛡️"], [/\bskin\b/i, "✋"], [/\bbones?\b/i, "🦴"], [/\bheart\b/i, "❤️"],
  [/\bbreathe/i, "🫁"], [/\bdata\b|\bstatistics|\bchart/i, "📊"], [/\bfair test|\bcompare/i, "⚖️"], [/\bepidemiolog/i, "📊"],
  // chemistry
  [/\batoms?\b|\bprotons?|\belectrons?|\bneutrons?|\bnucleus|\batomic/i, "⚛️"], [/\bperiodic|\belements?\b|\bnoble gas/i, "🧪"],
  [/\breaction|\breactant|\bcatalyst|\bproducts\b/i, "⚗️"], [/\bacid|\balkali|\bph\b/i, "🧪"], [/\bmolecule|\bbond|\bformula|\bco₂|\bh₂o|\bch₄/i, "🔗"],
  [/\bmetal|\biron\b|\bmagnesium/i, "🔩"], [/\bmelt|\btemperature|\bheat\b/i, "🌡️"], [/\bgas\b|\boxygen|\bhydrogen|\bcarbon dioxide|\bsmoke\b|\bhelium/i, "💨"],
  [/\bgreen chemistry|\bwaste\b|\brecycl/i, "♻️"],
  // forces and energy
  [/\bparachute/i, "🪂"], [/\bbike|\bbrakes?\b/i, "🚲"], [/\bracing|\bcart\b|\bcarts\b|\bcar\b|\bcars\b/i, "🏎️"], [/\bramp\b|\bslope\b/i, "📐"],
  [/\bgravity|\bfalling|\bpulls objects/i, "🍎"], [/\bfriction|\brough|\bgravel|\bcarpet/i, "🧱"], [/\bice\b/i, "🧊"], [/\bmagnet/i, "🧲"],
  [/\bpush|\bpull|\bforces?\b|\bnewton/i, "💪"], [/\bspeed|\bfastest|\bm\/s\b/i, "⏱️"], [/\benergy|\belectric/i, "⚡"], [/\bcoal\b|\boil\b|\bnatural gas/i, "🛢️"],
  [/\bsound|\bnoise/i, "🔊"], [/\bwall\b/i, "🧱"],
  // maths
  [/\bpebbles?\b/i, "🪨"], [/\bbridge/i, "🌉"], [/\bcoins?\b|\bmoney|\bcosts?\b|\bprice|\bpay with\b/i, "🪙"],
  [/\bnotebooks?|\bpen\b|\bruler\b|\bstickers/i, "✏️"], [/\bwatering can|\bseed packets/i, "🪴"], [/\bboat|\bseesaw|\bbalance/i, "⚖️"],
  [/\bgear/i, "⚙️"], [/\bpercent|%/i, "💯"], [/\bfraction|\bdecimal/i, "🍕"], [/\bballoon/i, "🎈"], [/\bparabola|\bvertex|\bquadratic|x²/i, "📈"],
  [/\btriangle|\bhypotenuse|\bangle|\bsin\b|\bcos\b|\btan\b|°/i, "📐"], [/\btower|\bmast\b/i, "🗼"], [/\bcable/i, "🪢"],
  // extra coverage
  [/\bdirection/i, "🧭"], [/\bneedle\b/i, "🧭"], [/\boceans\b/i, "🌊"], [/\bconsumer/i, "🍽️"], [/\bdecomposer/i, "🍄"],
  [/\bmicroorganism|\bdisease/i, "🦠"], [/\bpopulations?\b|\bpeople\b/i, "👥"], [/\bparticle|\bcharge\b/i, "⚛️"], [/\bchemical|\bsodium/i, "🧪"],
  [/\bmolten rock/i, "🌋"], [/\bdisaster|\bhazard/i, "🚨"],
  [/f\(x\)|\bslope\b|\bline through|\bequation/i, "📈"], [/\bsolve\b/i, "⚖️"], [/×|÷/, "🧮"], [/\bright triangle\b/i, "📐"], [/\bexact value/i, "📐"],
  // India
  [/\bbicycle|\btyres?\b/i, "🚲"], [/\btiger/i, "🐅"], [/\bpeacock|\bpeafowl/i, "🦚"], [/\bleopard|\bcheetah|\bjaguar/i, "🐆"], [/\belephant/i, "🐘"], [/\bhimalaya/i, "🏔️"],
  [/\bmonsoon/i, "🌧️"], [/\btea\b/i, "🍵"], [/\btaj mahal/i, "🕌"], [/\bturmeric|\bhaldi/i, "🧪"], [/₹\d+ note|\bnotes?\b/i, "💵"], [/\bganga|\bbrahmaputra/i, "🏞️"],
];
