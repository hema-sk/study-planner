// Smooth scroll function
function scrollToSection(id) {
    document.getElementById(id).scrollIntoView({ behavior: 'smooth' });
}

// Copy function
function copyText(id) {
    const text = document.getElementById(id).innerText;
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
}

// Timetable form handling
const timetableForm = document.getElementById('timetable-form');
timetableForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const subject = document.getElementById('subject').value;
    const topics = document.getElementById('topics').value;
    const date = document.getElementById('exam_date').value;

    try {
        const res = await fetch('/generate_timetable', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                subject: subject,
                topics: topics,
                exam_date: date,
                start_time: document.getElementById('start_time') ? document.getElementById('start_time').value : "",
                end_time: document.getElementById('end_time') ? document.getElementById('end_time').value : ""
            })
        });
        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();
        if (data.error) throw new Error(data.error);

        const outputDiv = document.getElementById('timetable-output');
        outputDiv.innerText = data.timetable; // display exactly what backend sends
        outputDiv.style.display = 'block';
        document.getElementById('copy-timetable').style.display = 'inline-block';
        // Display tip
const tip = data.tip || "";
const tipDiv = document.getElementById('timetable-tip');
tipDiv.innerText = tip;
tipDiv.style.display = 'block';

// Show download PDF button
const pdfBtn = document.getElementById('download-timetable-pdf');
pdfBtn.style.display = 'inline-block';

pdfBtn.onclick = function() {
    // Make sure jsPDF is available
    if (typeof window.jspdf !== "undefined" || window.jspdf !== undefined) {
        const { jsPDF } = window.jspdf || window.jspdf.jsPDF ? window.jspdf : window.jspdf;
        const doc = new jsPDF();
        doc.setFontSize(12);
        doc.text(data.timetable + "\n\nTip: " + tip, 10, 10);
        doc.save("timetable.pdf");
    } else {
        alert("PDF library not loaded!");
    }
};


    } catch (err) {
        alert("Error: " + err.message);
    }
});

document.getElementById('copy-timetable').addEventListener('click', function() {
    copyText('timetable-output');
});

// Notes summarization form handling
const summaryForm = document.getElementById('summary-form');
summaryForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const notes = document.getElementById('notes').value;
    const outputDiv = document.getElementById('summary-output');

    // Show loading message
    outputDiv.style.display = 'block';
    outputDiv.innerText = "Generating summary... Please wait ⏳";

    try {
        const res = await fetch('/summarize_notes', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({notes: notes})
        });

        if (!res.ok) throw new Error("Server error or model not loaded yet");

        const data = await res.json();
        if (data.error) throw new Error(data.error);

        outputDiv.innerText = data.summary;
        document.getElementById('copy-summary').style.display = 'inline-block';
        const downloadSummaryBtn = document.getElementById('download-summary-pdf');

downloadSummaryBtn.style.display = 'inline-block'; // show button when summary is ready

downloadSummaryBtn.onclick = function() {
    if (typeof window.jspdf !== "undefined" || window.jspdf !== undefined) {
        const { jsPDF } = window.jspdf || window.jspdf.jsPDF ? window.jspdf : window.jspdf;
        const doc = new jsPDF();
        const summaryText = document.getElementById('summary-output').innerText;
        doc.setFontSize(12);
        doc.text(summaryText, 10, 10);
        doc.save("summary.pdf");
    } else {
        alert("PDF library not loaded!");
    }
};

    } catch (err) {
        outputDiv.innerText = "❌ Error: " + err.message;
    }
});

document.getElementById('copy-summary').addEventListener('click', function() {
    const text = document.getElementById('summary-output').innerText;
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
});

// Page fade-in effect
window.addEventListener('load', () => {
    document.body.classList.add('loaded');
});
// Parallax effect for landing page heading
window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const landing = document.getElementById('landing');
    const h1 = landing.querySelector('h1');
    h1.style.transform = `translateY(${scrollY * 0.2}px)`;
});

 // ---------------- Smooth background blend on scroll ----------------
let ticking = false;

window.addEventListener('scroll', () => {
    if (!ticking) {
        window.requestAnimationFrame(() => {
            updateBackgroundOnScroll();
            ticking = false;
        });
        ticking = true;
    }
});

function updateBackgroundOnScroll() {
    const scrollY = window.scrollY;
    const landing = document.getElementById('landing');
    const timetable = document.getElementById('timetable');
    const summary = document.getElementById('summary');

    const landingHeight = landing.offsetHeight;
    const timetableTop = timetable.offsetTop;
    const summaryTop = summary.offsetTop;

    // Smooth gradient landing -> timetable
    if(scrollY <= timetableTop){
        const t = scrollY / timetableTop; // 0 -> 1
        const startColor1 = [243, 234, 255]; // landing top
        const endColor1   = [255, 240, 246]; // timetable top
        const startColor2 = [224, 247, 255];
        const endColor2   = [255, 230, 230];

        const color1 = startColor1.map((c, i) => Math.round(c + (endColor1[i]-c)*t));
        const color2 = startColor2.map((c, i) => Math.round(c + (endColor2[i]-c)*t));

        document.body.style.background = `linear-gradient(135deg, rgb(${color1.join(',')}), rgb(${color2.join(',')}))`;
    } 
    // Smooth timetable -> summary
    else if(scrollY > timetableTop && scrollY < summaryTop){
        const t = (scrollY - timetableTop) / (summaryTop - timetableTop);
        const startColor1 = [255, 240, 246];
        const endColor1   = [224, 255, 243];
        const startColor2 = [255, 230, 230];
        const endColor2   = [208, 240, 255];

        const color1 = startColor1.map((c, i) => Math.round(c + (endColor1[i]-c)*t));
        const color2 = startColor2.map((c, i) => Math.round(c + (endColor2[i]-c)*t));

        document.body.style.background = `linear-gradient(135deg, rgb(${color1.join(',')}), rgb(${color2.join(',')}))`;
    } 
    // Beyond summary
    else {
        document.body.style.background = "linear-gradient(135deg, #d0f0ff, #e0fff3)";
    }
}
// ---------------- Smooth scroll enhancement ----------------
const easeInOutQuad = (t, b, c, d) => {
    t /= d/2;
    if (t < 1) return c/2*t*t + b;
    t--;
    return -c/2 * (t*(t-2) - 1) + b;
};

function smoothScrollTo(targetY, duration = 600) {
    const startY = window.scrollY;
    const change = targetY - startY;
    let currentTime = 0;
    const increment = 20;

    function animateScroll() {
        currentTime += increment;
        const val = easeInOutQuad(currentTime, startY, change, duration);
        window.scrollTo(0, val);
        if(currentTime < duration) {
            requestAnimationFrame(animateScroll);
        }
    }
    animateScroll();
}

// Override scrollToSection to use smooth easing
function scrollToSection(id) {
    const element = document.getElementById(id);
    if(element){
        smoothScrollTo(element.offsetTop, 700);
    }
}
