import * as THREE from 'https://unpkg.com/three@0.162.0/build/three.module.js';

// ========== GAME VARIABLES ==========
let scene, camera, renderer, clock;
let player, coinParticles = [];
let gameActive = false;
let level = 1;
let treasureCollected = 0;
let health = 100;
let coins = 0;
let timeLeft = 60;
let gameTimer;
let treasures = [];
let enemies = [];
let traps = [];
let powerups = [];
let obstacles = [];
let score = 0;

// Camera variables
let currentCameraMode = 'follow';
let targetCameraMode = 'follow';
let cameraTransition = 0;

// Player physics
let velocity = new THREE.Vector3();
let isJumping = false;
let jumpForce = 0;
const GRAVITY = -0.02;
const MOVE_SPEED = 0.2;
const JUMP_POWER = 0.15;

// Keyboard input
const keysPressed = {};
const AUDIO = {
    collect: new Audio('https://assets.mixkit.co/sfx/preview/mixkit-unlock-game-notification-253.mp3'),
    damage: new Audio('https://assets.mixkit.co/sfx/preview/mixkit-retro-game-emergency-alarm-1000.mp3'),
    levelUp: new Audio('https://assets.mixkit.co/sfx/preview/mixkit-winning-chimes-2015.mp3')
};

// Colors with glow effects
const COLORS = {
    player: 0x4CAF50,
    treasure: 0xFFD700,
    enemy: 0xFF4444,
    trap: 0xFF9800,
    powerup: 0x9C27B0,
    coin: 0xFFD700,
    obstacle: 0x795548,
    glow: 0xFFFF00
};

// Level configurations
const LEVEL_CONFIG = {
    1: { treasures: 5, enemies: 0, traps: 2, powerups: 1, coins: 3, time: 60 },
    2: { treasures: 7, enemies: 2, traps: 3, powerups: 1, coins: 5, time: 70 },
    3: { treasures: 10, enemies: 3, traps: 4, powerups: 2, coins: 7, time: 80 },
    4: { treasures: 12, enemies: 4, traps: 5, powerups: 2, coins: 9, time: 90 },
    5: { treasures: 15, enemies: 5, traps: 6, powerups: 3, coins: 12, time: 100 }
};

// ========== INITIALIZATION ==========
function init() {
    console.log('🚀 Initializing Treasure Hunter Game...');
    
    clock = new THREE.Clock();
    
    // Create scene with better background
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x1a237e, 10, 100);
    
    // Create camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 8, 12);
    
    // Create renderer with better settings
    renderer = new THREE.WebGLRenderer({ 
        antialias: true,
        alpha: true
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(window.devicePixelRatio);
    document.getElementById('gameContainer').appendChild(renderer.domElement);
    
    // ========== LIGHTING ==========
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    
    // Directional light (sun)
    const sunLight = new THREE.DirectionalLight(0xffffff, 0.8);
    sunLight.position.set(20, 30, 10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.left = -50;
    sunLight.shadow.camera.right = 50;
    sunLight.shadow.camera.top = 50;
    sunLight.shadow.camera.bottom = -50;
    scene.add(sunLight);
    
    // Point lights for glow effects
    const pointLight1 = new THREE.PointLight(COLORS.glow, 0.8, 30);
    pointLight1.position.set(10, 5, 10);
    scene.add(pointLight1);
    
    const pointLight2 = new THREE.PointLight(COLORS.glow, 0.8, 30);
    pointLight2.position.set(-10, 5, -10);
    scene.add(pointLight2);
    
    // ========== ENVIRONMENT ==========
    createEnvironment();
    
    // Create player
    createPlayer();
    
    // Create level objects
    createLevel();
    
    // ========== EVENT LISTENERS ==========
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    // Initialize audio
    Object.values(AUDIO).forEach(audio => {
        audio.volume = 0.3;
        audio.preload = 'auto';
    });
    
    console.log('✅ Game initialized successfully!');
}

function createEnvironment() {
    // Create ground with texture-like appearance
    const groundGeometry = new THREE.PlaneGeometry(100, 100, 100, 100);
    
    // Create a more interesting ground material
    const groundMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x2E7D32,
        side: THREE.DoubleSide
    });
    
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    scene.add(ground);
    
    // Add decorative elements
    createTrees(15);
    createRocks(10);
    createPlants(20);
    
    // Add sky effect
    const skyGeometry = new THREE.SphereGeometry(500, 32, 32);
    const skyMaterial = new THREE.MeshBasicMaterial({
        color: 0x87CEEB,
        side: THREE.BackSide
    });
    const sky = new THREE.Mesh(skyGeometry, skyMaterial);
    scene.add(sky);
}

function createTrees(count) {
    for (let i = 0; i < count; i++) {
        const height = 3 + Math.random() * 4;
        const trunkRadius = 0.3 + Math.random() * 0.3;
        
        // Trunk
        const trunkGeometry = new THREE.CylinderGeometry(trunkRadius, trunkRadius * 1.2, height, 8);
        const trunkMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        
        // Leaves
        const leavesGeometry = new THREE.ConeGeometry(height * 0.6, height * 0.8, 8);
        const leavesMaterial = new THREE.MeshLambertMaterial({ color: 0x2E7D32 });
        const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial);
        
        const x = (Math.random() - 0.5) * 80;
        const z = (Math.random() - 0.5) * 80;
        
        trunk.position.set(x, height/2, z);
        leaves.position.set(x, height + height * 0.4, z);
        
        trunk.castShadow = true;
        leaves.castShadow = true;
        
        scene.add(trunk);
        scene.add(leaves);
        obstacles.push(trunk);
    }
}

function createRocks(count) {
    for (let i = 0; i < count; i++) {
        const size = 0.5 + Math.random() * 1.5;
        const geometry = new THREE.DodecahedronGeometry(size);
        const material = new THREE.MeshLambertMaterial({ color: 0x757575 });
        const rock = new THREE.Mesh(geometry, material);
        
        rock.position.set(
            (Math.random() - 0.5) * 80,
            size/2,
            (Math.random() - 0.5) * 80
        );
        
        rock.castShadow = true;
        scene.add(rock);
        obstacles.push(rock);
    }
}

function createPlants(count) {
    for (let i = 0; i < count; i++) {
        const height = 0.3 + Math.random() * 0.5;
        const geometry = new THREE.ConeGeometry(0.2, height, 6);
        const material = new THREE.MeshLambertMaterial({ color: 0x4CAF50 });
        const plant = new THREE.Mesh(geometry, material);
        
        plant.position.set(
            (Math.random() - 0.5) * 80,
            height/2,
            (Math.random() - 0.5) * 80
        );
        
        scene.add(plant);
    }
}

function createPlayer() {
    // Player body
    const bodyGeometry = new THREE.CapsuleGeometry(0.5, 1.2, 8, 16);
    const bodyMaterial = new THREE.MeshLambertMaterial({ 
        color: COLORS.player,
        emissive: COLORS.player,
        emissiveIntensity: 0.3
    });
    player = new THREE.Mesh(bodyGeometry, bodyMaterial);
    player.position.set(0, 1, 0);
    player.castShadow = true;
    
    // Player eyes
    const eyeGeometry = new THREE.SphereGeometry(0.1);
    const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
    
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(0.2, 0.3, 0.5);
    
    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    rightEye.position.set(-0.2, 0.3, 0.5);
    
    player.add(leftEye);
    player.add(rightEye);
    
    scene.add(player);
}

function createLevel() {
    // Clear previous level objects
    clearLevelObjects();
    
    const config = LEVEL_CONFIG[level] || LEVEL_CONFIG[5];
    
    // Create game objects
    createTreasures(config.treasures);
    createEnemies(config.enemies);
    createTraps(config.traps);
    createPowerups(config.powerups);
    createCoins(config.coins);
    createObstacles(5 + level);
    
    // Update UI
    updateGameUI();
    
    // Reset time based on level
    timeLeft = config.time;
    document.getElementById('time').textContent = timeLeft;
    
    console.log(`🎮 Level ${level} loaded:`, config);
}

function clearLevelObjects() {
    [treasures, enemies, traps, powerups, obstacles].forEach(array => {
        array.forEach(obj => scene.remove(obj));
        array.length = 0;
    });
}

function createTreasures(count) {
    for (let i = 0; i < count; i++) {
        const geometry = new THREE.OctahedronGeometry(0.8);
        const material = new THREE.MeshLambertMaterial({ 
            color: COLORS.treasure,
            emissive: COLORS.treasure,
            emissiveIntensity: 0.6
        });
        const treasure = new THREE.Mesh(geometry, material);
        
        const angle = (i / count) * Math.PI * 2;
        const radius = 15;
        treasure.position.set(
            Math.cos(angle) * radius,
            1,
            Math.sin(angle) * radius
        );
        
        treasure.castShadow = true;
        treasure.userData = {
            type: 'treasure',
            collected: false,
            rotationSpeed: 0.02 + Math.random() * 0.03,
            floatSpeed: 0.001 + Math.random() * 0.002,
            floatOffset: Math.random() * Math.PI * 2
        };
        
        scene.add(treasure);
        treasures.push(treasure);
        
        // Add glow effect
        const glowGeometry = new THREE.SphereGeometry(1.2, 16, 16);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: COLORS.glow,
            transparent: true,
            opacity: 0.4
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        treasure.add(glow);
    }
}

function createEnemies(count) {
    for (let i = 0; i < count; i++) {
        const geometry = new THREE.ConeGeometry(0.6, 1.5, 8);
        const material = new THREE.MeshLambertMaterial({ 
            color: COLORS.enemy,
            emissive: COLORS.enemy,
            emissiveIntensity: 0.4
        });
        const enemy = new THREE.Mesh(geometry, material);
        
        enemy.position.set(
            (Math.random() - 0.5) * 40,
            0.75,
            (Math.random() - 0.5) * 40
        );
        
        enemy.castShadow = true;
        enemy.userData = {
            type: 'enemy',
            speed: 0.03 + (level * 0.01),
            direction: new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize(),
            rotationSpeed: 0.04,
            detectionRange: 8,
            chaseSpeed: 0.05
        };
        
        scene.add(enemy);
        enemies.push(enemy);
        
        // Add red glow
        const glowGeometry = new THREE.SphereGeometry(1, 16, 16);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xFF4444,
            transparent: true,
            opacity: 0.3
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        enemy.add(glow);
    }
}

function createTraps(count) {
    for (let i = 0; i < count; i++) {
        const geometry = new THREE.TorusGeometry(0.8, 0.2, 8, 16);
        const material = new THREE.MeshLambertMaterial({ 
            color: COLORS.trap,
            emissive: COLORS.trap,
            emissiveIntensity: 0.5,
            transparent: true,
            opacity: 0.7
        });
        const trap = new THREE.Mesh(geometry, material);
        
        trap.position.set(
            (Math.random() - 0.5) * 40,
            0.1,
            (Math.random() - 0.5) * 40
        );
        
        trap.userData = {
            type: 'trap',
            active: true,
            pulseSpeed: 0.08 + Math.random() * 0.04,
            pulse: Math.random() * Math.PI * 2,
            damage: 15
        };
        
        scene.add(trap);
        traps.push(trap);
    }
}

function createPowerups(count) {
    for (let i = 0; i < count; i++) {
        const geometry = new THREE.DodecahedronGeometry(0.6);
        const material = new THREE.MeshLambertMaterial({ 
            color: COLORS.powerup,
            emissive: COLORS.powerup,
            emissiveIntensity: 0.7
        });
        const powerup = new THREE.Mesh(geometry, material);
        
        powerup.position.set(
            (Math.random() - 0.5) * 30,
            0.6,
            (Math.random() - 0.5) * 30
        );
        
        powerup.castShadow = true;
        powerup.userData = {
            type: 'powerup',
            collected: false,
            effect: ['health', 'speed', 'invincible'][Math.floor(Math.random() * 3)],
            rotationSpeed: 0.03,
            floatSpeed: 0.002
        };
        
        scene.add(powerup);
        powerups.push(powerup);
        
        // Add purple glow
        const glowGeometry = new THREE.SphereGeometry(1, 16, 16);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0x9C27B0,
            transparent: true,
            opacity: 0.4
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        powerup.add(glow);
    }
}

function createCoins(count) {
    for (let i = 0; i < count; i++) {
        const geometry = new THREE.CylinderGeometry(0.3, 0.3, 0.1, 16);
        const material = new THREE.MeshLambertMaterial({ 
            color: COLORS.coin,
            emissive: COLORS.coin,
            emissiveIntensity: 0.5
        });
        const coin = new THREE.Mesh(geometry, material);
        
        coin.position.set(
            (Math.random() - 0.5) * 35,
            0.5,
            (Math.random() - 0.5) * 35
        );
        coin.rotation.x = Math.PI / 2;
        
        coin.castShadow = true;
        coin.userData = {
            type: 'coin',
            collected: false,
            value: 10 * level,
            rotationSpeed: 0.05
        };
        
        scene.add(coin);
    }
}

function createObstacles(count) {
    for (let i = 0; i < count; i++) {
        const width = 1 + Math.random() * 3;
        const height = 1 + Math.random() * 2;
        const depth = 1 + Math.random() * 3;
        
        const geometry = new THREE.BoxGeometry(width, height, depth);
        const material = new THREE.MeshLambertMaterial({ 
            color: COLORS.obstacle,
            emissive: 0x444444,
            emissiveIntensity: 0.1
        });
        const obstacle = new THREE.Mesh(geometry, material);
        
        obstacle.position.set(
            (Math.random() - 0.5) * 40,
            height/2,
            (Math.random() - 0.5) * 40
        );
        
        obstacle.castShadow = true;
        obstacle.receiveShadow = true;
        scene.add(obstacle);
        obstacles.push(obstacle);
    }
}

// ========== GAME LOOP ==========
function animate() {
    requestAnimationFrame(animate);
    
    const delta = clock.getDelta();
    
    if (gameActive) {
        // Update game objects
        updatePlayer(delta);
        updateTreasures(delta);
        updateEnemies(delta);
        updateTraps(delta);
        updatePowerups(delta);
        updateCoins(delta);
        updateParticles(delta);
        
        // Check collisions
        checkCollisions();
        
        // Update camera
        updateCamera(delta);
    }
    
    renderer.render(scene, camera);
}

function updatePlayer(delta) {
    // Apply gravity
    if (isJumping) {
        player.position.y += jumpForce;
        jumpForce += GRAVITY;
        
        if (player.position.y <= 1) {
            player.position.y = 1;
            isJumping = false;
            jumpForce = 0;
        }
    }
    
    // Movement
    const moveX = (keysPressed['KeyD'] ? 1 : 0) + (keysPressed['KeyA'] ? -1 : 0);
    const moveZ = (keysPressed['KeyW'] ? -1 : 0) + (keysPressed['KeyS'] ? 1 : 0);
    
    if (moveX !== 0 || moveZ !== 0) {
        const direction = new THREE.Vector3(moveX, 0, moveZ).normalize();
        const moveDistance = MOVE_SPEED * delta * 60;
        
        player.position.x += direction.x * moveDistance;
        player.position.z += direction.z * moveDistance;
        
        // Rotate player towards movement
        const targetRotation = Math.atan2(direction.x, direction.z);
        player.rotation.y = THREE.MathUtils.lerp(player.rotation.y, targetRotation, 0.1);
    }
    
    // Keep player within bounds
    const bounds = 45;
    player.position.x = THREE.MathUtils.clamp(player.position.x, -bounds, bounds);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -bounds, bounds);
}

function updateTreasures(delta) {
    treasures.forEach(treasure => {
        if (!treasure.userData.collected) {
            treasure.rotation.y += treasure.userData.rotationSpeed * delta * 60;
            treasure.position.y = 1 + Math.sin(Date.now() * treasure.userData.floatSpeed + treasure.userData.floatOffset) * 0.3;
        }
    });
}

function updateEnemies(delta) {
    enemies.forEach(enemy => {
        const distanceToPlayer = player.position.distanceTo(enemy.position);
        
        if (distanceToPlayer < enemy.userData.detectionRange) {
            // Chase player
            const direction = new THREE.Vector3()
                .subVectors(player.position, enemy.position)
                .normalize();
            enemy.userData.direction.lerp(direction, 0.1);
        }
        
        // Move enemy
        const moveDistance = enemy.userData.speed * delta * 60;
        enemy.position.x += enemy.userData.direction.x * moveDistance;
        enemy.position.z += enemy.userData.direction.z * moveDistance;
        
        // Bounce off boundaries
        if (Math.abs(enemy.position.x) > 40 || Math.abs(enemy.position.z) > 40) {
            enemy.userData.direction.x *= -1;
            enemy.userData.direction.z *= -1;
        }
        
        enemy.rotation.y += enemy.userData.rotationSpeed * delta * 60;
    });
}

function updateTraps(delta) {
    traps.forEach(trap => {
        trap.userData.pulse += trap.userData.pulseSpeed * delta * 60;
        const scale = 1 + Math.sin(trap.userData.pulse) * 0.3;
        trap.scale.set(scale, scale, scale);
    });
}

function updatePowerups(delta) {
    powerups.forEach(powerup => {
        if (!powerup.userData.collected) {
            powerup.rotation.y += powerup.userData.rotationSpeed * delta * 60;
            powerup.position.y = 0.6 + Math.sin(Date.now() * powerup.userData.floatSpeed) * 0.2;
        }
    });
}

function updateCoins(delta) {
    scene.children.forEach(child => {
        if (child.userData && child.userData.type === 'coin' && !child.userData.collected) {
            child.rotation.y += child.userData.rotationSpeed * delta * 60;
            child.position.y = 0.5 + Math.sin(Date.now() * 0.002) * 0.1;
        }
    });
}

function updateParticles(delta) {
    for (let i = coinParticles.length - 1; i >= 0; i--) {
        const particle = coinParticles[i];
        particle.life -= delta;
        
        if (particle.life <= 0) {
            scene.remove(particle.mesh);
            coinParticles.splice(i, 1);
        } else {
            particle.mesh.position.y += delta * 2;
            particle.mesh.scale.multiplyScalar(0.95);
            particle.mesh.material.opacity = particle.life;
        }
    }
}

function checkCollisions() {
    const playerBox = new THREE.Box3().setFromObject(player);
    
    // Check treasure collection
    treasures.forEach((treasure, index) => {
        if (!treasure.userData.collected) {
            const treasureBox = new THREE.Box3().setFromObject(treasure);
            if (playerBox.intersectsBox(treasureBox)) {
                collectTreasure(treasure);
            }
        }
    });
    
    // Check enemy collision
    enemies.forEach(enemy => {
        const enemyBox = new THREE.Box3().setFromObject(enemy);
        if (playerBox.intersectsBox(enemyBox)) {
            takeDamage(10);
        }
    });
    
    // Check trap collision
    traps.forEach(trap => {
        if (trap.userData.active) {
            const trapBox = new THREE.Box3().setFromObject(trap);
            if (playerBox.intersectsBox(trapBox)) {
                takeDamage(trap.userData.damage);
                trap.userData.active = false;
                trap.material.opacity = 0.3;
                setTimeout(() => {
                    trap.userData.active = true;
                    trap.material.opacity = 0.7;
                }, 3000);
            }
        }
    });
    
    // Check powerup collection
    powerups.forEach(powerup => {
        if (!powerup.userData.collected) {
            const powerupBox = new THREE.Box3().setFromObject(powerup);
            if (playerBox.intersectsBox(powerupBox)) {
                collectPowerup(powerup);
            }
        }
    });
    
    // Check coin collection
    scene.children.forEach(child => {
        if (child.userData && child.userData.type === 'coin' && !child.userData.collected) {
            const coinBox = new THREE.Box3().setFromObject(child);
            if (playerBox.intersectsBox(coinBox)) {
                collectCoin(child);
            }
        }
    });
}

function collectTreasure(treasure) {
    treasure.userData.collected = true;
    treasure.visible = false;
    treasureCollected++;
    
    // Play sound
    AUDIO.collect.currentTime = 0;
    AUDIO.collect.play().catch(() => {});
    
    // Create particle effect
    createCoinParticles(treasure.position);
    
    // Update UI
    updateGameUI();
    
    // Check level completion
    const config = LEVEL_CONFIG[level] || LEVEL_CONFIG[5];
    if (treasureCollected >= config.treasures) {
        completeLevel();
    }
}

function collectPowerup(powerup) {
    powerup.userData.collected = true;
    powerup.visible = false;
    
    const effect = powerup.userData.effect;
    
    switch(effect) {
        case 'health':
            health = Math.min(100, health + 30);
            showMessage('+30 Health!', '#4CAF50');
            break;
        case 'speed':
            // Temporarily increase speed
            showMessage('Speed Boost!', '#2196F3');
            break;
        case 'invincible':
            // Temporary invincibility
            showMessage('Invincibility!', '#FF9800');
            break;
    }
    
    updateGameUI();
    createCoinParticles(powerup.position);
}

function collectCoin(coin) {
    coin.userData.collected = true;
    coin.visible = false;
    
    coins += coin.userData.value;
    score += coin.userData.value;
    
    createCoinParticles(coin.position);
    updateGameUI();
}

function createCoinParticles(position) {
    for (let i = 0; i < 5; i++) {
        const geometry = new THREE.SphereGeometry(0.1);
        const material = new THREE.MeshBasicMaterial({
            color: COLORS.coin,
            transparent: true
        });
        const particle = new THREE.Mesh(geometry, material);
        
        particle.position.copy(position);
        particle.position.y += 0.5;
        
        // Random velocity
        particle.userData.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 0.5,
            Math.random() * 0.5,
            (Math.random() - 0.5) * 0.5
        );
        
        scene.add(particle);
        coinParticles.push({
            mesh: particle,
            life: 1,
            velocity: particle.userData.velocity
        });
    }
}

function showMessage(text, color) {
    // Create temporary message element
    const message = document.createElement('div');
    message.textContent = text;
    message.style.cssText = `
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        color: ${color};
        font-size: 32px;
        font-weight: bold;
        text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
        z-index: 1000;
        animation: fadeOut 1.5s forwards;
    `;
    
    // Add animation style
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeOut {
            0% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            100% { opacity: 0; transform: translate(-50%, -100%) scale(0.5); }
        }
    `;
    document.head.appendChild(style);
    
    document.getElementById('gameContainer').appendChild(message);
    
    // Remove after animation
    setTimeout(() => {
        message.remove();
        style.remove();
    }, 1500);
}

function takeDamage(amount) {
    if (!gameActive) return;
    
    health = Math.max(0, health - amount);
    
    // Play damage sound
    AUDIO.damage.currentTime = 0;
    AUDIO.damage.play().catch(() => {});
    
    // Visual feedback
    player.material.emissiveIntensity = 0.8;
    player.material.color.setHex(0xFF4444);
    
    setTimeout(() => {
        player.material.emissiveIntensity = 0.3;
        player.material.color.setHex(COLORS.player);
    }, 200);
    
    updateGameUI();
    
    if (health <= 0) {
        gameOver();
    }
}

function completeLevel() {
    gameActive = false;
    clearInterval(gameTimer);
    
    // Play level up sound
    AUDIO.levelUp.currentTime = 0;
    AUDIO.levelUp.play().catch(() => {});
    
    // Show level complete screen
    document.getElementById('levelComplete').style.display = 'block';
    document.getElementById('levelTreasure').textContent = treasureCollected;
    const config = LEVEL_CONFIG[level] || LEVEL_CONFIG[5];
    document.getElementById('levelTotalTreasures').textContent = config.treasures;
    document.getElementById('completedLevel').textContent = level;
    document.getElementById('nextLevel').textContent = level + 1;
    
    // Calculate score
    const timeBonus = Math.floor(timeLeft * 10);
    const healthBonus = Math.floor(health * 5);
    const coinBonus = coins * 2;
    const levelBonus = level * 100;
    
    score += timeBonus + healthBonus + coinBonus + levelBonus;
    
    // Proceed to next level after delay
    setTimeout(() => {
        document.getElementById('levelComplete').style.display = 'none';
        level++;
        treasureCollected = 0;
        coins = 0;
        createLevel();
        
        // Give health bonus for next level
        health = Math.min(100, health + 20);
        
        // Start next level
        gameActive = true;
        timeLeft = config.time;
        gameTimer = setInterval(updateTimer, 1000);
        
        updateGameUI();
    }, 3000);
}

function gameOver() {
    console.log('💀 Game Over!');
    gameActive = false;
    clearInterval(gameTimer);
    
    document.getElementById('gameOver').style.display = 'block';
    document.getElementById('finalTreasure').textContent = treasureCollected;
    document.getElementById('finalLevel').textContent = level;
    document.getElementById('finalTime').textContent = 60 - timeLeft;
    
    // Save high score
    const highScore = localStorage.getItem('treasureHunterHighScore') || 0;
    if (score > highScore) {
        localStorage.setItem('treasureHunterHighScore', score);
        showMessage('New High Score!', '#FFD700');
    }
}

function updateGameUI() {
    const config = LEVEL_CONFIG[level] || LEVEL_CONFIG[5];
    
    document.getElementById('treasureCount').textContent = treasureCollected;
    document.getElementById('totalTreasures').textContent = config.treasures;
    document.getElementById('health').textContent = health;
    document.getElementById('level').textContent = level;
    document.getElementById('keys').textContent = coins;
    
    // Update score display if exists
    const scoreElement = document.getElementById('score');
    if (scoreElement) {
        scoreElement.textContent = score;
    }
}

function updateTimer() {
    if (!gameActive) return;
    
    timeLeft--;
    document.getElementById('time').textContent = timeLeft;
    
    if (timeLeft <= 10) {
        document.getElementById('timer').style.color = '#FF4444';
        document.getElementById('timer').style.animation = 'pulse 1s infinite';
    }
    
    if (timeLeft <= 0) {
        gameOver();
    }
}

// ========== CAMERA SYSTEM ==========
function updateCamera(delta) {
    // Smooth transition between camera modes
    if (currentCameraMode !== targetCameraMode) {
        cameraTransition += delta * 2;
        if (cameraTransition >= 1) {
            cameraTransition = 1;
            currentCameraMode = targetCameraMode;
            updateCameraButtons();
        }
    }
    
    // Calculate camera position
    const currentPos = getCameraPosition(currentCameraMode);
    const targetPos = getCameraPosition(targetCameraMode);
    
    // Interpolate between positions
    camera.position.lerpVectors(currentPos, targetPos, cameraTransition);
    camera.lookAt(player.position.x, player.position.y + 1, player.position.z);
}

function getCameraPosition(mode) {
    const offset = new THREE.Vector3();
    
    switch(mode) {
        case 'follow':
            offset.set(0, 5, 10);
            break;
        case 'top':
            offset.set(0, 25, 0);
            break;
        case 'side':
            offset.set(15, 5, 0);
            break;
        case 'close':
            offset.set(0, 2, 5);
            break;
        case 'firstPerson':
            offset.set(0, 1.5, 0.5);
            break;
        default:
            offset.set(0, 5, 10);
    }
    
    return new THREE.Vector3().addVectors(player.position, offset);
}

function switchCameraMode() {
    const modes = ['follow', 'top', 'side', 'close', 'firstPerson'];
    const currentIndex = modes.indexOf(currentCameraMode);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    setCameraMode(nextMode);
}

function setCameraMode(mode) {
    if (mode !== currentCameraMode && mode !== targetCameraMode) {
        targetCameraMode = mode;
        cameraTransition = 0;
        console.log('📷 Camera mode:', mode);
    }
}

function updateCameraButtons() {
    document.querySelectorAll('#cameraControls button').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const activeBtn = document.getElementById(`cam${currentCameraMode.charAt(0).toUpperCase() + currentCameraMode.slice(1)}`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
}

// ========== EVENT HANDLERS ==========
function handleKeyDown(e) {
    if (!gameActive && !['KeyP', 'KeyC'].includes(e.code)) return;
    
    keysPressed[e.code] = true;
    
    switch(e.code) {
        case 'Space':
            if (!isJumping && player.position.y <= 1.1) {
                isJumping = true;
                jumpForce = JUMP_POWER;
            }
            break;
        case 'KeyC':
            if (!e.repeat) switchCameraMode();
            break;
        case 'KeyP':
            togglePause();
            break;
    }
}

function handleKeyUp(e) {
    keysPressed[e.code] = false;
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function togglePause() {
    gameActive = !gameActive;
    if (gameActive) {
        console.log('▶️ Game resumed');
    } else {
        console.log('⏸️ Game paused');
    }
}

// ========== GAME CONTROL FUNCTIONS ==========
window.startGame = function() {
    console.log('🎮 Starting game...');
    gameActive = true;
    document.getElementById('instructions').style.display = 'none';
    
    // Start game timer
    const config = LEVEL_CONFIG[level] || LEVEL_CONFIG[5];
    timeLeft = config.time;
    gameTimer = setInterval(updateTimer, 1000);
    
    // Reset UI colors
    document.getElementById('timer').style.color = '#ffcc00';
    document.getElementById('timer').style.animation = '';
    
    updateGameUI();
    console.log('✅ Game started! Level', level);
};

window.restartGame = function() {
    console.log('🔄 Restarting game...');
    
    // Reset game state
    gameActive = false;
    level = 1;
    treasureCollected = 0;
    health = 100;
    coins = 0;
    score = 0;
    timeLeft = 60;
    
    // Clear timer
    clearInterval(gameTimer);
    
    // Reset UI
    document.getElementById('gameOver').style.display = 'none';
    document.getElementById('timer').style.color = '#ffcc00';
    document.getElementById('timer').style.animation = '';
    
    // Create new level
    createLevel();
    
    // Start game
    startGame();
};

window.setCameraAngle = function(mode) {
    setCameraMode(mode);
};

window.showInstructions = function() {
    document.getElementById('gameOver').style.display = 'none';
    document.getElementById('instructions').style.display = 'block';
};

// ========== INITIALIZE GAME ==========
window.addEventListener('DOMContentLoaded', () => {
    init();
    animate();
    console.log('🎯 Game ready! Click Start Game to begin.');
    console.log('Controls: WASD - Move | SPACE - Jump | C - Camera | P - Pause');
});