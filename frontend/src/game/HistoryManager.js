export class HistoryManager {
  constructor(maxSteps = 10) {
    this.maxSteps = maxSteps
    this.history = []
    this.currentIndex = -1
  }
  
  push(state) {
    // 如果当前不在历史记录的末尾，删除后面的记录
    if (this.currentIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.currentIndex + 1)
    }
    
    // 添加新状态
    this.history.push(state)
    
    // 限制历史记录数量
    if (this.history.length > this.maxSteps) {
      this.history.shift()
    } else {
      this.currentIndex++
    }
    
    // 确保currentIndex正确
    this.currentIndex = this.history.length - 1
  }
  
  canUndo() {
    return this.currentIndex > 0
  }
  
  canRedo() {
    return this.currentIndex < this.history.length - 1
  }
  
  undo() {
    if (!this.canUndo()) return null
    
    this.currentIndex--
    return this.history[this.currentIndex]
  }
  
  redo() {
    if (!this.canRedo()) return null
    
    this.currentIndex++
    return this.history[this.currentIndex]
  }
  
  getCurrentState() {
    if (this.currentIndex < 0) return null
    return this.history[this.currentIndex]
  }
  
  clear() {
    this.history = []
    this.currentIndex = -1
  }
}