export class GameLogic {
  constructor(boardSize = 4) {
    this.boardSize = boardSize
    this.grid = []
    this.score = 0
    this.bestScore = this.loadBestScore()
    this.items = {
      bomb: 0,
      duplicator: 0,
      shuffle: 0
    }
    this.gameOver = false
    this.won = false
    this.keepPlaying = false
    this.portals = []
    
    this.initGame()
  }
  
  initGame() {
    this.grid = this.createEmptyGrid()
    this.score = 0
    this.items = {
      bomb: 0,
      duplicator: 0,
      shuffle: 0
    }
    this.gameOver = false
    this.won = false
    this.keepPlaying = false
    this.portals = []
    
    // 添加初始障碍物
    this.addInitialObstacles()
    
    // 添加传送门
    this.addPortals()
    
    // 添加初始方块
    this.addRandomTile()
    this.addRandomTile()
  }
  
  createEmptyGrid() {
    const grid = []
    for (let i = 0; i < this.boardSize; i++) {
      grid.push(new Array(this.boardSize).fill(null))
    }
    return grid
  }
  
  addInitialObstacles() {
    const obstacleCount = Math.floor(this.boardSize * 0.5) // 根据棋盘大小调整障碍物数量
    let placed = 0
    
    while (placed < obstacleCount) {
      const row = Math.floor(Math.random() * this.boardSize)
      const col = Math.floor(Math.random() * this.boardSize)
      
      if (!this.grid[row][col]) {
        this.grid[row][col] = {
          type: 'obstacle',
          value: 0
        }
        placed++
      }
    }
  }
  
  addPortals() {
    // 成对添加传送门
    if (this.boardSize >= 4) {
      let placed = 0
      const pairs = this.boardSize >= 5 ? 2 : 1 // 根据棋盘大小调整传送门对数
      
      while (placed < pairs) {
        const portal1 = this.findRandomEmptyCell()
        const portal2 = this.findRandomEmptyCell()
        
        if (portal1 && portal2 && 
            !(portal1.row === portal2.row && portal1.col === portal2.col)) {
          
          const portalId = `portal_${placed}`
          
          this.grid[portal1.row][portal1.col] = {
            type: 'portal',
            value: 0,
            portalId: portalId,
            targetRow: portal2.row,
            targetCol: portal2.col
          }
          
          this.grid[portal2.row][portal2.col] = {
            type: 'portal',
            value: 0,
            portalId: portalId,
            targetRow: portal1.row,
            targetCol: portal1.col
          }
          
          this.portals.push({
            id: portalId,
            pos1: portal1,
            pos2: portal2
          })
          
          placed++
        }
      }
    }
  }
  
  findRandomEmptyCell() {
    const emptyCells = []
    
    for (let i = 0; i < this.boardSize; i++) {
      for (let j = 0; j < this.boardSize; j++) {
        if (!this.grid[i][j]) {
          emptyCells.push({ row: i, col: j })
        }
      }
    }
    
    if (emptyCells.length === 0) return null
    
    return emptyCells[Math.floor(Math.random() * emptyCells.length)]
  }
  
  addRandomTile() {
    const emptyCell = this.findRandomEmptyCell()
    if (!emptyCell) return false
    
    const value = Math.random() < 0.9 ? 2 : 4
    this.grid[emptyCell.row][emptyCell.col] = {
      type: 'number',
      value: value
    }
    
    return true
  }
  
  move(direction, skipPostProcessing = false) {
    if (this.gameOver && !this.keepPlaying) return false
    
    const gridCopy = JSON.stringify(this.grid)
    
    // 保存移动前的传送门信息
    const portalsBeforeMove = this.getAllPortals()
    
    let moved = false
    
    // 根据方向处理移动
    switch (direction) {
      case 'up':
        moved = this.moveUp()
        break
      case 'down':
        moved = this.moveDown()
        break
      case 'left':
        moved = this.moveLeft()
        break
      case 'right':
        moved = this.moveRight()
        break
    }
    
    // 处理传送门逻辑
    if (moved && !skipPostProcessing) {
      this.processPortalTransfers(portalsBeforeMove, direction)
      this.addRandomTile()
      this.checkGameState()
      
      // 检查是否需要掉落道具
      this.checkItemDrop()
    } else if (moved && skipPostProcessing) {
      // 只处理传送门，不添加新方块，不检查游戏状态
      // 这些将在动画完成后由调用者处理
      this.processPortalTransfers(portalsBeforeMove, direction)
    }
    
    return moved
  }
  
  // 完成移动后的处理（动画完成后调用）
  finishMove() {
    this.addRandomTile()
    this.checkGameState()
    this.checkItemDrop()
  }
  
  // 获取所有传送门的信息
  getAllPortals() {
    const portals = []
    for (let i = 0; i < this.boardSize; i++) {
      for (let j = 0; j < this.boardSize; j++) {
        const cell = this.grid[i][j]
        if (cell && cell.type === 'portal') {
          portals.push({
            row: i,
            col: j,
            portalId: cell.portalId,
            targetRow: cell.targetRow,
            targetCol: cell.targetCol
          })
        }
      }
    }
    return portals
  }
  
  moveLeft() {
    let moved = false
    
    for (let row = 0; row < this.boardSize; row++) {
      const originalRow = [...this.grid[row]]
      const movedRow = this.processRowLeft(this.grid[row])
      
      if (JSON.stringify(originalRow) !== JSON.stringify(movedRow)) {
        this.grid[row] = movedRow
        moved = true
      }
    }
    
    return moved
  }
  
  moveRight() {
    let moved = false
    
    for (let row = 0; row < this.boardSize; row++) {
      const originalRow = [...this.grid[row]]
      const reversed = [...this.grid[row]].reverse()
      const movedRow = this.processRowLeft(reversed).reverse()
      
      if (JSON.stringify(originalRow) !== JSON.stringify(movedRow)) {
        this.grid[row] = movedRow
        moved = true
      }
    }
    
    return moved
  }
  
  moveUp() {
    let moved = false
    
    for (let col = 0; col < this.boardSize; col++) {
      const column = []
      for (let row = 0; row < this.boardSize; row++) {
        column.push(this.grid[row][col])
      }
      
      const originalColumn = [...column]
      const movedColumn = this.processRowLeft(column)
      
      if (JSON.stringify(originalColumn) !== JSON.stringify(movedColumn)) {
        for (let row = 0; row < this.boardSize; row++) {
          this.grid[row][col] = movedColumn[row]
        }
        moved = true
      }
    }
    
    return moved
  }
  
  moveDown() {
    let moved = false
    
    for (let col = 0; col < this.boardSize; col++) {
      const column = []
      for (let row = this.boardSize - 1; row >= 0; row--) {
        column.push(this.grid[row][col])
      }
      
      const originalColumn = [...column].reverse()
      const movedColumn = this.processRowLeft(column).reverse()
      
      if (JSON.stringify(originalColumn) !== JSON.stringify(movedColumn)) {
        for (let row = 0; row < this.boardSize; row++) {
          this.grid[row][col] = movedColumn[row]
        }
        moved = true
      }
    }
    
    return moved
  }
  
  processRowLeft(row) {
    const result = []
    const nonNullCells = []
    
    // 过滤掉null和障碍物
    // 传送门不再被当作"固定"元素，数字方块可以移动到传送门位置
    for (let i = 0; i < row.length; i++) {
      const cell = row[i]
      if (cell) {
        if (cell.type === 'obstacle') {
          // 遇到障碍物，先处理之前的非障碍物
          if (nonNullCells.length > 0) {
            const processed = this.processNumberCells(nonNullCells)
            result.push(...processed)
            nonNullCells.length = 0
          }
          result.push(cell)
        } else if (cell.type === 'number') {
          nonNullCells.push(cell)
        } else if (cell.type === 'portal') {
          // 传送门：数字方块可以移动到传送门位置
          // 传送门本身不阻挡移动，但会在移动完成后触发传送
          // 这里我们把传送门当作"空位置"处理，数字方块可以移动到这里
          // 传送门的信息会在移动完成后通过 portalsBeforeMove 来获取
        }
      }
    }
    
    // 处理剩余的数字方块
    if (nonNullCells.length > 0) {
      const processed = this.processNumberCells(nonNullCells)
      result.push(...processed)
    }
    
    // 填充null到原长度
    while (result.length < row.length) {
      result.push(null)
    }
    
    return result
  }
  
  processNumberCells(cells) {
    const result = []
    let i = 0
    
    while (i < cells.length) {
      if (i + 1 < cells.length && 
          cells[i].value === cells[i + 1].value) {
        // 合并
        const mergedValue = cells[i].value * 2
        this.score += mergedValue
        
        // 检查是否需要奖励道具
        this.checkItemReward(mergedValue)
        
        result.push({
          type: 'number',
          value: mergedValue
        })
        i += 2
      } else {
        result.push(cells[i])
        i++
      }
    }
    
    return result
  }
  
  // 处理传送门传送逻辑
  processPortalTransfers(portalsBeforeMove, direction) {
    // 构建传送门映射表：portalId -> {portalA, portalB}
    const portalMap = new Map()
    const processedPortalIds = new Set()
    
    for (const portal of portalsBeforeMove) {
      if (!portalMap.has(portal.portalId)) {
        portalMap.set(portal.portalId, {
          portalA: null,
          portalB: null
        })
      }
      const pair = portalMap.get(portal.portalId)
      if (!pair.portalA) {
        pair.portalA = portal
      } else {
        pair.portalB = portal
      }
    }
    
    // 检查每个传送门对是否被数字方块占据
    for (const [portalId, pair] of portalMap) {
      if (processedPortalIds.has(portalId)) continue
      
      const { portalA, portalB } = pair
      if (!portalA || !portalB) continue
      
      // 检查传送门A位置现在是否是数字方块
      const cellA = this.grid[portalA.row][portalA.col]
      const hasNumberAtA = cellA && cellA.type === 'number'
      
      // 检查传送门B位置现在是否是数字方块
      const cellB = this.grid[portalB.row][portalB.col]
      const hasNumberAtB = cellB && cellB.type === 'number'
      
      // 情况1：传送门A被数字方块占据
      if (hasNumberAtA) {
        this.executePortalTransfer(portalA, portalB, cellA)
        processedPortalIds.add(portalId)
      }
      // 情况2：传送门B被数字方块占据（但A没有）
      else if (hasNumberAtB) {
        this.executePortalTransfer(portalB, portalA, cellB)
        processedPortalIds.add(portalId)
      }
      // 情况3：两个都没有被占据，传送门保持不变
    }
  }
  
  // 执行传送门传送
  executePortalTransfer(sourcePortal, targetPortal, numberCell) {
    // 规则：
    // 1. 数字方块从 sourcePortal 位置传送到 targetPortal 位置
    // 2. targetPortal 位置变成数字方块
    // 3. sourcePortal 位置变成空格
    // 4. 两个传送门都被消耗（从网格中移除）
    
    // 保存数字方块的值
    const value = numberCell.value
    
    // 清空源传送门位置
    this.grid[sourcePortal.row][sourcePortal.col] = null
    
    // 检查目标传送门位置
    const targetCell = this.grid[targetPortal.row][targetPortal.col]
    
    if (targetCell && targetCell.type === 'number') {
      // 如果目标位置已经是数字方块（两个传送门都被占据的特殊情况）
      // 检查是否可以合并
      if (targetCell.value === value) {
        // 合并
        this.grid[targetPortal.row][targetPortal.col] = {
          type: 'number',
          value: value * 2
        }
        this.score += value * 2
        this.checkItemReward(value * 2)
      } else {
        // 不能合并，这种情况理论上不应该发生
        // 因为我们在 processPortalTransfers 中已经处理了
      }
    } else {
      // 目标位置是传送门或空，放置数字方块
      this.grid[targetPortal.row][targetPortal.col] = {
        type: 'number',
        value: value
      }
    }
    
    // 注意：传送门已经被移除了，因为：
    // - 源位置：被设置为 null
    // - 目标位置：被数字方块替换
  }
  
  checkItemReward(mergedValue) {
    // 合并大数值时奖励道具
    if (mergedValue >= 128) {
      const random = Math.random()
      if (random < 0.3) {
        this.items.bomb++
      } else if (random < 0.5) {
        this.items.duplicator++
      } else if (random < 0.7) {
        this.items.shuffle++
      }
    }
  }
  
  checkItemDrop() {
    // 随机掉落道具
    const random = Math.random()
    if (random < 0.05) { // 5%概率
      const itemType = ['bomb', 'duplicator', 'shuffle'][Math.floor(Math.random() * 3)]
      this.items[itemType]++
    }
  }
  
  checkGameState() {
    // 检查是否获胜
    if (!this.won && !this.keepPlaying) {
      for (let i = 0; i < this.boardSize; i++) {
        for (let j = 0; j < this.boardSize; j++) {
          const cell = this.grid[i][j]
          if (cell && cell.type === 'number' && cell.value >= 2048) {
            this.won = true
            return
          }
        }
      }
    }
    
    // 检查是否游戏结束
    if (this.isGameOver()) {
      this.gameOver = true
      this.updateBestScore()
    }
  }
  
  isGameOver() {
    // 检查是否还有空位置
    for (let i = 0; i < this.boardSize; i++) {
      for (let j = 0; j < this.boardSize; j++) {
        if (!this.grid[i][j]) {
          return false
        }
      }
    }
    
    // 检查是否还有可合并的方块
    for (let i = 0; i < this.boardSize; i++) {
      for (let j = 0; j < this.boardSize; j++) {
        const cell = this.grid[i][j]
        if (!cell || cell.type !== 'number') continue
        
        // 检查右边
        if (j + 1 < this.boardSize) {
          const rightCell = this.grid[i][j + 1]
          if (rightCell && rightCell.type === 'number' && rightCell.value === cell.value) {
            return false
          }
        }
        
        // 检查下边
        if (i + 1 < this.boardSize) {
          const bottomCell = this.grid[i + 1][j]
          if (bottomCell && bottomCell.type === 'number' && bottomCell.value === cell.value) {
            return false
          }
        }
      }
    }
    
    return true
  }
  
  continueGame() {
    this.keepPlaying = true
    this.won = false
  }
  
  updateBestScore() {
    if (this.score > this.bestScore) {
      this.bestScore = this.score
      this.saveBestScore()
    }
  }
  
  loadBestScore() {
    const saved = localStorage.getItem(`bestScore_${this.boardSize}`)
    return saved ? parseInt(saved) : 0
  }
  
  saveBestScore() {
    localStorage.setItem(`bestScore_${this.boardSize}`, this.bestScore.toString())
  }
  
  // 道具系统
  useItem(itemType, row, col) {
    if (this.items[itemType] <= 0) return false
    
    switch (itemType) {
      case 'bomb':
        return this.useBomb(row, col)
      case 'duplicator':
        return this.useDuplicator()
      case 'shuffle':
        return this.useShuffle()
      default:
        return false
    }
  }
  
  useBomb(row, col) {
    // 检查指定位置是否是障碍物
    const cell = this.grid[row][col]
    if (cell && cell.type === 'obstacle') {
      this.grid[row][col] = null
      this.items.bomb--
      return true
    }
    return false
  }
  
  useDuplicator() {
    // 找到当前最高分数的方块
    let maxValue = 0
    let maxCell = null
    let maxRow = -1
    let maxCol = -1
    
    for (let i = 0; i < this.boardSize; i++) {
      for (let j = 0; j < this.boardSize; j++) {
        const cell = this.grid[i][j]
        if (cell && cell.type === 'number' && cell.value > maxValue) {
          maxValue = cell.value
          maxCell = cell
          maxRow = i
          maxCol = j
        }
      }
    }
    
    if (maxCell) {
      // 找一个空位置复制
      const emptyCell = this.findRandomEmptyCell()
      if (emptyCell) {
        this.grid[emptyCell.row][emptyCell.col] = {
          type: 'number',
          value: maxValue
        }
        this.items.duplicator--
        return true
      }
    }
    
    return false
  }
  
  useShuffle() {
    // 收集所有数字方块
    const numberCells = []
    const positions = []
    
    for (let i = 0; i < this.boardSize; i++) {
      for (let j = 0; j < this.boardSize; j++) {
        const cell = this.grid[i][j]
        if (cell && cell.type === 'number') {
          numberCells.push(cell)
          positions.push({ row: i, col: j })
          this.grid[i][j] = null
        }
      }
    }
    
    // 随机打乱
    for (let i = numberCells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[numberCells[i], numberCells[j]] = [numberCells[j], numberCells[i]]
    }
    
    // 放回原位
    for (let i = 0; i < numberCells.length; i++) {
      const pos = positions[i]
      this.grid[pos.row][pos.col] = numberCells[i]
    }
    
    this.items.shuffle--
    return true
  }
  
  // 获取游戏状态
  getState() {
    return {
      grid: JSON.parse(JSON.stringify(this.grid)),
      score: this.score,
      bestScore: this.bestScore,
      items: { ...this.items },
      gameOver: this.gameOver,
      won: this.won,
      boardSize: this.boardSize,
      keepPlaying: this.keepPlaying
    }
  }
  
  // 设置游戏状态
  setState(state) {
    this.grid = JSON.parse(JSON.stringify(state.grid))
    this.score = state.score
    this.bestScore = state.bestScore
    this.items = { ...state.items }
    this.gameOver = state.gameOver
    this.won = state.won
    this.boardSize = state.boardSize
    this.keepPlaying = state.keepPlaying || false
  }
}