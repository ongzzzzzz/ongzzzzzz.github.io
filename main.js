let darkModeMql = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');

function renderHeader() {
    return `
    <div id="header-wrapper">
      <canvas id="header-canvas"></canvas>
      <div id="header-overlay"></div>

      <nav id="header-nav">
        <div class="nav-left">ongzz</div>
        <div class="nav-right">
          <a href="/">home</a> |
          <a href="https://ongzz.substack.com">blog</a> |
          <a href="/pages/projects.html">projects</a> |
          <a href="/pages/handouts.html">handouts</a>
        </div>
      </nav>
    </div>
  `;
}

function renderFooter() {
    const currentYear = new Date().getFullYear();
    return `
        <p>vibe coded with gemini | bring me back <a href="/">home</a> | old website</p>
    `;
}

const header = document.getElementById('header');
header.innerHTML += renderHeader();

const footer = document.getElementById('footer');
footer.innerHTML += renderFooter();


// todo: handle dark light mode



// =====================================================================
// 🖌️ STATIC GENERATIVE ART ENGINE
// =====================================================================
function drawStaticBackground(canvas, ctx, width, height) {
    // 1. Clear the canvas (important for when the window resizes)
    ctx.clearRect(0, 0, width, height);

    // 3. YOUR ART GOES HERE! (Placeholder: Abstract scattered rings)
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) {
        ctx.beginPath();
        const x = Math.random() * width;
        const y = Math.random() * height;
        const radius = Math.random() * 40 + 5;

        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${Math.random() * 0.5})`; // Semi-transparent white
        ctx.stroke();
    }
}

function initCanvas() {
    const canvas = document.getElementById('header-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Function to size the canvas and trigger the drawing
    function render() {
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = canvas.offsetHeight;
        drawStaticBackground(canvas, ctx, width, height);
    }

    // Draw initially
    render();

    // Re-draw if the user resizes their browser window so the art doesn't stretch
    window.addEventListener('resize', render);
}

initCanvas();
