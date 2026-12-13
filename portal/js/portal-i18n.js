/* Sign-in page, account bar, progress map and admin portal in English or Hindi.
 * Uses the same language choice as the games ("gfa:lang" on this device). P("English text", {vars}) gives the
 * Hindi text when Hindi is chosen. Messages from the server are translated here too. */
(function () {
  let lang = "en";
  try { lang = JSON.parse(localStorage.getItem("gfa:lang")) || "en"; } catch (e) {}
  if (lang !== "hi") lang = "en";
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "hi" || q === "en") { lang = q; try { localStorage.setItem("gfa:lang", JSON.stringify(q)); } catch (e) {} }

  const HI = {
    // quiz sets, uploaded quizzes and certificates
    "My quiz sets": "मेरे क्विज़ सेट", "My certificates": "मेरे प्रमाणपत्र", "Finish every quiz in a set to earn a certificate.": "सेट की हर क्विज़ पूरी करें और प्रमाणपत्र पाएँ।",
    "Assigned to you": "आपको दिया गया", "Due today": "आज अंतिम तिथि", "Due tomorrow": "कल अंतिम तिथि",
    "Due in {n} days ({d})": "{n} दिन में पूरा करें ({d})", "Overdue since {d}": "{d} से बाकी", "No quiz sets yet.": "अभी कोई क्विज़ सेट नहीं।",
    "{done} of {total} quizzes finished": "{total} में से {done} क्विज़ पूरी", "{n} of {of} levels": "{of} में से {n} स्तर", "{n}/{of} levels": "{n}/{of} स्तर",
    "Open my certificate": "मेरा प्रमाणपत्र खोलें", "{stars} of {max} stars": "{max} में से {stars} सितारे", "{n} due soon": "{n} जल्द पूरे करने हैं", "{n} to finish": "{n} पूरे करने हैं",
    "You finished the quiz set “{t}” and earned a certificate!": "आपने क्विज़ सेट “{t}” पूरा किया और प्रमाणपत्र पाया!",
    "Loading the quiz…": "क्विज़ खुल रही है…", "Back to my quiz sets": "मेरे क्विज़ सेट पर वापस", "Quiz": "क्विज़", "Classes {b}": "कक्षा {b}",
    "Quiz not found.": "क्विज़ नहीं मिली।", "Certificate not found.": "प्रमाणपत्र नहीं मिला।",
    "Clear every level to finish this quiz. You need {pct}% right to clear a level.": "यह क्विज़ पूरी करने के लिए हर स्तर पार करें। एक स्तर पार करने के लिए {pct}% सही उत्तर चाहिए।",
    "Levels": "स्तर", "{n} questions": "{n} प्रश्न", "{n} of 3 stars": "3 में से {n} सितारे",
    "Question {n} of {of}": "{of} में से प्रश्न {n}", "Score {s}": "अंक {s}", "Correct!": "सही!", "Not quite.": "सही नहीं।",
    "Next question": "अगला प्रश्न", "See my result": "मेरा परिणाम देखें", "Level cleared!": "स्तर पार!", "Almost! Try again to clear this level.": "बस थोड़ा और! यह स्तर पार करने के लिए फिर कोशिश करें।",
    "You got {s} of {of} right.": "आपके {of} में से {s} उत्तर सही रहे।", "Play again": "फिर से खेलें", "Next level": "अगला स्तर", "All levels": "सभी स्तर",
    "Certificate": "प्रमाणपत्र", "Certificate of Completion": "पूर्णता प्रमाणपत्र", "This certificate is proudly given to": "यह प्रमाणपत्र गर्व के साथ दिया जाता है",
    "for finishing every quiz in the quiz set": "क्विज़ सेट की हर क्विज़ पूरी करने के लिए", "{right} of {asked} answers right": "{asked} में से {right} उत्तर सही",
    "Date completed": "पूरा करने की तिथि", "Completed": "पूरा किया", "Signed for the academy": "अकादमी की ओर से हस्ताक्षर",
    "Certificate code": "प्रमाणपत्र कोड", "Check it at": "यहाँ जाँचें", "Print or save as PDF": "प्रिंट करें या PDF सहेजें",
    // invites and the academy's list
    "Welcome, {name}! You are invited to the academy.": "स्वागत है, {name}! आपको अकादमी में आमंत्रित किया गया है।", "Welcome! You are invited to the academy.": "स्वागत है! आपको अकादमी में आमंत्रित किया गया है।",
    "You already have a password. Sign in below.": "आपका पासवर्ड पहले से बना है। नीचे साइन इन करें।",
    "Choose a password to join, or use Sign in with Google with {email}.": "जुड़ने के लिए पासवर्ड चुनें, या {email} से Google द्वारा साइन इन करें।", "Choose a password to join.": "जुड़ने के लिए पासवर्ड चुनें।",
    "Choose a password": "पासवर्ड चुनें", "Join the academy": "अकादमी से जुड़ें", "or": "या",
    "This email is not on the academy's list. Please ask your teacher or the academy admin to add you.": "यह ईमेल अकादमी की सूची में नहीं है। कृपया अपने शिक्षक या अकादमी एडमिन से आपको जोड़ने को कहें।",
    "This invite link has expired. Please ask for a new one.": "इस आमंत्रण लिंक की समय-सीमा खत्म हो गई है। कृपया नया लिंक माँगें।",
    // sign-in page
    "Games for All Graders · India": "सभी कक्षाओं के लिए खेल · भारत",
    "Sign in to play, keep your stars on any device and see your progress map.": "खेलने के लिए साइन इन करें। आपके सितारे हर डिवाइस पर रहेंगे और आप अपना प्रगति नक्शा देख सकेंगे।",
    "Sign in with Google": "Google से साइन इन करें",
    "or use email": "या ईमेल से",
    "Sign in": "साइन इन", "Create account": "खाता बनाएँ", "Create my account": "मेरा खाता बनाएँ",
    "Name to show": "दिखाया जाने वाला नाम", "First name or a nickname": "पहला नाम या कोई उपनाम",
    "Email": "ईमेल", "Password": "पासवर्ड",
    "Students under 13: please ask a parent or teacher to create your account.": "13 साल से कम उम्र के विद्यार्थी: कृपया अपने माता-पिता या शिक्षक से अपना खाता बनवाएँ।",
    "Forgot your password? Ask your teacher or the academy admin to reset it.": "पासवर्ड भूल गए? अपने शिक्षक या अकादमी एडमिन से उसे रीसेट करवाएँ।",
    "You are signed out. See you soon!": "आप साइन आउट हो गए हैं। जल्द मिलते हैं!",
    "Please type your email and password.": "कृपया अपना ईमेल और पासवर्ड लिखें।",
    "That did not work. Please try again.": "यह नहीं हुआ। कृपया फिर से कोशिश करें।",
    // server messages
    "Please use at least 8 characters for the password.": "कृपया पासवर्ड में कम से कम 8 अक्षर रखें।",
    "Please use at least 8 characters.": "कृपया कम से कम 8 अक्षर रखें।",
    "Please type a full email address.": "कृपया पूरा ईमेल पता लिखें।",
    "That email and password do not match.": "ईमेल और पासवर्ड मेल नहीं खाते।",
    "This email uses Sign in with Google.": "यह ईमेल Google से साइन इन करता है।",
    "This account is switched off. Please contact the academy.": "यह खाता बंद है। कृपया अकादमी से संपर्क करें।",
    "Too many tries. Please wait 15 minutes.": "बहुत ज़्यादा कोशिशें। कृपया 15 मिनट रुकें।",
    "There is already an account with this email. Sign in instead.": "इस ईमेल से पहले से एक खाता है। कृपया साइन इन करें।",
    "This email signs in with Google. Please use the Google button.": "यह ईमेल Google से साइन इन करता है। कृपया Google बटन दबाएँ।",
    "New accounts use Sign in with Google.": "नए खाते Google से साइन इन करके बनते हैं।",
    "Too many new accounts from this network. Try again later.": "इस नेटवर्क से बहुत सारे नए खाते बने हैं। बाद में कोशिश करें।",
    "Google sign-in was cancelled.": "Google साइन-इन रद्द हो गया।",
    "That sign-in link expired. Please try again.": "साइन-इन लिंक की समय-सीमा खत्म हो गई। कृपया फिर से कोशिश करें।",
    "Google sign-in did not work. Please try again.": "Google साइन-इन नहीं हुआ। कृपया फिर से कोशिश करें।",
    "Your Google account has no confirmed email address.": "आपके Google खाते में पुष्टि किया हुआ ईमेल नहीं है।",
    "Google sign-in is not set up yet.": "Google साइन-इन अभी चालू नहीं है।",
    "Your current password is not right.": "आपका मौजूदा पासवर्ड सही नहीं है।",
    "Please sign in.": "कृपया साइन इन करें।",
    // account bar
    "Your account": "आपका खाता", "Signed in as": "साइन इन:", "Games": "खेल", "My progress": "मेरी प्रगति", "Admin": "एडमिन", "Sign out": "साइन आउट",
    "Set a new password": "नया पासवर्ड बनाएँ",
    // progress page
    "My progress map": "मेरा प्रगति नक्शा", "Your learning map": "आपका सीखने का नक्शा",
    "Hi {name}! Here is your learning map": "नमस्ते {name}! यह रहा आपका सीखने का नक्शा",
    "Every game, level and star you have earned, in every class group. Tap a game to keep playing.": "आपके हर खेल, स्तर और सितारे, हर कक्षा-समूह में। खेलना जारी रखने के लिए किसी खेल पर टैप करें।",
    "Loading your map…": "आपका नक्शा खुल रहा है…", "Could not load your map. Please refresh the page.": "नक्शा नहीं खुल सका। कृपया पेज दोबारा खोलें।",
    "My account": "मेरा खाता", "Save name": "नाम सहेजें", "Name saved.": "नाम सहेज लिया गया।",
    "Current password": "मौजूदा पासवर्ड", "New password": "नया पासवर्ड",
    "Change password": "पासवर्ड बदलें", "Add a password": "पासवर्ड जोड़ें",
    "You signed in with a temporary password. Please choose your own now.": "आपने अस्थायी पासवर्ड से साइन इन किया है। कृपया अब अपना पासवर्ड चुनें।",
    "Change the password you use with your email.": "अपने ईमेल के साथ इस्तेमाल होने वाला पासवर्ड बदलें।",
    "You sign in with Google. You can also add a password to sign in with your email.": "आप Google से साइन इन करते हैं। ईमेल से साइन इन करने के लिए पासवर्ड भी जोड़ सकते हैं।",
    "Password saved. Other devices have been signed out.": "पासवर्ड सहेज लिया गया। दूसरे डिवाइस साइन आउट हो गए हैं।",
    // progress map
    "Stars earned": "मिले सितारे", "Levels completed": "पूरे किए स्तर", "Games finished (all 5 levels)": "पूरे किए खेल (सभी 5 स्तर)",
    "Right answers · {a} of {b}": "सही उत्तर · {b} में से {a}", "Level attempts · last {t}": "स्तर के प्रयास · पिछला {t}",
    "Quest quizzes cleared": "पूरी की गई खोज-क्विज़",
    "Learning journey": "सीखने की यात्रा", "{a}/{b} levels": "{a}/{b} स्तर", "{a} of {b} levels done": "{b} में से {a} स्तर पूरे",
    "Finished": "पूरा हुआ", "Level {a} of {b}": "स्तर {a} / {b}", "Not started": "अभी शुरू नहीं किया", "Not started · Play ▶": "अभी शुरू नहीं · खेलें ▶",
    "{n}★ bonus": "{n}★ बोनस", "Quizzes cleared: {n}": "पूरी क्विज़: {n}", "Quizzes {a}/{b}": "क्विज़ {a}/{b}",
    "Not yet": "अभी नहीं", "1 star": "1 सितारा", "2 stars": "2 सितारे", "3 stars (perfect)": "3 सितारे (पूरे अंक)",
    "Recent levels": "हाल के स्तर", "No levels played yet.": "अभी कोई स्तर नहीं खेला गया।",
    "Level {n}": "स्तर {n}", "Bonus {n}": "बोनस {n}", "Quiz {n}": "क्विज़ {n}", "{a}/{b} right": "{b} में से {a} सही", "try again": "फिर कोशिश करें",
    "Level {n}: {s} of 3 stars": "स्तर {n}: 3 में से {s} सितारे",
    "Maths": "गणित", "Science": "विज्ञान", "Geography": "भूगोल", "EVS · Science": "पर्यावरण अध्ययन · विज्ञान", "EVS · Geography": "पर्यावरण अध्ययन · भूगोल",
    "Classes 1–4": "कक्षा 1–4", "Classes 5–8": "कक्षा 5–8", "Classes 9–12": "कक्षा 9–12",
    "Explorers": "खोजी", "Navigators": "पथ-प्रदर्शक", "Pioneers": "अग्रणी",
    "never": "कभी नहीं", "just now": "अभी-अभी", "{n} min ago": "{n} मिनट पहले", "{n} h ago": "{n} घंटे पहले", "{n} days ago": "{n} दिन पहले",
    // admin portal
    "Admin portal": "एडमिन पोर्टल", "Every learner's progress": "हर विद्यार्थी की प्रगति",
    "Everyone who has signed in, how far they have got, and their own progress map. Select a person to see their map and manage their account.":
      "साइन इन करने वाला हर व्यक्ति, वे कितना आगे पहुँचे हैं, और उनका अपना प्रगति नक्शा। नक्शा देखने और खाता संभालने के लिए किसी व्यक्ति को चुनें।",
    "Search by name or email": "नाम या ईमेल से खोजें", "Everyone": "सभी", "Active this week": "इस हफ़्ते सक्रिय", "Admins": "एडमिन", "Switched off": "बंद खाते",
    "Download CSV": "CSV डाउनलोड करें", "Refresh": "ताज़ा करें",
    "Name": "नाम", "Sign-in": "साइन-इन", "Last active": "पिछली बार सक्रिय", "Levels done": "पूरे स्तर", "Stars": "सितारे", "Right answers": "सही उत्तर", "Joined": "जुड़े",
    "Loading…": "खुल रहा है…", "Nobody matches.": "कोई मेल नहीं खाता।", "Nobody has signed in yet.": "अभी तक किसी ने साइन इन नहीं किया।",
    "Accounts": "खाते", "Active in the last 7 days": "पिछले 7 दिनों में सक्रिय", "Have completed a level": "कम से कम एक स्तर पूरा किया",
    "Levels completed in total": "कुल पूरे किए स्तर", "Right answers overall": "कुल सही उत्तर",
    "Accounts are saved in Upstash Redis.": "खाते Upstash Redis में सहेजे जाते हैं।",
    "⚠️ Learner history is NOT being saved permanently. Upstash is not connected, so every account and star is wiped each time Render restarts or goes to sleep. Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in Render, under Environment.":
      "⚠️ सीखने वालों का इतिहास स्थायी रूप से सहेजा नहीं जा रहा है। Upstash जुड़ा नहीं है, इसलिए हर बार Render के रीस्टार्ट होने या सो जाने पर सभी खाते और सितारे मिट जाते हैं। Render में Environment के अंदर UPSTASH_REDIS_REST_URL और UPSTASH_REDIS_REST_TOKEN जोड़ें।",
    "⚠️ Accounts are saved in a file on the server. On Render's free plan this file is wiped on every restart: set up Upstash (see the README).":
      "⚠️ खाते सर्वर की एक फ़ाइल में सहेजे जा रहे हैं। Render के मुफ़्त प्लान पर यह फ़ाइल हर रीस्टार्ट पर मिट जाती है: Upstash चालू करें (README देखें)।",
    "Student": "विद्यार्थी", "Close": "बंद करें", "Off": "बंद",
    "Joined {d} · last signed in {t} · signs in with {p} · {g} games started": "जुड़े {d} · पिछला साइन-इन {t} · साइन-इन: {p} · {g} खेल शुरू किए",
    "Make admin": "एडमिन बनाएँ", "Remove admin": "एडमिन हटाएँ", "Switch account off": "खाता बंद करें", "Switch account back on": "खाता फिर चालू करें",
    "Sign out everywhere": "हर जगह से साइन आउट करें", "Reset password": "पासवर्ड रीसेट करें", "Delete account and progress": "खाता और प्रगति मिटाएँ",
    "Done.": "हो गया।",
    "Delete {name}'s account and all of their progress? This cannot be undone.": "{name} का खाता और उनकी पूरी प्रगति मिटाएँ? यह वापस नहीं होगा।",
    "Switch off {name}'s account? They will be signed out and cannot sign in until you switch it back on.": "{name} का खाता बंद करें? वे साइन आउट हो जाएँगे और जब तक आप फिर चालू नहीं करते, साइन इन नहीं कर पाएँगे।",
    "Make a new temporary password for {name}? Their old password stops working.": "{name} के लिए नया अस्थायी पासवर्ड बनाएँ? उनका पुराना पासवर्ड काम करना बंद कर देगा।",
    "Temporary password for {email}:": "{email} का अस्थायी पासवर्ड:",
    "Give it to them privately. They will be asked to choose their own after signing in. It is not shown again.": "इसे निजी तौर पर दें। साइन इन के बाद उनसे अपना पासवर्ड चुनने को कहा जाएगा। यह दोबारा नहीं दिखेगा।",
    "Looking for the likes and feedback report?": "पसंद और राय की रिपोर्ट चाहिए?", "Open the Empathy report card": "एम्पैथी रिपोर्ट कार्ड खोलें",
    "You cannot remove your own admin access.": "आप अपनी एडमिन पहुँच खुद नहीं हटा सकते।",
    "You cannot switch off your own account.": "आप अपना खाता खुद बंद नहीं कर सकते।",
    "You cannot delete your own account here.": "आप यहाँ अपना खाता नहीं मिटा सकते।",
    "This person is an admin through ADMIN_EMAILS in the server settings. Remove them there.": "यह व्यक्ति सर्वर सेटिंग के ADMIN_EMAILS से एडमिन है। उन्हें वहीं से हटाएँ।",
    "Only admins can see this.": "यह केवल एडमिन देख सकते हैं।"
  };
  function P(str, vars) {
    let s = lang === "hi" && HI[str] ? HI[str] : str;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return s;
  }
  function setLang(l) { try { localStorage.setItem("gfa:lang", JSON.stringify(l)); } catch (e) {} location.reload(); }
  /* Fills every element with data-p="English text" (and data-p-ph / data-p-label for placeholders and labels). */
  function apply(root) {
    (root || document).querySelectorAll("[data-p]").forEach((el) => { el.textContent = P(el.dataset.p); });
    (root || document).querySelectorAll("[data-p-ph]").forEach((el) => { el.placeholder = P(el.dataset.pPh); });
    (root || document).querySelectorAll("[data-p-label]").forEach((el) => { el.setAttribute("aria-label", P(el.dataset.pLabel)); });
    document.documentElement.lang = lang === "hi" ? "hi" : "en";
    if (lang === "hi") document.documentElement.classList.add("lang-hi");
  }
  window.PortalI18N = { P, lang, isHi: () => lang === "hi", setLang, apply };
})();
