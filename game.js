// Game variables
let canvas, ctx;
let gameState = 'menu'; // menu, playing, paused, gameOver
let gameWidth, gameHeight;

// Game objects
let player = {
    x: 0,
    y: 0,
    width: 60,
    height: 60,
    speed: 5,
    health: 100,
    hunger: 100,
    coins: 0,
    isUnderwater: false,
    currentTool: 'net'
};

let ship = {
    x: 0,
    y: 100,
    width: 200,
    height: 120,
    speed: 3
};

let gameObjects = {
    fish: [],
    dangerousFish: [],
    octopus: [],
    enemyShips: [],
    bubbles: [],
    waves: []
};

let gameSettings = {
    level: 1,
    weather: 'clear', // clear, cloudy, storm
    waveHeight: 20,
    spawnRate: 0.02,
    difficulty: 1
};

// Animation variables
let animationFrame = 0;
let lastTime = 0;

// Initialize game
function initGame() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // Event listeners
    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('touchstart', handleTouch);
    canvas.addEventListener('touchmove', handleTouchMove);
    
    // Tool selection
    document.getElementById('netTool').addEventListener('click', () => selectTool('net'));
    document.getElementById('rodTool').addEventListener('click', () => selectTool('rod'));
    document.getElementById('arrowTool').addEventListener('click', () => selectTool('arrow'));
    document.getElementById('cannonTool').addEventListener('click', () => selectTool('cannon'));
    
    // Initialize game objects
    initializeGameObjects();
    
    // Start game loop
    gameLoop();
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gameWidth = canvas.width;
    gameHeight = canvas.height;
    
    // Update ship position
    ship.x = gameWidth / 2 - ship.width / 2;
    
    // Update player position
    player.x = ship.x + ship.width / 2 - player.width / 2;
    player.y = ship.y + ship.height - 20;
}

function initializeGameObjects() {
    // Initialize waves
    for (let i = 0; i < gameWidth / 20; i++) {
        gameObjects.waves.push({
            x: i * 20,
            y: ship.y + ship.height + 10,
            amplitude: Math.random() * 10 + 5,
            frequency: Math.random() * 0.02 + 0.01,
            phase: Math.random() * Math.PI * 2
        });
    }
    
    // Spawn initial fish
    spawnFish();
}

function selectTool(tool) {
    player.currentTool = tool;
    
    // Update UI
    document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(tool + 'Tool').classList.add('active');
}

function startGame() {
    document.getElementById('startScreen').style.display = 'none';
    gameState = 'playing';
    
    // Reset game state
    player.health = 100;
    player.hunger = 100;
    player.coins = 0;
    gameSettings.level = 1;
    gameSettings.weather = 'clear';
    
    updateUI();
}

function gameLoop(currentTime) {
    const deltaTime = currentTime - lastTime;
    lastTime = currentTime;
    
    if (gameState === 'playing') {
        update(deltaTime);
    }
    
    render();
    animationFrame++;
    requestAnimationFrame(gameLoop);
}

function update(deltaTime) {
    // Update hunger (decreases over time)
    player.hunger -= 0.01;
    if (player.hunger <= 0) {
        player.health -= 0.1;
        player.hunger = 0;
    }
    
    // Update waves
    gameObjects.waves.forEach(wave => {
        wave.phase += wave.frequency;
    });
    
    // Update bubbles
    gameObjects.bubbles.forEach((bubble, index) => {
        bubble.y -= bubble.speed;
        bubble.x += Math.sin(bubble.y * 0.01) * 0.5;
        
        if (bubble.y < 0) {
            gameObjects.bubbles.splice(index, 1);
        }
    });
    
    // Update fish
    updateFish();
    
    // Spawn new objects
    if (Math.random() < gameSettings.spawnRate) {
        spawnFish();
    }
    
    // Update weather
    updateWeather();
    
    // Update UI
    updateUI();
    
    // Check game over conditions
    if (player.health <= 0) {
        gameState = 'gameOver';
    }
}

function updateFish() {
    // Update regular fish
    gameObjects.fish.forEach((fish, index) => {
        fish.x += fish.speedX;
        fish.y += fish.speedY;
        
        // Remove fish that go off screen
        if (fish.x < -50 || fish.x > gameWidth + 50 || fish.y < 0 || fish.y > gameHeight + 50) {
            gameObjects.fish.splice(index, 1);
        }
    });
    
    // Update dangerous fish
    gameObjects.dangerousFish.forEach((fish, index) => {
        fish.x += fish.speedX;
        fish.y += fish.speedY;
        
        // Simple AI - move towards player if close
        const distToPlayer = Math.sqrt((fish.x - player.x) ** 2 + (fish.y - player.y) ** 2);
        if (distToPlayer < 150 && player.isUnderwater) {
            const angle = Math.atan2(player.y - fish.y, player.x - fish.x);
            fish.speedX += Math.cos(angle) * 0.1;
            fish.speedY += Math.sin(angle) * 0.1;
        }
        
        // Check collision with player
        if (distToPlayer < 40 && player.isUnderwater) {
            player.health -= 10;
            gameObjects.dangerousFish.splice(index, 1);
        }
        
        // Remove fish that go off screen
        if (fish.x < -50 || fish.x > gameWidth + 50 || fish.y < 0 || fish.y > gameHeight + 50) {
            gameObjects.dangerousFish.splice(index, 1);
        }
    });
    
    // Update octopus
    gameObjects.octopus.forEach((octopus, index) => {
        octopus.x += octopus.speedX;
        octopus.y += octopus.speedY;
        octopus.tentaclePhase += 0.1;
        
        // Remove octopus that go off screen
        if (octopus.x < -100 || octopus.x > gameWidth + 100) {
            gameObjects.octopus.splice(index, 1);
        }
    });
}

function spawnFish() {
    // Spawn regular fish
    if (Math.random() < 0.7) {
        gameObjects.fish.push({
            x: Math.random() < 0.5 ? -30 : gameWidth + 30,
            y: Math.random() * (gameHeight - 200) + 200,
            width: 30,
            height: 20,
            speedX: (Math.random() - 0.5) * 2,
            speedY: (Math.random() - 0.5) * 1,
            color: `hsl(${Math.random() * 360}, 70%, 60%)`,
            type: 'small'
        });
    }
    
    // Spawn dangerous fish
    if (Math.random() < 0.2) {
        gameObjects.dangerousFish.push({
            x: Math.random() < 0.5 ? -50 : gameWidth + 50,
            y: Math.random() * (gameHeight - 200) + 200,
            width: 50,
            height: 35,
            speedX: (Math.random() - 0.5) * 3,
            speedY: (Math.random() - 0.5) * 2,
            color: '#ff4444',
            health: 30
        });
    }
    
    // Spawn octopus (rare)
    if (Math.random() < 0.05) {
        gameObjects.octopus.push({
            x: Math.random() < 0.5 ? -80 : gameWidth + 80,
            y: Math.random() * (gameHeight - 300) + 300,
            width: 80,
            height: 80,
            speedX: (Math.random() - 0.5) * 1.5,
            speedY: (Math.random() - 0.5) * 1,
            color: '#8a2be2',
            health: 100,
            tentaclePhase: 0
        });
    }
}

function updateWeather() {
    // Simple weather system
    if (animationFrame % 1800 === 0) { // Change weather every 30 seconds at 60fps
        const weatherTypes = ['clear', 'cloudy', 'storm'];
        gameSettings.weather = weatherTypes[Math.floor(Math.random() * weatherTypes.length)];
        
        switch (gameSettings.weather) {
            case 'storm':
                gameSettings.waveHeight = 40;
                gameSettings.spawnRate = 0.03;
                break;
            case 'cloudy':
                gameSettings.waveHeight = 25;
                gameSettings.spawnRate = 0.025;
                break;
            default:
                gameSettings.waveHeight = 20;
                gameSettings.spawnRate = 0.02;
        }
    }
}

function render() {
    // Clear canvas
    ctx.clearRect(0, 0, gameWidth, gameHeight);
    
    // Draw background gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, gameHeight);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(0.3, '#4682B4');
    gradient.addColorStop(1, '#191970');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, gameWidth, gameHeight);
    
    // Draw weather effects
    drawWeather();
    
    // Draw waves
    drawWaves();
    
    // Draw ship
    drawShip();
    
    // Draw underwater elements
    if (player.isUnderwater) {
        drawUnderwaterEffects();
    }
    
    // Draw fish
    drawFish();
    
    // Draw player
    drawPlayer();
    
    // Draw bubbles
    drawBubbles();
    
    // Draw UI elements on canvas if needed
    if (gameState === 'gameOver') {
        drawGameOver();
    }
}

function drawWeather() {
    if (gameSettings.weather === 'storm') {
        // Draw rain
        ctx.strokeStyle = 'rgba(200, 200, 255, 0.6)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 50; i++) {
            const x = (animationFrame * 5 + i * 20) % (gameWidth + 100);
            const y = (animationFrame * 8 + i * 15) % gameHeight;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - 5, y + 15);
            ctx.stroke();
        }
    } else if (gameSettings.weather === 'cloudy') {
        // Draw clouds
        ctx.fillStyle = 'rgba(200, 200, 200, 0.3)';
        for (let i = 0; i < 3; i++) {
            const x = (animationFrame * 0.5 + i * 200) % (gameWidth + 100);
            const y = 50 + i * 30;
            drawCloud(x, y, 80 + i * 20);
        }
    }
}

function drawCloud(x, y, size) {
    ctx.beginPath();
    ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
    ctx.arc(x + size * 0.3, y, size * 0.4, 0, Math.PI * 2);
    ctx.arc(x - size * 0.3, y, size * 0.4, 0, Math.PI * 2);
    ctx.arc(x + size * 0.1, y - size * 0.3, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
}

function drawWaves() {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    for (let i = 0; i < gameObjects.waves.length; i++) {
        const wave = gameObjects.waves[i];
        const y = wave.y + Math.sin(wave.phase) * wave.amplitude * gameSettings.waveHeight / 20;
        
        if (i === 0) {
            ctx.moveTo(wave.x, y);
        } else {
            ctx.lineTo(wave.x, y);
        }
    }
    
    ctx.stroke();
    
    // Draw wave foam
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    for (let i = 0; i < gameObjects.waves.length; i++) {
        const wave = gameObjects.waves[i];
        const y = wave.y + Math.sin(wave.phase) * wave.amplitude * gameSettings.waveHeight / 20;
        
        if (Math.sin(wave.phase) > 0.5) {
            ctx.beginPath();
            ctx.arc(wave.x, y, 5, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function drawShip() {
    // Ship body
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(ship.x, ship.y, ship.width, ship.height * 0.6);
    
    // Ship deck
    ctx.fillStyle = '#DEB887';
    ctx.fillRect(ship.x + 10, ship.y, ship.width - 20, 20);
    
    // Mast
    ctx.fillStyle = '#654321';
    ctx.fillRect(ship.x + ship.width / 2 - 5, ship.y - 80, 10, 80);
    
    // Sail
    ctx.fillStyle = '#F5F5DC';
    ctx.fillRect(ship.x + ship.width / 2 - 40, ship.y - 70, 80, 50);
    
    // Flag
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(ship.x + ship.width / 2 + 5, ship.y - 80, 30, 20);
    
    // Cannon
    ctx.fillStyle = '#2F4F4F';
    ctx.fillRect(ship.x + ship.width - 30, ship.y + 20, 40, 15);
}

function drawPlayer() {
    if (player.isUnderwater) {
        // Draw diver
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(player.x, player.y, player.width, player.height);
        
        // Diving mask
        ctx.fillStyle = '#000000';
        ctx.fillRect(player.x + 10, player.y + 10, player.width - 20, 20);
        
        // Air bubbles
        if (animationFrame % 30 === 0) {
            gameObjects.bubbles.push({
                x: player.x + player.width / 2,
                y: player.y,
                size: Math.random() * 5 + 3,
                speed: Math.random() * 2 + 1
            });
        }
    } else {
        // Draw player on ship
        ctx.fillStyle = '#FF6B6B';
        ctx.fillRect(player.x, player.y, player.width, player.height);
        
        // Simple character details
        ctx.fillStyle = '#FFE4B5';
        ctx.fillRect(player.x + 15, player.y + 10, 30, 25); // Head
    }
}

function drawFish() {
    // Draw regular fish
    gameObjects.fish.forEach(fish => {
        ctx.fillStyle = fish.color;
        ctx.beginPath();
        ctx.ellipse(fish.x, fish.y, fish.width / 2, fish.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Fish tail
        ctx.beginPath();
        ctx.moveTo(fish.x - fish.width / 2, fish.y);
        ctx.lineTo(fish.x - fish.width, fish.y - fish.height / 3);
        ctx.lineTo(fish.x - fish.width, fish.y + fish.height / 3);
        ctx.closePath();
        ctx.fill();
        
        // Fish eye
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(fish.x + fish.width / 4, fish.y - fish.height / 4, 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(fish.x + fish.width / 4, fish.y - fish.height / 4, 1, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // Draw dangerous fish
    gameObjects.dangerousFish.forEach(fish => {
        ctx.fillStyle = fish.color;
        ctx.beginPath();
        ctx.ellipse(fish.x, fish.y, fish.width / 2, fish.height / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Spiky fins
        ctx.strokeStyle = '#FF0000';
        ctx.lineWidth = 3;
        for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2;
            const x1 = fish.x + Math.cos(angle) * fish.width / 2;
            const y1 = fish.y + Math.sin(angle) * fish.height / 2;
            const x2 = fish.x + Math.cos(angle) * (fish.width / 2 + 10);
            const y2 = fish.y + Math.sin(angle) * (fish.height / 2 + 10);
            
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }
        
        // Angry eyes
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.arc(fish.x + fish.width / 4, fish.y - fish.height / 4, 5, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // Draw octopus
    gameObjects.octopus.forEach(octopus => {
        // Body
        ctx.fillStyle = octopus.color;
        ctx.beginPath();
        ctx.arc(octopus.x, octopus.y, octopus.width / 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Tentacles
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const tentacleLength = 60;
            
            ctx.strokeStyle = octopus.color;
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(octopus.x, octopus.y);
            
            for (let j = 1; j <= 3; j++) {
                const segmentAngle = angle + Math.sin(octopus.tentaclePhase + i + j) * 0.5;
                const x = octopus.x + Math.cos(segmentAngle) * (tentacleLength / 3) * j;
                const y = octopus.y + Math.sin(segmentAngle) * (tentacleLength / 3) * j;
                ctx.lineTo(x, y);
            }
            
            ctx.stroke();
        }
        
        // Eyes
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(octopus.x - 15, octopus.y - 10, 8, 0, Math.PI * 2);
        ctx.arc(octopus.x + 15, octopus.y - 10, 8, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(octopus.x - 15, octopus.y - 10, 4, 0, Math.PI * 2);
        ctx.arc(octopus.x + 15, octopus.y - 10, 4, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawBubbles() {
    gameObjects.bubbles.forEach(bubble => {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.arc(bubble.x, bubble.y, bubble.size, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 1;
        ctx.stroke();
    });
}

function drawUnderwaterEffects() {
    // Underwater tint
    ctx.fillStyle = 'rgba(0, 100, 150, 0.2)';
    ctx.fillRect(0, 0, gameWidth, gameHeight);
    
    // Light rays
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 20;
    for (let i = 0; i < 5; i++) {
        const x = (animationFrame * 0.5 + i * 100) % gameWidth;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 50, gameHeight);
        ctx.stroke();
    }
}

function drawGameOver() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, gameWidth, gameHeight);
    
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('انتهت اللعبة!', gameWidth / 2, gameHeight / 2 - 50);
    
    ctx.font = '24px Arial';
    ctx.fillText(`النقاط النهائية: ${player.coins}`, gameWidth / 2, gameHeight / 2);
    ctx.fillText('اضغط F5 لإعادة البدء', gameWidth / 2, gameHeight / 2 + 50);
}

function handleClick(event) {
    if (gameState !== 'playing') return;
    
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    useTool(x, y);
}

function handleMouseMove(event) {
    if (gameState !== 'playing') return;
    
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Move player towards mouse if underwater
    if (player.isUnderwater) {
        const dx = x - player.x;
        const dy = y - player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 5) {
            player.x += (dx / distance) * player.speed;
            player.y += (dy / distance) * player.speed;
        }
    }
}

function handleTouch(event) {
    event.preventDefault();
    const touch = event.touches[0];
    const rect = canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    
    useTool(x, y);
}

function handleTouchMove(event) {
    event.preventDefault();
    const touch = event.touches[0];
    const rect = canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    
    // Move player towards touch if underwater
    if (player.isUnderwater && gameState === 'playing') {
        const dx = x - player.x;
        const dy = y - player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 5) {
            player.x += (dx / distance) * player.speed;
            player.y += (dy / distance) * player.speed;
        }
    }
}

function useTool(x, y) {
    switch (player.currentTool) {
        case 'net':
            useNet(x, y);
            break;
        case 'rod':
            useRod(x, y);
            break;
        case 'arrow':
            useArrow(x, y);
            break;
        case 'cannon':
            useCannon(x, y);
            break;
    }
}

function useNet(x, y) {
    // Check for small fish in range
    gameObjects.fish.forEach((fish, index) => {
        const distance = Math.sqrt((fish.x - x) ** 2 + (fish.y - y) ** 2);
        if (distance < 50) {
            // Catch fish
            player.coins += 5;
            player.hunger = Math.min(100, player.hunger + 10);
            gameObjects.fish.splice(index, 1);
        }
    });
}

function useRod(x, y) {
    // Similar to net but with different range and effectiveness
    gameObjects.fish.forEach((fish, index) => {
        const distance = Math.sqrt((fish.x - x) ** 2 + (fish.y - y) ** 2);
        if (distance < 30) {
            player.coins += 8;
            player.hunger = Math.min(100, player.hunger + 15);
            gameObjects.fish.splice(index, 1);
        }
    });
}

function useArrow(x, y) {
    // Check for dangerous fish and octopus
    gameObjects.dangerousFish.forEach((fish, index) => {
        const distance = Math.sqrt((fish.x - x) ** 2 + (fish.y - y) ** 2);
        if (distance < 40) {
            player.coins += 20;
            gameObjects.dangerousFish.splice(index, 1);
        }
    });
    
    gameObjects.octopus.forEach((octopus, index) => {
        const distance = Math.sqrt((octopus.x - x) ** 2 + (octopus.y - y) ** 2);
        if (distance < 60) {
            octopus.health -= 25;
            if (octopus.health <= 0) {
                player.coins += 100;
                gameObjects.octopus.splice(index, 1);
            }
        }
    });
}

function useCannon(x, y) {
    // Switch to first person cannon view (simplified)
    // For now, just damage enemies in a larger area
    gameObjects.dangerousFish.forEach((fish, index) => {
        const distance = Math.sqrt((fish.x - x) ** 2 + (fish.y - y) ** 2);
        if (distance < 80) {
            player.coins += 15;
            gameObjects.dangerousFish.splice(index, 1);
        }
    });
    
    gameObjects.octopus.forEach((octopus, index) => {
        const distance = Math.sqrt((octopus.x - x) ** 2 + (octopus.y - y) ** 2);
        if (distance < 100) {
            octopus.health -= 50;
            if (octopus.health <= 0) {
                player.coins += 150;
                gameObjects.octopus.splice(index, 1);
            }
        }
    });
}

function updateUI() {
    document.getElementById('healthText').textContent = Math.max(0, Math.floor(player.health));
    document.getElementById('hungerText').textContent = Math.max(0, Math.floor(player.hunger));
    document.getElementById('coinsText').textContent = player.coins;
    document.getElementById('levelText').textContent = gameSettings.level;
    document.getElementById('weatherText').textContent = 
        gameSettings.weather === 'clear' ? 'صافي' :
        gameSettings.weather === 'cloudy' ? 'غائم' : 'عاصف';
    
    document.getElementById('healthFill').style.width = Math.max(0, player.health) + '%';
    document.getElementById('hungerFill').style.width = Math.max(0, player.hunger) + '%';
}

// Toggle underwater mode with spacebar
document.addEventListener('keydown', (event) => {
    if (event.code === 'Space' && gameState === 'playing') {
        event.preventDefault();
        player.isUnderwater = !player.isUnderwater;
        
        if (player.isUnderwater) {
            player.y = ship.y + ship.height + 50;
        } else {
            player.x = ship.x + ship.width / 2 - player.width / 2;
            player.y = ship.y + ship.height - 20;
        }
    }
});

// Initialize game when page loads
window.addEventListener('load', initGame);

