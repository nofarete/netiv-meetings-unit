// =========================================================
// Netiv – "Summarize the meeting, move to action"
// Site logic: navigation, decision tool, assessment form + feedback.
// =========================================================

// Wait until the whole page (HTML) is loaded, then start every interactive part
document.addEventListener("DOMContentLoaded", function () {
    initNavigation();
    initDecisionTool();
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

// ---------- Decision tool: "Do we need a meeting?" ----------

// All paths of the decision tree in one place (content: spec/content.md, section 2).
// A question node points to the next node for "yes" and for "no".
const decisionTree = {
    start: "q1",
    nodes: {
        q1: {
            type: "question",
            step: 1,
            text: "האם צריך לקבל החלטה משותפת, לפתור בעיה יחד או לתאם בין כמה אנשים?",
            yes: "q2",
            no: "resultEmail"
        },
        q2: {
            type: "question",
            step: 2,
            text: "האם יש מחלוקת, תלות בין צוותים או צורך לשמוע כמה נקודות מבט בזמן אמת?",
            yes: "resultMeeting",
            no: "resultShortCall"
        },
        resultMeeting: {
            type: "result",
            title: "ישיבה ממוקדת",
            why: "נדרשת תגובה משותפת בזמן אמת, וקשה להגיע להסכמה בהתכתבות.",
            next: "מגדירים מטרה, מכינים אג'נדה ושולחים אותה מראש – בדיוק מה שנראה במקטע הבא."
        },
        resultShortCall: {
            type: "result",
            title: "שיחה קצרה עם הגורמים הרלוונטיים",
            why: "צריך להחליט או לתאם, אבל אין צורך לכנס את כל הצוות.",
            next: "קובעים שיחה קצרה רק עם מי שנדרש להחלטה, ומתעדים מה סוכם."
        },
        resultEmail: {
            type: "result",
            title: "מייל או הודעה מסודרת",
            why: "המטרה היא להעביר מידע, ולא נדרש דיון.",
            next: "כותבים הודעה קצרה וברורה, ומצרפים קישור או מסמך.",
            exampleNote: "במקרה של מנהלת הפרויקט – זו בדיוק ההמלצה: מדובר בעדכון בלבד, ולכן מייל עם קישור ללוח הזמנים מספיק."
        }
    }
};

// Current state of the tool
const toolState = {
    currentNode: decisionTree.start,
    isExampleRun: true // the first run is the worked example
};

// Connects the yes/no buttons and the reset button, then shows the first question
function initDecisionTool() {
    const answers = document.getElementById("toolAnswers");
    const resetButton = document.getElementById("toolReset");

    // Safety check: stop if the tool is not on the page
    if (!answers) {
        return;
    }

    // One listener for both answer buttons (event delegation)
    answers.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-answer]"); // the clicked yes/no button
        if (button) {
            answerQuestion(button.dataset.answer);
        }
    });

    // "Check another topic": leave the worked example and start again
    resetButton.addEventListener("click", function () {
        toolState.isExampleRun = false;
        resetDecisionTool();
    });

    resetDecisionTool(); // show the first question on page load
}

// Moves to the next node according to the answer ("yes" / "no")
function answerQuestion(answer) {
    const node = decisionTree.nodes[toolState.currentNode];        // the question just answered
    markPathStep(node.step, answer === "yes" ? "כן" : "לא");      // show the answer on the path
    toolState.currentNode = node[answer];                          // follow the "yes"/"no" link to the next node
    renderDecisionTool(true);
}

// Shows the current question, or the result when a result node is reached
function renderDecisionTool(moveFocus) {
    const node = decisionTree.nodes[toolState.currentNode];
    const stage = document.getElementById("toolStage");
    const question = document.getElementById("toolQuestion");
    const result = document.getElementById("toolResult");
    const resetButton = document.getElementById("toolReset");

    // Question node: show the question text and the yes/no buttons
    if (node.type === "question") {
        stage.hidden = false;
        result.replaceChildren();
        resetButton.hidden = true;
        question.textContent = "שאלה " + node.step + ": " + node.text;
        setCurrentPathStep(node.step);
        if (moveFocus) {
            question.focus(); // keyboard / screen-reader users land on the new question
        }
        return;
    }

    // Result node
    stage.hidden = true;
    setCurrentPathStep(3);
    markPathStep(3, node.title);
    result.replaceChildren(buildResultCard(node));
    resetButton.hidden = false;
    if (moveFocus) {
        resetButton.focus();
    }
}

// Builds the result card with safe DOM methods (no innerHTML)
function buildResultCard(node) {
    const card = document.createElement("div");
    card.className = "result-card";

    card.appendChild(createTextElement("p", "result-kicker", "ההמלצה"));
    card.appendChild(createTextElement("p", "result-title", node.title));

    const list = document.createElement("dl");
    list.appendChild(createTextElement("dt", "", "למה"));
    list.appendChild(createTextElement("dd", "", node.why));
    list.appendChild(createTextElement("dt", "", "מה עושים עכשיו"));
    list.appendChild(createTextElement("dd", "", node.next));
    card.appendChild(list);

    // Link back to the worked example – only on the first run
    if (toolState.isExampleRun && node.exampleNote) {
        card.appendChild(createTextElement("p", "result-example mb-0", node.exampleNote));
    }
    return card;
}

// Starts the tool again from the first question
function resetDecisionTool() {
    // Clear every step of the visual path
    document.querySelectorAll("#toolPath li").forEach(function (item) {
        item.classList.remove("is-done", "is-current");
        item.removeAttribute("aria-current");
        item.querySelector(".path-answer").textContent = "";
    });
    document.getElementById("toolExample").hidden = !toolState.isExampleRun; // example box only on the first run
    toolState.currentNode = decisionTree.start;
    renderDecisionTool(!toolState.isExampleRun);
}

// Marks a path step as done and writes the chosen answer next to it
function markPathStep(step, answerText) {
    const item = document.querySelector('#toolPath li[data-step="' + step + '"]');
    item.classList.remove("is-current");
    item.classList.add("is-done");
    item.removeAttribute("aria-current");
    item.querySelector(".path-answer").textContent = "· " + answerText;
}

// Marks a path step as the current one (lime ring + aria-current for screen readers)
function setCurrentPathStep(step) {
    const item = document.querySelector('#toolPath li[data-step="' + step + '"]');
    item.classList.add("is-current");
    item.setAttribute("aria-current", "step");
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

// ---------- Assessment: configuration ----------
// Answer keys and short feedback (spec/content.md section 5, spec/assessment.md section 4).
// States: "full" = all correct only, "partial" = some correct, no wrong, "wrong" = any wrong option.
const assessmentQuestions = [
    {
        id: "q1",
        title: "שאלה 1",
        type: "multi",
        correct: ["1", "3", "4"],
        domain: "prep",
        feedback: {
            full: "מצוין. הגדרת מטרה, הכנת אג'נדה ובחירת המשתתפים הרלוונטיים עוזרות למקד את הישיבה ולאפשר למשתתפים להגיע מוכנים.",
            partial: "אתם בכיוון הנכון, אבל חסרה לפחות פעולת הכנה אחת. חשבו על המטרה, האג'נדה ומי באמת צריך להיות בדיון.",
            wrong: "כדאי לחזור לעקרונות ההיערכות. ישיבה ממוקדת מתחילה במטרה ברורה, באג'נדה שנשלחת מראש ובהזמנת המשתתפים הרלוונטיים בלבד."
        }
    },
    {
        id: "q2",
        title: "שאלה 2",
        type: "single",
        correct: ["4"],
        domain: "decision",
        feedback: {
            full: "נכון. כאן נועה מסכמת במפורש מה הוחלט ומהו אופן הפעולה שיתחיל ביום ראשון. שאר האמירות מציגות צורך, רעיון או הצעה.",
            wrong: "לא כל רעיון שעולה בשיחה הוא החלטה. חפשו את האמירה שבה ברור שהמשתתפים סיכמו כיצד לפעול."
        }
    },
    {
        id: "q3",
        title: "שאלה 3",
        type: "multi",
        correct: ["1", "2", "3"],
        domain: "summary",
        feedback: {
            full: "נכון. כדי להפוך את הסיכום למשימה שאפשר לבצע, צריך להבין מה בדיוק נדרש, מי אחראי ומתי המשימה צריכה להסתיים.",
            partial: "זיהיתם חלק מהמידע החסר, אבל עדיין חסרים פרטים שחשובים לביצוע. בדקו אם ברור מה עושים, מי עושה ועד מתי.",
            wrong: "הסיכום מתאר כיוון כללי, אבל לא מספיק כדי להתחיל לעבוד. נסו לזהות אילו פרטים יהפכו את ההחלטה למשימה ברורה."
        }
    }
];

// Optional text field rules (spec/content.md: min 10 chars if filled; max 200 via maxlength)
const reflectionField = {
    id: "q3-text",
    minLength: 10,
    errorText: "כתבו משפט קצר של 10 תווים לפחות, או השאירו את השדה ריק.",
    thanksText: "תודה על הניסוח. לפני סיום הישיבה, ודאו שהסיכום מבהיר מה צריך לבצע, מי אחראי ועד מתי."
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
            ["חוזקה", "זיהיתם את שלושת מרכיבי ההכנה המרכזיים: מטרה ברורה, אג'נדה מראש ובחירת המשתתפים הרלוונטיים."],
            ["לשימור", "המשיכו לוודא שכל מי שמוזמן באמת נדרש לדיון."],
            ["ליישום", "לפני שליחת הזימון, עברו על שלושת המרכיבים ובדקו שהאג'נדה והחומרים נשלחו מראש."]
        ],
        partial: [
            ["חוזקה", "זיהיתם חלק מפעולות ההכנה החשובות."],
            ["מה כדאי לשפר", "נותר מרכיב אחד או יותר שחשוב להשלים כדי שהישיבה תהיה ממוקדת."],
            ["ליישום", "לפני הזימון, בדקו שוב: מה מטרת הישיבה, איזו אג'נדה תישלח ומי באמת צריך להשתתף."]
        ],
        wrong: [
            ["מה כדאי לשפר", "כדאי לבחון מחדש את היקף המשתתפים ואת החשיבות של תיעוד ההחלטות. הזמנת אנשים שאינם נדרשים לדיון או הסתמכות על הזיכרון בלבד עלולות לפגוע במיקוד ובהמשך הביצוע."],
            ["ליישום", "הזמינו רק את מי שנדרש לתרום או לקבל החלטה, ודאגו לתעד את התוצרים."]
        ],
        strengthWhenMixed: "זיהיתם גם פעולות הכנה מתאימות.",
        strength: "אתם יודעים להגיע לישיבה עם מטרה, אג'נדה והמשתתפים הנכונים",
        improve: "כדאי לחזק את ההיערכות לישיבה – מטרה ברורה, אג'נדה מראש ורק המשתתפים הרלוונטיים",
        nextStep: "לפני הזימון הבא, עברו על שאלות ההכנה ושלחו אג'נדה מראש."
    },
    decision: {
        name: "זיהוי החלטה בשיחה",
        full: [
            ["חוזקה", "זיהיתם את האמירה שבה סוכמה דרך פעולה ברורה, ולא הסתפקתם בזיהוי של רעיון או הצעה."],
            ["ליישום", "במהלך ישיבה, חפשו ניסוח שמבהיר מה הוחלט ומה הצעד הבא, וודאו שהמשתתפים מבינים אותו באותו אופן."]
        ],
        wrong: [
            ["מה כדאי לשפר", "חשוב להבחין בין אמירה שמציפה צורך, רעיון או אפשרות לבין אמירה שמסכמת מה עושים בפועל."],
            ["ליישום", "חפשו בשיחה ניסוח שמציג הסכמה ברורה על דרך פעולה. בסיום הדיון, נסחו את ההחלטה במפורש ובדקו שיש עליה הסכמה."]
        ],
        strength: "אתם מזהים מתי שיחה מתקדמת להחלטה",
        improve: "כדאי לחזק את ההבחנה בין רעיון או הצעה לבין החלטה שהתקבלה",
        nextStep: "בסיום הדיון הבא, נסחו את ההחלטה במפורש ובדקו שיש עליה הסכמה."
    },
    summary: {
        name: "סיכום לביצוע",
        full: [
            ["חוזקה", "זיהיתם שסיכום שמאפשר להתקדם צריך לפרט מה נדרש לבצע, מי אחראי ועד מתי."],
            ["לשימור", "הקפידו לוודא שכל שלושת הפרטים מופיעים בסיכום."],
            ["ליישום", "השתמשו בתבנית: משימה, אחראי ומועד ביצוע, לצד תיעוד ההחלטה."]
        ],
        partial: [
            ["חוזקה", "זיהיתם חלק מהמידע החסר בסיכום."],
            ["מה כדאי לשפר", "עדיין חסר פרט שבלעדיו עלולות להיווצר אי-הבנות או דחייה בביצוע."],
            ["ליישום", "עברו על הסיכום ושאלו: מה בדיוק צריך לעשות? מי אחראי? עד מתי?"]
        ],
        wrong: [
            ["מה כדאי לשפר", "כדאי להתמקד בפרטים שמאפשרים לבצע את ההחלטה, ולא בפרטים שאינם מבהירים את המשימה עצמה."],
            ["ליישום", "בדקו אם ברור מה צריך לעשות, מי מבצע ועד מתי."]
        ],
        strengthWhenMixed: "זיהיתם גם פרטים חסרים מתאימים.",
        strength: "אתם יודעים מה צריך להופיע בסיכום כדי להתקדם לביצוע",
        improve: "כדאי לחזק את המעבר מהחלטה לביצוע – משימה, אחראי ומועד בכל סיכום",
        nextStep: "בפעם הבאה שאתם מסיימים ישיבה, ודאו שבסיכום מופיעים משימה, אחראי ומועד."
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
    const textIsValid = validateReflectionField();

    // Block submission: no feedback at all until everything is complete and valid
    if (missing.length > 0 || !textIsValid) {
        showErrorSummary(missing, textIsValid);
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

// Text field: empty is fine; if filled, needs at least minLength characters
function validateReflectionField() {
    const field = document.getElementById(reflectionField.id);
    const length = field.value.trim().length; // trim = ignore spaces at the start / end
    return length === 0 || length >= reflectionField.minLength;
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
function showErrorSummary(missing, textIsValid) {
    const summary = document.getElementById("errorSummary");
    const list = document.getElementById("errorSummaryList");
    const text = document.getElementById("errorSummaryText");

    // Summary sentence: which questions are still missing
    if (missing.length > 0) {
        const names = missing.map(function (question) { return question.title; }).join(" / ");
        text.textContent = "כדי לקבל משוב, יש לענות על כל השאלות. נותרו להשלמה: " + names + ".";
    } else {
        text.textContent = "כדי לקבל משוב, יש לתקן את השדה המסומן.";
    }

    // Message next to each unanswered question + a link to it in the summary
    missing.forEach(function (question) {
        showFieldError(question.id + "-error", "לא נבחרה תשובה לשאלה זו.");
        document.getElementById(question.id).classList.add("has-error");
        list.appendChild(createErrorLink(question.id, question.title + ": לא נבחרה תשובה"));
    });

    // Text field too short: mark it invalid for screen readers and explain the rule
    if (!textIsValid) {
        const field = document.getElementById(reflectionField.id);
        field.setAttribute("aria-invalid", "true");
        showFieldError(reflectionField.id + "-error", reflectionField.errorText);
        list.appendChild(createErrorLink(reflectionField.id, "שאלה 3, שדה הטקסט: " + reflectionField.errorText));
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

    // General acknowledgement for the optional text (not evaluated, spec: no semantic check)
    if (document.getElementById(reflectionField.id).value.trim().length > 0) {
        const thanks = createTextElement("p", "feedback-thanks", reflectionField.thanksText);
        document.getElementById("q3-feedback").appendChild(thanks);
    }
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
