"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Play, Pause, FastForward, DollarSign, Heart, Trophy, RotateCcw } from "lucide-react"

// Game constants
const GRID_WIDTH = 15
const GRID_HEIGHT = 10
const CELL_SIZE = 40
const GAME_SPEED = 60 // FPS

// Tower types
const TOWER_TYPES = {
  BASIC: {
    name: "Basic Tower",
    cost: 50,
    damage: 25,
    range: 2,
    fireRate: 1000, // ms
    color: "#3B82F6",
    shape: "circle",
    image: "/images/towers/basic-tower.png",
    shortName: "Basic"
  },
  CANNON: {
    name: "Cannon Tower",
    cost: 100,
    damage: 75,
    range: 1.5,
    fireRate: 2000,
    color: "#EF4444",
    shape: "square",
    image: "/images/towers/cannon-tower.png",
    shortName: "Cannon"
  },
  LASER: {
    name: "Laser Tower",
    cost: 150,
    damage: 15,
    range: 3,
    fireRate: 300,
    color: "#10B981",
    shape: "triangle",
    image: "/images/towers/laser-tower.png",
    shortName: "Laser"
  },
}

// Enemy types with sprite animations
const ENEMY_TYPES = {
  SLIME: {
    name: "Slime",
    hp: 100,
    speed: 1.2,
    reward: 8,
    color: "#22C55E",
    emoji: "🟢",
    size: 12,
    sprites: {
      walk: {
        frames: 6,
        duration: 600, // ms per animation cycle
        directions: {
          D: "D_Walk",
          S: "S_Walk",
          U: "U_Walk"
        }
      },
      death: {
        frames: 6,
        duration: 800,
        directions: {
          D: "D_Death",
          S: "S_Death",
          U: "U_Death"
        }
      },
      special: {
        frames: 6,
        duration: 1000,
        directions: {
          D: "D_Special",
          S: "S_Special",
          U: "U_Special"
        }
      }
    }
  },
  BEE: {
    name: "Bee",
    hp: 60,
    speed: 1.8,
    reward: 12,
    color: "#F59E0B",
    emoji: "🐝",
    size: 10,
    sprites: {
      walk: {
        frames: 6,
        duration: 400,
        directions: {
          D: "D_Walk",
          S: "S_Walk",
          U: "U_Walk"
        }
      },
      death: {
        frames: 6,
        duration: 600,
        directions: {
          D: "D_Death",
          S: "S_Death",
          U: "U_Death"
        }
      }
    }
  },
  WOLF: {
    name: "Wolf",
    hp: 150,
    speed: 1.0,
    reward: 18,
    color: "#6B7280",
    emoji: "🐺",
    size: 14,
    sprites: {
      walk: {
        frames: 6,
        duration: 500,
        directions: {
          D: "D_Walk",
          S: "S_Walk",
          U: "U_Walk"
        }
      },
      death: {
        frames: 6,
        duration: 700,
        directions: {
          D: "D_Death",
          S: "S_Death",
          U: "U_Death"
        }
      },
      attack: {
        frames: 6,
        duration: 600,
        directions: {
          D: "D_Attack",
          S: "S_Attack",
          U: "U_Attack"
        }
      }
    }
  },
  ORC: {
    name: "Orc Warrior",
    hp: 300,
    speed: 0.7,
    reward: 25,
    color: "#DC2626",
    emoji: "🧌",
    size: 16,
    sprites: {
      walk: {
        frames: 6,
        duration: 600,
        directions: {
          D: "D_Walk",
          S: "S_Walk",
          U: "U_Walk"
        }
      },
      death: {
        frames: 6,
        duration: 800,
        directions: {
          D: "D_Death",
          S: "S_Death",
          U: "U_Death"
        }
      },
      attack: {
        frames: 6,
        duration: 700,
        directions: {
          D: "D_Attack",
          S: "S_Attack",
          U: "U_Attack"
        }
      }
    }
  },
}

// Game path - complete path from left to right with all connecting segments
const GAME_PATH = [
  // Start - horizontal segment
  { x: 0, y: 5 },
  { x: 1, y: 5 },
  { x: 2, y: 5 },
  { x: 3, y: 5 },
  // First vertical segment going up
  { x: 3, y: 4 },
  { x: 3, y: 3 },
  // Second horizontal segment
  { x: 4, y: 3 },
  { x: 5, y: 3 },
  { x: 6, y: 3 },
  // Second vertical segment going down
  { x: 6, y: 4 },
  { x: 6, y: 5 },
  { x: 6, y: 6 },
  // Horizontal connection to (7,6)
  { x: 7, y: 6 },
  // Continue down to (7,7)
  { x: 7, y: 7 },
  { x: 8, y: 7 },
  { x: 9, y: 7 },
  // Third vertical segment going up
  { x: 9, y: 6 },
  { x: 9, y: 5 },
  { x: 9, y: 4 },
  { x: 9, y: 3 },
  { x: 9, y: 2 },
  // Fourth horizontal segment
  { x: 10, y: 2 },
  { x: 11, y: 2 },
  { x: 12, y: 2 },
  // Final vertical segment going down
  { x: 12, y: 3 },
  { x: 12, y: 4 },
  // Final horizontal segment to end
  { x: 13, y: 4 },
  { x: 14, y: 4 },
]

// Create path set for quick lookup
const PATH_SET = new Set(GAME_PATH.map((p) => `${p.x},${p.y}`))

// Field textures
const FIELD_TEXTURES = {
  field: [
    "/images/field/FieldsTile_01.png",
    "/images/field/FieldsTile_02.png",
    "/images/field/FieldsTile_03.png",
    "/images/field/FieldsTile_04.png",
    "/images/field/FieldsTile_05.png",
    "/images/field/FieldsTile_06.png",
    "/images/field/FieldsTile_07.png",
    "/images/field/FieldsTile_08.png",
    "/images/field/FieldsTile_09.png",
    "/images/field/FieldsTile_10.png",
    "/images/field/FieldsTile_11.png",
    "/images/field/FieldsTile_12.png",
    "/images/field/FieldsTile_13.png",
    "/images/field/FieldsTile_14.png",
    "/images/field/FieldsTile_15.png",
    "/images/field/FieldsTile_16.png",
    "/images/field/FieldsTile_17.png",
    "/images/field/FieldsTile_18.png",
    "/images/field/FieldsTile_19.png",
    "/images/field/FieldsTile_20.png",
    "/images/field/FieldsTile_21.png",
    "/images/field/FieldsTile_22.png",
    "/images/field/FieldsTile_23.png",
    "/images/field/FieldsTile_24.png",
    "/images/field/FieldsTile_25.png",
    "/images/field/FieldsTile_26.png",
    "/images/field/FieldsTile_27.png",
    "/images/field/FieldsTile_28.png",
    "/images/field/FieldsTile_29.png",
    "/images/field/FieldsTile_30.png",
    "/images/field/FieldsTile_31.png",
    "/images/field/FieldsTile_32.png",
    "/images/field/FieldsTile_33.png",
    "/images/field/FieldsTile_34.png",
    "/images/field/FieldsTile_35.png",
    "/images/field/FieldsTile_36.png",
    "/images/field/FieldsTile_37.png",
    "/images/field/FieldsTile_38.png",
    "/images/field/FieldsTile_39.png",
    "/images/field/FieldsTile_40.png",
    "/images/field/FieldsTile_41.png",
    "/images/field/FieldsTile_42.png",
    "/images/field/FieldsTile_43.png",
    "/images/field/FieldsTile_44.png",
    "/images/field/FieldsTile_45.png",
    "/images/field/FieldsTile_46.png",
    "/images/field/FieldsTile_47.png",
    "/images/field/FieldsTile_48.png",
    "/images/field/FieldsTile_49.png",
    "/images/field/FieldsTile_50.png",
    "/images/field/FieldsTile_51.png",
    "/images/field/FieldsTile_52.png",
    "/images/field/FieldsTile_53.png",
    "/images/field/FieldsTile_54.png",
    "/images/field/FieldsTile_55.png",
    "/images/field/FieldsTile_56.png",
    "/images/field/FieldsTile_57.png",
    "/images/field/FieldsTile_58.png",
    "/images/field/FieldsTile_59.png",
    "/images/field/FieldsTile_60.png",
    "/images/field/FieldsTile_61.png",
    "/images/field/FieldsTile_62.png",
    "/images/field/FieldsTile_63.png",
    "/images/field/FieldsTile_64.png"
  ]
}

// Function to get deterministic texture based on position
const getTextureForPosition = (x, y, type) => {
  const textures = FIELD_TEXTURES[type]
  // Use position as seed for deterministic texture selection
  const seed = x * 1000 + y
  const index = seed % textures.length
  return textures[index]
}

class Tower {
  constructor(x, y, type, id) {
    this.x = x
    this.y = y
    this.type = type
    this.id = id
    this.level = 1
    this.lastFire = 0
    this.target = null
    this.rotation = 0
  }

  canFire(currentTime) {
    return currentTime - this.lastFire >= TOWER_TYPES[this.type].fireRate
  }

  getDamage() {
    return TOWER_TYPES[this.type].damage * this.level
  }

  getRange() {
    return TOWER_TYPES[this.type].range
  }

  getCost() {
    return TOWER_TYPES[this.type].cost
  }

  getUpgradeCost() {
    return Math.floor(this.getCost() * 0.5 * this.level)
  }

  getSellValue() {
    const baseCost = this.getCost()
    const upgradeCosts = this.level > 1 ? baseCost * 0.5 * (this.level - 1) : 0
    return Math.floor((baseCost + upgradeCosts) * 0.7)
  }

  canUpgrade() {
    return this.level < 3
  }

  upgrade() {
    if (this.canUpgrade()) {
      this.level++
    }
  }

  findTarget(enemies) {
    let closestEnemy = null
    let closestDistance = Number.POSITIVE_INFINITY

    enemies.forEach((enemy) => {
      const distance = Math.sqrt(Math.pow(enemy.x - this.x, 2) + Math.pow(enemy.y - this.y, 2))
      if (distance <= this.getRange() && distance < closestDistance) {
        closestDistance = distance
        closestEnemy = enemy
      }
    })

    this.target = closestEnemy
    if (closestEnemy) {
      this.rotation = Math.atan2(closestEnemy.y - this.y, closestEnemy.x - this.x)
    }
    return closestEnemy
  }
}

class Enemy {
  constructor(type, id, waveNumber = 1) {
    this.type = type
    this.id = id
    
    // Scale HP based on wave - enemies get much stronger
    const hpMultiplier = 1 + (waveNumber - 1) * 0.25 // 25% more HP per wave
    this.maxHp = Math.floor(ENEMY_TYPES[type].hp * hpMultiplier)
    this.hp = this.maxHp
    
    // Scale speed based on wave - more aggressive progression
    const speedMultiplier = 1 + (waveNumber - 1) * 0.15 // 15% faster per wave
    this.speed = ENEMY_TYPES[type].speed * speedMultiplier
    
    // Scale reward based on wave and HP to maintain balance
    this.reward = Math.floor(ENEMY_TYPES[type].reward * (1 + (waveNumber - 1) * 0.2))
    
    this.pathIndex = 0
    this.x = GAME_PATH[0].x
    this.y = GAME_PATH[0].y
    this.progress = 0
    this.waveNumber = waveNumber

    // Sprite animation properties
    this.animationTime = 0
    this.currentAnimation = 'walk'
    this.direction = 'D' // Default direction
    this.isDead = false
  }

  update(deltaTime) {
    if (this.pathIndex >= GAME_PATH.length - 1) return false

    const currentPoint = GAME_PATH[this.pathIndex]
    const nextPoint = GAME_PATH[this.pathIndex + 1]

    const dx = nextPoint.x - currentPoint.x
    const dy = nextPoint.y - currentPoint.y
    const distance = Math.sqrt(dx * dx + dy * dy)

    // Update direction based on movement
    if (Math.abs(dx) > Math.abs(dy)) {
      this.direction = dx > 0 ? 'S' : 'S' // Side movement
    } else {
      this.direction = dy > 0 ? 'D' : 'U' // Down or Up movement
    }

    this.progress += (this.speed * deltaTime) / distance

    if (this.progress >= 1) {
      this.pathIndex++
      this.progress = 0
      if (this.pathIndex < GAME_PATH.length) {
        this.x = GAME_PATH[this.pathIndex].x
        this.y = GAME_PATH[this.pathIndex].y
      }
    } else {
      this.x = currentPoint.x + dx * this.progress
      this.y = currentPoint.y + dy * this.progress
    }

    // Update animation
    this.updateAnimation(deltaTime)

    return this.pathIndex < GAME_PATH.length - 1
  }

  updateAnimation(deltaTime) {
    if (this.isDead) {
      this.currentAnimation = 'death'
    }

    const enemyType = ENEMY_TYPES[this.type]
    const animation = enemyType.sprites[this.currentAnimation]

    if (animation) {
      this.animationTime += deltaTime * 1000 // Convert to milliseconds
      if (this.animationTime >= animation.duration) {
        this.animationTime = 0
      }
    }
  }

  getCurrentSprite() {
    const enemyType = ENEMY_TYPES[this.type]
    const animation = enemyType.sprites[this.currentAnimation]

    if (!animation) return null

    const frame = Math.floor((this.animationTime / animation.duration) * animation.frames)
    const direction = animation.directions[this.direction] || animation.directions['D']
    const frameIndex = Math.min(frame, animation.frames - 1)

    return `/images/enemies/${this.type.toLowerCase()}/${direction}_${frameIndex}.png`
  }

  takeDamage(damage) {
    this.hp -= damage
    
    if (this.hp <= 0 && !this.isDead) {
      this.isDead = true
      this.currentAnimation = 'death'
      this.animationTime = 0
    }
    return this.hp <= 0
  }

  hasReachedEnd() {
    return this.pathIndex >= GAME_PATH.length - 1
  }
}

class Projectile {
  constructor(startX, startY, targetX, targetY, damage, id, towerType = 'BASIC') {
    this.x = startX
    this.y = startY
    this.targetX = targetX
    this.targetY = targetY
    this.damage = damage
    this.id = id
    this.towerType = towerType
    this.speed = 5

    const dx = targetX - startX
    const dy = targetY - startY
    const distance = Math.sqrt(dx * dx + dy * dy)
    this.vx = (dx / distance) * this.speed
    this.vy = (dy / distance) * this.speed
    this.rotation = Math.atan2(dy, dx) * (180 / Math.PI) // Calculate rotation in degrees
  }

  update(deltaTime) {
    this.x += this.vx * deltaTime
    this.y += this.vy * deltaTime

    const dx = this.targetX - this.x
    const dy = this.targetY - this.y
    return Math.sqrt(dx * dx + dy * dy) < 0.5
  }
}

export default function TowerDefenseGame() {
  // Game state
  const [gameState, setGameState] = useState("playing") // 'playing', 'paused', 'gameOver', 'victory'
  const [money, setMoney] = useState(200)
  const [lives, setLives] = useState(20)
  const [score, setScore] = useState(0)
  const [wave, setWave] = useState(1) // Current wave number
  const [gameSpeed, setGameSpeed] = useState(1)
  const [waveState, setWaveState] = useState('countdown') // 'countdown', 'spawning', 'active', 'complete'

  // Game objects
  const [towers, setTowers] = useState([])
  const [enemies, setEnemies] = useState([]) // Enemies currently on the map
  const [projectiles, setProjectiles] = useState([])
  const [damageNumbers, setDamageNumbers] = useState([])

  // UI state
  const [selectedTowerType, setSelectedTowerType] = useState(null)
  const [selectedTower, setSelectedTower] = useState(null)
  const [hoveredCell, setHoveredCell] = useState(null)
  const [waveCountdown, setWaveCountdown] = useState(5) // Countdown between waves
  const [fieldTextures, setFieldTextures] = useState({}) // Store consistent textures for each cell
  const [waveNotification, setWaveNotification] = useState(null) // Show wave start notifications
  const [totalKills, setTotalKills] = useState(0)
  const [totalDamageDealt, setTotalDamageDealt] = useState(0)
  
  // Mobile drag and drop state
  const [draggedTowerType, setDraggedTowerType] = useState(null)
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [gameScale, setGameScale] = useState(1) // Scale factor for mobile positioning
  const gameContainerRef = useRef(null)
  const svgRef = useRef(null)
  
  // Initialize the game - start first wave countdown
  useEffect(() => {
    if (gameState === "playing" && wave === 1 && waveState === 'countdown') {
      console.log('Game initialized, starting first wave countdown')
    }
    
    // Detect mobile device and calculate scale
    const checkMobileAndScale = () => {
      const mobile = window.innerWidth <= 768 || 'ontouchstart' in window
      setIsMobile(mobile)
      
      if (mobile && svgRef.current && gameContainerRef.current) {
        // Calculate actual scale based on SVG size vs container
        setTimeout(() => {
          const svgRect = svgRef.current.getBoundingClientRect()
          const containerRect = gameContainerRef.current.getBoundingClientRect()
          const scaleX = svgRect.width / (GRID_WIDTH * CELL_SIZE)
          const scaleY = svgRect.height / (GRID_HEIGHT * CELL_SIZE)
          const scale = Math.min(scaleX, scaleY)
          setGameScale(scale)
        }, 100)
      } else {
        setGameScale(1)
      }
    }
    
    checkMobileAndScale()
    window.addEventListener('resize', checkMobileAndScale)
    return () => window.removeEventListener('resize', checkMobileAndScale)
  }, [])

  // Refs
  const gameLoopRef = useRef()
  const lastTimeRef = useRef(0)
  const towerIdRef = useRef(0)
  const enemyIdRef = useRef(0)
  const projectileIdRef = useRef(0)
  const damageIdRef = useRef(0)

  // Wave configuration with progressive difficulty
  const getWaveEnemies = useCallback((waveNumber) => {
    const enemies = []
    const baseSpawnDelay = Math.max(500, 1000 - (waveNumber * 40)) // Spawn delay decreases each wave

    // Wave 1: Only slimes
    if (waveNumber === 1) {
      for (let i = 0; i < 5; i++) {
        enemies.push({ type: "SLIME", spawnDelay: i * baseSpawnDelay })
      }
    }
    // Wave 2-3: Slimes + Bees
    else if (waveNumber <= 3) {
      const slimeCount = 3 + waveNumber
      for (let i = 0; i < slimeCount; i++) {
        enemies.push({ type: "SLIME", spawnDelay: i * baseSpawnDelay })
      }
      for (let i = 0; i < waveNumber; i++) {
        enemies.push({ type: "BEE", spawnDelay: (slimeCount + i) * baseSpawnDelay })
      }
    }
    // Wave 4-7: Slimes + Bees + Wolves
    else if (waveNumber <= 7) {
      const slimeCount = 4 + waveNumber
      const beeCount = Math.floor(waveNumber / 2)
      const wolfCount = waveNumber - 3
      
      let spawnIndex = 0
      for (let i = 0; i < slimeCount; i++) {
        enemies.push({ type: "SLIME", spawnDelay: spawnIndex++ * baseSpawnDelay })
      }
      for (let i = 0; i < beeCount; i++) {
        enemies.push({ type: "BEE", spawnDelay: spawnIndex++ * baseSpawnDelay })
      }
      for (let i = 0; i < wolfCount; i++) {
        enemies.push({ type: "WOLF", spawnDelay: spawnIndex++ * baseSpawnDelay })
      }
    }
    // Wave 8+: All enemy types including Orcs
    else {
      const slimeCount = 6 + Math.floor(waveNumber / 2)
      const beeCount = 3 + Math.floor(waveNumber / 3)
      const wolfCount = 2 + Math.floor(waveNumber / 4)
      const orcCount = Math.floor((waveNumber - 7) / 2)
      
      let spawnIndex = 0
      for (let i = 0; i < slimeCount; i++) {
        enemies.push({ type: "SLIME", spawnDelay: spawnIndex++ * baseSpawnDelay })
      }
      for (let i = 0; i < beeCount; i++) {
        enemies.push({ type: "BEE", spawnDelay: spawnIndex++ * baseSpawnDelay })
      }
      for (let i = 0; i < wolfCount; i++) {
        enemies.push({ type: "WOLF", spawnDelay: spawnIndex++ * baseSpawnDelay })
      }
      for (let i = 0; i < orcCount; i++) {
        enemies.push({ type: "ORC", spawnDelay: spawnIndex++ * baseSpawnDelay })
      }
    }

    console.log(`Wave ${waveNumber}: ${enemies.length} enemies configured`)
    return enemies
  }, [])

  // Function to spawn enemies for current wave
  const spawnCurrentWave = useCallback(() => {
      const waveEnemies = getWaveEnemies(wave)
      console.log(`Spawning wave ${wave} with ${waveEnemies.length} enemies`)
      setWaveState('spawning')
      
      // Show wave notification
      const isSpecialWave = wave % 5 === 0 && wave >= 5
      const waveType = isSpecialWave ? "BOSS WAVE" : `WAVE ${wave}`
      setWaveNotification({ text: waveType, type: isSpecialWave ? "boss" : "normal" })
      setTimeout(() => setWaveNotification(null), 3000)

      // Spawn all enemies with delays
      waveEnemies.forEach((enemyConfig) => {
        setTimeout(() => {
          setEnemies((prev) => [...prev, new Enemy(enemyConfig.type, enemyIdRef.current++, wave)])
        }, enemyConfig.spawnDelay)
      })
      
      // After all enemies are spawned, mark wave as active
      const lastSpawnTime = waveEnemies.length > 0 ? Math.max(...waveEnemies.map(e => e.spawnDelay)) : 0
      setTimeout(() => {
        setWaveState('active')
      }, lastSpawnTime + 500) // Small buffer after last spawn
    },
    [getWaveEnemies, wave],
  )


  // Game loop
  const gameLoop = useCallback(
    (currentTime) => {
      if (gameState !== "playing") return

      const deltaTime = ((currentTime - lastTimeRef.current) / 1000) * gameSpeed
      lastTimeRef.current = currentTime

      // Update enemies
      setEnemies((prev) => {
        const updatedEnemies = []
        let enemiesReachedEnd = 0

        prev.forEach((enemy) => {
          const stillAlive = enemy.update(deltaTime)

          if (enemy.isDead) {
            // Check if death animation has completed
            const enemyType = ENEMY_TYPES[enemy.type]
            const deathAnimation = enemyType.sprites.death
            const deathDuration = deathAnimation ? deathAnimation.duration : 800
            const animationProgress = (enemy.animationTime / deathDuration) * 100

            if (animationProgress >= 100) {
              // Death animation complete, remove enemy
              return
            } else {
              // Keep enemy for death animation
              updatedEnemies.push(enemy)
            }
          } else if (stillAlive && !enemy.hasReachedEnd()) {
            updatedEnemies.push(enemy)
          } else if (enemy.hasReachedEnd()) {
            enemiesReachedEnd++
          }
        })

        if (enemiesReachedEnd > 0) {
          setLives((prevLives) => {
            const newLives = prevLives - enemiesReachedEnd
            if (newLives <= 0) {
              setGameState("gameOver")
              // Clear selections on game over
              setSelectedTower(null)
              setSelectedTowerType(null)
              setDraggedTowerType(null)
            }
            return Math.max(0, newLives)
          })
        }

        return updatedEnemies
      })

      // Update projectiles and handle collisions
      setProjectiles((prev) => {
        const updatedProjectiles = []
        const hitEnemies = new Set()

        prev.forEach((projectile) => {
          const reachedTarget = projectile.update(deltaTime)

          if (reachedTarget) {
            // Find enemy to damage
            setEnemies((prevEnemies) => {
              return prevEnemies
                .map((enemy) => {
                  const distance = Math.sqrt(
                    Math.pow(enemy.x - projectile.targetX, 2) + Math.pow(enemy.y - projectile.targetY, 2),
                  )

                  if (distance < 0.5 && !hitEnemies.has(enemy.id)) {
                    hitEnemies.add(enemy.id)
                    
                    const killed = enemy.takeDamage(projectile.damage)

                    // Add damage number
                    setDamageNumbers((prev) => [
                      ...prev,
                      {
                        id: damageIdRef.current++,
                        x: enemy.x,
                        y: enemy.y,
                        damage: projectile.damage,
                        time: 0
                      },
                    ])

                    if (killed) {
                      setMoney((prevMoney) => prevMoney + enemy.reward)
                      setScore((prevScore) => prevScore + 8) // Balanced score rewards
                      setTotalKills((prev) => prev + 1)
                      
                      // Update tower kill count
                      setTowers((prevTowers) => 
                        prevTowers.map(t => {
                          if (t.type === projectile.towerType) {
                            t.kills++
                            t.totalDamage += projectile.damage
                          }
                          return t
                        })
                      )
                      
                      // Return null to remove enemy from the list
                      return null
                    }
                  }
                  return enemy
                })
                .filter(Boolean)
            })
          } else {
            updatedProjectiles.push(projectile)
          }
        })

        return updatedProjectiles
      })

      // Tower firing
      setTowers((prev) => {
        return prev.map((tower) => {
          if (tower.canFire(currentTime)) {
            const target = tower.findTarget(enemies)
            if (target) {
              tower.lastFire = currentTime
              setProjectiles((prevProjectiles) => [
                ...prevProjectiles,
                new Projectile(tower.x, tower.y, target.x, target.y, tower.getDamage(), projectileIdRef.current++, tower.type),
              ])
            }
          }
          return tower
        })
      })

      // Update damage numbers
      setDamageNumbers((prev) => {
        return prev
          .map((dmg) => ({
            ...dmg,
            time: dmg.time + deltaTime,
            y: dmg.y - deltaTime * 2,
          }))
          .filter((dmg) => dmg.time < 1)
      })

      gameLoopRef.current = requestAnimationFrame(gameLoop)
    },
    [gameState, gameSpeed, enemies],
  )

  // Start game loop
  useEffect(() => {
    if (gameState === "playing") {
      gameLoopRef.current = requestAnimationFrame(gameLoop)
    }
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
    }
  }, [gameLoop, gameState])


  // Main wave management effect
  useEffect(() => {
    if (gameState !== "playing") return

    // Handle countdown
    if (waveState === 'countdown') {
      if (waveCountdown > 0) {
        const timer = setTimeout(() => {
          setWaveCountdown(prev => prev - 1)
        }, 1000)
        return () => clearTimeout(timer)
      } else {
        // Countdown finished, spawn wave
        spawnCurrentWave()
      }
    }
    
    // Handle wave completion
    if (waveState === 'active' && enemies.length === 0) {
      console.log(`Wave ${wave} completed!`)
      setWaveState('complete')
      
      // Give bonus money for completing waves - reduced bonus
      const waveBonus = Math.floor(25 * (1 + wave * 0.15))
      setMoney((prev) => prev + waveBonus)
      setScore((prev) => prev + waveBonus)

      if (wave >= 15) {
        setGameState("victory")
        // Clear selections on victory
        setSelectedTower(null)
        setSelectedTowerType(null)
        setDraggedTowerType(null)
      } else {
        // Start next wave after a short delay
        setTimeout(() => {
          setWave(prev => prev + 1)
          setWaveCountdown(5)
          setWaveState('countdown')
        }, 1500) // 1.5 second pause between waves
      }
    }
  }, [gameState, waveState, waveCountdown, enemies.length, wave, spawnCurrentWave])

  // Effect to initialize field textures (only for path tiles)
  useEffect(() => {
    const textures = {}
    for (let y = 0; y < GRID_HEIGHT; y++) {
      for (let x = 0; x < GRID_WIDTH; x++) {
        const isPath = PATH_SET.has(`${x},${y}`)
        if (isPath) {
          textures[`${x},${y}`] = getTextureForPosition(x, y, 'field')
        }
      }
    }
    setFieldTextures(textures)
  }, [])

  // Handle cell click/touch
  const handleCellClick = (x, y) => {
    if (PATH_SET.has(`${x},${y}`)) return

    const existingTower = towers.find((t) => t.x === x && t.y === y)

    if (existingTower) {
      setSelectedTower(existingTower)
      setSelectedTowerType(null)
    } else if (selectedTowerType && money >= TOWER_TYPES[selectedTowerType].cost) {
      const newTower = new Tower(x, y, selectedTowerType, towerIdRef.current++)
      setTowers((prev) => [...prev, newTower])
      setMoney((prev) => prev - TOWER_TYPES[selectedTowerType].cost)
      setSelectedTowerType(null)
    } else if (draggedTowerType && money >= TOWER_TYPES[draggedTowerType].cost) {
      // Handle drag and drop placement
      const newTower = new Tower(x, y, draggedTowerType, towerIdRef.current++)
      setTowers((prev) => [...prev, newTower])
      setMoney((prev) => prev - TOWER_TYPES[draggedTowerType].cost)
      setDraggedTowerType(null)
      setIsDragging(false)
    }
  }
  
  // Mobile drag handlers
  const handleTowerDragStart = (towerType, event) => {
    if (!isMobile) return
    event.preventDefault()
    if (money >= TOWER_TYPES[towerType].cost) {
      setDraggedTowerType(towerType)
      setIsDragging(true)
      setSelectedTowerType(null)
      const touch = event.touches[0]
      setDragPosition({ x: touch.clientX, y: touch.clientY })
    }
  }
  
  const handleTowerDragMove = (event) => {
    if (!isDragging || !isMobile) return
    event.preventDefault()
    const touch = event.touches[0]
    setDragPosition({ x: touch.clientX, y: touch.clientY })
  }
  
  const handleTowerDragEnd = (event) => {
    if (!isDragging || !isMobile) return
    setIsDragging(false)
    
    // Find the grid cell under the touch point with proper scaling
    const touch = event.changedTouches[0]
    if (svgRef.current && gameContainerRef.current) {
      const svgRect = svgRef.current.getBoundingClientRect()
      const containerRect = gameContainerRef.current.getBoundingClientRect()
      
      // Check if touch is within the SVG bounds
      if (touch.clientX >= svgRect.left && touch.clientX <= svgRect.right &&
          touch.clientY >= svgRect.top && touch.clientY <= svgRect.bottom) {
        
        // Calculate relative position within SVG
        const relativeX = touch.clientX - svgRect.left
        const relativeY = touch.clientY - svgRect.top
        
        // Convert to grid coordinates accounting for scaling
        const x = Math.floor((relativeX / svgRect.width) * GRID_WIDTH)
        const y = Math.floor((relativeY / svgRect.height) * GRID_HEIGHT)
        
        if (x >= 0 && x < GRID_WIDTH && y >= 0 && y < GRID_HEIGHT) {
          handleCellClick(x, y)
        }
      }
    }
    
    setDraggedTowerType(null)
  }

  // Handle tower upgrade
  const upgradeTower = () => {
    if (selectedTower && selectedTower.canUpgrade() && money >= selectedTower.getUpgradeCost()) {
      setMoney((prev) => prev - selectedTower.getUpgradeCost())
      setTowers((prev) =>
        prev.map((t) => {
          if (t.id === selectedTower.id) {
            t.upgrade()
            setSelectedTower(t)
          }
          return t
        }),
      )
    }
  }

  // Handle tower sell
  const sellTower = () => {
    if (selectedTower) {
      setMoney((prev) => prev + selectedTower.getSellValue())
      setTowers((prev) => prev.filter((t) => t.id !== selectedTower.id))
      setSelectedTower(null)
    }
  }

  // Restart game
  const restartGame = () => {
    setGameState("playing")
    setMoney(200)
    setLives(25)
    setScore(0)
    setWave(1)
    setGameSpeed(1)
    setWaveState('countdown')
    setTowers([])
    setEnemies([])
    setProjectiles([])
    setDamageNumbers([])
    setSelectedTowerType(null)
    setSelectedTower(null)
    setWaveCountdown(5)
    setWaveNotification(null)
    setTotalKills(0)
    setTotalDamageDealt(0)
    towerIdRef.current = 0
    enemyIdRef.current = 0
    projectileIdRef.current = 0
    damageIdRef.current = 0

    // Reinitialize field textures (only for path tiles)
    const textures = {}
    for (let y = 0; y < GRID_HEIGHT; y++) {
      for (let x = 0; x < GRID_WIDTH; x++) {
        const isPath = PATH_SET.has(`${x},${y}`)
        if (isPath) {
          textures[`${x},${y}`] = getTextureForPosition(x, y, 'field')
        }
      }
    }
    setFieldTextures(textures)
  }

  return (
    <div className={`w-full h-screen bg-gradient-to-b from-blue-400 to-green-400 ${
      isMobile ? 'flex-col' : 'flex'
    }`}>
      {/* Game Board */}
      <div className={`${isMobile ? 'flex-1 min-h-0' : 'flex-1'} p-4`}>
        <div className={`bg-white rounded-lg shadow-lg p-4 h-full ${isMobile ? 'flex flex-col' : ''}`}>
          <div className={`${isMobile ? 'mb-2 flex-col space-y-1' : 'mb-4 flex justify-between items-center'}`}>
            <div className={`flex items-center ${isMobile ? 'justify-between' : 'gap-4'}`}>
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-600" />
                <span className={`font-bold ${isMobile ? 'text-base' : 'text-lg'}`}>${money}</span>
              </div>
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-red-600" />
                <span className={`font-bold ${isMobile ? 'text-base' : 'text-lg'}`}>{lives}</span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-600" />
                <span className={`font-bold ${isMobile ? 'text-base' : 'text-lg'}`}>{score}</span>
              </div>
              {!isMobile && (
                <div className="flex items-center gap-2">
                  <span className="text-purple-600 font-bold">⚔️ {totalKills}</span>
                </div>
              )}
            </div>
            <div className={`flex items-center gap-2 ${isMobile ? 'justify-center text-sm' : ''}`}>
              <span className="font-bold">Wave {wave}/15</span>
              {waveCountdown > 0 && <span className="text-red-600 font-bold">Starting in {waveCountdown}s...</span>}
              {waveState === 'active' && enemies.length > 0 && <span className="text-blue-600">Enemies: {enemies.length}</span>}
              {waveState === 'complete' && <span className="text-green-600">Wave Complete! +${Math.floor(25 * (1 + wave * 0.15))}</span>}
            </div>
          </div>

          {/* Game Board SVG */}
          <div className={`relative ${isMobile ? 'flex-1 flex items-center justify-center' : ''}`} ref={gameContainerRef}>
            <svg
              ref={svgRef}
              width={GRID_WIDTH * CELL_SIZE}
              height={GRID_HEIGHT * CELL_SIZE}
              className={`border-2 border-gray-300 rounded ${isMobile ? 'max-w-full max-h-full' : ''}`}
              viewBox={isMobile ? `0 0 ${GRID_WIDTH * CELL_SIZE} ${GRID_HEIGHT * CELL_SIZE}` : undefined}
              style={isMobile ? { aspectRatio: `${GRID_WIDTH}/${GRID_HEIGHT}`, width: '100%', height: '100%', objectFit: 'contain' } : {}}
            >
              {/* Grid with textures */}
              {Array.from({ length: GRID_HEIGHT }, (_, y) =>
                Array.from({ length: GRID_WIDTH }, (_, x) => {
                  const isPath = PATH_SET.has(`${x},${y}`)
                  const isHovered = hoveredCell?.x === x && hoveredCell?.y === y
                  const canPlace = selectedTowerType && !isPath && !towers.find((t) => t.x === x && t.y === y)
                  const textureUrl = isPath ? (fieldTextures[`${x},${y}`] || getTextureForPosition(x, y, 'field')) : null

                  return (
                    <g key={`${x}-${y}`}>
                      {/* Background - green for non-path, texture for path */}
                      {isPath ? (
                        <image
                          x={x * CELL_SIZE}
                          y={y * CELL_SIZE}
                          width={CELL_SIZE}
                          height={CELL_SIZE}
                          href={textureUrl}
                          preserveAspectRatio="none"
                        />
                      ) : (
                        <rect
                          x={x * CELL_SIZE}
                          y={y * CELL_SIZE}
                          width={CELL_SIZE}
                          height={CELL_SIZE}
                          fill="#A6B04F"
                        />
                      )}
                      {/* Hover effect */}
                      {canPlace && isHovered && (
                        <rect
                          x={x * CELL_SIZE}
                          y={y * CELL_SIZE}
                          width={CELL_SIZE}
                          height={CELL_SIZE}
                          fill="rgba(144, 238, 144, 0.5)"
                          stroke="#22C55E"
                          strokeWidth="2"
                        />
                      )}
                      {/* Grid border */}
                      <rect
                        x={x * CELL_SIZE}
                        y={y * CELL_SIZE}
                        width={CELL_SIZE}
                        height={CELL_SIZE}
                        fill="transparent"
                        stroke="#ccc"
                        strokeWidth="1"
                        className={isMobile ? "" : "cursor-pointer"}
                        onClick={() => handleCellClick(x, y)}
                        onMouseEnter={() => !isMobile && setHoveredCell({ x, y })}
                        onMouseLeave={() => !isMobile && setHoveredCell(null)}
                      />
                      
                      {/* Mobile drag preview */}
                      {isMobile && isDragging && draggedTowerType && isHovered && canPlace && (
                        <circle
                          cx={x * CELL_SIZE + CELL_SIZE / 2}
                          cy={y * CELL_SIZE + CELL_SIZE / 2}
                          r={CELL_SIZE / 3}
                          fill={TOWER_TYPES[draggedTowerType].color}
                          opacity="0.6"
                          stroke="white"
                          strokeWidth="2"
                        />
                      )}
                    </g>
                  )
                }),
              )}

              {/* Tower range indicator - Hidden during game over/victory */}
              {gameState === "playing" && selectedTower && (
                <circle
                  cx={selectedTower.x * CELL_SIZE + CELL_SIZE / 2}
                  cy={selectedTower.y * CELL_SIZE + CELL_SIZE / 2}
                  r={selectedTower.getRange() * CELL_SIZE}
                  fill="rgba(0, 0, 255, 0.1)"
                  stroke="rgba(0, 0, 255, 0.3)"
                  strokeWidth="2"
                />
              )}

              {/* Enemies with sprites - Hidden during game over/victory */}
              {gameState === "playing" && enemies.map((enemy) => {
                const enemyType = ENEMY_TYPES[enemy.type]
                const spriteUrl = enemy.getCurrentSprite()
                return (
                  <g key={enemy.id}>
                    {/* Health bar */}
                    <rect
                      x={enemy.x * CELL_SIZE + CELL_SIZE / 2 - 15}
                      y={enemy.y * CELL_SIZE + CELL_SIZE / 2 - enemyType.size - 8}
                      width={30}
                      height={4}
                      fill="#ff0000"
                    />
                    <rect
                      x={enemy.x * CELL_SIZE + CELL_SIZE / 2 - 15}
                      y={enemy.y * CELL_SIZE + CELL_SIZE / 2 - enemyType.size - 8}
                      width={30 * (enemy.hp / enemy.maxHp)}
                      height={4}
                      fill="#00ff00"
                    />
                  </g>
                )
              })}

              {/* Damage numbers - Hidden during game over/victory */}
              {gameState === "playing" && damageNumbers.map((dmg) => (
                <text
                  key={dmg.id}
                  x={dmg.x * CELL_SIZE + CELL_SIZE / 2}
                  y={dmg.y * CELL_SIZE + CELL_SIZE / 2}
                  textAnchor="middle"
                  fontSize="14"
                  fill="#ff0000"
                  fontWeight="bold"
                  opacity={1 - dmg.time}
                >
                  -{dmg.damage}
                </text>
              ))}
            </svg>
            {/* Towers as absolutely positioned divs - Hidden during game over/victory */}
            {gameState === "playing" && towers.map((tower) => {
              let imageUrl = ""
              if (tower.type === "BASIC") {
                imageUrl = "/images/towers/basic-tower.png"
              } else if (tower.type === "CANNON") {
                imageUrl = "/images/towers/cannon-tower.png"
              } else if (tower.type === "LASER") {
                imageUrl = "/images/towers/laser-tower.png"
              }
              
              // Calculate position with mobile scaling
              const getScaledPosition = () => {
                if (isMobile && svgRef.current && gameContainerRef.current) {
                  const svgRect = svgRef.current.getBoundingClientRect()
                  const containerRect = gameContainerRef.current.getBoundingClientRect()
                  const offsetX = (containerRect.width - svgRect.width) / 2
                  const offsetY = (containerRect.height - svgRect.height) / 2
                  return {
                    left: offsetX + (tower.x * CELL_SIZE * gameScale),
                    top: offsetY + (tower.y * CELL_SIZE * gameScale),
                    width: CELL_SIZE * gameScale,
                    height: CELL_SIZE * gameScale,
                  }
                }
                return {
                  left: tower.x * CELL_SIZE,
                  top: tower.y * CELL_SIZE,
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                }
              }

              return (
                <div
                  key={tower.id}
                  style={{
                    position: "absolute",
                    ...getScaledPosition(),
                    backgroundImage: `url(${imageUrl})`,
                    backgroundSize: "contain",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                    zIndex: 10, // Ensure towers are above the grid
                  }}
                />
              )
            })}

            {/* Enemies as absolutely positioned divs with sprites - Hidden during game over/victory */}
            {gameState === "playing" && enemies.map((enemy) => {
              const enemyType = ENEMY_TYPES[enemy.type]
              const spriteUrl = enemy.getCurrentSprite()
              
              // Calculate position with mobile scaling
              const getScaledPosition = () => {
                if (isMobile && svgRef.current && gameContainerRef.current) {
                  const svgRect = svgRef.current.getBoundingClientRect()
                  const containerRect = gameContainerRef.current.getBoundingClientRect()
                  const offsetX = (containerRect.width - svgRect.width) / 2
                  const offsetY = (containerRect.height - svgRect.height) / 2
                  const scaledSize = enemyType.size * gameScale
                  return {
                    left: offsetX + (enemy.x * CELL_SIZE * gameScale) + (CELL_SIZE * gameScale / 2) - scaledSize,
                    top: offsetY + (enemy.y * CELL_SIZE * gameScale) + (CELL_SIZE * gameScale / 2) - scaledSize,
                    width: scaledSize * 2,
                    height: scaledSize * 2,
                  }
                }
                return {
                  left: enemy.x * CELL_SIZE + CELL_SIZE / 2 - enemyType.size,
                  top: enemy.y * CELL_SIZE + CELL_SIZE / 2 - enemyType.size,
                  width: enemyType.size * 2,
                  height: enemyType.size * 2,
                }
              }

              return (
                <div
                  key={enemy.id}
                  style={{
                    position: "absolute",
                    ...getScaledPosition(),
                    backgroundImage: spriteUrl ? `url(${spriteUrl})` : "none",
                    backgroundSize: "contain",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                    zIndex: 5, // Ensure enemies are above the grid but below towers
                  }}
                />
              )
            })}
            {/* Projectiles as absolutely positioned divs - Hidden during game over/victory */}
            {gameState === "playing" && projectiles.map((projectile) => {
              // Calculate position with mobile scaling
              const getScaledPosition = () => {
                if (isMobile && svgRef.current && gameContainerRef.current) {
                  const svgRect = svgRef.current.getBoundingClientRect()
                  const containerRect = gameContainerRef.current.getBoundingClientRect()
                  const offsetX = (containerRect.width - svgRect.width) / 2
                  const offsetY = (containerRect.height - svgRect.height) / 2
                  const scaledProjectileSize = 12 * gameScale
                  return {
                    left: offsetX + (projectile.x * CELL_SIZE * gameScale) + (CELL_SIZE * gameScale / 2) - scaledProjectileSize/2,
                    top: offsetY + (projectile.y * CELL_SIZE * gameScale) + (CELL_SIZE * gameScale / 2) - scaledProjectileSize/2,
                    width: scaledProjectileSize,
                    height: scaledProjectileSize,
                  }
                }
                return {
                  left: projectile.x * CELL_SIZE + CELL_SIZE / 2 - 6,
                  top: projectile.y * CELL_SIZE + CELL_SIZE / 2 - 6,
                  width: 12,
                  height: 12,
                }
              }
              
              return (
                <div
                  key={projectile.id}
                  style={{
                    position: "absolute",
                    ...getScaledPosition(),
                    backgroundImage: `url(/images/projectile/21.png)`,
                    backgroundSize: "contain",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                    transform: `rotate(${projectile.rotation}deg)`,
                    transformOrigin: "center",
                    zIndex: 15, // Ensure projectiles are above towers
                  }}
                />
              )
            })}
          </div>
        </div>
      </div>

      {/* Control Panel */}
      <div className={`${isMobile ? 'w-full flex-1 border-t-4 border-white' : 'w-80'} p-4`}>
        <Card className="p-4 h-full">
          <div className="space-y-4">
            {/* Game Controls */}
            <div className={`flex gap-2 ${isMobile ? 'justify-center' : ''}`}>
              <Button
                onClick={() => setGameState(gameState === "playing" ? "paused" : "playing")}
                variant="outline"
                size={isMobile ? "default" : "sm"}
                className={isMobile ? 'flex-1' : ''}
              >
                {gameState === "playing" ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isMobile && <span className="ml-2">{gameState === "playing" ? "Pause" : "Play"}</span>}
              </Button>
              <Button 
                onClick={() => setGameSpeed(gameSpeed === 1 ? 2 : 1)} 
                variant="outline" 
                size={isMobile ? "default" : "sm"}
                className={isMobile ? 'flex-1' : ''}
              >
                <FastForward className="w-4 h-4" />
                {isMobile && <span className="ml-2">{gameSpeed}x</span>}
                {!isMobile && `${gameSpeed}x`}
              </Button>
              <Button 
                onClick={restartGame} 
                variant="outline" 
                size={isMobile ? "default" : "sm"}
                className={isMobile ? 'flex-1' : ''}
              >
                <RotateCcw className="w-4 h-4" />
                {isMobile && <span className="ml-2">Restart</span>}
              </Button>
            </div>

            {/* Tower Selection */}
            <div>
              <h3 className="font-bold mb-2">
                {isMobile ? 'Drag Towers to Build' : 'Towers'}
              </h3>
              <div className={`${isMobile ? 'grid grid-cols-2 gap-2' : 'space-y-2'}`}>
                {Object.entries(TOWER_TYPES).map(([key, tower]) => (
                  <Button
                    key={key}
                    onClick={() => {
                      if (!isMobile) {
                        setSelectedTowerType(key)
                        setSelectedTower(null)
                      }
                    }}
                    onTouchStart={(e) => handleTowerDragStart(key, e)}
                    onTouchMove={handleTowerDragMove}
                    onTouchEnd={handleTowerDragEnd}
                    variant={selectedTowerType === key || draggedTowerType === key ? "default" : "outline"}
                    className={`w-full transition-all ${
                      draggedTowerType === key && isDragging ? 'opacity-50 scale-95' : ''
                    } ${
                      isMobile ? 'select-none touch-none active:scale-95' : ''
                    } ${
                      isMobile ? 'min-h-[8rem] flex-col p-4' : 'justify-between'
                    }`}
                    disabled={money < tower.cost}
                  >
                    {isMobile ? (
                      <div className="flex flex-col items-center space-y-3">
                        <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-gray-200">
                          <img 
                            src={tower.image} 
                            alt={tower.name}
                            className="w-14 h-14"
                            style={{ imageRendering: 'pixelated' }}
                          />
                        </div>
                        <span className="font-semibold text-sm text-center">{tower.shortName}</span>
                        <span className="font-bold text-base text-green-600">${tower.cost}</span>
                      </div>
                    ) : (
                      <>
                        <span>{tower.name}</span>
                        <span>${tower.cost}</span>
                      </>
                    )}
                  </Button>
                ))}
              </div>
            </div>

            {/* Mobile instructions */}
            {isMobile && (
              <div className="text-xs text-gray-600 bg-gray-100 p-2 rounded">
                💡 Drag towers from the buttons above to place them on the field
              </div>
            )}


            {/* Enemy Info - Hidden on mobile */}
            {!isMobile && (
              <div>
                <h3 className="font-bold mb-2">Enemy Types</h3>
                <div className="space-y-1 text-sm">
                  {Object.entries(ENEMY_TYPES).map(([key, enemy]) => (
                    <div key={key} className="flex justify-between items-center">
                      <span className="flex items-center gap-1">
                        <span>{enemy.emoji}</span>
                        <span style={{ color: enemy.color }}>{enemy.name}</span>
                      </span>
                      <span>${enemy.reward}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Wave Status - Only countdown and status info */}
            {(waveCountdown > 0 || (!isMobile && waveState !== 'countdown')) && (
              <div>
                <h3 className="font-bold mb-2">Wave Status</h3>
                <div className="text-sm">
                  {!isMobile && (
                    <>
                      {waveState === 'countdown' && <p>Status: Preparing...</p>}
                      {waveState === 'spawning' && <p>Status: Spawning Enemies</p>}
                      {waveState === 'active' && <p>Status: In Progress</p>}
                      {waveState === 'complete' && <p>Status: Wave Complete!</p>}
                    </>
                  )}
                  {waveCountdown > 0 && <p>Next Wave in: {waveCountdown}s</p>}
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Game Over Screen */}
      {gameState === "gameOver" && (
        <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
          <Card className="p-8 text-center shadow-2xl">
            <h2 className="text-3xl font-bold text-red-600 mb-4">Game Over!</h2>
            <p className="text-lg mb-2">Final Score: {score}</p>
            <p className="text-lg mb-2">Wave Reached: {wave}</p>
            <p className="text-lg mb-4">Total Kills: {totalKills}</p>
            <Button onClick={restartGame} size="lg">
              Play Again
            </Button>
          </Card>
        </div>
      )}

      {/* Victory Screen */}
      {gameState === "victory" && (
        <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
          <Card className="p-8 text-center shadow-2xl">
            <h2 className="text-3xl font-bold text-green-600 mb-4">Victory!</h2>
            <p className="text-lg mb-2">Final Score: {score}</p>
            <p className="text-lg mb-2">Total Kills: {totalKills}</p>
            <p className="text-lg mb-4">You survived all 15 waves!</p>
            <Button onClick={restartGame} size="lg">
              Play Again
            </Button>
          </Card>
        </div>
      )}
      
      {/* Wave Notification */}
      {waveNotification && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className={`px-8 py-4 rounded-lg text-white font-bold text-2xl animate-pulse ${
            waveNotification.type === "boss" ? "bg-red-600" : "bg-blue-600"
          }`}>
            {waveNotification.text}
            {waveNotification.type === "boss" && " 🐉"}
          </div>
        </div>
      )}
      
      {/* Mobile Drag Preview */}
      {isMobile && isDragging && draggedTowerType && (
        <div 
          className="fixed pointer-events-none z-50 transform -translate-x-1/2 -translate-y-1/2"
          style={{
            left: dragPosition.x,
            top: dragPosition.y,
          }}
        >
          <div 
            className="w-20 h-20 rounded-lg border-2 border-white shadow-lg opacity-90 flex items-center justify-center bg-gray-100"
          >
            <img 
              src={TOWER_TYPES[draggedTowerType].image}
              alt={TOWER_TYPES[draggedTowerType].name}
              className="w-16 h-16"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
