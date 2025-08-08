// Game constants
const PLAYER_SPEED = 3;
const GUARD_SPEED = 1.5;
const MAP_WIDTH = 1600;
const MAP_HEIGHT = 1200;
const VIEW_WIDTH = 800;
const VIEW_HEIGHT = 600;
const SPAWNER_COUNT = 4;
const INITIAL_GUARDS = 50;
const GUARDS_PER_SPAWNER = 5;
const KEYHOLE_GUARDS = 10;

// Game variables
let player = {
    x: MAP_WIDTH / 2,
    y: MAP_HEIGHT / 2,
    width: 20,
    height: 20,
    speed: PLAYER_SPEED,
    health: 100,
    keys: 0,
    guardsDefeated: 0
};

let guards = [];
let spawnerGuards = [];
let keys = [];
let spawners = [];
let exitDoor = {
    x: MAP_WIDTH - 100,
    y: MAP_HEIGHT / 2,
    width: 20,
    height: 50,
    active: false,
    guards: []
};

let camera = {
    x: 0,
    y: 0
};

let gameRunning = false;
let gameOver = false;
let gameWon = false;
let isPaused = false;
let lastSpawnTime = 0;
let guardSpawnInterval = 1000; // 1 second

// Canvas setup
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// UI elements
const storyContainer = document.getElementById('story-container');
const startButton = document.getElementById('start-button');
const winScreen = document.getElementById('win-screen');
const loseScreen = document.getElementById('lose-screen');
const restartButtons = document.querySelectorAll('#restart-button');
const keyCountDisplay = document.getElementById('key-count');
const guardCountDisplay = document.getElementById('guard-count');
const healthDisplay = document.getElementById('health');

// Create pause menu
const pauseScreen = document.createElement('div');
pauseScreen.id = 'pause-screen';
pauseScreen.style.cssText = `
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.9);
    color: darkred;
    display: none;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    z-index: 10;
    text-align: center;
    font-family: 'Courier New', monospace;
`;
pauseScreen.innerHTML = `
    <h2>PAUSED</h2>
    <p>Game is paused. Choose an option:</p>
    <button id="unpause-button">Unpause</button>
    <button id="restart-pause-button">Restart Game</button>
    <button id="main-menu-button">Main Menu</button>
`;
document.getElementById('game-container').appendChild(pauseScreen);

// Pause menu buttons
const unpauseButton = document.getElementById('unpause-button');
const restartPauseButton = document.getElementById('restart-pause-button');
const mainMenuButton = document.getElementById('main-menu-button');

// Keyboard state tracking
const keysPressed = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    w: false,
    a: false,
    s: false,
    d: false,
    Escape: false
};

// Event listeners for keyboard
document.addEventListener('keydown', (e) => {
    if (e.code in keysPressed) {
        keysPressed[e.code] = true;
        if (e.code === 'Escape' && gameRunning && !gameOver && !gameWon) {
            togglePause();
        }
    }
});

document.addEventListener('keyup', (e) => {
    if (e.code in keysPressed) {
        keysPressed[e.code] = false;
    }
});

// Event listeners for buttons
startButton.addEventListener('click', startGame);
restartButtons.forEach(button => {
    button.addEventListener('click', resetGame);
});
unpauseButton.addEventListener('click', togglePause);
restartPauseButton.addEventListener('click', resetGame);
mainMenuButton.addEventListener('click', returnToMainMenu);

// Initialize game elements
function initGame() {
    // Clear existing game elements
    guards = [];
    spawnerGuards = [];
    keys = [];
    spawners = [];
    exitDoor.guards = [];
    
    // Reset player
    player.x = MAP_WIDTH / 2;
    player.y = MAP_HEIGHT / 2;
    player.health = 100;
    player.keys = 0;
    player.guardsDefeated = 0;
    
    // Reset spawn timer
    lastSpawnTime = 0;
    
    // Create spawners in each corner
    spawners = [
        { x: 100, y: 100, radius: 100 },
        { x: MAP_WIDTH - 100, y: 100, radius: 100 },
        { x: 100, y: MAP_HEIGHT - 100, radius: 100 },
        { x: MAP_WIDTH - 100, y: MAP_HEIGHT - 100, radius: 100 }
    ];
    
    // Create keys at spawners
    spawners.forEach((spawner, index) => {
        keys.push({
            x: spawner.x,
            y: spawner.y,
            width: 10,
            height: 15,
            collected: false,
            id: index
        });
    });
    
    // Create initial guards
    for (let i = 0; i < INITIAL_GUARDS; i++) {
        spawnGuard();
    }
    
    // Create spawner guards
    spawners.forEach(spawner => {
        for (let i = 0; i < GUARDS_PER_SPAWNER; i++) {
            spawnSpawnerGuard(spawner);
        }
    });
    
    // Create exit door guards
    for (let i = 0; i < KEYHOLE_GUARDS; i++) {
        spawnExitGuard();
    }
    
    // Reset exit door
    exitDoor.active = false;
    
    // Update HUD
    updateHUD();
}

// Spawn a regular guard at random position
function spawnGuard() {
    guards.push({
        x: Math.random() * MAP_WIDTH,
        y: Math.random() * MAP_HEIGHT,
        width: 20,
        height: 20,
        speed: GUARD_SPEED,
        health: 100
    });
}

// Spawn a guard at a spawner
function spawnSpawnerGuard(spawner) {
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * spawner.radius;
    
    spawnerGuards.push({
        x: spawner.x + Math.cos(angle) * distance,
        y: spawner.y + Math.sin(angle) * distance,
        width: 20,
        height: 20,
        speed: GUARD_SPEED,
        health: 100,
        spawner: spawner
    });
}

// Spawn an exit door guard
function spawnExitGuard() {
    const angle = Math.random() * Math.PI * 2;
    const distance = 50 + Math.random() * 50;
    
    exitDoor.guards.push({
        x: exitDoor.x + Math.cos(angle) * distance,
        y: exitDoor.y + Math.sin(angle) * distance,
        width: 20,
        height: 20,
        speed: GUARD_SPEED * 1.2,
        health: 120,
        guardingExit: true
    });
}

// Start the game
function startGame() {
    storyContainer.style.display = 'none';
    pauseScreen.style.display = 'none';
    initGame();
    gameRunning = true;
    gameOver = false;
    gameWon = false;
    isPaused = false;
    lastSpawnTime = Date.now();
    requestAnimationFrame(gameLoop);
}

// Reset the game
function resetGame() {
    winScreen.style.display = 'none';
    loseScreen.style.display = 'none';
    pauseScreen.style.display = 'none';
    startGame();
}

// Return to main menu
function returnToMainMenu() {
    gameRunning = false;
    gameOver = false;
    gameWon = false;
    isPaused = false;
    pauseScreen.style.display = 'none';
    winScreen.style.display = 'none';
    loseScreen.style.display = 'none';
    storyContainer.style.display = 'flex';
}

// Toggle pause state
function togglePause() {
    isPaused = !isPaused;
    pauseScreen.style.display = isPaused ? 'flex' : 'none';
    if (!isPaused) {
        lastSpawnTime = Date.now();
        requestAnimationFrame(gameLoop);
    }
}

// Update HUD display
function updateHUD() {
    keyCountDisplay.textContent = player.keys;
    guardCountDisplay.textContent = guards.length + spawnerGuards.length + exitDoor.guards.length;
    healthDisplay.textContent = player.health;
}

// Main game loop
function gameLoop(timestamp) {
    if (!gameRunning || isPaused) return;
    
    // Calculate delta time
    const deltaTime = timestamp - lastSpawnTime;
    
    update(deltaTime);
    render();
    
    if (!gameOver && !gameWon) {
        requestAnimationFrame(gameLoop);
    }
}

// Update game state
function update(deltaTime) {
    // Handle player movement
    let moveX = 0;
    let moveY = 0;
    
    if (keysPressed.ArrowUp || keysPressed.w) moveY -= player.speed;
    if (keysPressed.ArrowDown || keysPressed.s) moveY += player.speed;
    if (keysPressed.ArrowLeft || keysPressed.a) moveX -= player.speed;
    if (keysPressed.ArrowRight || keysPressed.d) moveX += player.speed;
    
    // Normalize diagonal movement
    if (moveX !== 0 && moveY !== 0) {
        moveX *= 0.7071; // 1/sqrt(2)
        moveY *= 0.7071;
    }
    
    // Update player position with boundary checking
    player.x = Math.max(player.width / 2, Math.min(MAP_WIDTH - player.width / 2, player.x + moveX));
    player.y = Math.max(player.height / 2, Math.min(MAP_HEIGHT - player.height / 2, player.y + moveY));
    
    // Update camera to follow player
    camera.x = player.x - VIEW_WIDTH / 2;
    camera.y = player.y - VIEW_HEIGHT / 2;
    
    // Keep camera within map bounds
    camera.x = Math.max(0, Math.min(MAP_WIDTH - VIEW_WIDTH, camera.x));
    camera.y = Math.max(0, Math.min(MAP_HEIGHT - VIEW_HEIGHT, camera.y));
    
    // Spawn new guards every second
    if (Date.now() - lastSpawnTime > guardSpawnInterval) {
        spawnGuard();
        lastSpawnTime = Date.now();
        updateHUD();
    }
    
    // Update regular guards
    guards.forEach((guard, index) => {
        // Move guard toward player
        const dx = player.x - guard.x;
        const dy = player.y - guard.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 0) {
            guard.x += (dx / distance) * guard.speed;
            guard.y += (dy / distance) * guard.speed;
        }
        
        // Check collision with player
        if (checkCollision(player, guard)) {
            player.health -= 1;
            updateHUD();
            
            if (player.health <= 0) {
                gameOver = true;
                loseScreen.style.display = 'flex';
            }
        }
    });
    
    // Update spawner guards
    spawnerGuards.forEach((guard, index) => {
        // Move guard toward player but stay near spawner
        const dx = player.x - guard.x;
        const dy = player.y - guard.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        const spawnerDx = guard.spawner.x - guard.x;
        const spawnerDy = guard.spawner.y - guard.y;
        const spawnerDistance = Math.sqrt(spawnerDx * spawnerDx + spawnerDy * spawnerDy);
        
        if (distance > 0) {
            // Move toward player but also try to stay near spawn point
            const playerWeight = spawnerDistance < guard.spawner.radius ? 1 : 0.3;
            const spawnerWeight = 1 - playerWeight;
            
            guard.x += (dx / distance) * guard.speed * playerWeight;
            guard.y += (dy / distance) * guard.speed * playerWeight;
            
            guard.x += (spawnerDx / spawnerDistance) * guard.speed * spawnerWeight * 0.5;
            guard.y += (spawnerDy / spawnerDistance) * guard.speed * spawnerWeight * 0.5;
        }
        
        // Check collision with player
        if (checkCollision(player, guard)) {
            player.health -= 1;
            updateHUD();
            
            if (player.health <= 0) {
                gameOver = true;
                loseScreen.style.display = 'flex';
            }
        }
    });
    
    // Update exit door guards
    exitDoor.guards.forEach((guard, index) => {
        // Move guard toward player but stay near exit
        const dx = player.x - guard.x;
        const dy = player.y - guard.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        const exitDx = exitDoor.x - guard.x;
        const exitDy = exitDoor.y - guard.y;
        const exitDistance = Math.sqrt(exitDx * exitDx + exitDy * exitDy);
        
        if (distance > 0) {
            // Move toward player but also try to stay near exit
            const playerWeight = exitDistance < 100 ? 1 : 0.3;
            const exitWeight = 1 - playerWeight;
            
            guard.x += (dx / distance) * guard.speed * playerWeight;
            guard.y += (dy / distance) * guard.speed * playerWeight;
            
            guard.x += (exitDx / exitDistance) * guard.speed * exitWeight * 0.5;
            guard.y += (exitDy / exitDistance) * guard.speed * exitWeight * 0.5;
        }
        
        // Check collision with player
        if (checkCollision(player, guard)) {
            player.health -= 1.2;
            updateHUD();
            
            if (player.health <= 0) {
                gameOver = true;
                loseScreen.style.display = 'flex';
            }
        }
    });
    
    // Check key collection
    keys.forEach(key => {
        if (!key.collected && checkCollision(player, key)) {
            key.collected = true;
            player.keys++;
            updateHUD();
            
            // Check if all keys are collected
            if (player.keys === 4) {
                exitDoor.active = true;
            }
        }
    });
    
    // Check exit door
    if (exitDoor.active && checkCollision(player, exitDoor)) {
        gameWon = true;
        winScreen.style.display = 'flex';
    }
}

// Check collision between two objects
function checkCollision(obj1, obj2) {
    return obj1.x < obj2.x + obj2.width &&
           obj1.x + obj1.width > obj2.x &&
           obj1.y < obj2.y + obj2.height &&
           obj1.y + obj1.height > obj2.y;
}

// Render game
function render() {
    // Clear canvas
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid (background)
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1;
    
    const gridSize = 50;
    const startX = Math.floor(camera.x / gridSize) * gridSize - camera.x;
    const startY = Math.floor(camera.y / gridSize) * gridSize - camera.y;
    
    for (let x = startX; x < VIEW_WIDTH; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, VIEW_HEIGHT);
        ctx.stroke();
    }
    
    for (let y = startY; y < VIEW_HEIGHT; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(VIEW_WIDTH, y);
        ctx.stroke();
    }
    
    // Draw spawners
    ctx.fillStyle = 'rgba(139, 0, 0, 0.2)';
    spawners.forEach(spawner => {
        ctx.beginPath();
        ctx.arc(
            spawner.x - camera.x,
            spawner.y - camera.y,
            spawner.radius,
            0,
            Math.PI * 2
        );
        ctx.fill();
    });
    
    // Draw keys
    keys.forEach(key => {
        if (!key.collected) {
            ctx.fillStyle = 'gold';
            ctx.fillRect(
                key.x - camera.x - key.width/2,
                key.y - camera.y - key.height/2,
                key.width,
                key.height
            );
        }
    });
    
    // Draw exit door
    if (exitDoor.active) {
        ctx.fillStyle = 'rgba(139, 0, 0, 0.7)';
        ctx.fillRect(
            exitDoor.x - camera.x,
            exitDoor.y - camera.y,
            exitDoor.width,
            exitDoor.height
        );
        
        ctx.fillStyle = 'gold';
        ctx.font = '12px Courier New';
        ctx.fillText(
            'ESCAPE',
            exitDoor.x - camera.x - 15,
            exitDoor.y - camera.y + exitDoor.height / 2
        );
    }
    
    // Draw regular guards
    ctx.fillStyle = 'darkred';
    guards.forEach(guard => {
        ctx.fillRect(
            guard.x - camera.x - guard.width/2,
            guard.y - camera.y - guard.height/2,
            guard.width,
            guard.height
        );
    });
    
    // Draw spawner guards (slightly darker)
    ctx.fillStyle = '#8B0000';
    spawnerGuards.forEach(guard => {
        ctx.fillRect(
            guard.x - camera.x - guard.width/2,
            guard.y - camera.y - guard.height/2,
            guard.width,
            guard.height
        );
    });
    
    // Draw exit guards (darkest)
    ctx.fillStyle = '#600000';
    exitDoor.guards.forEach(guard => {
        ctx.fillRect(
            guard.x - camera.x - guard.width/2,
            guard.y - camera.y - guard.height/2,
            guard.width,
            guard.height
        );
    });
    
    // Draw player
    ctx.fillStyle = '#ccc';
    ctx.fillRect(
        player.x - camera.x - player.width / 2,
        player.y - camera.y - player.height / 2,
        player.width,
        player.height
    );
    
    // Draw health bar
    ctx.fillStyle = 'darkred';
    ctx.fillRect(
        player.x - camera.x - 20,
        player.y - camera.y - 30,
        40,
        5
    );
    
    ctx.fillStyle = player.health > 30 ? 'red' : '#ff0000';
    ctx.fillRect(
        player.x - camera.x - 20,
        player.y - camera.y - 30,
        40 * (player.health / 100),
        5
    );
    
    // Draw instructions
    ctx.fillStyle = 'white';
    ctx.font = '14px Courier New';
    ctx.fillText('WASD or Arrows to move, Esc to pause', 10, 20);
}