// hi

const maxPFP = 3;

let randPFPInt;
while (!(randPFPInt = Math.round(Math.random() * maxPFP), randPFPInt < maxPFP));
document.getElementById("pfp-img").setAttribute("src", `imgs/pfp${randPFPInt}.jpg`)



document.getElementById("curr-book").innerHTML = "The Light Eaters by Zoë Schlanger";



const countries = [
    "malaysia",
    "thailand",
    "vietnam",
    "singapore",
    "hong kong",
    "taiwan",
    "japan",
    "georgia",
    "poland",
    "usa",
    "uk",
    "france",
    "switzerland",
    "belgium",
    "romania",
    "germany",
    "south africa",
    "botswana",
    "zimbabwe",
    "colombia",
]
document.getElementById("countries-list").innerHTML = `countries i've been to: ${countries.sort().join(', ')}`


// dirty canvas stuff below (proceed with caution)


// ------------ GLOBAL CACHE VARIABLES ------------

const notDesktop = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    || window.innerWidth < 1024
    || !window.matchMedia("(pointer: fine)").matches;

const canvas = document.getElementById("js-canvas");
const main = document.querySelector('main');
let ctx;
let cw = 0, ch = 0;

let cachedRects = [];
let cachedCharges = [];
let cachedRectSigns = [];
let backgroundCache = null; // Caches only the heavy static electric field lines

// Live interactive mouse configurations
let mouseX = -1000, mouseY = -1000, mouseActive = false;
let mouseChargeValue = 10; // Change the intensity/polarity of your cursor charge here!

// Offscreen WebGL variables and pipeline attributes
const glCanvas = document.createElement('canvas');
let gl, glProgram, positionBuffer, vao;
let resolutionUniformLoc, dprUniformLoc, chargesUniformLoc, chargeCountUniformLoc, mouseChargeUniformLoc, mouseActiveUniformLoc, levelsUniformLoc, lineColorUniformLoc;

if (!canvas.getContext) {
    console.log("canvas unsupported :(")
} else {
    console.log("canvas supported yay!")
    ctx = canvas.getContext("2d");

    function handleResize() {
        const dpr = window.devicePixelRatio || 1;
        const displayWidth = canvas.clientWidth, displayHeight = canvas.clientHeight;
        canvas.width = displayWidth * dpr;
        canvas.height = displayHeight * dpr;

        cw = displayWidth, ch = displayHeight;
        ctx.scale(dpr, dpr);

        // Precompute DOM rects and charges ONLY when the screen changes
        cachedRects = getBoundRects();
        cachedCharges = computeCharges(cachedRects);

        renderBackgroundCache(dpr); // Pre-render the heavy static fields to an invisible canvas
    }

    // `load` ensures this runs AFTER your images are fully downloaded and sized!
    window.addEventListener('load', handleResize);
    window.addEventListener('resize', handleResize);

    if (!notDesktop) {
        initWebGL(glCanvas);
        // Dynamic mouse pointer positioning tracking
        window.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            mouseX = e.clientX - rect.left, mouseY = e.clientY - rect.top;
            mouseActive = true;
        });
        window.addEventListener('mouseleave', () => mouseActive = false);
    }

    // Creates an invisible canvas in memory and draws the fields to it
    function renderBackgroundCache(dpr) {
        if (cw <= 0 || ch <= 0) return;

        backgroundCache = document.createElement('canvas');
        backgroundCache.width = cw * dpr, backgroundCache.height = ch * dpr;
        const bgCtx = backgroundCache.getContext('2d');
        bgCtx.scale(dpr, dpr);

        // Draw the static fields ONCE
        generateField(bgCtx);
        if (notDesktop) generatePotential(bgCtx);
    }

    function init() {
        window.requestAnimationFrame(draw);
    }

    function draw() {

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const dpr = window.devicePixelRatio || 1;

        // Stamp the pre-rendered image onto the canvas (Lightning fast!)
        if (backgroundCache) {
            ctx.drawImage(backgroundCache, 0, 0, cw, ch);
        }

        // Process dynamic potential contours seamlessly via lightning fast WebGL shaders
        renderWebGLPotential(dpr);
        ctx.drawImage(glCanvas, 0, 0, cw, ch);

        // Draw dynamic objects on top
        // drawBoundRects(ctx);
        // boundRectBouncingBalls(ctx);

        window.requestAnimationFrame(draw);
    }

    init();
}


// ----------------- ANIMATIONS -----------------

let x = 10, y = 10, dx = 3, dy = 3, r = 50, speed = 2;
function freeBouncingBall(ctx) {
    x += dx * speed, y += dy * speed;
    if (x + r > cw) {
        x = cw - r; dx *= -1;
    } else if (x - r < 0) {
        x = r, dx *= -1;
    }
    if (y + r > ch) {
        y = ch - r, dy *= -1;
    } else if (y - r < 0) {
        y = r, dy *= -1;
    }

    ctx.fillStyle = "#FF0000";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
}

function drawBoundRects(ctx) {
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(0, 200, 255, 0.9)";
    for (rect of getBoundRects()) ctx.strokeRect(...rect);
    ctx.restore();
}

const BALL_COUNT = 20;
let balls = [];
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

function boundRectBouncingBalls(ctx) {
    if (cw <= 0 || ch <= 0) return;

    // Use the global cache instead of querying the DOM!
    const rects = cachedRects;

    if (balls.length !== BALL_COUNT) {
        // Use the live rects we just fetched for spawning safety
        const intersects = (x, y, r) => rects.some(([rx, ry, rw, rh]) => {
            const cx = clamp(x, rx, rx + rw), cy = clamp(y, ry, ry + rh);
            const dx = x - cx, dy = y - cy;
            return dx * dx + dy * dy < r * r;
        });

        balls = Array.from({ length: BALL_COUNT }, () => {
            const r = 8 + Math.random() * 8;
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.5 + Math.random() * 1.5;

            let x, y, attempts = 0;
            while (attempts++ < 100) {
                x = r + Math.random() * Math.max(1, cw - 2 * r);
                y = r + Math.random() * Math.max(1, ch - 2 * r);
                if (!intersects(x, y, r)) break;
            }

            return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r };
        });
    }

    ctx.fillStyle = "#ff4d4f";

    for (const b of balls) {
        b.x += b.vx, b.y += b.vy;

        // Screen boundary collisions
        if (b.x + b.r > cw) { b.x = cw - b.r; b.vx *= -1; }
        else if (b.x - b.r < 0) { b.x = b.r; b.vx *= -1; }
        if (b.y + b.r > ch) { b.y = ch - b.r; b.vy *= -1; }
        else if (b.y - b.r < 0) { b.y = b.r; b.vy *= -1; }

        // Element box collisions
        for (const [rx, ry, rw, rh] of rects) {
            const cx = clamp(b.x, rx, rx + rw), cy = clamp(b.y, ry, ry + rh);
            const dx = b.x - cx, dy = b.y - cy;

            if (dx * dx + dy * dy >= b.r * b.r) continue;

            if (Math.abs(dx) > Math.abs(dy)) {
                const nx = Math.sign(dx) || Math.sign(b.vx) || 1;
                b.x = cx + nx * b.r;
                b.vx *= -1;
            } else {
                const ny = Math.sign(dy) || Math.sign(b.vy) || 1;
                b.y = cy + ny * b.r;
                b.vy *= -1;
            }
        }

        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
    }
}



const k = 3000;         // Electrostatic constant
const positiveColor = "rgba(255, 90, 90, 0.35)";
const negativeColor = "rgba(90, 140, 255, 0.35)";
const fieldColor = "rgba(54, 133, 214, 0.2)";
const potentialColor = "rgba(0, 0, 0, 0.25)";

const stepSize = 3;
const maxSteps = 100;

function generateField(ctx) {
    if (!ctx || cw <= 0 || ch <= 0 || !cachedCharges.length) return;
    const charges = cachedCharges;

    function getEField(px, py) {
        let Ex = 0, Ey = 0;
        for (const c of charges) {
            const dx = px - c.x, dy = py - c.y;
            const distSq = dx * dx + dy * dy + 1600;
            const dist = Math.sqrt(distSq);
            const mag = (k * c.q) / (distSq * dist);
            Ex += mag * dx, Ey += mag * dy;
        }
        return { Ex, Ey };
    }

    ctx.save();
    ctx.lineWidth = 1.0;

    function traceLine(startX, startY, currentSign, nx, ny) {
        let lx = startX, ly = startY;
        ctx.beginPath();
        ctx.moveTo(lx, ly);

        for (let step = 0; step < maxSteps; step++) {
            const f1 = getEField(lx, ly);
            const mag1 = Math.sqrt(f1.Ex * f1.Ex + f1.Ey * f1.Ey);
            if (mag1 < 0.01) break;
            const dx1 = (f1.Ex / mag1) * stepSize * currentSign, dy1 = (f1.Ey / mag1) * stepSize * currentSign;

            const previewX = lx + dx1, previewY = ly + dy1;
            const f2 = getEField(previewX, previewY);
            const mag2 = Math.sqrt(f2.Ex * f2.Ex + f2.Ey * f2.Ey);

            let finalDx = dx1, finalDy = dy1;
            if (mag2 > 0.01) {
                const dx2 = (f2.Ex / mag2) * stepSize * currentSign, dy2 = (f2.Ey / mag2) * stepSize * currentSign;
                finalDx = (dx1 + dx2) / 2, finalDy = (dy1 + dy2) / 2;
            }

            // check if the vector points inside the box
            if (step === 0) {
                const dotProduct = finalDx * nx + finalDy * ny;
                if (dotProduct < 0) {
                    currentSign *= -1;
                    finalDx *= -1, finalDy *= -1;
                }
            }
            lx += finalDx, ly += finalDy;
            if (lx < 0 || lx > cw || ly < 0 || ly > ch) break;
            ctx.lineTo(lx, ly);

            const hitBox = cachedRects.some(([rx, ry, rw, rh]) => (lx > rx && lx < rx + rw && ly > ry && ly < ry + rh));
            if (hitBox) break;
        }
        ctx.stroke();
    }

    const lineSpacing = 28;
    const offset = 10;

    ctx.strokeStyle = fieldColor;
    cachedRects.forEach(([rx, ry, rw, rh], i) => {
        const sign = cachedRectSigns[i];
        // ctx.strokeStyle = sign > 0 ? positiveColor : negativeColor;

        // Top and Bottom Edges
        const colSteps = Math.max(1, Math.floor(rw / lineSpacing));
        for (let x = rx; x <= rx + rw; x += rw / colSteps) {
            // Top Edge: Outward normal points UP (0, -1)
            traceLine(x, ry - offset, sign, 0, -1);
            // Bottom Edge: Outward normal points DOWN (0, 1)
            traceLine(x, ry + rh + offset, sign, 0, 1);
        }

        // Left and Right Edges
        const rowSteps = Math.max(1, Math.floor(rh / lineSpacing));
        for (let y = ry; y <= ry + rh; y += rh / rowSteps) {
            // Left Edge: Outward normal points LEFT (-1, 0)
            traceLine(rx - offset, y, sign, -1, 0);
            // Right Edge: Outward normal points RIGHT (1, 0)
            traceLine(rx + rw + offset, y, sign, 1, 0);
        }
    });

    ctx.restore();
}


// marching squares algorithm
const gridSpacing = 10;
function generatePotential(ctx) {
    if (!ctx || cw <= 0 || ch <= 0 || !cachedCharges.length) return;
    const charges = cachedCharges;

    const cols = Math.ceil(cw / gridSpacing) + 1;
    const rows = Math.ceil(ch / gridSpacing) + 1;

    // pre-sample scalar potential fields on intersections
    const gridPotentials = Array.from({ length: cols }, () => new Float32Array(rows));
    for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
            const gx = i * gridSpacing, gy = j * gridSpacing;
            let V = 0;
            for (const c of charges) {
                const dx = gx - c.x, dy = gy - c.y;
                // Voltage calculation: V = k * q / r
                V += (k * c.q) / Math.sqrt(dx * dx + dy * dy + 400);
            }
            gridPotentials[i][j] = V;
        }
    }

    // voltage voltage bands to render as rings
    const voltageLevels = [-100, -75, -50, -30, -15, -5, 5, 15, 30, 50, 75, 100];

    ctx.save();
    ctx.lineWidth = 1.0;

    ctx.strokeStyle = potentialColor;
    for (const lvl of voltageLevels) {
        // ctx.strokeStyle = lvl > 0 ? positiveColor : negativeColor;
        ctx.beginPath();

        // Check edge intersections within every macro cell grid block
        for (let i = 0; i < cols - 1; i++) {
            for (let j = 0; j < rows - 1; j++) {
                const x = i * gridSpacing, y = j * gridSpacing;

                // Grabs potentials at the 4 corners of our current tracking cell
                const vTL = gridPotentials[i][j];       // Top-Left
                const vTR = gridPotentials[i + 1][j];     // Top-Right
                const vBR = gridPotentials[i + 1][j + 1];   // Bottom-Right
                const vBL = gridPotentials[i][j + 1];     // Bottom-Left

                const crossingPoints = [];

                // Top Segment Crossing Check
                if ((vTL >= lvl && vTR < lvl) || (vTR >= lvl && vTL < lvl)) {
                    crossingPoints.push({ x: x + gridSpacing * ((lvl - vTL) / (vTR - vTL)), y: y });
                }
                // Right Segment Crossing Check
                if ((vTR >= lvl && vBR < lvl) || (vBR >= lvl && vTR < lvl)) {
                    crossingPoints.push({ x: x + gridSpacing, y: y + gridSpacing * ((lvl - vTR) / (vBR - vTR)) });
                }
                // Bottom Segment Crossing Check
                if ((vBR >= lvl && vBL < lvl) || (vBL >= lvl && vBR < lvl)) {
                    crossingPoints.push({ x: x + gridSpacing * (1 - (lvl - vBR) / (vBL - vBR)), y: y + gridSpacing });
                }
                // Left Segment Crossing Check
                if ((vBL >= lvl && vTL < lvl) || (vTL >= lvl && vBL < lvl)) {
                    crossingPoints.push({ x: x, y: y + gridSpacing * (1 - (lvl - vBL) / (vTL - vBL)) });
                }

                // Stitches cell segment lines smoothly if a voltage contour passes across this square
                if (crossingPoints.length >= 2) {
                    ctx.moveTo(crossingPoints[0].x, crossingPoints[0].y);
                    ctx.lineTo(crossingPoints[1].x, crossingPoints[1].y);
                }
            }
        }
        ctx.stroke();
    }
    ctx.restore();
}




function initWebGL(glCanvas) {
    gl = glCanvas.getContext('webgl2');
    if (!gl) {
        console.error("WebGL2 is not supported on this engine layout.");
        return;
    }

    const vsSource = `#version 300 es
        in vec2 position;
        void main() {
            gl_Position = vec4(position, 0.0, 1.0);
        }`;

    // Screen-space parallel calculation of field voltage contours
    const fsSource = `#version 300 es
        precision highp float;
        uniform vec2 u_resolution;
        uniform float u_dpr;
        uniform vec3 u_charges[500]; // Max bound limit safety array space
        uniform int u_charge_count;
        uniform vec3 u_mouse_charge;
        uniform bool u_mouse_active;
        uniform float u_levels[12];
        uniform vec4 u_line_color;
        out vec4 fragColor;
        void main() {
            // Map coordinates seamlessly over Canvas 2D spatial context systems
            vec2 pixel_coords = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_dpr;
            float V = 0.0;

            for (int i = 0; i < u_charge_count; i++) {
                vec2 c_pos = u_charges[i].xy;
                float q = u_charges[i].z;
                float dSq = dot(pixel_coords - c_pos, pixel_coords - c_pos) + 400.0;
                V += (3000.0 * q) / sqrt(dSq);
            }

            // Inject the responsive cursor charge explicitly into the potential equation
            if (u_mouse_active) {
                vec2 m_pos = u_mouse_charge.xy;
                float q = u_mouse_charge.z;
                float dSq = dot(pixel_coords - m_pos, pixel_coords - m_pos) + 400.0;
                V += (3000.0 * q) / sqrt(dSq);
            }

            // Fragment coordinate hardware derivatives build flawlessly smooth pixel-perfect anti-aliasing
            float dV = fwidth(V);
            float alpha = 0.0;
            float thickness = 1.0;
            for (int i = 0; i < 12; i++) {
                float lvl = u_levels[i];
                float dist = abs(V - lvl);
                float edge = smoothstep(thickness * dV, 0.0, dist);
                alpha = max(alpha, edge);
            }
            fragColor = vec4(u_line_color.rgb, u_line_color.a * alpha);
        }`;

    const vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, vsSource);
    gl.compileShader(vs);

    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, fsSource);
    gl.compileShader(fs);

    glProgram = gl.createProgram();
    gl.attachShader(glProgram, vs);
    gl.attachShader(glProgram, fs);
    gl.linkProgram(glProgram);

    resolutionUniformLoc = gl.getUniformLocation(glProgram, "u_resolution");
    dprUniformLoc = gl.getUniformLocation(glProgram, "u_dpr");
    chargesUniformLoc = gl.getUniformLocation(glProgram, "u_charges");
    chargeCountUniformLoc = gl.getUniformLocation(glProgram, "u_charge_count");
    mouseChargeUniformLoc = gl.getUniformLocation(glProgram, "u_mouse_charge");
    mouseActiveUniformLoc = gl.getUniformLocation(glProgram, "u_mouse_active");
    levelsUniformLoc = gl.getUniformLocation(glProgram, "u_levels");
    lineColorUniformLoc = gl.getUniformLocation(glProgram, "u_line_color");

    const positions = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    const positionLoc = gl.getAttribLocation(glProgram, "position");
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);
}

function renderWebGLPotential(dpr) {
    if (!gl || cw <= 0 || ch <= 0) return;
    glCanvas.width = cw * dpr;
    glCanvas.height = ch * dpr;
    gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(glProgram);
    gl.bindVertexArray(vao);

    gl.uniform2f(resolutionUniformLoc, glCanvas.width, glCanvas.height);
    gl.uniform1f(dprUniformLoc, dpr);

    const maxElements = 500;
    const flatCharges = new Float32Array(maxElements * 3);
    const count = Math.min(cachedCharges.length, maxElements);
    for (let i = 0; i < count; i++) {
        flatCharges[i * 3 + 0] = cachedCharges[i].x;
        flatCharges[i * 3 + 1] = cachedCharges[i].y;
        flatCharges[i * 3 + 2] = cachedCharges[i].q;
    }
    gl.uniform3fv(chargesUniformLoc, flatCharges);
    gl.uniform1i(chargeCountUniformLoc, count);

    gl.uniform3f(mouseChargeUniformLoc, mouseX, mouseY, mouseChargeValue);
    gl.uniform1i(mouseActiveUniformLoc, mouseActive ? 1 : 0);

    const voltageLevels = new Float32Array([-100, -75, -50, -30, -15, -5, 5, 15, 30, 50, 75, 100]);
    gl.uniform1fv(levelsUniformLoc, voltageLevels);
    gl.uniform4f(lineColorUniformLoc, 0.0, 0.0, 0.0, 0.25); // Keeps your clean potentialColor style token match

    gl.drawArrays(gl.TRIANGLES, 0, 6);
}


// ----------------- HELPERS -----------------

// thank u gemini 🙏
function getBoundRects() {
    const elements = main.querySelectorAll("*");

    // 1. Get the current viewport position of the <main> container to use as our (0,0) anchor
    const mainRect = main.getBoundingClientRect();

    // 2. Define exactly which tags count as solid content objects (ignoring structural layout divs/sections)
    const contentTags = ["P", "H1", "H2", "H3", "H4", "H5", "H6", "IMG", "LI", "BUTTON", "INPUT"];

    let ret = [];
    for (const el of elements) {
        if (el === canvas) continue;

        // 3. Skip the element if it's a structural layout container
        if (!contentTags.includes(el.tagName)) continue;

        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") continue;

        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;

        // 4. Map the viewport coordinates flawlessly to your absolute canvas coordinate system
        // This makes your physics completely immune to page scrolling!
        const relativeLeft = rect.left - mainRect.left;
        const relativeTop = rect.top - mainRect.top;

        ret.push([relativeLeft, relativeTop, rect.width, rect.height]);
    }

    return ret;
}


function computePointCharges(rects) {
    if (!rects.length) return [];
    const areas = rects.map(([x, y, w, h]) => w * h);
    const sorted = [...areas].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];

    return rects.map(([x, y, w, h], i) => {
        const cx = x + w / 2, cy = y + h / 2;
        const q = (areas[i] / (cw * ch)) * 400;
        // const sign = areas[i] >= median ? 1 : -1;
        const sign = (Math.random() > 0.5) ? 1 : -1;
        return { x: cx, y: cy, q: q * sign };
    });
}


function computeCharges(rects) {
    if (!rects.length) return [];

    const allSubCharges = [];
    const chargeDensityStep = 20; // Spacing in pixels between sub-charges

    rects.forEach(([x, y, w, h], i) => {
        // Total charge for this whole HTML element
        const qTotal = ((w * h) / (cw * ch)) * 400;

        const sign = (Math.random() > 0.5) ? 1 : -1;
        cachedRectSigns.push(sign);

        // Calculate grid dimensions
        const cols = Math.max(1, Math.floor(w / chargeDensityStep));
        const rows = Math.max(1, Math.floor(h / chargeDensityStep));

        // Divide the total charge evenly among the grid points
        const qPart = (qTotal * sign) / (cols * rows);

        const stepX = w / cols;
        const stepY = h / rows;

        // Fill the bounding box with smaller point charges
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                allSubCharges.push({
                    x: x + (c + 0.5) * stepX,
                    y: y + (r + 0.5) * stepY,
                    q: qPart
                });
            }
        }
    });

    if (cachedRectSigns.reduce((a, b) => a + b, 0) > 0) mouseChargeValue *= -1;

    return allSubCharges;
}



// write wasm to optimize?
// option to have more motion or less motion
