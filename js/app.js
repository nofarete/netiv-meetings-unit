// =========================================================
// Netiv – "Summarize the meeting, move to action"
// Site logic: navigation (part 1), decision tool (part 2).
// Later parts will add: assessment form and feedback.
// =========================================================

document.addEventListener("DOMContentLoaded", function () {
    initNavigation();
    initDecisionTool();
});

// ---------- Navigation ----------

// Closes the mobile menu after a link is chosen
// and marks the link of the section currently in view.
function initNavigation() {
    const navMenu = document.getElementById("mainNav");
    const navLinks = document.querySelectorAll(".site-header .nav-link");

    navLinks.forEach(function (link) {
        link.addEventListener("click", function () {
            if (navMenu.classList.contains("show")) {
                bootstrap.Collapse.getOrCreateInstance(navMenu).hide();
            }
        });
    });

    highlightCurrentSection(navLinks);
}

// Highlights the nav link of the visible section (text + underline, see CSS)
function highlightCurrentSection(navLinks) {
    if (!("IntersectionObserver" in window)) {
        return;
    }

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) {
                return;
            }
            navLinks.forEach(function (link) {
                const isCurrent = link.getAttribute("href") === "#" + entry.target.id;
                link.classList.toggle("active", isCurrent);
                if (isCurrent) {
                    link.setAttribute("aria-current", "location");
                } else {
                    link.removeAttribute("aria-current");
                }
            });
        });
    }, { rootMargin: "-45% 0px -50% 0px" });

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

function initDecisionTool() {
    const answers = document.getElementById("toolAnswers");
    const resetButton = document.getElementById("toolReset");

    if (!answers) {
        return;
    }

    // One listener for both answer buttons (event delegation)
    answers.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-answer]");
        if (button) {
            answerQuestion(button.dataset.answer);
        }
    });

    resetButton.addEventListener("click", function () {
        toolState.isExampleRun = false;
        resetDecisionTool();
    });

    resetDecisionTool();
}

// Moves to the next node according to the answer ("yes" / "no")
function answerQuestion(answer) {
    const node = decisionTree.nodes[toolState.currentNode];
    markPathStep(node.step, answer === "yes" ? "כן" : "לא");
    toolState.currentNode = node[answer];
    renderDecisionTool(true);
}

// Shows the current question, or the result when a result node is reached
function renderDecisionTool(moveFocus) {
    const node = decisionTree.nodes[toolState.currentNode];
    const stage = document.getElementById("toolStage");
    const question = document.getElementById("toolQuestion");
    const result = document.getElementById("toolResult");
    const resetButton = document.getElementById("toolReset");

    if (node.type === "question") {
        stage.hidden = false;
        result.replaceChildren();
        resetButton.hidden = true;
        question.textContent = "שאלה " + node.step + ": " + node.text;
        setCurrentPathStep(node.step);
        if (moveFocus) {
            question.focus();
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

    if (toolState.isExampleRun && node.exampleNote) {
        card.appendChild(createTextElement("p", "result-example mb-0", node.exampleNote));
    }
    return card;
}

// Starts the tool again from the first question
function resetDecisionTool() {
    document.querySelectorAll("#toolPath li").forEach(function (item) {
        item.classList.remove("is-done", "is-current");
        item.removeAttribute("aria-current");
        item.querySelector(".path-answer").textContent = "";
    });
    document.getElementById("toolExample").hidden = !toolState.isExampleRun;
    toolState.currentNode = decisionTree.start;
    renderDecisionTool(!toolState.isExampleRun);
}

// Path helpers: mark a step as done (with its answer) or as current
function markPathStep(step, answerText) {
    const item = document.querySelector('#toolPath li[data-step="' + step + '"]');
    item.classList.remove("is-current");
    item.classList.add("is-done");
    item.removeAttribute("aria-current");
    item.querySelector(".path-answer").textContent = "· " + answerText;
}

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
