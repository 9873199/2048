export class SoundManager {
  constructor() {
    this.audioContext = null
    this.sounds = {}
    this.enabled = true
    
    this.initAudioContext()
  }
  
  initAudioContext() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext
      this.audioContext = new AudioContext()
    } catch (e) {
      console.log('Web Audio API not supported')
      this.enabled = false
    }
  }
  
  play(soundType) {
    if (!this.enabled || !this.audioContext) return
    
    // 恢复AudioContext（如果是暂停状态）
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume()
    }
    
    switch (soundType) {
      case 'move':
        this.playMoveSound()
        break
      case 'win':
        this.playWinSound()
        break
      case 'gameOver':
        this.playGameOverSound()
        break
      case 'item':
        this.playItemSound()
        break
      default:
        break
    }
  }
  
  playMoveSound() {
    this.playTone(440, 0.1, 'sine', 0.1)
  }
  
  playWinSound() {
    // 播放胜利音效 - 上升音阶
    const notes = [523.25, 659.25, 783.99, 1046.50] // C5, E5, G5, C6
    
    notes.forEach((freq, index) => {
      setTimeout(() => {
        this.playTone(freq, 0.3, 'sine', 0.2)
      }, index * 150)
    })
  }
  
  playGameOverSound() {
    // 播放游戏结束音效 - 下降音阶
    const notes = [392, 349.23, 329.63, 293.66] // G4, F4, E4, D4
    
    notes.forEach((freq, index) => {
      setTimeout(() => {
        this.playTone(freq, 0.3, 'triangle', 0.2)
      }, index * 200)
    })
  }
  
  playItemSound() {
    this.playTone(880, 0.15, 'square', 0.15)
    setTimeout(() => {
      this.playTone(1100, 0.15, 'square', 0.15)
    }, 100)
  }
  
  playTone(frequency, duration, type = 'sine', volume = 0.3) {
    if (!this.audioContext) return
    
    const oscillator = this.audioContext.createOscillator()
    const gainNode = this.audioContext.createGain()
    
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime)
    
    gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration)
    
    oscillator.connect(gainNode)
    gainNode.connect(this.audioContext.destination)
    
    oscillator.start()
    oscillator.stop(this.audioContext.currentTime + duration)
  }
}