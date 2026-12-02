// =========================================================
// Netiv – "Summarize the meeting, move to action"
// Site logic: navigation, practices (steps 1, 2 and 3), assessment form + feedback.
// =========================================================

// Wait until the whole page (HTML) is loaded, then start every interactive part
document.addEventListener("DOMContentLoaded", function () {
    initNavigation();
    initReadProgress();
    initDecisionTool();
    initPrepPractice();
    initMomentCards();
    initMeetingPractice();
    initAssessment();
});

// ---------- Navigation ----------

// Closes the mobile menu after a link is chosen
// and marks the link of the section currently in view.
function initNavigation() {
    const navMenu = document.getElementById("mainNav");                      // the collapsible menu
    const navLinks = document.querySelectorAll(".site-header .nav-link");    // all menu links

    // On every link click: if the mobile menu is open ("show"), close it
    navLinks.forEach(function (link) {
        link.addEventListener("click", function () {
            if (navMenu.classList.contains("show")) {
                bootstrap.Collapse.getOrCreateInstance(navMenu).hide();
            }
        });
    });

    // Mark the menu link of the section the user is reading
    highlightCurrentSection(navLinks);
}

// Highlights the nav link of the visible section (text + underline, see CSS)
function highlightCurrentSection(navLinks) {
    // Old browsers without IntersectionObserver: skip the highlight (menu still works)
    if (!("IntersectionObserver" in window)) {
        return;
    }

    // The observer reports when a section enters the middle of the screen
    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) {
                return;
            }
            navLinks.forEach(function (link) {
                // A link is "current" when its href points to the visible section
                const isCurrent = link.getAttribute("href") === "#" + entry.target.id;
                link.classList.toggle("active", isCurrent);
                if (isCurrent) {
                    link.setAttribute("aria-current", "location");
                } else {
                    link.removeAttribute("aria-current");
                }
            });
        });
    }, { rootMargin: "-45% 0px -50% 0px" }); // only the middle band of the screen counts

    // Start watching every section that has a menu link
    navLinks.forEach(function (link) {
        const section = document.querySelector(link.getAttribute("href"));
        if (section) {
            observer.observe(section);
        }
    });
}

// ---------- Reading progress bar ----------

// Fills the lime bar under the header according to how far the page was scrolled
function initReadProgress() {
    const bar = document.getElementById("readProgressBar");
    if (!bar) {
        return;
    }

    // Calculates the scrolled part of the page (0 = top, 1 = bottom) and draws it
    function updateReadProgress() {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight; // how much can be scrolled at all
        const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
        bar.style.transform = "scaleX(" + Math.min(progress, 1) + ")";
    }

    window.addEventListener("scroll", updateReadProgress);
    window.addEventListener("resize", updateReadProgress); // page height changes on resize
    updateReadProgress(); // correct value on load (e.g. after a refresh in the middle of the page)
}

// ---------- Practice: "Just before sending" (classify three invites) ----------

// The decision tree: two questions and three results (content: spec/content.md, section 2).
// Used by "check your own invite"; the results also give the card label of each channel.
const decisionTree = {
    start: "q1",
    nodes: {
        // Question 1: is a joint decision / coordination needed at all?
        q1: {
            type: "question",
            step: 1,
            text: "האם צריך לקבל החלטה משותפת, לפתור בעיה יחד או לתאם בין כמה אנשים?",
            yes: "q2",
            no: "resultEmail"
        },
        // Question 2: is there disagreement or dependency that needs real-time discussion?
        q2: {
            type: "question",
            step: 2,
            text: "האם יש מחלוקת, תלות בין צוותים או צורך לשמוע כמה נקודות מבט בזמן אמת?",
            yes: "resultMeeting",
            no: "resultShortCall"
        },
        // Result A – focused meeting (the invite stays a meeting)
        resultMeeting: {
            type: "result",
            channel: "meeting",                          // used for the card class "is-meeting"
            kindLabel: "הזימון נשאר: ישיבה ממוקדת",
            notFitText: "ישיבה לא מתאימה כאן",            // title of the feedback after a wrong choice
            why: "נדרשת תגובה משותפת בזמן אמת, וקשה להגיע להסכמה בהתכתבות.",
            next: "מגדירים מטרה, מכינים אג'נדה ושולחים אותה מראש – בדיוק מה שנראה במקטע הבא."
        },
        // Result B – short call with the relevant people only
        resultShortCall: {
            type: "result",
            channel: "call",
            kindLabel: "הזימון הפך ל: שיחה קצרה",
            notFitText: "שיחה קצרה לא מתאימה כאן",
            why: "צריך להחליט או לתאם, אבל אין צורך לכנס את כל הצוות.",
            next: "קובעים שיחה קצרה רק עם מי שנדרש להחלטה, ומתעדים מה סוכם."
        },
        // Result C – email / message
        resultEmail: {
            type: "result",
            channel: "email",
            kindLabel: "הזימון הפך ל: מייל או הודעה",
            notFitText: "מייל לא מתאים כאן",
            why: "המטרה היא להעביר מידע, ולא נדרש דיון.",
            next: "כותבים הודעה קצרה וברורה, ומצרפים קישור או מסמך."
        }
    }
};

// Which result node belongs to each choice button (data-channel)
const resultByChannel = {
    email: "resultEmail",
    call: "resultShortCall",
    meeting: "resultMeeting"
};

// The three practice invites – one for each channel.
// noteParts: the organizer's note in pieces; clue: true = gets the marker after the first choice.
// wrongTexts: feedback for each wrong channel; reasoning: the two questions answered (shown after a right choice).
const practiceCases = [
    {
        title: "עדכון לוח זמנים",
        duration: "60 דק'",
        participants: "9 משתתפים",
        noteParts: [
            { text: "העליתי לתיקייה המשותפת את לוח הזמנים המעודכן. חשוב לי שכולם " },
            { text: "יכירו", clue: true },
            { text: " אותו." }
        ],
        correctChannel: "email",
        wrongTexts: {
            call: "שיחה מתאימה כשיש מה להחליט. כאן המזמינה רק רוצה שכולם יכירו את לוח הזמנים.",
            meeting: "ישיבה מתאימה כשצריך לחשוב יחד ולהחליט. כאן אין מה להחליט – רק מידע להעביר."
        },
        reasoning: [
            "① יש מה להחליט? לא – רק לעדכן.",
            "② יש מחלוקת או תלות? לא נדרש."
        ],
        closing: "מייל עם קישור חוסך לתשעה אנשים שעה."
    },
    {
        title: "שינוי מועד הזמנת ציוד",
        duration: "45 דק'",
        participants: "6 משתתפים",
        noteParts: [
            { text: "הספק ביקש להקדים את ההזמנה בשבוע. " },
            { text: "אני ומנהל הרכש", clue: true },
            { text: " צריכים " },
            { text: "להחליט", clue: true },
            { text: " אם מאשרים." }
        ],
        correctChannel: "call",
        wrongTexts: {
            email: "מייל מתאים רק להעברת מידע. כאן צריך להחליט אם מאשרים.",
            meeting: "ישיבה מתאימה כשיש מחלוקת בין כמה אנשים. כאן ההחלטה רק של שניים."
        },
        reasoning: [
            "① יש מה להחליט? כן – לאשר את ההקדמה.",
            "② יש מחלוקת או תלות? לא – ההחלטה של שניים."
        ],
        closing: "שיחה של רבע שעה במקום ישיבה של שישה."
    },
    {
        title: "חלוקת עבודה לרבעון",
        duration: "60 דק'",
        participants: "7 משתתפים",
        noteParts: [
            { text: "צוות התפעול וצוות ההדרכה " },
            { text: "רוצים את אותם אנשים", clue: true },
            { text: " לפרויקטים שונים. צריך " },
            { text: "להגיע להסכמה", clue: true },
            { text: "." }
        ],
        correctChannel: "meeting",
        wrongTexts: {
            email: "מייל מתאים רק להעברת מידע. כאן צריך להגיע להסכמה.",
            call: "שיחה קצרה מתאימה כשההחלטה של שניים או שלושה אנשים. כאן שני צוותים חלוקים."
        },
        reasoning: [
            "① יש מה להחליט? כן – להגיע להסכמה.",
            "② יש מחלוקת או תלות? כן – שני צוותים רוצים את אותם אנשים."
        ],
        closing: "כאן ישיבה ממוקדת שווה את הזמן. במקטע הבא: איך מכינים אותה."
    }
];

// Fixed texts of the practice (summary + "your own invite" card)
const practiceTexts = {
    // Hours saved: invite 1 = 60 min × 9 people = 9 h; invite 2 = 45 min × 6 people − 15 min × 2 people = 4 h → 13 h
    summaryTitle: "שתי ישיבות פחות, 13 שעות עבודה שחזרו לצוות.",
    summaryText: "והישיבה שנשארה – שווה את הזמן.",
    ownTitle: "הזימון שלכם",
    ownNote: "חשבו על ישיבה שאתם מתכננים לזמן השבוע, וענו על השאלות לגביה.",
    defaultKind: "זימון לישיבה",
    wrongMarker: "שימו לב למילים המסומנות בהערה.",
    wrongAction: "בחרו ערוץ אחר כדי להמשיך לזימון הבא."
};

// Current state of the practice
const toolState = {
    mode: "cases",                     // "cases" = the three invites, "own" = the learner's own invite
    caseIndex: 0,                      // which practice invite is shown
    currentNode: decisionTree.start    // current question in "own" mode
};

// Connects all the practice buttons, then shows the first invite
function initDecisionTool() {
    const choiceButtons = document.getElementById("toolChoiceButtons");

    // Safety check: stop if the practice is not on the page
    if (!choiceButtons) {
        return;
    }

    // One listener for the three channel buttons (event delegation)
    choiceButtons.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-channel]"); // the clicked channel button
        if (button) {
            chooseChannel(button);
        }
    });

    // One listener for the yes/no buttons of the own invite
    document.getElementById("toolAnswers").addEventListener("click", function (event) {
        const button = event.target.closest("button[data-answer]");
        if (button) {
            answerQuestion(button.dataset.answer);
        }
    });

    // "Next invite" (or the summary after the last one)
    document.getElementById("toolNext").addEventListener("click", function () {
        if (toolState.caseIndex < practiceCases.length - 1) {
            loadCase(toolState.caseIndex + 1, true);
        } else {
            showPracticeSummary();
        }
    });

    // "Check your own invite" (from the summary) and "Check another invite" (after an own result)
    document.getElementById("toolOwn").addEventListener("click", loadOwnInvite);
    document.getElementById("toolOwnAgain").addEventListener("click", loadOwnInvite);

    // "Start over": back to the first practice invite
    document.getElementById("toolRestart").addEventListener("click", function () {
        loadCase(0, true);
    });

    loadCase(0, false); // show the first invite on page load (no focus move)
}

// Shows one of the three practice invites
function loadCase(index, moveFocus) {
    const practiceCase = practiceCases[index];
    toolState.mode = "cases";
    toolState.caseIndex = index;

    // Fill the invite card
    document.getElementById("inviteTitle").textContent = practiceCase.title;
    document.getElementById("inviteDuration").textContent = practiceCase.duration;
    document.getElementById("inviteParticipants").textContent = practiceCase.participants;
    document.getElementById("inviteMeta").hidden = false;
    buildNote(practiceCase.noteParts);

    // Progress text + dots
    document.getElementById("toolProgress").hidden = false;
    document.getElementById("toolProgressText").textContent = "זימון " + (index + 1) + " מתוך " + practiceCases.length;
    updateProgressDots("toolDots", index);

    // Practice mode: helper + choice buttons visible, own-invite questions hidden
    document.getElementById("toolHelper").hidden = false;
    document.getElementById("toolChoice").hidden = false;
    document.getElementById("checkpoint").hidden = true;
    showBoard();
    resetCard();

    if (moveFocus) {
        document.getElementById("inviteTitle").scrollIntoView({ block: "center" });
        document.querySelector(".choice-btn").focus();
    }
}

// Builds the organizer's note from its parts; clue words are wrapped in a span (marker shown later by CSS)
function buildNote(parts) {
    const note = document.getElementById("inviteNote");
    note.replaceChildren(createTextElement("span", "", "”"));   // opening quote mark
    parts.forEach(function (part) {
        // Clue words get class "clue"; plain parts are spans without a class
        note.appendChild(createTextElement("span", part.clue ? "clue" : "", part.text));
    });
    note.appendChild(createTextElement("span", "", "”"));      // closing quote mark
}

// Returns the card, the choice buttons and the feedback to the starting state
function resetCard() {
    const card = document.getElementById("inviteCard");
    card.classList.remove("is-email", "is-call", "is-meeting", "show-clues"); // calendar icon, no marker
    document.getElementById("inviteKind").textContent = practiceTexts.defaultKind;
    document.querySelectorAll(".choice-btn").forEach(function (button) {
        button.classList.remove("is-tried");                                   // remove the ✗ marks
    });
    document.getElementById("toolFeedback").replaceChildren();
    document.getElementById("toolNext").hidden = true;
    document.getElementById("toolOwnAgain").hidden = true;
}

// Checks the chosen channel against the right one for this invite
function chooseChannel(button) {
    const practiceCase = practiceCases[toolState.caseIndex];
    const channel = button.dataset.channel;            // "email" / "call" / "meeting"
    const feedback = document.getElementById("toolFeedback");

    // After any choice, the clue words in the note get the marker
    document.getElementById("inviteCard").classList.add("show-clues");

    // Wrong choice: mark the button with ✗, explain why, ask to choose again (no "next" yet)
    if (channel !== practiceCase.correctChannel) {
        button.classList.add("is-tried");
        feedback.replaceChildren(buildWrongFeedback(channel, practiceCase));
        feedback.focus(); // keyboard / screen-reader users hear the message first
        return;
    }

    // Right choice: the card changes into the channel, the reasoning is shown, "next" appears
    const node = decisionTree.nodes[resultByChannel[channel]];
    changeCardTo(node);
    document.getElementById("toolHelper").hidden = true;
    document.getElementById("toolChoice").hidden = true;
    feedback.replaceChildren(buildCorrectFeedback(practiceCase));
    markProgressDone("toolDots", toolState.caseIndex);

    const nextButton = document.getElementById("toolNext");
    nextButton.textContent = toolState.caseIndex < practiceCases.length - 1 ? "לזימון הבא" : "לסיכום"; // last invite leads to the summary
    nextButton.hidden = false;
    nextButton.focus();
}

// Feedback box after a wrong choice: title, why it does not fit, what to look at, what to do
function buildWrongFeedback(channel, practiceCase) {
    const box = document.createElement("div");
    box.className = "practice-feedback is-hint";
    box.appendChild(createTextElement("p", "feedback-title", "✗ עוד לא – " + decisionTree.nodes[resultByChannel[channel]].notFitText));
    box.appendChild(createTextElement("p", "", practiceCase.wrongTexts[channel] + " " + practiceTexts.wrongMarker));
    box.appendChild(createTextElement("p", "feedback-action mb-0", practiceTexts.wrongAction));
    return box;
}

// Feedback box after a right choice: "exactly" + the two questions answered + closing line
function buildCorrectFeedback(practiceCase) {
    const box = document.createElement("div");
    box.className = "practice-feedback is-correct";
    box.appendChild(createTextElement("p", "feedback-title", "✓ בדיוק."));

    const list = document.createElement("ul");
    list.className = "feedback-reasoning";
    practiceCase.reasoning.forEach(function (line) {
        list.appendChild(createTextElement("li", "", line));
    });
    box.appendChild(list);

    box.appendChild(createTextElement("p", "mb-0", practiceCase.closing));
    return box;
}

// Changes the card icon and label to the given result (CSS shows the icon by the "is-..." class)
function changeCardTo(node) {
    document.getElementById("inviteCard").classList.add("is-" + node.channel);
    document.getElementById("inviteKind").textContent = node.kindLabel;
}

// Shows a general invite card for the learner's own meeting (questions instead of channel buttons)
function loadOwnInvite() {
    toolState.mode = "own";
    toolState.currentNode = decisionTree.start;

    document.getElementById("inviteTitle").textContent = practiceTexts.ownTitle;
    document.getElementById("inviteNote").textContent = practiceTexts.ownNote;
    document.getElementById("inviteMeta").hidden = true;          // no duration / participants for an own invite
    document.getElementById("toolProgress").hidden = true;        // no "X of 3" here
    document.getElementById("toolHelper").hidden = true;          // the questions are asked one by one instead
    document.getElementById("toolChoice").hidden = true;
    document.getElementById("checkpoint").hidden = false;
    showBoard();
    resetCard();
    showQuestion();
}

// Writes the current question and moves focus to it (keyboard / screen readers)
function showQuestion() {
    const node = decisionTree.nodes[toolState.currentNode];
    const question = document.getElementById("toolQuestion");
    question.textContent = "שאלה " + node.step + ": " + node.text;
    question.focus();
}

// Own invite: follows the "yes"/"no" link to the next question or to the result
function answerQuestion(answer) {
    toolState.currentNode = decisionTree.nodes[toolState.currentNode][answer];
    const node = decisionTree.nodes[toolState.currentNode];

    if (node.type === "question") {
        showQuestion();
        return;
    }

    // Result: change the card, show "why" + "what to do now"
    changeCardTo(node);
    document.getElementById("checkpoint").hidden = true;
    document.getElementById("toolFeedback").replaceChildren(buildResultCard(node));
    const againButton = document.getElementById("toolOwnAgain");
    againButton.hidden = false;
    againButton.focus();
}

// Builds the recommendation card for an own invite (safe DOM methods, no innerHTML)
function buildResultCard(node) {
    const card = document.createElement("div");
    card.className = "result-card";

    // "Why" and "What to do now" as a description list (term + explanation)
    const list = document.createElement("dl");
    list.appendChild(createTextElement("dt", "", "למה"));
    list.appendChild(createTextElement("dd", "", node.why));
    list.appendChild(createTextElement("dt", "", "מה עושים עכשיו"));
    list.appendChild(createTextElement("dd", "", node.next));
    card.appendChild(list);
    return card;
}

// Shows the practice board and hides the summary
function showBoard() {
    document.getElementById("practiceSummary").hidden = true;
    document.getElementById("toolBoard").hidden = false;
}

// After the third invite: hide the board and show the summary
function showPracticeSummary() {
    document.getElementById("toolBoard").hidden = true;
    document.getElementById("toolProgressText").textContent = "סיימתם את שלושת הזימונים";
    document.getElementById("practiceSummaryTitle").textContent = practiceTexts.summaryTitle;
    document.getElementById("practiceSummaryText").textContent = practiceTexts.summaryText;

    const summary = document.getElementById("practiceSummary");
    summary.hidden = false;
    summary.focus(); // screen readers read the summary
}

// Progress dots (shared by both practices): done dots stay lime, the current one gets a ring
function updateProgressDots(dotsId, currentIndex) {
    document.querySelectorAll("#" + dotsId + " li").forEach(function (dot, index) {
        dot.classList.toggle("is-done", index < currentIndex);
        dot.classList.toggle("is-current", index === currentIndex);
    });
}

// Marks the current dot as done (after a right choice)
function markProgressDone(dotsId, index) {
    document.querySelectorAll("#" + dotsId + " li")[index].classList.add("is-done");
}

// Small helper: element with class and plain text
function createTextElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) {
        element.className = className;
    }
    element.textContent = text;
    return element;
}

// ---------- Practice: "Fix the invite" (step 2 – prepare) ----------

// The 4 fixes, in the order of the invite rows (content: spec/content.md, section 3).
// Each step: the question, two options (correct: true / false + feedback for the wrong one), and "why" after a right choice.
// The right option alternates between first and second place, so there is no fixed pattern to guess.
// The fixed text itself lives in the HTML (.fix-summary) and is read from there – it is not repeated here.
const prepSteps = [
    {
        question: "למה נפגשים?",
        options: [
            { text: "לעבור על כל הפרויקטים של הרבעון", correct: false,
              feedback: "זה נושא לדיון, לא מטרה. מטרה טובה מנוסחת כהחלטה שצריך לקבל." },
            { text: "להחליט איך מחלקים את אנשי הצוות בין פרויקטי התפעול וההדרכה", correct: true }
        ],
        why: "מטרה שמנוסחת כהחלטה אומרת לכולם מה צריך לצאת מהישיבה."
    },
    {
        question: "על מה מדברים?",
        options: [
            { text: "שלושה נושאים: מה צריך לצאת מכל אחד, וכמה זמן הוא לוקח", correct: true },
            { text: "סבב עדכונים מכל צוות, ואחר כך דיון פתוח", correct: false,
              feedback: "עדכונים אפשר לשלוח במייל, זוכרים את שלב 1? דיון פתוח בלי זמן הוא מה שמאריך ישיבות." }
        ],
        why: "לכל נושא יש תוצר וזמן, ולכן הישיבה נגמרת בזמן."
    },
    {
        question: "מי צריך להיות שם?",
        options: [
            { text: "כל הצוות, כדי שאף אחד לא ירגיש בחוץ", correct: false,
              feedback: "מי שלא מחליט ולא מכיר את העומס יכול לקבל סיכום אחרי הישיבה." },
            { text: "מנהלי שני הצוותים וראשי הצוותים", correct: true }
        ],
        why: "בחדר יושבים רק מי שמחליט ומי שמכיר את העומס. שלושה אנשים קיבלו שעה בחזרה."
    },
    {
        question: "מתי שולחים, ומה מכינים?",
        options: [
            { text: "יומיים מראש. כל צוות מביא רשימת פרויקטים לפי עדיפות", correct: true },
            { text: "בבוקר הישיבה. כולם כבר מכירים את הנושא", correct: false,
              feedback: "בלי זמן להתכונן, ההכנה קורית בתוך הישיבה ומאריכה אותה." }
        ],
        why: "כשמגיעים מוכנים, הזמן בחדר הולך להחלטה."
    }
];

// Fixed texts of this practice
const prepTexts = {
    wrongTitle: "✗ עוד לא.",
    wrongAction: "בחרו באפשרות האחרת.",
    rightTitle: "✓ בזימון עכשיו: ",
    readyKind: "זימון לישיבה · מוכן לשליחה ✓",
    readyProgress: "הזימון מוכן לשליחה",
    readyText: "המוזמן יודע למה הוא בא, כמה זמן זה ייקח, אם הוא צריך להיות שם ומה להכין."
};

// Which fix is shown now (0–3)
let prepStepIndex = 0;

// Connects the practice buttons and shows the first fix
function initPrepPractice() {
    const invite = document.getElementById("prepInvite");
    if (!invite) {
        return;
    }
    invite.classList.add("is-active"); // from now on the "after" parts wait for a right choice

    // One listener for the two option buttons of the current step (event delegation)
    document.getElementById("prepOptions").addEventListener("click", function (event) {
        const button = event.target.closest("button[data-option]");
        if (button) {
            choosePrepOption(button);
        }
    });

    // "Next fix"
    document.getElementById("prepNext").addEventListener("click", function () {
        showPrepStep(prepStepIndex + 1, true);
    });

    showPrepStep(0, false); // first fix on page load (no focus move)
}

// Shows one fix: marks its row in the invite, writes the question and builds the two option buttons
function showPrepStep(index, moveFocus) {
    const step = prepSteps[index];
    prepStepIndex = index;

    // Current row in the invite; the question panel moves into it (the question sits on the row it fixes)
    const rows = document.querySelectorAll("#prepInvite .fix-row");
    rows.forEach(function (row, rowIndex) {
        row.classList.toggle("is-current", rowIndex === index);
    });
    rows[index].appendChild(document.getElementById("prepPanel"));

    // Progress text + dots
    document.getElementById("prepProgressText").textContent = "תיקון " + (index + 1) + " מתוך " + prepSteps.length;
    updateProgressDots("prepDots", index);

    // Question + option buttons
    document.getElementById("prepQuestion").textContent = step.question;
    const options = document.getElementById("prepOptions");
    options.replaceChildren();
    step.options.forEach(function (option, optionIndex) {
        const button = createTextElement("button", "btn choice-btn prep-option", "");
        button.type = "button";
        button.dataset.option = optionIndex;
        const mark = createTextElement("span", "choice-mark", "✗"); // shown only after a wrong choice (CSS)
        mark.setAttribute("aria-hidden", "true");
        button.appendChild(mark);
        button.appendChild(createTextElement("span", "", option.text));
        options.appendChild(button);
    });

    document.getElementById("prepFeedback").replaceChildren();
    document.getElementById("prepNext").hidden = true;

    if (moveFocus) {
        options.querySelector("button").focus();
    }
}

// Checks the chosen option of the current step
function choosePrepOption(button) {
    const step = prepSteps[prepStepIndex];
    const option = step.options[button.dataset.option];
    const feedback = document.getElementById("prepFeedback");

    // Wrong: ✗ on the button (it stays clickable), short explanation, ask to choose the other option
    if (!option.correct) {
        button.classList.add("is-tried");
        const box = document.createElement("div");
        box.className = "practice-feedback is-hint";
        box.appendChild(createTextElement("p", "feedback-title", prepTexts.wrongTitle));
        box.appendChild(createTextElement("p", "", option.feedback));
        box.appendChild(createTextElement("p", "feedback-action mb-0", prepTexts.wrongAction));
        feedback.replaceChildren(box);
        feedback.focus(); // keyboard / screen-reader users hear the message first
        return;
    }

    // Right: the row shows its fixed version, the feedback repeats it in words (also for mobile / screen readers)
    const row = document.querySelectorAll("#prepInvite .fix-row")[prepStepIndex];
    row.classList.add("is-fixed");
    markProgressDone("prepDots", prepStepIndex);
    document.getElementById("prepOptions").replaceChildren();

    const box = document.createElement("div");
    box.className = "practice-feedback is-correct";
    box.appendChild(createTextElement("p", "feedback-title", prepTexts.rightTitle + row.querySelector(".fix-summary").textContent));
    box.appendChild(createTextElement("p", "mb-0", step.why));
    feedback.replaceChildren(box);

    // More fixes left → "next"; after the last one → the invite is ready + the own-invite question
    if (prepStepIndex < prepSteps.length - 1) {
        const nextButton = document.getElementById("prepNext");
        nextButton.hidden = false;
        nextButton.focus();
    } else {
        finishPrepPractice(box);
    }
}

// After the 4th fix: the invite is ready to send, then "what is missing in your next invite?"
function finishPrepPractice(feedbackBox) {
    document.querySelectorAll("#prepInvite .fix-row").forEach(function (item) {
        item.classList.remove("is-current");
    });
    document.getElementById("prepInviteKind").textContent = prepTexts.readyKind;
    document.getElementById("prepProgressText").textContent = prepTexts.readyProgress;
    document.getElementById("prepQuestion").textContent = "";
    document.getElementById("prepPanelHome").appendChild(document.getElementById("prepPanel")); // back under the card
    feedbackBox.appendChild(createTextElement("p", "mt-2 mb-0", prepTexts.readyText));

    // Show the 4 tips for the next invite (static list in the HTML) and move focus to their title
    document.getElementById("prepOwn").hidden = false;
    document.getElementById("prepOwnTitle").focus();
}

// ---------- Step 3: the 4 moments as flip cards ----------

// The mouse flips a card on hover (CSS); the flip button does it for keyboard and touch.
// A moment counts as "seen" after its first flip – its point on the time line stays filled.
function initMomentCards() {
    const list = document.getElementById("moveCards");
    if (!list) {
        return;
    }

    // One listener for all 4 flip buttons (event delegation)
    list.addEventListener("click", function (event) {
        const button = event.target.closest(".flip-btn");
        if (!button) {
            return;
        }
        const card = button.closest(".flip-card");
        const isFlipped = card.classList.toggle("is-flipped");          // toggle returns the new state
        button.setAttribute("aria-pressed", isFlipped ? "true" : "false");
        button.closest(".moment-item").classList.add("is-seen");        // fill the point on the time line
    });

    // Mouse hover also counts as "seen" (mouseenter does not bubble, so one listener per card)
    list.querySelectorAll(".moment-item").forEach(function (item) {
        item.addEventListener("mouseenter", function () {
            item.classList.add("is-seen");
        });
    });
}

// ---------- Practice: "Run the meeting" (step 3) ----------

// The 4 moments, in the order of the move cards (content: spec/content.md, section 4).
// Each moment: two options of similar length – the wrong one is a mistake a good manager could really make.
// The right option is not in a fixed place (2nd, 1st, 1st, 2nd). The participants' lines and the situation
// live in the HTML (.moment); the move name and its signal are read from the move cards – not repeated here.
const meetingSteps = [
    {
        options: [
            { text: "”באמת? בואו נתקשר עכשיו לצוות המחשוב ונבין מה לא עובד.”", correct: false,
              feedback: "אכפתי ויוזם – אבל עכשיו כל הישיבה עוברת לבעיה במערכת, וההחלטה על חלוקת העבודה נדחית. מכירים בתסכול, וקובעים לו זמן משלו." },
            { text: "”אני מבין/ה, זה חשוב. נקבע לזה שיחה נפרדת, ועכשיו נחזור לחלוקת העבודה.”", correct: true }
        ]
    },
    {
        options: [
            { text: "”עומר, מה המשמעות של זה מבחינת הצוות שלך?”", correct: true },
            { text: "”תודה, שירן. לפני שנמשיך – למישהו יש מה להוסיף?”", correct: false,
              feedback: "שאלה פתוחה לכולם נשמעת מזמינה, אבל אחרי שצד אחד דיבר בביטחון, מי ששתק ימשיך לשתוק. פונים ישירות אליו." }
        ]
    },
    {
        options: [
            { text: "”אז סיכמנו: שניים לכל צוות, וההטמעה נדחית בחודש. כולם מסכימים?”", correct: true },
            { text: "”נשמע שיש הסכמה. אכתוב סיכום מסודר ואשלח לכולם אחרי הישיבה.”", correct: false,
              feedback: "סיכום במייל חשוב, אבל ההחלטה צריכה להיאמר בקול בחדר ולקבל ”כן”. אחרת כל אחד יוצא עם גרסה אחרת." }
        ]
    },
    {
        options: [
            { text: "”עומר, אתה מעדכן את לוח השיבוצים, נכון? תודה לכולם.”", correct: false,
              feedback: "יש אחראי, אבל אין מועד. בלי תאריך, ”אעדכן” הופך ל”מתישהו”." },
            { text: "”רגע לפני שקמים: מי מעדכן את לוח השיבוצים, ועד מתי?”", correct: true }
        ]
    }
];

// Fixed texts of this practice
const meetingTexts = {
    me: "אתם",                    // name in the learner's bubble
    meTag: "אתם",                 // tag in the learner's bubble (phone) – same word as the name
    wrongTitle: "✗ עוד לא.",
    wrongAction: "בחרו באפשרות האחרת.",
    rightNote: "הסימן: ",
    rightStatus: "נכון. זה המהלך: ",
    doneProgress: "הישיבה הסתיימה בזמן"
};

// Which moment is shown now (0–3)
let meetingStepIndex = 0;

// Connects the practice buttons and shows the first moment
function initMeetingPractice() {
    const tool = document.getElementById("meetingTool");
    if (!tool) {
        return;
    }
    tool.classList.add("is-active"); // from now on, only the current moment is shown

    // One listener for the two option buttons of the current moment (event delegation)
    document.getElementById("meetingOptions").addEventListener("click", function (event) {
        const button = event.target.closest("button[data-option]");
        if (button) {
            chooseMeetingOption(button);
        }
    });

    // "Next moment" (after a right choice); after the 4th moment the end of the meeting is shown instead
    document.getElementById("meetingNext").addEventListener("click", function () {
        if (meetingStepIndex < meetingSteps.length - 1) {
            showMeetingStep(meetingStepIndex + 1, true);
        } else {
            finishMeetingPractice();
        }
    });

    // After the meeting: go to the summary
    document.getElementById("meetingToSummary").addEventListener("click", function () {
        const summaryTitle = document.getElementById("summary-compare-title");
        summaryTitle.scrollIntoView({ block: "start" });   // smooth scroll (CSS), stops below the header (scroll-margin)
        summaryTitle.focus({ preventScroll: true });       // focus without a second, sudden jump
    });

    showMeetingStep(0, false); // first moment on page load (no focus or scroll)
}

// Shows one moment in the room: its bubbles (from the HTML), the situation line and the two options
function showMeetingStep(index, moveFocus) {
    const step = meetingSteps[index];
    meetingStepIndex = index;
    const moment = showMoment(index);

    // Progress text + dots
    document.getElementById("meetingProgressText").textContent = "רגע " + (index + 1) + " מתוך " + meetingSteps.length;
    updateProgressDots("meetingDots", index);

    // Option buttons (same look as the practices in steps 1–2, bubble-shaped here)
    const options = document.getElementById("meetingOptions");
    options.replaceChildren();
    step.options.forEach(function (option, optionIndex) {
        const button = createTextElement("button", "btn choice-btn", "");
        button.type = "button";
        button.dataset.option = optionIndex;
        const mark = createTextElement("span", "choice-mark", "✗"); // shown only after a wrong choice (CSS)
        mark.setAttribute("aria-hidden", "true");
        button.appendChild(mark);
        button.appendChild(createTextElement("span", "", option.text));
        options.appendChild(button);
    });
    document.getElementById("meetingQuestion").hidden = false;
    document.getElementById("meetingFeedback").replaceChildren();
    document.getElementById("meetingNext").hidden = true;

    // Keyboard / screen-reader users hear the new moment, then Tab reaches the options
    if (moveFocus) {
        // Scroll to the progress line, so the photo and the answers are on the screen together
        document.getElementById("meetingProgressText").scrollIntoView({ block: "start" });
        moment.focus({ preventScroll: true });
    }
}

// Shows moment number "index" (hides the others) and marks its speakers on the photo; returns the moment
function showMoment(index) {
    const moments = document.querySelectorAll("#meetingDialogue .moment");
    moments.forEach(function (item, i) {
        item.classList.toggle("is-shown", i === index);
    });
    const moment = moments[index];

    // Speaker tags over the heads (phone): only the people who talk now
    const speakers = [];
    moment.querySelectorAll(".sim-bubble").forEach(function (bubble) {
        speakers.push(bubble.dataset.speaker);
    });
    document.querySelectorAll("#meetingTool .sim-mark").forEach(function (mark) {
        mark.classList.remove("is-past");
        mark.classList.toggle("is-speaking", speakers.includes(mark.dataset.mark));
    });

    // The situation line is read from the moment itself (data-situation) – written once, in the HTML
    document.getElementById("meetingSituation").textContent = moment.dataset.situation;
    return moment;
}

// Checks the chosen option of the current moment
function chooseMeetingOption(button) {
    const option = meetingSteps[meetingStepIndex].options[button.dataset.option];
    const feedback = document.getElementById("meetingFeedback");

    // Wrong: ✗ on the button (it stays clickable), short explanation, ask to choose the other option
    if (!option.correct) {
        button.classList.add("is-tried");
        const box = document.createElement("div");
        box.className = "practice-feedback is-hint";
        box.appendChild(createTextElement("p", "feedback-title", meetingTexts.wrongTitle));
        box.appendChild(createTextElement("p", "", option.feedback));
        box.appendChild(createTextElement("p", "feedback-action mb-0", meetingTexts.wrongAction));
        feedback.replaceChildren(box);
        feedback.focus();
        return;
    }

    // Right: the earlier bubbles step back and your line appears as a lime bubble above the manager
    const moment = document.querySelectorAll("#meetingDialogue .moment")[meetingStepIndex];
    moment.querySelectorAll(".sim-bubble").forEach(function (bubble) {
        bubble.classList.add("is-past");
    });
    document.querySelectorAll("#meetingTool .sim-mark.is-speaking").forEach(function (mark) {
        mark.classList.add("is-past");
    });
    moment.appendChild(buildMyBubble(option.text));
    document.querySelector("#meetingTool .sim-mark.at-you").classList.add("is-speaking");

    // The move name and the signal are read from the matching card (no duplicate text)
    const card = document.querySelectorAll("#moveCards .move-card")[meetingStepIndex];
    const moveName = card.querySelector(".move-name").textContent;
    const signal = card.querySelector(".move-signal-text").textContent;

    document.getElementById("meetingOptions").replaceChildren();
    document.getElementById("meetingQuestion").hidden = true;
    const box = document.createElement("div");
    box.className = "practice-feedback is-correct";
    box.appendChild(createTextElement("p", "feedback-title", "✓ " + moveName));
    box.appendChild(createTextElement("p", "mb-0", meetingTexts.rightNote + signal + "."));
    feedback.replaceChildren(box);
    document.getElementById("meetingStatus").textContent = meetingTexts.rightStatus + moveName + ".";
    markProgressDone("meetingDots", meetingStepIndex);

    // "Next moment" (on the 4th moment it leads to the end of the meeting)
    const next = document.getElementById("meetingNext");
    next.hidden = false;
    next.focus();
}

// Builds the learner's lime bubble (same structure as the bubbles in the HTML)
function buildMyBubble(text) {
    const bubble = createTextElement("p", "sim-bubble at-you", "");
    bubble.dataset.speaker = "you";
    const tag = createTextElement("span", "sim-tag", meetingTexts.meTag);
    tag.setAttribute("aria-hidden", "true");
    bubble.appendChild(tag);
    bubble.appendChild(createTextElement("span", "who", meetingTexts.me));
    bubble.appendChild(createTextElement("span", "sim-text", text));
    return bubble;
}

// After the 4th moment: the closing line in the room, then the button to the summary
function finishMeetingPractice() {
    showMoment(meetingSteps.length); // the last moment in the HTML is the end of the meeting
    document.getElementById("meetingProgressText").textContent = meetingTexts.doneProgress;
    document.getElementById("meetingFeedback").replaceChildren();
    document.getElementById("meetingNext").hidden = true;
    // Show the closing bubble on the photo (same scroll as every moment), then focus the button without jumping
    document.getElementById("meetingProgressText").scrollIntoView({ block: "start" });
    const toSummary = document.getElementById("meetingToSummary");
    toSummary.hidden = false;
    toSummary.focus({ preventScroll: true });
}

// ---------- Assessment: configuration ----------
// Answer keys and short feedback (spec/content.md section 5, spec/assessment.md section 4).
// States: "full" = all correct only, "partial" = some correct, no wrong, "wrong" = any wrong option.
const assessmentQuestions = [
    {
        id: "q1",
        title: "שאלה 1",
        type: "multi",
        correct: ["1", "3", "6"],             // goal as a decision · the right people · materials two days ahead
        domain: "prep",
        feedback: {
            full: "מצוין. מטרה שמנוסחת כהחלטה, רק מי שצריך להיות בחדר, וחומרים יומיים מראש – כך הישיבה מתחילה מוכנה ונגמרת בהחלטה.",
            partial: "בכיוון הנכון, אבל חסר לפחות שינוי אחד. בדקו: האם ברור מה צריך להחליט, מי צריך להיות בחדר, ומתי המוזמנים מקבלים את החומרים?",
            wrong: "חלק מהשינויים שבחרתם נראים כמו הכנה, אבל מאריכים את הישיבה: עוד זמן, סבב עדכונים או קריאה משותפת בחדר. הכנה טובה קורית לפני הישיבה – מטרה, משתתפים וחומרים מראש."
        }
    },
    {
        id: "q2",
        title: "שאלה 2",
        type: "single",
        correct: ["3"],                       // the only line with what + who + by when
        domain: "decision",
        feedback: {
            full: "נכון. רק במשפט הזה יש בחירה ברורה (תורנות), אחראי (דניאל) ומועד (יום ראשון). ”נבדוק בהמשך” נשמע כמו סיכום, אבל לא נסגר בו דבר.",
            wrong: "המשפט שבחרתם נשמע כמו החלטה, אבל חסר בו מה עושים, מי אחראי או עד מתי. חפשו את המשפט שבו שלושתם מופיעים."
        }
    },
    {
        id: "q3",
        title: "שאלה 3",
        type: "multi",
        correct: ["2", "4"],                  // a single owner · a real deadline (the decision itself is already there)
        domain: "summary",
        feedback: {
            full: "נכון. ההחלטה כתובה, אבל ”הצוות” הוא לא אחראי ו”בהקדם” הוא לא מועד. בלי שני אלה, אף אחד לא יתחיל לעבוד.",
            partial: "זיהיתם פרט אחד שחסר. בדקו שוב את המשפט השני: מי בדיוק עושה, ועד מתי?",
            wrong: "חלק ממה שסימנתם כבר כתוב בסיכום, או שאינו נחוץ לביצוע. קראו שוב: מה הוחלט כתוב, אבל מי עושה ועד מתי?"
        }
    }
];

// Required open text (q4) rules (spec/content.md: min 10 chars; max 200 via maxlength; not scored)
const reflectionField = {
    id: "q4-text",
    questionId: "q4",
    title: "שאלה 4",
    minLength: 10,
    emptyText: "לא נכתבה תשובה לשאלה זו.",
    errorText: "כתבו משפט של 10 תווים לפחות.",
    thanksText: "תודה. כדאי לשאול את אותה שאלה גם על שאר הישיבות הקבועות ביומן."
};

// Visible text label for each state (feedback is never shown by color alone)
const stateLabels = {
    full: "✓ מענה מלא",
    partial: "◐ מענה חלקי",
    wrong: "✗ כדאי לחזור לעיקרון"
};

// Domain feedback cards (spec/assessment.md section 6)
const domainFeedback = {
    prep: {
        name: "היערכות לישיבה",
        full: [
            ["חוזקה", "זיהיתם את שלושת השינויים שהופכים זימון לישיבה שמסתיימת בהחלטה: מטרה כהחלטה, המשתתפים הנכונים וחומרים מראש."],
            ["ליישום", "לפני הזימון הבא, קראו אותו בעיני המוזמן – למה, כמה זמן, מי ומה להכין – ושלחו אותו מראש."]
        ],
        partial: [
            ["חוזקה", "זיהיתם חלק מהשינויים שמכינים את הישיבה."],
            ["מה כדאי לשפר", "נשאר שינוי אחד או יותר שחשוב להוסיף כדי שהישיבה תהיה ממוקדת."],
            ["ליישום", "לפני הזימון הבא, קראו אותו בעיני המוזמן – למה, כמה זמן, מי ומה להכין – ושלחו אותו מראש."]
        ],
        wrong: [
            ["מה כדאי לשפר", "עוד זמן, סבב עדכונים או קריאה משותפת בחדר נראים כמו הכנה, אבל בפועל הם מאריכים את הישיבה."],
            ["ליישום", "לפני הזימון הבא, קראו אותו בעיני המוזמן – למה, כמה זמן, מי ומה להכין – ושלחו אותו מראש."]
        ],
        strengthWhenMixed: "זיהיתם גם שינויים מתאימים בזימון.",
        strength: "אתם יודעים להכין זימון שמוביל להחלטה: מטרה כהחלטה, המשתתפים הנכונים וחומרים מראש",
        improve: "כדאי לחזק את ההיערכות לישיבה – מטרה כהחלטה, רק מי שצריך להיות בחדר וחומרים מראש",
        nextStep: "לפני הזימון הבא, קראו אותו בעיני המוזמן ושלחו אותו מראש."
    },
    decision: {
        name: "זיהוי החלטה בשיחה",
        full: [
            ["חוזקה", "זיהיתם את המשפט שבו ההחלטה נסגרה – מה, מי ועד מתי – ולא התבלבלתם ממשפטים שרק נשמעים כמו החלטה."],
            ["ליישום", "בסוף כל דיון, אמרו את ההחלטה בקול – מה, מי ועד מתי – ובדקו שכולם מסכימים."]
        ],
        wrong: [
            ["מה כדאי לשפר", "משפטים כמו ”היום מחליטים” או ”נבדוק בהמשך” נשמעים כמו החלטה, אבל לא נסגר בהם דבר. החלטה כוללת מה עושים, מי אחראי ועד מתי."],
            ["ליישום", "בסוף כל דיון, אמרו את ההחלטה בקול – מה, מי ועד מתי – ובדקו שכולם מסכימים."]
        ],
        strength: "אתם מבחינים בין החלטה שנסגרה לבין משפט שרק נשמע כמו החלטה",
        improve: "כדאי לחזק את ההבחנה בין החלטה שנסגרה – מה, מי ועד מתי – לבין משפט שרק נשמע כמו החלטה",
        nextStep: "בסוף הדיון הבא, אמרו את ההחלטה בקול – מה, מי ועד מתי – ובדקו שכולם מסכימים."
    },
    summary: {
        name: "סיכום לביצוע",
        full: [
            ["חוזקה", "זיהיתם שהסיכום רק נראה שלם: ”הצוות” הוא לא אחראי ו”בהקדם” הוא לא מועד."],
            ["ליישום", "לפני ששולחים סיכום, בדקו כל משימה: האם כתוב בה שם של אדם אחד ותאריך?"]
        ],
        partial: [
            ["חוזקה", "זיהיתם פרט אחד שחסר בסיכום."],
            ["מה כדאי לשפר", "גם כשכתוב ”הצוות” או ”בהקדם”, עדיין חסרים אחראי או מועד."],
            ["ליישום", "לפני ששולחים סיכום, בדקו כל משימה: האם כתוב בה שם של אדם אחד ותאריך?"]
        ],
        wrong: [
            ["מה כדאי לשפר", "כדאי להבחין בין מה שכבר כתוב בסיכום, או שאינו נחוץ לביצוע, לבין מה שבאמת חסר: אדם אחד שאחראי ומועד מוגדר."],
            ["ליישום", "לפני ששולחים סיכום, בדקו כל משימה: האם כתוב בה שם של אדם אחד ותאריך?"]
        ],
        strengthWhenMixed: "זיהיתם גם פרט שבאמת חסר.",
        strength: "אתם מזהים סיכום שרק נראה שלם – בלי אחראי אחד ומועד מוגדר",
        improve: "כדאי לחזק את הקריאה של הסיכום: ”הצוות” הוא לא אחראי ו”בהקדם” הוא לא מועד",
        nextStep: "לפני שאתם שולחים סיכום, בדקו שבכל משימה כתוב שם של אדם אחד ותאריך."
    }
};

// Domain status in words only (no score): shown in "תחומים להמשך הייעוץ"
const domainStatusText = {
    full: "שליטה טובה",
    partial: "שליטה חלקית",
    wrong: "כדאי לחזק"
};

// ---------- Assessment: logic ----------

// Connects the assessment form to our own submit handler
function initAssessment() {
    const form = document.getElementById("assessmentForm");
    if (!form) {
        return;
    }
    // Handle the submit ourselves instead of letting the browser reload the page
    form.addEventListener("submit", function (event) {
        event.preventDefault(); // stop the default page reload
        handleAssessmentSubmit();
    });
}

// Runs on "קבלת משוב": validate → (block with errors) or (score + show feedback)
function handleAssessmentSubmit() {
    clearAssessmentMessages(); // start clean: remove old errors and old feedback

    const missing = findMissingAnswers();
    const textError = getReflectionError();

    // Block submission: no feedback at all until everything is complete and valid
    if (missing.length > 0 || textError !== "") {
        showErrorSummary(missing, textError);
        return;
    }

    const results = evaluateAssessment();
    showQuestionFeedback(results);
    showSummaryScreen(results);
}

// Returns the questions with no selected answer
function findMissingAnswers() {
    // filter = keep only the questions where nothing was selected
    return assessmentQuestions.filter(function (question) {
        return getSelectedValues(question.id).length === 0;
    });
}

// Returns the values of the options the user checked in one question, e.g. ["1", "3"]
function getSelectedValues(questionId) {
    const checked = document.querySelectorAll('input[name="' + questionId + '"]:checked');
    // map = turn each checked input into its value
    return Array.from(checked).map(function (input) {
        return input.value;
    });
}

// Text field (required): returns the error message, or "" when the answer is valid
function getReflectionError() {
    const field = document.getElementById(reflectionField.id);
    const length = field.value.trim().length; // trim = ignore spaces at the start / end
    if (length === 0) {
        return reflectionField.emptyText;
    }
    if (length < reflectionField.minLength) {
        return reflectionField.errorText;
    }
    return "";
}

// Single place where answers are scored (ready for SCORM in stage 2)
function evaluateAssessment() {
    const results = {};
    assessmentQuestions.forEach(function (question) {
        const selected = getSelectedValues(question.id);
        // some = is at least one selected option NOT in the answer key?
        const hasWrong = selected.some(function (value) {
            return !question.correct.includes(value);
        });
        // How many of the selected options are correct
        const correctCount = selected.filter(function (value) {
            return question.correct.includes(value);
        }).length;

        // Decoding rules (spec/assessment.md section 4)
        let state;
        if (hasWrong) {
            state = "wrong";
        } else if (correctCount === question.correct.length) {
            state = "full";
        } else {
            state = "partial";
        }
        results[question.id] = { state: state, domain: question.domain, hasSomeCorrect: correctCount > 0 };
    });
    return results;
}

// ---------- Assessment: messages ----------

// Shows what is missing/invalid: summary at the top + a message next to each field
function showErrorSummary(missing, textError) {
    const summary = document.getElementById("errorSummary");
    const list = document.getElementById("errorSummaryList");
    const text = document.getElementById("errorSummaryText");

    // Summary sentence: which questions are still missing (an empty text answer counts as missing)
    const names = missing.map(function (question) { return question.title; });
    if (textError === reflectionField.emptyText) {
        names.push(reflectionField.title);
    }
    if (names.length > 0) {
        text.textContent = "כדי לקבל משוב, יש לענות על כל השאלות. נותרו להשלמה: " + names.join(" / ") + ".";
    } else {
        text.textContent = "כדי לקבל משוב, יש לתקן את השדה המסומן.";
    }

    // Message next to each unanswered question + a link to it in the summary
    missing.forEach(function (question) {
        showFieldError(question.id + "-error", "לא נבחרה תשובה לשאלה זו.");
        document.getElementById(question.id).classList.add("has-error");
        list.appendChild(createErrorLink(question.id, question.title + ": לא נבחרה תשובה"));
    });

    // Text field empty or too short: mark it invalid for screen readers and explain the rule
    if (textError !== "") {
        const field = document.getElementById(reflectionField.id);
        field.setAttribute("aria-invalid", "true");
        showFieldError(reflectionField.id + "-error", textError);
        document.getElementById(reflectionField.questionId).classList.add("has-error");
        // Same short wording as the other questions when the answer is empty
        const linkText = textError === reflectionField.emptyText ? "לא נכתבה תשובה" : textError;
        list.appendChild(createErrorLink(reflectionField.id, reflectionField.title + ": " + linkText));
    }

    summary.hidden = false;
    summary.focus(); // move focus so the user (and screen reader) sees the errors first
}

// Link in the error summary that moves focus to the field that needs fixing
function createErrorLink(targetId, text) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#" + targetId;
    link.textContent = text;
    link.addEventListener("click", function (event) {
        event.preventDefault();
        const target = document.getElementById(targetId);
        // For a question (fieldset) focus its first option; for the text field focus the field itself
        const focusTarget = target.matches("fieldset") ? target.querySelector("input") : target;
        target.scrollIntoView({ block: "center" });
        focusTarget.focus();
    });
    item.appendChild(link);
    return item;
}

// Writes an error message under a field and makes it visible
function showFieldError(errorId, message) {
    const error = document.getElementById(errorId);
    error.textContent = message;
    error.hidden = false;
}

// Removes all errors and previous feedback before a new check
function clearAssessmentMessages() {
    document.getElementById("errorSummary").hidden = true;
    document.getElementById("errorSummaryList").replaceChildren();
    document.querySelectorAll("#assessmentForm .field-error").forEach(function (error) {
        error.hidden = true;
        error.textContent = "";
    });
    document.querySelectorAll("#assessmentForm .question-card").forEach(function (card) {
        card.classList.remove("has-error");
    });
    document.querySelectorAll("#assessmentForm .question-feedback").forEach(function (box) {
        box.replaceChildren();
    });
    document.getElementById(reflectionField.id).removeAttribute("aria-invalid");
    document.getElementById("assessmentSummary").hidden = true;
}

// Layer 1: short feedback under each question
function showQuestionFeedback(results) {
    assessmentQuestions.forEach(function (question) {
        const state = results[question.id].state;
        const box = document.getElementById(question.id + "-feedback");
        const card = document.createElement("div");
        card.className = "feedback-box is-" + state; // class drives the border style per state
        card.appendChild(createTextElement("p", "feedback-state", stateLabels[state]));
        card.appendChild(createTextElement("p", "mb-0", question.feedback[state]));
        box.appendChild(card);
    });

    // General acknowledgement for the open text (required but not scored, spec: no semantic check)
    const thanks = createTextElement("p", "feedback-thanks", reflectionField.thanksText);
    document.getElementById(reflectionField.questionId + "-feedback").appendChild(thanks);
}

// Layer 2: summary screen (personal paragraph, domain cards, consultation list)
function showSummaryScreen(results) {
    // Each question measures one domain: prep / decision / summary
    const domainResults = assessmentQuestions.map(function (question) {
        return { key: question.domain, result: results[question.id] };
    });

    document.getElementById("summaryPersonal").textContent = buildPersonalSummary(domainResults);

    const cards = document.getElementById("domainCards");
    const consult = document.getElementById("consultList");
    cards.replaceChildren();
    consult.replaceChildren();

    // For every domain: a feedback card + a line in "תחומים להמשך הייעוץ"
    domainResults.forEach(function (item) {
        cards.appendChild(buildDomainCard(item.key, item.result));
        const info = domainFeedback[item.key];
        const line = document.createElement("li");
        line.appendChild(createTextElement("span", "consult-name", info.name + ":"));
        line.appendChild(createTextElement("span", "consult-status is-" + item.result.state, domainStatusText[item.result.state]));
        consult.appendChild(line);
    });

    const screen = document.getElementById("assessmentSummary");
    screen.hidden = false;
    document.getElementById("summary-title").focus(); // take the user to the summary
}

// Builds one domain feedback card: status, domain name and the matching feedback lines
function buildDomainCard(domainKey, result) {
    const info = domainFeedback[domainKey];
    const column = document.createElement("div");
    column.className = "col-lg-4";

    const card = document.createElement("article");
    card.className = "domain-card is-" + result.state;
    card.appendChild(createTextElement("p", "domain-status", domainStatusText[result.state]));
    card.appendChild(createTextElement("h3", "domain-name", info.name));

    const list = document.createElement("dl");
    // "Wrong" answers that also included correct options get a strength line first
    if (result.state === "wrong" && result.hasSomeCorrect && info.strengthWhenMixed) {
        list.appendChild(createTextElement("dt", "", "חוזקה"));
        list.appendChild(createTextElement("dd", "", info.strengthWhenMixed));
    }
    info[result.state].forEach(function (pair) {
        list.appendChild(createTextElement("dt", "", pair[0]));
        list.appendChild(createTextElement("dd", "", pair[1]));
    });
    card.appendChild(list);
    column.appendChild(card);
    return column;
}

// Personal paragraph: strength → focus for improvement → one next step (spec/assessment.md section 7)
function buildPersonalSummary(domainResults) {
    const strong = domainResults.filter(function (item) { return item.result.state === "full"; }); // fully correct domains
    // Weakest first: "wrong" before "partial"
    const toImprove = domainResults
        .filter(function (item) { return item.result.state !== "full"; })
        .sort(function (a, b) { return (a.result.state === "wrong" ? 0 : 1) - (b.result.state === "wrong" ? 0 : 1); });

    let text = "";
    if (strong.length > 0) {
        text += "ניכר ש" + joinHebrewList(strong.map(function (item) { return domainFeedback[item.key].strength; })) + ". ";
    } else {
        text += "השלמתם את בדיקת היישום – זו נקודת פתיחה טובה להמשך. ";
    }

    // Focus on ONE domain only (the weakest) to keep the advice short and practical
    if (toImprove.length > 0) {
        const focus = domainFeedback[toImprove[0].key];
        text += focus.improve + ". " + focus.nextStep;
    } else {
        text += "בישיבה הבאה, הקפידו לסיים עם החלטה ברורה, משימה, אחראי ומועד ביצוע.";
    }
    return text;
}

// Joins phrases as natural Hebrew: "A", "A וגם B", "A, B וגם C"
function joinHebrewList(items) {
    if (items.length <= 1) {
        return items.join("");
    }
    return items.slice(0, -1).join(", ") + " וגם " + items[items.length - 1];
}
