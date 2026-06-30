/**
 * Google Docs Resume Shadow DOM Pipeline
 * Automatically isolates messy Google Docs styles and fixes alignment on the fly.
 * note to future self: to update resume,
 * (1) modify original google docs
 * (2) download as html
 * (3) replace stuff below :3
 * TODO: make code more readable and intuitive
**/


(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("resume-div");
    if (!container) return;

    // =====================================================================
    // 🛠️ 1. USER CONFIGURATION
    // =====================================================================
    const CONFIG = {
      particleMode: "word",     // 💡 Options: "word" (highly recommended for speed) or "char"
      gravity: 0.15,            // Lowered slightly for a smoother float
      frictionBase: 0.96,
      explosionForce: 20,
      mouseRadius: 100,
      mouseRepelStrength: 2.0,
      windSpeed: 0.0
    };

    // =====================================================================
    // 🧲 2. CUSTOM BEHAVIORS (Optimized Math)
    // =====================================================================
    const Interactions = {
      applyGravity(p) {
        p.vy += CONFIG.gravity;
      },

      applyWind(p) {
        p.vx += CONFIG.windSpeed;
      },

      // HIGH-PERFORMANCE MOUSE REPEL
      applyMouseRepel(p, mouse) {
        if (!mouse.active) return;

        const currentX = p.originX + p.x;
        const currentY = p.originY + p.y;

        const dx = currentX - mouse.x;
        const dy = currentY - mouse.y;

        // Optimization: Use squared distance to avoid calculating costly square roots
        // for particles that are far away from the cursor.
        const distanceSq = dx * dx + dy * dy;
        const radiusSq = CONFIG.mouseRadius * CONFIG.mouseRadius;

        if (distanceSq < radiusSq && distanceSq > 0) {
          const distance = Math.sqrt(distanceSq); // Only run sqrt if within range!
          const force = (CONFIG.mouseRadius - distance) / CONFIG.mouseRadius;
          p.vx += (dx / distance) * force * CONFIG.mouseRepelStrength;
          p.vy += (dy / distance) * force * CONFIG.mouseRepelStrength;
        }
      },

      applyExplosion(p) {
        p.vx = (Math.random() - 0.5) * CONFIG.explosionForce;
        p.vy = (Math.random() - 0.8) * CONFIG.explosionForce;
      }
    };

    // =====================================================================
    // ⚙️ 3. CORE ENGINE
    // =====================================================================

    // --- Google Docs Import & Cleanup ---
    // --- 1. GOOGLE DOCS CSS STYLES ---
    // Copy everything inside the <style> tags of your exported file.
    const docsCSS = String.raw`
        /* --- PASTE RAW CSS BELOW THIS LINE --- */
        @import url(https://themes.googleusercontent.com/fonts/css?kit=fpjTOVmNbO4Lz34iLyptLUXza5VhXqVC6o75Eld_V98);ul.lst-kix_5o9ok1etg18a-0{list-style-type:none}.lst-kix_5o9ok1etg18a-3>li:before{content:"\0025cf   "}.lst-kix_5o9ok1etg18a-2>li:before{content:"\0025a0   "}.lst-kix_5o9ok1etg18a-4>li:before{content:"\0025cb   "}.lst-kix_dysecpdc82x6-0>li:before{content:"\0025cf   "}.lst-kix_dysecpdc82x6-2>li:before{content:"\0025a0   "}ul.lst-kix_dysecpdc82x6-8{list-style-type:none}ul.lst-kix_dysecpdc82x6-6{list-style-type:none}.lst-kix_dysecpdc82x6-1>li:before{content:"\0025cb   "}.lst-kix_dysecpdc82x6-5>li:before{content:"\0025a0   "}ul.lst-kix_dysecpdc82x6-7{list-style-type:none}ul.lst-kix_5o9ok1etg18a-8{list-style-type:none}ul.lst-kix_5o9ok1etg18a-7{list-style-type:none}.lst-kix_5o9ok1etg18a-0>li:before{content:"\0025cf   "}ul.lst-kix_5o9ok1etg18a-6{list-style-type:none}.lst-kix_5o9ok1etg18a-8>li:before{content:"\0025a0   "}ul.lst-kix_5o9ok1etg18a-5{list-style-type:none}.lst-kix_dysecpdc82x6-6>li:before{content:"\0025cf   "}.lst-kix_5o9ok1etg18a-1>li:before{content:"\0025cb   "}ul.lst-kix_5o9ok1etg18a-4{list-style-type:none}ul.lst-kix_5o9ok1etg18a-3{list-style-type:none}ul.lst-kix_5o9ok1etg18a-2{list-style-type:none}ul.lst-kix_5o9ok1etg18a-1{list-style-type:none}.lst-kix_dysecpdc82x6-7>li:before{content:"\0025cb   "}.lst-kix_dysecpdc82x6-8>li:before{content:"\0025a0   "}.lst-kix_5o9ok1etg18a-7>li:before{content:"\0025cb   "}ul.lst-kix_dysecpdc82x6-4{list-style-type:none}ul.lst-kix_dysecpdc82x6-5{list-style-type:none}.lst-kix_5o9ok1etg18a-6>li:before{content:"\0025cf   "}ul.lst-kix_dysecpdc82x6-2{list-style-type:none}ul.lst-kix_dysecpdc82x6-3{list-style-type:none}.lst-kix_5o9ok1etg18a-5>li:before{content:"\0025a0   "}ul.lst-kix_dysecpdc82x6-0{list-style-type:none}ul.lst-kix_dysecpdc82x6-1{list-style-type:none}.lst-kix_dysecpdc82x6-4>li:before{content:"\0025cb   "}.lst-kix_dysecpdc82x6-3>li:before{content:"\0025cf   "}ol{margin:0;padding:0}table td,table th{padding:0}.c2{-webkit-text-decoration-skip:none;color:#000000;font-weight:700;text-decoration:underline;vertical-align:baseline;text-decoration-skip-ink:none;font-size:14pt;font-family:"Calibri";font-style:normal}.c14{-webkit-text-decoration-skip:none;color:#000000;font-weight:700;text-decoration:underline;vertical-align:baseline;text-decoration-skip-ink:none;font-size:18pt;font-family:"Calibri";font-style:normal}.c6{color:#000000;font-weight:400;text-decoration:none;vertical-align:baseline;font-size:5pt;font-family:"Calibri";font-style:normal}.c1{color:#000000;font-weight:400;text-decoration:none;vertical-align:baseline;font-size:12pt;font-family:"Calibri";font-style:normal}.c16{color:#000000;font-weight:400;text-decoration:none;vertical-align:baseline;font-size:14pt;font-family:"Calibri";font-style:normal}.c15{text-decoration-skip-ink:none;font-size:14pt;font-family:"Calibri";-webkit-text-decoration-skip:none;font-weight:700;text-decoration:underline}.c8{color:#000000;text-decoration:none;vertical-align:baseline;font-style:italic}.c11{padding-top:0.6pt;padding-bottom:0pt;line-height:1.0;text-align:center}.c10{-webkit-text-decoration-skip:none;color:#1155cc;text-decoration:underline;text-decoration-skip-ink:none}.c0{padding-top:0.6pt;padding-bottom:0pt;line-height:1.0;text-align:left}.c3{font-size:12pt;font-family:"Calibri";font-style:italic;font-weight:700}.c4{font-size:12pt;font-weight:400;font-family:"Calibri"}.c12{font-size:12pt;font-weight:700;font-family:"Calibri"}.c7{background-color:#ffffff;max-width:584.9pt;padding:7.2pt 12.8pt 7.2pt 14.4pt}.c9{color:inherit;text-decoration:inherit}.c5{height:11pt}.c13{font-style:italic}.title{padding-top:24pt;color:#000000;font-weight:700;font-size:36pt;padding-bottom:6pt;font-family:"Times New Roman";line-height:1.0;page-break-after:avoid;text-align:left}.subtitle{padding-top:18pt;color:#666666;font-size:24pt;padding-bottom:4pt;font-family:"Georgia";line-height:1.0;page-break-after:avoid;font-style:italic;text-align:left}li{color:#000000;font-size:11pt;font-family:"Times New Roman"}p{margin:0;color:#000000;font-size:11pt;font-family:"Times New Roman"}h1{padding-top:0pt;color:#000000;font-weight:700;font-size:11pt;padding-bottom:0pt;font-family:"Times New Roman";line-height:1.0;text-align:left}h2{padding-top:18pt;color:#000000;font-weight:700;font-size:18pt;padding-bottom:4pt;font-family:"Times New Roman";line-height:1.0;page-break-after:avoid;text-align:left}h3{padding-top:14pt;color:#000000;font-weight:700;font-size:14pt;padding-bottom:4pt;font-family:"Times New Roman";line-height:1.0;page-break-after:avoid;text-align:left}h4{padding-top:12pt;color:#000000;font-weight:700;font-size:12pt;padding-bottom:2pt;font-family:"Times New Roman";line-height:1.0;page-break-after:avoid;text-align:left}h5{padding-top:11pt;color:#000000;font-weight:700;font-size:11pt;padding-bottom:2pt;font-family:"Times New Roman";line-height:1.0;page-break-after:avoid;text-align:left}h6{padding-top:10pt;color:#000000;font-weight:700;font-size:10pt;padding-bottom:2pt;font-family:"Times New Roman";line-height:1.0;page-break-after:avoid;text-align:left}
        /* --- PASTE RAW CSS ABOVE THIS LINE --- */
    `;

    // --- 2. GOOGLE DOCS HTML CONTENT ---
    // Copy everything from inside the <body> tags. Leave the wrapping <div> below so class layouts remain intact.
    let docsHTML = `
        <div class="c15 doc-content">
            <!-- --- PASTE RAW HTML BELOW THIS LINE --- -->
            <p class="c0 c5"><span class="c6"></span></p><p class="c11"><span class="c14">Zhi Zheng (ZZ) Ong</span></p><p class="c11"><span class="c4">+1(617)-251-2582 &bull; </span><span class="c10 c4"><a class="c9" href="mailto:ongzz@mit.edu">ongzz@mit.edu</a></span><span class="c4">&nbsp;&bull; </span><span class="c10 c4"><a class="c9" href="https://www.google.com/url?q=http://linkedin.com/in/ongzz/&amp;sa=D&amp;source=editors&amp;ust=1782740309066497&amp;usg=AOvVaw0fDeNXVTJa8fsbrBiBUpbh">linkedin.com/in/ongzz</a></span><span class="c4">&nbsp;&bull; </span><span class="c10 c4"><a class="c9" href="https://www.google.com/url?q=http://github.com/ongzzzzzz&amp;sa=D&amp;source=editors&amp;ust=1782740309066694&amp;usg=AOvVaw3Trt3CBly1_leYAiD_cG1Q">github.com/ongzzzzzz</a></span><span class="c4">&nbsp;&bull; </span><span class="c4 c10"><a class="c9" href="https://www.google.com/url?q=http://web.mit.edu/ongzz/www&amp;sa=D&amp;source=editors&amp;ust=1782740309066829&amp;usg=AOvVaw0OcEgI5A7rexMM3QccD9Qe">web.mit.edu/ongzz/www</a></span></p><p class="c0 c5"><span class="c6"></span></p><p class="c0"><span class="c15">Education</span><span class="c16">&nbsp;</span></p><p class="c0"><span class="c12">Massachusetts Institute of Technology </span><span class="c4">|</span><span class="c4">&nbsp;Cambridge, MA, USA&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Class of &lsquo;28</span></p><p class="c0"><span class="c1">Physics (8), EECS (6-5), GPA: 4.9/5.0 </span></p><p class="c0"><span class="c1">Relevant Coursework: Quantum III, Statistical Physics, Stochastic Dynamics, Machine Learning, Circuits, Intro to Algorithms, Micro/Nano Engineering, Systems Biology, Observational Astronomy, Coffee Science</span></p><p class="c0 c5"><span class="c6"></span></p><p class="c0"><span class="c2">Experience</span></p><p class="c0"><span class="c3">University of Hamburg - Summer Research Intern</span><span class="c4">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Summer &lsquo;26</span></p><p class="c0"><span class="c1">Worked on quantum simulations to find stable noncollinear magnetism in quantum computers.</span></p><p class="c0"><span class="c3">6.200: Electrical Circuits - Lab Assistant</span><span class="c4">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Jan &lsquo;25 - Dec &lsquo;25</span></p><p class="c0"><span class="c1">Worked with professors, teaching assistants, and other lab assistants to run labs, provide checkoffs, and run weekly office hours, providing mentorship to ~100 MIT undergraduate students.</span></p><p class="c0"><span class="c3">MIT Kavli Institute - Undergraduate Researcher &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Sep &lsquo;24 - May &lsquo;25</span></p><p class="c0"><span class="c4">Ran analysis in Python to characterize CMOS chip on an astronomical camera. (</span><span class="c10 c4"><a class="c9" href="https://www.google.com/url?q=https://www.spiedigitallibrary.org/journals/Journal-of-Astronomical-Telescopes-Instruments-and-Systems/volume-11/issue-02/026003/Characterization-of-the-Teledyne-COSMOS-camera--a-large-format/10.1117/1.JATIS.11.2.026003.full&amp;sa=D&amp;source=editors&amp;ust=1782740309071684&amp;usg=AOvVaw3awbb99UfSsK7hjFn8fldz">Publication Link</a></span><span class="c1">)</span></p><p class="c0"><span class="c1">Wrote code to calculate the Hubble constant from TESS measurements of Cepheid variables </span></p><p class="c0 c5"><span class="c6"></span></p><p class="c0"><span class="c2">Leadership &amp; Activities</span></p><p class="c0"><span class="c3">MIT International Students Association - Executive &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Sep &lsquo;25 - Present</span></p><p class="c0"><span class="c1">Hosted big events (study breaks, cultural fairs) @ MIT and helped run international orientation for incoming freshmen.</span></p><p class="c0"><span class="c3">MIT Science Olympiad - Event Supervisor</span><span class="c4">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Sep &lsquo;24 - Jan &lsquo;26</span></p><p class="c0"><span class="c1">Collaborated with event supervisors to prepare Material Science (2025) and Circuit Lab (2026) for &gt; 200 students.</span></p><p class="c0"><span class="c3">MIT Global Teaching Labs (South Africa, Botswana) - Participant</span><span class="c4">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Jan &lsquo;26</span></p><p class="c0"><span class="c1">Taught spectroscopy, quantum key distribution, and quantum biology at a summer bootcamp for &gt; 100 high schoolers in Southern Africa as part of MIT&rsquo;s international initiatives.</span></p><p class="c0"><span class="c3">MIT iQuHACK - Executive</span><span class="c4">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c4 c8">Sep &lsquo;25 - Jan &lsquo;26</span></p><p class="c0"><span class="c1">Helped organize MIT&rsquo;s premiere quantum hackathon, bringing quantum computing companies and undergrads together.</span></p><p class="c0"><span class="c3">International Olympiads - Malaysian Team Leader</span><span class="c4">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Oct &lsquo;23 - Present</span></p><p class="c0"><span class="c1">Won Bronze (2022) and Silver (2023) Medals in the International Physics Olympiad (IPhO) and Honourable Mention (2022) and Gold (2023) Medals in the International Astronomy and Astrophysics Olympiad (IOAA).</span></p><p class="c0"><span class="c1">Prepared handouts, lectures, and experimental training (physical &amp; virtual) for the national team, which helped students secure 1 Bronze, 2 Silver medals in 2024, 3 Bronze medals in 2025. </span></p><p class="c0"><span class="c3">Association of Malaysians in the International Science Olympiads (AMISO) - President</span><span class="c4">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Jun &lsquo;23 - Jul &lsquo;24</span></p><p class="c0"><span class="c4">Disseminated information on the Olympiads to promote self-guided learning in Malaysia through </span><span class="c10 c4"><a class="c9" href="https://www.google.com/url?q=https://instagram.com/amiso.my&amp;sa=D&amp;source=editors&amp;ust=1782740309074229&amp;usg=AOvVaw0lHSrjB1s6gO4L3N989g9R">social media</a></span><span class="c4">&nbsp;and a </span><span class="c10 c4"><a class="c9" href="https://www.google.com/url?q=https://amiso.my/&amp;sa=D&amp;source=editors&amp;ust=1782740309074381&amp;usg=AOvVaw20phe2CFH5snuB6F4Zu6iF">centralized website</a></span><span class="c1">&nbsp;for all competitions (@amiso.my), which garnered &gt;2k views/visits each.</span></p><p class="c0"><span class="c1">Hosted 2 national STEM events, with ~2.5k students participating online and coordinating ~300 in-person events</span></p><p class="c0 c5"><span class="c6"></span></p><p class="c0"><span class="c2">Projects</span></p><p class="c0"><span class="c3">MIT Physics Departmental Programs - Grader &amp; Mentor</span><span class="c4">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Sep &lsquo;25 - Present</span></p><p class="c0"><span class="c1">Graded mechanics, quantum, and statistical physics, and mentored 3 mentees each semester in each class.</span></p><p class="c0"><span class="c3">MIT Directed Reading Program - Mentee</span><span class="c4">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Dec &lsquo;24 - Jan &lsquo;25</span></p><p class="c0"><span class="c1">Learned active matter modelling and wrote code to simulate bird flocking, which was used to simulate and study phase transitions, which could be used for swarm robotics or to model crowd/traffic dynamics.</span></p><p class="c0"><span class="c3">MIT Splash - Volunteer Teacher</span><span class="c4">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><span class="c8 c4">Nov &lsquo;24 - Dec &lsquo;26</span></p><p class="c0"><span class="c1">Taught introductory amateur astronomy and gave a tour of modern physics to &gt; 100 high schoolers from grades 6-12.</span></p><p class="c0 c5"><span class="c6"></span></p><p class="c0"><span class="c2">Skills &amp; Interests</span></p><p class="c0"><span class="c4 c13">Technical:</span><span class="c1">&nbsp;Python, C++, Javascript, React, Node.js, LaTeX, Git, Image Processing, Data Analysis, Circuits</span></p><p class="c0"><span class="c4 c13">Languages:</span><span class="c1">&nbsp;English, Chinese, Malay</span></p><p class="c0"><span class="c4 c13">Activities/Interests:</span><span class="c4">&nbsp;Theta Xi Fraternity, MIT Campus Tour Guide, Makerspace Mentor, Stargazing, Music, Glassblowing</span></p>
            <!-- --- PASTE RAW HTML ABOVE THIS LINE --- -->
        </div>
    `;

    const alignmentRegex = /(?:&nbsp;){4,}(?:<\/span>\s*<span[^>]*>)?([^<]+)/gi;
    docsHTML = docsHTML.replace(alignmentRegex, '<span style="float: right;">$1</span>');

    // --- Mount Shadow DOM ---
    const shadow = container.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        :host { display: block; position: relative; }

        .doc-content {
          overflow: visible;
          margin: 0 auto;

          /* 📏 FIX 1: EXACT GOOGLE DOCS PAGE WIDTH */
          /* 8.5 inches matches a standard US Letter page width precisely */
          max-width: 10in !important;
          padding-inline: 0.75in !important;   /* Re-creates clean 0.75-inch document margins */
          box-sizing: border-box;       /* Ensures padding doesn't distort the 8.5in width */
        }

        /* ↕️ FIX 2: CUSTOM LINE SPACING */
        /* Google Docs hardcodes individual line-heights. This forces your rule over them. */
        .doc-content p,
        .doc-content span {
          line-height: 1.35 !important;  /* 👈 Tweak this number (e.g., 1.15, 1.4, 1.5) to your liking */
        }

        /* Optional: Controls the spacing between bullet points or paragraph blocks */
        .doc-content p {
          margin-bottom: 4px !important;
        }

        .particle-char {
          display: inline-block;
          will-change: transform; /* Hint to browser to leverage GPU acceleration */
          transform: translate3d(0px, 0px, 0px);
        }
        .particle-char.returning {
          transition: transform 0.6s cubic-bezier(0.25, 1, 0.5, 1);
          transform: translate3d(0px, 0px, 0px) !important;
        }

        @media (min-width: 1024px) and (pointer: fine) {
          #particle-toggle-btn { display: block; }
        }

        ${docsCSS}
      </style>

      <div id="physics-boundary">${docsHTML}</div>
    `;

    const state = {
      isSimulating: false,
      particles: [],
      mouse: { x: 0, y: 0, active: false }
    };

    const toggleBtn = document.getElementById("toggle-btn");
    const boundary = shadow.getElementById("physics-boundary");

    boundary.addEventListener('mousemove', (e) => {
      const rect = boundary.getBoundingClientRect();
      state.mouse.x = e.clientX - rect.left;
      state.mouse.y = e.clientY - rect.top;
      state.mouse.active = true;
    });
    boundary.addEventListener('mouseleave', () => state.mouse.active = false);

    // Optimized Multi-Mode Parser
    function parseTextToParticles(element) {
      Array.from(element.childNodes).forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) {
          const rawText = node.nodeValue;
          if (!rawText.trim()) return;

          const fragment = document.createDocumentFragment();

          if (CONFIG.particleMode === "word") {
            // Split by whitespace chunks to create word nodes instead of single letters
            const tokens = rawText.split(/(\s+)/);
            tokens.forEach(token => {
              if (token.trim() === "") {
                fragment.appendChild(document.createTextNode(token));
              } else {
                const span = document.createElement('span');
                span.textContent = token;
                span.className = 'particle-char';
                fragment.appendChild(span);
              }
            });
          } else {
            // Standard Character Fallback
            for (let char of rawText) {
              if (char === ' ' || char === '\u00A0') {
                fragment.appendChild(document.createTextNode(char));
              } else {
                const span = document.createElement('span');
                span.textContent = char;
                span.className = 'particle-char';
                fragment.appendChild(span);
              }
            }
          }
          node.parentNode.replaceChild(fragment, node);
        } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'STYLE') {
          parseTextToParticles(node);
        }
      });
    }

    parseTextToParticles(boundary);

    // Map and cache particle layout geometry coordinates
    shadow.querySelectorAll('.particle-char').forEach(el => {
      const offset = el.getBoundingClientRect();
      const parentOffset = boundary.getBoundingClientRect();

      state.particles.push({
        element: el,
        originX: offset.left - parentOffset.left,
        originY: offset.top - parentOffset.top,
        x: 0, y: 0, vx: 0, vy: 0,
        friction: CONFIG.frictionBase + Math.random() * 0.02
      });
    });

    // --- High-Performance Cached Unrolled Loop ---
    function updateSimulation() {
      if (!state.isSimulating) return;

      const len = state.particles.length;
      const mouse = state.mouse;

      for (let i = 0; i < len; i++) {
        const p = state.particles[i];

        Interactions.applyGravity(p);
        Interactions.applyWind(p);
        Interactions.applyMouseRepel(p, mouse);

        p.vx *= p.friction;
        p.vy *= p.friction;
        p.x += p.vx;
        p.y += p.vy;

        p.element.style.transform = `translate3d(${p.x}px, ${p.y}px, 0px)`;
      }
      requestAnimationFrame(updateSimulation);
    }

    // --- Start/Stop Controller ---
    toggleBtn.addEventListener("click", () => {
      state.isSimulating = !state.isSimulating;

      if (state.isSimulating) {
        toggleBtn.textContent = "restart!!";
        toggleBtn.classList.add("active");

        state.particles.forEach(p => {
          p.element.classList.remove("returning");
          Interactions.applyExplosion(p);
        });

        updateSimulation();
      } else {
        toggleBtn.textContent = "resume?";
        toggleBtn.classList.remove("active");

        state.particles.forEach(p => {
          p.element.classList.add("returning");
          p.x = 0; p.y = 0; p.vx = 0; p.vy = 0;
        });
      }
    });

  });
})();
