let darkModeMql = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
// todo: handle dark light mode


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
        <p>vibe coded with gemini | bring me back <a href="/">home</a> | <a href="https://ongzz.vercel.app">old website</a></p>
    `;
}

const header = document.getElementById('header');
header.innerHTML += renderHeader();

const footer = document.getElementById('footer');
footer.innerHTML += renderFooter();



// ------------------------------ CANVAS DRAWINGS ------------------------------



const perlinNoise = (() => {
    // 1. Create a randomized, repeating permutation table once
    const p = new Uint8Array(512);
    const perm = Array.from({ length: 256 }, (_, i) => i).sort(() => Math.random() - 0.5);
    for (let i = 0; i < 512; i++) p[i] = perm[i & 255];

    // 2. Helper math functions
    const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
    const lerp = (t, a, b) => a + t * (b - a);
    const grad = (hash, x, y) => ((hash & 1) ? -x : x) + ((hash & 2) ? -y : y);

    // 3. The actual noise function returned for you to use
    return (x, y) => {
        const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
        x -= Math.floor(x), y -= Math.floor(y);
        const u = fade(x), v = fade(y);
        const A = p[X] + Y, B = p[X + 1] + Y;
        // Interpolate the dot products of the 4 corners
        return lerp(v,
            lerp(u, grad(p[A], x, y), grad(p[B], x - 1, y)),
            lerp(u, grad(p[A + 1], x, y - 1), grad(p[B + 1], x - 1, y - 1))
        );
    };
})();

initCanvas();

function initCanvas() {
    const canvas = document.getElementById('header-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Function to size the canvas and trigger the drawing
    function render() {
        const width = canvas.width = canvas.offsetWidth;
        const height = canvas.height = canvas.offsetHeight;

        // choose randomly from an array of possible draw functions so more can be added later
        const drawFunctions = [drawLineDisplacement, drawLineTrails, drawCircles];
        const choice = drawFunctions[Math.floor(Math.random() * drawFunctions.length)];
        choice(canvas, ctx, width, height);
    }

    // Draw initially
    render();

    // Re-draw if the user resizes their browser window so the art doesn't stretch
    window.addEventListener('resize', render);
}

function drawCircles(canvas, ctx, width, height) {
    ctx.clearRect(0, 0, width, height);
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

function drawLineDisplacement(canvas, ctx, width, height) {
    ctx.clearRect(0, 0, width, height);

    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';

    const lines = 10; // Number of horizontal wavy lines

    for (let i = 0; i < lines; i++) {
        ctx.beginPath();
        let baseY = (height / lines) * i;

        for (let x = 0; x < width; x += 5) {
            // We scale x down so the noise is smooth, and use 'i' as the y-input
            // so each line gets a unique, but related, wave pattern.
            let noiseVal = perlinNoise(x * 0.005, i * 0.1);

            // Multiply by 40 to make the waves 40px tall
            let y = baseY + (noiseVal * 40);

            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
}

function drawLineTrails(canvas, ctx, width, height) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';

    let num_trails = 500;
    // Draw 500 static wind trails
    for (let i = 0; i < num_trails; i++) {
        let x = Math.random() * width;
        let y = Math.random() * height;

        ctx.beginPath();
        ctx.moveTo(x, y);

        // Trace the path for 40 steps
        for (let step = 0; step < 40; step++) {
            // Get a noise value and turn it into an angle (0 to 360 degrees in radians)
            let angle = perlinNoise(x * 0.004, y * 0.004) * Math.PI * 2;

            // Move the coordinates in that direction
            x += Math.cos(angle) * 5;
            y += Math.sin(angle) * 5;

            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
}
