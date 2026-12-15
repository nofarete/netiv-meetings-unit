// =========================================================
// Netiv – "Summarize the meeting, move to action"
// Site logic: navigation, practices (steps 1, 2 and 3), assessment form + feedback.
// =========================================================

// Wait until the whole page (HTML) is loaded, then start every interactive part
document.addEventListener("DOMContentLoaded", function () {
    initNavigation();
    initChecklist();
    initReveal();
    initDecisionTool();
    initPrepPractice();
    initMeetingPractice();
    initAssessment();
    initScorm();
});

// pagehide also fires on mobile; beforeunload is kept for older desktop browsers
window.addEventListener("pagehide", closeScormSession);
window.addEventListener("beforeunload", closeScormSession);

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
            showChecklistPart(entry.target.id); // the floating checklist follows the same section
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

    // Start watching every section that has a menu link, and the opening (the checklist hides there)
    navLinks.forEach(function (link) {
        const section = document.querySelector(link.getAttribute("href"));
        if (section) {
            observer.observe(section);
        }
    });
    observer.observe(document.getElementById("intro"));
}

// ---------- Reveal on scroll (openings and images of steps 2–3, the form's opening) ----------
// Each ".reveal" element rises and fades in once, when it enters the screen.
// Without JS, without IntersectionObserver or with "reduce motion" – nothing is hidden at all.
function initReveal() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
        return;
    }
    document.documentElement.classList.add("reveal-ready"); // from now on CSS hides ".reveal" until it is shown

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-revealed");
                observer.unobserve(entry.target); // once is enough
            }
        });
    }, { rootMargin: "0px 0px -12% 0px" });

    document.querySelectorAll(".reveal").forEach(function (element) {
        observer.observe(element);
    });
}

// ---------- Floating checklist (the unit's 4 parts) ----------

const checklistTexts = {
    doneText: " – בוצע"   // read by screen readers after a checked part
};

// Which part is shown now, and which parts were already reached (the sheet pops only on a first arrival)
let checklistCurrentPart = "";
const checklistVisited = [];

// Connects the sheet's buttons and the pop animation
function initChecklist() {
    const sheet = document.getElementById("progressSheet");
    if (!sheet) {
        return;
    }
    // The class is removed when the animation ends, so the next part can pop again
    sheet.addEventListener("animationend", function () {
        sheet.classList.remove("is-pop");
    });

    // Open / fold the list with the parts' names
    const toggle = document.getElementById("progressSheetToggle");
    toggle.addEventListener("click", function () {
        const isOpen = sheet.classList.toggle("is-open");   // toggle returns the new state
        toggle.setAttribute("aria-expanded", String(isOpen));
    });

    // The ✕ hides the sheet; it comes back by itself when the learner reaches the next part
    document.getElementById("progressSheetClose").addEventListener("click", function () {
        sheet.classList.add("is-closed");
    });
}

// Called by the section observer: shows the sheet from step 1 on and marks the current part.
// It pops (and comes back if it was closed) only the first time a part is reached.
function showChecklistPart(sectionId) {
    const sheet = document.getElementById("progressSheet");
    if (!sheet || sectionId === checklistCurrentPart) {
        return;
    }
    checklistCurrentPart = sectionId;
    const item = sheet.querySelector('[data-part="' + sectionId + '"]');
    sheet.classList.toggle("is-visible", item !== null); // hidden on the opening screen
    sheet.querySelectorAll("li").forEach(function (li) {
        li.classList.toggle("is-current", li === item);
    });
    if (item) {
        sheet.classList.remove("is-closed"); // closed with the X: comes back on every part change
    }
    if (item && !checklistVisited.includes(sectionId)) {
        checklistVisited.push(sectionId);
        sheet.classList.add("is-pop"); // the pop only on the first visit to a part
    }
}

// Checks a part after its practice is done (and updates the "x/4" count)
function markChecklistDone(sectionId) {
    const sheet = document.getElementById("progressSheet");
    const item = sheet.querySelector('[data-part="' + sectionId + '"]');
    if (!item || item.classList.contains("is-done")) {
        return;
    }
    item.classList.add("is-done");
    item.querySelector(".sheet-done-text").textContent = checklistTexts.doneText;
    const doneCount = sheet.querySelectorAll("li.is-done").length;
    document.getElementById("progressSheetCount").textContent = doneCount + "/4";
    sheet.classList.remove("is-closed");
    sheet.classList.add("is-pop");
}

// ---------- Practice: "Just before sending" (classify three invites) ----------

// The decision tree: two questions and three results.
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
            kindLabel: "הזימון הפך לשיחה קצרה",
            notFitText: "שיחה קצרה לא מתאימה כאן",
            why: "צריך להחליט או לתאם, אבל אין צורך לכנס את כל הצוות.",
            next: "קובעים שיחה קצרה רק עם מי שנדרש להחלטה, ומתעדים מה סוכם."
        },
        // Result C – email / message
        resultEmail: {
            type: "result",
            channel: "email",
            kindLabel: "הזימון הפך למייל או הודעה",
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
        buttonOrder: ["meeting", "email", "call"],   // order of the 3 channel buttons for this invite (the right one moves around)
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
            { text: "אני ומחלקת הרכש", clue: true },
            { text: " צריכים " },
            { text: "להחליט", clue: true },
            { text: " אם מאשרים." }
        ],
        correctChannel: "call",
        buttonOrder: ["call", "meeting", "email"],   // order of the 3 channel buttons for this invite (the right one moves around)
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
        buttonOrder: ["email", "call", "meeting"],   // order of the 3 channel buttons for this invite (the right one moves around)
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

    // The channel buttons in this invite's order (appendChild moves an existing button to the end)
    const buttonsBox = document.getElementById("toolChoiceButtons");
    practiceCase.buttonOrder.forEach(function (channel) {
        buttonsBox.appendChild(buttonsBox.querySelector('[data-channel="' + channel + '"]'));
    });

    // Practice mode: helper + choice buttons visible, own-invite questions hidden
    document.getElementById("toolHelper").hidden = false;
    document.getElementById("toolChoice").hidden = false;
    document.getElementById("checkpoint").hidden = true;
    showBoard();
    resetCard();

    if (moveFocus) {
        // Focus first, then scroll: in Safari (iPhone) a focus call stops a smooth scroll that already started
        document.querySelector(".choice-btn").focus({ preventScroll: true });
        scrollToNewInvite();
    }
}

// One smooth scroll to the new invite (chosen after testing on a computer and a phone):
// computer / tablet – stop with the channel buttons at the bottom of the screen (the invite is above them);
// phone – the invite card ("זימון לישיבה" bar) at the top of the screen, the options below it
function scrollToNewInvite() {
    if (window.innerWidth < 768) {
        document.getElementById("inviteCard").scrollIntoView({ block: "start" });
    } else {
        document.getElementById("toolChoiceButtons").scrollIntoView({ block: "end" });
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
        // Focus stays on the buttons, so Tab reaches the other channels; the message is read by aria-live.
        // The page scrolls just enough to show the explanation under the buttons.
        feedback.scrollIntoView({ block: "nearest" });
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
    // The helper and the buttons were hidden above, so keep the result (card + why) in view instead of a jump
    nextButton.focus({ preventScroll: true });   // focus first (Safari), then one smooth scroll
    feedback.scrollIntoView({ block: "center" });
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

    markChecklistDone("meeting-or-email");
    const summary = document.getElementById("practiceSummary");
    summary.hidden = false;
    summary.focus({ preventScroll: true });        // screen readers read the summary (focus first – Safari)
    summary.scrollIntoView({ block: "center" });   // the summary in the middle of the screen, no sudden jump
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
// Every row of the draft invite starts with one of the invitee's 4 questions (a button).
// A click opens that row's fix (the fixed line + why – all in the HTML). Any order; after the 4th – the tips.

const prepTexts = {
    progress: "תוקנו {n} מתוך 4",
    fixedStatus: "✓ בזימון עכשיו: ",
    readyKind: "זימון לישיבה · מוכן לשליחה ✓",
    readyProgress: "הזימון מוכן לשליחה"
};

// Connects the 4 question buttons (one listener for all of them – event delegation)
function initPrepPractice() {
    const invite = document.getElementById("prepInvite");
    if (!invite) {
        return;
    }
    invite.classList.add("is-active"); // from now on the fixes are hidden until their question is clicked
    document.getElementById("prepClosing").hidden = true; // the bridge to step 3 waits for the 4th fix

    invite.addEventListener("click", function (event) {
        const button = event.target.closest(".invitee-q");
        if (button && button.getAttribute("aria-expanded") === "false") {
            openFix(button);
        }
    });
}

// Opens the fix of the question's row, updates the progress and announces the fix
function openFix(button) {
    const row = button.closest(".fix-row");
    button.setAttribute("aria-expanded", "true");
    row.classList.add("is-fixed");

    const rows = document.querySelectorAll("#prepInvite .fix-row");
    const fixedCount = document.querySelectorAll("#prepInvite .fix-row.is-fixed").length;
    markProgressDone("prepDots", Array.from(rows).indexOf(row));
    document.getElementById("prepProgressText").textContent = prepTexts.progress.replace("{n}", fixedCount);
    document.getElementById("prepStatus").textContent =
        prepTexts.fixedStatus + row.querySelector(".fix-summary").textContent + " " + row.querySelector(".fix-why").textContent;

    if (fixedCount === rows.length) {
        finishPrepPractice();
    }
}

// After the 4th fix: the invite is ready, then the closing line + 4 tips
function finishPrepPractice() {
    document.getElementById("prepInviteKind").textContent = prepTexts.readyKind;
    document.getElementById("prepInvite").classList.add("is-ready");
    document.getElementById("prepProgressText").textContent = prepTexts.readyProgress;
    document.getElementById("prepOwn").hidden = false;
    document.getElementById("prepClosing").hidden = false;
    markChecklistDone("prepare");
}

// ---------- Practice: "Run the meeting" (step 3) ----------

// The 4 moments, in the order of the move cards.
// Each moment: two options of similar length – the wrong one is a mistake a good manager could really make.
// The right option is not in a fixed place (2nd, 1st, 1st, 2nd). The participants' lines and the situation
// live in the HTML (.moment); the move name and its signal are read from the move cards – not repeated here.
const meetingSteps = [
    {
        move: "מחזירים לנושא",       // the move this moment teaches
        signal: "השיחה זזה לנושא אחר",
        options: [
            { text: "”באמת? בואו נתקשר עכשיו לצוות המחשוב ונבין יחד מה בדיוק לא עובד שם.”", correct: false,
              feedback: "אכפתי ויוזם – אבל עכשיו כל הישיבה עוברת לבעיה במערכת, וההחלטה על חלוקת העבודה נדחית. מכירים בתסכול, וקובעים לו זמן משלו." },
            { text: "”ברור לי שזה חשוב. נקבע לזה שיחה נפרדת, ועכשיו נחזור לחלוקת העבודה.”", correct: true }
        ]
    },
    {
        move: "שומעים את כולם",       // the move this moment teaches
        signal: "צד אחד מדבר, אחרים שותקים",
        options: [
            { text: "”עומר, מה המשמעות של זה מבחינת הצוות שלך?”", correct: true },
            { text: "”תודה, שירן. לפני שנמשיך – למישהו יש מה להוסיף?”", correct: false,
              feedback: "שאלה פתוחה לכולם נשמעת מזמינה, אבל אחרי שצד אחד דיבר בביטחון, מי ששתק ימשיך לשתוק. פונים ישירות למי ששתק." }
        ]
    },
    {
        move: "אומרים את ההחלטה בקול",       // the move this moment teaches
        signal: "כולם מהנהנים, אבל שום דבר לא סוכם",
        options: [
            { text: "”אז סיכמנו: שניים לכל צוות, וההטמעה נדחית בחודש. כולם מסכימים?”", correct: true },
            { text: "”נשמע שיש הסכמה. אכתוב סיכום מסודר ואשלח לכולם אחרי הישיבה.”", correct: false,
              feedback: "סיכום במייל חשוב, אבל ההחלטה צריכה להיאמר בקול בחדר ולקבל ”כן”. אחרת יוצאים מהחדר עם גרסאות שונות." }
        ]
    },
    {
        move: "סוגרים מי ועד מתי",       // the move this moment teaches
        signal: "אנשים מתחילים לקום",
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
        summaryTitle.focus({ preventScroll: true });       // focus first (Safari stops a smooth scroll on focus)
        summaryTitle.scrollIntoView({ block: "start" });   // smooth scroll (CSS), stops below the header (scroll-margin)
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
        moment.focus({ preventScroll: true });   // focus first (Safari), then one smooth scroll
        document.getElementById("meetingProgressText").scrollIntoView({ block: "start" });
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
        // Focus stays on the options, so Tab reaches the other answer; the message is read by aria-live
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

    // The move this moment teaches + its signal
    const moveName = meetingSteps[meetingStepIndex].move;
    const signal = meetingSteps[meetingStepIndex].signal;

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
    markChecklistDone("decisions");
    const toSummary = document.getElementById("meetingToSummary");
    toSummary.hidden = false;
    toSummary.focus({ preventScroll: true });   // focus first (Safari), then one smooth scroll
    document.getElementById("meetingProgressText").scrollIntoView({ block: "start" });
}

// ---------- Assessment: configuration ----------
// Answer keys and short feedback (spec/assessment.md, section 4).
// States: "full" = all correct only, "partial" = some correct, no wrong, "wrong" = any wrong option.
const assessmentQuestions = [
    {
        id: "q1",
        scormId: "Q1_meeting_prep_changes",   // interaction id in the LMS report (spec/scorm-spec.md, section 4)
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
        scormId: "Q2_decision_in_dialogue",
        title: "שאלה 2",
        type: "single",
        correct: ["3"],                       // the only line with what + who + by when
        domain: "decision",
        feedback: {
            full: "בדיוק. רק במשפט הזה יש בחירה ברורה (תורנות), אחראי (דניאל) ומועד (יום ראשון). ”נבדוק בהמשך” נשמע כמו סיכום, אבל לא נסגר בו דבר.",
            wrong: "המשפט שבחרתם נשמע כמו החלטה, אבל חסר בו מה עושים, מי אחראי או עד מתי. חפשו את המשפט שבו שלושתם מופיעים."
        }
    },
    {
        id: "q3",
        scormId: "Q3_summary_missing_details",
        title: "שאלה 3",
        type: "multi",
        correct: ["2", "4"],                  // a single owner · a real deadline (the decision itself is already there)
        domain: "summary",
        feedback: {
            full: "בדיוק. ההחלטה כתובה, אבל ”הצוות” הוא לא אחראי ו”בהקדם” הוא לא מועד. בלי שני אלה, העבודה לא תתחיל.",
            partial: "זיהיתם פרט אחד שחסר. בדקו שוב את המשפט השני: מי בדיוק עושה, ועד מתי?",
            wrong: "חלק ממה שסימנתם כבר כתוב בסיכום, או שאינו נחוץ לביצוע. קראו שוב: מה הוחלט כתוב, אבל מי עושה ועד מתי?"
        }
    }
];

// Required open text (q4): AI meeting summary → concrete instructions (client request, stage 3).
// Valid = at least 15 words + at least 2 different concepts; max 255 characters (SCORM 1.2 limit, via maxlength).
const reflectionField = {
    id: "q4-text",
    questionId: "q4",
    scormId: "Q4_task_instructions",
    title: "שאלה 4",
    minWords: 15,
    minConcepts: 2,
    // Each concept is found by its stem, so "ההחלטה", "החלטנו", "המשימות", "האחראית", "עד המועד" also count
    concepts: [
        { name: "החלטה", stems: ["החלט", "חליט", "הוחלט"] },
        { name: "משימה", stems: ["משימ"] },
        { name: "אחראי", stems: ["אחרא"] },
        { name: "מועד", stems: ["מועד"] }
    ],
    emptyText: "לא נכתבה תשובה לשאלה זו.",
    thanksText: "תודה. בדקו: האם דנה, אורי ושירה יודעים בדיוק מה לעשות ועד מתי?",
    notSavedText: "שימו לב: ההנחיות שכתבתם לא נשמרות, כי היחידה פתוחה מחוץ למערכת הלמידה."
};

// Visible text label for each state (feedback is never shown by color alone)
const stateLabels = {
    full: "התשובה שלכם מקדמת לביצוע",
    partial: "חלק מהדרך – הנה מה שעוד חסר",
    wrong: "שווה לחשוב על זה אחרת"
};

// Domain feedback cards (spec/assessment.md section 6)
const domainFeedback = {
    prep: {
        name: "היערכות לישיבה",
        full: [
            ["חוזקה", "זיהיתם את שלושת השינויים שהופכים זימון לישיבה שמסתיימת בהחלטה: מטרה כהחלטה, המשתתפים הנכונים וחומרים מראש."],
            ["ליישום", "לפני הזימון הבא, קראו אותו בעיני המוזמנים – למה, כמה זמן, מי ומה להכין – ושלחו אותו מראש."]
        ],
        partial: [
            ["חוזקה", "זיהיתם חלק מהשינויים שמכינים את הישיבה."],
            ["מה כדאי לשפר", "נשאר שינוי אחד או יותר שחשוב להוסיף כדי שהישיבה תהיה ממוקדת."],
            ["ליישום", "לפני הזימון הבא, קראו אותו בעיני המוזמנים – למה, כמה זמן, מי ומה להכין – ושלחו אותו מראש."]
        ],
        wrong: [
            ["מה כדאי לשפר", "עוד זמן, סבב עדכונים או קריאה משותפת בחדר נראים כמו הכנה, אבל בפועל הם מאריכים את הישיבה."],
            ["ליישום", "לפני הזימון הבא, קראו אותו בעיני המוזמנים – למה, כמה זמן, מי ומה להכין – ושלחו אותו מראש."]
        ],
        strengthWhenMixed: "זיהיתם גם שינויים מתאימים בזימון.",
        strength: "אתם יודעים להכין זימון שמוביל להחלטה: מטרה כהחלטה, המשתתפים הנכונים וחומרים מראש",
        improve: "כדאי לחזק את ההיערכות לישיבה – מטרה כהחלטה, רק מי שצריך להיות בחדר וחומרים מראש",
        nextStep: "לפני הזימון הבא, קראו אותו בעיני המוזמנים ושלחו אותו מראש."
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
    // Live counter for the open answer (question 4)
    document.getElementById(reflectionField.id).addEventListener("input", updateReflectionCounter);
    updateReflectionCounter();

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
    markChecklistDone("assessment");
    lockSubmitButton();
    reportToLms(results);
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
    const text = document.getElementById(reflectionField.id).value;
    if (text.trim() === "") {
        return reflectionField.emptyText;
    }

    const wordCount = countWords(text);
    const found = findConcepts(text);
    const errors = [];
    if (wordCount < reflectionField.minWords) {
        errors.push("כתבו לפחות " + reflectionField.minWords + " מילים. כרגע כתבתם " + wordCount + ".");
    }
    if (found.length < reflectionField.minConcepts) {
        const now = found.length === 0 ? "כרגע לא זוהה אף מושג." : "כרגע זוהה: " + found.join(", ") + ".";
        errors.push("הוסיפו לפחות שני מושגים מתוך: החלטה, משימה, אחראי, מועד. " + now);
    }
    return errors.join(" ");
}

// Words = groups of characters between spaces that contain at least one letter or digit
function countWords(text) {
    return text.trim().split(/\s+/).filter(function (word) {
        return /[\u0590-\u05FFa-zA-Z0-9]/.test(word);
    }).length;
}

// Returns the names of the concepts found in the text (each concept once)
function findConcepts(text) {
    return reflectionField.concepts.filter(function (concept) {
        return concept.stems.some(function (stem) {
            return text.includes(stem);
        });
    }).map(function (concept) {
        return concept.name;
    });
}

// Live counter under the field: words, concepts found so far and characters out of 255 (spec: immediate guidance while typing)
function updateReflectionCounter() {
    const text = document.getElementById(reflectionField.id).value;
    const found = findConcepts(text);
    const concepts = found.length === 0 ? "עדיין אין" : found.join(", ");
    document.getElementById(reflectionField.id + "-counter").textContent =
        countWords(text) + " מילים · מושגים: " + concepts + " · " + text.length + " מתוך 255 תווים";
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
        // Short wording in the summary, like the other questions; the full explanation is next to the field
        const linkText = textError === reflectionField.emptyText ? "לא נכתבה תשובה" : "התשובה עדיין לא עומדת בתנאים";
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

    // Acknowledgement for the open text (only valid answers reach this point; not scored)
    const thanks = createTextElement("p", "feedback-thanks", reflectionField.thanksText);
    document.getElementById(reflectionField.questionId + "-feedback").appendChild(thanks);
    // Outside the LMS (or in review mode) the answer is not saved – say so next to the answer
    if (!isScormConnected || !canReport) {
        const notSaved = createTextElement("p", "feedback-thanks", reflectionField.notSavedText);
        document.getElementById(reflectionField.questionId + "-feedback").appendChild(notSaved);
    }
}

// Layer 2: summary screen (personal paragraph, domain cards, consultation note)
function showSummaryScreen(results) {
    // Each question measures one domain: prep / decision / summary
    const domainResults = assessmentQuestions.map(function (question) {
        return { key: question.domain, result: results[question.id] };
    });

    document.getElementById("summaryPersonal").textContent = buildPersonalSummary(domainResults);

    // One feedback card per domain (each card shows the domain's status)
    const cards = document.getElementById("domainCards");
    cards.replaceChildren();
    domainResults.forEach(function (item) {
        cards.appendChild(buildDomainCard(item.key, item.result));
    });

    const screen = document.getElementById("assessmentSummary");
    screen.hidden = false;
    // Take the user to the summary: focus first, then scroll (Safari stops a scroll when focus comes after it)
    const summaryTitle = document.getElementById("summary-title");
    summaryTitle.focus({ preventScroll: true });
    summaryTitle.scrollIntoView({ block: "start" });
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

// ---------- LMS connection (SCORM 1.2, pipwerks) – spec/scorm-spec.md ----------
// Milestone 1: open the session, show the learner name, tell the learner when answers are not saved.

// Texts shown to the learner (spec/scorm-spec.md, sections 3, 5, 6)
const scormTexts = {
    greeting: "שלום",
    generalGreeting: "שלום לכם",
    standalone: "היחידה פתוחה מחוץ למערכת הלמידה, והתשובות לא יישמרו.",
    review: "מצב צפייה – התשובות לא יישמרו.",
    notSaved: "התשובות לא נשמרו, כי היחידה פתוחה מחוץ למערכת הלמידה.",
    saveFailed: "השמירה במערכת הלמידה לא הצליחה. נסו לשלוח שוב.",
    saved: "התשובות נשמרו במערכת הלמידה.",
    sameAnswers: "התשובות זהות לשליחה הקודמת, ולכן לא נשלחו שוב למערכת הלמידה."
};

// Score points per answer state (spec/scorm-spec.md, section 5): full = 1, partial = ½, wrong = 0
const scorePoints = { full: 1, partial: 0.5, wrong: 0 };

let isScormConnected = false; // true while the LMS session is open
let canReport = false;        // false outside the LMS and in review / browse mode

// Runs once on load: connects to the LMS when there is one, otherwise the unit works on its own
function initScorm() {
    // The wrapper did not load: work without the LMS
    if (!window.pipwerks || !pipwerks.SCORM) {
        showLearnerName("");
        showLmsNotice(scormTexts.standalone);
        return;
    }

    pipwerks.SCORM.version = "1.2";
    // init() also sets lesson_status to "incomplete" on the first launch (pipwerks)
    isScormConnected = pipwerks.SCORM.init();
    if (!isScormConnected) {
        showLearnerName("");
        showLmsNotice(scormTexts.standalone);
        return;
    }

    // In review / browse mode the LMS does not save results
    const lessonMode = scormGet("cmi.core.lesson_mode");
    canReport = lessonMode !== "review" && lessonMode !== "browse";
    if (!canReport) {
        showLmsNotice(scormTexts.review);
    }

    showLearnerName(scormGet("cmi.core.student_name"));
}

// Moodle returns "Last, First" – shown with the first name only: "שלום First"; no name → a general greeting
function showLearnerName(rawName) {
    const greeting = document.getElementById("learnerName");
    const name = rawName.trim();
    const parts = name.split(",").map(function (part) {
        return part.trim();
    });

    if (name === "") {
        greeting.textContent = scormTexts.generalGreeting;
    } else if (parts.length === 2) {
        greeting.textContent = scormTexts.greeting + " " + parts[1];
    } else {
        greeting.textContent = scormTexts.greeting + " " + name;
    }
    greeting.hidden = false;
}

// The line above the assessment: answers are not saved (outside the LMS / review mode)
function showLmsNotice(text) {
    const notice = document.getElementById("lmsNotice");
    notice.textContent = text;
    notice.hidden = false;
}

// Closes the session once, when the page is closed (quit also saves and sets cmi.core.exit)
function closeScormSession() {
    if (!isScormConnected) {
        return;
    }
    isScormConnected = false; // guard: pagehide and beforeunload can both fire
    pipwerks.SCORM.quit();
}

// Reads one LMS field; always returns a string ("" when there is no value)
function scormGet(field) {
    const value = pipwerks.SCORM.get(field);
    if (value === null || value === undefined) {
        return "";
    }
    return String(value);
}

// ---------- LMS – milestones 2–3: interactions, score, status, save ----------

// The answers of the last submission that was saved in the LMS
let lastReportedAnswers = "";

// All 4 answers as one text, to compare one submission with the previous one.
// Spaces in the open answer are ignored: only a change in the text itself counts as a new answer.
function getAnswersSnapshot() {
    const parts = [];
    assessmentQuestions.forEach(function (question) {
        parts.push(getSelectedValues(question.id).join(","));
    });
    parts.push(document.getElementById(reflectionField.id).value.replace(/\s/g, ""));
    return parts.join("|");
}

// Runs after every valid submission (spec/scorm-spec.md, sections 4–7)
function reportToLms(results) {
    const status = document.getElementById("lmsSaveStatus");
    status.hidden = true;

    // Outside the LMS: the learner is told that nothing was saved
    if (!isScormConnected) {
        status.textContent = scormTexts.notSaved;
        status.hidden = false;
        return;
    }
    // Review mode: the notice above the form already says so; nothing is sent
    if (!canReport) {
        return;
    }

    // Same answers as the last saved submission: tell the learner and do not report them again
    const answers = getAnswersSnapshot();
    if (answers === lastReportedAnswers) {
        status.textContent = scormTexts.sameAnswers;
        status.hidden = false;
        return;
    }

    const interactionsOk = reportInteractions(results);
    const scoreOk = reportScore(results);
    const saveOk = pipwerks.SCORM.save();

    if (!interactionsOk || !scoreOk || !saveOk) {
        status.textContent = scormTexts.saveFailed;
        status.hidden = false;
        return;
    }

    // Saved: tell the learner, and remember these answers for the next submission
    lastReportedAnswers = answers;
    status.textContent = scormTexts.saved;
    status.hidden = false;
}

// Sends the 4 answers of one valid submission as separate interactions; returns false if a write failed.
// New interactions are added after the existing ones (_count), so an earlier submission is never overwritten.
function reportInteractions(results) {
    const writes = [];
    let index = parseInt(scormGet("cmi.interactions._count"), 10) || 0;

    // Questions 1–3: choice; a partial answer is reported as "wrong" (the response itself shows it was partial)
    assessmentQuestions.forEach(function (question) {
        const prefix = "cmi.interactions." + index + ".";
        writes.push(scormSet(prefix + "id", question.scormId));
        writes.push(scormSet(prefix + "type", "choice"));
        writes.push(scormSet(prefix + "student_response", getSelectedValues(question.id).join(",")));
        writes.push(scormSet(prefix + "correct_responses.0.pattern", question.correct.join(",")));
        writes.push(scormSet(prefix + "result", results[question.id].state === "full" ? "correct" : "wrong"));
        index++;
    });

    // Question 4: open text, not scored; the field is limited to 255 characters, so the full wording is saved
    const prefix = "cmi.interactions." + index + ".";
    writes.push(scormSet(prefix + "id", reflectionField.scormId));
    writes.push(scormSet(prefix + "type", "fill-in"));
    writes.push(scormSet(prefix + "student_response", document.getElementById(reflectionField.id).value.trim()));
    writes.push(scormSet(prefix + "result", "correct")); // only an answer that meets both conditions can be sent

    return !writes.includes(false);
}

// Score 0–100 from questions 1–3 (not shown to the learner) + status "completed"; returns false if a write failed
function reportScore(results) {
    let points = 0;
    assessmentQuestions.forEach(function (question) {
        points += scorePoints[results[question.id].state];
    });
    const score = Math.round(points / assessmentQuestions.length * 100);

    const writes = [
        scormSet("cmi.core.score.min", "0"),
        scormSet("cmi.core.score.max", "100"),
        scormSet("cmi.core.score.raw", String(score)),
        scormSet("cmi.core.lesson_status", "completed")
    ];
    return !writes.includes(false);
}

// Double-click guard: the submit button is locked for one second after a valid submission
// (setTimeout – not taught in class; team decision, based on the lesson 5 reference site)
function lockSubmitButton() {
    const button = document.getElementById("assessmentSubmit");
    button.disabled = true;
    setTimeout(function () {
        button.disabled = false;
    }, 1000);
}

// Writes one LMS field; a failed write is logged for QA (set returns false and does not throw)
function scormSet(field, value) {
    const ok = pipwerks.SCORM.set(field, value);
    if (!ok) {
        console.warn("[SCORM] set failed: " + field + " (error " + pipwerks.SCORM.debug.getCode() + ")");
    }
    return ok;
}
