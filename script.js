const firebaseConfig = {
    apiKey: "AIzaSyD0TVoz3sx4jxii6tK1jKubDt9SpnDrYT8",
    authDomain: "rank-e0bf5.firebaseapp.com",
    databaseURL: "https://rank-e0bf5-default-rtdb.firebaseio.com",
    projectId: "rank-e0bf5",
    storageBucket: "rank-e0bf5.firebasestorage.app",
    messagingSenderId: "473910659124",
    appId: "1:473910659124:web:e9d65ee764b34f5c646261"
};

const app = firebase.initializeApp(firebaseConfig);
const db = firebase.database();

const state = {
    playerName: "",
    score: 0,
    currentMovie: null,
    movies: [],
    isGameOver: false
};

const screens = {
    login: document.getElementById('screen-login'),
    game: document.getElementById('screen-game'),
    result: document.getElementById('screen-result'),
    gameover: document.getElementById('screen-gameover')
};

const ui = {
    playerNameDisplay: document.getElementById('player-name-display'),
    scoreDisplay: document.getElementById('score-display'),
    usernameInput: document.getElementById('username-input'),
    startBtn: document.getElementById('start-btn'),
    movieTitle: document.getElementById('movie-title'),
    movieDesc: document.getElementById('movie-desc'),
    ratingInput: document.getElementById('rating-input'),
    checkBtn: document.getElementById('check-btn'),
    userAnswer: document.getElementById('user-answer'),
    realRating: document.getElementById('real-rating'),
    diffValue: document.getElementById('diff-value'),
    diffText: document.getElementById('diff-text'),
    pointsAdded: document.getElementById('points-added'),
    nextRoundBtn: document.getElementById('next-round-btn'),
    finalScore: document.getElementById('final-score'),
    leaderboardList: document.getElementById('leaderboard-list'),
    restartBtn: document.getElementById('restart-btn'),
    userInfo: document.getElementById('user-info')
};

async function init() {
    console.log("Initializing Game...");

    await loadMovies();
    ui.startBtn.addEventListener('click', startGame);
    ui.checkBtn.addEventListener('click', submitGuess);
    ui.nextRoundBtn.addEventListener('click', nextRound);
    ui.restartBtn.addEventListener('click', resetGame);
    ui.usernameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') startGame();
    });
    ui.ratingInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') submitGuess();
    });
}

async function loadMovies() {
    const moviesRef = db.ref('movies');
    try {
        const snapshot = await moviesRef.once('value');

        if (snapshot.exists()) {
            const data = snapshot.val();
            state.movies = Object.values(data);
            console.log(`Loaded ${state.movies.length} movies from Firebase.`);
        } else {
            console.error("No movies found in Firebase database!");
            alert("Ошибка: База данных фильмов пуста. Пожалуйста, добавьте фильмы в Firebase.");
            state.movies = [];
        }
    } catch (error) {
        console.error("Error loading movies from Firebase:", error);
        alert("Ошибка загрузки данных из Firebase. Проверьте подключение к интернету.");
        state.movies = [];
    }
}

function startGame() {
    const name = ui.usernameInput.value.trim();
    if (!name) {
        alert("Пожалуйста, введите имя!");
        return;
    }

    state.playerName = name;
    state.score = 0;
    state.isGameOver = false;

    ui.playerNameDisplay.textContent = state.playerName;
    ui.scoreDisplay.textContent = `Очки: ${state.score}`;
    ui.userInfo.classList.remove('hidden');

    switchScreen('game');
    loadRandomMovie();
}

function loadRandomMovie() {
    if (state.movies.length === 0) {
        alert("Ошибка: фильмы не загружены.");
        return;
    }

    const randomIndex = Math.floor(Math.random() * state.movies.length);
    state.currentMovie = state.movies[randomIndex];
    ui.movieTitle.textContent = state.currentMovie.title;
    ui.movieDesc.textContent = state.currentMovie.description;
    ui.ratingInput.value = "";
    ui.ratingInput.focus();
}

function submitGuess() {
    const guess = parseFloat(ui.ratingInput.value);

    if (isNaN(guess) || guess < 0 || guess > 10) {
        alert("Пожалуйста, введите число от 0 до 10");
        return;
    }

    const actualRating = state.currentMovie.rating;
    const diff = Math.abs(guess - actualRating);

    let points = 0;
    let message = "";

    if (diff > 2.0) {
        gameOver(guess, actualRating, diff);
        return;
    }

    if (diff === 0) {
        points = 1000;
        message = "Идеально!";
    } else if (diff <= 0.1) {
        points = 500;
        message = "Почти в точку!";
    } else if (diff <= 0.5) {
        points = 250;
        message = "Отлично!";
    } else if (diff <= 1.0) {
        points = 100;
        message = "Неплохо";
    } else {
        points = 50;
        message = "На грани...";
    }

    state.score += points;
    ui.scoreDisplay.textContent = `Очки: ${state.score}`;

    showResult(guess, actualRating, diff, points, message);
}

function showResult(guess, actual, diff, points, message) {
    ui.userAnswer.textContent = guess.toFixed(1);
    ui.realRating.textContent = actual.toFixed(1);
    ui.diffValue.textContent = diff.toFixed(1);
    ui.diffText.textContent = message;
    ui.pointsAdded.textContent = points;

    switchScreen('result');
}

function nextRound() {
    switchScreen('game');
    loadRandomMovie();
}

function gameOver(guess, actual, diff) {
    state.isGameOver = true;
    ui.finalScore.textContent = state.score;

    saveScore(state.playerName, state.score);
    loadLeaderboard();

    switchScreen('gameover');
}

function resetGame() {
    state.score = 0;
    ui.scoreDisplay.textContent = `Очки: 0`;
    switchScreen('game');
    loadRandomMovie();
}

function saveScore(name, score) {
    const scoresRef = db.ref('scores');
    scoresRef.push({
        name: name,
        score: score,
        timestamp: Date.now()
    });
}

function loadLeaderboard() {
    const scoresRef = db.ref('scores');
    scoresRef.orderByChild('score').limitToLast(10).on('value', (snapshot) => {
        const scores = [];
        snapshot.forEach((childSnapshot) => {
            scores.push(childSnapshot.val());
        });

        scores.reverse();

        renderLeaderboard(scores);
    });
}

function renderLeaderboard(scores) {
    ui.leaderboardList.innerHTML = "";
    scores.forEach((entry, index) => {
        const li = document.createElement('li');
        li.className = 'leaderboard-item';
        if (entry.name === state.playerName && entry.score === state.score) {
            li.classList.add('current-user');
        }

        li.innerHTML = `
            <span>${index + 1}. ${entry.name}</span>
            <span>${entry.score}</span>
        `;
        ui.leaderboardList.appendChild(li);
    });
}

function switchScreen(screenName) {
    Object.values(screens).forEach(screen => {
        screen.classList.add('hidden');
        screen.classList.remove('active');
    });

    if (screens[screenName]) {
        screens[screenName].classList.remove('hidden');
        setTimeout(() => {
            screens[screenName].classList.add('active');
        }, 10);
    }
}

init()
