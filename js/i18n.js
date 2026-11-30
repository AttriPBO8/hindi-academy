/* LANGUAGE — English or Hindi (हिन्दी).
 * The first page asks the player to choose. The choice is saved on this device ("gfa:lang").
 * T("English text") returns the Hindi text when Hindi is chosen; {name} parts are filled in from vars.
 * Quiz questions in Hindi live in js/question-bank-hi.js. English-language quizzes (if added later,
 * subject "english") are never translated. */
(function () {
  let lang = "en";
  try { lang = JSON.parse(localStorage.getItem("gfa:lang")) || "en"; } catch (e) {}
  if (lang !== "hi") lang = "en";

  const HI = {
    // menus and buttons
    "Change language": "भाषा बदलें",
    "Free games for India": "भारत के लिए मुफ़्त खेल",
    "Choose a game": "एक खेल चुनें",
    "Every game has 5 levels. Get {a} of {b} right to unlock the next one. Questions and answers are shuffled each time you play.":
      "हर खेल में 5 स्तर हैं। अगला स्तर खोलने के लिए {b} में से {a} सही करें। हर बार खेलने पर प्रश्न और उत्तर बदल जाते हैं।",
    "No sign-up needed. Stars are saved on this device only.": "साइन-अप की ज़रूरत नहीं। आपके सितारे केवल इसी डिवाइस पर सहेजे जाते हैं।",
    "Your stars are saved to your account, on every device.": "आपके सितारे आपके खाते में सहेजे जाते हैं, हर डिवाइस पर।",
    "Tap to carry on with your game": "अपना खेल जारी रखने के लिए यहाँ टैप करें",
    "Tap a game to play": "खेलने के लिए किसी खेल पर टैप करें",
    "Ages 6–10": "आयु 6–10", "Ages 10–14": "आयु 10–14", "Ages 14–18": "आयु 14–18",
    "Explorers": "खोजी", "Navigators": "पथ-प्रदर्शक", "Pioneers": "अग्रणी",
    "Science": "विज्ञान", "Geography": "भूगोल", "EVS · Science": "पर्यावरण अध्ययन · विज्ञान", "EVS · Geography": "पर्यावरण अध्ययन · भूगोल",
    "Level {a} of {b}": "स्तर {a} / {b}",
    "5 levels · Not started": "5 स्तर · अभी शुरू नहीं किया",
    "{a} of {b} bonus levels open": "{b} में से {a} बोनस स्तर खुले",
    "{b} bonus levels to earn": "जीतने के लिए {b} बोनस स्तर",
    "All games": "सभी खेल",
    "New!": "नया!",
    "Locked": "बंद",
    "{a} of {b} stars collected. Replaying a level gives you new questions.": "{b} में से {a} सितारे मिले। स्तर दोबारा खेलने पर नए प्रश्न मिलते हैं।",
    "Bonus levels": "बोनस स्तर",
    "Bonus: ": "बोनस: ",
    "Mixed Challenge": "मिली-जुली चुनौती", "Master Round": "मास्टर राउंड",
    "Earn these by telling us what you think. Tap 👍 or 👎 on questions, levels or the story. Both count the same! You have given {n} {t} in this game.":
      "हमें अपनी राय बताकर इन्हें जीतें। प्रश्नों, स्तरों या कहानी पर 👍 या 👎 टैप करें। दोनों बराबर गिने जाते हैं! इस खेल में आपने {n} {t} दिए हैं।",
    "Do you like this game?": "क्या आपको यह खेल पसंद है?",
    "Tap Level {n} to play": "खेलने के लिए स्तर {n} पर टैप करें",
    "Level {n}": "स्तर {n}",
    "Question {a} of {b}": "प्रश्न {a} / {b}",
    "{n} in a row!": "लगातार {n} सही!",
    "Tap the answer you think is right": "जो उत्तर आपको सही लगे, उस पर टैप करें",
    "The answer is": "सही उत्तर है",
    "See my stars": "मेरे सितारे देखें", "Next question": "अगला प्रश्न",
    "Did you like this question?": "क्या आपको यह प्रश्न पसंद आया?",
    "Tap to see your stars": "अपने सितारे देखने के लिए टैप करें", "Tap for the next question": "अगले प्रश्न के लिए टैप करें",
    "Quick review: tap 👍 or 👎 for any question (optional)": "छोटी समीक्षा: किसी भी प्रश्न के लिए 👍 या 👎 टैप करें (वैकल्पिक)",
    "Perfect score!": "पूरे अंक!", "Level complete!": "स्तर पूरा हुआ!", "So close! Every try grows your brain.": "बस थोड़ा-सा रह गया! हर कोशिश से दिमाग़ बढ़ता है।",
    "Level {n} is now open!": "स्तर {n} अब खुल गया है!",
    "You got {a} of {b} right.": "आपने {b} में से {a} सही किए।",
    "Get {n} right to unlock the next level. Each try brings new questions.": "अगला स्तर खोलने के लिए {n} सही करें। हर बार नए प्रश्न आते हैं।",
    "Get {n} right to earn stars. Each try brings new questions.": "सितारे पाने के लिए {n} सही करें। हर बार नए प्रश्न आते हैं।",
    "Did you like this level?": "क्या आपको यह स्तर पसंद आया?",
    "Play again": "फिर से खेलें", "Try again": "फिर से कोशिश करें", "Level map": "स्तरों का नक्शा",
    "Tap to play Level {n}": "स्तर {n} खेलने के लिए टैप करें",
    "Tap to play again with new questions": "नए प्रश्नों के साथ फिर से खेलने के लिए टैप करें",
    "Tap to try again. You'll get new questions": "फिर से कोशिश करने के लिए टैप करें। आपको नए प्रश्न मिलेंगे",
    "Certificate of completion": "पूर्णता प्रमाणपत्र",
    "You finished {g}!": "आपने {g} पूरा कर लिया!",
    "{a} of {b}": "{b} में से {a}",
    "Skills you practised:": "आपने इन कौशलों का अभ्यास किया:",
    "Did you like this game?": "क्या आपको यह खेल पसंद आया?",
    "Play again any time for a fresh set of questions. The full academy adds more levels, sandbox play and new topics. Ask a grown-up if you would like to join.":
      "नए प्रश्नों के लिए कभी भी फिर से खेलें। पूरी अकादमी में और स्तर, खुला खेल और नए विषय हैं। जुड़ना चाहें तो किसी बड़े से पूछें।",
    "Try another game": "कोई और खेल खेलें", "Back to the levels": "स्तरों पर वापस जाएँ",
    "Tap to try another game": "कोई और खेल खेलने के लिए टैप करें",
    // quests
    "Quest map": "खोज का नक्शा", "{n} quizzes done": "{n} क्विज़ पूरे", "{n} left": "{n} बाक़ी", "Now: Level {n}": "अभी: स्तर {n}", "All quests complete!": "सारी खोजें पूरी!",
    "Each level has {q} quizzes of 3 questions. Get 2 right to clear a quiz. Clear {n} quizzes to open the next level.":
      "हर स्तर में 3-3 प्रश्नों के {q} क्विज़ हैं। क्विज़ पार करने के लिए 2 सही करें। अगला स्तर खोलने के लिए {n} क्विज़ पार करें।",
    "{a} of {b} quizzes done · {c} left": "{b} में से {a} क्विज़ पूरे · {c} बाक़ी", "Quiz {n}": "क्विज़ {n}", "Quiz {a} of {b}": "क्विज़ {a} / {b}",
    "Clear {n} quizzes to open Level {l}": "स्तर {l} खोलने के लिए {n} और क्विज़ पार करें", "Tap to play the next quiz": "अगला क्विज़ खेलने के लिए टैप करें",
    "Next quiz": "अगला क्विज़", "Get {n} right to clear this quiz. Try again with new questions.": "यह क्विज़ पार करने के लिए {n} सही करें। नए प्रश्नों के साथ फिर कोशिश करें।",
    // feedback and animations
    "Great thinking!": "बहुत बढ़िया सोचा!", "Spot on!": "बिल्कुल सही!", "You got it!": "आपने कर दिखाया!", "Nice work!": "शाबाश!", "Excellent!": "उत्कृष्ट!",
    "Good try!": "अच्छी कोशिश!", "Nearly there!": "बस पहुँचने ही वाले हो!", "Nice effort!": "अच्छा प्रयास!", "Keep going!": "आगे बढ़ते रहो!",
    "Yes!": "हाँ!", "Brilliant!": "शानदार!", "Super!": "सुपर!", "Nailed it!": "कमाल कर दिया!", "Wow!": "वाह!",
    "Learning moment": "सीखने का पल", "Growing every try": "हर कोशिश से आगे", "Let's remember that one": "इसे याद रखते हैं", "Good thinking, try the next one": "अच्छा सोचा, अगला प्रयास करो",
    "Animations: Full": "एनिमेशन: पूरा", "Animations: Calm": "एनिमेशन: शांत", "Switch between full and calm animations": "पूरे और शांत एनिमेशन के बीच बदलें",
    "Sound: On": "आवाज़: चालू", "Sound: Off": "आवाज़: बंद", "Turn sounds on or off": "आवाज़ चालू या बंद करें",
    // how to play
    "How to play": "कैसे खेलें", "Pick a game": "एक खेल चुनें", "Tap the right answer": "सही उत्तर पर टैप करें",
    "Get 2 of 3 right to clear the level": "स्तर पार करने के लिए 3 में से 2 सही करें", "The next level opens. Keep going!": "अगला स्तर खुल जाता है। आगे बढ़ते रहो!",
    "Watch again": "फिर से देखें", "Let's play!": "चलो खेलें!", "2 of 3 right clears a level": "3 में से 2 सही = स्तर पार",
    "What does a sunflower grow from?": "सूरजमुखी किससे उगता है?", "A rock": "पत्थर", "A seed": "बीज", "An egg": "अंडा", "A leaf": "पत्ती",
    "Level 1 complete!": "स्तर 1 पूरा!", "Level 2 is open!": "स्तर 2 खुल गया!",
    "Pebble Bridge": "कंकड़ पुल", "Seed to Sunflower": "बीज से सूरजमुखी", "Compass Kite": "दिशा पतंग",
    // likes, rewards, story clip
    "Did you like this?": "क्या आपको यह पसंद आया?", "I like this": "मुझे यह पसंद है", "Like": "पसंद", "Not for me": "मेरे लिए नहीं",
    "Thanks!": "धन्यवाद!", "Changed. Thanks!": "बदल दिया। धन्यवाद!", "What did you like?": "आपको क्या पसंद आया?", "What was wrong?": "क्या ठीक नहीं था?", "optional": "वैकल्पिक",
    "Fun": "मज़ेदार", "I learned something": "मैंने कुछ सीखा", "Nice pictures": "अच्छे चित्र",
    "Too hard": "बहुत कठिन", "Too easy": "बहुत आसान", "Confusing": "उलझन वाला", "Boring": "उबाऊ", "Too long": "बहुत लंबा",
    "Your job: answer 3 questions in each level, all about {t}.": "आपका काम: हर स्तर में 3 प्रश्नों के उत्तर दें, विषय: {t}।",
    "Get 2 right to open the next level. Missed one? Try again with brand new questions!": "अगला स्तर खोलने के लिए 2 सही करें। कोई छूट गया? बिल्कुल नए प्रश्नों के साथ फिर कोशिश करें!",
    "Tap 👍 or 👎 to tell us what you think and earn bonus levels.": "अपनी राय बताने के लिए 👍 या 👎 टैप करें और बोनस स्तर जीतें।",
    "Ready? Tap Level 1 to start!": "तैयार? शुरू करने के लिए स्तर 1 पर टैप करें!",
    "Play the story": "कहानी चलाएँ", "Story clip": "कहानी", "{n} seconds": "{n} सेकंड", "Did you like the story?": "क्या आपको कहानी पसंद आई?", "Playing…": "चल रही है…",
    "Your helper rewards": "आपके इनाम", "You have {n} {name}.": "आपके पास {n} {name} हैं।",
    "Tap 👍 or 👎 while you play to tell us what you think. Every honest answer counts the same, and each game gives you bonus levels: 3 {t} opens the {a}, 8 {t} opens the {b}.":
      "खेलते समय 👍 या 👎 टैप करके अपनी राय बताएँ। हर सच्चा जवाब बराबर गिना जाता है, और हर खेल में बोनस स्तर हैं: 3 {t} से {a} खुलता है, 8 {t} से {b}।",
    "First badge": "पहला बैज", "{n} more for {name}": "{name} के लिए {n} और", "All badges earned!": "सारे बैज मिल गए!",
    "Your taps and likes help us make better games. They stay on this device and are never sent anywhere. No names are ever asked for.":
      "आपके टैप और पसंद हमें बेहतर खेल बनाने में मदद करते हैं। ये इसी डिवाइस पर रहते हैं और कहीं नहीं भेजे जाते। कभी किसी का नाम नहीं पूछा जाता।",
    "Stop saving my taps": "मेरे टैप सहेजना बंद करें", "Start saving my taps again": "मेरे टैप फिर से सहेजें"
  };

  function t(str, vars) {
    let out = lang === "hi" && HI[str] != null ? HI[str] : str;
    if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return out;
  }
  function apply() {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang === "hi" ? "hi" : "en";
  }
  function set(l) {
    lang = l === "hi" ? "hi" : "en";
    try { localStorage.setItem("gfa:lang", JSON.stringify(lang)); } catch (e) {}
    apply();
  }
  apply();
  window.I18N = { t, set, isHi: () => lang === "hi", get lang() { return lang; }, HI };
})();
