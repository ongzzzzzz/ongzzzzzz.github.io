let darkModeMql = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');

function renderHeader() {

    return `
        <h1>欢迎 to meine website</h1>
    `;
}

function renderFooter() {
    const currentYear = new Date().getFullYear();
    return `
        <p>vibe coded with gemini | bring me back <a href="index.html">home</a></p>
    `;
}

const header = document.getElementById('header');
header.innerHTML += renderHeader();

const footer = document.getElementById('footer');
footer.innerHTML += renderFooter();


// todo: handle dark light mode
