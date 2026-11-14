// =========================================================
// Netiv – "Summarize the meeting, move to action"
// Site logic. Part 1: navigation behavior only.
// Later parts will add: decision tool, assessment form, feedback.
// =========================================================

document.addEventListener("DOMContentLoaded", function () {
    initNavigation();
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
