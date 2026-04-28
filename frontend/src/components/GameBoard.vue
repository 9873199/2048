<template>
  <div class="game-board">
    <div class="header">
      <h1>2048 进化版</h1>
      <div class="score-container">
        <div class="score">
          <div class="score-label">分数</div>
          <div class="score-value">{{ gameState.score }}</div>
        </div>
        <div class="best-score">
          <div class="score-label">最高分</div>
          <div class="score-value">{{ gameState.bestScore }}</div>
        </div>
      </div>
    </div>
    
    <div class="controls">
      <div class="board-size-selector">
        <label>棋盘尺寸:</label>
        <select v-model="selectedSize" @change="changeBoardSize">
          <option :value="4">4×4</option>
          <option :value="5">5×5</option>
          <option :value="6">6×6</option>
        </select>
      </div>
      
      <div class="action-buttons">
        <button @click="undo" :disabled="!canUndo">撤销</button>
        <button @click="redo" :disabled="!canRedo">重做</button>
        <button @click="newGame">新游戏</button>
      </div>
    </div>
    
    <div class="items-container">
      <h3>道具栏</h3>
      <div class="items">
        <div 
          v-for="(count, type) in gameState.items" 
          :key="type"
          class="item"
          :class="{ active: selectedItem === type, disabled: count <= 0 }"
          @click="selectItem(type)"
        >
          <div class="item-icon">{{ getItemIcon(type) }}</div>
          <div class="item-count">×{{ count }}</div>
          <div class="item-name">{{ getItemName(type) }}</div>
        </div>
      </div>
    </div>
    
    <div class="canvas-container">
      <canvas 
        ref="canvas"
        :width="canvasSize"
        :height="canvasSize"
        @click="handleCanvasClick"
      ></canvas>
      
      <div v-if="gameState.gameOver" class="game-overlay">
        <div class="overlay-content">
          <h2>游戏结束!</h2>
          <p>最终得分: {{ gameState.score }}</p>
          <button @click="newGame">再来一局</button>
        </div>
      </div>
      
      <div v-if="gameState.won && !gameState.gameOver" class="game-overlay">
        <div class="overlay-content">
          <h2>恭喜获胜!</h2>
          <p>你达到了 2048!</p>
          <button @click="continueGame">继续游戏</button>
          <button @click="newGame">新游戏</button>
        </div>
      </div>
    </div>
    
    <div class="instructions">
      <h3>游戏说明</h3>
      <ul>
        <li>使用方向键移动方块，合并相同数字</li>
        <li>🟫 障碍物：不可移动合并，用炸弹清除</li>
        <li>🌀 传送门：成对出现，方块进入后传送到另一个传送门</li>
        <li>道具：
          <ul>
            <li>💣 炸弹：清除一个障碍物</li>
            <li>📋 复制器：复制当前最高分数块</li>
            <li>🔀 洗牌：随机重排所有方块</li>
          </ul>
        </li>
        <li>支持撤销/重做（最多10步）</li>
      </ul>
    </div>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import { GameLogic } from '../game/GameLogic'
import { HistoryManager } from '../game/HistoryManager'
import { SoundManager } from '../game/SoundManager'

export default {
  name: 'GameBoard',
  setup() {
    const canvas = ref(null)
    const selectedSize = ref(4)
    const selectedItem = ref(null)
    
    const gameLogic = ref(null)
    const historyManager = ref(null)
    const soundManager = ref(null)
    
    // 动画状态
    const isAnimating = ref(false)
    const animationTiles = ref([]) // 动画中的方块
    const animationStartTime = ref(0)
    const animationDuration = 500 // 0.5秒
    let animationFrameId = null
    
    const canvasSize = computed(() => {
      const size = selectedSize.value
      if (size === 4) return 400
      if (size === 5) return 450
      return 500
    })
    
    const gameState = reactive({
      grid: [],
      score: 0,
      bestScore: 0,
      items: {
        bomb: 0,
        duplicator: 0,
        shuffle: 0
      },
      gameOver: false,
      won: false,
      boardSize: 4
    })
    
    const canUndo = computed(() => historyManager.value?.canUndo() || false)
    const canRedo = computed(() => historyManager.value?.canRedo() || false)
    
    const initGame = () => {
      gameLogic.value = new GameLogic(selectedSize.value)
      historyManager.value = new HistoryManager(10)
      soundManager.value = new SoundManager()
      
      updateGameState()
      render()
      
      // 保存初始状态
      saveToHistory()
    }
    
    const updateGameState = () => {
      if (!gameLogic.value) return
      
      const state = gameLogic.value.getState()
      gameState.grid = state.grid
      gameState.score = state.score
      gameState.bestScore = state.bestScore
      gameState.items = { ...state.items }
      gameState.gameOver = state.gameOver
      gameState.won = state.won
      gameState.boardSize = state.boardSize
    }
    
    const saveToHistory = () => {
      if (!gameLogic.value || !historyManager.value) return
      
      const state = gameLogic.value.getState()
      historyManager.value.push({
        grid: JSON.parse(JSON.stringify(state.grid)),
        score: state.score,
        items: { ...state.items },
        boardSize: state.boardSize
      })
    }
    
    const render = () => {
      if (!canvas.value || !gameLogic.value) return
      
      const ctx = canvas.value.getContext('2d')
      const size = gameLogic.value.boardSize
      const cellSize = canvasSize.value / size
      
      // 清空画布
      ctx.fillStyle = '#bbada0'
      ctx.fillRect(0, 0, canvasSize.value, canvasSize.value)
      
      // 绘制网格背景
      ctx.fillStyle = 'rgba(238, 228, 218, 0.35)'
      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          const x = j * cellSize + 5
          const y = i * cellSize + 5
          const width = cellSize - 10
          const height = cellSize - 10
          
          ctx.fillRect(x, y, width, height)
        }
      }
      
      // 绘制方块
      const grid = gameState.grid
      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          const cell = grid[i][j]
          if (cell) {
            drawCell(ctx, cell, i, j, cellSize, size)
          }
        }
      }
    }
    
    const drawCell = (ctx, cell, row, col, cellSize, boardSize) => {
      const x = col * cellSize + 5
      const y = row * cellSize + 5
      const width = cellSize - 10
      const height = cellSize - 10
      
      let bgColor, textColor, fontSize
      
      if (cell.type === 'obstacle') {
        bgColor = '#8B4513'
        textColor = '#fff'
        fontSize = Math.min(width, height) * 0.5
      } else if (cell.type === 'portal') {
        bgColor = '#9b59b6'
        textColor = '#fff'
        fontSize = Math.min(width, height) * 0.5
      } else {
        // 数字方块
        const value = cell.value
        const colorMap = getColorMap()
        const colors = colorMap[value] || { bg: '#edc22e', text: '#f9f6f2' }
        bgColor = colors.bg
        textColor = colors.text
        
        // 根据数字大小调整字体
        if (value < 100) {
          fontSize = Math.min(width, height) * 0.55
        } else if (value < 1000) {
          fontSize = Math.min(width, height) * 0.45
        } else {
          fontSize = Math.min(width, height) * 0.35
        }
      }
      
      // 绘制背景
      ctx.fillStyle = bgColor
      ctx.fillRect(x, y, width, height)
      
      // 绘制文字
      ctx.fillStyle = textColor
      ctx.font = `bold ${fontSize}px Arial`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      
      let text
      if (cell.type === 'obstacle') {
        text = '🟫'
      } else if (cell.type === 'portal') {
        text = '🌀'
      } else {
        text = cell.value.toString()
      }
      
      ctx.fillText(text, x + width / 2, y + height / 2)
    }
    
    const getColorMap = () => {
      return {
        2: { bg: '#eee4da', text: '#776e65' },
        4: { bg: '#ede0c8', text: '#776e65' },
        8: { bg: '#f2b179', text: '#f9f6f2' },
        16: { bg: '#f59563', text: '#f9f6f2' },
        32: { bg: '#f67c5f', text: '#f9f6f2' },
        64: { bg: '#f65e3b', text: '#f9f6f2' },
        128: { bg: '#edcf72', text: '#f9f6f2' },
        256: { bg: '#edcc61', text: '#f9f6f2' },
        512: { bg: '#edc850', text: '#f9f6f2' },
        1024: { bg: '#edc53f', text: '#f9f6f2' },
        2048: { bg: '#edc22e', text: '#f9f6f2' }
      }
    }
    
    const handleKeyDown = (e) => {
      if (gameState.gameOver || isAnimating.value) return
      
      let direction
      switch (e.key) {
        case 'ArrowUp':
          direction = 'up'
          e.preventDefault()
          break
        case 'ArrowDown':
          direction = 'down'
          e.preventDefault()
          break
        case 'ArrowLeft':
          direction = 'left'
          e.preventDefault()
          break
        case 'ArrowRight':
          direction = 'right'
          e.preventDefault()
          break
        default:
          return
      }
      
      move(direction)
    }
    
    // 缓动函数 - easeOutCubic
    const easeOutCubic = (t) => {
      return 1 - Math.pow(1 - t, 3)
    }
    
    // 计算方块移动轨迹
    const calculateAnimationTiles = (beforeGrid, afterGrid, boardSize) => {
      const tiles = []
      const visited = new Set()
      
      // 遍历移动前的网格
      for (let row = 0; row < boardSize; row++) {
        for (let col = 0; col < boardSize; col++) {
          const beforeCell = beforeGrid[row][col]
          const key = `${row},${col}`
          
          if (beforeCell && beforeCell.type === 'number' && !visited.has(key)) {
            // 寻找这个方块在移动后的位置
            // 策略：在同一行或同一列寻找相同值的方块
            let found = false
            const value = beforeCell.value
            
            // 检查是否合并（两个相同值的方块变成一个两倍值的）
            // 这种情况比较复杂，简化处理：只追踪没有合并的方块
            // 对于合并的方块，我们可以让它们都移动到目标位置然后消失
            
            // 首先检查移动后的位置是否有相同值的方块
            for (let newRow = 0; newRow < boardSize; newRow++) {
              for (let newCol = 0; newCol < boardSize; newCol++) {
                const afterCell = afterGrid[newRow][newCol]
                if (afterCell && afterCell.type === 'number') {
                  // 检查是否是同一方块（位置相同）
                  if (row === newRow && col === newCol) {
                    // 没有移动
                    found = true
                    break
                  }
                  
                  // 检查是否是移动后的方块（值相同，位置不同）
                  if (afterCell.value === value) {
                    // 检查是否在同一行或同一列（简化判断）
                    if (row === newRow || col === newCol) {
                      tiles.push({
                        value: value,
                        fromRow: row,
                        fromCol: col,
                        toRow: newRow,
                        toCol: newCol,
                        isMerged: false
                      })
                      visited.add(`${newRow},${newCol}`)
                      found = true
                      break
                    }
                  }
                }
              }
              if (found) break
            }
          }
        }
      }
      
      return tiles
    }
    
    // 动画循环
    const animate = (timestamp) => {
      if (!animationStartTime.value) {
        animationStartTime.value = timestamp
      }
      
      const elapsed = timestamp - animationStartTime.value
      const progress = Math.min(elapsed / animationDuration, 1)
      
      // 渲染当前动画帧
      renderAnimationFrame(progress)
      
      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate)
      } else {
        // 动画完成
        finishAnimation()
      }
    }
    
    // 渲染动画帧
    const renderAnimationFrame = (progress) => {
      if (!canvas.value || !gameLogic.value) return
      
      const ctx = canvas.value.getContext('2d')
      const size = gameLogic.value.boardSize
      const cellSize = canvasSize.value / size
      const easedProgress = easeOutCubic(progress)
      
      // 清空画布
      ctx.fillStyle = '#bbada0'
      ctx.fillRect(0, 0, canvasSize.value, canvasSize.value)
      
      // 绘制网格背景
      ctx.fillStyle = 'rgba(238, 228, 218, 0.35)'
      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          const x = j * cellSize + 5
          const y = i * cellSize + 5
          const width = cellSize - 10
          const height = cellSize - 10
          
          ctx.fillRect(x, y, width, height)
        }
      }
      
      // 绘制静态方块（障碍物、传送门、没有移动的数字方块）
      const staticGrid = gameState.grid
      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          const cell = staticGrid[i][j]
          if (cell) {
            // 检查是否是动画中的方块
            const isInAnimation = animationTiles.value.some(tile => 
              (tile.toRow === i && tile.toCol === j)
            )
            
            // 如果是动画中的方块，暂时不绘制静态版本
            // 障碍物和传送门始终绘制
            if (cell.type !== 'number' || !isInAnimation) {
              drawCell(ctx, cell, i, j, cellSize, size)
            }
          }
        }
      }
      
      // 绘制动画中的方块
      for (const tile of animationTiles.value) {
        // 计算当前位置
        const currentRow = tile.fromRow + (tile.toRow - tile.fromRow) * easedProgress
        const currentCol = tile.fromCol + (tile.toCol - tile.fromCol) * easedProgress
        
        // 绘制方块
        const cell = {
          type: 'number',
          value: tile.value
        }
        
        drawCellAtPosition(ctx, cell, currentRow, currentCol, cellSize, size)
      }
    }
    
    // 在指定位置绘制方块（用于动画）
    const drawCellAtPosition = (ctx, cell, row, col, cellSize, boardSize) => {
      const x = col * cellSize + 5
      const y = row * cellSize + 5
      const width = cellSize - 10
      const height = cellSize - 10
      
      let bgColor, textColor, fontSize
      
      // 数字方块
      const value = cell.value
      const colorMap = getColorMap()
      const colors = colorMap[value] || { bg: '#edc22e', text: '#f9f6f2' }
      bgColor = colors.bg
      textColor = colors.text
      
      // 根据数字大小调整字体
      if (value < 100) {
        fontSize = Math.min(width, height) * 0.55
      } else if (value < 1000) {
        fontSize = Math.min(width, height) * 0.45
      } else {
        fontSize = Math.min(width, height) * 0.35
      }
      
      // 绘制背景
      ctx.fillStyle = bgColor
      ctx.fillRect(x, y, width, height)
      
      // 绘制文字
      ctx.fillStyle = textColor
      ctx.font = `bold ${fontSize}px Arial`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      
      const text = cell.value.toString()
      ctx.fillText(text, x + width / 2, y + height / 2)
    }
    
    // 完成动画
    const finishAnimation = () => {
      isAnimating.value = false
      animationTiles.value = []
      animationStartTime.value = 0
      animationFrameId = null
      
      // 完成移动后的处理（添加新方块、检查游戏状态等）
      if (gameLogic.value) {
        gameLogic.value.finishMove()
        updateGameState()
      }
      
      render()
      
      if (gameState.won) {
        soundManager.value?.play('win')
      }
    }
    
    const move = (direction) => {
      if (!gameLogic.value || isAnimating.value) return
      
      // 保存移动前的状态
      const beforeState = gameLogic.value.getState()
      const beforeGrid = beforeState.grid
      
      // 执行移动，跳过后期处理（不添加新方块，等动画完成后再添加）
      const moved = gameLogic.value.move(direction, true)
      
      if (moved) {
        soundManager.value?.play('move')
        saveToHistory()
        updateGameState()
        
        // 计算动画轨迹
        const afterGrid = gameState.grid
        const tiles = calculateAnimationTiles(beforeGrid, afterGrid, gameState.boardSize)
        
        if (tiles.length > 0) {
          // 有移动的方块，执行动画
          animationTiles.value = tiles
          isAnimating.value = true
          animationStartTime.value = 0
          
          // 开始动画
          animationFrameId = requestAnimationFrame(animate)
        } else {
          // 没有动画，直接完成移动
          gameLogic.value.finishMove()
          updateGameState()
          render()
          
          if (gameState.won) {
            soundManager.value?.play('win')
          }
        }
      }
    }
    
    const changeBoardSize = () => {
      initGame()
    }
    
    const newGame = () => {
      initGame()
      selectedItem.value = null
    }
    
    const continueGame = () => {
      gameLogic.value?.continueGame()
      updateGameState()
      render()
    }
    
    const undo = () => {
      if (!historyManager.value?.canUndo() || !gameLogic.value) return
      
      const prevState = historyManager.value.undo()
      if (prevState) {
        gameLogic.value.setState(prevState)
        updateGameState()
        render()
      }
    }
    
    const redo = () => {
      if (!historyManager.value?.canRedo() || !gameLogic.value) return
      
      const nextState = historyManager.value.redo()
      if (nextState) {
        gameLogic.value.setState(nextState)
        updateGameState()
        render()
      }
    }
    
    const selectItem = (type) => {
      if (gameState.items[type] <= 0) return
      
      if (selectedItem.value === type) {
        selectedItem.value = null
      } else {
        selectedItem.value = type
      }
    }
    
    const handleCanvasClick = (e) => {
      if (!selectedItem.value || gameState.items[selectedItem.value] <= 0) return
      
      const rect = canvas.value.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      
      const cellSize = canvasSize.value / selectedSize.value
      const col = Math.floor(x / cellSize)
      const row = Math.floor(y / cellSize)
      
      const success = gameLogic.value.useItem(selectedItem.value, row, col)
      
      if (success) {
        soundManager.value?.play('item')
        selectedItem.value = null
        updateGameState()
        render()
      }
    }
    
    const getItemIcon = (type) => {
      const icons = {
        bomb: '💣',
        duplicator: '📋',
        shuffle: '🔀'
      }
      return icons[type] || '?'
    }
    
    const getItemName = (type) => {
      const names = {
        bomb: '炸弹',
        duplicator: '复制器',
        shuffle: '洗牌'
      }
      return names[type] || type
    }
    
    // 提交分数到后端
    const submitScore = async () => {
      try {
        const response = await fetch('/api/game/submit-score', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            boardSize: gameState.boardSize,
            score: gameState.score,
            playerName: 'Player'
          })
        })
        
        if (response.ok) {
          const data = await response.json()
          if (data.isNewHighScore) {
            soundManager.value?.play('win')
          }
        }
      } catch (error) {
        console.log('Backend not available, using local storage only')
      }
    }
    
    // 监听游戏结束
    watch(() => gameState.gameOver, (newVal) => {
      if (newVal) {
        soundManager.value?.play('gameOver')
        submitScore()
      }
    })
    
    // 监听分数变化，更新本地存储
    watch(() => gameState.score, (newVal) => {
      if (newVal > gameState.bestScore) {
        gameState.bestScore = newVal
        localStorage.setItem(`bestScore_${gameState.boardSize}`, newVal.toString())
      }
    })
    
    onMounted(() => {
      initGame()
      window.addEventListener('keydown', handleKeyDown)
    })
    
    onUnmounted(() => {
      window.removeEventListener('keydown', handleKeyDown)
      
      // 取消动画帧请求
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId)
        animationFrameId = null
      }
    })
    
    return {
      canvas,
      selectedSize,
      selectedItem,
      gameState,
      canvasSize,
      canUndo,
      canRedo,
      changeBoardSize,
      newGame,
      continueGame,
      undo,
      redo,
      selectItem,
      handleCanvasClick,
      getItemIcon,
      getItemName
    }
  }
}
</script>

<style scoped>
.game-board {
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  background: #faf8ef;
  padding: 20px;
  border-radius: 10px;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.1);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header h1 {
  font-size: 2.5em;
  color: #776e65;
  margin: 0;
}

.score-container {
  display: flex;
  gap: 10px;
}

.score, .best-score {
  background: #bbada0;
  padding: 10px 20px;
  border-radius: 5px;
  text-align: center;
  min-width: 80px;
}

.score-label {
  font-size: 0.8em;
  color: #eee4da;
  text-transform: uppercase;
  font-weight: bold;
}

.score-value {
  font-size: 1.5em;
  color: #fff;
  font-weight: bold;
}

.controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 10px;
}

.board-size-selector {
  display: flex;
  align-items: center;
  gap: 10px;
}

.board-size-selector label {
  font-weight: bold;
  color: #776e65;
}

.board-size-selector select {
  padding: 8px 12px;
  font-size: 1em;
  border: 2px solid #bbada0;
  border-radius: 5px;
  background: #fff;
  color: #776e65;
  cursor: pointer;
}

.action-buttons {
  display: flex;
  gap: 10px;
}

.action-buttons button {
  padding: 8px 16px;
  font-size: 1em;
  font-weight: bold;
  border: none;
  border-radius: 5px;
  background: #8f7a66;
  color: #f9f6f2;
  cursor: pointer;
  transition: background 0.2s;
}

.action-buttons button:hover:not(:disabled) {
  background: #9f8b77;
}

.action-buttons button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.items-container {
  margin-bottom: 20px;
  padding: 15px;
  background: #fff;
  border-radius: 5px;
  border: 2px solid #bbada0;
}

.items-container h3 {
  margin: 0 0 10px 0;
  color: #776e65;
  font-size: 1.2em;
}

.items {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
}

.item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px;
  border: 2px solid #bbada0;
  border-radius: 5px;
  cursor: pointer;
  transition: all 0.2s;
  min-width: 80px;
}

.item:hover:not(.disabled) {
  background: #faf8ef;
}

.item.active {
  background: #8f7a66;
  border-color: #8f7a66;
  color: #fff;
}

.item.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.item-icon {
  font-size: 2em;
}

.item-count {
  font-size: 0.9em;
  font-weight: bold;
  margin-top: 5px;
}

.item-name {
  font-size: 0.8em;
  color: #776e65;
  margin-top: 5px;
}

.item.active .item-name {
  color: #fff;
}

.canvas-container {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 20px;
}

canvas {
  border: 5px solid #bbada0;
  border-radius: 5px;
  display: block;
}

.game-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(238, 228, 218, 0.73);
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 5px;
}

.overlay-content {
  text-align: center;
  background: #faf8ef;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.2);
}

.overlay-content h2 {
  color: #776e65;
  margin: 0 0 10px 0;
  font-size: 2em;
}

.overlay-content p {
  color: #776e65;
  margin: 0 0 20px 0;
  font-size: 1.2em;
}

.overlay-content button {
  padding: 10px 20px;
  font-size: 1em;
  font-weight: bold;
  border: none;
  border-radius: 5px;
  background: #8f7a66;
  color: #f9f6f2;
  cursor: pointer;
  margin: 5px;
  transition: background 0.2s;
}

.overlay-content button:hover {
  background: #9f8b77;
}

.instructions {
  background: #fff;
  padding: 15px;
  border-radius: 5px;
  border: 2px solid #bbada0;
}

.instructions h3 {
  margin: 0 0 10px 0;
  color: #776e65;
  font-size: 1.2em;
}

.instructions ul {
  margin: 0;
  padding-left: 20px;
  color: #776e65;
  line-height: 1.6;
}

.instructions li {
  margin-bottom: 5px;
}

.instructions ul ul {
  margin-top: 5px;
}
</style>